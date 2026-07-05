-- CreatorPress initial schema

-- Enums
CREATE TYPE voice_sample_source AS ENUM ('transcript_excerpt', 'manual_upload');
CREATE TYPE transcript_source AS ENUM ('captions', 'whisper_fallback');
CREATE TYPE content_type AS ENUM (
  'cooking', 'diy_tutorial', 'history', 'business_finance',
  'commentary', 'vlog_personal', 'other'
);
CREATE TYPE video_status AS ENUM ('pending', 'processing', 'completed', 'failed');
CREATE TYPE artifact_type AS ENUM ('blog', 'newsletter', 'thread');
CREATE TYPE inspiration_mode AS ENUM ('own_back_catalog', 'reference_video', 'none');
CREATE TYPE moderation_status AS ENUM ('unreviewed', 'flagged', 'approved', 'removed');
CREATE TYPE generation_stage AS ENUM (
  'extracting_transcript', 'classifying_content', 'writing', 'finalizing'
);

-- Users (extends auth.users)
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  tier TEXT NOT NULL DEFAULT 'free',
  credits_remaining INTEGER NOT NULL DEFAULT 5 CHECK (credits_remaining >= 0),
  display_name TEXT,
  brand_voice_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Voice samples
CREATE TABLE public.voice_samples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  sample_text TEXT NOT NULL,
  source voice_sample_source NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Videos
CREATE TABLE public.videos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  youtube_url TEXT NOT NULL,
  youtube_video_id TEXT NOT NULL,
  youtube_title TEXT,
  thumbnail_url TEXT,
  published_at TIMESTAMPTZ,
  transcript TEXT,
  transcript_source transcript_source,
  transcript_quality_flag BOOLEAN NOT NULL DEFAULT FALSE,
  content_type content_type,
  status video_status NOT NULL DEFAULT 'pending',
  failure_reason TEXT,
  content_license TEXT,
  generation_stage generation_stage,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, youtube_video_id)
);

-- Articles
CREATE TABLE public.articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  artifact_type artifact_type NOT NULL,
  inspiration_mode inspiration_mode NOT NULL DEFAULT 'own_back_catalog',
  reference_video_id UUID REFERENCES public.videos(id) ON DELETE SET NULL,
  title TEXT NOT NULL DEFAULT '',
  seo_content TEXT,
  html_content TEXT NOT NULL DEFAULT '',
  tone TEXT,
  edit_time_seconds INTEGER,
  word_count INTEGER NOT NULL DEFAULT 0,
  syndicated BOOLEAN NOT NULL DEFAULT FALSE,
  syndicated_at TIMESTAMPTZ,
  moderation_status moderation_status NOT NULL DEFAULT 'unreviewed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ,
  UNIQUE (user_id, video_id, artifact_type)
);

-- Credit costs reference table
CREATE TABLE public.credit_costs (
  artifact_type artifact_type PRIMARY KEY,
  cost INTEGER NOT NULL CHECK (cost > 0)
);

INSERT INTO public.credit_costs (artifact_type, cost) VALUES
  ('blog', 1),
  ('newsletter', 1),
  ('thread', 1);

-- Credit transactions (append-only ledger)
CREATE TABLE public.credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  video_id UUID REFERENCES public.videos(id) ON DELETE SET NULL,
  article_id UUID REFERENCES public.articles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_voice_samples_user_id ON public.voice_samples(user_id);
CREATE INDEX idx_videos_user_id ON public.videos(user_id);
CREATE INDEX idx_videos_youtube_video_id ON public.videos(youtube_video_id);
CREATE INDEX idx_articles_user_id ON public.articles(user_id);
CREATE INDEX idx_articles_video_id ON public.articles(video_id);
CREATE INDEX idx_articles_syndicated ON public.articles(syndicated) WHERE syndicated = TRUE;
CREATE INDEX idx_credit_transactions_user_id ON public.credit_transactions(user_id);

-- New user trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, display_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1))
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Atomic credit transaction
CREATE OR REPLACE FUNCTION public.apply_credit_transaction(
  p_user_id UUID,
  p_amount INTEGER,
  p_reason TEXT,
  p_video_id UUID DEFAULT NULL,
  p_article_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_new_balance INTEGER;
  v_tx_id UUID;
BEGIN
  IF p_amount = 0 THEN
    RAISE EXCEPTION 'Credit amount cannot be zero';
  END IF;

  UPDATE public.users
  SET credits_remaining = credits_remaining + p_amount
  WHERE id = p_user_id
  RETURNING credits_remaining INTO v_new_balance;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  IF v_new_balance < 0 THEN
    RAISE EXCEPTION 'Insufficient credits';
  END IF;

  INSERT INTO public.credit_transactions (user_id, amount, reason, video_id, article_id)
  VALUES (p_user_id, p_amount, p_reason, p_video_id, p_article_id)
  RETURNING id INTO v_tx_id;

  RETURN v_tx_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.refund_credit(
  p_user_id UUID,
  p_amount INTEGER,
  p_reason TEXT,
  p_video_id UUID DEFAULT NULL,
  p_article_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Refund amount must be positive';
  END IF;
  RETURN public.apply_credit_transaction(p_user_id, p_amount, p_reason, p_video_id, p_article_id);
END;
$$;

-- Grant execute on credit functions to authenticated users (called via RPC)
GRANT EXECUTE ON FUNCTION public.apply_credit_transaction TO authenticated;
GRANT EXECUTE ON FUNCTION public.refund_credit TO authenticated;
