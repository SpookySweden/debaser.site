-- What the documents migrations stand on besides project-rules-stub.sql, and the questions asked of ORDINARY documents before and after change B
-- (project-docs-rules.sh). For a THROWAWAY Postgres only. Never run this on a real database.
create schema realtime;
create table realtime.messages (id serial primary key, topic text, extension text, payload jsonb);
alter table realtime.messages enable row level security;
create function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic', true), '') $$;
grant usage on schema realtime to anon, authenticated;
grant select, insert on realtime.messages to anon, authenticated;
grant usage on sequence realtime.messages_id_seq to anon, authenticated;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1:cardinality(string_to_array(name, '/')) - 1] $$;

-- As in 20260929000022_lore_pages.sql.
create table public.lore_pages (
  id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, summary text not null default '',
  body_text text not null default '', yjs_state text not null default '', created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null, created_by_label text not null default 'Unknown',
  updated_at timestamptz not null default now(), updated_by uuid references auth.users (id) on delete set null,
  updated_by_label text not null default 'Unknown'
);
alter table public.lore_pages enable row level security;

create schema t;
grant usage on schema t to anon, authenticated;
create function t.id(who text) returns uuid language sql immutable as $$ select md5('person:' || who)::uuid $$;
create function t.doc(name text) returns uuid language sql immutable as $$ select md5('doc:' || name)::uuid $$;

-- Who is asking from the next statement on ('visitor' or null: signed out).
create function t.login(who text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    case when who is null or who = 'visitor' then ''
      else json_build_object('sub', t.id(who), 'is_anonymous', who = 'guest')::text end, false);
end $$;

-- The people. owner, manager, editor (every shelf), lorist (LORE only), reader and banned are on the project of the second half; other is a
-- member who is not; leaver was an editor and left; mod is a moderator.
create function t.world() returns void language plpgsql as $$
begin
  insert into auth.users (id, is_anonymous) select t.id(x), x = 'guest'
    from unnest(array['owner', 'manager', 'editor', 'lorist', 'reader', 'other', 'leaver', 'banned', 'mod', 'guest']) x;
  insert into public.profiles (id, display_name, show_name_to_visitors, banned_at)
    select t.id(x), initcap(x), x = 'editor', case when x = 'banned' then now() end
    from unnest(array['owner', 'manager', 'editor', 'lorist', 'reader', 'other', 'leaver', 'banned', 'mod']) x;
  insert into public.moderators values (t.id('mod'));

  -- Ordinary folders and documents of every level.
  insert into public.doc_folders (id, name, kind, owner_id) values
    (t.doc('home'), 'mine', 'home', t.id('owner')), (t.doc('common'), 'common', 'shared', t.id('other')), (t.doc('empty'), 'empty', 'shared', t.id('other'));
  insert into public.docs (id, title, access, owner_id, owner_label, folder_id) values
    (t.doc('private'), 'private', 'private', t.id('owner'), 'Owner', t.doc('home')),
    (t.doc('shared'), 'shared', 'shared', t.id('owner'), 'Owner', null),
    (t.doc('signed_in'), 'signed in', 'signed_in', t.id('owner'), 'Owner', null),
    (t.doc('public'), 'public', 'public', t.id('owner'), 'Owner', t.doc('common')),
    (t.doc('banned'), 'by the banned one', 'private', t.id('banned'), 'Banned', null);
  insert into public.docs (id, title, access, owner_id, folder_id, slug) values
    (t.doc('lore'), 'a lore page', 'public', t.id('owner'), '00000000-0000-4000-8000-00000000d0c1', 'a-lore-page');
  update public.docs set updated_by = owner_id;
  insert into public.doc_shares (doc_id, person_id, can_edit) values
    (t.doc('shared'), t.id('editor'), true), (t.doc('shared'), t.id('reader'), false), (t.doc('shared'), t.id('banned'), true);
  insert into public.doc_versions (doc_id, yjs_state, name) select id, 'AA==', 'KEPT' from public.docs;
  perform t.login('other');
  insert into public.doc_comments (doc_id, body) select id, 'by other' from public.docs;
  perform t.login(null);
end $$;

-- One statement as somebody, then undone: 'did <rows>', 'refused <why>', or for a question ('?...') its answer.
create function t.ask(who text, statement text) returns text language plpgsql as $$
declare
  n integer;
  said text;
begin
  perform t.login(who);
  perform set_config('role', case who when 'nobody' then 'none' when 'visitor' then 'anon' else 'authenticated' end, false);
  if who = 'nobody' then perform t.login(null); end if;
  begin
    if left(statement, 1) = '?' then
      execute 'select (' || substr(statement, 2) || ')::text' into said;
      said := coalesce(said, 'null');
    else
      execute statement;
      get diagnostics n = row_count;
      said := 'did ' || n;
    end if;
    raise exception using errcode = 'UNDO0', message = said;
  exception
    when sqlstate 'UNDO0' then said := sqlerrm;
    when others then said := 'refused ' || sqlstate || ' ' || sqlerrm;
  end;
  perform set_config('role', 'none', false);
  perform t.login(null);
  return said;
end $$;

create table t.answers (stage text, who text, what text, answer text, primary key (stage, who, what));
create function t.ask_all(stage text) returns void language plpgsql as $$
declare
  someone text;
  which text;
  q record;
begin
  foreach someone in array array['owner', 'editor', 'reader', 'other', 'banned', 'mod', 'guest', 'visitor'] loop
    foreach which in array array['private', 'shared', 'signed_in', 'public', 'banned', 'lore', 'missing'] loop
      perform set_config('realtime.topic', 'doc:' || t.doc(which), false);
      for q in select * from (values
        ('role', '?public.doc_role(%1$L)'), ('may read', '?public.can_read_doc(%1$L)'), ('may edit', '?public.can_edit_doc(%1$L)'), ('whose', '?public.doc_owner(%1$L)'),
        ('reads', 'select title, owner_label from public.docs where id = %1$L'),
        ('reads comments', 'select 1 from public.doc_comments where doc_id = %1$L'),
        ('reads history', 'select 1 from public.doc_versions where doc_id = %1$L'),
        ('reads shares', 'select 1 from public.doc_shares where doc_id = %1$L'),
        ('writes', 'update public.docs set body_text = ''x'', title = ''y'' where id = %1$L returning id'),
        ('opens', 'update public.docs set access = ''public'' where id = %1$L returning id'),
        ('closes', 'update public.docs set access = ''private'' where id = %1$L returning id'),
        ('empties the level', 'update public.docs set access = null where id = %1$L returning id'),
        ('unfiles', 'update public.docs set folder_id = null where id = %1$L returning id'),
        ('files in COMMON', 'update public.docs set folder_id = t.doc(''common'') where id = %1$L returning id'),
        ('files in a home', 'update public.docs set folder_id = t.doc(''home'') where id = %1$L returning id'),
        ('files in LORE', 'update public.docs set folder_id = ''00000000-0000-4000-8000-00000000d0c1'' where id = %1$L returning id'),
        ('sets the post', 'update public.docs set board_thread_id = t.id(''post'') where id = %1$L returning id'),
        ('deletes', 'delete from public.docs where id = %1$L returning id'),
        ('comments', 'insert into public.doc_comments (doc_id, body) values (%1$L, ''hi'') returning id'),
        ('changes comments', 'update public.doc_comments set body = ''hm'' where doc_id = %1$L returning id'),
        ('resolves comments', 'update public.doc_comments set resolved = true where doc_id = %1$L returning id'),
        ('deletes comments', 'delete from public.doc_comments where doc_id = %1$L returning id'),
        ('keeps a version', 'insert into public.doc_versions (doc_id, yjs_state, name) values (%1$L, ''AA=='', ''N'') returning id'),
        ('names a version', 'update public.doc_versions set name = ''M'' where doc_id = %1$L returning id'),
        ('deletes versions', 'delete from public.doc_versions where doc_id = %1$L returning id'),
        ('shares', 'insert into public.doc_shares (doc_id, person_id) values (%1$L, t.id(''lorist'')) returning doc_id'),
        ('unshares', 'delete from public.doc_shares where doc_id = %1$L returning doc_id'),
        ('sends live', 'insert into realtime.messages (topic, extension) values (''x'', ''broadcast'')')
      ) as v (what, statement) loop
        insert into t.answers values (ask_all.stage, someone, which || ': ' || q.what, t.ask(someone, format(q.statement, t.doc(which))));
      end loop;
    end loop;
    for q in select * from (values
      ('lists documents', '?(select string_agg(title, '','' order by title) from public.docs)'),
      ('lists folders', '?(select string_agg(name, '','' order by name) from public.doc_folders)'),
      ('deletes every document', 'delete from public.docs'), ('deletes every comment', 'delete from public.doc_comments'),
      ('makes a document', 'insert into public.docs (title, access) values (''n'', ''private'') returning id, owner_id'),
      ('makes one in COMMON', 'insert into public.docs (title, access, folder_id) values (''n'', ''public'', t.doc(''common'')) returning id'),
      ('makes one in a home', 'insert into public.docs (title, folder_id) values (''n'', t.doc(''home'')) returning id'),
      ('makes one nowhere', 'insert into public.docs (title, folder_id) values (''n'', t.doc(''missing'')) returning id'),
      ('makes a lore page', 'insert into public.docs (title, access, slug, folder_id) values (''n'', ''public'', ''n'', ''00000000-0000-4000-8000-00000000d0c1'') returning slug'),
      ('makes a home folder', 'insert into public.doc_folders (name) values (''f'') returning id'),
      ('makes a shared folder', 'insert into public.doc_folders (name, kind, parent_id) values (''f'', ''shared'', t.doc(''common'')) returning id'),
      ('makes a mixed folder', 'insert into public.doc_folders (name, kind, parent_id) values (''f'', ''home'', t.doc(''common'')) returning id'),
      ('renames COMMON', 'update public.doc_folders set name = ''g'' where id = t.doc(''common'') returning id'),
      ('renames LORE', 'update public.doc_folders set name = ''g'' where id = ''00000000-0000-4000-8000-00000000d0c1'' returning name'),
      ('removes the empty folder', 'delete from public.doc_folders where id = t.doc(''empty'') returning id'),
      ('removes LORE', 'delete from public.doc_folders where id = ''00000000-0000-4000-8000-00000000d0c1'''),
      ('removes the home folder', 'delete from public.doc_folders where id = t.doc(''home'') returning id'),
      ('removes COMMON', 'delete from public.doc_folders where id = t.doc(''common'') returning id')
    ) as v (what, statement) loop
      insert into t.answers values (ask_all.stage, someone, q.what, t.ask(someone, q.statement));
    end loop;
  end loop;
  perform set_config('realtime.topic', '', false);
  -- Two things today's rules may get wrong; written down before and after like the rest.
  insert into t.answers values
    (stage, 'other', 'FAULT? removing your shared folder while it holds somebody else''s document', t.ask('other', 'delete from public.doc_folders where id = t.doc(''common'')')),
    (stage, 'nobody', 'FAULT? deleting the account of somebody with documents', t.ask('nobody', 'delete from auth.users where id = t.id(''owner'')'));
end $$;

-- For the second half: a check that stops the run.
create function t.says(got anyelement, want anyelement, what text) returns void language plpgsql as $$
begin
  if got is distinct from want then raise exception 'RULE FAILED: % (got %, wanted %)', what, got, want; end if;
end $$;
