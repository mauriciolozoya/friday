-- Defense in depth: keep the private rate-limit table inaccessible to client roles.
-- No client policies are intentionally created; service_role bypasses RLS.
begin;
alter table private.ai_rate_limits enable row level security;
commit;
