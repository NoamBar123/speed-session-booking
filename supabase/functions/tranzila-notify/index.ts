// Tranzila notify_url webhook handler.
// On successful payment (Response=000), create the actual bookings from the pending_checkouts row.
// This guarantees a slot is only "taken" after a confirmed charge.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const contentType = req.headers.get("content-type") ?? "";
    let params: Record<string, string> = {};

    if (contentType.includes("application/x-www-form-urlencoded")) {
      const text = await req.text();
      const usp = new URLSearchParams(text);
      usp.forEach((v, k) => (params[k] = v));
    } else if (contentType.includes("application/json")) {
      params = await req.json();
    } else {
      const url = new URL(req.url);
      url.searchParams.forEach((v, k) => (params[k] = v));
    }

    console.log("[tranzila-notify] received:", JSON.stringify(params));

    const responseCode = params["Response"] ?? params["response"] ?? "";
    const checkoutId = params["checkout_id"] ?? params["udf1"] ?? "";
    const udf71 = params["u71"] ?? params["U71"] ?? "";

    if (!checkoutId && !udf71) {
      console.error("[tranzila-notify] missing checkout_id");
      return new Response("missing checkout_id", { status: 400, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // ==================== GIFT CARD PAYMENT ====================
    // Identified by udf71 = "giftcard:<card_id>" OR checkout_id starting with "gc_"
    const isGiftCard =
      udf71.startsWith("giftcard:") || checkoutId.startsWith("gc_");

    if (isGiftCard) {
      const cardId = udf71.startsWith("giftcard:")
        ? udf71.slice("giftcard:".length)
        : null;

      const lookup = supabase.from("gift_cards").select("*");
      const { data: card } = cardId
        ? await lookup.eq("id", cardId).maybeSingle()
        : await lookup.eq("checkout_id", checkoutId).maybeSingle();

      if (!card) {
        console.error(`[tranzila-notify] gift card not found for ${checkoutId}/${udf71}`);
        return new Response("OK", { status: 200, headers: corsHeaders });
      }

      if (responseCode === "000") {
        if (card.payment_status !== "paid") {
          await supabase
            .from("gift_cards")
            .update({ payment_status: "paid" })
            .eq("id", card.id);
          console.log(`[tranzila-notify] gift card ${card.code} marked paid`);
        }
      } else {
        await supabase
          .from("gift_cards")
          .update({ payment_status: "pending", status: "cancelled" })
          .eq("id", card.id);
        console.log(`[tranzila-notify] gift card ${card.code} payment failed`);
      }
      return new Response("OK", { status: 200, headers: corsHeaders });
    }

    // Look up the pending checkout payload
    const { data: pending, error: fetchErr } = await supabase
      .from("pending_checkouts")
      .select("*")
      .eq("checkout_id", checkoutId)
      .maybeSingle();

    if (fetchErr) {
      console.error("[tranzila-notify] pending lookup error:", fetchErr);
      return new Response("db error", { status: 500, headers: corsHeaders });
    }
    if (!pending) {
      console.error(`[tranzila-notify] no pending checkout for ${checkoutId}`);
      // Acknowledge so Tranzila doesn't retry forever
      return new Response("OK", { status: 200, headers: corsHeaders });
    }

    if (responseCode !== "000") {
      // Payment failed/declined — mark pending as failed, do not create bookings
      await supabase
        .from("pending_checkouts")
        .update({ status: "failed" })
        .eq("checkout_id", checkoutId);
      console.log(`[tranzila-notify] payment failed for ${checkoutId}, code=${responseCode}`);
      return new Response("OK", { status: 200, headers: corsHeaders });
    }

    // Idempotency: if bookings already exist for this checkout, skip
    const { count: existing } = await supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("checkout_id", checkoutId);

    if ((existing ?? 0) > 0) {
      console.log(`[tranzila-notify] bookings already created for ${checkoutId}`);
      return new Response("OK", { status: 200, headers: corsHeaders });
    }

    const confirmationCode =
      params["ConfirmationCode"] ?? params["confirmationcode"] ?? null;

    const items = (pending.items as Array<{
      date: string;
      time: string;
      stationType: string;
      price: number;
      station_index: number;
    }>) ?? [];

    const rows = items.map((it) => ({
      user_id: pending.user_id,
      session_date: it.date,
      session_time: it.time,
      station_type: it.stationType,
      station_index: it.station_index,
      price_ils: it.price,
      payment_status: "paid",
      checkout_id: checkoutId,
      stripe_session_id: confirmationCode,
      guest_name: pending.guest_name,
      guest_phone: pending.guest_phone,
      guest_email: pending.guest_email,
      coupon_id: pending.coupon_id ?? null,
      discount_amount_ils: pending.discount_amount_ils ?? 0,
      gift_card_id: pending.gift_card_id ?? null,
      notes: pending.notes ?? null,
    }));

    const { error: insertErr } = await supabase.from("bookings").insert(rows);
    if (insertErr) {
      console.error("[tranzila-notify] booking insert error:", insertErr);
      return new Response("db error", { status: 500, headers: corsHeaders });
    }

    // If a gift card was used, deduct sessions + record redemption
    if (pending.gift_card_id && (pending.gift_card_sessions_used ?? 0) > 0) {
      const { data: card } = await supabase
        .from("gift_cards")
        .select("sessions_remaining")
        .eq("id", pending.gift_card_id)
        .maybeSingle();
      const used = pending.gift_card_sessions_used as number;
      const newRemaining = Math.max(0, (card?.sessions_remaining ?? 0) - used);
      await supabase
        .from("gift_cards")
        .update({
          sessions_remaining: newRemaining,
          status: newRemaining === 0 ? "redeemed" : "active",
          redeemed_at: newRemaining === 0 ? new Date().toISOString() : null,
          redeemed_by_user_id: pending.user_id ?? null,
        })
        .eq("id", pending.gift_card_id);
      await supabase.from("gift_card_redemptions").insert({
        gift_card_id: pending.gift_card_id,
        user_id: pending.user_id ?? null,
        recipient_name: pending.guest_name ?? null,
        recipient_email: pending.guest_email ?? null,
        recipient_phone: pending.guest_phone ?? null,
      });
    }

    // If a coupon was used, record redemption + bump used_count
    if (pending.coupon_id) {
      await supabase.from("coupon_redemptions").insert({
        coupon_id: pending.coupon_id,
        customer_email: pending.guest_email?.toLowerCase() ?? null,
        customer_phone: pending.guest_phone ?? null,
        user_id: pending.user_id,
        checkout_id: checkoutId,
      });
      // Atomic increment via SQL function would be ideal; do best-effort here
      const { data: c } = await supabase
        .from("coupons")
        .select("used_count")
        .eq("id", pending.coupon_id)
        .maybeSingle();
      if (c) {
        await supabase
          .from("coupons")
          .update({ used_count: (c.used_count ?? 0) + 1 })
          .eq("id", pending.coupon_id);
      }
    }

    await supabase
      .from("pending_checkouts")
      .update({ status: "completed" })
      .eq("checkout_id", checkoutId);

    console.log(`[tranzila-notify] created ${rows.length} bookings for ${checkoutId}`);
    return new Response("OK", { status: 200, headers: corsHeaders });
  } catch (e) {
    console.error("[tranzila-notify] error:", e);
    return new Response("error", { status: 500, headers: corsHeaders });
  }
});
