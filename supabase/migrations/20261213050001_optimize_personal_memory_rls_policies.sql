drop policy if exists personal_memories_select_own on public.personal_memories;
create policy personal_memories_select_own on public.personal_memories
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists personal_memories_insert_own on public.personal_memories;
create policy personal_memories_insert_own on public.personal_memories
  for insert to authenticated with check ((select auth.uid()) = user_id and sensitivity = 'normal');
drop policy if exists personal_memories_update_own on public.personal_memories;
create policy personal_memories_update_own on public.personal_memories
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
drop policy if exists personal_memories_delete_own on public.personal_memories;
create policy personal_memories_delete_own on public.personal_memories
  for delete to authenticated using ((select auth.uid()) = user_id);
