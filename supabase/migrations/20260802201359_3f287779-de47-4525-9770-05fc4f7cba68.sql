
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO anon, authenticated;

DROP POLICY IF EXISTS "Owners upload logos" ON storage.objects;
DROP POLICY IF EXISTS "Owners manage their logos" ON storage.objects;
DROP POLICY IF EXISTS "Owners delete their logos" ON storage.objects;
DROP POLICY IF EXISTS "Owners upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Owners manage their product images" ON storage.objects;
DROP POLICY IF EXISTS "Owners delete their product images" ON storage.objects;

CREATE POLICY "Owners upload logos" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'seller-logos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Owners manage their logos" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'seller-logos' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'seller-logos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Owners delete their logos" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'seller-logos' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Owners upload product images" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'product-images' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Owners manage their product images" ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'product-images' AND (storage.foldername(name))[1] = auth.uid()::text)
WITH CHECK (bucket_id = 'product-images' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Owners delete their product images" ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'product-images' AND (storage.foldername(name))[1] = auth.uid()::text);
