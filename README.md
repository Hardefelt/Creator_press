# CreatorPress

Turn YouTube videos into blog posts, newsletters, and threads — written in your voice.

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Enable **Email/Password** and **Google OAuth** under Authentication → Providers
3. Set redirect URL: `http://localhost:3000/auth/callback`
4. Run the SQL migrations in order:
   - [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql)
   - [`supabase/migrations/002_rls_policies.sql`](supabase/migrations/002_rls_policies.sql)
5. Verify RLS with [`supabase/tests/rls_verification.sql`](supabase/tests/rls_verification.sql)

### 3. Configure environment

Copy `.env.example` to `.env.local` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
YOUTUBE_DATA_API_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_HUB_PUBLIC=false
```

### 4. Run the dev server

```bash
npm run dev
```

## Architecture

| Route | Purpose |
|-------|---------|
| `/dashboard` | Creator dashboard (protected) |
| `/login`, `/signup` | Authentication |
| `/api/generate-article` | AI generation backend |
| `/blog/[articleId]` | Public article pages |
| `/news` | Syndicated content hub |

## Seed content (CC BY 3.0 only)

Hub seeding requires documented Creative Commons licensing per video:

```bash
SEED_USER_ID=<uuid> npm run seed:hub
```

Only add videos with `content_license = 'CC BY 3.0'` to the seed script. Set `NEXT_PUBLIC_HUB_PUBLIC=true` once you have ~50 syndicated articles.

## Design system

Typography: Fraunces (headlines) + Inter (body). Colors extracted from omni.se live CSS — accent `#DE5E3A`, background `#FFF8EC`, text `#202020`.
