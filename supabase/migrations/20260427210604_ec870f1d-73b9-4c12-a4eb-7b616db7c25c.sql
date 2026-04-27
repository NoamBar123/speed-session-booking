
-- 1. Block authenticated users from reading newsletter_subscribers (CRITICAL)
CREATE POLICY "Deny authenticated select on newsletter_subscribers"
ON public.newsletter_subscribers
AS RESTRICTIVE
FOR SELECT
TO authenticated
USING (false);

-- 2. Explicitly deny ALL access to coupons from clients (only edge functions w/ service role)
CREATE POLICY "Deny anon all on coupons"
ON public.coupons
AS RESTRICTIVE
FOR ALL
TO anon
USING (false)
WITH CHECK (false);

CREATE POLICY "Deny authenticated all on coupons"
ON public.coupons
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (false)
WITH CHECK (false);

-- 3. Explicitly deny all access to newsletter_campaigns from clients
CREATE POLICY "Deny anon all on newsletter_campaigns"
ON public.newsletter_campaigns
AS RESTRICTIVE
FOR ALL
TO anon
USING (false)
WITH CHECK (false);

CREATE POLICY "Deny authenticated all on newsletter_campaigns"
ON public.newsletter_campaigns
AS RESTRICTIVE
FOR ALL
TO authenticated
USING (false)
WITH CHECK (false);

-- 4. Defense in depth: explicit anon deny on gift_card_redemptions
CREATE POLICY "Deny anon select on gift_card_redemptions"
ON public.gift_card_redemptions
AS RESTRICTIVE
FOR SELECT
TO anon
USING (false);

-- 5. Defense in depth: explicit anon deny on gift_cards
CREATE POLICY "Deny anon select on gift_cards"
ON public.gift_cards
AS RESTRICTIVE
FOR SELECT
TO anon
USING (false);

-- 6. Defense in depth: explicit anon deny on pending_checkouts
CREATE POLICY "Deny anon select on pending_checkouts"
ON public.pending_checkouts
AS RESTRICTIVE
FOR SELECT
TO anon
USING (false);

-- 7. Defense in depth: explicit anon deny on coupon_redemptions
CREATE POLICY "Deny anon select on coupon_redemptions"
ON public.coupon_redemptions
AS RESTRICTIVE
FOR SELECT
TO anon
USING (false);

-- 8. Defense in depth: explicit anon deny on package_purchases
CREATE POLICY "Deny anon select on package_purchases"
ON public.package_purchases
AS RESTRICTIVE
FOR SELECT
TO anon
USING (false);

-- 9. Tighten chat_conversations: prevent anon from creating a conversation tied to a real user_id
DROP POLICY IF EXISTS "Anyone can create conversations" ON public.chat_conversations;
CREATE POLICY "Anon and auth can create conversations"
ON public.chat_conversations
FOR INSERT
TO anon, authenticated
WITH CHECK (
  ((auth.uid() IS NULL) AND (user_id IS NULL))
  OR ((auth.uid() IS NOT NULL) AND (user_id = auth.uid()))
);
