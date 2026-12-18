-- Applied with Luke's OK, 2026-12-17: "Yes, add them".
-- BRING YOUR HISTORY (SPEC-bring-your-history.md, "Database" 1 to 3).
--
-- What this adds, and nothing else. No existing row is altered; one column is added to user_history_settings:
--   - user_visits: one line per thing a person brought in (YouTube watches, browser pages). Only they can read or delete it.
--     Rows are written by user_visits_add alone. Deleted with the account.
--   - user_site_rules: per person and site, FORGET (never taken again, its lines deleted) or DON'T LEARN.
--   - watch_later: one line per thing saved for later. Only its owner reads, adds, changes or deletes it. A line taken away
--     stays as an empty marker (removed_at), so reading YouTube's list again never brings it back.
--   - user_history_settings.learn_from_visits: the PRIVACY tab's LEARN FROM BROUGHT-IN HISTORY.
--   - one nightly job (pg_cron, 04:47): a Watch Later line finished 30 days ago becomes such a marker.
-- Stream-room guests and signed-out visitors are shut out of all of it.
-- Re-runnable: `if not exists`, `create or replace`, policies dropped and recreated, grants revoked first, the job unscheduled first.

create table if not exists public.user_visits (
  id bigint generated always as identity primary key,
  person uuid not null references auth.users (id) on delete cascade,
  source text not null,
  browser text not null default '',
  address text not null,
  address_key text generated always as (md5(address)) stored,
  site text not null,
  title text not null default '',
  maker text not null default '',
  visited_at timestamptz not null,
  day_only boolean not null default false,
  constraint user_visits_source check (source in ('youtube', 'youtube-music', 'browser')),
  constraint user_visits_browser check (char_length(browser) <= 60),
  constraint user_visits_address check (char_length(address) between 9 and 2000 and address ~ '^https?://'),
  constraint user_visits_site check (char_length(site) between 1 and 253),
  constraint user_visits_title check (char_length(title) <= 300),
  constraint user_visits_maker check (char_length(maker) <= 100)
);

create unique index if not exists user_visits_once on public.user_visits (person, address_key, visited_at);
create index if not exists user_visits_recent on public.user_visits (person, visited_at desc, id desc);
create index if not exists user_visits_site on public.user_visits (person, site);

create table if not exists public.user_site_rules (
  person uuid not null references auth.users (id) on delete cascade,
  site text not null,
  rule text not null,
  made_at timestamptz not null default now(),
  primary key (person, site),
  constraint user_site_rules_site check (char_length(site) between 1 and 253 and site ~ '^[a-z0-9.-]+$'),
  constraint user_site_rules_rule check (rule in ('forget', 'dont-learn'))
);

create table if not exists public.watch_later (
  person uuid not null references auth.users (id) on delete cascade,
  address text not null,
  source text not null,
  kind text not null default 'video',
  title text not null default '',
  maker text not null default '',
  picture text,
  length_seconds integer,
  added_at timestamptz not null default now(),
  place double precision,
  done_at timestamptz,
  gone_at timestamptz,
  removed_at timestamptz,
  primary key (person, address),
  constraint watch_later_address check (char_length(address) between 9 and 2000 and address ~ '^https://'),
  constraint watch_later_source check (char_length(source) between 1 and 40),
  constraint watch_later_kind check (kind in ('video', 'music', 'book', 'article', 'podcast', 'other')),
  constraint watch_later_title check (char_length(title) <= 300),
  constraint watch_later_maker check (char_length(maker) <= 100),
  constraint watch_later_picture check (picture is null or (char_length(picture) <= 600 and picture ~ '^https://')),
  constraint watch_later_length check (length_seconds is null or length_seconds between 1 and 360000)
);

create index if not exists watch_later_list on public.watch_later (person, added_at desc) where removed_at is null;

alter table public.user_history_settings add column if not exists learn_from_visits boolean not null default true;

alter table public.user_visits enable row level security;
alter table public.user_site_rules enable row level security;
alter table public.watch_later enable row level security;

drop policy if exists "own visits readable" on public.user_visits;
create policy "own visits readable" on public.user_visits for select to authenticated using (person = auth.uid());
drop policy if exists "own visits deletable" on public.user_visits;
create policy "own visits deletable" on public.user_visits for delete to authenticated using (person = auth.uid());
drop policy if exists "guests stay out" on public.user_visits;
create policy "guests stay out" on public.user_visits as restrictive for select to authenticated using (not (select public.is_guest()));

drop policy if exists "own site rules readable" on public.user_site_rules;
create policy "own site rules readable" on public.user_site_rules for select to authenticated using (person = auth.uid());
drop policy if exists "own site rules deletable" on public.user_site_rules;
create policy "own site rules deletable" on public.user_site_rules for delete to authenticated using (person = auth.uid());
drop policy if exists "guests stay out" on public.user_site_rules;
create policy "guests stay out" on public.user_site_rules as restrictive for select to authenticated using (not (select public.is_guest()));

drop policy if exists "own watch later" on public.watch_later;
create policy "own watch later" on public.watch_later for all to authenticated
  using (person = auth.uid()) with check (person = auth.uid());
drop policy if exists "guests stay out" on public.watch_later;
create policy "guests stay out" on public.watch_later as restrictive for all to authenticated
  using (not (select public.is_guest())) with check (not (select public.is_guest()));

revoke all on public.user_visits, public.user_site_rules, public.watch_later from public, anon, authenticated;
grant select, delete on public.user_visits to authenticated;
grant select, delete on public.user_site_rules to authenticated;
grant select, insert, update, delete on public.watch_later to authenticated;

-- An address as it may be kept: no name or password in it, no `#` part, and no `?` parts that carry keys or sign-in codes.
-- Null for anything that is not a public website (this computer, the home network, a bare number, a name with no dot).
create or replace function public.visit_address(p_address text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := split_part(coalesce(p_address, ''), '#', 1);
  h text;
  q text;
  kept text;
begin
  if char_length(v) not between 9 and 8000 or v !~ '^https?://[^/?@\s]+([/?]|$)' then return null; end if;
  h := lower(substring(v from '^https?://([^/:?]+)'));
  if h is null or h !~ '^[a-z0-9-]+(\.[a-z0-9-]+)+$' or h ~ '^[0-9.]+$' or h ~ '\.(local|lan|home|internal|localhost|test|arpa|ts\.net)$' then return null; end if;
  if position('?' in v) > 0 then
    q := substring(v from position('?' in v) + 1);
    select string_agg(part, '&' order by n) into kept
    from unnest(string_to_array(q, '&')) with ordinality as p(part, n)
    where part <> '' and split_part(lower(part), '=', 1) !~ '(token|code|key|secret|session|sid|auth|sig|pass|pwd|otp|ticket|state|nonce|credential|email|phone|jwt|saml)';
    v := split_part(v, '?', 1) || case when kept is null then '' else '?' || kept end;
  end if;
  if char_length(v) > 2000 then v := split_part(v, '?', 1); end if;
  return case when char_length(v) <= 2000 then v end;
end;
$$;

create or replace function public.user_visits_add(p_lines jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  line jsonb;
  v_address text;
  v_site text;
  v_at timestamptz;
  v_day boolean;
  held bigint;
  put integer;
  added integer := 0;
  had integer := 0;
  refused integer := 0;
begin
  if me is null or public.is_guest() then raise exception 'sign in first' using errcode = '28000'; end if;
  if public.history_paused() then raise exception 'history is paused' using errcode = '55000'; end if;
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) > 1000 then raise exception 'at most 1000 lines' using errcode = '22023'; end if;
  -- One import of a person at a time, so the same line from two tabs cannot pass the checks below together.
  perform pg_advisory_xact_lock(hashtextextended('user_visits:' || me::text, 0));
  select count(*) into held from public.user_visits v where v.person = me;

  for line in select value from jsonb_array_elements(p_lines) loop
    v_address := case when jsonb_typeof(line) = 'object' then public.visit_address(line ->> 'address') end;
    if v_address is null or coalesce(line ->> 'source', '') not in ('youtube', 'youtube-music', 'browser')
       or coalesce(jsonb_typeof(line -> 'at'), '') <> 'number' then
      refused := refused + 1; continue;
    end if;
    begin
      v_at := to_timestamp((line ->> 'at')::double precision / 1000);
    exception when others then
      refused := refused + 1; continue;
    end;
    if v_at < timestamptz '2000-01-01' or v_at > now() + interval '1 day' then refused := refused + 1; continue; end if;
    v_day := coalesce(line -> 'dayOnly' = 'true'::jsonb, false);
    v_site := regexp_replace(lower(substring(v_address from '^https?://([^/:?]+)')), '^www\.', '');
    if exists (select 1 from public.user_site_rules r where r.person = me and r.rule = 'forget' and (v_site = r.site or right(v_site, char_length(r.site) + 1) = '.' || r.site)) then
      refused := refused + 1; continue;
    end if;
    -- A line known only by its day is the same as any line of that address on that day; one with its time takes its place.
    if v_day then
      if exists (select 1 from public.user_visits v where v.person = me and v.address_key = md5(v_address) and v.visited_at >= date_trunc('day', v_at, 'UTC') and v.visited_at < date_trunc('day', v_at, 'UTC') + interval '1 day') then
        had := had + 1; continue;
      end if;
    else
      delete from public.user_visits v where v.person = me and v.address_key = md5(v_address) and v.day_only
        and v.visited_at >= date_trunc('day', v_at, 'UTC') and v.visited_at < date_trunc('day', v_at, 'UTC') + interval '1 day';
    end if;
    if held + added >= 500000 then raise exception 'history is full' using errcode = '54000'; end if;

    insert into public.user_visits (person, source, browser, address, site, title, maker, visited_at, day_only)
    values (me, line ->> 'source', left(coalesce(line ->> 'browser', ''), 60), v_address, v_site,
      left(regexp_replace(coalesce(line ->> 'title', ''), '\s+', ' ', 'g'), 300),
      left(regexp_replace(coalesce(line ->> 'maker', ''), '\s+', ' ', 'g'), 100), v_at, v_day)
    on conflict (person, address_key, visited_at) do nothing;
    get diagnostics put = row_count;
    if put = 1 then added := added + 1; else had := had + 1; end if;
  end loop;
  return jsonb_build_object('added', added, 'had', had, 'refused', refused);
end;
$$;

-- FORGET THIS SITE (its lines go, and it is never taken again) and DON'T LEARN FROM THIS SITE. Returns how many lines went.
create or replace function public.user_site_rule_set(p_site text, p_rule text)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  v_site text := regexp_replace(lower(trim(coalesce(p_site, ''))), '^www\.', '');
  went integer := 0;
begin
  if me is null or public.is_guest() then raise exception 'sign in first' using errcode = '28000'; end if;
  if v_site !~ '^[a-z0-9-]+(\.[a-z0-9-]+)+$' or coalesce(p_rule, '') not in ('forget', 'dont-learn') then raise exception 'not a site or a rule' using errcode = '22023'; end if;
  if (select count(*) from public.user_site_rules r where r.person = me) >= 2000 then raise exception 'at most 2000 sites' using errcode = '54000'; end if;
  insert into public.user_site_rules (person, site, rule) values (me, v_site, p_rule)
  on conflict (person, site) do update set rule = excluded.rule, made_at = now();
  if p_rule = 'forget' then
    delete from public.user_visits v where v.person = me and (v.site = v_site or right(v.site, char_length(v_site) + 1) = '.' || v_site);
    get diagnostics went = row_count;
  end if;
  return went;
end;
$$;

-- At most 10,000 saved things each.
create or replace function public.watch_later_cap()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select count(*) from public.watch_later w where w.person = new.person) >= 10000 then
    raise exception 'watch later is full' using errcode = '54000';
  end if;
  return new;
end;
$$;

drop trigger if exists watch_later_cap on public.watch_later;
create trigger watch_later_cap before insert on public.watch_later for each row execute function public.watch_later_cap();

revoke all on function public.visit_address(text) from public, anon, authenticated;
revoke all on function public.user_visits_add(jsonb) from public, anon, authenticated;
revoke all on function public.user_site_rule_set(text, text) from public, anon, authenticated;
revoke all on function public.watch_later_cap() from public, anon, authenticated;
grant execute on function public.user_visits_add(jsonb) to authenticated;
grant execute on function public.user_site_rule_set(text, text) to authenticated;

create extension if not exists pg_cron with schema pg_catalog;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'watch-later-done') then
    perform cron.unschedule('watch-later-done');
  end if;
end;
$$;

select cron.schedule(
  'watch-later-done',
  '47 4 * * *',
  $job$ update public.watch_later set removed_at = now(), title = '', maker = '', picture = null where removed_at is null and done_at < now() - interval '30 days' $job$
);
