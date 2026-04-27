
-- ============================================================
-- 1) BOOKINGS: Restrict PII exposure
-- ============================================================
DROP POLICY IF EXISTS "Public can view booked slots" ON public.bookings;
DROP POLICY IF EXISTS "Slots taken visible to all" ON public.bookings;

-- Public/anon: only sees a slim view via a SECURITY DEFINER function (below)
-- Authenticated users: only their own bookings (full row)
CREATE POLICY "Users view own bookings"
ON public.bookings
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Provide a public-safe view of booked slots (no PII)
CREATE OR REPLACE VIEW public.booked_slots_public
WITH (security_invoker = true) AS
SELECT
  id,
  session_date,
  session_time,
  station_type,
  station_index,
  status,
  payment_status
FROM public.bookings
WHERE payment_status IN ('pending', 'paid');

-- The view inherits caller permissions; expose explicit grant for anon/auth
GRANT SELECT ON public.booked_slots_public TO anon, authenticated;

-- Function to expose only slot occupancy (used by availability checks)
CREATE OR REPLACE FUNCTION public.get_booked_slots(p_date date)
RETURNS TABLE (
  session_date date,
  session_time time,
  station_type text,
  station_index integer,
  status text,
  payment_status text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT session_date, session_time, station_type, station_index, status, payment_status
  FROM public.bookings
  WHERE session_date = p_date
    AND payment_status IN ('pending', 'paid');
$$;

REVOKE ALL ON FUNCTION public.get_booked_slots(date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_booked_slots(date) TO anon, authenticated;

-- Re-add a permissive SELECT policy ONLY for the columns the view needs?
-- Postgres RLS is row-level not column-level, so we keep the view+function path.
-- But we still need anon to be able to insert a guest booking — keep existing INSERT policy.

-- ============================================================
-- 2) CHAT: lock down conversations + messages
-- ============================================================
DROP POLICY IF EXISTS "Public can read conversations" ON public.chat_conversations;
DROP POLICY IF EXISTS "Public can update conversations" ON public.chat_conversations;
DROP POLICY IF EXISTS "Public can read messages" ON public.chat_messages;

-- Conversation owner can read/update by knowing the secret session_id.
-- Since sessions are UUIDs generated client-side and stored in localStorage,
-- we let clients fetch by session_id only (not enumerate).
-- We keep INSERT open (anyone can start a chat).
-- For SELECT/UPDATE: require an exact session_id match passed in via filter.
-- Implementation: only allow reading rows where session_id is supplied in the query.
-- Easiest: allow SELECT if user_id matches OR if the request filters by an exact session_id that exists.
-- Postgres RLS can't introspect WHERE clauses, so we restrict to authenticated user_id matches,
-- and require anon clients to use a security-definer RPC instead.

CREATE POLICY "Owners read own conversations"
ON public.chat_conversations
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Owners update own conversations"
ON public.chat_conversations
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Messages: only readable by the conversation owner
CREATE POLICY "Owners read own messages"
ON public.chat_messages
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.chat_conversations c
    WHERE c.id = chat_messages.conversation_id
      AND c.user_id = auth.uid()
  )
);

-- For anonymous chat, expose a SECURITY DEFINER function that fetches messages by session_id (a UUID acting as an unguessable token).
CREATE OR REPLACE FUNCTION public.get_chat_messages_by_session(p_session_id text)
RETURNS TABLE (id uuid, role text, content text, created_at timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.id, m.role, m.content, m.created_at
  FROM public.chat_messages m
  JOIN public.chat_conversations c ON c.id = m.conversation_id
  WHERE c.session_id = p_session_id
  ORDER BY m.created_at ASC;
$$;

REVOKE ALL ON FUNCTION public.get_chat_messages_by_session(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_chat_messages_by_session(text) TO anon, authenticated;

-- ============================================================
-- 3) COUPONS: hide enumeration; only lookup by exact code
-- ============================================================
DROP POLICY IF EXISTS "Public read coupons" ON public.coupons;
-- No SELECT policy => default deny. The validate-coupon edge function uses service role.

-- ============================================================
-- 4) Explicit DENY-by-default tables (add restrictive admin-only via service role).
--    With RLS enabled and zero policies, anon/authenticated already get default-deny.
--    We add explicit comments via a no-op marker policy for clarity.
-- ============================================================

-- newsletter_subscribers: explicit deny SELECT to anon/authenticated (admin uses service role)
-- (No policy exists for SELECT; default is deny. We leave as-is.)

-- pending_checkouts, gift_cards, gift_card_redemptions, coupon_redemptions,
-- newsletter_campaigns: same — default deny, accessed via edge functions with service role.

-- Allow buyers to view their own gift_cards and package_purchases redemptions
CREATE POLICY "Buyers view own gift cards"
ON public.gift_cards
FOR SELECT
TO authenticated
USING (auth.uid() = buyer_user_id OR auth.uid() = redeemed_by_user_id);

CREATE POLICY "Users view own gift card redemptions"
ON public.gift_card_redemptions
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users view own coupon redemptions"
ON public.coupon_redemptions
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users view own pending checkouts"
ON public.pending_checkouts
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- ============================================================
-- 5) Secure existing SECURITY DEFINER functions: lock down EXECUTE
-- ============================================================
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
-- handle_new_user is a trigger function; revoking direct execute is safe.

REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
