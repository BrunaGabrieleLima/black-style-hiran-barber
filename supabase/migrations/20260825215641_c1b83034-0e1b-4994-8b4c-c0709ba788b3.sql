CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  requested TEXT;
  final_role public.app_role;
  display_name TEXT;
BEGIN
  display_name := COALESCE(NULLIF(NEW.raw_user_meta_data->>'full_name', ''), split_part(NEW.email, '@', 1));

  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (NEW.id, display_name, NEW.raw_user_meta_data->>'phone')
  ON CONFLICT (id) DO NOTHING;

  requested := COALESCE(NEW.raw_user_meta_data->>'role', 'client');
  IF requested NOT IN ('client', 'barber') THEN
    requested := 'client';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'founder') THEN
    final_role := 'founder';
  ELSE
    final_role := requested::public.app_role;
  END IF;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, final_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  IF final_role = 'barber' THEN
    INSERT INTO public.barbers (user_id, name, phone)
    VALUES (NEW.id, display_name, NEW.raw_user_meta_data->>'phone');
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
