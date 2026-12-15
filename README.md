# CS — Commerce Students

Premium CBSE Class 11 & 12 commerce learning platform. **v1 = complete website infrastructure with zero study content** (no notes, MCQs, PYQs, answers or fake stats — by design). Content is added in the next phase through Admin.

**Confirmed decisions:** brand = **CS** only (no ICE), subtle ice-glass UI on deep navy, local-first auth (Supabase-ready), Next.js + TypeScript + Tailwind v4 + Framer Motion + Three.js.

## Run it

```powershell
cd C:\Users\lucki\OneDrive\Desktop\LUCKI\CS
npm.cmd install
npm.cmd run dev        # http://localhost:3000
npm.cmd run build      # production build check
```

> Windows note: if `npm` is blocked by PowerShell execution policy, use `npm.cmd` as above.

## Accounts (live — Supabase Auth)

Real accounts only, no demo users: **Continue with Google** or **email + password** (with email verification and password reset), backed by Postgres with row-level security. Until you add your Supabase keys (`.env.local`), login/signup pages show a clear “set up” notice instead of fake accounts.

**To go live, follow `docs/GO_LIVE.md`** (create the free Supabase project → run `supabase/schema.sql` → enable Email + Google providers → paste the two keys → promote yourself to admin → deploy on Vercel).

## What's inside

- **Landing** — Three.js crystal hero, class entry, searchable subject library, features, dashboard preview, about, future tools, FAQ.
- **Auth** — Continue with Google or email+password with verification/reset (Supabase Auth), onboarding, protected dashboard & admin routes. Profiles, enrolments, bookmarks, notes, plans and notifications persist in Postgres per account.
- **Student app** — dashboard (enrolled subjects, honest empty progress, planner summary, bookmarks, notifications), study planner/calendar, personal notes, bookmarks, settings/profile. Press **Ctrl+K** for search.
- **Classes & subjects** — `/classes/11`, `/classes/12`, subject pages grouped Academic / Language / Skill; Economics sections kept separate; codes 802 (IT) & 812 (Marketing).
- **Chapter template** — Overview, Notes, Quick Revision, Definitions, Formula Sheet, MCQs, Short/Long Answers, Case Studies, PYQs, Solutions, Practice Tests — all professional empty states, ready for real content.
- **Admin** — live student count from `profiles`, subjects/sessions config with Draft/Published toggles, empty content collections, bulk-import foundation, role notes. Students are blocked by route guard **and** Postgres RLS.
- **Brand** — original CS monogram (see `docs/BRAND.md`, `public/brand/`, `src/components/Logo.tsx`).

## Go live

See **`docs/GO_LIVE.md`** for the complete checklist: Supabase project → `supabase/schema.sql` → Email + Google providers → `.env.local` keys → admin promotion SQL → Vercel deployment + redirect URLs.

## Add content later (next phase)

Admin → Chapters → create chapter → add `content_items` by kind (note, mcq, pyq, solution…) → Publish. Chapter pages, search and progress pick it up with no code changes.

## Project map

```
src/app/            routes (landing, (auth), dashboard, classes, admin)
src/components/     Logo, Navbar, Footer, CommandPalette, CrystalScene, ui (cards/empty states)
src/lib/            types, subjects catalogue (config), store (local auth/state)
public/brand/       CS logo SVG sources + app icon
supabase/schema.sql Postgres + RLS structure (empty)
docs/BRAND.md       logo concept & usage
```
