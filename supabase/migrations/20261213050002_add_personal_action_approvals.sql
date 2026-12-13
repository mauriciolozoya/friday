create table if not exists public.action_approvals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action_type text not null check (char_length(action_type) between 1 and 80),
  target text not null check (char_length(target) between 1 and 240),
  summary text not null check (char_length(summary) between 1 and 1000),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  status text not null default 'pending' check (status in ('pending','approved','rejected','expired','cancelled')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  responded_at timestamptz,
  check (expires_at > created_at)
);
create index if not exists action_approvals_user_status_idx
  on public.action_approvals(user_id, status, created_at desc);
alter table public.action_approvals enable row level security;
drop policy if exists action_approvals_select_own on public.action_approvals;
create policy action_approvals_select_own on public.action_approvals
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists action_approvals_insert_pending_own on public.action_approvals;
create policy action_approvals_insert_pending_own on public.action_approvals
  for insert to authenticated with check ((select auth.uid()) = user_id and status = 'pending');
revoke all on public.action_approvals from anon;
grant select, insert on public.action_approvals to authenticated;
create or replace function public.respond_to_action_approval(p_approval_id uuid, p_decision text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if p_decision not in ('approved','rejected') then raise exception 'Invalid decision'; end if;
  update public.action_approvals set status = p_decision, responded_at = now()
   where id = p_approval_id and user_id = (select auth.uid())
     and status = 'pending' and expires_at > now();
  return found;
end;
$$;
revoke all on function public.respond_to_action_approval(uuid,text) from public, anon;
grant execute on function public.respond_to_action_approval(uuid,text) to authenticated;
