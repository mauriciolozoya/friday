create table if not exists public.personal_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  category text not null check (char_length(category) between 1 and 40),
  content text not null check (char_length(content) between 1 and 2000),
  source_conversation_id bigint references public.conversations(id) on delete set null,
  confidence numeric(3,2) not null default 0.80 check (confidence >= 0 and confidence <= 1),
  sensitivity text not null default 'normal' check (sensitivity in ('normal','sensitive')),
  source_type text not null default 'manual' check (source_type in ('manual','conversation','imported')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_confirmed_at timestamptz
);
create index if not exists personal_memories_user_category_idx
  on public.personal_memories(user_id, category, updated_at desc);
alter table public.personal_memories enable row level security;
drop policy if exists personal_memories_select_own on public.personal_memories;
create policy personal_memories_select_own on public.personal_memories for select to authenticated using (auth.uid() = user_id);
drop policy if exists personal_memories_insert_own on public.personal_memories;
create policy personal_memories_insert_own on public.personal_memories for insert to authenticated with check (auth.uid() = user_id and sensitivity = 'normal');
drop policy if exists personal_memories_update_own on public.personal_memories;
create policy personal_memories_update_own on public.personal_memories for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists personal_memories_delete_own on public.personal_memories;
create policy personal_memories_delete_own on public.personal_memories for delete to authenticated using (auth.uid() = user_id);
revoke all on public.personal_memories from anon;
grant select, insert, update, delete on public.personal_memories to authenticated;
