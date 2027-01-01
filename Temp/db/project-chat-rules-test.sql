-- Change C's rules asked on a throwaway Postgres, as every kind of person (project-chat-rules.sh). Any failed line stops the run.
\set ON_ERROR_STOP on

create table t.tally (n integer not null default 0);
insert into t.tally values (0);
-- Tried and undone, by everybody: it goes through (or, for a question, answers true) for the people named and nobody else.
create function t.only(people text, statement text, what text) returns void language plpgsql as $$
declare
  someone text;
  said text;
  could boolean;
begin
  foreach someone in array array['owner', 'manager', 'editor', 'reader', 'other', 'banned', 'mod', 'guest', 'visitor'] loop
    said := t.ask(someone, statement);
    if said ~ '^refused (42P01|42703|42883|42601|22)' then raise exception 'BAD QUESTION: % (%: %)', what, someone, said; end if;
    could := case when left(statement, 1) = '?' then said = 'true' else said like 'did %' and said <> 'did 0' end;
    if could is distinct from (someone = any (string_to_array(people, ' '))) then
      raise exception 'RULE FAILED: % (%: %)', what, someone, said;
    end if;
    update t.tally set n = n + 1;
  end loop;
end $$;
-- As somebody, and kept.
create function t.done(who text, statement text) returns void language plpgsql as $$
begin
  perform t.login(who);
  perform set_config('role', 'authenticated', false);
  execute statement;
  perform set_config('role', 'none', false);
  perform t.login(null);
end $$;
create function t.says(got boolean, what text) returns void language plpgsql as $$
begin
  if got is not true then raise exception 'RULE FAILED: %', what; end if;
  update t.tally set n = n + 1;
end $$;

-- The project that had CHAT on before the change ran (twice): one #general, not two. Then out of the way.
select t.says((select count(*) = 1 and bool_and(name = 'general') from public.project_channels where project = t.doc('early')), 'a project that already had CHAT on has its #general, once');
delete from public.projects where id = t.doc('early');

-- Three projects with CHAT on: private, members and everyone. The people are on the private one and the public one.
insert into public.projects (id, name, owner, visibility, shelves) values
  (t.doc('private'), 'Private', t.id('owner'), 'private', '{chat,people}'),
  (t.doc('members'), 'Members', t.id('owner'), 'members', '{chat}'),
  (t.doc('public'), 'Public', t.id('owner'), 'public', '{chat,people}');
insert into public.project_people (project, person, role)
  select p, t.id(x), r from unnest(array[t.doc('private'), t.doc('public')]) p,
  (values ('manager', 'manager'), ('editor', 'editor'), ('reader', 'reader'), ('banned', 'editor')) v (x, r);
update public.profiles set banned_at = now() where id = t.id('banned');
select t.says((select count(*) = 3 and bool_and(name = 'general') from public.project_channels), 'every project with CHAT on has #general');
create table t.ch as select p.name, c.id from public.projects p join public.project_channels c on c.project = p.id;
grant select on t.ch to anon, authenticated;
create function t.channel(which text) returns uuid language sql stable as $$ select id from t.ch where name = which $$;

select t.done('owner', format('insert into public.project_messages (channel, body) values (%L, ''from owner'')', t.channel(x))) from unnest(array['Private', 'Members', 'Public']) x;
select t.says((select count(*) = 3 and bool_and(author_id = t.id('owner') and author_label = 'Owner') from public.project_messages), 'a line is its writer''s, with their name');

-- 1. Who reads.
select t.only('owner manager editor reader banned', $$?exists (select 1 from public.project_messages where project = t.doc('private'))$$, 'a private chat is its people''s alone');
select t.only('owner manager editor reader other banned mod', $$?exists (select 1 from public.project_messages where project = t.doc('members'))$$, 'a members chat: every account');
select t.only('owner manager editor reader other banned mod', $$?exists (select 1 from public.project_messages where project = t.doc('public'))$$, 'an everyone chat: every account, no visitor or guest');
select t.only('owner manager editor reader banned', $$?exists (select 1 from public.project_channels where project = t.doc('private'))$$, 'channels likewise');

-- 2. Who talks. "Anyone who can see it".
select t.only('owner manager editor reader', $$insert into public.project_messages (channel, body) values (t.channel('Private'), 'x')$$, 'its people talk, banned only reads');
select t.only('owner manager editor reader other mod', $$insert into public.project_messages (channel, body) values (t.channel('Members'), 'x')$$, 'any account talks in a members chat');
select t.only('', $$insert into public.project_messages (channel, body) values (t.channel('Public'), '   ')$$, 'nothing is not a line');
select t.only('', $$insert into public.project_messages (channel, body, author_id) values (t.channel('Public'), 'x', t.id('owner'))$$, 'nobody writes as another');
select t.only('', $$insert into public.project_messages (channel, body, project) values (t.channel('Public'), 'x', t.doc('private'))$$, 'nor says which project');
select t.only('', $$insert into public.project_messages (channel, body, reply_to) select t.channel('Public'), 'x', id from public.project_messages where project = t.doc('members')$$, 'a reply answers its own channel');

-- 3. Rewriting and removing.
select t.done('other', format('insert into public.project_messages (channel, body) values (%L, ''from other'')', t.channel('Public')));
select t.only('other', $$update public.project_messages set body = 'new' where body = 'from other'$$, 'only its writer rewrites a line');
select t.only('', $$update public.project_messages set author_id = t.id('owner') where body = 'from other'$$, 'nobody moves a line to another');
select t.only('owner manager other mod', $$delete from public.project_messages where body = 'from other'$$, 'removed by its writer, who runs the project, or a moderator');
select t.only('owner manager', $$delete from public.project_messages where project = t.doc('private')$$, 'a moderator gets no key into a private one');
select t.done('other', $$update public.project_messages set body = 'from other, again' where body = 'from other'$$);
select t.says((select edited_at is not null from public.project_messages where body = 'from other, again'), 'a rewritten line says so');

-- 4. Channels.
select t.only('owner manager', $$insert into public.project_channels (project, name) values (t.doc('public'), 'side')$$, 'the owner and managers make channels');
select t.only('owner manager', $$update public.project_channels set line = 'x' where project = t.doc('public')$$, 'and change them');
select t.only('', $$delete from public.project_channels where id = t.channel('Public')$$, 'the last one stays');
select t.only('', $$insert into public.project_channels (project, name) values (t.doc('public'), 'Bad Name')$$, 'a name is small words and dashes');
select t.done('owner', format('insert into public.project_channels (project, name) values (%L, ''c%s'')', t.doc('public'), n)) from generate_series(1, 29) n;
select t.only('', $$insert into public.project_channels (project, name) values (t.doc('public'), 'one-more')$$, 'thirty at most');
select t.only('owner manager', $$delete from public.project_channels where name = 'c1'$$, 'a second channel is removed by who runs it');

-- 5. Unread, and read.
select t.says(t.ask('reader', format('?(select lines from public.project_unread(%L) where channel = %L)', t.doc('public'), t.channel('Public'))) = '2', 'two lines new to a reader');
select t.done('reader', format('select public.project_mark_read(%L)', t.channel('Public')));
select t.says(t.ask('reader', format('?(select lines from public.project_unread(%L) where channel = %L)', t.doc('public'), t.channel('Public'))) = '0', 'read, none new');
select t.only('owner manager editor reader banned', $$select public.project_mark_read(t.channel('Private'))$$, 'nobody marks a chat they can''t see');
select t.only('reader', $$select 1 from public.project_reads$$, 'how far you read is your own');

-- 6. Blocked: the one who blocked doesn't get the lines.
insert into public.blocks (blocker, blocked) values (t.id('editor'), t.id('other'));
select t.says(t.ask('editor', $$?exists (select 1 from public.project_messages where author_id = t.id('other'))$$) = 'false', 'somebody you blocked is not shown');
select t.says(t.ask('reader', $$?exists (select 1 from public.project_messages where author_id = t.id('other'))$$) = 'true', 'but is to others');

-- 7. Reports: only of a line the reporter can read.
select t.says(t.ask('reader', format('select public.file_report(%L, ''spam'', '''', ''project_line'', %L)', t.id('other'), (select id from public.project_messages where body = 'from other, again'))) like 'did %', 'a reader reports a line');
select t.says(t.ask('other', format('select public.file_report(%L, ''spam'', '''', ''project_line'', %L)', t.id('owner'), (select id from public.project_messages where project = t.doc('private')))) like 'refused%', 'nobody reports a line they can''t read');

-- 8. The live channel: heard by who may read.
insert into realtime.messages (topic, extension) values ('project:' || t.doc('private'), 'presence');
select set_config('realtime.topic', 'project:' || t.doc('private'), false);
select t.only('owner manager editor reader banned', $$?exists (select 1 from realtime.messages)$$, 'presence in a private chat is its people''s');
select t.only('owner manager editor reader', $$insert into realtime.messages (topic, extension) values (realtime.topic(), 'broadcast')$$, 'typing is said by who may talk');
select set_config('realtime.topic', 'project:nothing', false);
select t.only('', $$?exists (select 1 from realtime.messages)$$, 'a topic that names no project is heard by nobody');

-- 9. The shelf off.
update public.projects set shelves = '{people}' where id = t.doc('public');
select t.only('owner manager', $$?exists (select 1 from public.project_messages where project = t.doc('public'))$$, 'off, only who can turn it on sees it');
select t.only('', $$insert into public.project_messages (channel, body) values (t.channel('Public'), 'x')$$, 'and nobody talks');
update public.projects set shelves = '{chat,people}' where id = t.doc('public');
select t.says((select count(*) = 30 from public.project_channels where project = t.doc('public')), 'turned on again, the channels are as they were');

-- 10. An account goes; a project goes.
delete from auth.users where id = t.id('other');
select t.says((select count(*) = 1 and bool_and(author_id is null and author_label = 'Other') from public.project_messages where body = 'from other, again'), 'a deleted account''s lines stay, with no account behind them');
delete from public.projects where id = t.doc('public');
select t.says((select count(*) = 0 from public.project_messages where project = t.doc('public')) and (select count(*) = 2 from public.project_channels), 'a deleted project takes its chat');
select 'ok change C: every rule asked answered right (' || n || ' askings)' from t.tally;
