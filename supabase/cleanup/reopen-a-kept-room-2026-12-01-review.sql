-- Read-only. The review for reopen-a-kept-room-2026-12-01.sql (Luke, 2026-12-01: "Yes, reopen it (Recommended)"):
-- TEST ACCOUNT A's kept room 8853d917 (Luke, 2026-11-15: "Keep A's room"), which QUICK's GO LIVE probe ended at
-- 2026-12-01 02:28:18Z. Ending a room writes only is_playing = false and ended_at (supabase-watch-repository.ts endRoom);
-- members, crowns, queue and links are not touched by it. A person may have only one OPEN main room
-- (watch_rooms_one_music_room), so open_main_rooms_of_a must read 0 before it is reopened.
select
  r.id, r.origin, r.privacy, r.is_public, r.is_playing, r.started_at, r.updated_at, r.ended_at, r.current_entry_id,
  r.position_seconds, coalesce(r.name, '') as title,
  (select p.display_name from public.profiles p where p.id = r.host_id) as host,
  (select p.display_name from public.profiles p where p.id = r.original_host_id) as original_host,
  (select count(*) from public.watch_members m where m.room_id = r.id) as members,
  (select count(*) from public.watch_members m where m.room_id = r.id and m.removed_at is not null) as members_removed,
  (select count(*) from public.watch_crowns c where c.room_id = r.id) as crowns,
  (select count(*) from public.watch_queue q where q.room_id = r.id) as queue,
  (select count(*) from public.watch_room_links l where l.room_id = r.id) as links,
  (select count(*) from public.watch_rooms o
     where o.origin = 'music' and o.ended_at is null and o.original_host_id = r.original_host_id) as open_main_rooms_of_a,
  (select count(*) from public.watch_rooms) as rooms_in_all,
  (select count(*) from public.watch_rooms where ended_at is null) as open_rooms_in_all
from public.watch_rooms r
where r.id = '8853d917-ab5e-4b7d-9df2-fbb77d93fee7';
