-- Card R1130-60. Luke's OKs, 2026-11-30, through the coordinator:
--   to "Visitor test, test leftovers everyone can see on the live site: which may be deleted from the database (backup first, the
--   list checked, then removed)?": "Claude's leftovers (Recommended)";
--   A, to "Delete of the old Claude review's account "test" (which you OK'd): it would also take things I did not list for you. ...
--   May all of that go with it?": "Yes, all of it (Recommended)";
--   B, to "The "STREAM :: TEST ACCOUNT A" records you OK'd deleting (16 of them now, not 19) are linked from the 13 leftover test rooms
--   from old checks, which you have not decided on. What should happen?": "Records and rooms go (Recommended)", and the
--   coordinator's "B go" after reading the rooms listing. Room dcc13d48 (CANVAS LIVE TEST) is NOT in it and stays.
--
-- A, step 2 of 2: the account "test" (test@gmail.com, made and last signed in 2026-11-16 by an old Claude review), by its id. --destructive
-- covers this ONE auth user only. It takes with it (cascade, as review-ab.sql listed): its profile, sign-in identity, presence, one
-- profile tag, window layout, 3 user_history and 3 user_plays rows, and the private unnamed room da3492a6 it hosted for 39 seconds
-- (with that room's 1 crown, 1 member, 2 queue rows; no chat). Nobody else's rows.
-- Run 2026-11-30 ~22:20-22:27Z: review-ab.sql read before with every count as listed; backup debaser-backups6-11-30-22-18
-- in Documents on SERVER (122 tables); DELETE 1; review-ab.sql after: every A and B count 0, room dcc13d48 kept.
delete from auth.users
where id = '44661640-1793-4b26-bc99-bf8396625c24'
