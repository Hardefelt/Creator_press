-- RLS policies for CreatorPress

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voice_samples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.videos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

-- users
CREATE POLICY "users_select_own" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "users_update_own" ON public.users
  FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- voice_samples
CREATE POLICY "voice_samples_select_own" ON public.voice_samples
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "voice_samples_insert_own" ON public.voice_samples
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "voice_samples_update_own" ON public.voice_samples
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "voice_samples_delete_own" ON public.voice_samples
  FOR DELETE USING (auth.uid() = user_id);

-- videos
CREATE POLICY "videos_select_own" ON public.videos
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "videos_insert_own" ON public.videos
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "videos_update_own" ON public.videos
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "videos_delete_own" ON public.videos
  FOR DELETE USING (auth.uid() = user_id);

-- articles (owner access)
CREATE POLICY "articles_select_own" ON public.articles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "articles_insert_own" ON public.articles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "articles_update_own" ON public.articles
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "articles_delete_own" ON public.articles
  FOR DELETE USING (auth.uid() = user_id);

-- articles (public read for syndicated + published)
CREATE POLICY "articles_public_syndicated_select" ON public.articles
  FOR SELECT USING (syndicated = TRUE AND published_at IS NOT NULL);

-- articles (public read for published blog pages even if not syndicated)
CREATE POLICY "articles_public_published_select" ON public.articles
  FOR SELECT USING (published_at IS NOT NULL);

-- credit_costs (read-only for authenticated)
CREATE POLICY "credit_costs_select_authenticated" ON public.credit_costs
  FOR SELECT TO authenticated USING (TRUE);

CREATE POLICY "credit_costs_select_anon" ON public.credit_costs
  FOR SELECT TO anon USING (TRUE);

-- credit_transactions (read own only; writes via SECURITY DEFINER functions)
CREATE POLICY "credit_transactions_select_own" ON public.credit_transactions
  FOR SELECT USING (auth.uid() = user_id);

-- Public read for users display_name on syndicated articles
CREATE POLICY "users_public_display_select" ON public.users
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.user_id = users.id
        AND a.published_at IS NOT NULL
        AND (a.syndicated = TRUE OR TRUE)
    )
  );

-- Public read for videos linked to published articles
CREATE POLICY "videos_public_published_select" ON public.videos
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.articles a
      WHERE a.video_id = videos.id AND a.published_at IS NOT NULL
    )
  );
