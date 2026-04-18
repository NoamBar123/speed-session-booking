-- Add station type and payment fields to bookings
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS station_type text NOT NULL DEFAULT 'formula',
  ADD COLUMN IF NOT EXISTS station_index integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS stripe_session_id text;

-- Validate station_type values
ALTER TABLE public.bookings
  DROP CONSTRAINT IF EXISTS bookings_station_type_check;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_station_type_check
  CHECK (station_type IN ('formula', 'gt', 'motogp'));

-- Validate payment_status values
ALTER TABLE public.bookings
  DROP CONSTRAINT IF EXISTS bookings_payment_status_check;
ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_payment_status_check
  CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded'));

-- Drop legacy unique constraints if any (so a same time slot can host multiple stations)
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_session_date_session_time_key;
ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_unique_slot;

-- Unique per station: only one booking per (date, time, station_type, station_index)
-- Only enforce for paid or pending (not failed/refunded) so cancellations free the slot
CREATE UNIQUE INDEX IF NOT EXISTS bookings_unique_station_slot
  ON public.bookings (session_date, session_time, station_type, station_index)
  WHERE payment_status IN ('pending', 'paid');