-- Block privilege escalation through profiles: students may only edit their own
-- safe profile fields, never role / id, and cannot delete or re-insert profiles.
revoke insert, delete, update on public.profiles from anon, authenticated;

grant update (
  full_name,
  class_level,
  academic_session,
  goal,
  subject_slugs,
  subject_slugs_11,
  subject_slugs_12,
  compact_cards,
  theme
) on public.profiles to authenticated;

-- Defence in depth: reject any role change attempted by a non-admin JWT.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and new.role <> 'student' and not public.is_admin() then
      raise exception 'Only admins can assign roles' using errcode = '42501';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.role is distinct from old.role and auth.uid() is not null and not public.is_admin() then
      raise exception 'Only admins can change roles' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guard_profile_role on public.profiles;
create trigger guard_profile_role
  before insert or update of role on public.profiles
  for each row execute function public.guard_profile_role();

revoke all on function public.guard_profile_role() from public, anon, authenticated;
