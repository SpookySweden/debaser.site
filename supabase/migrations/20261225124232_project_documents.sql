-- Documents can belong to a member's project (SPEC-new-projects.md; the PROJECTS thinker's DESIGN.md, "Change B"). Stands on change A
-- (20261224063129_member_projects.sql), the documents' rules (20261113022846_live_docs.sql, 20261113133339_docs_rules_tightened.sql)
-- and the two faults' fix (20261225120000_docs_two_faults.sql), which its docs_guard carries on.
-- Applied only after Luke's typed OK to this file and its dry run, with `npm run db:backup` first. THE SITE'S CODE THAT KNOWS THE WORD
-- 'project' GOES LIVE FIRST: older code reads an unknown sharing level as ONLY ME and an unknown folder as one of your own.
--
-- What this adds, in plain words. No document, folder or other row is changed or deleted by running it:
--   1. doc_folders: a third kind, 'project', with the project it is for and the shelf it holds ('lore' or 'docs'). One folder for each
--      shelf of a project, with no owner and nothing inside it but documents. The database makes it the first time somebody who may write on
--      that shelf needs it (project_doc_folder). Nobody renames, moves or removes one: it goes when its project goes.
--   2. docs: a fifth sharing level, 'project'. A document has it exactly when it is in a project's folder.
--   3. Two functions a page reads a shelf through, for visitors above all, and two small ones the rules ask.
--
-- Who may do what with a project's document. Its own SHARE setting and share list count for nothing while it is there:
--   - read, comments and history too: every account that can read the project and that shelf (change A's can_read_shelf), and whoever
--     started the document, even after they have left the project.
--   - write, comment, keep a version, type live: whoever can_edit_shelf(project, 'lore' or 'docs'). Nobody else, so a project EVERYONE sees is
--     not a project every member writes in.
--   - start one there, or move one in: the same people; moving is for the document's own writer. The writer may take it out again while they
--     can still write on the shelf.
--   - delete it, or somebody else's comment or a kept version: its writer while they can still write on the shelf, the project's owner and
--     managers, or a moderator who can already see the shelf.
--   - a banned account only reads. Stream guests get nothing.
--   - a signed-out visitor, on a project EVERYONE sees: the title, summary, writing and dates, through project_docs and project_doc, with the
--     writer as ANONYMOUS and no id unless they show their name to visitors. Not the tables themselves, the comments, the history or the live
--     typing, which all carry names.
-- Deleting a project (or its owner's account) deletes no document: each goes back to its writer's MY DOCS as ONLY ME.
--
-- Every other document and folder answers exactly as before (Temp/db/project-docs-rules.sh asks before and after, and compares).
--
-- Re-runnable: columns and the index if missing, constraints and policies dropped and recreated by name, functions replaced (the triggers
-- already point at them), grants revoked before given.

-- 1. Folders -----------------------------------------------------------------------------------------------------------------------------

alter table public.doc_folders add column if not exists project uuid references public.projects (id) on delete cascade;
alter table public.doc_folders add column if not exists shelf text;

alter table public.doc_folders drop constraint if exists doc_folders_kind_list;
alter table public.doc_folders add constraint doc_folders_kind_list check (kind in ('home', 'shared', 'project'));

-- (project and shelf can't be written by an account at all: neither is in the insert or update grants.)
alter table public.doc_folders drop constraint if exists doc_folders_project_shape;
alter table public.doc_folders add constraint doc_folders_project_shape
  check (
    case when kind = 'project'
      then project is not null and shelf is not null and shelf in ('lore', 'docs') and parent_id is null and owner_id is null
      else project is null and shelf is null
    end
  );

create unique index if not exists doc_folders_one_a_shelf on public.doc_folders (project, shelf);

-- 2. Documents ---------------------------------------------------------------------------------------------------------------------------

alter table public.docs drop constraint if exists docs_access_list;
alter table public.docs add constraint docs_access_list check (access in ('private', 'shared', 'signed_in', 'public', 'project'));

-- 3. Who may read or write ---------------------------------------------------------------------------------------------------------------

-- As it was, with one branch added before the owner's: a project's document asks the project.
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
  in_project uuid;
  on_shelf text;
begin
  select d.access, d.owner_id into row_access, row_owner from public.docs d where d.id = target;
  if row_access is null then
    return null;
  end if;

  if row_access = 'project' then
    -- Visitors read through project_docs and project_doc instead (section 6): the rows, comments and live typing carry names and ids.
    if not is_account then
      return null;
    end if;
    select f.project, f.shelf into in_project, on_shelf
      from public.docs d join public.doc_folders f on f.id = d.folder_id
     where d.id = target;
    if public.can_edit_shelf(in_project, on_shelf) then
      return case when row_owner = me then 'owner' else 'edit' end;
    end if;
    if row_owner = me or public.can_read_shelf(in_project, on_shelf) then
      return 'read';
    end if;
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

-- As it was, except that whose a project's document is, is told only to those who may read it. (Anybody could ask this about any document.)
create or replace function public.doc_owner(target uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select d.owner_id from public.docs d
  where d.id = target and case when d.access = 'project' then public.doc_role(d.id) is not null else true end;
$$;

create or replace function public.doc_in_project(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.docs d where d.id = target and d.access = 'project');
$$;
revoke all on function public.doc_in_project(uuid) from public, anon, authenticated;
grant execute on function public.doc_in_project(uuid) to authenticated, service_role;

-- May the caller delete this project's document (or a comment or kept version of it)? Always no for a document that is in no project.
create or replace function public.can_remove_project_doc(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and not public.is_guest()
    and not public.is_banned()
    and exists (
      select 1 from public.docs d join public.doc_folders f on f.id = d.folder_id
      where d.id = target
        and d.access = 'project'
        and (
          (d.owner_id = auth.uid() and public.can_edit_shelf(f.project, f.shelf))
          or public.can_manage_project(f.project)
          or (public.is_admin() and public.can_read_shelf(f.project, f.shelf))
        )
    );
$$;
revoke all on function public.can_remove_project_doc(uuid) from public, anon, authenticated;
grant execute on function public.can_remove_project_doc(uuid) to authenticated, service_role;

-- 4. Guards ------------------------------------------------------------------------------------------------------------------------------

-- As it was, plus: a project's folder belongs to nobody (so it doesn't count towards anybody's 200), and never changes project or shelf.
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
    if new.kind = 'project' then
      new.owner_id := null;
      new.owner_label := '';
    elsif auth.uid() is not null then
      new.owner_id := auth.uid();
      if (select count(*) from public.doc_folders f where f.owner_id = new.owner_id) >= 200 then
        raise exception 'that is 200 folders, the most there is room for';
      end if;
    end if;
  else
    new.owner_id := old.owner_id;
    new.kind := old.kind;
    new.project := old.project;
    new.shelf := old.shelf;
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
revoke all on function public.doc_folders_guard() from public, anon, authenticated;

-- As 20261225120000_docs_two_faults.sql left it (both fixes kept), plus the pieces marked "Project".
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
  -- Project: its folder has just gone, so the project has (nobody can remove one by hand). The document goes home as ONLY ME, whoever
  -- deleted the project, and nothing else about it changes.
  if tg_op = 'UPDATE' and old.access = 'project' and new.folder_id is null
    and not exists (select 1 from public.doc_folders f where f.id = old.folder_id) then
    new := old;
    new.folder_id := null;
    new.access := 'private';
    return new;
  end if;

  -- FAULT 1 (20261225120000): somebody removes a shared folder holding another person's document. It goes to its owner's MY DOCS
  -- and nothing else about it changes.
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
    -- FAULT 2 (20261225120000): nobody changes whose it is. It goes empty only when the account itself is gone.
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
    -- The board post is set once. Project: and never while the document is in one.
    if old.board_thread_id is not null or new.access = 'project' then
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

  -- Project: the level 'project' and a project's folder go together, always said out loud, so nothing is ever opened up by a move alone.
  -- Only those who may write on the shelf put a document there. (Taking one out needs the same: the change rule asks can_edit_doc.)
  if tg_op = 'INSERT' or new.folder_id is distinct from old.folder_id then
    if coalesce(new.access = 'project', false) <> coalesce(target.kind = 'project', false) then
      raise exception 'a document in a project follows the project, and only there';
    end if;
    if target.kind = 'project' and me is not null and not public.can_edit_shelf(target.project, target.shelf) then
      raise exception 'you can''t add to this shelf' using errcode = '42501';
    end if;
  elsif coalesce(new.access = 'project', false) <> (old.access = 'project') then
    raise exception 'a document in a project follows the project, and only there';
  end if;

  new.title := btrim(new.title);
  return new;
end;
$$;
revoke all on function public.docs_guard() from public, anon, authenticated;

-- 5. Rules -------------------------------------------------------------------------------------------------------------------------------
-- Not listed: reading, changing and keeping versions of a document already ask can_read_doc and can_edit_doc, and so does live typing.

drop policy if exists "doc folders seen" on public.doc_folders;
create policy "doc folders seen" on public.doc_folders
  for select using (
    id = '00000000-0000-4000-8000-00000000d0c1'
    or (kind = 'shared' and auth.uid() is not null and not public.is_guest())
    or (kind = 'home' and owner_id = auth.uid() and not public.is_guest())
    or (kind = 'project' and public.can_read_shelf(project, shelf))
  );

-- A project's folder is made by project_doc_folder alone, and changed or removed by nobody, moderators included.
drop policy if exists "doc folders made by accounts" on public.doc_folders;
create policy "doc folders made by accounts" on public.doc_folders
  for insert to authenticated
  with check (kind <> 'project' and not public.is_guest() and not public.is_banned());

drop policy if exists "doc folders changed by their maker" on public.doc_folders;
create policy "doc folders changed by their maker" on public.doc_folders
  for update to authenticated
  using (kind <> 'project' and not public.is_guest() and not public.is_banned() and (owner_id = auth.uid() or public.is_admin()))
  with check (kind <> 'project' and not public.is_guest() and not public.is_banned() and (owner_id = auth.uid() or public.is_admin()));

drop policy if exists "doc folders removed by their maker or admin" on public.doc_folders;
create policy "doc folders removed by their maker or admin" on public.doc_folders
  for delete to authenticated
  using (kind <> 'project' and not public.is_guest() and (owner_id = auth.uid() or public.is_admin()));

drop policy if exists "docs removed by owner or admin" on public.docs;
create policy "docs removed by owner or admin" on public.docs
  for delete to authenticated
  using (
    not public.is_guest()
    and case when access = 'project' then public.can_remove_project_doc(id) else (owner_id = auth.uid() or public.is_admin()) end
  );

-- On a project's document, somebody who can no longer write there changes nothing in the margins either, not even their own words.
drop policy if exists "doc comments changed by author or editors" on public.doc_comments;
create policy "doc comments changed by author or editors" on public.doc_comments
  for update to authenticated
  using (
    not public.is_guest()
    and (public.can_edit_doc(doc_id) or (author_id = auth.uid() and not public.doc_in_project(doc_id)))
  )
  with check (not public.is_guest() and not public.is_banned());

drop policy if exists "doc comments removed by author, owner or admin" on public.doc_comments;
create policy "doc comments removed by author, owner or admin" on public.doc_comments
  for delete to authenticated
  using (
    not public.is_guest()
    and case when public.doc_in_project(doc_id)
      then (author_id = auth.uid() and public.can_edit_doc(doc_id)) or public.can_remove_project_doc(doc_id)
      else author_id = auth.uid() or public.doc_owner(doc_id) = auth.uid() or public.is_admin()
    end
  );

drop policy if exists "doc versions removed by owner" on public.doc_versions;
create policy "doc versions removed by owner" on public.doc_versions
  for delete to authenticated
  using (
    not public.is_guest()
    and case when public.doc_in_project(doc_id) then public.can_remove_project_doc(doc_id) else public.doc_owner(doc_id) = auth.uid() end
  );

-- 6. For the site ------------------------------------------------------------------------------------------------------------------------

-- The folder of a project's LORE or DOCS shelf, made if it isn't there yet. Only for those who may write on the shelf. ($1 is the project
-- and $2 the shelf, as in change A.)
create or replace function public.project_doc_folder(project uuid, shelf text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  found_id uuid;
begin
  if $2 is null or $2 not in ('lore', 'docs') or not public.can_edit_shelf($1, $2) then
    raise exception 'you can''t add to this shelf' using errcode = '42501';
  end if;
  select f.id into found_id from public.doc_folders f where f.project = $1 and f.shelf = $2;
  if found_id is null then
    -- Two people at once: the second one's is dropped, and both get the first.
    insert into public.doc_folders (name, kind, project, shelf) values ($2, 'project', $1, $2) on conflict do nothing;
    select f.id into found_id from public.doc_folders f where f.project = $1 and f.shelf = $2;
  end if;
  return found_id;
end;
$$;
revoke all on function public.project_doc_folder(uuid, text) from public, anon, authenticated;
grant execute on function public.project_doc_folder(uuid, text) to authenticated, service_role;

-- A shelf's documents, newest first, for anybody who can read the shelf, visitors too. Names as project_credits gives them.
create or replace function public.project_docs(project uuid, shelf text)
returns table (id uuid, title text, summary text, created_at timestamptz, updated_at timestamptz, person uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, d.title, d.summary, d.created_at, d.updated_at,
    case when auth.uid() is null and not coalesce(p.show_name_to_visitors, false) then null else d.owner_id end,
    case
      when auth.uid() is null and not coalesce(p.show_name_to_visitors, false) then 'ANONYMOUS'
      else coalesce(nullif(btrim(p.display_name), ''), d.owner_label)
    end
  from public.doc_folders f
  join public.docs d on d.folder_id = f.id and d.access = 'project'
  left join public.profiles p on p.id = d.owner_id
  where f.project = $1 and f.shelf = $2 and public.can_read_shelf($1, $2)
  order by d.updated_at desc, d.id
  limit 500;
$$;
revoke all on function public.project_docs(uuid, text) from public, anon, authenticated;
grant execute on function public.project_docs(uuid, text) to anon, authenticated, service_role;

-- One of a project's documents with its writing, on the same terms. Nothing for any other document.
create or replace function public.project_doc(target uuid)
returns table (
  id uuid, project uuid, shelf text, title text, summary text, yjs_state text, body_text text,
  created_at timestamptz, updated_at timestamptz, person uuid, name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select d.id, f.project, f.shelf, d.title, d.summary, d.yjs_state, d.body_text, d.created_at, d.updated_at,
    case when auth.uid() is null and not coalesce(p.show_name_to_visitors, false) then null else d.owner_id end,
    case
      when auth.uid() is null and not coalesce(p.show_name_to_visitors, false) then 'ANONYMOUS'
      else coalesce(nullif(btrim(p.display_name), ''), d.owner_label)
    end
  from public.docs d
  join public.doc_folders f on f.id = d.folder_id
  left join public.profiles p on p.id = d.owner_id
  where d.id = $1 and d.access = 'project' and public.can_read_shelf(f.project, f.shelf);
$$;
revoke all on function public.project_doc(uuid) from public, anon, authenticated;
grant execute on function public.project_doc(uuid) to anon, authenticated, service_role;

-- To check after the push:
--   select access, count(*) from public.docs group by 1;  -- as before the push, and no 'project' yet
--   select kind, count(*) from public.doc_folders group by 1;  -- likewise
--   select tablename, policyname, permissive, cmd, roles from pg_policies where tablename in ('docs', 'doc_folders', 'doc_shares', 'doc_comments', 'doc_versions') order by 1, 2;
--   select proname, prosecdef, proacl from pg_proc where pronamespace = 'public'::regnamespace and proname in ('doc_role', 'doc_owner', 'doc_in_project', 'can_remove_project_doc', 'project_doc_folder', 'project_docs', 'project_doc') order by 1;
--   node Temp/check-guests.cjs ; scripts/drive-docs-privacy.cjs (ordinary documents, unchanged)
