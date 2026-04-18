// Returns the Tranzila iframe URL with the supplier name from server secrets.
// Stores cart items in pending_checkouts — bookings are only created after payment is confirmed.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CheckoutItem {
  date: string;
  time: string;
  stationType: string;
  price: number;
}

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
      amountIls,
      contactName,
      contactPhone,
      contactEmail,
      pdesc,
      items,
      userId,
    } = await req.json();

    if (!checkoutId || !amountIls || !Array.isArray(items) || items.length === 0) {
      return new Response(JSON.stringify({ error: "missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Validate items shape and that requested slots still have capacity
    const STATION_CAPACITY: Record<string, number> = {
      formula: 3,
      gt: 3,
      motogp: 2,
    };

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Group requested items by slot (date/time/stationType) and assign station_index
    const slotCounts = new Map<string, number>();
    const itemsWithIndex: Array<CheckoutItem & { station_index: number }> = [];
    for (const it of items as CheckoutItem[]) {
      if (!it?.date || !it?.time || !it?.stationType || typeof it?.price !== "number") {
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
      itemsWithIndex.push({ ...it, station_index });
    }

    // Verify available capacity vs existing paid/pending bookings + other in-flight checkouts
    const slotKeys = Array.from(slotCounts.keys());
    const dates = [...new Set(slotKeys.map((k) => k.split("|")[0]))];

    const { data: existingBookings } = await supabase
      .from("bookings")
      .select("session_date, session_time, station_type")
      .in("session_date", dates)
      .in("payment_status", ["paid"]);

    const existingCounts = new Map<string, number>();
    (existingBookings ?? []).forEach((b: any) => {
      const key = `${b.session_date}|${(b.session_time as string).slice(0, 5)}|${b.station_type}`;
      existingCounts.set(key, (existingCounts.get(key) ?? 0) + 1);
    });

    // Also count active pending_checkouts (not expired) to prevent overbooking races
    const { data: activeCheckouts } = await supabase
      .from("pending_checkouts")
      .select("items")
      .gt("expires_at", new Date().toISOString())
      .eq("status", "awaiting_payment");

    (activeCheckouts ?? []).forEach((c: any) => {
      const arr = (c.items as CheckoutItem[]) ?? [];
      arr.forEach((it) => {
        const key = `${it.date}|${it.time}|${it.stationType}`;
        existingCounts.set(key, (existingCounts.get(key) ?? 0) + 1);
      });
    });

    for (const [slotKey, requested] of slotCounts.entries()) {
      const [, , stationType] = slotKey.split("|");
      const cap = STATION_CAPACITY[stationType];
      const taken = existingCounts.get(slotKey) ?? 0;
      if (taken + requested > cap) {
        return new Response(
          JSON.stringify({ error: "slot_unavailable", slotKey }),
          {
            status: 409,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          },
        );
      }
    }

    // Persist the pending checkout (used by tranzila-notify webhook to create bookings on success)
    const { error: insertErr } = await supabase.from("pending_checkouts").insert({
      checkout_id: checkoutId,
      user_id: userId ?? null,
      guest_name: contactName || null,
      guest_phone: contactPhone || null,
      guest_email: contactEmail || null,
      amount_ils: amountIls,
      items: itemsWithIndex,
    });
    if (insertErr) {
      console.error("[tranzila-checkout] failed to insert pending checkout:", insertErr);
      return new Response(JSON.stringify({ error: "internal error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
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
      sum: String(amountIls),
      currency: "1",
      cred_type: "1",
      tranmode: "AK",
      lang: "il",
      udf1: checkoutId,
      notify_url_address: notifyUrl,
      contact: contactName || "",
      pdesc: pdesc || `הזמנת סשן סימולטור · ${amountIls} ₪`,
    });
    if (contactEmail) params.set("email", contactEmail);
    if (contactPhone) params.set("pmntel", contactPhone);

    const iframeUrl = `https://direct.tranzila.com/${supplier}/iframenew.php?${params.toString()}`;

    return new Response(JSON.stringify({ iframeUrl }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[tranzila-checkout] error:", e);
    return new Response(JSON.stringify({ error: "internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
