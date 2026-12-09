# CodeRush — React + Supabase Edition

A 5-level C Programming Coding Challenge web app organized by **SOURCE** (Santhigiri Outreach for Upskilling, Research, Creativity and Exploration), built with **React + Vite + TypeScript + Supabase** — with **no custom backend server**.

---

## Architecture (No Backend Required)

- **Frontend:** React 19, Vite, TypeScript, React Router, Bootstrap 5 (cyber dark theme), ExcelJS (client-side `.xlsx` report generation).
- **Database & Server-Side Logic:** Supabase PostgreSQL with Row Level Security (RLS) + `SECURITY DEFINER` RPC functions:
  - Answer keys (`correct_option`, `expected_output`, `accepted_answers`) are **never sent to the browser**.
  - Level progression (`1 → 5`), duplicate-submission prevention, MCQ & short-answer grading, and score calculation run atomically inside PostgreSQL.
  - Student sessions use a 256-bit cryptographic session token hashed with SHA-256 in Postgres (avoids Supabase Auth per-IP signup rate limits when 50+ college lab students register simultaneously on the same Wi-Fi).
  - Admin authentication uses Supabase Auth (email/password) verified against `public.admin_users`.
  - Live Leaderboard updates automatically via **Supabase Realtime** (with a 5s fallback refresh).

---

## Quick Setup Guide

### 1. Create a Supabase Project
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
3. In **SQL Editor**, run [`supabase/seed.sql`](supabase/seed.sql) to populate all 5 levels and 30 predefined C programming questions.

### 2. Create Your First Admin Account
1. In Supabase Dashboard, go to **Authentication → Users → Add user → Create new user** (enter your admin email & password and check **Auto Confirm User**).
2. In **SQL Editor**, grant that user admin access:
   ```sql
   INSERT INTO public.admin_users (user_id, email)
   SELECT id, email FROM auth.users WHERE email = 'admin@example.com'
   ON CONFLICT (user_id) DO NOTHING;
   ```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your credentials from **Supabase Dashboard → Project Settings → API**:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 4. Run Locally
```bash
npm install
npm run dev
```

### 5. Deploy (Vercel / Netlify / Cloudflare Pages)
- Build command: `npm run build`
- Output directory: `dist`
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in your hosting provider's environment variables.
- SPA rewrites are already included via `vercel.json` and `public/_redirects`.

---

## Routes

| Route | Purpose |
| --- | --- |
| `/` | CodeRush Landing Page |
| `/register` | Student Registration (Name, Roll Number, Batch `BCA A` / `BCA B`, Email) |
| `/quiz` | Auto-redirects student to their next unlocked level or completion screen |
| `/quiz/level/:levelNumber` | Sequential Levels 1–5 (MCQs, Output Prediction, C Coding Finale) |
| `/quiz/level/:levelNumber/completed` | Celebration screen with confetti & energy portal (scores stay hidden) |
| `/results/my-result` | Challenge submission confirmation page |
| `/admin/login` | Admin Portal login (Supabase Auth) |
| `/admin` | Live Leaderboard, Level 5 Code Review Modal, Excel `.xlsx` Export, Questions Manager & Students Manager |
