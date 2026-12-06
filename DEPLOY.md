# Deploy TypeMaster: Vercel (free) + Supabase (free)

## 1. Supabase (database + login)
1. supabase.com -> New project (free plan). Save the database password.
2. SQL Editor -> New query -> paste all of `supabase/migrations/001_initial_schema.sql` -> Run.
   (Safe to run again; it is re-runnable.)
3. Project Settings -> API: copy **Project URL** and the **anon / publishable key**.
   Never use the `service_role` key in this app.
4. Authentication -> Sign In / Providers -> Email: for personal use you can turn
   **Confirm email** off, so sign-up works instantly.
5. After step 3 below gives you a URL: Authentication -> URL Configuration ->
   set **Site URL** to your Vercel URL and add it under **Redirect URLs**.

## 2. GitHub
Create a new empty repo, then from this folder:
    git init && git add . && git commit -m "TypeMaster" 
    git branch -M main
    git remote add origin https://github.com/<you>/TypeMaster.git
    git push -u origin main

## 3. Vercel
1. vercel.com -> Add New -> Project -> import the repo. Keep all defaults
   (Vite is detected; `vercel.json` sets build + output).
2. Before clicking Deploy, open **Environment Variables** and add:
       VITE_SUPABASE_URL      = <Project URL>
       VITE_SUPABASE_ANON_KEY = <anon key>
3. Deploy. Then do step 1.5 above with the URL you got.

Changing the variables later requires a **Redeploy** (Vite bakes them in at build time).

## 4. Check
- `https://<your-app>.vercel.app/api/health` returns `{"ok":true,...}`
- Sign up in the app (Account page), finish a lesson, press sync, and see rows in
  Supabase -> Table Editor -> `practice_sessions` and `lesson_progress`.
- On your phone: open the site in Chrome -> Install app.
