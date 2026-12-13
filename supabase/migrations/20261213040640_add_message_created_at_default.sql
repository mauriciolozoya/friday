-- Ensure backend-created messages receive a timestamp when omitted.
-- Verified against the live schema: created_at is NOT NULL and has no client-supplied value.
begin;
alter table public.messages alter column created_at set default now();
commit;
