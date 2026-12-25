-- Two faults in DOCS as they stand today. Applied only after Luke's typed OK to this file and its dry run, with
-- `npm run db:backup` first. One function is replaced (docs_guard, as 20261113133339_docs_rules_tightened.sql left it,
-- with two marked changes). No table, rule, document or folder is added, changed or deleted by running it.
--
--   1. Removing your shared folder that holds somebody else's document was refused ("only the owner changes who can see
--      it, where it is filed..."). Now the folder goes and that document is in its owner's MY DOCS, shared exactly as it
--      was before (nobody new can see it).
--   2. Deleting an account was refused when that person had last edited a document of their own. Now it goes through: the
--      document stays, with no owner, as the table always meant.
--
-- Undo: supabase/cleanup/20261225-undo-docs-two-faults.sql. Proof: Temp/db/docs-faults.sh (a throwaway database only).
-- Re-runnable.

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
revoke all on function public.docs_guard() from public, anon, authenticated;
