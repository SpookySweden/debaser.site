-- Only Luke and moderators start lore pages (card R1130-63).
-- Luke, 2026-11-30, to "LORE: who may create a new lore page? Today any signed-in account can (the visitor's brand-new
-- account got the NEW LORE PAGE naming form).": "Me and moderators (Recommended)". That option read: "Others no longer see
-- NEW LORE PAGE; editing existing pages stays open to members as now. Needs one database rule change (the rule that lets any
-- account add a lore page becomes one for you and moderators): choosing this OKs that change."
--
-- Two pieces, because lore pages have lived in public.docs (the LORE folder) since live docs (20261113022846), and
-- lore_pages is the old table kept as a backup (0 rows, nothing in the site writes it):
--   1. lore_pages: its insert rule becomes one for Luke and moderators (public.is_admin(): a row in public.moderators).
--   2. docs: a small trigger refuses a document landing in the LORE folder, by an insert or by a move in from elsewhere,
--      unless the person is a moderator. Editing a page already in LORE is untouched (no existing policy changes), and so
--      is anything run with no signed-in person (migrations, the service role).
-- Nothing is deleted. Re-runnable: the policy dropped and recreated by name, the function replaced, the trigger dropped
-- and recreated by name.

-- 1. lore_pages ------------------------------------------------------------------------------------------------------------

drop policy if exists "lore pages opened by an account" on public.lore_pages;
drop policy if exists "lore pages opened by moderators" on public.lore_pages;
create policy "lore pages opened by moderators" on public.lore_pages
  for insert to authenticated with check (not public.is_banned() and auth.uid() = created_by and public.is_admin());

-- 2. docs in LORE -----------------------------------------------------------------------------------------------------------

create or replace function public.docs_lore_by_moderators()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.folder_id = '00000000-0000-4000-8000-00000000d0c1'::uuid
    and (tg_op = 'INSERT' or old.folder_id is distinct from new.folder_id)
    and auth.uid() is not null
    and not public.is_admin() then
    raise exception 'only Luke and moderators start lore pages';
  end if;
  return new;
end;
$$;
revoke all on function public.docs_lore_by_moderators() from public, anon, authenticated;

drop trigger if exists docs_lore_by_moderators on public.docs;
create trigger docs_lore_by_moderators before insert or update of folder_id on public.docs
  for each row execute function public.docs_lore_by_moderators();

-- Check it landed.
--   select policyname, cmd from pg_policies where tablename = 'lore_pages' order by policyname;
--   select tgname from pg_trigger where tgrelid = 'public.docs'::regclass and not tgisinternal order by tgname;
