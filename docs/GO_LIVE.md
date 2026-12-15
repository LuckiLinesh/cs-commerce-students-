# CS Go-Live Guide — real accounts (Supabase Auth + Google)

The app code is complete. These steps connect it to **your** Supabase project.
Estimated time: 10–15 minutes. You only ever paste two keys into your own `.env.local` —
the anon key is designed to be public; real security is database row-level security.

## Step 1 — Create the Supabase project (free)
1. Go to https://supabase.com → **Start your project** → sign up (GitHub/Google login is fine).
2. **New project**: name it `cs-commerce-students`, pick the region nearest India (e.g. South Asia / Singapore), set a strong database password and **save it in a password manager**.
3. Wait for provisioning (~1 min).

## Step 2 — Create the database structure
1. In the project, open **SQL Editor** → **New query**.
2. Open `supabase/schema.sql` from this repo, copy everything, paste, **Run**.
   (Creates profiles, subjects catalogue, chapters/content tables, bookmarks, notes,
   plans, notifications, progress — all with RLS. No study content is inserted.)
3. You should see “Success. No rows returned”.

## Step 3 — Turn on email accounts
1. **Authentication → Sign In / Providers → Email**: enable it, keep **Confirm email = ON**.
2. **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` (change to your live domain later).
   - **Redirect URLs** — add:
     - `http://localhost:3000/auth/callback`
     - `http://localhost:3000/reset-password`
     - (later) `https://YOUR-DOMAIN/auth/callback` and `https://YOUR-DOMAIN/reset-password`

## Step 4 — Turn on “Continue with Google”
1. Go to https://console.cloud.google.com → create/select a project → **APIs & Services → Credentials → Create OAuth client ID → Web application**.
2. **Authorized redirect URI** (paste exactly):
   `https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback`
   (Your project ref is in your Supabase project URL.)
3. Copy the **Client ID** and **Client secret**.
4. Back in Supabase: **Authentication → Providers → Google** → enable, paste Client ID + Secret, **Save**.

## Step 5 — Connect the app
1. Supabase dashboard → **Settings → API**: copy **Project URL** and **anon public key**.
2. In the CS folder create `.env.local` (copy `.env.example`):
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<YOUR-PROJECT-REF>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon public key>
   ```
3. Restart the app: `npm.cmd run dev` → http://localhost:3000 → **Sign up**.
   - Email sign-up sends a confirmation email; clicking it lands on onboarding.
   - “Continue with Google” goes through Google and lands on the dashboard.

## Step 6 — Make yourself admin
1. Sign up once with your own email (or Google), confirm it, log in.
2. Supabase **SQL Editor**, run (replace with your email):
   ```sql
   update public.profiles p
   set role = 'admin'
   from auth.users u
   where u.id = p.id and u.email = 'you@example.com';
   ```
3. Log out and back in → **Admin** appears in the navbar.

## Step 7 — Deploy live (Vercel, free tier)
1. Push this folder to a **GitHub** repo.
2. https://vercel.com → **Add New Project** → import the repo.
3. Environment variables: add the same two `NEXT_PUBLIC_SUPABASE_*` values.
4. Deploy. Then in Supabase **URL Configuration**, set **Site URL** to your Vercel domain
   and add its `/auth/callback` + `/reset-password` redirect URLs (Step 3 format).
5. Optional: buy/attach a custom domain in Vercel → update the same two Supabase URLs.

## Never do this
- Never paste the **service_role** key into frontend code or `.env.local` for the website —
  it bypasses all security. The anon key + RLS is the correct, safe setup.
- Never commit `.env.local` to GitHub (it is already in `.gitignore`).

## Test checklist
- [ ] Sign up with email → confirmation email arrives → onboarding → dashboard
- [ ] Log out → log in with email/password
- [ ] Forgot password → reset email → new password works
- [ ] Continue with Google → lands on dashboard
- [ ] Add a note / plan / bookmark → log out, log in on another browser → same data
- [ ] As your admin account → `/admin` opens; as a student → blocked with explanation
