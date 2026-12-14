drop policy if exists action_approvals_update_own_pending on public.action_approvals;
create policy action_approvals_update_own_pending on public.action_approvals
  for update to authenticated
  using ((select auth.uid()) = user_id and status = 'pending' and expires_at > now())
  with check ((select auth.uid()) = user_id and status in ('approved','rejected'));
grant update (status, responded_at) on public.action_approvals to authenticated;
create or replace function public.respond_to_action_approval(p_approval_id uuid, p_decision text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if p_decision not in ('approved','rejected') then
    raise exception 'Invalid decision';
  end if;
  update public.action_approvals
     set status = p_decision, responded_at = now()
   where id = p_approval_id
     and user_id = (select auth.uid())
     and status = 'pending'
     and expires_at > now();
  return found;
end;
$$;
revoke all on function public.respond_to_action_approval(uuid,text) from public, anon;
grant execute on function public.respond_to_action_approval(uuid,text) to authenticated;
