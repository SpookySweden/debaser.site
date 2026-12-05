-- Phone pings (SPEC-android-app.md, Luke's Q9 "Site's own web pings"; his database OK, 2026-12-05: "Yes, with @block65
-- (Recommended)", for exactly the plan in the ANDROID notes, "The database part, in plain English").
--
-- What this adds. Nothing existing is deleted or changed:
--   1. push_subscriptions: the phones (strictly, browsers) that turned PING THIS PHONE on. One row a phone. A member sees
--      and removes only their own rows; nobody edits one in place; a phone is added only through push_subscribe below
--      (which refuses guests). Deleting an account deletes its rows.
--   2. A lock for the ping route, made here at random inside the database's vault (the weekly email's pattern,
--      20261120110000_notifications_weekly_email.sql): no person types it and it is in no file. The site never keeps it:
--      the triggers send it to the site, the site hands it back, and the database checks it.
--   3. notify_push_payload(lock, source, id): for the site, which phones to ping for one new bell line or message, and
--      what the ping says (the kind, who, up to 100 characters, where it opens). No email address, no password, no
--      private room's secret.
--   4. notify_push_done(lock, ok, gone): records the phones a ping reached and removes the ones the push service says are
--      gone (the phone uninstalled or revoked it).
--   5. Two triggers, after a new bell line (forum_notifications) and after a new message (comms_messages, to the
--      conversation's other members, never its writer): when somebody told has a phone on, the database calls
--      https://debaser.site/api/notify/push with the line's id and the lock (pg_net). It never blocks or slows the post:
--      if pg_net or the site fails, the post still goes in and only the ping is missed. A bell kind the member switched
--      off never becomes a row (the existing insert trigger), so it is never pinged. A game event line in a
--      conversation (invite, answer, cancel) is not pinged: its invitation already has its own bell line.
--
-- Re-runnable: the table and index if missing, policies dropped and recreated by name, the secret only if missing,
-- functions replaced, triggers dropped and recreated by name.

-- 1. The phones ----------------------------------------------------------------------------------------------------------

create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- The phone's mailbox at its push service (Google's, Apple's, Mozilla's). Unique: one phone is one row.
  endpoint text not null unique check (endpoint like 'https://%' and length(endpoint) <= 1000),
  -- The phone's two public lock codes: the ping is locked with them so only that phone can read it. Not our secrets.
  p256dh text not null check (length(p256dh) between 40 and 200),
  auth text not null check (length(auth) between 8 and 100),
  -- A short name the phone gives itself ("Android · Chrome").
  device_label text not null default '' check (length(device_label) <= 60),
  created_at timestamptz not null default now(),
  -- When a ping last got through.
  last_ok_at timestamptz
);

create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "own phones readable" on public.push_subscriptions;
create policy "own phones readable" on public.push_subscriptions
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "own phones removable" on public.push_subscriptions;
create policy "own phones removable" on public.push_subscriptions
  for delete to authenticated using (user_id = (select auth.uid()));

-- No insert policy (push_subscribe adds) and no update policy (turn it off and on again instead).
revoke all on table public.push_subscriptions from anon, authenticated;
grant select, delete on table public.push_subscriptions to authenticated;

-- Adds this phone for the member signed in. The same phone signed in before as somebody else (a shared phone) loses that
-- row first: the endpoint is the phone's own, so holding it is the proof. At most ten phones a member: the oldest goes.
create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_label text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  host text;
begin
  if me is null or public.is_guest() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_endpoint is null or p_endpoint not like 'https://%' or length(p_endpoint) > 1000
     or p_p256dh is null or length(p_p256dh) not between 40 and 200
     or p_auth is null or length(p_auth) not between 8 and 100 then
    raise exception 'not a phone' using errcode = '22023';
  end if;
  -- Only a real push service's address (Google's, Mozilla's, Apple's, Microsoft's), so nobody can make the site send
  -- requests somewhere else by saving another address as a "phone". app/lib/push/endpoint.ts keeps the same list.
  host := lower(substring(p_endpoint from '^https://([^/:?#]+)'));
  if host is null or not (
    host in ('fcm.googleapis.com', 'android.googleapis.com', 'updates.push.services.mozilla.com')
    or host like '%.push.apple.com'
    or host like '%.notify.windows.com'
  ) then
    raise exception 'not a phone' using errcode = '22023';
  end if;

  delete from public.push_subscriptions where endpoint = p_endpoint;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, device_label)
  values (me, p_endpoint, p_p256dh, p_auth, left(coalesce(p_label, ''), 60));

  delete from public.push_subscriptions
  where user_id = me
    and id not in (select s.id from public.push_subscriptions s where s.user_id = me order by s.created_at desc, s.id desc limit 10);
end;
$$;

revoke all on function public.push_subscribe(text, text, text, text) from public, anon, authenticated;
grant execute on function public.push_subscribe(text, text, text, text) to authenticated;

-- 2. The lock ------------------------------------------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'notify_push_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'notify_push_secret', 'Phone pings lock');
  end if;
end;
$$;

create or replace function public.notify_push_lock_ok(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(length(p_secret) >= 32, false)
    and exists (
      select 1
      from vault.decrypted_secrets s
      where s.name = 'notify_push_secret'
        and extensions.digest(s.decrypted_secret, 'sha256') = extensions.digest(p_secret, 'sha256')
    );
$$;

revoke all on function public.notify_push_lock_ok(text) from public, anon, authenticated;

-- 3. Who to ping, and what it says -------------------------------------------------------------------------------------

create or replace function public.notify_push_payload(p_secret text, p_source text, p_id uuid)
returns table (
  endpoint text, p256dh text, auth text, kind text, actor_name text, words text, place text,
  thread_id uuid, invite_id uuid, recommendation_id uuid, room_id uuid, href text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.notify_push_lock_ok(p_secret) or p_id is null then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  if p_source = 'bell' then
    return query
      select s.endpoint, s.p256dh, s.auth, n.kind, left(n.actor_name, 60),
             left(coalesce(nullif(n.body, ''), n.thread_title), 100), left(n.thread_title, 80),
             n.thread_id, n.invite_id, n.recommendation_id, n.room_id, n.href
      from public.forum_notifications n
      join public.push_subscriptions s on s.user_id = n.user_id
      where n.id = p_id
      limit 20;
  elsif p_source = 'message' then
    return query
      with m as (
        select cm.thread_id, cm.author_id, cm.author_name, cm.body, t.kind as thread_kind, t.name as thread_name,
               t.participant_a, t.participant_b
        from public.comms_messages cm
        join public.comms_threads t on t.id = cm.thread_id
        where cm.id = p_id and cm.event_kind is null
      ),
      told as (
        select mb.user_id from m join public.comms_members mb on mb.thread_id = m.thread_id
        union
        select m.participant_a from m where m.participant_a is not null
        union
        select m.participant_b from m where m.participant_b is not null
      )
      select s.endpoint, s.p256dh, s.auth, 'message'::text, left(m.author_name, 60), left(m.body, 100),
             case when m.thread_kind = 'group' then left(m.thread_name, 80) else ''::text end,
             null::uuid, null::uuid, null::uuid, null::uuid, null::text
      from m
      join told on told.user_id <> m.author_id
      join public.push_subscriptions s on s.user_id = told.user_id
      limit 50;
  end if;
end;
$$;

revoke all on function public.notify_push_payload(text, text, uuid) from public, anon, authenticated;
grant execute on function public.notify_push_payload(text, text, uuid) to anon, authenticated;

-- 4. What got through ------------------------------------------------------------------------------------------------

create or replace function public.notify_push_done(p_secret text, p_ok text[], p_gone text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.notify_push_lock_ok(p_secret) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.push_subscriptions set last_ok_at = now() where endpoint = any (coalesce(p_ok, '{}'));
  delete from public.push_subscriptions where endpoint = any (coalesce(p_gone, '{}'));
end;
$$;

revoke all on function public.notify_push_done(text, text[], text[]) from public, anon, authenticated;
grant execute on function public.notify_push_done(text, text[], text[]) to anon, authenticated;

-- 5. Tell the site -----------------------------------------------------------------------------------------------------

create extension if not exists pg_net with schema extensions;

-- One call to the site. Never raises: a ping that cannot be asked for is a missed ping, never a lost post.
create or replace function public.notify_push_call(p_source text, p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://debaser.site/api/notify/push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-notify-push-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'notify_push_secret' limit 1)
    ),
    body := jsonb_build_object('source', p_source, 'id', p_id),
    timeout_milliseconds := 10000
  );
exception when others then
  null;
end;
$$;

revoke all on function public.notify_push_call(text, uuid) from public, anon, authenticated;

create or replace function public.notify_push_bell()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.push_subscriptions s where s.user_id = new.user_id) then
    perform public.notify_push_call('bell', new.id);
  end if;
  return null;
exception when others then
  return null;
end;
$$;

revoke all on function public.notify_push_bell() from public, anon, authenticated;

create or replace function public.notify_push_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.event_kind is null and exists (
    select 1
    from public.push_subscriptions s
    where s.user_id <> new.author_id
      and (
        s.user_id in (select mb.user_id from public.comms_members mb where mb.thread_id = new.thread_id)
        or s.user_id in (
          select x from public.comms_threads t, lateral (values (t.participant_a), (t.participant_b)) v(x)
          where t.id = new.thread_id and x is not null
        )
      )
  ) then
    perform public.notify_push_call('message', new.id);
  end if;
  return null;
exception when others then
  return null;
end;
$$;

revoke all on function public.notify_push_message() from public, anon, authenticated;

drop trigger if exists notify_push_bell on public.forum_notifications;
create trigger notify_push_bell
  after insert on public.forum_notifications
  for each row execute function public.notify_push_bell();

drop trigger if exists notify_push_message on public.comms_messages;
create trigger notify_push_message
  after insert on public.comms_messages
  for each row execute function public.notify_push_message();

-- Check it landed (run on their own afterwards):
--   select tgname from pg_trigger where tgname like 'notify_push_%' order by 1;
--   select proname from pg_proc where proname like 'notify_push_%' or proname = 'push_subscribe' order by 1;
--   select count(*) from public.push_subscriptions;
