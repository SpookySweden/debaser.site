-- CARDBOT (SPEC-cardbot.md, card R1206-03): your saved Hearthstone decks and your finished matches, private to you.
-- Luke's typed OK, 2026-12-06, relayed word for word by coordinator-1206: "you have the okay for the cardbot database",
-- to: "Two new private tables: your saved Hearthstone decks, and your finished matches with both your cards and every
-- card of your opponent's you saw. Only you can see or change your own rows. A backup is taken first, and I see the dry
-- run first."
--
-- What this adds, in plain words. Nothing existing is deleted or changed:
--   1. card_decks: one row per deck you save in CARDBOT's DECKS: its name, its deck code, its class and format, when it
--      was added and changed, and when you put it away (put away decks stay, so old matches keep their deck).
--   2. card_matches: one row per finished match LIVE saves (from push 4): when it started and how long it took, the deck
--      you played (if any), your class and your opponent's, who went first, the result, the mode and format, the turns,
--      and card_log: both your cards (drawn and played) and every card of your opponent's you saw, each with its turn
--      and how. A match key (the log folder and the game's start) is unique per person, so a match is never saved twice.
--   Owner only, both tables: only you can read, add, change or delete your own rows. Nobody else can read them, signed in
--   or not, and they are never shown on a profile. The owner is filled in by the database from who is signed in; the
--   browser never sends one. Deleting the account deletes its rows. A match may only point at one of your own decks.
--   Never stored: opponents' names, your account numbers from the log, the log itself, a match still being played.
--   Both tables have a `game` column (only 'hearthstone' today), so a later card game reuses them.
--
-- Re-runnable: tables and indexes if missing, constraints and policies dropped and recreated by name, grants revoked
-- before given.

-- 1. Saved decks ---------------------------------------------------------------------------------------------------------

create table if not exists public.card_decks (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  game text not null default 'hearthstone',
  name text not null,
  code text not null,
  hero_class text,
  format text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  put_away_at timestamptz
);

alter table public.card_decks drop constraint if exists card_decks_game_known;
alter table public.card_decks add constraint card_decks_game_known check (game in ('hearthstone'));

alter table public.card_decks drop constraint if exists card_decks_name_shape;
alter table public.card_decks add constraint card_decks_name_shape check (char_length(name) between 1 and 60);

-- A deck code is base64 text; the longest real ones are a few hundred characters.
alter table public.card_decks drop constraint if exists card_decks_code_shape;
alter table public.card_decks add constraint card_decks_code_shape
  check (char_length(code) between 12 and 2000 and code ~ '^[A-Za-z0-9+/]+={0,2}$');

alter table public.card_decks drop constraint if exists card_decks_class_shape;
alter table public.card_decks add constraint card_decks_class_shape check (hero_class is null or char_length(hero_class) between 1 and 40);

alter table public.card_decks drop constraint if exists card_decks_format_known;
alter table public.card_decks add constraint card_decks_format_known check (format in ('WILD', 'STANDARD', 'CLASSIC', 'TWIST'));

create index if not exists card_decks_owner_idx on public.card_decks (owner, game, updated_at desc) where put_away_at is null;

alter table public.card_decks enable row level security;

drop policy if exists "own card decks readable" on public.card_decks;
create policy "own card decks readable" on public.card_decks
  for select to authenticated using (owner = (select auth.uid()));

drop policy if exists "own card decks addable" on public.card_decks;
create policy "own card decks addable" on public.card_decks
  for insert to authenticated with check (owner = (select auth.uid()));

drop policy if exists "own card decks changeable" on public.card_decks;
create policy "own card decks changeable" on public.card_decks
  for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

drop policy if exists "own card decks deletable" on public.card_decks;
create policy "own card decks deletable" on public.card_decks
  for delete to authenticated using (owner = (select auth.uid()));

revoke all on public.card_decks from public, anon, authenticated;
grant select, insert, update, delete on public.card_decks to authenticated;

-- 2. Finished matches ----------------------------------------------------------------------------------------------------

create table if not exists public.card_matches (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  game text not null default 'hearthstone',
  -- The log folder's name and the game's start: the same match read twice is the same key.
  match_key text not null,
  deck_id uuid references public.card_decks (id) on delete set null,
  started_at timestamptz not null,
  length_seconds integer not null,
  my_class text,
  opponent_class text,
  -- 'first' (you went first) or 'coin' (you went second, with the coin).
  play_order text,
  result text not null,
  -- The log's own enum names (GameType, FormatType), e.g. GT_RANKED and FT_STANDARD.
  game_type text,
  format_type text,
  turns integer not null default 0,
  -- Both your cards and every card of your opponent's you saw: a list of { side, card, turn, how }.
  card_log jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.card_matches drop constraint if exists card_matches_game_known;
alter table public.card_matches add constraint card_matches_game_known check (game in ('hearthstone'));

alter table public.card_matches drop constraint if exists card_matches_key_shape;
alter table public.card_matches add constraint card_matches_key_shape check (char_length(match_key) between 1 and 200);

alter table public.card_matches drop constraint if exists card_matches_length_sane;
alter table public.card_matches add constraint card_matches_length_sane check (length_seconds between 0 and 86400);

alter table public.card_matches drop constraint if exists card_matches_classes_shape;
alter table public.card_matches add constraint card_matches_classes_shape
  check ((my_class is null or char_length(my_class) between 1 and 40) and (opponent_class is null or char_length(opponent_class) between 1 and 40));

alter table public.card_matches drop constraint if exists card_matches_play_order_known;
alter table public.card_matches add constraint card_matches_play_order_known check (play_order is null or play_order in ('first', 'coin'));

alter table public.card_matches drop constraint if exists card_matches_result_known;
alter table public.card_matches add constraint card_matches_result_known check (result in ('win', 'loss', 'draw', 'conceded'));

alter table public.card_matches drop constraint if exists card_matches_enums_shape;
alter table public.card_matches add constraint card_matches_enums_shape
  check ((game_type is null or game_type ~ '^[A-Z0-9_]{1,40}$') and (format_type is null or format_type ~ '^[A-Z0-9_]{1,40}$'));

alter table public.card_matches drop constraint if exists card_matches_turns_sane;
alter table public.card_matches add constraint card_matches_turns_sane check (turns between 0 and 1000);

-- A list, and at most 256 KB (a long match is a few hundred entries of a few dozen bytes).
alter table public.card_matches drop constraint if exists card_matches_log_shape;
alter table public.card_matches add constraint card_matches_log_shape
  check (jsonb_typeof(card_log) = 'array' and pg_column_size(card_log) <= 262144);

create unique index if not exists card_matches_owner_key_idx on public.card_matches (owner, match_key);
create index if not exists card_matches_owner_started_idx on public.card_matches (owner, game, started_at desc);
create index if not exists card_matches_deck_idx on public.card_matches (deck_id) where deck_id is not null;

alter table public.card_matches enable row level security;

drop policy if exists "own card matches readable" on public.card_matches;
create policy "own card matches readable" on public.card_matches
  for select to authenticated using (owner = (select auth.uid()));

-- Added only by its owner, and only pointing at one of the owner's own decks (or none).
drop policy if exists "own card matches addable" on public.card_matches;
create policy "own card matches addable" on public.card_matches
  for insert to authenticated with check (
    owner = (select auth.uid())
    and (deck_id is null or exists (select 1 from public.card_decks d where d.id = deck_id and d.owner = (select auth.uid())))
  );

drop policy if exists "own card matches changeable" on public.card_matches;
create policy "own card matches changeable" on public.card_matches
  for update to authenticated using (owner = (select auth.uid())) with check (
    owner = (select auth.uid())
    and (deck_id is null or exists (select 1 from public.card_decks d where d.id = deck_id and d.owner = (select auth.uid())))
  );

drop policy if exists "own card matches deletable" on public.card_matches;
create policy "own card matches deletable" on public.card_matches
  for delete to authenticated using (owner = (select auth.uid()));

revoke all on public.card_matches from public, anon, authenticated;
grant select, insert, update, delete on public.card_matches to authenticated;
