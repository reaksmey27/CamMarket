-- Let approved sellers delete only their own listings.
DROP POLICY IF EXISTS "Sellers can delete their products" ON public.products;
CREATE POLICY "Sellers can delete their products"
  ON public.products FOR DELETE TO authenticated
  USING (
    seller_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid()) AND role = 'seller'
    )
  );
