-- Takes room_link_for_guests.sql back: both functions are, letter for letter, the ones from 20261120090000_moderation.sql and
-- 20261106204241_guests_can_draw.sql again, and the count of wrong links goes. Guests who came in by a link stay in that room until its
-- owner presses REMOVE. NOT RUN. It can be run twice, and stops, changing nothing, if a function is neither of the two it knows.
begin;

do $guard$
begin
  if (select md5(replace(p.prosrc, chr(13), '')) from pg_proc p where p.oid = 'public.guest_request_gate()'::regprocedure) not in ('a262ae65617faf451fc0282440c0109a', '688ccf20d882bdc3bc4dda7ee1f38428')
    or (select md5(replace(p.prosrc, chr(13), '')) from pg_proc p where p.oid = 'public.watch_join_link(text)'::regprocedure) not in ('5778cba24a1cf6bc6180700b4c367671', 'cbb2f6f3ebcabdca724b47c2d388ae00') then
    raise exception 'not run: a function this replaces has changed since it was written';
  end if;
end;
$guard$;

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
begin
  if caller is null or public.is_banned() or public.is_guest() then return null; end if;
  if link is null or char_length(link) not between 32 and 64 then return null; end if;

  select l.room_id into joined_room
    from public.watch_room_links l join public.watch_rooms r on r.id = l.room_id
   where l.token = link and r.origin = 'music' and r.ended_at is null;
  if joined_room is null then return null; end if;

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
    '/rpc/private_stream_folds', '/rpc/watch_now', '/rpc/watch_close_stale', '/rpc/guest_self', '/rpc/guest_set_name'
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

drop table if exists public.watch_link_tries;

commit;
notify pgrst, 'reload schema';
