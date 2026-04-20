// Public endpoint: look up a gift card by ID (after purchase) or by code (for redemption check).
// Returns sanitized info (no buyer phone/email exposed when looked up by code).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), {
    status: s,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const { id, code } = await req.json();
    if (!id && !code) return json({ error: "Missing id or code" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    let query = supabase.from("gift_cards").select("*");
    if (id) {
      query = query.eq("id", String(id));
    } else {
      query = query.ilike("code", String(code).trim());
    }

    const { data: card } = await query.maybeSingle();
    if (!card) return json({ found: false, error: "כרטיס מתנה לא נמצא" }, 404);

    // Don't expose private buyer info when looked up by code (redemption flow)
    const lookedUpByCode = !id && !!code;
    const safeCard = {
      id: card.id,
      code: card.code,
      package_snapshot: card.package_snapshot,
      sessions_total: card.sessions_total,
      sessions_remaining: card.sessions_remaining,
      amount_paid_ils: card.amount_paid_ils,
      payment_status: card.payment_status,
      status: card.status,
      expires_at: card.expires_at,
      personal_message: card.personal_message,
      recipient_name: card.recipient_name,
      buyer_name: lookedUpByCode ? null : card.buyer_name,
      buyer_email: lookedUpByCode ? null : card.buyer_email,
      buyer_phone: lookedUpByCode ? null : card.buyer_phone,
      recipient_email: lookedUpByCode ? null : card.recipient_email,
      created_at: card.created_at,
    };

    return json({ found: true, card: safeCard });
  } catch (e) {
    console.error("[giftcard-lookup] error:", e);
    return json({ error: "internal error" }, 500);
  }
});
