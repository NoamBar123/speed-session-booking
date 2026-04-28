-- Remove client-side INSERT/DELETE policies on bookings to prevent price tampering
DROP POLICY IF EXISTS "Users create own bookings" ON public.bookings;
DROP POLICY IF EXISTS "Anon and auth can create bookings" ON public.bookings;
DROP POLICY IF EXISTS "Users delete own bookings" ON public.bookings;

-- Explicitly deny INSERT from anon and authenticated (only service_role via edge functions can insert)
CREATE POLICY "Deny client insert on bookings"
ON public.bookings
AS RESTRICTIVE
FOR INSERT
TO anon, authenticated
WITH CHECK (false);

-- Explicitly deny DELETE from clients
CREATE POLICY "Deny client delete on bookings"
ON public.bookings
AS RESTRICTIVE
FOR DELETE
TO anon, authenticated
USING (false);