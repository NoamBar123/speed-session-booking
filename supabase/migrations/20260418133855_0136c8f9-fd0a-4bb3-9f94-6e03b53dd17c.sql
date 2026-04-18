-- Create a temporary holding table for in-flight checkouts.
-- Bookings are only created after successful payment confirmation.
CREATE TABLE public.pending_checkouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkout_id text UNIQUE NOT NULL,
  user_id uuid NULL,
  guest_name text NULL,
  guest_phone text NULL,
  guest_email text NULL,
  amount_ils integer NOT NULL,
  -- Array of items: { date, time, stationType, price, station_index }
  items jsonb NOT NULL,
  status text NOT NULL DEFAULT 'awaiting_payment',
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '1 hour')
);

CREATE INDEX idx_pending_checkouts_checkout_id ON public.pending_checkouts(checkout_id);
CREATE INDEX idx_pending_checkouts_expires_at ON public.pending_checkouts(expires_at);

ALTER TABLE public.pending_checkouts ENABLE ROW LEVEL SECURITY;

-- No public RLS policies: only edge functions using the service role key can read/write.
-- This keeps customer contact info private even before booking creation.