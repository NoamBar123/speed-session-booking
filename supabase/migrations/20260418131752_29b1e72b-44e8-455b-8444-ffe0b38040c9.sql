-- Allow service role (used by edge functions) to update payment_status on bookings
-- This is needed for the Tranzila webhook to mark bookings as paid

-- Add a column to track which checkout session a group of bookings belongs to
ALTER TABLE public.bookings 
ADD COLUMN IF NOT EXISTS checkout_id text;

CREATE INDEX IF NOT EXISTS idx_bookings_checkout_id ON public.bookings(checkout_id);
CREATE INDEX IF NOT EXISTS idx_bookings_payment_status ON public.bookings(payment_status);

-- The edge function uses the service role key which bypasses RLS,
-- so no explicit UPDATE policy is needed. But we'll keep RLS strict for clients.
