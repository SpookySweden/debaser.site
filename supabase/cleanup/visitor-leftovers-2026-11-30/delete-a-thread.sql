-- Card R1130-60. Luke's OKs, 2026-11-30, through the coordinator:
--   to "Visitor test, test leftovers everyone can see on the live site: which may be deleted from the database (backup first, the
--   list checked, then removed)?": "Claude's leftovers (Recommended)";
--   A, to "Delete of the old Claude review's account "test" (which you OK'd): it would also take things I did not list for you. ...
--   May all of that go with it?": "Yes, all of it (Recommended)";
--   B, to "The "STREAM :: TEST ACCOUNT A" records you OK'd deleting (16 of them now, not 19) are linked from the 13 leftover test rooms
--   from old checks, which you have not decided on. What should happen?": "Records and rooms go (Recommended)", and the
--   coordinator's "B go" after reading the rooms listing. Room dcc13d48 (CANVAS LIVE TEST) is NOT in it and stays.
--
-- A, step 1 of 2: the thread "TEST - Claude site review" by the account "test" (2026-11-16). Its one reply (4ca52b1d, "TEST reply from
-- Claude. Safe to delete.") goes with it (forum_comments cascade); review-ab.sql showed no other reply, notification or pin on it.
-- The account's own delete (delete-a-account.sql) only sets a thread's author to null, so the thread goes first, by its id.
-- Run 2026-11-30 ~22:20-22:27Z: review-ab.sql read before with every count as listed; backup debaser-backups6-11-30-22-18
-- in Documents on SERVER (122 tables); DELETE 1; review-ab.sql after: every A and B count 0, room dcc13d48 kept.
delete from public.forum_threads
where id = 'd6271341-7d4b-4fb8-82fe-7bb1ff7b1d4e'
  and author_id = '44661640-1793-4b26-bc99-bf8396625c24'
