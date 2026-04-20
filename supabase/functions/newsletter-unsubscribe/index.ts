// Public endpoint: handle unsubscribe links from newsletter emails.
// Token is a base64url(email) to keep links self-contained without a token table.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const decode = (token: string): string | null => {
  try {
    const b64 = token.replace(/-/g, "+").replace(/_/g, "/");
    const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
    return atob(b64 + pad);
  } catch {
    return null;
  }
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token");
    if (!token) {
      return new Response("Missing token", { status: 400, headers: corsHeaders });
    }
    const email = decode(token);
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return new Response("Invalid token", { status: 400, headers: corsHeaders });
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

    // Return a friendly HTML page in Hebrew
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
    <p>הסרנו את <strong>${email}</strong> מרשימת התפוצה של DRS.</p>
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
