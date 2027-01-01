-- UNDOES change C (supabase/migrations/20261225200000_project_chat.sql), for the time BEFORE anybody has said a line in a
-- project's chat. It refuses, and changes nothing, once one has been said or reported. Run only on Luke's word, after
-- `npm run db:backup`:
--   npm run db -- --file supabase/cleanup/20261225-undo-project-chat.sql --destructive
--   node scripts/db-cli.cjs migration repair --status reverted 20261225200000
-- What goes: the three chat tables (channels, which by then hold no line). file_report and the reports' kinds are put back
-- word for word from 20261120090000_moderation.sql. Re-runnable.

begin;

do $$
begin
  if to_regclass('public.project_messages') is not null then
    lock table public.project_messages in access exclusive mode;
    if exists (select 1 from public.project_messages) or exists (select 1 from public.reports r where r.context_kind = 'project_line') then
      raise exception 'there are lines in a project''s chat: nothing was undone';
    end if;
  end if;
end $$;

alter table public.reports drop constraint if exists reports_context_kind_check;
alter table public.reports add constraint reports_context_kind_check check (context_kind in ('thread', 'reply', 'profile_comment', 'room_line', 'message'));

create or replace function public.file_report(person uuid, why text, words text default '', ctx_kind text default null, ctx_id text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  author uuid;
  copied text := '';
  private boolean := false;
  made uuid;
begin
  if caller is null or public.is_guest() or person is null or person = caller then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if why is null or why not in ('spam', 'harassment', 'nasty', 'other') then raise exception 'pick a reason'; end if;
  if char_length(coalesce(words, '')) > 500 then raise exception 'too long'; end if;
  if (select count(*) from public.reports r where r.reporter = caller and r.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too many reports';
  end if;

  if ctx_kind is not null then
    begin
      if ctx_kind = 'thread' then
        select t.author_id, coalesce(t.title, '') || ' :: ' || coalesce(t.body, ''), t.privacy_at_write <> 'open'
          into author, copied, private
          from public.forum_threads t
         where t.id = ctx_id::uuid
           and (t.privacy_at_write = 'open' or public.is_room_member(t.watch_room_id) or t.author_id = caller)
           and (t.hidden_at is null or t.author_id = caller) and (t.author_id is null or not public.is_banned(t.author_id));
      elsif ctx_kind = 'reply' then
        select c.author_id, c.body, c.privacy_at_write <> 'open' into author, copied, private
          from public.forum_comments c
         where c.id = ctx_id::uuid and (c.privacy_at_write = 'open' or public.forum_thread_is_member(c.thread_id))
           and (c.hidden_at is null or c.author_id = caller) and (c.author_id is null or not public.is_banned(c.author_id));
      elsif ctx_kind = 'profile_comment' then
        select c.author_id, c.body, false into author, copied, private
          from public.profile_comments c join public.profiles p on p.id = c.user_id
         where c.id = ctx_id::uuid
           and (c.user_id = caller or c.author_id = caller
             or (c.kind = 'profile' and p.show_profile_comments)
             or (c.kind = 'avatar' and p.show_avatar_comments)
             or (c.kind = 'song' and p.show_song_comments))
           and (c.hidden_at is null or c.author_id = caller);
      elsif ctx_kind = 'room_line' then
        select m.author_id, m.body, m.privacy_at_write <> 'open' into author, copied, private
          from public.watch_messages m
         where m.id = ctx_id::uuid and (m.privacy_at_write = 'open' or public.is_room_member(m.room_id))
           and (m.hidden_at is null or m.author_id = caller);
      elsif ctx_kind = 'message' then
        select m.author_id, m.body, true into author, copied, private
          from public.comms_messages m join public.comms_threads t on t.id = m.thread_id
         where m.id = ctx_id::uuid and (caller in (t.participant_a, t.participant_b) or public.is_comms_member(t.id));
      else
        raise exception 'not found';
      end if;
    exception when invalid_text_representation then
      raise exception 'not found';
    end;
    if author is null or author <> person then raise exception 'not found'; end if;
  end if;

  begin
    insert into public.reports (kind, reporter, account, reason, note, context_kind, context_id, context_text, context_private)
    values ('report', caller, person, why, coalesce(words, ''), ctx_kind, ctx_id, left(coalesce(copied, ''), 1000), coalesce(private, false))
    returning id into made;
  exception when unique_violation then
    raise exception 'already reported';
  end;
  return made;
end;
$$;

drop policy if exists "project chat presence heard" on realtime.messages;
drop policy if exists "project chat presence said" on realtime.messages;
drop trigger if exists projects_first_channel on public.projects;
drop function if exists public.projects_first_channel();

drop table if exists public.project_reads;
drop table if exists public.project_messages;
drop table if exists public.project_channels;
drop function if exists public.project_channels_guard();
drop function if exists public.project_messages_guard();
drop function if exists public.project_mark_read(uuid);
drop function if exists public.project_unread(uuid);
drop function if exists public.project_topic_id(text);
drop function if exists public.can_talk(uuid);
drop function if exists public.can_see_chat(uuid);

commit;
