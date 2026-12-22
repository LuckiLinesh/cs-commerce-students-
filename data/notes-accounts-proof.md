# Accounts proof (deployed site)

Generated Tue, 22 Dec 2026 09:25:09 GMT against https://cs-commerce-students.vercel.app. Output of `scripts/notes/verify-accounts.mjs`; do not edit by hand.
Throwaway accounts were created for this proof and deleted afterwards. No password, recovery code, key or token is recorded here.

**Result: PASS** (30/30 checks)

## Signup and immediate sign-in (checklist 27)

- Signup form (`/signup`, cs.proof.main.1797931509246@example.com): first screen after Create account = **Your recovery code**; email-confirmation screens shown = **0**.
- Recovery code shown: XXXX-XXXX-XXXX (pattern matched).
- Session cookie set by signup: yes (SameSite=Lax, Secure=true, HttpOnly=false, value starts with `base64-`: true).
- Auth user `email_confirmed_at`: **2026-12-22T09:25:22.790632Z** (confirmed at signup, no mail step).
- Dashboard after onboarding: h1 **Class 11**, "My subjects" visible, localStorage auth keys: [].

Signed-in pages:

| Page | Status | Heading | axe critical / serious |
| --- | --- | --- | --- |
| `/dashboard` | 200 | Class 11 | 0 / 0 |
| `/dashboard/planner` | 200 | Study planner | 0 / 0 |
| `/dashboard/bookmarks` | 200 | Bookmarks | 0 / 0 |
| `/dashboard/notes` | 200 | My notes | 0 / 0 |
| `/dashboard/settings` | 200 | Settings and profile | 0 / 0 |

## Password hashing evidence (checklist 29)

- Schema line, `supabase/schema.sql`:

```sql
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'student' check (role = 'student'),
  ...
);
-- Recovery codes for password reset without email (service role only, hash only).
create table if not exists public.recovery_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  code_hash text not null,
  ...
);
```

- Live PostgREST schema columns: `profiles` = ["id","full_name","role","class_level","academic_session","goal","subject_slugs","created_at","subject_slugs_11","subject_slugs_12","compact_cards"]; `recovery_codes` = ["user_id","email","code_hash","created_at","updated_at"]; `auth_rate_limits` = ["action","key","window_start","count"]. No password column exists in any table the app owns; passwords go straight to Supabase Auth (`auth.users`, managed by GoTrue and stored hashed) through `auth.admin.createUser` and `signInWithPassword`, and the app never sees, logs or stores them.
- Profile row written for the new account has fields: ["id","full_name","role","class_level","academic_session","goal","subject_slugs","created_at","subject_slugs_11","subject_slugs_12","compact_cards"].
- Recovery code row fields: ["user_id","email","code_hash","created_at","updated_at"]; `code_hash` is 64 hex chars (SHA-256: true), prefix `e397e432...`; plaintext code present in row: **no**.
- Log line from the deployed function (`vercel logs --json`, `console.log` in `src/app/api/auth/signup/route.ts`), containing no password:

```json
{"ts":"2026-12-22T09:27:17.437Z","level":"info","msg":"auth","event":"signup_ok","userId":"fbd669e8-3262-4612-a6c0-3667eb737588","emailConfirmed":true,"traceId":"5d750912-176d-455c-bc88-837f4bfc4b0c"}
{"ts":"2026-12-22T09:26:16.751Z","level":"info","msg":"auth","event":"recover_ok","userId":"931dcd09-6296-4c71-9b71-404afb02e979","method":"recovery_code","traceId":"ac45f1f2-ffa6-4548-860e-b306e1b7849d"}
```

## Wrong password and recovery-code reset (checklists 27, 28)

- Wrong password on `/login`: alert **"Email or password is incorrect"**, stayed on /login: true.
- `/reset-password` with email + recovery code + new password: heading **Password updated**, code rotated: true, new code shown once: XXXX-XXXX-XXXX (pattern matched).
- Reusing the old code: HTTP **401** {"error":"The email or recovery code is not correct"}.
- Old password after reset: alert "Email or password is incorrect" (stayed on /login: true).
- New password login: landed on **/dashboard**, h1 **Class 11**.

Email reset:

- `/forgot-password`: h1 "Reset your password"; recovery-code link `/reset-password`; after sending: "If an account exists for cs.proof.main.1797931509246@example.com, a reset link is on its way. Open it to choose a new password.".
- Free-tier Supabase built-in SMTP delivery to a student inbox cannot be confirmed from this machine; the reset endpoint answers generically. The recovery-code method above is verified end to end.

## Rate limits (checklist 29)

Login (10 per account per 15 minutes):

- First 10 attempts with a wrong password: 1:401, 2:401, 3:401, 4:401, 5:401, 6:401, 7:401, 8:401, 9:401, 10:401.
- 11th attempt in the login form: alert **"Too many login attempts for this account. Try again in 15 minutes."**.
- Over the limit (raw): HTTP **429**, `Retry-After: 885`, body `{"error":"Too many login attempts for this account. Try again in 15 minutes."}`.
- Counter row at the time: {"action":"login","count":12}.

Signup (5 per IP per hour):

- First 5 attempts: 1:200(ok=true, code=true), 2:200(ok=true, code=true), 3:200(ok=true, code=true), 4:200(ok=true, code=true), 5:200(ok=true, code=true).
- 6th attempt in the signup form: alert **"Too many signup attempts from this connection. Try again in 60 minutes."**, stayed on /signup: true, account created: false.
- Over the limit (raw): HTTP **429**, `Retry-After: 3587`, body `{"error":"Too many signup attempts from this connection. Try again in 60 minutes."}`, account created: false.
- Counter row at the time: {"action":"signup","count":7}.

## No admin side (checklist 30)

| URL | Signed out | Signed in |
| --- | --- | --- |
| `/admin` | 404 | 404 |
| `/admin/login` | 404 | 404 |
| `/admin/users` | 404 | 404 |
| `/admin/notes` | 404 | 404 |
| `/admin/upload` | 404 | 404 |
| `/admin/dashboard` | 404 | 404 |

- Admin links in home HTML: []; in sitemap: []; in robots.txt: [].
- `robots.txt` Disallow lines: `Disallow: /dashboard`, `Disallow: /auth/`, `Disallow: /login`, `Disallow: /signup`, `Disallow: /forgot-password`, `Disallow: /reset-password`.

## Signed-out protection (rule 9.8)

| Page | Status | Location |
| --- | --- | --- |
| `/dashboard` | 307 | `/login?next=%2Fdashboard` |
| `/dashboard/planner` | 307 | `/login?next=%2Fdashboard%2Fplanner` |
| `/dashboard/bookmarks` | 307 | `/login?next=%2Fdashboard%2Fbookmarks` |
| `/dashboard/notes` | 307 | `/login?next=%2Fdashboard%2Fnotes` |
| `/dashboard/settings` | 307 | `/login?next=%2Fdashboard%2Fsettings` |

## axe on account pages (checklist 31 part)

| Page | Critical | Serious | All violations |
| --- | --- | --- | --- |
| signed-in Dashboard (/dashboard) | 0 | 0 | none |
| signed-in Planner (/dashboard/planner) | 0 | 0 | none |
| signed-in Bookmarks (/dashboard/bookmarks) | 0 | 0 | none |
| signed-in Notes (/dashboard/notes) | 0 | 0 | none |
| signed-in Settings (/dashboard/settings) | 0 | 0 | none |

## Checks

- PASS profiles table has no password column (live schema)
- PASS recovery_codes stores code_hash only
- PASS signup sets a session without any email confirmation step
- PASS signup shows a one-time recovery code
- PASS profile row has no password field
- PASS recovery_codes stores only a SHA-256 hash, not the code
- PASS new student lands in the dashboard straight after signup
- PASS signed-in /dashboard works
- PASS signed-in /dashboard/planner works
- PASS signed-in /dashboard/bookmarks works
- PASS signed-in /dashboard/notes works
- PASS signed-in /dashboard/settings works
- PASS signed-out /dashboard redirects to login
- PASS signed-out /dashboard/planner redirects to login
- PASS signed-out /dashboard/bookmarks redirects to login
- PASS signed-out /dashboard/notes redirects to login
- PASS signed-out /dashboard/settings redirects to login
- PASS wrong password says so plainly
- PASS recovery-code reset updates the password and rotates the code
- PASS used recovery code stops working
- PASS new password logs in and opens the dashboard
- PASS login limit: first 10 attempts are 401
- PASS login limit: 11th shows the plain message in the form
- PASS login limit: over the limit returns 429 with Retry-After
- PASS forgot-password offers the recovery-code path
- PASS signup limit: first 5 succeed and return a recovery code
- PASS signup limit: 6th shows the plain message and creates nothing
- PASS signup limit: over the limit returns 429 with Retry-After
- PASS every /admin* URL is a real 404, signed out and signed in
- PASS no admin link in home HTML, sitemap or robots

## Cleanup

- Throwaway accounts deleted: 6; still present: [].
- Signup rate-limit row after cleanup: removed.

## Auth log events seen on the deployment in this window

Events: ["signup_rate_limited","signup_ok","reset_request_failed","login_rate_limited","login_failed","login_ok","recover_failed","recover_ok"]
