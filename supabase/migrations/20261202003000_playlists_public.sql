-- PLAYLISTS on the profile, PUBLIC or PRIVATE each (SPEC-downloads-playlists.md part 1, card R1201-42; Luke's OK, 2026-12-01,
-- decision 4, in the box: "Private or public each (Recommended)").
--
-- What this adds, and nothing else. No row is deleted or changed, and no existing rule is altered:
--   - music_playlists.is_public: off (false) for every playlist, the ones there now included. Only the owner turns it on,
--     through the owner's own update rule (unchanged: only the owner writes, changes or removes a playlist).
--   - one read rule, "public playlists readable by anyone": a playlist whose owner turned it public can be read by anyone
--     who can open the profile. The owner's own read rule stays as it is, so a private playlist is still the owner's alone.
-- Re-runnable: `if not exists`, the rule dropped and recreated by name.

alter table public.music_playlists add column if not exists is_public boolean not null default false;

drop policy if exists "public playlists readable by anyone" on public.music_playlists;
create policy "public playlists readable by anyone" on public.music_playlists
  for select using (is_public);

-- To check it landed (read only):
--   select count(*) filter (where is_public) as public, count(*) as playlists from public.music_playlists;
--   select policyname, cmd from pg_policies where tablename = 'music_playlists' order by policyname;
