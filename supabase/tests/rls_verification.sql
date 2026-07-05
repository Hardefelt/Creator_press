-- RLS Verification Script for CreatorPress
-- Run in Supabase SQL Editor after creating two test users via Auth.
--
-- This script demonstrates that RLS correctly blocks cross-user access.
-- Replace USER_A_ID and USER_B_ID with actual auth.users UUIDs.

-- ============================================================
-- TEST 1: User A cannot see User B's videos
-- ============================================================
-- Run as User A (set JWT in Supabase dashboard or use client SDK):
--
--   SELECT * FROM videos WHERE user_id = 'USER_B_ID';
--
-- EXPECTED RESULT: 0 rows (RLS filters out other users' data)
--
-- Without RLS this would return User B's videos — a security failure.

-- ============================================================
-- TEST 2: User A cannot UPDATE User B's article
-- ============================================================
-- First, get an article ID belonging to User B:
--
--   SELECT id FROM articles WHERE user_id = 'USER_B_ID' LIMIT 1;
--
-- Then as User A, attempt:
--
--   UPDATE articles SET title = 'Hacked' WHERE id = '<USER_B_ARTICLE_ID>';
--
-- EXPECTED RESULT: 0 rows updated (RLS blocks the operation)
--
-- This policy SHOULD FAIL for cross-user access:
--   CREATE POLICY "articles_update_own" ... USING (auth.uid() = user_id)
-- If User A's auth.uid() != article.user_id, the UPDATE is silently blocked.

-- ============================================================
-- TEST 3: User A cannot INSERT credit transaction directly
-- ============================================================
-- As User A:
--
--   INSERT INTO credit_transactions (user_id, amount, reason)
--   VALUES ('USER_A_ID', 100, 'free credits hack');
--
-- EXPECTED RESULT: ERROR — no INSERT policy on credit_transactions
-- Credits can only be modified via apply_credit_transaction() SECURITY DEFINER function.

-- ============================================================
-- TEST 4: Anonymous can read syndicated published articles
-- ============================================================
-- As anon role:
--
--   SELECT id, title FROM articles WHERE syndicated = TRUE AND published_at IS NOT NULL;
--
-- EXPECTED RESULT: Returns syndicated articles (for /news hub)

-- ============================================================
-- TEST 5: New user gets 5 credits
-- ============================================================
-- After signup:
--
--   SELECT credits_remaining, tier FROM users WHERE id = auth.uid();
--
-- EXPECTED RESULT: credits_remaining = 5, tier = 'free'

-- ============================================================
-- Verification query (run as service role to inspect policies)
-- ============================================================
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
