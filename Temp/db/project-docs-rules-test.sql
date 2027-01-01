-- Change B's rules asked on a throwaway Postgres, as every kind of person (project-docs-rules.sh). Any failed line stops the run.
\set ON_ERROR_STOP on

-- As somebody, and kept: the rows it touched, or the refusal.
create function t.act(who text, statement text) returns text language plpgsql as $$
declare
  n integer;
  said text;
begin
  perform t.login(who);
  perform set_config('role', case who when 'visitor' then 'anon' else 'authenticated' end, false);
  begin
    execute statement;
    get diagnostics n = row_count;
    said := 'did ' || n;
  exception when others then said := 'refused ' || sqlstate || ' ' || sqlerrm;
  end;
  perform set_config('role', 'none', false);
  perform t.login(null);
  return said;
end $$;
create function t.done(who text, statement text, what text) returns void language plpgsql as $$
declare said text := t.act(who, statement);
begin
  if said not like 'did %' or said = 'did 0' then raise exception 'RULE FAILED: % (%)', what, said; end if;
end $$;
-- Tried and undone, by everybody: it goes through for the people named and for nobody else.
create table t.tally (n integer not null default 0);
insert into t.tally values (0);
create function t.only(people text, statement text, what text) returns void language plpgsql as $$
declare
  someone text;
  said text;
  could boolean;
begin
  foreach someone in array array['owner', 'manager', 'editor', 'lorist', 'reader', 'other', 'leaver', 'banned', 'mod', 'guest', 'visitor'] loop
    said := t.ask(someone, statement);
    if said ~ '^refused (42P|42703|42883|42601|22)' and said not like 'refused 42P17%' then raise exception 'BAD QUESTION: % (%: %)', what, someone, said; end if;
    could := said like 'did %' and said <> 'did 0';
    if could is distinct from (someone = any (string_to_array(people, ' '))) then
      raise exception 'RULE FAILED: % (%: %)', what, someone, said;
    end if;
    update t.tally set n = n + 1;
  end loop;
end $$;
-- Everybody's doc_role on one document, in one line.
create function t.roles(which uuid) returns text language sql as $$
  select string_agg(x || '=' || t.ask(x, format('?public.doc_role(%L)', which)), ' ' order by n)
  from unnest(array['owner', 'manager', 'editor', 'lorist', 'reader', 'other', 'leaver', 'banned', 'mod', 'guest', 'visitor']) with ordinality u (x, n)
  where t.ask(x, format('?public.doc_role(%L)', which)) <> 'null';
$$;

-- 1. A PRIVATE project with LORE and DOCS on; its people; the folders.
update public.profiles set banned_at = null where id = t.id('banned');
insert into public.projects (id, name, owner, visibility, shelves) values
  (t.doc('project'), 'Glass', t.id('owner'), 'private', '{lore,docs,people}'), (t.doc('second'), 'Second', t.id('editor'), 'private', '{docs}');
insert into public.project_people (project, person, role, shelves) values
  (t.doc('project'), t.id('manager'), 'manager', null), (t.doc('project'), t.id('editor'), 'editor', null), (t.doc('project'), t.id('lorist'), 'editor', '{lore}'),
  (t.doc('project'), t.id('reader'), 'reader', null), (t.doc('project'), t.id('leaver'), 'editor', null), (t.doc('project'), t.id('banned'), 'editor', null);
select t.only('owner manager editor leaver banned', $$select public.project_doc_folder(t.doc('project'), 'docs')$$, 'the DOCS folder is made by whoever may write there');
select t.only('owner manager editor lorist leaver banned', $$select public.project_doc_folder(t.doc('project'), 'lore')$$, 'the LORE folder too, and an editor with only LORE ticked');
select t.only('', $$select public.project_doc_folder(t.doc('project'), 'notes')$$, 'no folder for a shelf that holds no documents');
select t.only('', $$select public.project_doc_folder(t.doc('project'), null)$$, 'nor for none');
select t.done('editor', $$select public.project_doc_folder(t.doc('project'), 'docs')$$, 'made');
select t.done('owner', $$select public.project_doc_folder(t.doc('project'), 'docs')$$, 'asked again');
select t.done('lorist', $$select public.project_doc_folder(t.doc('project'), 'lore')$$, 'made');
select t.done('editor', $$select public.project_doc_folder(t.doc('second'), 'docs')$$, 'made');
select t.says((select string_agg(name || ' ' || shelf || ' ' || coalesce(owner_id::text, 'nobody''s') || owner_label, ', ' order by name) from public.doc_folders where project = t.doc('project')),
  'DOCS docs nobody''s, LORE lore nobody''s', 'one folder a shelf, with no owner');
create table t.at as select (select id from public.doc_folders where project = t.doc('project') and shelf = 'docs') as docs,
  (select id from public.doc_folders where project = t.doc('project') and shelf = 'lore') as lore, (select id from public.doc_folders where project = t.doc('second')) as second;
grant select on t.at to anon, authenticated;
select t.only('', $$insert into public.doc_folders (name, kind) values ('x', 'project')$$, 'nobody makes a project folder by hand');
select t.only('', $$insert into public.doc_folders (name, kind, project, shelf) select 'x', 'project', t.doc('project'), 'docs'$$, 'nor with its project named');
select t.only('', $$insert into public.doc_folders (name, project, shelf) select 'x', t.doc('project'), 'docs'$$, 'nor a home folder tied to a project');
select t.only('', $$insert into public.doc_folders (name, parent_id) select 'x', docs from t.at$$, 'nor a folder inside one');
select t.only('', $$insert into public.doc_folders (name, kind, parent_id) select 'x', 'shared', docs from t.at$$, 'nor a shared one inside it');
select t.only('', $$update public.doc_folders set name = 'x' where id = (select docs from t.at)$$, 'nobody renames one, a moderator neither');
select t.only('', $$update public.doc_folders set kind = 'project' where id = t.doc('home')$$, 'nobody turns a folder into one');
select t.only('', $$delete from public.doc_folders where id = (select docs from t.at)$$, 'nobody removes one');
select t.only('', $$delete from public.doc_folders where kind = 'project'$$, 'nor all of them');

-- 2. Starting a document there.
select t.only('owner manager editor leaver banned', $$insert into public.docs (title, access, folder_id) select 'n', 'project', docs from t.at returning id, owner_id$$, 'started on DOCS by whoever may write there');
select t.only('owner manager editor lorist leaver banned', $$insert into public.docs (title, access, folder_id) select 'n', 'project', lore from t.at returning id$$, 'and on LORE');
select t.only('', $$insert into public.docs (title, access, folder_id) select 'n', 'private', docs from t.at$$, 'never as ONLY ME in a project: that would open it');
select t.only('', $$insert into public.docs (title, access, folder_id) select 'n', 'public', docs from t.at$$, 'nor as EVERYONE');
select t.only('', $$insert into public.docs (title, access) values ('n', 'project')$$, 'and the level means nothing outside a project');
select t.only('', $$insert into public.docs (title, access, folder_id) values ('n', 'project', '00000000-0000-4000-8000-00000000d0c1')$$, 'nor in the site''s LORE');
select t.done('editor', $$insert into public.docs (title, access, folder_id, body_text, yjs_state, owner_label, slug) select 'by editor', 'project', docs, 'secret words', 'AA==', 'Editor', 'an-address' from t.at$$, 'the editor starts one');
select t.done('leaver', $$insert into public.docs (title, access, folder_id, owner_label) select 'by leaver', 'project', docs, 'Leaver' from t.at$$, 'the one who will leave, too');
select t.done('banned', $$insert into public.docs (title, access, folder_id) select 'by banned', 'project', docs from t.at$$, 'and the one who will be banned');
select t.done('lorist', $$insert into public.docs (title, access, folder_id) select 'by lorist', 'project', lore from t.at$$, 'and a lore page');
select t.says((select slug from public.docs where title = 'by editor'), null::text, 'a project''s document takes no /lore address');
create table t.d as select (select id from public.docs where title = 'by editor') as ed, (select id from public.docs where title = 'by leaver') as le,
  (select id from public.docs where title = 'by banned') as ba, (select id from public.docs where title = 'by lorist') as lo;
grant select on t.d to anon, authenticated;
insert into public.doc_versions (doc_id, yjs_state, name) select id, 'AA==', 'KEPT' from public.docs where access = 'project';
select t.done('leaver', $$insert into public.doc_comments (doc_id, body) select ed, 'by leaver' from t.d$$, 'a comment by the one who leaves');
select t.done('editor', $$insert into public.doc_comments (doc_id, body) select le, 'by editor' from t.d$$, 'and one on their document');
select t.done('leaver', $$delete from public.project_people where person = t.id('leaver')$$, 'the leaver leaves');
update public.profiles set banned_at = now() where id = t.id('banned');

-- 3. PRIVATE: who reads and who writes.
select t.says(t.roles((select ed from t.d)), 'owner=edit manager=edit editor=owner lorist=read reader=read banned=read', 'a private project''s DOCS');
select t.says(t.roles((select le from t.d)), 'owner=edit manager=edit editor=edit lorist=read reader=read leaver=read banned=read', 'whoever left still reads what they started');
select t.says(t.roles((select ba from t.d)), 'owner=edit manager=edit editor=edit lorist=read reader=read banned=read', 'a banned writer only reads their own');
select t.says(t.roles((select lo from t.d)), 'owner=edit manager=edit editor=edit lorist=owner reader=read banned=read', 'LORE is written by the one ticked for it');
select t.only('owner manager editor lorist reader banned', $$select title, body_text from public.docs where id = (select ed from t.d)$$, 'the row is read by the same');
select t.only('owner manager editor lorist reader banned', $$select 1 from public.project_docs(t.doc('project'), 'docs')$$, 'and the list');
select t.only('owner manager editor lorist reader banned', $$select 1 from public.project_doc((select ed from t.d))$$, 'and the page');
select t.only('owner manager editor lorist reader banned', $$select 1 from public.doc_comments where doc_id = (select ed from t.d)$$, 'and its comments');
select t.only('owner manager editor lorist reader banned', $$select 1 from public.doc_versions where doc_id = (select ed from t.d)$$, 'and its history');
select t.only('owner manager editor lorist reader banned', $$select 1 from public.doc_folders where project = t.doc('project')$$, 'and its folders');
select t.only('owner manager editor lorist reader banned', $$select 1 where public.doc_owner((select ed from t.d)) is not null$$, 'and whose it is');
select t.only('owner manager editor', $$update public.docs set body_text = 'x', title = 'y' where id = (select ed from t.d) returning id$$, 'written by the shelf''s editors');
select t.only('owner manager editor lorist', $$update public.docs set body_text = 'x' where id = (select lo from t.d) returning id$$, 'a lore page by LORE''s');
select t.only('owner manager editor', $$update public.docs set body_text = 'x' where id = (select le from t.d) returning id$$, 'the leaver changes nothing in their own');
select t.only('owner manager editor', $$update public.docs set body_text = 'x' where id = (select ba from t.d) returning id$$, 'nor the banned one');

-- Live typing: heard by the readers with accounts, sent by the writers.
insert into realtime.messages (topic, extension) values ('x', 'broadcast');
select set_config('realtime.topic', 'doc:' || (select ed from t.d), false);
select t.only('owner manager editor lorist reader banned', $$select 1 from realtime.messages$$, 'live typing is heard by readers');
select t.only('owner manager editor', $$insert into realtime.messages (topic, extension) values ('x', 'broadcast')$$, 'and sent by writers');
select set_config('realtime.topic', '', false);

-- 4. Deleting, the margins and the history.
select t.only('owner manager editor', $$delete from public.docs where id = (select ed from t.d) returning id$$, 'deleted by its writer, the owner and managers');
select t.only('owner manager', $$delete from public.docs where id = (select le from t.d) returning id$$, 'whoever left can''t delete theirs, nor another editor');
select t.only('owner manager', $$delete from public.docs where id = (select ba from t.d) returning id$$, 'nor a banned one');
select t.only('owner manager lorist', $$delete from public.docs where id = (select lo from t.d) returning id$$, 'a lore page by its writer');
select t.only('owner manager editor lorist', $$delete from public.docs where access = 'project'$$, 'a delete that names no document finds only their own');
select t.says(t.ask('mod', $$delete from public.docs where access = 'project'$$), 'did 0', 'a moderator has no key into a private one');
select t.only('owner manager editor', $$insert into public.doc_comments (doc_id, body) select ed, 'hi' from t.d$$, 'comments by writers');
select t.only('owner manager editor', $$update public.doc_comments set resolved = true where doc_id = (select ed from t.d) returning id$$, 'settled by writers');
select t.only('', $$update public.doc_comments set body = 'x' where doc_id = (select ed from t.d)$$, 'the leaver''s words are changed by nobody, them included');
select t.only('owner manager editor', $$delete from public.doc_comments where doc_id = (select ed from t.d) returning id$$, 'removed by whoever may delete the document');
select t.only('owner manager editor', $$delete from public.doc_comments where doc_id = (select le from t.d) returning id$$, 'or their writer, not by the leaver whose document it is');
select t.only('owner manager editor', $$insert into public.doc_versions (doc_id, yjs_state, name) select ed, 'AA==', 'N' from t.d$$, 'versions kept by writers');
select t.only('owner manager', $$delete from public.doc_versions where doc_id = (select le from t.d) returning id$$, 'the leaver can''t clear the history');
select t.only('owner manager editor', $$delete from public.doc_versions where doc_id = (select ed from t.d) returning id$$, 'its writer can');

-- 5. Moving.
select t.only('', $$update public.docs set access = 'public' where id = (select ed from t.d)$$, 'nobody shares it on its own');
select t.only('', $$update public.docs set folder_id = null where id = (select ed from t.d)$$, 'nor leaves the level behind');
select t.only('editor', $$update public.docs set folder_id = null, access = 'private' where id = (select ed from t.d) returning id$$, 'its writer takes it home');
select t.only('', $$update public.docs set folder_id = null, access = 'private' where id = (select le from t.d)$$, 'the leaver can''t take theirs');
select t.only('', $$update public.docs set folder_id = null, access = 'private' where id = (select ba from t.d)$$, 'nor the banned one');
select t.only('editor', $$update public.docs set folder_id = (select lore from t.at) where id = (select ed from t.d) returning id$$, 'from DOCS to LORE, by its writer');
select t.only('', $$update public.docs set folder_id = (select docs from t.at) where id = (select lo from t.d)$$, 'not onto a shelf the writer isn''t ticked for');
select t.only('editor', $$update public.docs set folder_id = (select second from t.at) where id = (select ed from t.d) returning id$$, 'into another project the writer may write in');
select t.only('owner', $$update public.docs set folder_id = (select docs from t.at), access = 'project' where id = t.doc('private') returning id$$, 'one of your own goes in, by its owner');
select t.only('', $$update public.docs set folder_id = (select docs from t.at) where id = t.doc('private')$$, 'never by the move alone: that would open it');
select t.only('', $$update public.docs set access = 'project' where id = t.doc('private')$$, 'nor by the level alone');
select t.only('', $$update public.docs set folder_id = (select second from t.at), access = 'project' where id = t.doc('private')$$, 'nor into a project you are not on');
select t.only('', $$update public.docs set folder_id = (select docs from t.at), access = 'project' where id = t.doc('lore')$$, 'a page of the site''s LORE stays there');
select t.done('editor', $$update public.docs set board_thread_id = t.id('post') where id = (select ed from t.d)$$, 'a project''s document...');
select t.says((select board_thread_id from public.docs where id = (select ed from t.d)), null::uuid, '...makes no board post');

-- Its own share list counts for nothing: OTHER is on it with CAN EDIT.
insert into public.doc_shares (doc_id, person_id, can_edit) select ed, t.id('other'), true from t.d;
select t.says(t.ask('other', '?public.doc_role((select ed from t.d))'), 'null', 'a share opens nothing in a project');

-- 6. MEMBERS and EVERYONE: more people read, nobody more writes. A visitor reads through the two functions, with no names or ids.
update public.projects set visibility = 'members' where id = t.doc('project');
select t.says(t.roles((select ed from t.d)), 'owner=edit manager=edit editor=owner lorist=read reader=read other=read leaver=read banned=read mod=read', 'MEMBERS: every account reads');
select t.only('owner manager editor lorist reader other leaver banned mod', $$select 1 from public.project_doc((select ed from t.d))$$, 'not visitors or guests');
update public.projects set visibility = 'public' where id = t.doc('project');
select t.says(t.roles((select ed from t.d)), 'owner=edit manager=edit editor=owner lorist=read reader=read other=read leaver=read banned=read mod=read', 'EVERYONE does not let every member write');
select t.only('owner manager editor', $$update public.docs set body_text = 'x' where id = (select ed from t.d) returning id$$, 'nor does the row');
select t.only('owner manager editor leaver banned', $$select 1 where public.can_edit_doc((select ed from t.d)) or auth.uid() in (t.id('leaver'), t.id('banned'))$$, 'nor live typing');
select t.only('owner manager editor mod', $$delete from public.docs where id = (select ed from t.d) returning id$$, 'a moderator removes one they can see');
select t.only('owner manager editor lorist reader other leaver banned mod visitor', $$select 1 from public.project_doc((select ed from t.d)) where body_text = 'secret words'$$, 'a visitor reads the writing, a guest nothing');
select t.only('owner manager editor lorist reader other leaver banned mod visitor', $$select 1 from public.project_docs(t.doc('project'), 'docs')$$, 'and the list');
select t.only('owner manager editor lorist reader other leaver banned mod', $$select owner_id, owner_label from public.docs where id = (select ed from t.d)$$, 'but not the rows');
select t.only('owner manager editor lorist reader other leaver banned mod', $$select 1 from public.doc_comments where doc_id = (select ed from t.d)$$, 'nor the comments');
select t.only('owner manager editor lorist reader other leaver banned mod', $$select 1 from public.doc_versions where doc_id = (select ed from t.d)$$, 'nor the history');
select t.only('owner manager editor lorist reader other leaver banned mod', $$select 1 where public.doc_owner((select ed from t.d)) is not null$$, 'nor whose it is');
select set_config('realtime.topic', 'doc:' || (select ed from t.d), false);
select t.only('owner manager editor lorist reader other leaver banned mod', $$select 1 from realtime.messages$$, 'nor the live typing, which carries names');
select set_config('realtime.topic', '', false);
select t.says(t.ask('visitor', $$?(select string_agg(title || ' ' || name || ' ' || coalesce(person::text, 'no-id'), ', ' order by title) from public.project_docs(t.doc('project'), 'docs'))$$),
  'by banned ANONYMOUS no-id, by editor Editor ' || t.id('editor') || ', by leaver ANONYMOUS no-id', 'names only of those who show theirs');
select t.says(t.ask('visitor', $$?(select name || ' ' || coalesce(person::text, 'no-id') from public.project_doc((select le from t.d)))$$), 'ANONYMOUS no-id', 'on the page too');
select t.says(t.ask('other', $$?(select name from public.project_doc((select le from t.d)))$$), 'Leaver', 'an account sees the name');
select t.only('', $$select 1 from public.project_doc(t.doc('private'))$$, 'the page function answers for no ordinary document');
select t.only('', $$select 1 from public.project_doc(t.doc('public'))$$, 'not even a public one');

-- 7. The shelf turned off: hidden from all but the owner, managers and whoever wrote the document; written by nobody.
update public.projects set shelves = '{lore}' where id = t.doc('project');
select t.says(t.roles((select ed from t.d)), 'owner=read manager=read editor=read', 'DOCS off');
select t.only('owner manager', $$select 1 from public.project_docs(t.doc('project'), 'docs')$$, 'the list likewise');
select t.only('', $$insert into public.docs (title, access, folder_id) select 'n', 'project', docs from t.at$$, 'nothing new on it');
select t.only('owner manager', $$delete from public.docs where id = (select ed from t.d) returning id$$, 'cleared by the owner and managers only');
update public.projects set shelves = '{lore,docs}', visibility = 'private' where id = t.doc('project');

-- 8. An editor made a reader is a reader of their own.
update public.project_people set role = 'reader' where person = t.id('editor') and project = t.doc('project');
select t.says(t.roles((select ed from t.d)), 'owner=edit manager=edit editor=read lorist=read reader=read banned=read', 'made a reader');
update public.project_people set role = 'editor' where person = t.id('editor') and project = t.doc('project');

-- 9. A writer's account deleted: the document stays in the project, with nobody as its writer.
select t.done('manager', $$insert into public.docs (title, access, folder_id) select 'by manager', 'project', docs from t.at$$, 'the manager writes one');
delete from auth.users where id = t.id('manager');
select t.says((select coalesce(owner_id::text, 'nobody') || ' ' || access || ' ' || coalesce(updated_by::text, 'nobody') from public.docs where title = 'by manager'), 'nobody project nobody', 'it stays, its writer gone');
select t.says(t.ask('editor', $$?public.doc_role((select id from public.docs where title = 'by manager'))$$), 'edit', 'and is still written');

-- 10. The project deleted, by its owner: other people's documents go home as ONLY ME, and nothing in them changes.
create table t.was as select id, title, body_text, yjs_state, updated_at, updated_by, owner_id from public.docs;
select t.done('owner', $$delete from public.projects where id = t.doc('project')$$, 'the owner deletes the project');
select t.says((select count(*)::int from public.doc_folders where project = t.doc('project')), 0, 'its folders go');
select t.says((select string_agg(title || ' ' || access || ' ' || coalesce(folder_id::text, 'home'), ', ' order by title) from public.docs where title like 'by %' and id <> t.doc('banned')),
  'by banned private home, by editor private home, by leaver private home, by lorist private home, by manager private home', 'every document goes home as ONLY ME');
select t.says((select count(*)::int from t.was w join public.docs d using (id, title, body_text, yjs_state, updated_at) where d.updated_by is not distinct from w.updated_by and d.owner_id is not distinct from w.owner_id),
  (select count(*)::int from t.was), 'none lost, none otherwise changed');
select t.says(t.roles((select ed from t.d)), 'editor=owner', 'the editor''s is theirs alone (the old share waits, unused)');
select t.says(t.roles((select le from t.d)), 'leaver=owner', 'the leaver has theirs back');
select t.says(t.roles((select ba from t.d)), 'banned=read', 'the banned one reads theirs');
select t.done('leaver', $$delete from public.docs where id = (select le from t.d)$$, 'and may delete it now');

-- 11. A moderator deleting a project, and a project going because its owner's account does.
select t.done('editor', $$insert into public.docs (title, access, folder_id) select 'in second', 'project', second from t.at$$, 'one in the second project');
insert into public.project_people (project, person, role) values (t.doc('second'), t.id('lorist'), 'editor');
select t.done('lorist', $$insert into public.docs (title, access, folder_id) select 'guest work', 'project', second from t.at$$, 'and one by somebody else');
update public.projects set visibility = 'public' where id = t.doc('second');
select t.says(t.ask('mod', $$delete from public.projects where id = t.doc('second')$$), 'did 1', 'a moderator''s delete goes through, documents and all');
delete from public.docs where owner_id = t.id('editor') and access <> 'project';
delete from auth.users where id = t.id('editor');
select t.says((select string_agg(title || ' ' || access || ' ' || coalesce(owner_id::text, 'nobody'), ', ' order by title) from public.docs where title in ('in second', 'guest work')),
  'guest work private ' || t.id('lorist') || ', in second private nobody', 'the account gone: the project goes, its documents stay');

select 'ok change B: every rule asked answered right (' || n || ' askings of ' || n / 11 || ' actions by 11 kinds of person, and the roles, names, moves and endings)' from t.tally;
