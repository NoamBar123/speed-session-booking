// Returns the Tranzila iframe URL with the supplier name from server secrets
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  try {
    const { checkoutId, amountIls, contactName, contactPhone, contactEmail, pdesc } = await req.json();

    if (!checkoutId || !amountIls) {
      return new Response(JSON.stringify({ error: "missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supplier = Deno.env.get("TRANZILA_SUPPLIER");
    if (!supplier) {
      return new Response(JSON.stringify({ error: "TRANZILA_SUPPLIER not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build Tranzila notify URL (our webhook)
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const notifyUrl = `${supabaseUrl}/functions/v1/tranzila-notify`;

    const params = new URLSearchParams({
      sum: String(amountIls),
      currency: "1", // ILS
      cred_type: "1",
      tranmode: "AK",
      lang: "il",
      udf1: checkoutId,
      notify_url_address: notifyUrl,
      contact: contactName || "",
      pdesc: pdesc || `הזמנת סשן סימולטור · ${amountIls} ₪`,
    });
    if (contactEmail) params.set("email", contactEmail);
    if (contactPhone) params.set("pmntel", contactPhone);

    const iframeUrl = `https://direct.tranzila.com/${supplier}/iframenew.php?${params.toString()}`;

    return new Response(JSON.stringify({ iframeUrl }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[tranzila-checkout] error:", e);
    return new Response(JSON.stringify({ error: "internal error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
