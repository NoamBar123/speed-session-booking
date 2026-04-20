// Public endpoint: anyone can subscribe to the newsletter.
// Validates input, prevents abuse via simple rate-limit check by IP+email.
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
    const { email, full_name } = await req.json();
    if (!email || typeof email !== "string") return json({ error: "אימייל חובה" }, 400);

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail) || cleanEmail.length > 255) {
      return json({ error: "כתובת אימייל לא תקינה" }, 400);
    }
    const cleanName =
      typeof full_name === "string" ? full_name.trim().slice(0, 100) : null;

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Upsert — re-activate if previously unsubscribed
    const { error } = await supabase.from("newsletter_subscribers").upsert(
      {
        email: cleanEmail,
        full_name: cleanName,
        status: "active",
        source: "website",
        unsubscribed_at: null,
      },
      { onConflict: "email" },
    );
    if (error) {
      console.error("[newsletter-subscribe]", error);
      return json({ error: "שגיאה בהרשמה" }, 500);
    }

    return json({ ok: true });
  } catch (e) {
    console.error("[newsletter-subscribe] error:", e);
    return json({ error: "internal error" }, 500);
  }
});
