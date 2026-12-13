-- Restrict client-side message writes to user-authored content.
-- Assistant/system messages must be created by a trusted backend.
begin;
drop policy if exists "Users manage messages in their own conversations" on public.messages;
create policy "Users read messages in their own conversations"
on public.messages for select to authenticated
using (exists (
  select 1 from public.conversations c
  where c.id = messages.conversation_id
    and c.user_id = (select auth.uid())
));
create policy "Users add only their own user messages"
on public.messages for insert to authenticated
with check (
  role = 'user'
  and char_length(content) between 1 and 20000
  and exists (
    select 1 from public.conversations c
    where c.id = messages.conversation_id
      and c.user_id = (select auth.uid())
  )
);
alter table public.messages
  add constraint messages_role_allowed check (role in ('user','assistant','system'));
alter table public.messages
  add constraint messages_content_length check (char_length(content) between 1 and 20000);
commit;
