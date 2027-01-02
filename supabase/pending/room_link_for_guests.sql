-- NOT RUN, and kept outside supabase/migrations on purpose: `npm run db:push` applies everything in that folder.
-- After the owner's own typed OK, move it there under a fresh timestamp (`npm run db:new -- room_link_for_guests`).
--
-- A room's own link (`/forum?join=<secret>`) lets a guest in too, and wrong links are counted.
--   1. `watch_link_tries`: how many wrong links somebody has tried lately. Nobody can read or write it from the site.
--   2. `watch_join_link`: takes a guest as it takes an account; ten wrong links in ten minutes shut it to that person for ten minutes.
--      Everything else in it is as it was: banned, removed and blocked people are refused, and the secret opens its one room.
--   3. `guest_request_gate`: names that one function among what a guest may ask.
-- Inside, a guest has what guests have in any room they belong to. No row that is there is changed.
-- It can be run twice. It stops, changing nothing, if a function it replaces is not the one it was written against.
-- Taken back by: room_link_for_guests_undo.sql. Tried by: Temp/db/room-link.sh, on a throwaway database.
begin;

do $guard$
begin
  if (select md5(replace(p.prosrc, chr(13), '')) from pg_proc p where p.oid = 'public.guest_request_gate()'::regprocedure) not in ('a262ae65617faf451fc0282440c0109a', '688ccf20d882bdc3bc4dda7ee1f38428')
    or (select md5(replace(p.prosrc, chr(13), '')) from pg_proc p where p.oid = 'public.watch_join_link(text)'::regprocedure) not in ('5778cba24a1cf6bc6180700b4c367671', 'cbb2f6f3ebcabdca724b47c2d388ae00') then
    raise exception 'not run: a function this replaces has changed since it was written';
  end if;
end;
$guard$;

create table if not exists public.watch_link_tries (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  tries integer not null default 0,
  window_started_at timestamptz not null default now(),
  locked_until timestamptz
);
alter table public.watch_link_tries enable row level security;
revoke all on public.watch_link_tries from public, anon, authenticated;
drop policy if exists "guests stay out" on public.watch_link_tries;
create policy "guests stay out" on public.watch_link_tries as restrictive for select to authenticated using (not (select public.is_guest()));

create or replace function public.watch_join_link(link text)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  caller uuid := auth.uid();
  joined_room uuid;
  caller_label text;
  attempt public.watch_link_tries%rowtype;
begin
  if caller is null or public.is_banned() then return null; end if;
  if link is null or char_length(link) not between 32 and 64 then return null; end if;

  -- Ten links in ten minutes that open nothing, and the next ten minutes answer nothing. Held until this answer is written, so tries
  -- sent at once are counted one by one.
  insert into public.watch_link_tries (user_id) values (caller) on conflict (user_id) do nothing;
  select * into attempt from public.watch_link_tries a where a.user_id = caller for update;
  if attempt.locked_until is not null and attempt.locked_until > now() then return null; end if;

  select l.room_id into joined_room
    from public.watch_room_links l join public.watch_rooms r on r.id = l.room_id
   where l.token = link and r.origin = 'music' and r.ended_at is null;
  if joined_room is null then
    if attempt.locked_until is not null or attempt.window_started_at < now() - interval '10 minutes' then
      attempt.tries := 0;
      attempt.window_started_at := now();
    end if;
    update public.watch_link_tries a
       set tries = attempt.tries + 1, window_started_at = attempt.window_started_at,
           locked_until = case when attempt.tries + 1 >= 10 then now() + interval '10 minutes' end
     where a.user_id = caller;
    return null;
  end if;
  delete from public.watch_link_tries a where a.user_id = caller;

  if exists (select 1 from public.watch_members m where m.room_id = joined_room and m.user_id = caller and m.removed_at is not null) then
    return null;
  end if;
  -- BLOCK: the host has blocked the caller.
  if exists (select 1 from public.watch_rooms r join public.blocks b on b.blocker = r.host_id and b.blocked = caller where r.id = joined_room) then
    return null;
  end if;

  select coalesce(nullif(p.display_name, ''), 'Unknown') into caller_label from public.profiles p where p.id = caller;
  insert into public.watch_members (room_id, user_id, label) values (joined_room, caller, coalesce(caller_label, 'Unknown'))
  on conflict (room_id, user_id) do nothing;
  return joined_room;
end;
$function$;

create or replace function public.guest_request_gate()
returns void
language plpgsql
set search_path = ''
as $$
declare
  place text;
  method text;
begin
  if not public.is_guest() then return; end if;

  place := coalesce(current_setting('request.path', true), '');
  method := upper(coalesce(current_setting('request.method', true), ''));

  if place in (
    '/rpc/watch_room_door', '/rpc/watch_join', '/rpc/watch_room_outline', '/rpc/watch_private_rooms', '/rpc/stream_record_outline',
    '/rpc/private_stream_folds', '/rpc/watch_now', '/rpc/watch_close_stale', '/rpc/guest_self', '/rpc/guest_set_name', '/rpc/watch_join_link'
  ) then
    return;
  end if;
  if method in ('GET', 'HEAD') and place in (
    '/watch_rooms', '/watch_messages', '/watch_queue', '/watch_crowns', '/watch_members', '/room_canvases', '/room_canvas_inputs', '/room_canvas_snapshots'
  ) then
    return;
  end if;
  if method = 'POST' and place in ('/watch_messages', '/room_canvas_inputs', '/room_canvases') then return; end if;

  raise exception 'guests cannot do that' using errcode = '42501';
end;
$$;

commit;
notify pgrst, 'reload schema';
