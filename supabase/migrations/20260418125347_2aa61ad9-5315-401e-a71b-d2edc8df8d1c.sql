-- Allow guest bookings: user_id becomes optional, add guest contact fields
ALTER TABLE public.bookings
  ALTER COLUMN user_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS guest_name text,
  ADD COLUMN IF NOT EXISTS guest_phone text,
  ADD COLUMN IF NOT EXISTS guest_email text;

-- Drop existing INSERT/SELECT policies if they exist, then recreate
DROP POLICY IF EXISTS "Users can create their own bookings" ON public.bookings;
DROP POLICY IF EXISTS "Users can view their own bookings" ON public.bookings;
DROP POLICY IF EXISTS "Anyone can create bookings" ON public.bookings;
DROP POLICY IF EXISTS "Public can view booked slots" ON public.bookings;

-- Anyone (guest or authenticated) can create a booking
-- Guests must leave user_id NULL; authenticated users must use their own id
CREATE POLICY "Anyone can create bookings"
ON public.bookings
FOR INSERT
TO anon, authenticated
WITH CHECK (
  (auth.uid() IS NULL AND user_id IS NULL)
  OR (auth.uid() IS NOT NULL AND user_id = auth.uid())
  OR (auth.uid() IS NOT NULL AND user_id IS NULL)
);

-- Public read: anyone can see which slots are taken (date+time only matters for availability)
CREATE POLICY "Public can view booked slots"
ON public.bookings
FOR SELECT
TO anon, authenticated
USING (true);