-- Card R1201-05. Luke, 2026-12-01, relayed by the coordinator, to "may I delete TEST ACCOUNT A's ended private test rooms
-- (at least four, from the GO LIVE probes) after listing exactly what would go and taking a backup": "Yes, list then
-- delete". The coordinator's go named these six ids, after the list (test-rooms-golive-probes-2026-12-01-review.sql):
-- QUICK's GO LIVE probes for R1130-42 (2026-12-01, 02:28Z to 03:48Z), each a private own room started by the hidden
-- TEST ACCOUNT A and ended within seconds, empty (no chat, queue, links or board thread). A room's member and crown rows go
-- with it (on delete cascade).
--
-- NOT touched, and not named here: TEST ACCOUNT A's kept room 8853d917-ab5e-4b7d-9df2-fbb77d93fee7 (Luke, 2026-11-15:
-- "Keep A's room"; a probe ended it at 2026-12-01 02:28:18Z and it is left ended, unchanged), its open room c11a840f,
-- the CANVAS LIVE TEST room dcc13d48, and everything else.
--
-- Counted first with test-rooms-golive-probes-2026-12-01-count.sql (the same where, read-only), 2026-12-01:
--   to go: 6 rooms, 6 member rows, 6 crowns, 0 queue rows; before: 43 rooms, 54 member rows, 48 crowns, 377 queue rows.
-- Run 2026-12-01 about 04:50 UTC: DELETE 6. The count again afterwards: 37 rooms, 48 member rows, 42 crowns, 377 queue rows
-- (6, 6, 6 and 0 fewer, as listed), nothing left to go; TEST ACCOUNT A, 8853d917 (still ended since 02:28:18Z, its link
-- row and 2 member rows), c11a840f and dcc13d48 all still there.
-- Each id is named and the conditions repeat what was checked, so running it again deletes nothing.
-- Backup first: Documents/debaser-backups/2026-12-01-04-49. One statement, no begin/commit: the db tool sends one statement
-- at a time, and a single delete is all-or-nothing on its own.

delete from public.watch_rooms r
using public.profiles p
where p.id = r.host_id
  and p.is_hidden
  and p.display_name = 'TEST ACCOUNT A'
  and r.privacy = 'private'
  and not r.is_public
  and r.ended_at is not null
  and not exists (select 1 from public.watch_messages w where w.room_id = r.id)
  and r.id in ('8f8a7598-7536-4807-bd67-ec87f3da32f2', '3d3ff5c6-67e2-49da-a369-4b2b9156fce5',
               '19752d02-e5fa-437d-aa9d-f986366e2087', 'ecb12ff6-f9d5-4797-9f68-bfa3bd3e83e2',
               'ff38a64b-5578-4aa7-a44f-0b3a79111032', '5700cf1c-53c6-478f-be87-636ebc1dc187');

