CREATE TABLE IF NOT EXISTS public.shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  shop_name TEXT NOT NULL,
  phone TEXT,
  description TEXT,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE ON public.shops TO authenticated;

DROP POLICY IF EXISTS "Sellers can view own shop" ON public.shops;
CREATE POLICY "Sellers can view own shop"
  ON public.shops FOR SELECT TO authenticated
  USING (
    seller_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid()) AND role = 'seller'
    )
  );

DROP POLICY IF EXISTS "Sellers can create own shop" ON public.shops;
CREATE POLICY "Sellers can create own shop"
  ON public.shops FOR INSERT TO authenticated
  WITH CHECK (
    seller_id = (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid()) AND role = 'seller'
    )
  );

DROP POLICY IF EXISTS "Sellers can update own shop" ON public.shops;
CREATE POLICY "Sellers can update own shop"
  ON public.shops FOR UPDATE TO authenticated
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
