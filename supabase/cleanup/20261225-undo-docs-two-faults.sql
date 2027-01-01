-- UNDOES 20261225120000_docs_two_faults.sql: docs_guard as it was, cut word for word from
-- 20261113133339_docs_rules_tightened.sql. Both faults come back with it. Changes no data. Run only on Luke's word:
--   npm run db -- --file supabase/cleanup/20261225-undo-docs-two-faults.sql
--   node scripts/db-cli.cjs migration repair --status reverted 20261225120000
-- Undo change B (documents in a project) FIRST if it is in: its docs_guard stands on this one. Re-runnable.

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
    new.owner_id := old.owner_id;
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
