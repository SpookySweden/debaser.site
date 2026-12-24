-- Change A's rules asked on a throwaway Postgres, as every kind of person (project-rules.sh). Any failed line stops the run.
\set ON_ERROR_STOP on

create schema t;
grant usage on schema t to anon, authenticated;

-- Who is asking from the next statement on.
create function t.login(who text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    case
      when who is null then ''
      when who = 'guest' then json_build_object('sub', t.id('guest'), 'is_anonymous', true)::text
      else json_build_object('sub', t.id(who), 'is_anonymous', false)::text
    end, false);
end $$;
create function t.id(who text) returns uuid language sql immutable as $$ select md5('person:' || who)::uuid $$;

-- A statement as the current role: how many rows it touched, or -1 when the database refused it with an error.
create function t.tried(statement text) returns integer language plpgsql as $$
declare n integer;
begin
  execute statement;
  get diagnostics n = row_count;
  return n;
exception when insufficient_privilege or check_violation or raise_exception or unique_violation or not_null_violation then
  return -1;
end $$;
create function t.says(got anyelement, want anyelement, what text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'RULE FAILED: % (got %, wanted %)', what, got, want; end if;
end $$;
-- Refused outright, or nothing touched: either way it did not happen.
create function t.no(statement text, what text) returns void language plpgsql as $$
declare n integer := t.tried(statement);
begin
  if n > 0 then raise exception 'RULE FAILED: % (% rows went through)', what, n; end if;
end $$;
create function t.yes(statement text, what text) returns void language plpgsql as $$
declare n integer := t.tried(statement);
begin
  if n < 1 then raise exception 'RULE FAILED: % (refused or nothing touched: %)', what, n; end if;
end $$;
create function t.count(query text) returns integer language plpgsql as $$
declare n integer;
begin
  execute 'select count(*) from (' || query || ') q' into n;
  return n;
end $$;
grant execute on all functions in schema t to anon, authenticated;

-- The people: A (hides their name from visitors), B, C (who has blocked A), D (banned later), M (a moderator), a guest.
insert into auth.users (id, is_anonymous) select t.id(x), x = 'guest' from unnest(array['a', 'b', 'c', 'd', 'm', 'guest']) x;
insert into public.profiles (id, display_name, show_name_to_visitors) values
  (t.id('a'), 'Ann', false), (t.id('b'), 'Bea', true), (t.id('c'), 'Cee', true), (t.id('d'), 'Dee', true), (t.id('m'), 'Mod', true);
insert into public.moderators values (t.id('m'));
insert into public.blocks values (t.id('c'), t.id('a'));
insert into public.animate_disk (free_bytes) values (1000000000000);

-- 1. A makes a project; the database gives it its address, owner and name.
select t.login('a');
set role authenticated;
select t.yes($$insert into public.projects (name, line, visibility, shelves) values ('  Glass   Comic ', 'a city', 'private', '{chat,links,notes,notes}') returning id, slug, owner_label$$, 'A makes a project and gets the row back');
select t.says((select slug from public.projects), 'glass-comic', 'the address is made from the name');
select t.says((select name || '|' || owner_label || '|' || array_to_string(shelves, ',') from public.projects), 'Glass Comic|Ann|notes,links,chat', 'name tidied, owner named, shelves once and in order');
select t.no($$insert into public.projects (name, slug) values ('x', 'mine')$$, 'nobody chooses an address');
select t.no($$insert into public.projects (name, owner) values ('x', t.id('b'))$$, 'nobody makes a project for somebody else');
select t.no($$update public.projects set slug = 'other'$$, 'the address never changes');
select t.no($$update public.projects set owner = t.id('b')$$, 'the owner never changes');
select t.yes($$insert into public.projects (name) values ('DEBASER'), ('Cyclical Omega'), ('Glass Comic'), ('Café  Olé!'), ('---')$$, 'five more');
select t.says((select string_agg(slug, ' ' order by slug) from public.projects), 'cafe-ole cyclical-omega-2 debaser-2 glass-comic glass-comic-2 project', 'addresses: kept back, taken, accents, empty');
select t.yes($$insert into public.project_items (project, shelf, title, body) select id, 'notes', 'FIRST', 'words' from public.projects where slug = 'glass-comic'$$, 'A writes a note');
select t.yes($$insert into public.project_items (project, shelf, title, url) select id, 'links', 'site', 'https://example.com/' from public.projects where slug = 'glass-comic'$$, 'A adds a link');
select t.says((select string_agg(added_label || ' ' || position::text, ',' order by position) from public.project_items), 'Ann 1,Ann 2', 'rows are named and ordered');
select t.no($$insert into public.project_items (project, shelf, title, url) select id, 'links', 'x', 'javascript:alert(1)' from public.projects where slug = 'glass-comic'$$, 'never a script address');
select t.no($$insert into public.project_items (project, shelf, title) select id, 'links', 'no address' from public.projects where slug = 'glass-comic'$$, 'a link needs an address');
select t.no($$insert into public.project_items (project, shelf, title, added_by) select id, 'notes', 'x', t.id('b') from public.projects where slug = 'glass-comic'$$, 'nobody writes as somebody else');
reset role;
create table t.keep as select id as glass from public.projects where slug = 'glass-comic';
grant select on t.keep to anon, authenticated;

-- 2. PRIVATE: nothing for B, a visitor, a guest or a moderator.
select t.login('b');
set role authenticated;
select t.says(t.count('select 1 from public.projects'), 0, 'B sees no private project');
select t.says(t.count('select 1 from public.project_items'), 0, 'nor its rows');
select t.says(t.count($$select 1 from public.project_credits((select glass from t.keep))$$), 0, 'nor its names');
select t.no($$insert into public.project_items (project, shelf, title) select glass, 'notes', 'B was here' from t.keep$$, 'B writes nothing');
select t.no($$update public.projects set visibility = 'public'$$, 'B cannot open it up');
select t.no($$delete from public.projects$$, 'B cannot delete it');
select t.no($$insert into public.project_people (project, person, role) select glass, t.id('b'), 'manager' from t.keep$$, 'B cannot add themself');
select t.no($$update public.project_items set title = 'B'$$, 'B changes no row');
select t.no($$delete from public.project_items$$, 'B removes no row');
reset role;
select t.login(null);
set role anon;
select t.says(t.count('select id from public.projects'), 0, 'a visitor sees no private project');
select t.says(t.count('select id from public.project_items'), 0, 'nor its rows');
select t.says(t.count($$select 1 from public.project_credits((select glass from t.keep))$$), 0, 'nor its names');
select t.no($$insert into public.projects (name) values ('v')$$, 'a visitor makes nothing');
reset role;
select t.login('m');
set role authenticated;
select t.says(t.count('select 1 from public.projects'), 0, 'a moderator gets no key into a private one');
select t.no($$delete from public.projects$$, 'and cannot delete it');
reset role;

-- 3. MEMBERS: accounts read, visitors and guests do not, nobody but the owner writes.
select t.login('a');
set role authenticated;
select t.yes($$update public.projects set visibility = 'members' where id = (select glass from t.keep)$$, 'A opens it to members');
reset role;
select t.login('b');
set role authenticated;
select t.says(t.count('select 1 from public.projects'), 1, 'B sees the members project');
select t.says(t.count('select 1 from public.project_items'), 2, 'and its rows');
select t.no($$insert into public.project_items (project, shelf, title) select glass, 'notes', 'B' from t.keep$$, 'but writes nothing');
select t.no($$update public.projects set name = 'B' where id = (select glass from t.keep)$$, 'and changes nothing');
reset role;
select t.login('guest');
set role authenticated;
select t.says(t.count('select 1 from public.projects'), 0, 'a stream guest sees nothing');
select t.says(t.count('select 1 from public.project_items'), 0, 'no rows either');
select t.no($$insert into public.projects (name) values ('g')$$, 'a guest makes nothing');
reset role;
select t.login(null);
set role anon;
select t.says(t.count('select id from public.projects'), 0, 'a visitor does not see a members project');
reset role;

-- 4. EVERYONE: a visitor reads, without names of people who hide theirs; a guest still gets nothing.
select t.login('a');
set role authenticated;
select t.yes($$update public.projects set visibility = 'public' where id = (select glass from t.keep)$$, 'A opens it to everyone');
reset role;
select t.login(null);
set role anon;
select t.says(t.count('select id, slug, name, line, cover, colour, visibility, shelves, created_at, updated_at from public.projects'), 1, 'a visitor reads it, by named columns');
select t.says(t.count('select id, project, shelf, title, body, url, position, created_at from public.project_items'), 2, 'and its rows');
select t.no($$select owner from public.projects$$, 'no account id for a visitor');
select t.no($$select owner_label from public.projects$$, 'no owner name from the table');
select t.no($$select added_label from public.project_items$$, 'no writer name from the table');
select t.no($$select added_by from public.project_items$$, 'nor their id');
select t.no($$select 1 from public.project_people$$, 'the people table is shut to visitors');
select t.says((select name || ' ' || coalesce(person::text, 'no-id') from public.project_credits((select glass from t.keep))), 'ANONYMOUS no-id', 'a hidden name is ANONYMOUS with no id');
select t.says((select string_agg(distinct name, ',') from public.project_item_names((select glass from t.keep))), 'ANONYMOUS', 'on rows too');
reset role;
update public.profiles set show_name_to_visitors = true where id = t.id('a');
set role anon;
select t.says((select name from public.project_credits((select glass from t.keep))), 'Ann', 'shown once their switch is on');
reset role;
update public.profiles set show_name_to_visitors = false where id = t.id('a');

-- 5. A shelf turned off is hidden from all but owner and managers, and takes nothing new; nothing is deleted.
select t.login('a');
set role authenticated;
select t.yes($$update public.projects set shelves = '{notes,people}' where id = (select glass from t.keep)$$, 'LINKS off');
select t.says(t.count($$select 1 from public.project_items where shelf = 'links'$$), 1, 'the owner still sees the link');
select t.no($$insert into public.project_items (project, shelf, title, url) select glass, 'links', 'n', 'https://a.com/' from t.keep$$, 'an off shelf takes nothing, even from the owner');
reset role;
select t.login(null);
set role anon;
select t.says(t.count($$select id from public.project_items where shelf = 'links'$$), 0, 'hidden from a visitor');
reset role;
select t.login('b');
set role authenticated;
select t.says(t.count($$select 1 from public.project_items where shelf = 'links'$$), 0, 'and from another account');
reset role;

-- 6. People: the owner adds; editors write where ticked; a manager manages; nobody raises themself; anybody leaves.
select t.login('a');
set role authenticated;
select t.yes($$update public.projects set shelves = '{notes,links,people}', visibility = 'private' where id = (select glass from t.keep)$$, 'back on, private');
select t.no($$insert into public.project_people (project, person, role) select glass, t.id('c'), 'editor' from t.keep$$, 'somebody who blocked you cannot be added');
select t.no($$insert into public.project_people (project, person, role) select glass, t.id('a'), 'editor' from t.keep$$, 'nor the owner');
select t.no($$insert into public.project_people (project, person, role) select glass, t.id('guest'), 'editor' from t.keep$$, 'nor a guest');
select t.yes($$insert into public.project_people (project, person, role, shelves) select glass, t.id('b'), 'editor', '{links}' from t.keep$$, 'A adds B, ticked for links');
reset role;
select t.login('b');
set role authenticated;
select t.says(t.count('select 1 from public.projects'), 1, 'B now sees the private project');
select t.yes($$insert into public.project_items (project, shelf, title, url) select glass, 'links', 'B link', 'https://b.com/' from t.keep$$, 'B writes a link');
select t.no($$insert into public.project_items (project, shelf, title) select glass, 'notes', 'B note' from t.keep$$, 'but no note');
select t.no($$update public.project_people set role = 'manager'$$, 'B cannot raise themself');
select t.no($$update public.project_people set shelves = null$$, 'nor tick more for themself');
select t.no($$update public.projects set name = 'B' where id = (select glass from t.keep)$$, 'nor change the settings');
reset role;
select t.login('a');
set role authenticated;
select t.yes($$update public.project_people set shelves = '{}' where person = t.id('b')$$, 'A ticks nothing');
reset role;
select t.login('b');
set role authenticated;
select t.no($$insert into public.project_items (project, shelf, title, url) select glass, 'links', 'x', 'https://b.com/2' from t.keep$$, 'an empty list is no shelf');
reset role;
select t.login('a');
set role authenticated;
select t.yes($$update public.project_people set role = 'reader', shelves = null where person = t.id('b')$$, 'a reader');
reset role;
select t.login('b');
set role authenticated;
select t.says(t.count('select 1 from public.projects'), 1, 'a reader sees it');
select t.no($$insert into public.project_items (project, shelf, title, url) select glass, 'links', 'x', 'https://b.com/3' from t.keep$$, 'and writes nothing');
reset role;
select t.login('a');
set role authenticated;
select t.yes($$update public.project_people set role = 'manager' where person = t.id('b')$$, 'a manager');
reset role;
select t.login('b');
set role authenticated;
select t.yes($$update public.projects set line = 'B was trusted' where id = (select glass from t.keep)$$, 'a manager changes settings');
select t.yes($$insert into public.project_items (project, shelf, title) select glass, 'notes', 'B note' from t.keep$$, 'and writes on every shelf');
select t.no($$update public.project_people set role = 'editor' where person = t.id('b')$$, 'but never their own role');
select t.no($$delete from public.projects$$, 'and cannot delete the project');
select t.yes($$delete from public.project_people where person = t.id('b')$$, 'B leaves');
select t.says(t.count('select 1 from public.projects'), 0, 'and no longer sees it');
reset role;

-- 7. A banned account only reads.
select t.login('d');
set role authenticated;
select t.yes($$insert into public.projects (name) values ('Dees')$$, 'D makes one before the ban');
reset role;
update public.profiles set banned_at = now() where id = t.id('d');
select t.login('d');
set role authenticated;
select t.says(t.count($$select 1 from public.projects where owner = t.id('d')$$), 1, 'still reads their own');
select t.no($$insert into public.projects (name) values ('again')$$, 'makes none');
select t.no($$update public.projects set name = 'x' where owner = t.id('d')$$, 'changes none');
select t.no($$delete from public.projects where owner = t.id('d')$$, 'deletes none');
select t.no($$insert into public.project_items (project, shelf, title) select id, 'notes', 'x' from public.projects where owner = t.id('d')$$, 'writes nothing');
reset role;

-- 8. At most 20 a person.
select t.login('c');
set role authenticated;
select t.yes($$insert into public.projects (name) select 'c' || g from generate_series(1, 20) g$$, 'C makes twenty');
select t.no($$insert into public.projects (name) values ('c21')$$, 'and no more');
reset role;

-- 9. Files.
create table t.files as select
  (select glass from t.keep)::text || '/gallery/11111111-1111-1111-1111-111111111111.png' as picture,
  (select glass from t.keep)::text || '/gallery/22222222-2222-2222-2222-222222222222.mp3' as wrong,
  (select glass from t.keep)::text || '/music/33333333-3333-3333-3333-333333333333.mp3' as song,
  (select glass from t.keep)::text || '/cover/44444444-4444-4444-4444-444444444444.webp' as cover;
grant select on t.files to authenticated, anon;
select t.login('a');
set role authenticated;
select t.yes($$update public.projects set shelves = '{notes,links,gallery,music,people}', visibility = 'public' where id = (select glass from t.keep)$$, 'shelves for files');
select t.yes($$insert into storage.objects (bucket_id, name, owner_id, metadata) select 'project-files', picture, t.id('a')::text, '{"size": 100}' from t.files$$, 'the owner adds a picture');
select t.yes($$insert into storage.objects (bucket_id, name, owner_id, metadata) select 'project-files', song, t.id('a')::text, '{"size": 100}' from t.files$$, 'and a song');
select t.yes($$insert into storage.objects (bucket_id, name, owner_id, metadata) select 'project-files', cover, t.id('a')::text, '{"size": 100}' from t.files$$, 'and a cover');
select t.no($$insert into storage.objects (bucket_id, name, owner_id) select 'project-files', wrong, t.id('a')::text from t.files$$, 'sound goes only in music');
select t.no($$insert into storage.objects (bucket_id, name, owner_id) values ('project-files', 'loose.png', t.id('a')::text)$$, 'nothing outside a project');
reset role;
select t.login('b');
set role authenticated;
select t.no($$insert into storage.objects (bucket_id, name, owner_id) select 'project-files', replace(picture, '1111.png', '1112.png'), t.id('b')::text from t.files$$, 'B, not on it, adds nothing');
select t.says(t.count($$select 1 from storage.objects where bucket_id = 'project-files'$$), 0, 'B lists nothing');
select t.no($$delete from storage.objects where bucket_id = 'project-files'$$, 'B deletes nothing');
reset role;
select t.login(null);
set role anon;
select t.says(t.count($$select 1 from storage.objects where bucket_id = 'project-files'$$), 0, 'a visitor lists nothing');
reset role;
update public.animate_disk set read_at = now() - interval '2 hours';
select t.login('a');
set role authenticated;
select t.no($$insert into storage.objects (bucket_id, name, owner_id) select 'project-files', replace(picture, '1111.png', '1113.png'), t.id('a')::text from t.files$$, 'no file while the drive is unread');
reset role;
update public.animate_disk set read_at = now();
select t.login('m');
set role authenticated;
select t.says(t.count($$select 1 from storage.objects where bucket_id = 'project-files'$$), 3, 'a moderator sees the files of a public project');
reset role;

-- 10. A moderator removes a public one; its rows and people go with it. An account deleted takes its own projects.
select t.login('a');
set role authenticated;
select t.yes($$insert into public.project_people (project, person, role) select glass, t.id('b'), 'editor' from t.keep$$, 'B again');
reset role;
select t.login('b');
set role authenticated;
select t.yes($$insert into public.project_items (project, shelf, title) select glass, 'notes', 'from B' from t.keep$$, 'B leaves a note');
reset role;
select t.login(null);
delete from auth.users where id = t.id('b');
select t.says(t.count($$select 1 from public.project_items where title = 'from B' and added_by is null and added_label = 'Bea'$$), 1, 'the note stays, its writer gone');
select t.login('m');
set role authenticated;
select t.yes($$delete from public.projects where id = (select glass from t.keep)$$, 'a moderator removes the public project');
reset role;
select t.says(t.count('select 1 from public.project_items where project = (select glass from t.keep)'), 0, 'rows gone with it');
select t.login(null);
delete from auth.users where id = t.id('a');
select t.says(t.count($$select 1 from public.projects where owner_label = 'Ann'$$), 0, 'an account deleted takes its projects');

\echo 'ok change A: every rule asked answered right'
