# CodeRush — React + Supabase Edition

A 5-level HackerRank-style C Programming Coding Challenge web app organized by **SOURCE** (Santhigiri Outreach for Upskilling, Research, Creativity and Exploration), built with **React + Vite + TypeScript + Supabase** — **no custom backend server**.

---

## Try Immediately on Localhost (Zero Setup)

```bash
npm install
npm run dev
```

When `.env` is not configured, CodeRush automatically runs in **Local Preview Mode** (stored in browser `localStorage`) so you can test the entire app right away:
- Full coding fest intro splash → Home → Live Competitor Pass registration
- All 5 HackerRank split-pane levels (including the **8 Level 3 Flowchart SVG diagrams** and **Level 5 C IDE**)
- Admin Portal (`/admin/login`) with local demo credentials (`admin@coderush.local` / `admin123`), Top-3 Podium, Level 5 Code Review with Official Reference Solutions, Questions Manager, and Excel `.xlsx` download.

As soon as you provide `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (in local `.env` or in **Vercel Environment Variables**), the app automatically switches to **live `supabase.co`**.

---

## Connect to Live Supabase (`supabase.co`) & Deploy on Vercel

### 1. Set Up Supabase (`supabase.co`)
1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
3. In **SQL Editor**, run [`supabase/seed.sql`](supabase/seed.sql) to populate all 5 levels and 30 questions (Levels 1, 2, 4, 5 from your question bank + Level 3 flowchart questions).
4. Create an admin account under **Authentication → Users → Add user** (check **Auto Confirm User**), then promote it in **SQL Editor**:
   ```sql
   INSERT INTO public.admin_users (user_id, email)
   SELECT id, email FROM auth.users WHERE email = 'admin@example.com'
   ON CONFLICT (user_id) DO NOTHING;
   ```
5. Copy your **Project URL** (`https://<project-ref>.supabase.co`) and **anon / public key** from **Project Settings → API**.

### 2. Connect Locally (Optional)
Create `.env` in the project root (copy from `.env.example`):
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```
Restart `npm run dev` — Local Preview Mode turns off automatically and all data goes live to `supabase.co`.

### 3. Deploy on Vercel (Live with `supabase.co`)
1. Push this repository to GitHub and import it in [vercel.com](https://vercel.com).
2. Framework Preset: **Vite** (`npm run build`, output directory `dist` — SPA routes are preconfigured in `vercel.json`).
3. Under **Project Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL` = `https://<your-project-ref>.supabase.co`
   - `VITE_SUPABASE_ANON_KEY` = `<your-supabase-anon-key>`
4. Click **Deploy**. Your Vercel deployment will automatically connect directly to `supabase.co` (with RLS, server-side grading RPCs, and Realtime live leaderboard).
