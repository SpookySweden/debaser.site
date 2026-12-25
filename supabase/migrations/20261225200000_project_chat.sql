-- A project's CHAT (SPEC-new-projects.md: "its own discord server style chatroom"; the PROJECTS thinker's DESIGN.md, "Change C").
-- Applied only after Luke's typed OK to this file and its dry run, with `npm run db:backup` first. Stands on change A
-- (20261224063129_member_projects.sql) and the moderation tables (20261120090000_moderation.sql).
--
-- ORDER: run this only AFTER change B (20261225124232_project_documents.sql). This file is dated later, so change B pushed
-- after it would be out of order for db:push. It uses nothing of change B.
--
-- What this adds, in plain words. Nothing existing is deleted or changed, but for one more kind of thing that can be reported:
--   1. Channels, the lines said in them, and how far each person has read. A project with the CHAT shelf on always has a
--      #general channel; at most 30.
--   2. Who reads and talks: every signed-in account that can see the project (Luke, 2026-12-23: "Anyone who can see it"),
--      while the shelf is on. A PRIVATE project's chat is its people's alone. Signed-out visitors and stream guests get nothing.
--      A banned account only reads. Somebody you blocked is not shown to you.
--   3. Who changes what: channels are made, renamed and removed by the owner and managers (removing one removes its lines).
--      A line is rewritten only by its writer; removed for good by its writer, the owner, a manager, or a moderator who can
--      see the project. A moderator gets no way into a private project.
--   4. At most 2,000 letters a line and 60 lines a minute a person.
--   5. New lines arrive live, and who is here / typing is heard only by people who may read the chat.
--   6. A line can be reported like a room's line: the moderators get a copy of its words, only if the reporter could read it.
-- Deleting an account keeps what it said, with no account behind it. Deleting a project deletes its chat.
--
-- Undo (before anybody has said a line): supabase/cleanup/20261225-undo-project-chat.sql. Proof:
-- Temp/db/project-chat-rules.sh (a throwaway database only). Re-runnable.

-- 1. The tables ------------------------------------------------------------------------------------------------------------

create table if not exists public.project_channels (
  id uuid primary key default gen_random_uuid(),
  project uuid not null references public.projects (id) on delete cascade,
  name text not null,
  line text not null default '',
  "position" integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.project_channels drop constraint if exists project_channels_words_shape;
alter table public.project_channels add constraint project_channels_words_shape
  check (name ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(name) <= 30 and char_length(line) <= 140);
create unique index if not exists project_channels_name_once on public.project_channels (project, name);

create table if not exists public.project_messages (
  id uuid primary key default gen_random_uuid(),
  channel uuid not null references public.project_channels (id) on delete cascade,
  project uuid not null references public.projects (id) on delete cascade,
  author_id uuid default auth.uid() references auth.users (id) on delete set null,
  author_label text not null default 'Unknown',
  body text not null,
  -- The line it answers. Not a foreign key: a removed line leaves its answers saying so.
  reply_to uuid,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
alter table public.project_messages drop constraint if exists project_messages_body_shape;
alter table public.project_messages add constraint project_messages_body_shape check (char_length(btrim(body)) >= 1 and char_length(body) <= 2000);
create index if not exists project_messages_by_channel on public.project_messages (channel, created_at desc);
create index if not exists project_messages_by_project on public.project_messages (project);
create index if not exists project_messages_by_author on public.project_messages (author_id, created_at desc);

create table if not exists public.project_reads (
  person uuid not null references auth.users (id) on delete cascade,
  channel uuid not null references public.project_channels (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (person, channel)
);
create index if not exists project_reads_by_channel on public.project_reads (channel);

alter table public.project_channels enable row level security;
alter table public.project_messages enable row level security;
alter table public.project_reads enable row level security;
revoke all on public.project_channels from public, anon, authenticated;
revoke all on public.project_messages from public, anon, authenticated;
revoke all on public.project_reads from public, anon, authenticated;

-- 2. Who may read and talk -------------------------------------------------------------------------------------------------

create or replace function public.can_see_chat(project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and public.can_read_shelf($1, 'chat');
$$;
revoke all on function public.can_see_chat(uuid) from public, anon, authenticated;
grant execute on function public.can_see_chat(uuid) to authenticated, service_role;

create or replace function public.can_talk(project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.can_see_chat($1) and not public.is_banned()
    and exists (select 1 from public.projects p where p.id = $1 and 'chat' = any (p.shelves));
$$;
revoke all on function public.can_talk(uuid) from public, anon, authenticated;
grant execute on function public.can_talk(uuid) to authenticated, service_role;

-- A live topic `project:<uuid>` read safely: anything else is no project.
create or replace function public.project_topic_id(topic text)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case
    when topic ~ '^project:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then substr(topic, 9)::uuid
    else null
  end;
$$;

-- 3. Guards ----------------------------------------------------------------------------------------------------------------

create or replace function public.project_channels_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    -- The last one stays, unless the whole project is going.
    if exists (select 1 from public.projects p where p.id = old.project)
      and not exists (select 1 from public.project_channels c where c.project = old.project and c.id <> old.id) then
      raise exception 'a project keeps at least one channel';
    end if;
    return old;
  end if;
  new.line := btrim(regexp_replace(new.line, '\s+', ' ', 'g'));
  if tg_op = 'UPDATE' then
    new.id := old.id;
    new.project := old.project;
    new."position" := old."position";
    new.created_at := old.created_at;
    return new;
  end if;
  -- Asked first, so the answers below tell an outsider nothing about a project.
  if auth.uid() is not null and not public.can_manage_project(new.project) then
    raise exception 'only the owner and managers make channels' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('project-channels:' || new.project::text, 0));
  if (select count(*) from public.project_channels c where c.project = new.project) >= 30 then
    raise exception 'that is 30 channels, the most a project can have';
  end if;
  new."position" := coalesce((select max(c."position") from public.project_channels c where c.project = new.project), 0) + 1;
  new.created_at := now();
  return new;
end;
$$;
revoke all on function public.project_channels_guard() from public, anon, authenticated;
drop trigger if exists project_channels_guard on public.project_channels;
create trigger project_channels_guard before insert or update or delete on public.project_channels
  for each row execute function public.project_channels_guard();

create or replace function public.project_messages_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if tg_op = 'UPDATE' then
    new.id := old.id;
    new.channel := old.channel;
    new.project := old.project;
    new.author_label := old.author_label;
    new.reply_to := old.reply_to;
    new.created_at := old.created_at;
    -- It goes empty only when the account itself is gone: putting a deleted account back would refuse its deletion.
    if not (new.author_id is null and not exists (select 1 from auth.users u where u.id = old.author_id)) then
      new.author_id := old.author_id;
    end if;
    if new.body is distinct from old.body then
      new.edited_at := now();
    else
      new.edited_at := old.edited_at;
    end if;
    return new;
  end if;

  select c.project into new.project from public.project_channels c where c.id = new.channel;
  -- Asked first, so the answers below tell an outsider nothing about a channel.
  if me is not null and not coalesce(public.can_talk(new.project), false) then
    raise exception 'you can''t talk here' using errcode = '42501';
  end if;
  if new.project is null then
    raise exception 'no such channel';
  end if;
  if me is not null then
    new.author_id := me;
    perform pg_advisory_xact_lock(hashtextextended('project-lines:' || me::text, 0));
    if (select count(*) from public.project_messages m where m.author_id = me and m.created_at > now() - interval '1 minute') >= 60 then
      raise exception 'that is 60 lines in a minute: wait a moment';
    end if;
  end if;
  new.author_label := public.project_name_of(new.author_id);
  new.created_at := clock_timestamp();
  new.edited_at := null;
  if new.reply_to is not null and not exists (select 1 from public.project_messages m where m.id = new.reply_to and m.channel = new.channel) then
    raise exception 'that line is gone';
  end if;
  return new;
end;
$$;
revoke all on function public.project_messages_guard() from public, anon, authenticated;
drop trigger if exists project_messages_guard on public.project_messages;
create trigger project_messages_guard before insert or update on public.project_messages
  for each row execute function public.project_messages_guard();

-- A project with the CHAT shelf on has somewhere to talk.
create or replace function public.projects_first_channel()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if 'chat' = any (new.shelves) and not exists (select 1 from public.project_channels c where c.project = new.id) then
    insert into public.project_channels (project, name, line) values (new.id, 'general', 'Anything about the project.');
  end if;
  return null;
end;
$$;
revoke all on function public.projects_first_channel() from public, anon, authenticated;
drop trigger if exists projects_first_channel on public.projects;
create trigger projects_first_channel after insert or update of shelves on public.projects
  for each row execute function public.projects_first_channel();

-- A project that already had CHAT among its shelves: the trigger only sees shelves being written, so it is given its
-- #general here. (Re-runnable: only where it has no channel.)
insert into public.project_channels (project, name, line)
select p.id, 'general', 'Anything about the project.'
from public.projects p
where 'chat' = any (p.shelves) and not exists (select 1 from public.project_channels c where c.project = p.id);

-- 4. Rules -----------------------------------------------------------------------------------------------------------------

grant select on public.project_channels to authenticated;
grant insert (project, name, line) on public.project_channels to authenticated;
grant update (name, line) on public.project_channels to authenticated;
grant delete on public.project_channels to authenticated;
grant select on public.project_messages to authenticated;
grant insert (channel, body, reply_to) on public.project_messages to authenticated;
grant update (body) on public.project_messages to authenticated;
grant delete on public.project_messages to authenticated;
grant select on public.project_reads to authenticated;

drop policy if exists "project channels seen with the chat" on public.project_channels;
create policy "project channels seen with the chat" on public.project_channels
  for select to authenticated using (public.can_see_chat(project));
drop policy if exists "project channels made by owner and managers" on public.project_channels;
create policy "project channels made by owner and managers" on public.project_channels
  for insert to authenticated with check (public.can_manage_project(project));
drop policy if exists "project channels changed by owner and managers" on public.project_channels;
create policy "project channels changed by owner and managers" on public.project_channels
  for update to authenticated using (public.can_manage_project(project)) with check (public.can_manage_project(project));
drop policy if exists "project channels removed by owner and managers" on public.project_channels;
create policy "project channels removed by owner and managers" on public.project_channels
  for delete to authenticated using (public.can_manage_project(project));

drop policy if exists "project lines seen with the chat" on public.project_messages;
create policy "project lines seen with the chat" on public.project_messages
  for select to authenticated
  using (public.can_see_chat(project) and (author_id is null or not public.blocked_by_me(author_id)));
drop policy if exists "project lines said by who may talk" on public.project_messages;
create policy "project lines said by who may talk" on public.project_messages
  for insert to authenticated with check (public.can_talk(project) and author_id = (select auth.uid()));
drop policy if exists "project lines rewritten by their writer" on public.project_messages;
create policy "project lines rewritten by their writer" on public.project_messages
  for update to authenticated
  using (author_id = (select auth.uid()) and public.can_talk(project))
  with check (author_id = (select auth.uid()) and public.can_talk(project));
drop policy if exists "project lines removed by writer, runners or moderator" on public.project_messages;
create policy "project lines removed by writer, runners or moderator" on public.project_messages
  for delete to authenticated
  using (
    public.can_see_chat(project)
    and (
      (author_id = (select auth.uid()) and not (select public.is_banned()))
      or public.can_manage_project(project)
      or (select public.is_admin())
    )
  );

drop policy if exists "project reads are one's own" on public.project_reads;
create policy "project reads are one's own" on public.project_reads
  for select to authenticated using (person = (select auth.uid()));

drop policy if exists "guests stay out" on public.project_channels;
create policy "guests stay out" on public.project_channels as restrictive for select to authenticated using (not (select public.is_guest()));
drop policy if exists "guests stay out" on public.project_messages;
create policy "guests stay out" on public.project_messages as restrictive for select to authenticated using (not (select public.is_guest()));
drop policy if exists "guests stay out" on public.project_reads;
create policy "guests stay out" on public.project_reads as restrictive for select to authenticated using (not (select public.is_guest()));

-- 5. For the site ----------------------------------------------------------------------------------------------------------

-- "I have read this channel up to now."
create or replace function public.project_mark_read(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  of_project uuid;
begin
  select c.project into of_project from public.project_channels c where c.id = target;
  if of_project is null or not coalesce(public.can_see_chat(of_project), false) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  insert into public.project_reads (person, channel, read_at) values (auth.uid(), target, clock_timestamp())
    on conflict (person, channel) do update set read_at = clock_timestamp();
end;
$$;
revoke all on function public.project_mark_read(uuid) from public, anon, authenticated;
grant execute on function public.project_mark_read(uuid) to authenticated, service_role;

-- How many lines of others are new in each channel. Asked as the caller, so the rules above apply.
create or replace function public.project_unread(project uuid)
returns table (channel uuid, lines integer)
language sql
stable
security invoker
set search_path = ''
as $$
  select c.id, count(m.id)::integer
  from public.project_channels c
  left join public.project_reads r on r.channel = c.id and r.person = auth.uid()
  left join public.project_messages m
    on m.channel = c.id and m.author_id is distinct from auth.uid() and (r.read_at is null or m.created_at > r.read_at)
  where c.project = $1
  group by c.id;
$$;
revoke all on function public.project_unread(uuid) from public, anon, authenticated;
grant execute on function public.project_unread(uuid) to authenticated, service_role;

-- 6. Live ------------------------------------------------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'project_messages') then
    alter publication supabase_realtime add table public.project_messages;
  end if;
end $$;

drop policy if exists "project chat presence heard" on realtime.messages;
create policy "project chat presence heard" on realtime.messages
  for select to authenticated
  using (realtime.messages.extension in ('presence', 'broadcast') and public.can_see_chat(public.project_topic_id(realtime.topic())));
drop policy if exists "project chat presence said" on realtime.messages;
create policy "project chat presence said" on realtime.messages
  for insert to authenticated
  with check (
    (realtime.messages.extension = 'presence' and public.can_see_chat(public.project_topic_id(realtime.topic())))
    or (realtime.messages.extension = 'broadcast' and public.can_talk(public.project_topic_id(realtime.topic())))
  );

-- 7. Reports ---------------------------------------------------------------------------------------------------------------
-- One more kind of line can be reported; the rest of file_report is as 20261120090000_moderation.sql left it.

alter table public.reports drop constraint if exists reports_context_kind_check;
alter table public.reports add constraint reports_context_kind_check check (context_kind in ('thread', 'reply', 'profile_comment', 'room_line', 'message', 'project_line'));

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
      elsif ctx_kind = 'project_line' then
        -- A line of a project's chat (change C), only where the reporter can see that chat.
        select m.author_id, m.body, p.visibility <> 'public' into author, copied, private
          from public.project_messages m join public.projects p on p.id = m.project
         where m.id = ctx_id::uuid and public.can_see_chat(m.project);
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
