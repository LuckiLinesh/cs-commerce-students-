-- CS (Commerce Students) — Postgres schema v2: STRUCTURE + SUBJECT CATALOGUE ONLY.
-- No notes / questions / answers exist yet. Run once in Supabase SQL Editor (see docs/GO_LIVE.md).
-- Modular monolith: one Postgres DB, RLS-enforced roles.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'student' check (role in ('student','admin')),
  class_level int check (class_level in (11,12)),
  academic_session text default '2026-27',
  goal text default '',
  subject_slugs text[] not null default '{}',
  created_at timestamptz not null default now()
);

-- Auto-create a profile row for every new auth user (email or Google).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role, subject_slugs)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), 'student', '{}')
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table if not exists public.academic_sessions (
  id uuid primary key default gen_random_uuid(),
  label text unique not null,
  is_current boolean not null default false
);
insert into public.academic_sessions (label, is_current) values
  ('2026-27', true), ('2025-26', false), ('2024-25', false)
on conflict (label) do nothing;

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  code text,
  category text not null check (category in ('academic','skill','language')),
  classes int[] not null default '{}',
  description text default '',
  status text not null default 'draft' check (status in ('draft','published')),
  sort_order int not null default 0
);

-- Subject catalogue (structure/metadata only — no educational content).
insert into public.subjects (slug, name, code, category, classes, description, status, sort_order) values
  ('accountancy','Accountancy',null,'academic','{11,12}','Theory, formats and numerical practice — structure ready for class-specific chapters.','published',1),
  ('business-studies','Business Studies',null,'academic','{11,12}','Class-specific chapters with case-study learning built into the chapter template.','published',2),
  ('economics','Economics',null,'academic','{11,12}','Statistics, micro and macro foundations, kept in separate class sections.','published',3),
  ('english-core','English Core',null,'language','{11,12}','Core English textbooks and chapters, organised by class.','published',4),
  ('english-elective','English Elective',null,'language','{11,12}','Elective English kept distinct from English Core.','published',5),
  ('mathematics','Mathematics',null,'academic','{11,12}','Formulas, worked practice and interactive tools ready in the chapter architecture.','published',6),
  ('applied-mathematics','Applied Mathematics',null,'academic','{11,12}','A separate subject from Mathematics, with its own chapters and practice slots.','published',7),
  ('informatics-practices','Informatics Practices',null,'academic','{11,12}','Kept separate from Information Technology (802).','published',8),
  ('information-technology','Information Technology','802','skill','{11,12}','Skill subject (802) with practical-oriented chapter structure.','published',9),
  ('entrepreneurship','Entrepreneurship',null,'academic','{11,12}','A standalone academic subject structure.','published',10),
  ('marketing','Marketing','812','skill','{11,12}','Skill subject (812) with its own chapter and activity slots.','published',11),
  ('legal-studies','Legal Studies',null,'academic','{11,12}','Configurable subject — enable per class and session in Admin.','draft',20),
  ('computer-science','Computer Science',null,'academic','{11,12}','Configurable subject — kept distinct from Informatics Practices and IT.','draft',21),
  ('physical-education','Physical Education',null,'academic','{11,12}','Configurable subject — enable per class and session in Admin.','draft',22),
  ('psychology','Psychology',null,'academic','{11,12}','Configurable subject — enable per class and session in Admin.','draft',23),
  ('artificial-intelligence','Artificial Intelligence',null,'skill','{11,12}','Configurable skill subject slot for future content.','draft',24),
  ('data-science','Data Science',null,'skill','{11,12}','Configurable skill subject slot for future content.','draft',25)
on conflict (slug) do nothing;

create table if not exists public.subject_sections (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  class_level int not null,
  name text not null,
  sort_order int not null default 0,
  unique (subject_id, class_level, name)
);
insert into public.subject_sections (subject_id, class_level, name, sort_order)
  select id, 11, 'Statistics for Economics', 1 from public.subjects where slug = 'economics'
on conflict do nothing;
insert into public.subject_sections (subject_id, class_level, name, sort_order)
  select id, 11, 'Introductory Microeconomics', 2 from public.subjects where slug = 'economics'
on conflict do nothing;
insert into public.subject_sections (subject_id, class_level, name, sort_order)
  select id, 12, 'Introductory Macroeconomics', 1 from public.subjects where slug = 'economics'
on conflict do nothing;
insert into public.subject_sections (subject_id, class_level, name, sort_order)
  select id, 12, 'Indian Economic Development', 2 from public.subjects where slug = 'economics'
on conflict do nothing;

create table if not exists public.student_subjects (
  user_id uuid not null references public.profiles(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  primary key (user_id, subject_id)
);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  section_id uuid references public.subject_sections(id) on delete set null,
  class_level int not null,
  academic_session text not null default '2026-27',
  title text not null,
  slug text not null,
  sort_order int not null default 0,
  status text not null default 'draft' check (status in ('draft','published')),
  unique (subject_id, class_level, slug)
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null, sort_order int not null default 0
);

create table if not exists public.content_items (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  kind text not null check (kind in ('note','quick_revision','definition','formula_sheet','mcq','short_answer','long_answer','case_study','pyq','solution','test')),
  title text default '',
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default '',
  href text not null default '',
  kind text not null default '',
  subject_id uuid references public.subjects(id) on delete cascade,
  chapter_id uuid references public.chapters(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.student_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  tab text not null default '',
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, chapter_id, tab)
);

create table if not exists public.personal_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null, body text default '',
  created_at timestamptz not null default now()
);

create table if not exists public.study_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null, planned_on date not null,
  kind text not null default 'study' check (kind in ('study','revision','test')),
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  title text not null, body text default '',
  created_at timestamptz not null default now()
);

-- ── Row Level Security ──────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.academic_sessions enable row level security;
alter table public.subjects enable row level security;
alter table public.subject_sections enable row level security;
alter table public.student_subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.topics enable row level security;
alter table public.content_items enable row level security;
alter table public.bookmarks enable row level security;
alter table public.student_progress enable row level security;
alter table public.personal_notes enable row level security;
alter table public.study_plans enable row level security;
alter table public.notifications enable row level security;

create or replace function public.is_admin() returns boolean language sql stable as
  $$ select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin') $$;

create policy "own profile" on public.profiles for all
  using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy "subjects read published" on public.subjects for select
  using (status = 'published' or public.is_admin());
create policy "subjects admin write" on public.subjects for all
  using (public.is_admin()) with check (public.is_admin());
create policy "sections read" on public.subject_sections for select
  using (exists (select 1 from public.subjects s where s.id = subject_id and (s.status='published' or public.is_admin())));
create policy "sections admin write" on public.subject_sections for all
  using (public.is_admin()) with check (public.is_admin());
create policy "chapters read published" on public.chapters for select
  using (status = 'published' or public.is_admin());
create policy "chapters admin write" on public.chapters for all
  using (public.is_admin()) with check (public.is_admin());
create policy "content read published" on public.content_items for select
  using (status = 'published' or public.is_admin());
create policy "content admin write" on public.content_items for all
  using (public.is_admin()) with check (public.is_admin());
create policy "sessions read" on public.academic_sessions for select using (true);
create policy "sessions admin write" on public.academic_sessions for all
  using (public.is_admin()) with check (public.is_admin());
create policy "own enrolments" on public.student_subjects for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own bookmarks" on public.bookmarks for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own progress" on public.student_progress for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own notes" on public.personal_notes for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own plans" on public.study_plans for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own notifications" on public.notifications for select
  using (user_id = auth.uid() or user_id is null or public.is_admin());
create policy "notifications admin write" on public.notifications for all
  using (public.is_admin()) with check (public.is_admin());
create policy "topics read via chapter" on public.topics for select
  using (exists (select 1 from public.chapters c where c.id = chapter_id and (c.status='published' or public.is_admin())));
create policy "topics admin write" on public.topics for all
  using (public.is_admin()) with check (public.is_admin());
