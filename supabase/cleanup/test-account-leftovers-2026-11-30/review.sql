-- Read-only. The review for delete.sql in this folder (card R1130-29). Run it before the delete and read the counts; run it
-- again afterwards: every *_to_go reads 0, every *_real reads 0, the *_in_all totals drop by exactly the to_go counts, and
-- nothing else changes.
--
-- WHAT GOES, by explicit id (the same two lists are written out in delete.sql):
--   18 rooms: ended rooms started by hidden test accounts that hold a canvas (17 from the stream-art and private-stream checks of
--   2026-11-06/07, 1 from the CANVAS lane on 2026-11-17). Their rows go with them by the database's own foreign keys (read from
--   pg_constraint on 2026-11-30, not assumed): ON DELETE CASCADE from watch_rooms to room_canvases (and on to room_canvas_inputs,
--   room_canvas_snapshots), watch_crowns, watch_guest_tries, watch_join_attempts, watch_members, watch_messages, watch_queue (and
--   on to watch_messages by queue_entry_id), watch_room_links, watch_room_passwords; SET NULL on forum_threads.watch_room_id and
--   forum_notifications.room_id. Nothing references watch_messages.
--   3 chat lines: the other lines hidden accounts wrote (the ROOMCHAT CHECK LINE in TEST ACCOUNT A's kept room, and two
--   "companion drive: a test line" from 2026-11-14).
-- Triggers: the only delete trigger on these tables is moderation_log_remove on watch_messages, which writes to moderation_log
-- only when a signed-in admin removes someone else's line (auth.uid() is null here), so moderation_log_in_all must not change.
--
-- "real" = a person column naming an account that is NOT hidden (profiles.is_hidden). Every *_real must read 0 before the delete.
with hidden as (select id from public.profiles where is_hidden),
rooms(id) as (values
  ('1ccf5ce9-b7e7-4dc1-97fc-7a038095cbed'::uuid), ('2e2b00e8-9435-441c-ada8-85c540a056a0'), ('fd0c432e-a0f7-4904-b7dd-c5617b5d2dcc'),
  ('7e44c4a8-6c1c-443d-a6fa-e4df502fb6a1'), ('c1caabb8-c987-4e18-a6d1-bd61a4591a90'), ('7b6662dd-a667-413d-a336-1f7ec85222aa'),
  ('bc055865-37d3-47d5-bc57-dcdc661031a2'), ('007cc6b4-24f0-48c5-847c-7d786f5eaff7'), ('f3197027-1d2e-4297-858f-6638cf9cd128'),
  ('69fa032b-1029-40bf-88fa-b7874664401e'), ('9a937329-9605-4c95-a27d-d7c10970fa25'), ('85dc9995-a9d8-4cd6-a594-7700768d4954'),
  ('49f4904d-7e1d-44e7-bfc3-158ead3de73b'), ('ea80abb6-cd58-411d-852f-899ae8105389'), ('065524ca-c297-4c1c-9af0-6a8bccdb7dfc'),
  ('d0d98030-e936-4a92-b437-091f169189e0'), ('5fd36c43-ab1f-4543-b828-28ea4f671c25'), ('42811751-fc36-4501-a5a2-a8e1331a8c56')
),
lines(id) as (values
  ('d588e308-7f42-44a2-a9a9-16e2795d8c23'::uuid), ('1456ecdf-771f-413e-85c4-cf7e27bb1788'), ('61118c8d-cd9d-4024-a435-61045e695d9a')
),
kept(id) as (values ('8853d917-ab5e-4b7d-9df2-fbb77d93fee7'::uuid), ('c11a840f-6c04-4ff5-aaa3-f7e59e85c633')),
real_ as (select p.id from public.profiles p where not p.is_hidden union select u.id from auth.users u where u.id not in (select id from hidden)),
q as (select id from public.watch_queue where room_id in (select id from rooms)),
cv as (select id from public.room_canvases where room_id in (select id from rooms))
select
  -- Guard: the kept rooms can't be reached.
  (select count(*) from rooms where id in (select id from kept)) as kept_rooms_in_list,
  (select count(*) from public.watch_messages w where w.id in (select id from lines) and w.room_id in (select id from rooms)) as loose_lines_inside_rooms,
  -- What goes, and how much of it touches a real account.
  (select count(*) from public.watch_rooms r where r.id in (select id from rooms)) as rooms_to_go,
  (select count(*) from public.watch_rooms r where r.id in (select id from rooms) and (r.original_host_id in (select id from real_) or r.host_id in (select id from real_))) as rooms_real,
  (select count(*) from public.watch_rooms r where r.id in (select id from rooms) and (r.ended_at is null or r.started_at >= '2026-11-30T00:00:00Z')) as rooms_live_or_today,
  (select count(*) from public.watch_rooms r where r.id in (select id from rooms) and not exists (select 1 from public.room_canvases c where c.room_id = r.id)) as rooms_without_canvas,
  (select count(*) from public.watch_messages w where w.room_id in (select id from rooms)) as room_lines_to_go,
  (select count(*) from public.watch_messages w where w.room_id not in (select id from rooms) and w.queue_entry_id in (select id from q)) as lines_elsewhere_by_queue,
  (select count(*) from public.watch_messages w where (w.room_id in (select id from rooms) or w.queue_entry_id in (select id from q)) and (w.author_id in (select id from real_) or w.hidden_by in (select id from real_))) as room_lines_real,
  (select count(*) from public.watch_messages w where w.id in (select id from lines)) as loose_lines_to_go,
  (select count(*) from public.watch_messages w where w.id in (select id from lines) and (w.author_id in (select id from real_) or w.hidden_by in (select id from real_) or w.created_at >= '2026-11-30T00:00:00Z')) as loose_lines_real_or_today,
  (select count(*) from public.watch_members m where m.room_id in (select id from rooms)) as members_to_go,
  (select count(*) from public.watch_members m where m.room_id in (select id from rooms) and (m.user_id in (select id from real_) or m.removed_by in (select id from real_))) as members_real,
  (select count(*) from q) as queue_to_go,
  (select count(*) from public.watch_queue x where x.id in (select id from q) and x.added_by in (select id from real_)) as queue_real,
  (select count(*) from public.watch_crowns x where x.room_id in (select id from rooms)) as crowns_to_go,
  (select count(*) from public.watch_crowns x where x.room_id in (select id from rooms) and (x.user_id in (select id from real_) or x.given_by in (select id from real_))) as crowns_real,
  (select count(*) from cv) as canvases_to_go,
  (select count(*) from public.room_canvases c where c.id in (select id from cv) and (c.host_id in (select id from real_) or c.opened_by in (select id from real_) or c.saved_by in (select id from real_))) as canvases_real,
  (select count(*) from public.room_canvas_inputs i where i.canvas_id in (select id from cv)) as canvas_inputs_to_go,
  (select count(*) from public.room_canvas_snapshots s where s.canvas_id in (select id from cv)) as canvas_snapshots_to_go,
  (select count(*) from public.watch_join_attempts x where x.room_id in (select id from rooms)) as join_attempts_to_go,
  (select count(*) from public.watch_guest_tries x where x.room_id in (select id from rooms)) as guest_tries_to_go,
  (select count(*) from public.watch_room_passwords x where x.room_id in (select id from rooms)) as passwords_to_go,
  (select count(*) from public.watch_room_links x where x.room_id in (select id from rooms)) as links_to_go,
  (select count(*) from public.forum_threads t where t.watch_room_id in (select id from rooms)) as threads_set_null,
  (select count(*) from public.forum_notifications n where n.room_id in (select id from rooms)) as notifications_set_null,
  -- Totals (survivors = these minus the to_go counts).
  (select count(*) from public.watch_rooms) as rooms_in_all,
  (select count(*) from public.watch_messages) as lines_in_all,
  (select count(*) from public.watch_members) as members_in_all,
  (select count(*) from public.watch_queue) as queue_in_all,
  (select count(*) from public.watch_crowns) as crowns_in_all,
  (select count(*) from public.room_canvases) as canvases_in_all,
  (select count(*) from public.room_canvas_inputs) as canvas_inputs_in_all,
  (select count(*) from public.room_canvas_snapshots) as canvas_snapshots_in_all,
  (select count(*) from public.watch_join_attempts) as join_attempts_in_all,
  (select count(*) from public.watch_guest_tries) as guest_tries_in_all,
  (select count(*) from public.watch_room_passwords) as passwords_in_all,
  (select count(*) from public.watch_room_links) as links_in_all,
  (select count(*) from public.forum_threads) as threads_in_all,
  (select count(*) from public.forum_threads where watch_room_id is not null) as threads_with_room,
  (select count(*) from public.forum_notifications) as notifications_in_all,
  (select count(*) from public.moderation_log) as moderation_log_in_all,
  (select count(*) from public.profiles) as profiles_in_all,
  (select count(*) from auth.users) as accounts_in_all,
  -- The rooms that stay on purpose.
  (select count(*) from public.watch_rooms r where r.id in (select id from kept)) as kept_rooms,
  (select count(*) from public.watch_room_links l where l.room_id in (select id from kept)) as kept_link_rows,
  (select count(*) from public.watch_members m where m.room_id in (select id from kept)) as kept_member_rows,
  (select count(*) from public.watch_queue x where x.room_id in (select id from kept)) as kept_queue_rows,
  (select count(*) from public.watch_rooms r where r.id = 'dcc13d48-b685-42f0-b764-e4e3296847f8') as b_music_room_stays;
