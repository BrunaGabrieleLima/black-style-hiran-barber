-- BLACK STYLE HIRAN BARBER - INSTALACAO INICIAL DO BANCO
-- Executar SOMENTE em projeto Supabase novo e vazio.
-- Nao repetir em banco existente; mantenha backup e revise permissoes antes de producao.

-- INICIO: 20260825215547_5141accd-ecbd-458d-b36a-c6e85d36d440.sql
CREATE TYPE public.app_role AS ENUM ('founder', 'barber', 'client');
CREATE TYPE public.appointment_status AS ENUM ('scheduled', 'completed', 'cancelled', 'no_show');
CREATE TYPE public.payment_method AS ENUM ('cash', 'pix', 'debit', 'credit');

CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.has_role(auth.uid(), 'founder'));
CREATE POLICY "profiles_insert_own" ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.has_role(auth.uid(), 'founder'));

CREATE POLICY "user_roles_select_own" ON public.user_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'founder'));

CREATE TABLE public.barbers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users ON DELETE SET NULL,
  name TEXT NOT NULL,
  nickname TEXT,
  phone TEXT,
  commission_rate NUMERIC(5,2) NOT NULL DEFAULT 50,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.barbers TO authenticated;
GRANT ALL ON public.barbers TO service_role;
ALTER TABLE public.barbers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "barbers_select_all" ON public.barbers FOR SELECT TO authenticated USING (true);
CREATE POLICY "barbers_founder_write" ON public.barbers FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'founder')) WITH CHECK (public.has_role(auth.uid(), 'founder'));

CREATE OR REPLACE FUNCTION public.is_barber_owner(_barber_id UUID, _user_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.barbers WHERE id = _barber_id AND user_id = _user_id);
$$;

CREATE TABLE public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  price_cents INTEGER NOT NULL DEFAULT 0,
  duration_min INTEGER NOT NULL DEFAULT 30,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT ALL ON public.services TO service_role;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "services_select_all" ON public.services FOR SELECT TO authenticated USING (true);
CREATE POLICY "services_founder_write" ON public.services FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'founder')) WITH CHECK (public.has_role(auth.uid(), 'founder'));

CREATE TABLE public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  client_name TEXT NOT NULL DEFAULT '',
  barber_id UUID NOT NULL REFERENCES public.barbers ON DELETE RESTRICT,
  service_id UUID NOT NULL REFERENCES public.services ON DELETE RESTRICT,
  starts_at TIMESTAMPTZ NOT NULL,
  status public.appointment_status NOT NULL DEFAULT 'scheduled',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appointments TO authenticated;
GRANT ALL ON public.appointments TO service_role;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "appointments_select" ON public.appointments FOR SELECT TO authenticated
  USING (client_id = auth.uid() OR public.is_barber_owner(barber_id, auth.uid()) OR public.has_role(auth.uid(), 'founder'));
CREATE POLICY "appointments_insert_client" ON public.appointments FOR INSERT TO authenticated
  WITH CHECK (client_id = auth.uid() OR public.has_role(auth.uid(), 'founder'));
CREATE POLICY "appointments_update" ON public.appointments FOR UPDATE TO authenticated
  USING (client_id = auth.uid() OR public.is_barber_owner(barber_id, auth.uid()) OR public.has_role(auth.uid(), 'founder'));
CREATE POLICY "appointments_delete_founder" ON public.appointments FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'founder'));

CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  barber_id UUID NOT NULL REFERENCES public.barbers ON DELETE RESTRICT,
  appointment_id UUID REFERENCES public.appointments ON DELETE SET NULL,
  service_id UUID REFERENCES public.services ON DELETE SET NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  method public.payment_method NOT NULL DEFAULT 'pix',
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  created_by UUID NOT NULL DEFAULT auth.uid() REFERENCES auth.users ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO authenticated;
GRANT ALL ON public.payments TO service_role;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payments_select" ON public.payments FOR SELECT TO authenticated
  USING (public.is_barber_owner(barber_id, auth.uid()) OR public.has_role(auth.uid(), 'founder'));
CREATE POLICY "payments_insert" ON public.payments FOR INSERT TO authenticated
  WITH CHECK ((public.is_barber_owner(barber_id, auth.uid()) AND created_by = auth.uid()) OR public.has_role(auth.uid(), 'founder'));
CREATE POLICY "payments_update" ON public.payments FOR UPDATE TO authenticated
  USING (public.is_barber_owner(barber_id, auth.uid()) OR public.has_role(auth.uid(), 'founder'));
CREATE POLICY "payments_delete" ON public.payments FOR DELETE TO authenticated
  USING (public.is_barber_owner(barber_id, auth.uid()) OR public.has_role(auth.uid(), 'founder'));

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), NEW.raw_user_meta_data->>'phone')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, COALESCE((NEW.raw_user_meta_data->>'role')::public.app_role, 'client'))
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

INSERT INTO public.services (name, price_cents, duration_min) VALUES
  ('Corte Masculino', 4000, 30),
  ('Barba Completa', 3000, 30),
  ('Corte + Barba', 6500, 60),
  ('Pezinho', 1500, 15),
  ('Sobrancelha', 1500, 15),
  ('Platinado', 15000, 120);

INSERT INTO public.barbers (name, nickname, phone, commission_rate) VALUES
  ('Carlos Andrade', 'Cacá', '(81) 99999-1111', 50),
  ('Rafael Souza', 'Rafa', '(81) 99999-2222', 45);
-- FIM: 20260825215547_5141accd-ecbd-458d-b36a-c6e85d36d440.sql

-- INICIO: 20260825215604_af3ce3a6-0710-40bd-ab5f-070c9a3b72fc.sql
REVOKE ALL ON FUNCTION public.has_role(UUID, public.app_role) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_barber_owner(UUID, UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_barber_owner(UUID, UUID) TO authenticated;
-- FIM: 20260825215604_af3ce3a6-0710-40bd-ab5f-070c9a3b72fc.sql

-- INICIO: 20260825215641_c1b83034-0e1b-4994-8b4c-c0709ba788b3.sql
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
-- FIM: 20260825215641_c1b83034-0e1b-4994-8b4c-c0709ba788b3.sql

-- INICIO: 20260825221746_e6bcb838-ec86-4d05-9246-498ef52e43ae.sql
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS client_phone text,
  ADD COLUMN IF NOT EXISTS reminder_24h_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS reminder_1h_sent_at timestamptz;
-- FIM: 20260825221746_e6bcb838-ec86-4d05-9246-498ef52e43ae.sql

