// Public endpoint: creates a Tranzila checkout session for buying a gift card.
// Stores a pending gift_cards row that will be activated by tranzila-notify on payment.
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

const generateCode = (): string => {
  // Format: GIFT-XXXX-XXXX (no ambiguous chars). CSPRNG via crypto.getRandomValues.
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = (n: number) => {
    const buf = new Uint32Array(n);
    crypto.getRandomValues(buf);
    return Array.from(buf, (v) => chars[v % chars.length]).join("");
  };
  return `GIFT-${part(4)}-${part(4)}`;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const {
      package_id,
      buyer_name,
      buyer_email,
      buyer_phone,
      recipient_name,
      recipient_email,
      recipient_phone,
      personal_message,
    } = await req.json();

    // Validation
    if (!package_id) return json({ error: "חובה לבחור חבילה" }, 400);
    if (!buyer_name || typeof buyer_name !== "string" || buyer_name.trim().length < 2) {
      return json({ error: "שם הקונה נדרש" }, 400);
    }
    if (!buyer_phone || typeof buyer_phone !== "string" || buyer_phone.trim().length < 9) {
      return json({ error: "טלפון הקונה נדרש" }, 400);
    }
    const cleanBuyerEmail = buyer_email ? String(buyer_email).trim().toLowerCase() : null;
    if (cleanBuyerEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanBuyerEmail)) {
      return json({ error: "אימייל לא תקין" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Load package
    const { data: pkg, error: pkgErr } = await supabase
      .from("packages")
      .select("id, name, sessions_count, price_ils, active")
      .eq("id", package_id)
      .maybeSingle();
    if (pkgErr || !pkg || !pkg.active) {
      return json({ error: "חבילה לא נמצאה" }, 404);
    }

    // Generate unique code (retry up to 5 times)
    let code = generateCode();
    for (let i = 0; i < 5; i++) {
      const { data: exists } = await supabase
        .from("gift_cards")
        .select("id")
        .eq("code", code)
        .maybeSingle();
      if (!exists) break;
      code = generateCode();
    }

    // Expires in 1 year by default
    const expiresAt = new Date();
    expiresAt.setFullYear(expiresAt.getFullYear() + 1);

    const checkoutId = `gc_${crypto.randomUUID()}`;

    const { data: card, error: insErr } = await supabase
      .from("gift_cards")
      .insert({
        code,
        package_id: pkg.id,
        package_snapshot: {
          name: pkg.name,
          sessions_count: pkg.sessions_count,
          price_ils: pkg.price_ils,
        },
        buyer_name: buyer_name.trim().slice(0, 100),
        buyer_email: cleanBuyerEmail,
        buyer_phone: buyer_phone.trim().slice(0, 20),
        recipient_name: recipient_name ? String(recipient_name).trim().slice(0, 100) : null,
        recipient_email: recipient_email ? String(recipient_email).trim().toLowerCase().slice(0, 255) : null,
        recipient_phone: recipient_phone ? String(recipient_phone).trim().slice(0, 20) : null,
        personal_message: personal_message ? String(personal_message).trim().slice(0, 500) : null,
        amount_paid_ils: pkg.price_ils,
        sessions_total: pkg.sessions_count,
        sessions_remaining: pkg.sessions_count,
        checkout_id: checkoutId,
        payment_status: "pending",
        status: "active",
        expires_at: expiresAt.toISOString(),
      })
      .select("id, code")
      .single();

    if (insErr) {
      console.error("[giftcard-checkout] insert error:", insErr);
      return json({ error: "שגיאה ביצירת כרטיס מתנה" }, 500);
    }

    // Build Tranzila checkout URL
    const supplier = Deno.env.get("TRANZILA_SUPPLIER");
    if (!supplier) return json({ error: "תשלומים לא מוגדרים" }, 500);

    const successUrl = `${req.headers.get("origin") ?? "https://drs.lovable.app"}/giftcard/success?card=${card.id}`;
    const failUrl = `${req.headers.get("origin") ?? "https://drs.lovable.app"}/gift-cards?failed=1`;

    const params = new URLSearchParams({
      sum: String(pkg.price_ils),
      currency: "1",
      cred_type: "1",
      tranmode: "A",
      lang: "il",
      pdesc: `כרטיס מתנה: ${pkg.name}`.slice(0, 60),
      contact: buyer_name.trim().slice(0, 50),
      email: cleanBuyerEmail ?? "",
      phone: buyer_phone.trim().slice(0, 20),
      success_url_address: successUrl,
      fail_url_address: failUrl,
      notify_url_address: `${Deno.env.get("SUPABASE_URL")}/functions/v1/tranzila-notify`,
      // Custom params for callback identification
      u71: `giftcard:${card.id}`,
    });

    const checkoutUrl = `https://direct.tranzila.com/${supplier}/iframenew.php?${params.toString()}`;

    return json({
      checkoutUrl,
      giftCardId: card.id,
      code: card.code,
    });
  } catch (e) {
    console.error("[giftcard-checkout] error:", e);
    return json({ error: "internal error" }, 500);
  }
});
