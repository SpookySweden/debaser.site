-- Card R1130-60, group E. Luke's OK, 2026-11-30, to "Visitor test, test leftovers everyone can see on the live site: which may
-- be deleted from the database (backup first, the list checked, then removed)?": "Claude's leftovers (Recommended)", whose
-- option named "2 test highlights that keep a book check red". The coordinator cleared E on its own, 2026-11-30.
-- What goes: TEST ACCOUNT A's two test highlights on books:OL1W-pg1 (made 2026-11-30 19:36Z by a check). Nothing hangs off
-- them (review-e.sql read before: to_go 2, real 0, hanging_off 0, all 4).
-- Backup first: debaser-backups\2026-11-30-21-46 in Documents on SERVER (npm run db:backup, 122 tables, 21:46Z). Explicit ids and TEST ACCOUNT A as the author, so running it again deletes nothing.
delete from public.book_highlights
where id in ('48230bf1-20fd-472e-be78-f549cb6ec2e7', '57aa5a3c-a439-4f43-9e70-a7133f2ad761')
  and person = '6d89898c-7aa3-47e1-9093-306faeac8679'
