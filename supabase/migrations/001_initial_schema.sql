-- TypeMaster Initial PostgreSQL Schema & Row Level Security Policies
-- Apply in Supabase SQL Editor or via `supabase db push`

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Automatic updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. User Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT 'Typist',
  starting_level TEXT NOT NULL DEFAULT 'beginner' CHECK (starting_level IN ('beginner', 'intermediate', 'advanced')),
  preferred_track TEXT NOT NULL DEFAULT 'both' CHECK (preferred_track IN ('laptop', 'mobile', 'both')),
  daily_goal_minutes INTEGER NOT NULL DEFAULT 15 CHECK (daily_goal_minutes BETWEEN 5 AND 120),
  total_xp INTEGER NOT NULL DEFAULT 0 CHECK (total_xp >= 0),
  level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
  current_streak INTEGER NOT NULL DEFAULT 0 CHECK (current_streak >= 0),
  longest_streak INTEGER NOT NULL DEFAULT 0 CHECK (longest_streak >= 0),
  last_practice_date DATE,
  placement_wpm INTEGER,
  placement_accuracy NUMERIC(5,2),
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Lesson Progress
CREATE TABLE IF NOT EXISTS public.lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  course TEXT NOT NULL CHECK (course IN ('laptop', 'mobile')),
  best_wpm INTEGER NOT NULL DEFAULT 0 CHECK (best_wpm >= 0),
  best_raw_wpm INTEGER NOT NULL DEFAULT 0 CHECK (best_raw_wpm >= 0),
  best_accuracy NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (best_accuracy BETWEEN 0 AND 100),
  stars INTEGER NOT NULL DEFAULT 0 CHECK (stars BETWEEN 0 AND 3),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  xp_awarded BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_lesson_progress_user_lesson UNIQUE (user_id, lesson_id)
);

CREATE INDEX IF NOT EXISTS idx_lesson_progress_user_id ON public.lesson_progress(user_id);

DROP TRIGGER IF EXISTS trg_lesson_progress_updated_at ON public.lesson_progress;
CREATE TRIGGER trg_lesson_progress_updated_at
  BEFORE UPDATE ON public.lesson_progress
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Practice Sessions (Idempotent via client_session_id)
CREATE TABLE IF NOT EXISTS public.practice_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_session_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  lesson_title TEXT NOT NULL,
  course TEXT NOT NULL CHECK (course IN ('laptop', 'mobile')),
  wpm INTEGER NOT NULL CHECK (wpm >= 0 AND wpm <= 350),
  raw_wpm INTEGER NOT NULL CHECK (raw_wpm >= 0 AND raw_wpm <= 400),
  accuracy NUMERIC(5,2) NOT NULL CHECK (accuracy BETWEEN 0 AND 100),
  correct_chars INTEGER NOT NULL CHECK (correct_chars >= 0),
  incorrect_chars INTEGER NOT NULL CHECK (incorrect_chars >= 0),
  duration_ms INTEGER NOT NULL CHECK (duration_ms >= 0),
  xp_earned INTEGER NOT NULL CHECK (xp_earned >= 0 AND xp_earned <= 500),
  error_keys JSONB NOT NULL DEFAULT '{}'::jsonb,
  completed_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_practice_sessions_client_id UNIQUE (user_id, client_session_id)
);

CREATE INDEX IF NOT EXISTS idx_practice_sessions_user_completed ON public.practice_sessions(user_id, completed_at DESC);

-- 4. Per-Key Skill Statistics
CREATE TABLE IF NOT EXISTS public.skill_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  key_char TEXT NOT NULL,
  total_attempts INTEGER NOT NULL DEFAULT 0 CHECK (total_attempts >= 0),
  correct_attempts INTEGER NOT NULL DEFAULT 0 CHECK (correct_attempts >= 0),
  avg_response_ms INTEGER NOT NULL DEFAULT 300 CHECK (avg_response_ms >= 0),
  confidence_score NUMERIC(4,2) NOT NULL DEFAULT 0,
  mastered BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_skill_stats_user_key UNIQUE (user_id, key_char)
);

CREATE INDEX IF NOT EXISTS idx_skill_stats_user_id ON public.skill_stats(user_id);

-- 5. Achievements Catalog & User Achievements
CREATE TABLE IF NOT EXISTS public.achievements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  xp_reward INTEGER NOT NULL DEFAULT 50
);

INSERT INTO public.achievements (id, title, description, category, xp_reward) VALUES
  ('first-lesson', 'First Keystrokes', 'Complete your very first typing lesson.', 'milestone', 50),
  ('precision-95', 'Precision Tactician', 'Finish any lesson with 95% or higher accuracy.', 'accuracy', 75),
  ('flawless-run', 'Zero Mistakes', 'Complete a full lesson with 100% accuracy.', 'accuracy', 150),
  ('speed-40', 'Flow State 40', 'Reach 40 net WPM on a completed lesson.', 'speed', 100),
  ('speed-70', 'Velocity 70', 'Reach 70 net WPM with at least 94% accuracy.', 'speed', 200),
  ('streak-3', 'Three-Day Habit', 'Practice on 3 consecutive days.', 'streak', 90),
  ('dual-track', 'Bilingual Typist', 'Complete at least one Laptop lesson and one Mobile lesson.', 'milestone', 120),
  ('repair-master', 'Mistake Mechanic', 'Complete an adaptive repair drill with 92%+ accuracy.', 'adaptive', 80)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.user_achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_id TEXT NOT NULL REFERENCES public.achievements(id) ON DELETE CASCADE,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_user_achievement UNIQUE (user_id, achievement_id)
);

CREATE INDEX IF NOT EXISTS idx_user_achievements_user_id ON public.user_achievements(user_id);

-- 6. User Settings (Sound profiles & UI preferences)
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
  decorative_effects BOOLEAN NOT NULL DEFAULT TRUE,
  desktop_sound_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  mobile_sound_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DROP TRIGGER IF EXISTS trg_user_settings_updated_at ON public.user_settings;
CREATE TRIGGER trg_user_settings_updated_at
  BEFORE UPDATE ON public.user_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Row Level Security (Strict User Isolation)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles select own" ON public.profiles;
CREATE POLICY "Profiles select own" ON public.profiles FOR SELECT USING (auth.uid() = id);
DROP POLICY IF EXISTS "Profiles insert own" ON public.profiles;
CREATE POLICY "Profiles insert own" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "Profiles update own" ON public.profiles;
CREATE POLICY "Profiles update own" ON public.profiles FOR UPDATE USING (auth.uid() = id);

DROP POLICY IF EXISTS "Lesson progress select own" ON public.lesson_progress;
CREATE POLICY "Lesson progress select own" ON public.lesson_progress FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Lesson progress insert own" ON public.lesson_progress;
CREATE POLICY "Lesson progress insert own" ON public.lesson_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Lesson progress update own" ON public.lesson_progress;
CREATE POLICY "Lesson progress update own" ON public.lesson_progress FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Practice sessions select own" ON public.practice_sessions;
CREATE POLICY "Practice sessions select own" ON public.practice_sessions FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Practice sessions insert own" ON public.practice_sessions;
CREATE POLICY "Practice sessions insert own" ON public.practice_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Skill stats select own" ON public.skill_stats;
CREATE POLICY "Skill stats select own" ON public.skill_stats FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Skill stats insert own" ON public.skill_stats;
CREATE POLICY "Skill stats insert own" ON public.skill_stats FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Skill stats update own" ON public.skill_stats;
CREATE POLICY "Skill stats update own" ON public.skill_stats FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Achievements readable by all authenticated" ON public.achievements;
CREATE POLICY "Achievements readable by all authenticated" ON public.achievements FOR SELECT USING (auth.role() = 'authenticated' OR auth.role() = 'anon');

DROP POLICY IF EXISTS "User achievements select own" ON public.user_achievements;
CREATE POLICY "User achievements select own" ON public.user_achievements FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "User achievements insert own" ON public.user_achievements;
CREATE POLICY "User achievements insert own" ON public.user_achievements FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "User settings select own" ON public.user_settings;
CREATE POLICY "User settings select own" ON public.user_settings FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "User settings insert own" ON public.user_settings;
CREATE POLICY "User settings insert own" ON public.user_settings FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "User settings update own" ON public.user_settings;
CREATE POLICY "User settings update own" ON public.user_settings FOR UPDATE USING (auth.uid() = user_id);

-- Idempotent Server-Side Session & XP Recording RPC
CREATE OR REPLACE FUNCTION public.record_practice_session(
  p_client_session_id TEXT,
  p_lesson_id TEXT,
  p_lesson_title TEXT,
  p_course TEXT,
  p_wpm INTEGER,
  p_raw_wpm INTEGER,
  p_accuracy NUMERIC,
  p_correct_chars INTEGER,
  p_incorrect_chars INTEGER,
  p_duration_ms INTEGER,
  p_xp_earned INTEGER,
  p_error_keys JSONB,
  p_completed_at TIMESTAMPTZ
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_existing_id UUID;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id INTO v_existing_id
  FROM public.practice_sessions
  WHERE user_id = v_uid AND client_session_id = p_client_session_id;

  IF v_existing_id IS NOT NULL THEN
    RETURN jsonb_build_object('duplicate', true, 'session_id', v_existing_id);
  END IF;

  INSERT INTO public.practice_sessions (
    user_id, client_session_id, lesson_id, lesson_title, course,
    wpm, raw_wpm, accuracy, correct_chars, incorrect_chars,
    duration_ms, xp_earned, error_keys, completed_at
  ) VALUES (
    v_uid, p_client_session_id, p_lesson_id, p_lesson_title, p_course,
    p_wpm, p_raw_wpm, p_accuracy, p_correct_chars, p_incorrect_chars,
    p_duration_ms, LEAST(GREATEST(p_xp_earned, 0), 500), COALESCE(p_error_keys, '{}'::jsonb), p_completed_at
  )
  RETURNING id INTO v_existing_id;

  INSERT INTO public.profiles (id, total_xp)
  VALUES (v_uid, LEAST(GREATEST(p_xp_earned, 0), 500))
  ON CONFLICT (id) DO UPDATE
  SET total_xp = public.profiles.total_xp + LEAST(GREATEST(p_xp_earned, 0), 500);

  RETURN jsonb_build_object('duplicate', false, 'session_id', v_existing_id);
END;
$$;

-- Only signed-in users may call the RPC (it is SECURITY DEFINER).
REVOKE ALL ON FUNCTION public.record_practice_session(
  TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, NUMERIC, INTEGER, INTEGER, INTEGER, INTEGER, JSONB, TIMESTAMPTZ
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_practice_session(
  TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, NUMERIC, INTEGER, INTEGER, INTEGER, INTEGER, JSONB, TIMESTAMPTZ
) TO authenticated;
