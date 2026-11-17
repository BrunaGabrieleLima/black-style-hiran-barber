-- BLACK STYLE - GALERIA DA HOME (EXECUTAR UMA VEZ NO SQL EDITOR)
-- Nao altera tabelas de agendamento, pagamentos ou funcoes existentes.
CREATE TABLE IF NOT EXISTS public.home_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('hero','gallery')),
  image_path text NOT NULL UNIQUE,
  caption text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS home_photos_single_hero
  ON public.home_photos(kind) WHERE kind='hero';
CREATE INDEX IF NOT EXISTS home_photos_public_order
  ON public.home_photos (kind, sort_order) WHERE published;
ALTER TABLE public.home_photos ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.home_photos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.home_photos TO authenticated;
DROP POLICY IF EXISTS home_photos_public_read ON public.home_photos;
CREATE POLICY home_photos_public_read ON public.home_photos FOR SELECT TO anon, authenticated
 USING (published OR (auth.uid() IS NOT NULL AND public.has_role(auth.uid(), 'founder')));
DROP POLICY IF EXISTS home_photos_founder_insert ON public.home_photos;
CREATE POLICY home_photos_founder_insert ON public.home_photos FOR INSERT TO authenticated
 WITH CHECK (public.has_role(auth.uid(), 'founder'));
DROP POLICY IF EXISTS home_photos_founder_update ON public.home_photos;
CREATE POLICY home_photos_founder_update ON public.home_photos FOR UPDATE TO authenticated
 USING (public.has_role(auth.uid(), 'founder')) WITH CHECK (public.has_role(auth.uid(), 'founder'));
DROP POLICY IF EXISTS home_photos_founder_delete ON public.home_photos;
CREATE POLICY home_photos_founder_delete ON public.home_photos FOR DELETE TO authenticated
 USING (public.has_role(auth.uid(), 'founder'));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('black-style-home', 'black-style-home', true, 5242880,
  ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public=true, file_size_limit=5242880,
 allowed_mime_types=ARRAY['image/jpeg','image/png','image/webp'];

DROP POLICY IF EXISTS black_style_home_founder_upload ON storage.objects;
CREATE POLICY black_style_home_founder_upload ON storage.objects FOR INSERT TO authenticated
 WITH CHECK (bucket_id='black-style-home' AND public.has_role(auth.uid(), 'founder')
             AND (storage.foldername(name))[1]='photos');
DROP POLICY IF EXISTS black_style_home_founder_delete ON storage.objects;
CREATE POLICY black_style_home_founder_delete ON storage.objects FOR DELETE TO authenticated
 USING (bucket_id='black-style-home' AND public.has_role(auth.uid(), 'founder'));
-- Imagens exibidas publicamente pelo bucket. Nao armazene arquivos privados nele.
