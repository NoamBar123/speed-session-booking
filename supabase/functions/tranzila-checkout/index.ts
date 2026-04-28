// Returns the Tranzila iframe URL with the supplier name from server secrets.
// Stores cart items in pending_checkouts — bookings are only created after payment is confirmed.
// Validates blocked slots and applies coupon discount server-side (security).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CheckoutItem {
  date: string;
  time: string;
  stationType: string;
  // Note: any client-supplied price is IGNORED. Server is the source of truth.
  price?: number;
}

const STATION_CAPACITY: Record<string, number> = {
  formula: 3,
  gt: 3,
  motogp: 2,
  flight: 2,
  wheelie: 1,
};

// Hardcoded server-side prices for special stations.
// All other station types use site_settings.session_price_ils.
const STATION_PRICE_OVERRIDES: Record<string, number> = {
  flight: 250,
  wheelie: 80,
};

const getRelatedStationTypes = (stationType: string) => {
  if (stationType === "flight") return ["flight", "gt"];
  if (stationType === "gt") return ["gt", "flight"];
  return [stationType];
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const {
      checkoutId,
      contactName,
      contactPhone,
      contactEmail,
      pdesc,
      items,
      userId,
      couponCode,
      giftCardCode,
      notes,
    } = await req.json();

    if (!checkoutId || !Array.isArray(items) || items.length === 0) {
      return new Response(JSON.stringify({ error: "missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // ===== AUTHORITATIVE PRICING =====
    // Fetch base session price from site_settings.
    // Client-supplied prices are IGNORED to prevent manipulation.
    const { data: priceSetting } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "session_price_ils")
      .maybeSingle();
    const basePriceRaw = priceSetting?.value;
    const basePrice = typeof basePriceRaw === "number"
      ? basePriceRaw
      : Number(basePriceRaw);
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      console.error("[tranzila-checkout] invalid session_price_ils:", basePriceRaw);
      return new Response(JSON.stringify({ error: "pricing not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const priceFor = (stationType: string): number =>
      STATION_PRICE_OVERRIDES[stationType] ?? Math.round(basePrice);

    // Group requested items by slot and assign station_index
    const slotCounts = new Map<string, number>();
    const itemsWithIndex: Array<CheckoutItem & { station_index: number; price: number }> = [];
    let baseTotal = 0;
    for (const it of items as CheckoutItem[]) {
      if (!it?.date || !it?.time || !it?.stationType) {
        return new Response(JSON.stringify({ error: "invalid item" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const cap = STATION_CAPACITY[it.stationType];
      if (!cap) {
        return new Response(JSON.stringify({ error: "unknown station type" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const slotKey = `${it.date}|${it.time}|${it.stationType}`;
      const used = slotCounts.get(slotKey) ?? 0;
      const station_index = used + 1;
      if (station_index > cap) {
        return new Response(JSON.stringify({ error: "slot capacity exceeded" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      slotCounts.set(slotKey, station_index);
      // Server is the source of truth for price.
      const serverPrice = priceFor(it.stationType);
      itemsWithIndex.push({ ...it, station_index, price: serverPrice });
      baseTotal += serverPrice;
    }

    const slotKeys = Array.from(slotCounts.keys());
    const dates = [...new Set(slotKeys.map((k) => k.split("|")[0]))];

    // Check blocked slots
    const { data: blocks } = await supabase
      .from("blocked_slots")
      .select("*")
      .in("block_date", dates);
    for (const it of itemsWithIndex) {
      const conflict = (blocks ?? []).find((b: any) => {
        if (b.block_date !== it.date) return false;
        if (b.station_type && b.station_type !== it.stationType) return false;
        if (b.station_index != null && b.station_index !== it.station_index) return false;
        if (!b.start_time && !b.end_time) return true; // whole-day block
        const t = it.time + ":00";
        if (b.start_time && t < b.start_time) return false;
        if (b.end_time && t >= b.end_time) return false;
        return true;
      });
      if (conflict) {
        return new Response(
          JSON.stringify({ error: "slot_blocked", slot: `${it.date} ${it.time}` }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    // Verify capacity vs paid bookings + active checkouts
    const { data: existingBookings } = await supabase
      .from("bookings")
      .select("session_date, session_time, station_type")
      .in("session_date", dates)
      .in("payment_status", ["paid"]);

    const existingCounts = new Map<string, number>();
    const bumpExisting = (date: string, time: string, stationType: string) => {
      getRelatedStationTypes(stationType).forEach((relatedType) => {
        const key = `${date}|${time}|${relatedType}`;
        existingCounts.set(key, (existingCounts.get(key) ?? 0) + 1);
      });
    };

    (existingBookings ?? []).forEach((b: any) => {
      bumpExisting(b.session_date, (b.session_time as string).slice(0, 5), b.station_type);
    });

    const { data: activeCheckouts } = await supabase
      .from("pending_checkouts")
      .select("items")
      .gt("expires_at", new Date().toISOString())
      .eq("status", "awaiting_payment");

    (activeCheckouts ?? []).forEach((c: any) => {
      const arr = (c.items as CheckoutItem[]) ?? [];
      arr.forEach((it) => {
        bumpExisting(it.date, it.time, it.stationType);
      });
    });

    for (const [slotKey, requested] of slotCounts.entries()) {
      const [, , stationType] = slotKey.split("|");
      const cap = STATION_CAPACITY[stationType];
      const taken = existingCounts.get(slotKey) ?? 0;
      if (taken + requested > cap) {
        return new Response(
          JSON.stringify({ error: "slot_unavailable", slotKey }),
          { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    }

    // Coupon validation (server-side authoritative price)
    let couponId: string | null = null;
    let discountAmount = 0;
    if (couponCode) {
      const normalized = String(couponCode).trim().toUpperCase();
      const { data: coupon } = await supabase
        .from("coupons")
        .select("*")
        .ilike("code", normalized)
        .maybeSingle();
      if (!coupon || !coupon.active) {
        return new Response(JSON.stringify({ error: "invalid_coupon" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
        return new Response(JSON.stringify({ error: "expired_coupon" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (coupon.max_uses != null && coupon.used_count >= coupon.max_uses) {
        return new Response(JSON.stringify({ error: "coupon_exhausted" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (coupon.one_per_customer && contactEmail) {
        const { count } = await supabase
          .from("coupon_redemptions")
          .select("id", { count: "exact", head: true })
          .eq("coupon_id", coupon.id)
          .ilike("customer_email", String(contactEmail).toLowerCase());
        if ((count ?? 0) > 0) {
          return new Response(JSON.stringify({ error: "coupon_already_used" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
      }
      couponId = coupon.id;
      discountAmount = Math.floor((baseTotal * coupon.discount_percent) / 100);
    }

    const afterCoupon = Math.max(0, baseTotal - discountAmount);

    // Gift card validation + deduction (covers up to N most-expensive sessions)
    let giftCardId: string | null = null;
    let giftCardSessionsUsed = 0;
    let giftCardDiscount = 0;
    if (giftCardCode) {
      const normalized = String(giftCardCode).trim().toUpperCase();
      const { data: card } = await supabase
        .from("gift_cards")
        .select("*")
        .ilike("code", normalized)
        .maybeSingle();
      if (!card) {
        return new Response(JSON.stringify({ error: "invalid_gift_card" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (card.payment_status !== "paid" || card.status !== "active") {
        return new Response(JSON.stringify({ error: "inactive_gift_card" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (card.expires_at && new Date(card.expires_at).getTime() < Date.now()) {
        return new Response(JSON.stringify({ error: "expired_gift_card" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const remaining = card.sessions_remaining ?? 0;
      if (remaining < 1) {
        return new Response(JSON.stringify({ error: "gift_card_empty" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      giftCardId = card.id;
      giftCardSessionsUsed = Math.min(remaining, itemsWithIndex.length);
      // Deduct most-expensive sessions first to maximize value for the customer
      const sortedPrices = itemsWithIndex
        .map((it) => it.price)
        .sort((a, b) => b - a);
      // Apply coupon proportionally to remaining session prices, then deduct gift card sessions.
      // Simple model: gift card removes the value of the top N sessions after coupon.
      const couponMultiplier = baseTotal > 0 ? afterCoupon / baseTotal : 1;
      giftCardDiscount = sortedPrices
        .slice(0, giftCardSessionsUsed)
        .reduce((s, p) => s + Math.round(p * couponMultiplier), 0);
    }

    const finalAmount = Math.max(0, afterCoupon - giftCardDiscount);

    // Sanitize notes (max 500 chars, plain text)
    const cleanNotes = typeof notes === "string"
      ? notes.trim().slice(0, 500) || null
      : null;

    // Persist pending checkout (record gift card linkage so notify webhook can redeem)
    const { error: insertErr } = await supabase.from("pending_checkouts").insert({
      checkout_id: checkoutId,
      user_id: userId ?? null,
      guest_name: contactName || null,
      guest_phone: contactPhone || null,
      guest_email: contactEmail || null,
      amount_ils: finalAmount,
      items: itemsWithIndex,
      coupon_id: couponId,
      discount_amount_ils: discountAmount,
      gift_card_id: giftCardId,
      gift_card_sessions_used: giftCardSessionsUsed,
      gift_card_discount_ils: giftCardDiscount,
      notes: cleanNotes,
    });
    if (insertErr) {
      console.error("[tranzila-checkout] failed to insert pending checkout:", insertErr);
      return new Response(JSON.stringify({ error: "internal error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ===== Free checkout (gift card covers everything) =====
    // Skip Tranzila entirely: create bookings, redeem gift card, mark complete.
    if (finalAmount === 0) {
      const rows = itemsWithIndex.map((it) => ({
        user_id: userId ?? null,
        session_date: it.date,
        session_time: it.time,
        station_type: it.stationType,
        station_index: it.station_index,
        price_ils: it.price,
        payment_status: "paid",
        checkout_id: checkoutId,
        guest_name: contactName || null,
        guest_phone: contactPhone || null,
        guest_email: contactEmail || null,
        coupon_id: couponId,
        discount_amount_ils: discountAmount,
        gift_card_id: giftCardId,
        notes: cleanNotes,
      }));
      const { error: bookingErr } = await supabase.from("bookings").insert(rows);
      if (bookingErr) {
        console.error("[tranzila-checkout] free checkout booking error:", bookingErr);
        return new Response(JSON.stringify({ error: "internal error" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (giftCardId && giftCardSessionsUsed > 0) {
        const { data: card } = await supabase
          .from("gift_cards")
          .select("sessions_remaining")
          .eq("id", giftCardId)
          .maybeSingle();
        const newRemaining = Math.max(0, (card?.sessions_remaining ?? 0) - giftCardSessionsUsed);
        await supabase
          .from("gift_cards")
          .update({
            sessions_remaining: newRemaining,
            status: newRemaining === 0 ? "redeemed" : "active",
            redeemed_at: newRemaining === 0 ? new Date().toISOString() : null,
            redeemed_by_user_id: userId ?? null,
          })
          .eq("id", giftCardId);
        await supabase.from("gift_card_redemptions").insert({
          gift_card_id: giftCardId,
          user_id: userId ?? null,
          recipient_name: contactName || null,
          recipient_email: contactEmail || null,
          recipient_phone: contactPhone || null,
        });
      }

      if (couponId) {
        await supabase.from("coupon_redemptions").insert({
          coupon_id: couponId,
          customer_email: contactEmail?.toLowerCase() ?? null,
          customer_phone: contactPhone ?? null,
          user_id: userId ?? null,
          checkout_id: checkoutId,
        });
        const { data: c } = await supabase
          .from("coupons")
          .select("used_count")
          .eq("id", couponId)
          .maybeSingle();
        if (c) {
          await supabase
            .from("coupons")
            .update({ used_count: (c.used_count ?? 0) + 1 })
            .eq("id", couponId);
        }
      }

      await supabase
        .from("pending_checkouts")
        .update({ status: "completed" })
        .eq("checkout_id", checkoutId);

      return new Response(
        JSON.stringify({ free: true, finalAmount: 0, discountAmount, giftCardDiscount }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const supplier = Deno.env.get("TRANZILA_SUPPLIER");
    if (!supplier) {
      return new Response(JSON.stringify({ error: "TRANZILA_SUPPLIER not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const notifyUrl = `${supabaseUrl}/functions/v1/tranzila-notify`;

    const params = new URLSearchParams({
      sum: String(finalAmount),
      currency: "1",
      cred_type: "1",
      tranmode: "AK",
      lang: "il",
      udf1: checkoutId,
      notify_url_address: notifyUrl,
      contact: contactName || "",
      pdesc: pdesc || `הזמנת סשן סימולטור · ${finalAmount} ₪`,
    });
    if (contactEmail) params.set("email", contactEmail);
    if (contactPhone) params.set("pmntel", contactPhone);

    const iframeUrl = `https://direct.tranzila.com/${supplier}/iframenew.php?${params.toString()}`;

    return new Response(
      JSON.stringify({ iframeUrl, finalAmount, discountAmount, giftCardDiscount }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("[tranzila-checkout] error:", e);
    return new Response(JSON.stringify({ error: "internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
