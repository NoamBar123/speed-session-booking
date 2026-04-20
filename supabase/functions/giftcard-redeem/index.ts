// Authenticated endpoint: redeems a gift card by converting it into a package_purchase
// for the current user. Marks the card as redeemed.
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
    const { code, recipient_name, recipient_email, recipient_phone } = await req.json();
    if (!code) return json({ error: "קוד מתנה נדרש" }, 400);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Try to identify the user from JWT (optional)
    let userId: string | null = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const token = authHeader.replace("Bearer ", "");
      const { data: u } = await supabase.auth.getUser(token);
      userId = u?.user?.id ?? null;
    }

    if (!recipient_name || String(recipient_name).trim().length < 2) {
      return json({ error: "שם נדרש" }, 400);
    }
    if (!recipient_phone || String(recipient_phone).trim().length < 9) {
      return json({ error: "טלפון נדרש" }, 400);
    }

    const { data: card } = await supabase
      .from("gift_cards")
      .select("*")
      .ilike("code", String(code).trim())
      .maybeSingle();

    if (!card) return json({ error: "קוד מתנה לא קיים" }, 404);
    if (card.payment_status !== "paid") {
      return json({ error: "כרטיס המתנה טרם שולם" }, 400);
    }
    if (card.status !== "active") {
      return json({ error: "כרטיס המתנה כבר מומש או אינו פעיל" }, 400);
    }
    if (card.expires_at && new Date(card.expires_at).getTime() < Date.now()) {
      return json({ error: "פג תוקף כרטיס המתנה" }, 400);
    }

    // Create a package_purchase from this gift card
    const { data: purchase, error: purchaseErr } = await supabase
      .from("package_purchases")
      .insert({
        package_id: card.package_id,
        sessions_total: card.sessions_total,
        sessions_used: 0,
        amount_paid_ils: card.amount_paid_ils,
        customer_name: String(recipient_name).trim().slice(0, 100),
        customer_email: recipient_email ? String(recipient_email).trim().toLowerCase().slice(0, 255) : null,
        customer_phone: String(recipient_phone).trim().slice(0, 20),
        user_id: userId,
        status: "active",
        checkout_id: `redeemed_gc_${card.id}`,
      })
      .select("id")
      .single();

    if (purchaseErr) {
      console.error("[giftcard-redeem] purchase error:", purchaseErr);
      return json({ error: "שגיאה ביצירת כרטיסייה" }, 500);
    }

    // Mark card as redeemed
    const { error: updErr } = await supabase
      .from("gift_cards")
      .update({
        status: "redeemed",
        sessions_remaining: 0,
        redeemed_at: new Date().toISOString(),
        redeemed_by_user_id: userId,
        redeemed_into_package_purchase_id: purchase.id,
      })
      .eq("id", card.id);

    if (updErr) {
      console.error("[giftcard-redeem] update error:", updErr);
      return json({ error: "שגיאה בעדכון הכרטיס" }, 500);
    }

    // Log the redemption
    await supabase.from("gift_card_redemptions").insert({
      gift_card_id: card.id,
      user_id: userId,
      recipient_name: String(recipient_name).trim(),
      recipient_email: recipient_email ? String(recipient_email).trim().toLowerCase() : null,
      recipient_phone: String(recipient_phone).trim(),
      package_purchase_id: purchase.id,
    });

    return json({
      ok: true,
      sessions_added: card.sessions_total,
      package_name: card.package_snapshot?.name ?? "כרטיסייה",
      purchase_id: purchase.id,
    });
  } catch (e) {
    console.error("[giftcard-redeem] error:", e);
    return json({ error: "internal error" }, 500);
  }
});
