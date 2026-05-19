-- ============================================================
-- Hua Hin Tourist Map PWA — Supabase Database Schema
-- ============================================================

-- ------------------------------------------------------------
-- PROFILES (extends auth.users)
-- ------------------------------------------------------------
CREATE TABLE public.profiles (
  id                 UUID        REFERENCES auth.users(id) PRIMARY KEY,
  email              TEXT,
  payment_status     TEXT        DEFAULT 'inactive', -- 'inactive' | 'active'
  stripe_customer_id TEXT,
  stripe_session_id  TEXT,
  paid_at            TIMESTAMPTZ,
  created_at         TIMESTAMPTZ DEFAULT NOW()
);

-- ------------------------------------------------------------
-- LOCATIONS
-- ------------------------------------------------------------
CREATE TABLE public.locations (
  id          SERIAL          PRIMARY KEY,
  name        TEXT            NOT NULL,
  description TEXT,
  category    TEXT,           -- 'market' | 'beach' | 'restaurant' | 'attraction' | 'sponsored'
  lat         DOUBLE PRECISION NOT NULL,
  lng         DOUBLE PRECISION NOT NULL,
  image_url   TEXT,
  is_premium  BOOLEAN         DEFAULT FALSE,
  website_url TEXT,
  created_at  TIMESTAMPTZ     DEFAULT NOW()
);

-- ------------------------------------------------------------
-- ROW LEVEL SECURITY
-- ------------------------------------------------------------

-- Enable RLS on both tables
ALTER TABLE public.profiles  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;

-- profiles: users can only read/update their own row
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- locations: no public access — only the service role key bypasses RLS.
-- The /api/webhooks and location-serving API routes use the service role client.
-- (No policies are defined here intentionally; all anon/authenticated requests are denied.)

-- ------------------------------------------------------------
-- TRIGGER: auto-create profile when a new user signs up
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email)
  VALUES (new.id, new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();
