/*
# Create menu-images storage bucket + policies

1. Storage
- Bucket `menu-images` (public read) for admin-uploaded category/product images.
- Policies: public can GET (read); writes only for service_role (admin edge functions upload with service key, so anon/authenticated get NO write access).
2. Security
- Public read is intentional (menu images shown on the site).
- No insert/update/delete for anon/authenticated.
*/

INSERT INTO storage.buckets (id, name, public)
VALUES ('menu-images', 'menu-images', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read menu images" ON storage.objects;
CREATE POLICY "Public read menu images" ON storage.objects
FOR SELECT TO anon, authenticated USING (bucket_id = 'menu-images');