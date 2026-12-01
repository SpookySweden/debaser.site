-- Read-only. test-rooms-golive-probes-2026-12-01.sql's where, as a select, with the totals and the kept rooms beside it.
-- Before the delete: to_go reads 6. After: to_go reads 0, rooms, members and crowns are each 6 fewer, and the kept rows
-- are still there (TEST ACCOUNT A, its kept room 8853d917, its open room c11a840f, the CANVAS LIVE TEST room dcc13d48).
with named as (
  select r.id
  from public.watch_rooms r
  join public.profiles p on p.id = r.host_id
  where p.is_hidden
    and p.display_name = 'TEST ACCOUNT A'
    and r.privacy = 'private'
    and not r.is_public
    and r.ended_at is not null
    and not exists (select 1 from public.watch_messages w where w.room_id = r.id)
    and r.id in ('8f8a7598-7536-4807-bd67-ec87f3da32f2', '3d3ff5c6-67e2-49da-a369-4b2b9156fce5',
                 '19752d02-e5fa-437d-aa9d-f986366e2087', 'ecb12ff6-f9d5-4797-9f68-bfa3bd3e83e2',
                 'ff38a64b-5578-4aa7-a44f-0b3a79111032', '5700cf1c-53c6-478f-be87-636ebc1dc187')
)
select
  (select count(*) from named) as to_go,
  (select count(*) from public.watch_members m where m.room_id in (select id from named)) as member_rows_to_go,
  (select count(*) from public.watch_crowns c where c.room_id in (select id from named)) as crown_rows_to_go,
  (select count(*) from public.watch_queue q where q.room_id in (select id from named)) as queue_rows_to_go,
  (select count(*) from public.watch_rooms) as rooms_in_all,
  (select count(*) from public.watch_members) as member_rows_in_all,
  (select count(*) from public.watch_crowns) as crown_rows_in_all,
  (select count(*) from public.watch_queue) as queue_rows_in_all,
  (select count(*) from public.profiles where is_hidden and display_name = 'TEST ACCOUNT A') as test_account_a,
  (select count(*) from public.watch_rooms where id = '8853d917-ab5e-4b7d-9df2-fbb77d93fee7') as kept_8853d917,
  (select ended_at from public.watch_rooms where id = '8853d917-ab5e-4b7d-9df2-fbb77d93fee7') as kept_8853d917_ended,
  (select count(*) from public.watch_members where room_id = '8853d917-ab5e-4b7d-9df2-fbb77d93fee7') as kept_8853d917_members,
  (select count(*) from public.watch_room_links where room_id = '8853d917-ab5e-4b7d-9df2-fbb77d93fee7') as kept_8853d917_links,
  (select count(*) from public.watch_rooms where id = 'c11a840f-6c04-4ff5-aaa3-f7e59e85c633') as kept_c11a840f,
  (select count(*) from public.watch_rooms where id::text like 'dcc13d48%') as kept_dcc13d48;
