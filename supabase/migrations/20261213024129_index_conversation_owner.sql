-- Reconstructed index migration from the verified live schema.
-- Includes the owner and conversation lookup indexes present in production.
begin;

create index if not exists conversations_user_id_idx
  on public.conversations using btree (user_id);

create index if not exists messages_conversation_id_idx
  on public.messages using btree (conversation_id);

commit;
