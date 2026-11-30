-- Card R1130-60. Luke's OKs, 2026-11-30, through the coordinator:
--   to "Visitor test, test leftovers everyone can see on the live site: which may be deleted from the database (backup first, the
--   list checked, then removed)?": "Claude's leftovers (Recommended)";
--   A, to "Delete of the old Claude review's account "test" (which you OK'd): it would also take things I did not list for you. ...
--   May all of that go with it?": "Yes, all of it (Recommended)";
--   B, to "The "STREAM :: TEST ACCOUNT A" records you OK'd deleting (16 of them now, not 19) are linked from the 13 leftover test rooms
--   from old checks, which you have not decided on. What should happen?": "Records and rooms go (Recommended)", and the
--   coordinator's "B go" after reading the rooms listing. Room dcc13d48 (CANVAS LIVE TEST) is NOT in it and stays.
--
-- B, step 2 of 2: the 16 "STREAM :: TEST ACCOUNT A :: ..." threads (2026-11-08 and 2026-11-14), by id, by TEST ACCOUNT A. None holds
-- a reply, notification, pin or recommendation (review-ab.sql); their rooms went in delete-b-rooms.sql.
-- Run 2026-11-30 ~22:20-22:27Z: review-ab.sql read before with every count as listed; backup debaser-backups6-11-30-22-18
-- in Documents on SERVER (122 tables); DELETE 16; review-ab.sql after: every A and B count 0, room dcc13d48 kept.
delete from public.forum_threads
where id in (
  '1c237998-5284-4179-95c0-a4dd90d8184f', '20d51df3-e2b2-44c8-b9cf-a27e8d13ab17', '3a60efc2-f756-41aa-8191-22f09c416e27',
  '3d3b6d38-f06a-4086-8da0-cfaff598ea7e', '3e85c73c-dc36-4bdc-9a91-fa7fb67cd272', '41cf40a1-bcd4-45f4-bdb5-24e0894ff697',
  '4a852a0a-db1b-4fd3-9a96-aabb276e80e4', '5dc85f50-f407-4bb3-a87e-990ed9875ca0', '68887a1c-fb04-4f8f-adc8-d64f2bd3accd',
  '791f22ba-318d-45dd-900c-a9d9337da307', '9929c62a-aaa6-49ed-b389-9f9b2b6fc384', 'a632a249-be71-45ad-bbbd-522cfc862308',
  'aaafd088-af16-4224-bd7a-aecd08424332', 'c39bd4f8-c2b5-4984-934a-96a18f688cdd', 'cc3122b1-bc25-4606-b4f1-655ab5bcac96',
  'ff79ffd2-72c3-4cc4-a37f-5927dfea67b9'
)
  and author_id = '6d89898c-7aa3-47e1-9093-306faeac8679'
