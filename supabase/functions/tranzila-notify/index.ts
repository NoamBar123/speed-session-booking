// Tranzila notify_url webhook handler
// Tranzila sends a POST with form-encoded fields after successful payment.
// We verify the response code and update all bookings tied to this checkout_id.
// Docs: https://docs.tranzila.com/v1/docs/transaction-notification

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    // Tranzila sends application/x-www-form-urlencoded
    const contentType = req.headers.get("content-type") ?? "";
    let params: Record<string, string> = {};

    if (contentType.includes("application/x-www-form-urlencoded")) {
      const text = await req.text();
      const usp = new URLSearchParams(text);
      usp.forEach((v, k) => (params[k] = v));
    } else if (contentType.includes("application/json")) {
      params = await req.json();
    } else {
      // Fallback: try query string
      const url = new URL(req.url);
      url.searchParams.forEach((v, k) => (params[k] = v));
    }

    console.log("[tranzila-notify] received:", JSON.stringify(params));

    // Tranzila success indicator: Response == "000"
    const responseCode = params["Response"] ?? params["response"] ?? "";
    const checkoutId = params["checkout_id"] ?? params["udf1"] ?? "";

    if (!checkoutId) {
      console.error("[tranzila-notify] missing checkout_id");
      return new Response("missing checkout_id", { status: 400, headers: corsHeaders });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    if (responseCode === "000") {
      const confirmationCode = params["ConfirmationCode"] ?? params["confirmationcode"] ?? null;
      const { error } = await supabase
        .from("bookings")
        .update({
          payment_status: "paid",
          stripe_session_id: confirmationCode, // reuse this column for Tranzila confirmation
        })
        .eq("checkout_id", checkoutId);

      if (error) {
        console.error("[tranzila-notify] db update error:", error);
        return new Response("db error", { status: 500, headers: corsHeaders });
      }

      console.log(`[tranzila-notify] marked checkout_id=${checkoutId} as paid`);
      return new Response("OK", { status: 200, headers: corsHeaders });
    } else {
      // Payment failed/declined — mark as failed
      await supabase
        .from("bookings")
        .update({ payment_status: "failed" })
        .eq("checkout_id", checkoutId);

      console.log(`[tranzila-notify] payment failed for checkout_id=${checkoutId}, code=${responseCode}`);
      return new Response("OK", { status: 200, headers: corsHeaders });
    }
  } catch (e) {
    console.error("[tranzila-notify] error:", e);
    return new Response("error", { status: 500, headers: corsHeaders });
  }
});
