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
    const STATION_CAPACITY: Record<string, number> = {
      formula: 3,
      gt: 3,
      motogp: 2,
      flight: 2,
      wheelie: 1,
    };
    const ALL_STATION_TYPES = Object.keys(STATION_CAPACITY);

    const bump = (date: string, time: string, stationType: string) => {
      const key = `${date}_${time.slice(0, 5)}_${stationType}`;
      counts[key] = (counts[key] ?? 0) + 1;
      // Flight runs on GT hardware — bump the other side too so cross-blocking works
      if (stationType === "flight") {
        const otherKey = `${date}_${time.slice(0, 5)}_gt`;
        counts[otherKey] = (counts[otherKey] ?? 0) + 1;
      } else if (stationType === "gt") {
        const otherKey = `${date}_${time.slice(0, 5)}_flight`;
        counts[otherKey] = (counts[otherKey] ?? 0) + 1;
      }
    };

    const { data: paidBookings } = await supabase
      .from("bookings")
      .select("session_date, session_time, station_type")
      .eq("session_date", date)
      .in("payment_status", ["pending", "paid"]);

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

    // Also include blocked slots
    const { data: blocks } = await supabase
      .from("blocked_slots")
      .select("*")
      .eq("block_date", date);

    (blocks ?? []).forEach((b: any) => {
      const day = new Date(date + "T00:00:00").getDay();
      // Only Tue(2), Wed(3), Thu(4), Sat(6) are open
      if (![2, 3, 4, 6].includes(day)) return;
      const startHour = day === 6 ? 12 : 17;
      const endHour = 22;
      const slots: string[] = [];
      for (let h = startHour; h < endHour; h++) {
        slots.push(`${String(h).padStart(2, "0")}:00`);
        slots.push(`${String(h).padStart(2, "0")}:30`);
      }
      const stationTypes = b.station_type ? [b.station_type] : ALL_STATION_TYPES;
      slots.forEach((time) => {
        const t = time + ":00";
        if (b.start_time && t < b.start_time) return;
        if (b.end_time && t >= b.end_time) return;
        stationTypes.forEach((st) => {
          // If specific station_index, only block 1; otherwise block full capacity
          const cnt = b.station_index ? 1 : STATION_CAPACITY[st] ?? 1;
          for (let i = 0; i < cnt; i++) bump(date, time, st);
        });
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
