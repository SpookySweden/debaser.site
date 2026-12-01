-- Luke, 2026-12-01, relayed by the coordinator, to "TEST ACCOUNT A's kept room (the one you said to keep on 2026-11-15)
-- reads as ended since 02:28Z today because one of our tests closed it. May I have it reopened? ...": "Yes, reopen it
-- (Recommended)". Reopens room 8853d917 (TEST ACCOUNT A's kept main room), ended by QUICK's GO LIVE probe at
-- 2026-12-01 02:28:18Z: its ended mark is cleared. Nothing else on the row changes (it stays private, paused, at its
-- song and place; ending set is_playing false and it stays false: nobody knows whether it was playing before), and no
-- other row is touched. Listed first with reopen-a-kept-room-2026-12-01-review.sql.
--
-- The room guard (watch_rooms_guard, 20261116155639_rooms_perpetual.sql) keeps an ended mark for ever and has no way
-- round it, and the db tool's role (postgres) owns the table but is not a superuser, so the guard is switched off and on
-- again around this one update, inside one statement: one transaction, so if anything fails nothing changes and the
-- guard stays on. The update must hit exactly one row or the whole block is undone.
-- Run 2026-12-01 11:12 UTC after the backup Documents/debaser-backups/2026-12-01-11-03: DO. Read back with
-- reopen-a-kept-room-2026-12-01-after.sql: ended_at null, every other column as listed but updated_at; 37 rooms, 7 open
-- (was 6); all five triggers on watch_rooms read O, watch_rooms_guard among them.
do $$
declare
  hit integer;
begin
  if exists (select 1 from public.watch_rooms o
             where o.origin = 'music' and o.ended_at is null
               and o.original_host_id = (select original_host_id from public.watch_rooms where id = '8853d917-ab5e-4b7d-9df2-fbb77d93fee7')) then
    raise exception 'TEST ACCOUNT A already has an open main room: nothing reopened';
  end if;
  alter table public.watch_rooms disable trigger watch_rooms_guard;
  update public.watch_rooms
     set ended_at = null, updated_at = now()
   where id = '8853d917-ab5e-4b7d-9df2-fbb77d93fee7'
     and origin = 'music'
     and ended_at >= '2026-12-01 02:28:18+00' and ended_at < '2026-12-01 02:28:19+00';
  get diagnostics hit = row_count;
  alter table public.watch_rooms enable trigger watch_rooms_guard;
  if hit <> 1 then
    raise exception 'expected to reopen 1 room, would have reopened %: nothing changed', hit;
  end if;
end $$;
