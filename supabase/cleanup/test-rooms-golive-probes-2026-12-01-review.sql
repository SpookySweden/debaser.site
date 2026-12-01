-- Read-only. The review for test-rooms-golive-probes-2026-12-01.sql (card R1201-05; Luke, 2026-12-01: "Yes, list then
-- delete"): every room (the probes' own rooms are origin 'music') hosted by the hidden TEST ACCOUNT A that is ended and not public, and either one of the ids
-- QUICK's GO LIVE probes (R1130-42) named or started since 2026-11-30 23:00Z, with each room's dependent rows per table.
-- on_list = named by the coordinator's scope; anything else that fits is "extra" and is not deleted without a new go.
with a as (
  select id from public.profiles where is_hidden and display_name = 'TEST ACCOUNT A'
),
listed(id) as (
  values ('8853d917-ab5e-4b7d-9df2-fbb77d93fee7'::uuid), ('8f8a7598-7536-4807-bd67-ec87f3da32f2'::uuid),
         ('3d3ff5c6-67e2-49da-a369-4b2b9156fce5'::uuid), ('19752d02-e5fa-437d-aa9d-f986366e2087'::uuid)
),
rooms as (
  select r.*, exists (select 1 from listed l where l.id = r.id) as on_list
  from public.watch_rooms r
  where r.id in (select id from listed)
     or (r.host_id in (select id from a) and r.started_at >= '2026-11-30 23:00:00+00')
)
select
  r.id, r.on_list, r.origin, coalesce(r.name, '') as title, r.started_at as made, r.ended_at as ended, r.is_public, r.privacy,
  (select p.display_name from public.profiles p where p.id = r.host_id) as host,
  (select p.is_hidden from public.profiles p where p.id = r.host_id) as host_hidden,
  r.original_host_label,
  (select count(*) from public.watch_queue q where q.room_id = r.id) as queue,
  (select count(*) from public.watch_members m where m.room_id = r.id) as members,
  (select count(*) from public.watch_messages w where w.room_id = r.id) as chat,
  (select count(*) from public.watch_crowns c where c.room_id = r.id) as crowns,
  (select count(*) from public.watch_room_links l where l.room_id = r.id) as links,
  (select count(*) from public.watch_room_passwords pw where pw.room_id = r.id) as passwords,
  (select count(*) from public.watch_guest_tries g where g.room_id = r.id) as guest_tries,
  (select count(*) from public.watch_join_attempts j where j.room_id = r.id) as join_attempts,
  (select count(*) from public.room_canvases rc where rc.room_id = r.id) as canvases,
  (select count(*) from public.forum_notifications n where n.room_id = r.id) as notifications_set_null,
  (select count(*) from public.forum_threads t where t.watch_room_id = r.id or t.id = r.forum_thread_id) as board_threads
from rooms r
order by r.started_at;
