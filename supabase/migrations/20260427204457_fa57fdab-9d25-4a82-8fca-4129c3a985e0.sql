
CREATE OR REPLACE FUNCTION public.get_payment_status(p_checkout_id text)
RETURNS TABLE (paid boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bookings
    WHERE checkout_id = p_checkout_id
      AND payment_status = 'paid'
  ) AS paid;
$$;

REVOKE ALL ON FUNCTION public.get_payment_status(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_payment_status(text) TO anon, authenticated;
