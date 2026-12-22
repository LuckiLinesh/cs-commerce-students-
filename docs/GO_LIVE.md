# CS Go-Live Guide (Supabase Auth + Vercel)

The app is live at https://cs-commerce-students.vercel.app. This guide records how the
Supabase project and Vercel deployment are wired, for rebuilding or moving the project.

## Step 1 - Supabase project
1. Create a project at https://supabase.com (region nearest India).
2. Run `supabase/schema.sql` in the SQL editor, or push the migrations in `supabase/migrations/`.
   This creates profiles, subjects, bookmarks, notes, plans, notifications, progress,
   auth rate limits and recovery codes, all with row-level security.
3. There is no admin side. Every account is a student account.

## Step 2 - Accounts
1. **Authentication -> Sign In / Providers -> Email**: enable email and password.
2. **Authentication -> URL Configuration**: set the Site URL to the live domain and add
   `/auth/callback` and `/reset-password` redirect URLs for localhost and the live domain.
3. Signup is confirmed immediately by the server route (`/api/auth/signup`), which uses the
   service role key on the server only, then signs the student in. No email confirmation step.
4. Google sign-in is optional: add a Google OAuth client with the Supabase callback URL
   `https://<PROJECT-REF>.supabase.co/auth/v1/callback` and enable Google in Supabase.
5. Password recovery works with a one-time recovery code issued at signup and in Settings.
   The reset-email form also exists at `/forgot-password` when SMTP delivery is configured.

## Step 3 - Environment variables
Server and client (Vercel Project Settings -> Environment Variables, or local `.env.local`):

```
NEXT_PUBLIC_SUPABASE_URL=https://<PROJECT-REF>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon public key>
NEXT_PUBLIC_SITE_URL=https://cs-commerce-students.vercel.app
```

Server-only (never exposed to the browser):

```
SUPABASE_SERVICE_ROLE_KEY=<service_role key>
```

Notes storage is configured in one place, `src/lib/notes-config.ts`, through
`NEXT_PUBLIC_NOTES_STORAGE_BASE_URL`.

## Step 4 - Deploy
1. Push `main` to GitHub; Vercel builds and deploys it.
2. Update Supabase URL Configuration with the production domain.

## Never do this
- Never expose the service_role key to frontend code or prefix it with `NEXT_PUBLIC_`.
- Never commit `.env.local` or `.env.test.local` (both are git-ignored).

## Test checklist
- [ ] Sign up with email and password -> recovery code screen -> onboarding -> dashboard
- [ ] Log out -> log in with email/password
- [ ] Reset password with a recovery code
- [ ] Continue with Google (when configured) -> lands on dashboard
- [ ] Add a note, plan item or bookmark and confirm it is still there after logging in again
- [ ] `/admin` returns 404
