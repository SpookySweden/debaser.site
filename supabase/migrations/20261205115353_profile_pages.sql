-- PROFILE PAGES, push 2 (SPEC-profile-pages.md, "The database part"; card R1205-11). Luke's OK, 2026-12-05, to the
-- question "three new settings on each profile (layout, look, autoplay switch off) ... readable by anyone who can see
-- the profile, changeable only by its owner, nothing existing changed": "yes add them you have all permissions".
--
-- Adds three columns to public.profiles and nothing else:
--   profile_layout  the owner's arrangement of blocks (a list); empty = the default layout. Under 16 KB, shape-checked.
--   profile_look    the owner's theme, material, background and knobs (an object); empty = no look of its own. Under 4 KB.
--   song_autoplay   PLAY MY SONG TO VISITORS, off for everyone (Luke: "Owner off, visitor on (Recommended)").
--
-- Who reads and changes them: as the rest of a profile row. The existing policies decide the rows ("profiles readable",
-- "guests stay out", "profiles update own"); columns are granted by name (20261105125422), so the three are granted for
-- reading here to the same readers as a profile's public columns. Writing needs no grant: the table-level update grant
-- and "profiles update own" already let only the owner change their own row. No row is changed, nothing is deleted.
--
-- The full rules for a layout (kinds, sizes, overlaps, the NAME CARD) live in app/lib/profile/layout.ts and are checked
-- before every save; the database keeps only the shape and the size, so a hand-made write cannot store something huge
-- or not a list. Extra fields on a block are allowed: push 5's TEXT BOX words and SHOWCASE picks ride on their block.
--
-- Re-runnable: columns `if not exists`, the shape function `create or replace`, constraints dropped and added by name,
-- grants repeat harmlessly.

alter table public.profiles add column if not exists profile_layout jsonb;
alter table public.profiles add column if not exists profile_look jsonb;
alter table public.profiles add column if not exists song_autoplay boolean not null default false;

-- A layout's shape: a list of at most 24 blocks, each an object naming its id and kind as text and its place and size
-- as whole numbers.
create or replace function public.profile_layout_shape_ok(layout jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(layout) = 'array'
    and jsonb_array_length(layout) <= 24
    and not exists (
      select 1
      from jsonb_array_elements(layout) as block
      -- `case` keeps the order: a number is converted only once it is known to be one (an `or` may run in any order).
      where case
        when jsonb_typeof(block) <> 'object' then true
        when jsonb_typeof(block -> 'id') is distinct from 'string' then true
        when jsonb_typeof(block -> 'kind') is distinct from 'string' then true
        when jsonb_typeof(block -> 'x') is distinct from 'number'
          or jsonb_typeof(block -> 'y') is distinct from 'number'
          or jsonb_typeof(block -> 'w') is distinct from 'number'
          or jsonb_typeof(block -> 'h') is distinct from 'number' then true
        else (block ->> 'x')::numeric % 1 <> 0
          or (block ->> 'y')::numeric % 1 <> 0
          or (block ->> 'w')::numeric % 1 <> 0
          or (block ->> 'h')::numeric % 1 <> 0
      end
    );
$$;

alter table public.profiles drop constraint if exists profiles_profile_layout_ok;
alter table public.profiles add constraint profiles_profile_layout_ok check (
  profile_layout is null
  or (octet_length(profile_layout::text) < 16384 and public.profile_layout_shape_ok(profile_layout))
);

alter table public.profiles drop constraint if exists profiles_profile_look_ok;
alter table public.profiles add constraint profiles_profile_look_ok check (
  profile_look is null
  or (jsonb_typeof(profile_look) = 'object' and octet_length(profile_look::text) < 4096)
);

-- Visitors need all three to draw the page, as they need the bio and the song.
grant select (profile_layout, profile_look, song_autoplay) on public.profiles to anon, authenticated;
