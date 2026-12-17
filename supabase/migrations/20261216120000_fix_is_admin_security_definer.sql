-- is_admin() is referenced by RLS policies on public.profiles itself. Without
-- SECURITY DEFINER, evaluating the policy re-enters the policy (infinite recursion →
-- "stack depth limit exceeded") for anyone who queries profiles, including anonymous
-- visitors. SECURITY DEFINER runs the lookup as the function owner (bypassing RLS)
-- while still keying strictly on auth.uid(), so callers cannot influence the result.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;
