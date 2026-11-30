-- Secure product image uploads in the public product-images bucket.
-- Create that bucket as public in Supabase Storage before running this migration.

DROP POLICY IF EXISTS "Approved sellers upload own product images" ON storage.objects;
CREATE POLICY "Approved sellers upload own product images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND metadata ->> 'mimetype' IN ('image/jpeg', 'image/png', 'image/webp')
    AND (metadata ->> 'size')::bigint <= 5242880
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid()) AND role = 'seller'
    )
  );

DROP POLICY IF EXISTS "Approved sellers delete own product images" ON storage.objects;
CREATE POLICY "Approved sellers delete own product images"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::text
    AND EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = (SELECT auth.uid()) AND role = 'seller'
    )
  );
