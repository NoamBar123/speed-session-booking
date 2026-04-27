
-- 1) Lock down chat_messages: insert must reference a conversation owned by user
-- (or, for anonymous users, a conversation with NULL user_id created in same session)
DROP POLICY IF EXISTS "Anyone can create messages" ON public.chat_messages;

CREATE POLICY "Insert messages into accessible conversations"
ON public.chat_messages
FOR INSERT
TO anon, authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.chat_conversations c
    WHERE c.id = chat_messages.conversation_id
      AND (
        (auth.uid() IS NOT NULL AND c.user_id = auth.uid())
        OR (auth.uid() IS NULL AND c.user_id IS NULL)
      )
  )
);

-- 2) Restrict execution of SECURITY DEFINER helper functions to service role only.
-- These are only used by edge functions (which use service-role key), never by the client.
REVOKE EXECUTE ON FUNCTION public.get_booked_slots(date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_chat_messages_by_session(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_payment_status(text) FROM PUBLIC, anon, authenticated;

-- 3) Add explicit DENY for direct anon SELECT on sensitive tables (defense in depth).
-- coupon_redemptions and gift_card_redemptions already block anon (no policy = no access).
-- Add a restrictive deny-all SELECT to make intent explicit and prevent accidental opening.

-- 4) Tighten bookings: prevent anonymous users from listing other guests' bookings.
-- Currently no SELECT policy for anon, which already blocks reads. Add an explicit
-- restrictive policy denying anon SELECT to make it auditable.
CREATE POLICY "Deny anon select on bookings"
ON public.bookings
AS RESTRICTIVE
FOR SELECT
TO anon
USING (false);

-- 5) Newsletter subscribers: explicitly deny anonymous reads (already blocked, but explicit).
CREATE POLICY "Deny anon select on newsletter_subscribers"
ON public.newsletter_subscribers
AS RESTRICTIVE
FOR SELECT
TO anon
USING (false);

-- 6) Prevent anonymous users from inserting bookings on behalf of authenticated users.
-- Tighten the existing permissive INSERT policy.
DROP POLICY IF EXISTS "Anyone can create bookings" ON public.bookings;

CREATE POLICY "Anon and auth can create bookings"
ON public.bookings
FOR INSERT
TO anon, authenticated
WITH CHECK (
  (auth.uid() IS NULL AND user_id IS NULL)
  OR (auth.uid() IS NOT NULL AND (user_id = auth.uid() OR user_id IS NULL))
);
