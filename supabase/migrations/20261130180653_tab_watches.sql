-- UP NEXT step 8: media played in ordinary tabs (SPEC-up-next.md, "Database" 3; Luke's OK, 2026-11-30, in the box: "Build both
-- (Recommended)", the option reading "Step 8 makes one new table (one line per thing played 30 s or more on media sites: address,
-- title, seconds; only you can read it; 90 days, cleared by ERASE MY HISTORY)").
--
-- What this adds, and nothing else. No existing table, rule or row is altered:
--   - tab_watches: one row per person per thing played in an ordinary tab of their browser, noted by the DEBASER extension only
--     while its own switch is on (off for everybody until pressed): its address, the page's title, which media site, seconds
--     played in all and its length, first and last time. Owner only: only they can read or delete their rows; nobody else,
--     signed in or not; visitors (anon) have no grant and stream-room guests are shut out. Deleted with the account.
--   - tab_watches_note(lines): the one way rows are written, by the person's own browser on debaser.site. Signed in, not a
--     guest, history not paused. Every value is checked: an address must be https on one of the media sites (YouTube, the
--     Internet Archive, Vimeo, Bandcamp, Twitch, SoundCloud, the PeerTube servers the site reads); 30 seconds or more; at most
--     200 lines a call. The same address again adds its seconds. Each write takes away the person's rows past 90 days and
--     past 2000 (the oldest go).
--   - one nightly job (pg_cron, 04:41) deleting everybody's rows untouched for 90 days.
-- ERASE MY HISTORY and CLEAR are the owner's own delete, through the delete rule.
-- Re-runnable: `if not exists`, `create or replace`, policies dropped and recreated, grants revoked first, the job unscheduled by
-- name before it is scheduled.

create table if not exists public.tab_watches (
  person uuid not null references auth.users (id) on delete cascade,
  address text not null,
  title text not null default '',
  site text not null,
  seconds integer not null,
  length_seconds integer,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  primary key (person, address),
  constraint tab_watches_address check (char_length(address) between 9 and 2000 and address ~ '^https://'),
  constraint tab_watches_title check (char_length(title) <= 300),
  constraint tab_watches_site check (site in ('youtube', 'archive', 'vimeo', 'bandcamp', 'twitch', 'soundcloud', 'peertube')),
  constraint tab_watches_seconds check (seconds between 30 and 10000000),
  constraint tab_watches_length check (length_seconds is null or length_seconds between 1 and 360000)
);

create index if not exists tab_watches_recent on public.tab_watches (person, last_at desc);
create index if not exists tab_watches_old on public.tab_watches (last_at);

alter table public.tab_watches enable row level security;

drop policy if exists "own tab watches readable" on public.tab_watches;
create policy "own tab watches readable" on public.tab_watches
  for select to authenticated using (person = auth.uid());

drop policy if exists "own tab watches deletable" on public.tab_watches;
create policy "own tab watches deletable" on public.tab_watches
  for delete to authenticated using (person = auth.uid());

drop policy if exists "guests stay out" on public.tab_watches;
create policy "guests stay out" on public.tab_watches as restrictive for select to authenticated using (not (select public.is_guest()));

-- Read and delete only: rows are written by tab_watches_note alone.
revoke all on public.tab_watches from public, anon, authenticated;
grant select, delete on public.tab_watches to authenticated;

-- Which media site an https address is on, or null for any other site.
create or replace function public.tab_watch_site(p_address text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when h ~ '(^|\.)(youtube\.com|youtu\.be)$' then 'youtube'
    when h ~ '(^|\.)archive\.org$' then 'archive'
    when h ~ '(^|\.)vimeo\.com$' then 'vimeo'
    when h ~ '(^|\.)bandcamp\.com$' then 'bandcamp'
    when h ~ '(^|\.)twitch\.tv$' then 'twitch'
    when h ~ '(^|\.)soundcloud\.com$' then 'soundcloud'
    when h in ('video.blender.org', 'framatube.org', 'tilvids.com') then 'peertube'
  end
  from (select lower(substring(p_address from '^https://([^/:?#@]+)(?::443)?(?:[/?#]|$)')) as h) as host;
$$;

create or replace function public.tab_watches_note(p_lines jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  line jsonb;
  v_address text;
  v_site text;
  v_seconds integer;
  v_length integer;
  v_first timestamptz;
  v_last timestamptz;
  saved integer := 0;
begin
  if me is null or public.is_guest() then raise exception 'sign in first' using errcode = '28000'; end if;
  if public.history_paused() then raise exception 'history is paused' using errcode = '55000'; end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines) > 200 then raise exception 'at most 200 lines' using errcode = '22023'; end if;

  for line in select value from jsonb_array_elements(p_lines) loop
    if jsonb_typeof(line) <> 'object' then continue; end if;
    v_address := line ->> 'address';
    if v_address is null or char_length(v_address) not between 9 and 2000 then continue; end if;
    v_site := public.tab_watch_site(v_address);
    if v_site is null then continue; end if;
    if coalesce(jsonb_typeof(line -> 'seconds'), '') <> 'number' or coalesce(jsonb_typeof(line -> 'length'), 'null') not in ('number', 'null') then continue; end if;
    v_seconds := least(floor((line ->> 'seconds')::numeric), 86400)::integer;
    if v_seconds < 30 then continue; end if;
    v_length := floor((line ->> 'length')::numeric)::integer;
    if v_length is not null and (v_length < 1 or v_length > 360000) then v_length := null; end if;
    -- Times come as milliseconds (the page hands the extension's on), or as a written time; anything else is now.
    begin
      v_first := case when jsonb_typeof(line -> 'first') = 'number' then to_timestamp((line ->> 'first')::double precision / 1000) else (line ->> 'first')::timestamptz end;
      v_last := case when jsonb_typeof(line -> 'last') = 'number' then to_timestamp((line ->> 'last')::double precision / 1000) else (line ->> 'last')::timestamptz end;
    exception when others then
      v_first := now();
      v_last := now();
    end;
    v_first := least(now(), greatest(now() - interval '90 days', coalesce(v_first, now())));
    v_last := least(now(), greatest(v_first, coalesce(v_last, now())));

    insert into public.tab_watches as t (person, address, title, site, seconds, length_seconds, first_at, last_at)
    values (me, v_address, left(regexp_replace(coalesce(line ->> 'title', ''), '\s+', ' ', 'g'), 300), v_site, v_seconds, v_length, v_first, v_last)
    on conflict (person, address) do update set
      title = case when excluded.title <> '' then excluded.title else t.title end,
      seconds = least(t.seconds + excluded.seconds, 10000000),
      length_seconds = coalesce(excluded.length_seconds, t.length_seconds),
      first_at = least(t.first_at, excluded.first_at),
      last_at = greatest(t.last_at, excluded.last_at);
    saved := saved + 1;
  end loop;

  delete from public.tab_watches w where w.person = me and w.last_at < now() - interval '90 days';
  delete from public.tab_watches w
  where w.person = me
    and w.address in (select o.address from public.tab_watches o where o.person = me order by o.last_at desc offset 2000);
  return saved;
end;
$$;

revoke all on function public.tab_watch_site(text) from public, anon, authenticated;
revoke all on function public.tab_watches_note(jsonb) from public, anon, authenticated;
grant execute on function public.tab_watches_note(jsonb) to authenticated;

-- Everybody's rows untouched for 90 days, every night.
create extension if not exists pg_cron with schema pg_catalog;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'tab-watches-forget') then
    perform cron.unschedule('tab-watches-forget');
  end if;
end;
$$;

select cron.schedule(
  'tab-watches-forget',
  '41 4 * * *',
  $job$ delete from public.tab_watches where last_at < now() - interval '90 days' $job$
);
