-- Read-only. The review for delete-e.sql in this folder (card R1130-60, group E). Run before the delete and read the counts;
-- run again after: to_go reads 0, real reads 0, all_highlights drops by exactly 2, hanging_off stays 0.
-- Nothing references book_highlights (pg_constraint, 2026-11-30); its only trigger is book_highlights_guard, before insert or
-- update, so a delete fires nothing.
select
  (select count(*) from public.book_highlights where id in ('48230bf1-20fd-472e-be78-f549cb6ec2e7', '57aa5a3c-a439-4f43-9e70-a7133f2ad761')
     and person = '6d89898c-7aa3-47e1-9093-306faeac8679') as to_go,
  (select count(*) from public.book_highlights where id in ('48230bf1-20fd-472e-be78-f549cb6ec2e7', '57aa5a3c-a439-4f43-9e70-a7133f2ad761')
     and person not in (select id from public.profiles where is_hidden)) as real,
  (select count(*) from pg_constraint where contype = 'f' and confrelid = 'public.book_highlights'::regclass) as hanging_off,
  (select count(*) from public.book_highlights) as all_highlights
