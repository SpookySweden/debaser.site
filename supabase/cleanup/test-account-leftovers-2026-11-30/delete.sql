-- Card R1130-29. Luke's OK, 2026-11-30, in the box, to "TEST ACCOUNT A and B still hold leftovers from old checks
-- (ROOMCHAT lines, CANVAS rooms) in the live database. Remove them? This is a database delete.": "List, back up, delete
-- (Recommended)". Scope settled by the coordinator, 2026-11-30, as its reading of that answer ("A, with three conditions":
-- every row that goes belongs to a hidden test account, proved by review.sql; explicit ids only, the kept rooms
-- 8853d917-… and c11a840f-… unreachable; backup first, read back afterwards).
-- The ids are the whole selection; the other conditions only repeat what review.sql proved, so they can narrow it, never widen.
--
-- What goes: the 18 ended rooms that hidden test accounts started and that hold a canvas (17 from the stream-art and
-- private-stream checks of 2026-11-06/07, 1 from the CANVAS lane on 2026-11-17), with what is inside them (on delete
-- cascade: their canvases, chat lines, members, queue rows and crowns), and the 3 other chat lines the test accounts wrote
-- (the ROOMCHAT CHECK LINE in TEST ACCOUNT A's kept room, and two "companion drive: a test line" from 2026-11-14).
-- Nothing from a real account is in any of it; nothing made on or after 2026-11-30 00:00Z.
--
-- NOT touched: TEST ACCOUNT A's own kept room 8853d917-ab5e-4b7d-9df2-fbb77d93fee7 (with its link, members and queue), A's
-- live room c11a840f-…, B's ended music room dcc13d48-… (no canvas), the 13 companion-drive rooms of 2026-11-14 (board
-- threads), every account, profile and setting.
--
-- The conditions are review.sql's (its `hidden` list written out as the same subquery); review.sql was run first and its counts read (see the hand-over).
-- Each id is named and the conditions repeat what was checked, so running it again deletes nothing.
-- Backup first: debaser-backups\2026-11-30-19-16 in Documents on SERVER (npm run db:backup, 121 tables, 3.1 MB, 19:16Z).
-- One statement (the database tool takes one per file): both deletes run together and stand or fall together.
with gone_rooms as (
delete from public.watch_rooms r
where r.original_host_id in (select id from public.profiles where is_hidden)
  and r.host_id in (select id from public.profiles where is_hidden)
  and r.started_at < '2026-11-30T00:00:00Z'
  and r.ended_at is not null
  and exists (select 1 from public.room_canvases c where c.room_id = r.id)
  and not exists (select 1 from public.watch_messages w where w.room_id = r.id and w.author_id not in (select id from public.profiles where is_hidden))
  and not exists (select 1 from public.watch_members m where m.room_id = r.id and m.user_id not in (select id from public.profiles where is_hidden))
  and not exists (select 1 from public.watch_queue q where q.room_id = r.id and q.added_by is not null and q.added_by not in (select id from public.profiles where is_hidden))
  and not exists (select 1 from public.room_canvases c where c.room_id = r.id and (c.host_id not in (select id from public.profiles where is_hidden) or (c.opened_by is not null and c.opened_by not in (select id from public.profiles where is_hidden))))
  and not exists (select 1 from public.room_canvas_inputs i join public.room_canvases c on c.id = i.canvas_id where c.room_id = r.id and i.author_id not in (select id from public.profiles where is_hidden))
  and not exists (select 1 from public.room_canvas_snapshots s join public.room_canvases c on c.id = s.canvas_id where c.room_id = r.id and s.taken_by not in (select id from public.profiles where is_hidden))
  and r.id in (
    '1ccf5ce9-b7e7-4dc1-97fc-7a038095cbed', '2e2b00e8-9435-441c-ada8-85c540a056a0', 'fd0c432e-a0f7-4904-b7dd-c5617b5d2dcc',
    '7e44c4a8-6c1c-443d-a6fa-e4df502fb6a1', 'c1caabb8-c987-4e18-a6d1-bd61a4591a90', '7b6662dd-a667-413d-a336-1f7ec85222aa',
    'bc055865-37d3-47d5-bc57-dcdc661031a2', '007cc6b4-24f0-48c5-847c-7d786f5eaff7', 'f3197027-1d2e-4297-858f-6638cf9cd128',
    '69fa032b-1029-40bf-88fa-b7874664401e', '9a937329-9605-4c95-a27d-d7c10970fa25', '85dc9995-a9d8-4cd6-a594-7700768d4954',
    '49f4904d-7e1d-44e7-bfc3-158ead3de73b', 'ea80abb6-cd58-411d-852f-899ae8105389', '065524ca-c297-4c1c-9af0-6a8bccdb7dfc',
    'd0d98030-e936-4a92-b437-091f169189e0', '5fd36c43-ab1f-4543-b828-28ea4f671c25', '42811751-fc36-4501-a5a2-a8e1331a8c56'
  )
returning r.id
),
gone_lines as (
delete from public.watch_messages w
where w.author_id in (select id from public.profiles where is_hidden)
  and w.created_at < '2026-11-30T00:00:00Z'
  and w.id in ('d588e308-7f42-44a2-a9a9-16e2795d8c23', '1456ecdf-771f-413e-85c4-cf7e27bb1788', '61118c8d-cd9d-4024-a435-61045e695d9a')
returning w.id
)
select (select count(*) from gone_rooms) as rooms_deleted, (select count(*) from gone_lines) as lines_deleted;
