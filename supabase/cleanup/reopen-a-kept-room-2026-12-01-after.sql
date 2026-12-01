-- Read-only. After reopen-a-kept-room-2026-12-01.sql: the room row (ended_at null, the rest as listed but updated_at),
-- rooms 37, open rooms 7, and the room guard on again (watch_rooms_guard tgenabled = 'O').
select
  r.id, r.origin, r.privacy, r.is_public, r.is_playing, r.started_at, r.updated_at, r.ended_at, r.current_entry_id,
  r.position_seconds, coalesce(r.name, '') as title,
  (select p.display_name from public.profiles p where p.id = r.host_id) as host,
  (select count(*) from public.watch_members m where m.room_id = r.id) as members,
  (select count(*) from public.watch_members m where m.room_id = r.id and m.removed_at is not null) as members_removed,
  (select count(*) from public.watch_crowns c where c.room_id = r.id) as crowns,
  (select count(*) from public.watch_queue q where q.room_id = r.id) as queue,
  (select count(*) from public.watch_room_links l where l.room_id = r.id) as links,
  (select count(*) from public.watch_rooms) as rooms_in_all,
  (select count(*) from public.watch_rooms where ended_at is null) as open_rooms_in_all,
  (select string_agg(t.tgname || '=' || t.tgenabled::text, ', ' order by t.tgname)
     from pg_trigger t where t.tgrelid = 'public.watch_rooms'::regclass and not t.tgisinternal) as triggers
from public.watch_rooms r
where r.id = '8853d917-ab5e-4b7d-9df2-fbb77d93fee7';
