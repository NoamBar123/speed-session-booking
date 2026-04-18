// Returns slot availability for a given date.
// Combines paid bookings + active pending checkouts so a slot is shown as taken
// while another customer is in the payment flow.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const date = url.searchParams.get("date");
    if (!date) {
      return new Response(JSON.stringify({ error: "missing date" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const counts: Record<string, number> = {};
    const bump = (date: string, time: string, stationType: string) => {
      const key = `${date}_${time.slice(0, 5)}_${stationType}`;
      counts[key] = (counts[key] ?? 0) + 1;
    };

    const { data: paidBookings } = await supabase
      .from("bookings")
      .select("session_date, session_time, station_type")
      .eq("session_date", date)
      .eq("payment_status", "paid");

    (paidBookings ?? []).forEach((b: any) =>
      bump(b.session_date, b.session_time, b.station_type),
    );

    // Active checkouts (not yet expired) — count their items for the same date
    const { data: activeCheckouts } = await supabase
      .from("pending_checkouts")
      .select("items, expires_at, status")
      .gt("expires_at", new Date().toISOString())
      .eq("status", "awaiting_payment");

    (activeCheckouts ?? []).forEach((c: any) => {
      const arr = (c.items ?? []) as Array<{
        date: string;
        time: string;
        stationType: string;
      }>;
      arr.forEach((it) => {
        if (it.date === date) bump(it.date, it.time, it.stationType);
      });
    });

    return new Response(JSON.stringify({ counts }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[availability] error:", e);
    return new Response(JSON.stringify({ error: "internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
