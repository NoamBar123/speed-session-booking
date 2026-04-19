// Public endpoint to validate a coupon code at checkout time.
// Returns { valid, discount_percent, coupon_id } or { valid: false, reason }.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { code, email } = await req.json();
    if (!code) {
      return new Response(JSON.stringify({ valid: false, reason: "missing code" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const normalized = String(code).trim().toUpperCase();
    const { data: coupon } = await supabase
      .from("coupons")
      .select("*")
      .ilike("code", normalized)
      .maybeSingle();

    if (!coupon) {
      return new Response(
        JSON.stringify({ valid: false, reason: "קוד קופון לא קיים" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (!coupon.active) {
      return new Response(
        JSON.stringify({ valid: false, reason: "הקופון אינו פעיל" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
      return new Response(
        JSON.stringify({ valid: false, reason: "פג תוקף הקופון" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (coupon.max_uses != null && coupon.used_count >= coupon.max_uses) {
      return new Response(
        JSON.stringify({ valid: false, reason: "הקופון נוצל במלואו" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }
    if (coupon.one_per_customer && email) {
      const { count } = await supabase
        .from("coupon_redemptions")
        .select("id", { count: "exact", head: true })
        .eq("coupon_id", coupon.id)
        .ilike("customer_email", String(email).toLowerCase());
      if ((count ?? 0) > 0) {
        return new Response(
          JSON.stringify({ valid: false, reason: "כבר השתמשת בקופון הזה" }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    }

    return new Response(
      JSON.stringify({
        valid: true,
        coupon_id: coupon.id,
        code: coupon.code,
        discount_percent: coupon.discount_percent,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("[validate-coupon]", e);
    return new Response(
      JSON.stringify({ valid: false, reason: "שגיאת שרת" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
