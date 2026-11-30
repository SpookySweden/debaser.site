-- UP NEXT's thumbs (SPEC-up-next.md step 6, "Database" 1; Luke's OK, 2026-11-30: "Yes, add it (Recommended)").
--
-- What this adds, and nothing else. No existing table, rule or row is altered:
--   - up_next_ratings: one row per person per thing they thumbed: which one (its address or id), its format, title and
--     maker as shown, up or down, and when. No rating, no row. Owner only: only they can read, add, change or delete
--     their rows; nobody else, signed in or not; visitors (anon) have no grant and stream-room guests are shut out. At
--     most 2000 rows a person, the oldest going first. Deleted with the account. ERASE MY HISTORY is the owner's own
--     delete, through the delete rule.
-- Re-runnable: `if not exists`, `create or replace`, policies and the trigger dropped and recreated, grants revoked first.

create table if not exists public.up_next_ratings (
  person uuid not null references auth.users (id) on delete cascade,
  ref text not null,
  format text not null,
  title text not null default '',
  maker text not null default '',
  up boolean not null,
  rated_at timestamptz not null default now(),
  primary key (person, ref),
  constraint up_next_ratings_ref check (char_length(ref) between 1 and 2048),
  constraint up_next_ratings_format check (format in ('video', 'music', 'podcast', 'audiobook', 'book', 'audio')),
  constraint up_next_ratings_title check (char_length(title) <= 200),
  constraint up_next_ratings_maker check (char_length(maker) <= 100)
);

create index if not exists up_next_ratings_recent on public.up_next_ratings (person, rated_at desc);

alter table public.up_next_ratings enable row level security;

drop policy if exists "own ratings readable" on public.up_next_ratings;
create policy "own ratings readable" on public.up_next_ratings
  for select to authenticated using (person = auth.uid());

drop policy if exists "own ratings addable" on public.up_next_ratings;
create policy "own ratings addable" on public.up_next_ratings
  for insert to authenticated with check (person = auth.uid() and not (select public.is_guest()));

drop policy if exists "own ratings changeable" on public.up_next_ratings;
create policy "own ratings changeable" on public.up_next_ratings
  for update to authenticated using (person = auth.uid()) with check (person = auth.uid() and not (select public.is_guest()));

drop policy if exists "own ratings deletable" on public.up_next_ratings;
create policy "own ratings deletable" on public.up_next_ratings
  for delete to authenticated using (person = auth.uid());

drop policy if exists "guests stay out" on public.up_next_ratings;
create policy "guests stay out" on public.up_next_ratings as restrictive for select to authenticated using (not (select public.is_guest()));

revoke all on public.up_next_ratings from public, anon, authenticated;
grant select, insert, update, delete on public.up_next_ratings to authenticated;

-- The 2000-row cap: after a new row, the person's oldest past 2000 go. Runs as the person (their delete rule applies).
create or replace function public.up_next_ratings_cap()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  delete from public.up_next_ratings r
  where r.person = new.person
    and r.ref in (
      select o.ref from public.up_next_ratings o
      where o.person = new.person
      order by o.rated_at desc
      offset 2000
    );
  return null;
end;
$$;

drop trigger if exists up_next_ratings_cap on public.up_next_ratings;
create trigger up_next_ratings_cap after insert on public.up_next_ratings
  for each row execute function public.up_next_ratings_cap();
