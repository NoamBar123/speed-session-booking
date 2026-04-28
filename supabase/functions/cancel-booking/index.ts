import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Unauthorized" }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify the user
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) return json({ error: "Unauthorized" }, 401);

    const { booking_id } = await req.json();
    if (!booking_id || typeof booking_id !== "string") {
      return json({ error: "Missing booking_id" }, 400);
    }

    const admin = createClient(supabaseUrl, serviceKey);

    // Verify ownership and that booking is in the future
    const { data: booking, error: fetchErr } = await admin
      .from("bookings")
      .select("id, user_id, session_date, payment_status")
      .eq("id", booking_id)
      .maybeSingle();

    if (fetchErr || !booking) return json({ error: "Booking not found" }, 404);
    if (booking.user_id !== userData.user.id) return json({ error: "Forbidden" }, 403);

    const today = new Date().toISOString().slice(0, 10);
    if (booking.session_date < today) {
      return json({ error: "Cannot cancel past bookings" }, 400);
    }

    const { error: delErr } = await admin.from("bookings").delete().eq("id", booking_id);
    if (delErr) return json({ error: delErr.message }, 500);

    return json({ ok: true });
  } catch (err) {
    console.error("[cancel-booking] error:", err);
    return json({ error: "Internal error" }, 500);
  }
});
