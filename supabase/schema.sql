-- CS (Commerce Students) - current Postgres schema (students only, no admin role).
-- The notes library itself is static files in public storage described by
-- data/notes-manifest.json; this schema only backs student accounts and their
-- dashboard data. Applied changes live in supabase/migrations.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  role text not null default 'student' check (role = 'student'),
  class_level int check (class_level in (11,12)),
  academic_session text default '2026-27',
  goal text default '',
  subject_slugs text[] not null default '{}',
  subject_slugs_11 text[] not null default '{}',
  subject_slugs_12 text[] not null default '{}',
  compact_cards boolean not null default false,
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

-- Account-side subject list, kept in step with the notes manifest libraries.
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  code text,
  category text not null check (category in ('academic','skill','language')),
  classes int[] not null default '{}',
  description text default '',
  status text not null default 'published' check (status in ('draft','published')),
  sort_order int not null default 0
);

insert into public.subjects (slug, name, code, category, classes, sort_order) values
  ('accountancy', 'Accountancy', null, 'academic', '{11,12}', 1),
  ('business-studies', 'Business Studies', null, 'academic', '{11,12}', 2),
  ('economics', 'Economics', null, 'academic', '{11}', 3),
  ('introductory-macroeconomics', 'Introductory Macroeconomics', null, 'academic', '{12}', 4),
  ('indian-economic-development', 'Indian Economic Development', null, 'academic', '{12}', 5),
  ('english-core', 'English Core', null, 'language', '{11,12}', 6),
  ('entrepreneurship', 'Entrepreneurship', null, 'academic', '{11,12}', 7),
  ('informatics-practices', 'Informatics Practices', null, 'academic', '{11,12}', 8),
  ('information-technology', 'Information Technology', '802', 'skill', '{11,12}', 9)
on conflict (slug) do nothing;

create table if not exists public.subject_sections (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  class_level int not null,
  name text not null,
  sort_order int not null default 0,
  unique (subject_id, class_level, name)
);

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

-- Auth rate limiting (service role only).
create table if not exists public.auth_rate_limits (
  action text not null,
  key text not null,
  window_start timestamptz not null default now(),
  count int not null default 0,
  primary key (action, key)
);

create or replace function public.consume_auth_attempt(
  p_action text, p_key text, p_limit int, p_window_seconds int
)
returns table (allowed boolean, retry_after int)
language plpgsql security definer set search_path = public as $$
declare
  v_now timestamptz := now();
  v_key text := left(p_key, 320);
  v_window interval := make_interval(secs => p_window_seconds);
  v_row public.auth_rate_limits%rowtype;
begin
  if p_limit is null or p_limit < 1 or p_window_seconds is null or p_window_seconds < 1 then
    raise exception 'invalid rate limit parameters';
  end if;
  insert into public.auth_rate_limits as l (action, key, window_start, count)
  values (p_action, v_key, v_now, 1)
  on conflict (action, key) do update
    set window_start = case when l.window_start + v_window <= v_now then v_now else l.window_start end,
        count = case when l.window_start + v_window <= v_now then 1 else l.count + 1 end
  returning l.* into v_row;
  allowed := v_row.count <= p_limit;
  retry_after := greatest(1, ceil(extract(epoch from (v_row.window_start + v_window - v_now)))::int);
  return next;
end; $$;

-- Recovery codes for password reset without email (service role only, hash only).
create table if not exists public.recovery_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  code_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Row Level Security: students read published rows and manage only their own data.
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
alter table public.auth_rate_limits enable row level security;
alter table public.recovery_codes enable row level security;

create policy "own profile" on public.profiles for all
  using (id = auth.uid()) with check (id = auth.uid());
create policy "subjects read published" on public.subjects for select
  using (status = 'published');
create policy "sections read" on public.subject_sections for select
  using (exists (select 1 from public.subjects s where s.id = subject_id and s.status = 'published'));
create policy "chapters read published" on public.chapters for select
  using (status = 'published');
create policy "content read published" on public.content_items for select
  using (status = 'published');
create policy "sessions read" on public.academic_sessions for select using (true);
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
  using (user_id = auth.uid() or user_id is null);
create policy "topics read via chapter" on public.topics for select
  using (exists (select 1 from public.chapters c where c.id = chapter_id and c.status = 'published'));

-- Students may edit only safe profile columns, never role, id, or delete/re-insert.
revoke insert, delete, update on public.profiles from anon, authenticated;
grant update (
  full_name,
  class_level,
  academic_session,
  goal,
  subject_slugs,
  subject_slugs_11,
  subject_slugs_12,
  compact_cards
) on public.profiles to authenticated;

-- Service-role-only objects.
revoke all on table public.auth_rate_limits from anon, authenticated;
revoke all on function public.consume_auth_attempt(text, text, int, int) from public, anon, authenticated;
grant execute on function public.consume_auth_attempt(text, text, int, int) to service_role;
revoke all on table public.recovery_codes from anon, authenticated;
