-- NOT RUN, and kept outside supabase/migrations on purpose: `npm run db:push` applies everything in that folder.
-- After the owner's own typed OK, move it there under a fresh timestamp (`npm run db:new -- language_prefs`).
--
-- One new, empty column on profiles for the KINO language choice (SPEC-language-picker.md):
--   { "audio": "en", "subtitle": "fr" | "off" | null, "autoSubOnForeign": true }
-- NULL means the choice lives only in each browser, as it does without this column.
--
-- Who can read it: profile columns are granted by name (20261105125422), so the grant below is what lets a signed-in
-- person read their own back. It also lets any signed-in member read another's, as with room_chat_on_discuss.
-- A visitor who isn't signed in cannot. Only the owner (and an admin) can change a row.
alter table public.profiles add column if not exists language_prefs jsonb default null;
grant select (language_prefs) on public.profiles to authenticated;
