// Public endpoint: handle unsubscribe links from newsletter emails.
// Token format: base64url(email) + "." + base64url(HMAC-SHA256(email, NEWSLETTER_UNSUB_SECRET))
// The HMAC signature prevents anyone from forging an unsubscribe URL for arbitrary emails.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const b64urlDecode = (s: string): Uint8Array | null => {
  try {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
    const bin = atob(b64 + pad);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
};

// Constant-time comparison to avoid timing attacks
const timingSafeEqual = (a: Uint8Array, b: Uint8Array): boolean => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
};

const verifyToken = async (token: string): Promise<string | null> => {
  const secret = Deno.env.get("NEWSLETTER_UNSUB_SECRET");
  if (!secret) {
    console.error("[newsletter-unsubscribe] NEWSLETTER_UNSUB_SECRET not configured");
    return null;
  }
  const [emailPart, sigPart] = token.split(".");
  if (!emailPart || !sigPart) return null;
  const emailBytes = b64urlDecode(emailPart);
  const sigBytes = b64urlDecode(sigPart);
  if (!emailBytes || !sigBytes) return null;
  const email = new TextDecoder().decode(emailBytes);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 255) return null;

  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const expected = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, enc.encode(email)),
  );
  if (!timingSafeEqual(expected, sigBytes)) return null;
  return email;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");
    if (!token) {
      return new Response("Missing token", { status: 400, headers: corsHeaders });
    }
    const email = await verifyToken(token);
    if (!email) {
      return new Response("Invalid or forged token", { status: 400, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    await supabase
      .from("newsletter_subscribers")
      .update({
        status: "unsubscribed",
        unsubscribed_at: new Date().toISOString(),
      })
      .eq("email", email.toLowerCase());

    const html = `<!doctype html>
<html lang="he" dir="rtl">
<head>
  <meta charset="utf-8" />
  <title>הוסרת מהרשימה</title>
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background:#0a0a0a; color:#eee; display:grid; place-items:center; min-height:100vh; margin:0; padding:1rem; }
    .card { background:#171717; border:1px solid #333; padding:2rem; max-width:420px; text-align:center; }
    h1 { color:#dc2626; margin:0 0 1rem; font-size:1.5rem; }
    p { color:#aaa; line-height:1.6; }
    a { color:#dc2626; }
  </style>
</head>
<body>
  <div class="card">
    <h1>הוסרת מהרשימה ✓</h1>
    <p>הסרנו את <strong>${email.replace(/[<>"']/g, "")}</strong> מרשימת התפוצה של DRS.</p>
    <p>לא נשלח אליך עוד אימיילים שיווקיים.</p>
    <p><a href="https://wa.me/972548938266">צור קשר ב-WhatsApp</a></p>
  </div>
</body>
</html>`;
    return new Response(html, {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "text/html; charset=utf-8" },
    });
  } catch (e) {
    console.error("[newsletter-unsubscribe] error:", e);
    return new Response("Error", { status: 500, headers: corsHeaders });
  }
});
