
-- Add gift card tracking to pending_checkouts and bookings
ALTER TABLE public.pending_checkouts
  ADD COLUMN IF NOT EXISTS gift_card_id uuid REFERENCES public.gift_cards(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS gift_card_sessions_used integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS gift_card_discount_ils integer NOT NULL DEFAULT 0;

ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS gift_card_id uuid REFERENCES public.gift_cards(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_pending_checkouts_gift_card ON public.pending_checkouts(gift_card_id);
CREATE INDEX IF NOT EXISTS idx_bookings_gift_card ON public.bookings(gift_card_id);
