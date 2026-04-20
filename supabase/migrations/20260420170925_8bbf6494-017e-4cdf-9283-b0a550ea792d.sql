-- ==================== GIFT CARDS ====================
CREATE TABLE public.gift_cards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  package_id UUID REFERENCES public.packages(id) ON DELETE SET NULL,
  package_snapshot JSONB NOT NULL, -- {name, sessions_count, price_ils} at purchase time
  -- Buyer info
  buyer_name TEXT NOT NULL,
  buyer_email TEXT,
  buyer_phone TEXT,
  buyer_user_id UUID,
  -- Recipient info
  recipient_name TEXT,
  recipient_email TEXT,
  recipient_phone TEXT,
  personal_message TEXT,
  -- Payment & status
  amount_paid_ils INTEGER NOT NULL,
  checkout_id TEXT,
  payment_status TEXT NOT NULL DEFAULT 'pending', -- pending | paid | refunded
  status TEXT NOT NULL DEFAULT 'active', -- active | redeemed | expired | cancelled
  sessions_total INTEGER NOT NULL,
  sessions_remaining INTEGER NOT NULL,
  expires_at TIMESTAMPTZ,
  redeemed_at TIMESTAMPTZ,
  redeemed_by_user_id UUID,
  redeemed_into_package_purchase_id UUID REFERENCES public.package_purchases(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_gift_cards_code ON public.gift_cards(code);
CREATE INDEX idx_gift_cards_status ON public.gift_cards(status);
CREATE INDEX idx_gift_cards_buyer_email ON public.gift_cards(buyer_email);
CREATE INDEX idx_gift_cards_recipient_email ON public.gift_cards(recipient_email);

ALTER TABLE public.gift_cards ENABLE ROW LEVEL SECURITY;

-- No client policies — gift cards are accessed only via edge functions (service role).
-- Buyers/recipients see them through edge functions that validate ownership.

CREATE TRIGGER gift_cards_updated_at
BEFORE UPDATE ON public.gift_cards
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==================== GIFT CARD REDEMPTIONS LOG ====================
CREATE TABLE public.gift_card_redemptions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  gift_card_id UUID NOT NULL REFERENCES public.gift_cards(id) ON DELETE CASCADE,
  user_id UUID,
  recipient_name TEXT,
  recipient_email TEXT,
  recipient_phone TEXT,
  package_purchase_id UUID REFERENCES public.package_purchases(id) ON DELETE SET NULL,
  redeemed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_gift_card_redemptions_card ON public.gift_card_redemptions(gift_card_id);

ALTER TABLE public.gift_card_redemptions ENABLE ROW LEVEL SECURITY;
-- No client policies — accessed only via edge functions.