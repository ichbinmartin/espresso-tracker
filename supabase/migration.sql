-- =====================================================
-- Espresso Shot Tracker – Supabase Migration
-- =====================================================
-- Führe dieses SQL im Supabase SQL Editor aus.

-- 1. Coffees Tabelle
CREATE TABLE IF NOT EXISTS public.coffees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  roastery TEXT NOT NULL,
  name TEXT NOT NULL,
  roast_date DATE NOT NULL,
  variety TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Shots Tabelle
CREATE TABLE IF NOT EXISTS public.shots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  coffee_id UUID NOT NULL REFERENCES public.coffees(id) ON DELETE RESTRICT,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  grind_size NUMERIC(6,2) NOT NULL,
  dose NUMERIC(6,2) NOT NULL,
  duration INTEGER NOT NULL,
  yield_grams NUMERIC(6,2) NOT NULL,
  brew_ratio NUMERIC(6,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Indizes
CREATE INDEX IF NOT EXISTS idx_coffees_user_id ON public.coffees(user_id);
CREATE INDEX IF NOT EXISTS idx_shots_user_id ON public.shots(user_id);
CREATE INDEX IF NOT EXISTS idx_shots_coffee_id ON public.shots(coffee_id);
CREATE INDEX IF NOT EXISTS idx_shots_timestamp ON public.shots(timestamp DESC);

-- 4. Row Level Security (RLS)
ALTER TABLE public.coffees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shots ENABLE ROW LEVEL SECURITY;

-- Coffees: Nutzer sieht nur eigene
CREATE POLICY "Users can view own coffees"
  ON public.coffees FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own coffees"
  ON public.coffees FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own coffees"
  ON public.coffees FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own coffees"
  ON public.coffees FOR DELETE
  USING (auth.uid() = user_id);

-- Shots: Nutzer sieht nur eigene
CREATE POLICY "Users can view own shots"
  ON public.shots FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own shots"
  ON public.shots FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own shots"
  ON public.shots FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own shots"
  ON public.shots FOR DELETE
  USING (auth.uid() = user_id);

-- 5. Updated-at Trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER coffees_updated_at
  BEFORE UPDATE ON public.coffees
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER shots_updated_at
  BEFORE UPDATE ON public.shots
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
