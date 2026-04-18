// Admin bookings endpoint: validates a shared password and returns bookings for a date.
// The password lives only in the ADMIN_PANEL_PASSWORD secret — never exposed to the client.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-admin-password",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const adminPassword = Deno.env.get("ADMIN_PANEL_PASSWORD");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!adminPassword || !supabaseUrl || !serviceKey) {
      return new Response(
        JSON.stringify({ error: "Server not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const provided = req.headers.get("x-admin-password") ?? "";
    if (provided !== adminPassword) {
      return new Response(
        JSON.stringify({ error: "סיסמה שגויה" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json().catch(() => ({}));
    const date = typeof body.date === "string" ? body.date : null;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return new Response(
        JSON.stringify({ error: "Invalid date" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use service role to read bookings + join profile data for authenticated bookings
    const supabase = createClient(supabaseUrl, serviceKey);

    const { data: bookings, error } = await supabase
      .from("bookings")
      .select(
        "id, session_date, session_time, station_type, station_index, price_ils, status, payment_status, guest_name, guest_phone, guest_email, user_id, created_at"
      )
      .eq("session_date", date)
      .in("payment_status", ["pending", "paid"])
      .order("session_time", { ascending: true });

    if (error) throw error;

    // Resolve user profile for authenticated bookings
    const userIds = Array.from(
      new Set((bookings ?? []).map((b: any) => b.user_id).filter(Boolean))
    );
    let profileMap: Record<string, { full_name: string | null; phone: string | null; email: string | null }> = {};
    if (userIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("user_id, full_name, phone, email")
        .in("user_id", userIds);
      (profiles ?? []).forEach((p: any) => {
        profileMap[p.user_id] = { full_name: p.full_name, phone: p.phone, email: p.email };
      });
    }

    const enriched = (bookings ?? []).map((b: any) => {
      const profile = b.user_id ? profileMap[b.user_id] : null;
      return {
        ...b,
        customer_name: b.guest_name ?? profile?.full_name ?? null,
        customer_phone: b.guest_phone ?? profile?.phone ?? null,
        customer_email: b.guest_email ?? profile?.email ?? null,
        is_guest: !b.user_id,
      };
    });

    return new Response(
      JSON.stringify({ bookings: enriched }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("admin-bookings error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
