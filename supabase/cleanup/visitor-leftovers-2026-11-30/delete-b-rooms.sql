-- Card R1130-60. Luke's OKs, 2026-11-30, through the coordinator:
--   to "Visitor test, test leftovers everyone can see on the live site: which may be deleted from the database (backup first, the
--   list checked, then removed)?": "Claude's leftovers (Recommended)";
--   A, to "Delete of the old Claude review's account "test" (which you OK'd): it would also take things I did not list for you. ...
--   May all of that go with it?": "Yes, all of it (Recommended)";
--   B, to "The "STREAM :: TEST ACCOUNT A" records you OK'd deleting (16 of them now, not 19) are linked from the 13 leftover test rooms
--   from old checks, which you have not decided on. What should happen?": "Records and rooms go (Recommended)", and the
--   coordinator's "B go" after reading the rooms listing. Room dcc13d48 (CANVAS LIVE TEST) is NOT in it and stays.
--
-- B, step 1 of 2: the 13 ended test rooms TEST ACCOUNT A hosted on 2026-11-14 (12 COMPANION ROOM DRIVE, 1 LETTER DRAG DRIVE), by id,
-- with what cascades from a room: 26 members, 13 queue rows, 13 crowns, and 0 of everything else (review-ab.sql). Every row of them is
-- a hidden test account's. Not dcc13d48.
-- Run 2026-11-30 ~22:20-22:27Z: review-ab.sql read before with every count as listed; backup debaser-backups6-11-30-22-18
-- in Documents on SERVER (122 tables); DELETE 13; review-ab.sql after: every A and B count 0, room dcc13d48 kept.
delete from public.watch_rooms
where id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
)
  and host_id = '6d89898c-7aa3-47e1-9093-306faeac8679'
  and original_host_id = '6d89898c-7aa3-47e1-9093-306faeac8679'
  and ended_at is not null
