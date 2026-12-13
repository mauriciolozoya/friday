-- Persistent per-user request throttling for the AI gateway.
-- Only the trusted Edge Function (service_role) can execute the limiter.
begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.ai_rate_limits (
  user_id uuid primary key references auth.users(id) on delete cascade,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count >= 0),
  updated_at timestamptz not null default now()
);

revoke all on private.ai_rate_limits from public, anon, authenticated;
grant usage on schema private to service_role;
grant select, insert, update, delete on private.ai_rate_limits to service_role;

create or replace function public.consume_ai_rate_limit(
  p_user_id uuid,
  p_window_seconds integer default 600,
  p_max_requests integer default 10
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_started timestamptz;
begin
  if p_user_id is null
     or p_window_seconds < 60
     or p_window_seconds > 3600
     or p_max_requests < 1
     or p_max_requests > 100 then
    raise exception 'Invalid rate limit parameters';
  end if;

  insert into private.ai_rate_limits(user_id, window_started_at, request_count, updated_at)
  values (p_user_id, now(), 1, now())
  on conflict (user_id) do update
  set
    window_started_at = case
      when private.ai_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
      then now()
      else private.ai_rate_limits.window_started_at
    end,
    request_count = case
      when private.ai_rate_limits.window_started_at <= now() - make_interval(secs => p_window_seconds)
      then 1
      else private.ai_rate_limits.request_count + 1
    end,
    updated_at = now()
  returning request_count, window_started_at into v_count, v_started;

  return v_count <= p_max_requests;
end;
$$;

revoke all on function public.consume_ai_rate_limit(uuid, integer, integer) from public, anon, authenticated;
grant execute on function public.consume_ai_rate_limit(uuid, integer, integer) to service_role;

commit;
