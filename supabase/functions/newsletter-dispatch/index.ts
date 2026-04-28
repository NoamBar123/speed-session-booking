// Newsletter dispatcher.
// Two modes:
//  1) Body { campaignId } → send a specific campaign now (called from admin).
//  2) No body → cron mode: scan for `scheduled` campaigns whose scheduled_for is past, send them.
//
// Sends marketing emails via Resend (requires RESEND_API_KEY + verified domain).
// If RESEND_API_KEY is missing, marks the campaign as failed with a clear error message.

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

const FROM_EMAIL = Deno.env.get("NEWSLETTER_FROM_EMAIL") || "DRS Simulators <onboarding@resend.dev>";

const b64url = (bytes: Uint8Array) => {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

// Sign the (lowercased) email with HMAC-SHA256 so unsubscribe tokens cannot be forged.
const signUnsubToken = async (email: string): Promise<string> => {
  const secret = Deno.env.get("NEWSLETTER_UNSUB_SECRET");
  if (!secret) throw new Error("NEWSLETTER_UNSUB_SECRET not configured");
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const lower = email.toLowerCase();
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(lower)));
  // Token format: base64url(email) + "." + base64url(sig)
  return `${b64url(enc.encode(lower))}.${b64url(sig)}`;
};

const buildHtml = (
  bodyHtml: string,
  unsubUrl: string,
  recipientEmail: string,
) => {
  const safeEmail = recipientEmail.replace(/[<>"']/g, "");
  return `<!doctype html>
<html lang="he" dir="rtl">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#ffffff;font-family:Arial,sans-serif;color:#222;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
    <tr><td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;">
        <tr><td style="padding:24px;font-size:16px;line-height:1.6;color:#222;">
          ${bodyHtml}
        </td></tr>
        <tr><td style="padding:24px;border-top:1px solid #eee;font-size:12px;color:#888;text-align:center;">
          <p style="margin:0 0 8px;">קיבלת מייל זה כי נרשמת למועדון DRS Simulators.</p>
          <p style="margin:0;">
            <a href="${unsubUrl}" style="color:#888;text-decoration:underline;">להסרה מהרשימה</a>
            &nbsp;·&nbsp;
            <span>${safeEmail}</span>
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
};

async function sendCampaign(
  supabase: ReturnType<typeof createClient>,
  campaignId: string,
) {
  const { data: campaign, error: cErr } = await supabase
    .from("newsletter_campaigns")
    .select("*")
    .eq("id", campaignId)
    .maybeSingle();
  if (cErr || !campaign) {
    console.error("[newsletter-dispatch] campaign not found:", campaignId);
    return;
  }

  const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
  if (!RESEND_API_KEY) {
    console.error("[newsletter-dispatch] RESEND_API_KEY missing");
    await supabase
      .from("newsletter_campaigns")
      .update({
        status: "failed",
        sent_at: new Date().toISOString(),
      })
      .eq("id", campaignId);
    return;
  }

  // Fetch active subscribers
  const { data: subscribers, error: sErr } = await supabase
    .from("newsletter_subscribers")
    .select("email, full_name")
    .eq("status", "active");
  if (sErr) {
    console.error("[newsletter-dispatch] subs fetch error", sErr);
    return;
  }

  const total = subscribers?.length ?? 0;
  await supabase
    .from("newsletter_campaigns")
    .update({ status: "sending", recipients_total: total })
    .eq("id", campaignId);

  let sent = 0;
  let failed = 0;
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;

  // Send sequentially with a tiny delay to respect rate limits
  for (const sub of subscribers ?? []) {
    const unsubUrl = `${supabaseUrl}/functions/v1/newsletter-unsubscribe?token=${await signUnsubToken(sub.email)}`;
    const html = buildHtml(campaign.body_html, unsubUrl, sub.email);
    try {
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: FROM_EMAIL,
          to: [sub.email],
          subject: campaign.subject,
          html,
          text: campaign.body_text || undefined,
          headers: {
            "List-Unsubscribe": `<${unsubUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        }),
      });
      if (resp.ok) {
        sent += 1;
      } else {
        failed += 1;
        const t = await resp.text();
        console.error(`[newsletter-dispatch] send fail ${sub.email}`, resp.status, t);
      }
    } catch (e) {
      failed += 1;
      console.error(`[newsletter-dispatch] send error ${sub.email}`, e);
    }
    // 100ms between sends → ~10/sec, well within Resend limits
    await new Promise((r) => setTimeout(r, 100));
  }

  await supabase
    .from("newsletter_campaigns")
    .update({
      status: failed === total && total > 0 ? "failed" : "sent",
      sent_at: new Date().toISOString(),
      recipients_sent: sent,
      recipients_failed: failed,
    })
    .eq("id", campaignId);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    let campaignId: string | undefined;
    if (req.method === "POST") {
      try {
        const body = await req.json();
        campaignId = body?.campaignId;
      } catch {
        // empty body — cron mode
      }
    }

    if (campaignId) {
      // Run async — don't block the caller for long sends
      EdgeRuntime.waitUntil(sendCampaign(supabase, campaignId));
      return json({ ok: true, mode: "immediate", campaignId });
    }

    // Cron mode: pick scheduled campaigns due now
    const { data: due } = await supabase
      .from("newsletter_campaigns")
      .select("id")
      .eq("status", "scheduled")
      .lte("scheduled_for", new Date().toISOString())
      .limit(5);

    for (const c of due ?? []) {
      EdgeRuntime.waitUntil(sendCampaign(supabase, c.id));
    }
    return json({ ok: true, mode: "cron", picked: (due ?? []).length });
  } catch (e) {
    console.error("[newsletter-dispatch] error:", e);
    return json({ error: "internal" }, 500);
  }
});
