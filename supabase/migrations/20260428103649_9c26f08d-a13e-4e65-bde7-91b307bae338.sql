-- 1. Lock down chat tables: only service role can write
DROP POLICY IF EXISTS "Anon and auth can create conversations" ON public.chat_conversations;
DROP POLICY IF EXISTS "Owners update own conversations" ON public.chat_conversations;
DROP POLICY IF EXISTS "Insert messages into accessible conversations" ON public.chat_messages;

CREATE POLICY "Deny client write on chat_conversations"
ON public.chat_conversations
AS RESTRICTIVE
FOR INSERT
TO anon, authenticated
WITH CHECK (false);

CREATE POLICY "Deny client update on chat_conversations"
ON public.chat_conversations
AS RESTRICTIVE
FOR UPDATE
TO anon, authenticated
USING (false);

CREATE POLICY "Deny client insert on chat_messages"
ON public.chat_messages
AS RESTRICTIVE
FOR INSERT
TO anon, authenticated
WITH CHECK (false);

-- 2. Tighten profiles UPDATE: prevent identity hijack
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;

CREATE POLICY "Users update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (
  auth.uid() = user_id
  AND email = (SELECT email FROM public.profiles WHERE user_id = auth.uid())
);

-- 3. Newsletter subscribe: keep open but enforce email format/length
DROP POLICY IF EXISTS "Anyone can subscribe" ON public.newsletter_subscribers;

CREATE POLICY "Anyone can subscribe with valid email"
ON public.newsletter_subscribers
FOR INSERT
TO anon, authenticated
WITH CHECK (
  email IS NOT NULL
  AND length(email) <= 255
  AND email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
  AND (full_name IS NULL OR length(full_name) <= 100)
);