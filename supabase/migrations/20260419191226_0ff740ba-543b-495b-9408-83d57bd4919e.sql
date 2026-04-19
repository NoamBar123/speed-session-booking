-- 1. Coupons table
CREATE TABLE public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_percent integer NOT NULL CHECK (discount_percent BETWEEN 1 AND 100),
  expires_at timestamptz,
  max_uses integer,
  used_count integer NOT NULL DEFAULT 0,
  one_per_customer boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_coupons_code ON public.coupons (lower(code));

ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;

-- Public can read active coupons (only to validate during checkout)
CREATE POLICY "Public read coupons" ON public.coupons FOR SELECT USING (true);

-- 2. Coupon redemptions
CREATE TABLE public.coupon_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  customer_email text,
  customer_phone text,
  user_id uuid,
  checkout_id text,
  redeemed_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_coupon_redemptions_coupon ON public.coupon_redemptions (coupon_id);
CREATE INDEX idx_coupon_redemptions_email ON public.coupon_redemptions (lower(customer_email));

ALTER TABLE public.coupon_redemptions ENABLE ROW LEVEL SECURITY;
-- No public policies — only server (service role) reads/writes

-- 3. Packages (multi-session bundles)
CREATE TABLE public.packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  sessions_count integer NOT NULL CHECK (sessions_count > 0),
  price_ils integer NOT NULL CHECK (price_ils >= 0),
  active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read packages" ON public.packages FOR SELECT USING (active = true);

-- 4. Package purchases — tracks remaining sessions per customer
CREATE TABLE public.package_purchases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id uuid NOT NULL REFERENCES public.packages(id),
  user_id uuid,
  customer_email text,
  customer_phone text,
  customer_name text,
  sessions_total integer NOT NULL,
  sessions_used integer NOT NULL DEFAULT 0,
  amount_paid_ils integer NOT NULL,
  checkout_id text,
  status text NOT NULL DEFAULT 'active', -- active | exhausted | refunded
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_package_purchases_user ON public.package_purchases (user_id);
CREATE INDEX idx_package_purchases_email ON public.package_purchases (lower(customer_email));

ALTER TABLE public.package_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own packages"
  ON public.package_purchases FOR SELECT
  USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- 5. Blocked slots (private events / maintenance)
CREATE TABLE public.blocked_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  block_date date NOT NULL,
  start_time time, -- null = whole day
  end_time time,   -- null = whole day
  station_type text,    -- null = both stations
  station_index integer, -- null = all
  reason text NOT NULL DEFAULT 'maintenance', -- maintenance | private_event | other
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_blocked_slots_date ON public.blocked_slots (block_date);

ALTER TABLE public.blocked_slots ENABLE ROW LEVEL SECURITY;
-- Public can read so the booking page can hide blocked slots
CREATE POLICY "Public read blocks" ON public.blocked_slots FOR SELECT USING (true);

-- 6. Site settings (key/value)
CREATE TABLE public.site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read settings" ON public.site_settings FOR SELECT USING (true);

-- Seed default session price
INSERT INTO public.site_settings (key, value)
VALUES ('session_price_ils', '1'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- 7. Updated_at triggers
CREATE TRIGGER trg_coupons_updated_at
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_packages_updated_at
  BEFORE UPDATE ON public.packages
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER trg_package_purchases_updated_at
  BEFORE UPDATE ON public.package_purchases
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 8. Add columns to bookings to track coupon/package usage
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS coupon_id uuid REFERENCES public.coupons(id),
  ADD COLUMN IF NOT EXISTS package_purchase_id uuid REFERENCES public.package_purchases(id),
  ADD COLUMN IF NOT EXISTS discount_amount_ils integer NOT NULL DEFAULT 0;

-- 9. Add columns to pending_checkouts for coupon
ALTER TABLE public.pending_checkouts
  ADD COLUMN IF NOT EXISTS coupon_id uuid REFERENCES public.coupons(id),
  ADD COLUMN IF NOT EXISTS discount_amount_ils integer NOT NULL DEFAULT 0;