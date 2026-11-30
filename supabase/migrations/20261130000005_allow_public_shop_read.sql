-- Shop profiles are public storefront information; seller writes remain protected.
GRANT SELECT ON public.shops TO anon, authenticated;

DROP POLICY IF EXISTS "Anyone can view shops" ON public.shops;
CREATE POLICY "Anyone can view shops"
  ON public.shops FOR SELECT TO anon, authenticated
  USING (true);
