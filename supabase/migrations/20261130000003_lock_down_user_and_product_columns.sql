-- Prevent users from changing their own profile role.
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, phone, avatar_url)
  ON public.profiles TO authenticated;

-- Sellers may update listing details, but never seller_id or status.
REVOKE UPDATE ON public.products FROM authenticated;
GRANT UPDATE (name, description, price, stock, category_id, image_url)
  ON public.products TO authenticated;

-- New products receive the database's pending default; clients cannot choose a status.
ALTER TABLE public.products
  ALTER COLUMN status SET DEFAULT 'pending';
REVOKE INSERT ON public.products FROM authenticated;
GRANT INSERT (seller_id, category_id, name, description, price, stock, image_url)
  ON public.products TO authenticated;

-- Column privileges prevent status changes. Keep the RLS policy focused on
-- seller ownership and approval so approved sellers can edit active products.
DROP POLICY IF EXISTS "Sellers can update their products" ON public.products;
CREATE POLICY "Sellers can update their products"
  ON public.products FOR UPDATE TO authenticated
  USING (
    seller_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid()) AND role = 'seller'
    )
  )
  WITH CHECK (
    seller_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid()) AND role = 'seller'
    )
  );
