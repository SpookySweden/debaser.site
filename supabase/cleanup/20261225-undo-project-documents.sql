-- UNDOES change B (supabase/migrations/20261225124232_project_documents.sql), for the time BEFORE any project document
-- exists. It refuses, and changes nothing, once one does. Run only on Luke's word, after `npm run db:backup`:
--   npm run db -- --file supabase/cleanup/20261225-undo-project-documents.sql --destructive
-- then tell the migration list it is gone, or the next push believes it is still there:
--   node scripts/db-cli.cjs migration repair --status reverted 20261225124232
-- The one thing deleted is the project folders, which hold nothing when this is allowed to run.
-- Every rule and function put back is cut word for word from 20261113022846_live_docs.sql and, for docs_guard,
-- 20261225120000_docs_two_faults.sql: the two faults stay fixed (Temp/db/project-docs-undo.sh compares the database before and after). Re-runnable.

begin;

-- Nobody files a document while this runs.
lock table public.docs, public.doc_folders in share row exclusive mode;

do $$
begin
  if exists (select 1 from public.docs d where d.access = 'project') then
    raise exception 'there are documents in projects: nothing was undone';
  end if;
end $$;

-- 1. The rules as they were.
drop policy if exists "doc folders seen" on public.doc_folders;
create policy "doc folders seen" on public.doc_folders
  for select using (
    id = '00000000-0000-4000-8000-00000000d0c1'
    or (kind = 'shared' and auth.uid() is not null and not public.is_guest())
    or (kind = 'home' and owner_id = auth.uid() and not public.is_guest())
  );

drop policy if exists "doc folders made by accounts" on public.doc_folders;
create policy "doc folders made by accounts" on public.doc_folders
  for insert to authenticated
  with check (not public.is_guest() and not public.is_banned());

drop policy if exists "doc folders changed by their maker" on public.doc_folders;
create policy "doc folders changed by their maker" on public.doc_folders
  for update to authenticated
  using (not public.is_guest() and not public.is_banned() and (owner_id = auth.uid() or public.is_admin()))
  with check (not public.is_guest() and not public.is_banned() and (owner_id = auth.uid() or public.is_admin()));

drop policy if exists "doc folders removed by their maker or admin" on public.doc_folders;
create policy "doc folders removed by their maker or admin" on public.doc_folders
  for delete to authenticated
  using (not public.is_guest() and (owner_id = auth.uid() or public.is_admin()));

drop policy if exists "docs removed by owner or admin" on public.docs;
create policy "docs removed by owner or admin" on public.docs
  for delete to authenticated
  using (not public.is_guest() and (owner_id = auth.uid() or public.is_admin()));

drop policy if exists "doc comments changed by author or editors" on public.doc_comments;
create policy "doc comments changed by author or editors" on public.doc_comments
  for update to authenticated
  using (not public.is_guest() and (author_id = auth.uid() or public.can_edit_doc(doc_id)))
  with check (not public.is_guest() and not public.is_banned());

drop policy if exists "doc comments removed by author, owner or admin" on public.doc_comments;
create policy "doc comments removed by author, owner or admin" on public.doc_comments
  for delete to authenticated
  using (not public.is_guest() and (author_id = auth.uid() or public.doc_owner(doc_id) = auth.uid() or public.is_admin()));

drop policy if exists "doc versions removed by owner" on public.doc_versions;
create policy "doc versions removed by owner" on public.doc_versions
  for delete to authenticated
  using (not public.is_guest() and public.doc_owner(doc_id) = auth.uid());

-- 2. The functions as they were.
create or replace function public.doc_role(target uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  is_account boolean := auth.uid() is not null and not public.is_guest();
  row_access text;
  row_owner uuid;
  shared_edit boolean;
  can_write boolean;
begin
  select d.access, d.owner_id into row_access, row_owner from public.docs d where d.id = target;
  if row_access is null then
    return null;
  end if;

  can_write := is_account and not public.is_banned();

  if is_account and row_owner = me then
    return case when can_write then 'owner' else 'read' end;
  end if;

  if row_access = 'public' then
    return case when can_write then 'edit' else 'read' end;
  end if;

  if row_access = 'signed_in' and is_account then
    return case when can_write then 'edit' else 'read' end;
  end if;

  if row_access = 'shared' and is_account then
    select s.can_edit into shared_edit from public.doc_shares s where s.doc_id = target and s.person_id = me;
    if shared_edit is not null then
      return case when shared_edit and can_write then 'edit' else 'read' end;
    end if;
  end if;

  return null;
end;
$$;

create or replace function public.doc_owner(target uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.owner_id from public.docs d where d.id = target;
$$;

create or replace function public.doc_folders_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  parent public.doc_folders%rowtype;
begin
  if tg_op = 'DELETE' then
    if old.id = '00000000-0000-4000-8000-00000000d0c1' then
      raise exception 'LORE stays';
    end if;
    return old;
  end if;

  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      new.owner_id := auth.uid();
      if (select count(*) from public.doc_folders f where f.owner_id = new.owner_id) >= 200 then
        raise exception 'that is 200 folders, the most there is room for';
      end if;
    end if;
  else
    new.owner_id := old.owner_id;
    new.kind := old.kind;
    new.created_at := old.created_at;
    if old.id = '00000000-0000-4000-8000-00000000d0c1' then
      new.name := old.name;
      new.parent_id := old.parent_id;
    end if;
  end if;

  new.name := upper(btrim(new.name));

  if new.parent_id is not null then
    if new.parent_id = new.id then
      raise exception 'a folder cannot sit inside itself';
    end if;
    select * into parent from public.doc_folders f where f.id = new.parent_id;
    if parent.id is null then
      raise exception 'no such folder';
    end if;
    if parent.kind <> new.kind then
      raise exception 'a home folder goes in MY DOCS, a shared folder in a shared folder';
    end if;
    if new.kind = 'home' and parent.owner_id is distinct from new.owner_id then
      raise exception 'that folder is someone else''s';
    end if;
  end if;

  return new;
end;
$$;

create or replace function public.docs_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  target public.doc_folders%rowtype;
begin
  -- FAULT 1. Somebody removes a shared folder of theirs that holds another person's document: the database empties the
  -- document's folder link, and this refused it. It goes to its owner's MY DOCS, and nothing else about it changes. Only
  -- where the folder has really gone: nobody but the owner can move a document out of a folder that is there.
  if tg_op = 'UPDATE' and me is not null and me is distinct from old.owner_id
    and old.folder_id is not null and new.folder_id is null
    and not exists (select 1 from public.doc_folders f where f.id = old.folder_id) then
    new := old;
    new.folder_id := null;
    return new;
  end if;

  if tg_op = 'INSERT' then
    if me is not null then
      new.owner_id := me;
      new.updated_by := me;
      if (select count(*) from public.docs d where d.owner_id = me) >= 500 then
        raise exception 'that is 500 documents, the most there is room for';
      end if;
    end if;
    new.board_thread_id := null;
    -- A /lore address only for a page made in LORE.
    if new.folder_id is distinct from '00000000-0000-4000-8000-00000000d0c1'::uuid then
      new.slug := null;
    end if;
  else
    new.id := old.id;
    -- FAULT 2. Nobody changes whose it is. It goes empty only when the account itself is gone: putting a deleted account
    -- back made deleting one fail (docs_owner_id_fkey) where that person had also been the last to edit.
    if not (new.owner_id is null and not exists (select 1 from auth.users u where u.id = old.owner_id)) then
      new.owner_id := old.owner_id;
    end if;
    new.owner_label := old.owner_label;
    new.slug := old.slug;
    new.created_at := old.created_at;
    new.created_by_label := old.created_by_label;
    if old.slug is not null and new.folder_id is distinct from '00000000-0000-4000-8000-00000000d0c1'::uuid then
      raise exception 'a lore page stays in LORE';
    end if;
    if me is not null then
      new.updated_by := me;
      if me is distinct from old.owner_id then
        if new.access is distinct from old.access
          or new.folder_id is distinct from old.folder_id
          or new.board_thread_id is distinct from old.board_thread_id then
          raise exception 'only the owner changes who can see it, where it is filed, or its board post';
        end if;
      end if;
    end if;
    -- The board post is set once.
    if old.board_thread_id is not null then
      new.board_thread_id := old.board_thread_id;
    end if;
  end if;

  if new.folder_id is not null and (tg_op = 'INSERT' or new.folder_id is distinct from old.folder_id) then
    select * into target from public.doc_folders f where f.id = new.folder_id;
    if target.id is null then
      raise exception 'no such folder';
    end if;
    if target.kind = 'home' and target.owner_id is distinct from new.owner_id then
      raise exception 'that folder is someone else''s';
    end if;
  end if;

  new.title := btrim(new.title);
  return new;
end;
$$;

-- 3. What change B added.
drop function if exists public.project_doc(uuid);
drop function if exists public.project_docs(uuid, text);
drop function if exists public.project_doc_folder(uuid, text);
drop function if exists public.can_remove_project_doc(uuid);
drop function if exists public.doc_in_project(uuid);

delete from public.doc_folders where kind = 'project';

alter table public.doc_folders drop constraint if exists doc_folders_project_shape;
drop index if exists public.doc_folders_one_a_shelf;
alter table public.doc_folders drop column if exists project;
alter table public.doc_folders drop column if exists shelf;

alter table public.doc_folders drop constraint if exists doc_folders_kind_list;
alter table public.doc_folders add constraint doc_folders_kind_list check (kind in ('home', 'shared'));
alter table public.docs drop constraint if exists docs_access_list;
alter table public.docs add constraint docs_access_list check (access in ('private', 'shared', 'signed_in', 'public'));

commit;
