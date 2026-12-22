-- Round 2 accounts work:
--   1. Signup/login rate limiting (service-role only).
--   2. Recovery codes for password reset without email (service-role only, hashed).
--   3. Remove every admin role, helper, policy and write path: students only.

-- 1. Rate limiting -----------------------------------------------------------
create table if not exists public.auth_rate_limits (
  action text not null,
  key text not null,
  window_start timestamptz not null default now(),
  count int not null default 0,
  primary key (action, key)
);

alter table public.auth_rate_limits enable row level security;
revoke all on table public.auth_rate_limits from anon, authenticated;

-- Counts one attempt in a fixed window and returns whether it is allowed plus
-- how many seconds remain in the current window. Only the service role may call it.
create or replace function public.consume_auth_attempt(
  p_action text,
  p_key text,
  p_limit int,
  p_window_seconds int
)
returns table (allowed boolean, retry_after int)
language plpgsql
security definer
set search_path = public
as $$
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
end;
$$;

revoke all on function public.consume_auth_attempt(text, text, int, int) from public, anon, authenticated;
grant execute on function public.consume_auth_attempt(text, text, int, int) to service_role;

-- 2. Recovery codes ----------------------------------------------------------
create table if not exists public.recovery_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  code_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.recovery_codes enable row level security;
revoke all on table public.recovery_codes from anon, authenticated;

-- 3. No admin side -----------------------------------------------------------
drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles for all
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "subjects read published" on public.subjects;
drop policy if exists "subjects admin write" on public.subjects;
create policy "subjects read published" on public.subjects for select
  using (status = 'published');

drop policy if exists "sections read" on public.subject_sections;
drop policy if exists "sections admin write" on public.subject_sections;
create policy "sections read" on public.subject_sections for select
  using (exists (select 1 from public.subjects s where s.id = subject_id and s.status = 'published'));

drop policy if exists "chapters read published" on public.chapters;
drop policy if exists "chapters admin write" on public.chapters;
create policy "chapters read published" on public.chapters for select
  using (status = 'published');

drop policy if exists "content read published" on public.content_items;
drop policy if exists "content admin write" on public.content_items;
create policy "content read published" on public.content_items for select
  using (status = 'published');

drop policy if exists "sessions admin write" on public.academic_sessions;

drop policy if exists "own notifications" on public.notifications;
drop policy if exists "notifications admin write" on public.notifications;
create policy "own notifications" on public.notifications for select
  using (user_id = auth.uid() or user_id is null);

drop policy if exists "topics read via chapter" on public.topics;
drop policy if exists "topics admin write" on public.topics;
create policy "topics read via chapter" on public.topics for select
  using (exists (select 1 from public.chapters c where c.id = chapter_id and c.status = 'published'));

drop trigger if exists guard_profile_role on public.profiles;
drop function if exists public.guard_profile_role();
drop function if exists public.is_admin();

update public.profiles set role = 'student' where role <> 'student';
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check check (role = 'student');
alter table public.profiles drop column if exists theme;

-- Keep the account subjects table in step with the notes manifest libraries
-- (Class 12 Economics is now two books; no other subject is offered).
insert into public.subjects (slug, name, code, category, classes, description, status, sort_order) values
  ('accountancy', 'Accountancy', null, 'academic', '{11,12}', '', 'published', 1),
  ('business-studies', 'Business Studies', null, 'academic', '{11,12}', '', 'published', 2),
  ('economics', 'Economics', null, 'academic', '{11}', '', 'published', 3),
  ('introductory-macroeconomics', 'Introductory Macroeconomics', null, 'academic', '{12}', '', 'published', 4),
  ('indian-economic-development', 'Indian Economic Development', null, 'academic', '{12}', '', 'published', 5),
  ('english-core', 'English Core', null, 'language', '{11,12}', '', 'published', 6),
  ('entrepreneurship', 'Entrepreneurship', null, 'academic', '{11,12}', '', 'published', 7),
  ('informatics-practices', 'Informatics Practices', null, 'academic', '{11,12}', '', 'published', 8),
  ('information-technology', 'Information Technology', '802', 'skill', '{11,12}', '', 'published', 9)
on conflict (slug) do update
  set name = excluded.name,
      code = excluded.code,
      category = excluded.category,
      classes = excluded.classes,
      status = 'published',
      sort_order = excluded.sort_order;

delete from public.subjects
where slug not in (
  'accountancy',
  'business-studies',
  'economics',
  'introductory-macroeconomics',
  'indian-economic-development',
  'english-core',
  'entrepreneurship',
  'informatics-practices',
  'information-technology'
);
