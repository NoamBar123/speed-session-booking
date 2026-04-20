// Public endpoint: validate a gift card code for use at checkout.
// Returns sessions remaining + per-session estimated value (for UI preview only).
// The actual deduction happens server-side in tranzila-checkout.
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
    const { code } = await req.json();
    if (!code || typeof code !== "string") {
      return json({ valid: false, reason: "קוד חסר" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const normalized = code.trim().toUpperCase();
    const { data: card } = await supabase
      .from("gift_cards")
      .select(
        "id, code, status, payment_status, sessions_remaining, sessions_total, expires_at, package_snapshot, amount_paid_ils",
      )
      .ilike("code", normalized)
      .maybeSingle();

    if (!card) {
      return json({ valid: false, reason: "כרטיס מתנה לא נמצא" });
    }
    if (card.payment_status !== "paid") {
      return json({ valid: false, reason: "הכרטיס טרם שולם" });
    }
    if (card.status !== "active") {
      return json({ valid: false, reason: "כרטיס לא פעיל" });
    }
    if (card.expires_at && new Date(card.expires_at).getTime() < Date.now()) {
      return json({ valid: false, reason: "תוקף הכרטיס פג" });
    }
    if ((card.sessions_remaining ?? 0) < 1) {
      return json({ valid: false, reason: "אין סשנים זמינים בכרטיס" });
    }

    return json({
      valid: true,
      card: {
        id: card.id,
        code: card.code,
        sessions_remaining: card.sessions_remaining,
        sessions_total: card.sessions_total,
        package_name: (card.package_snapshot as any)?.name ?? null,
        expires_at: card.expires_at,
      },
    });
  } catch (e) {
    console.error("[giftcard-validate] error:", e);
    return json({ valid: false, reason: "שגיאה פנימית" }, 500);
  }
});
