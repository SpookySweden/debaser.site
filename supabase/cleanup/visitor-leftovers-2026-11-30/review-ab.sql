-- Read-only. The review for delete-a-*.sql and delete-b-*.sql in this folder (card R1130-60, groups A and B). Run before and after.
-- Before: the counts the coordinator was given (A: 1 1 1 1 1 1 1 1 3 3 1 1 1 2, elsewhere 0; B: 16 13 26 13 13, every other 0,
-- every *_real 0). After: every A and B count 0, kept_room 1, and the totals drop by exactly what went.
-- What cascades (pg_constraint, read 2026-11-30): from auth.users to profiles, auth.identities and on to profile_presence,
-- profile_tags (user_id), user_history, user_plays, watch_members, watch_crowns (user_id), watch_rooms (host_id, original_host_id),
-- window_layouts; SET NULL on forum_threads.author_id, forum_comments.author_id, watch_queue.added_by, watch_crowns.given_by (so the
-- thread is deleted by its own file first, taking its reply with it). From watch_rooms to room_canvases, watch_crowns,
-- watch_guest_tries, watch_join_attempts, watch_members, watch_messages, watch_queue, watch_room_links, watch_room_passwords; SET
-- NULL on forum_notifications.room_id, forum_threads.watch_room_id. From forum_threads to forum_comments, forum_notifications,
-- forum_pins; SET NULL on recommendations and watch_rooms.forum_thread_id.
with hidden as (select id from public.profiles where is_hidden)
select
  (select count(*) from public.profiles where id = '44661640-1793-4b26-bc99-bf8396625c24') as a_profile,
  (select count(*) from auth.users where id = '44661640-1793-4b26-bc99-bf8396625c24') as a_auth_user,
  (select count(*) from auth.identities where user_id = '44661640-1793-4b26-bc99-bf8396625c24') as a_identity,
  (select count(*) from public.forum_threads where id = 'd6271341-7d4b-4fb8-82fe-7bb1ff7b1d4e' and author_id = '44661640-1793-4b26-bc99-bf8396625c24') as a_thread,
  (select count(*) from public.forum_comments where id = '4ca52b1d-d708-485c-bc6d-19e3844b0dbb' and author_id = '44661640-1793-4b26-bc99-bf8396625c24' and thread_id = 'd6271341-7d4b-4fb8-82fe-7bb1ff7b1d4e') as a_reply,
  (select count(*) from public.forum_comments where thread_id = 'd6271341-7d4b-4fb8-82fe-7bb1ff7b1d4e' and id <> '4ca52b1d-d708-485c-bc6d-19e3844b0dbb') as a_thread_other_replies,
  (select count(*) from public.forum_threads where author_id = '44661640-1793-4b26-bc99-bf8396625c24' and id <> 'd6271341-7d4b-4fb8-82fe-7bb1ff7b1d4e') as a_other_threads,
  (select count(*) from public.forum_comments where author_id = '44661640-1793-4b26-bc99-bf8396625c24' and id <> '4ca52b1d-d708-485c-bc6d-19e3844b0dbb') as a_other_replies,
  (select count(*) from public.profile_presence where user_id = '44661640-1793-4b26-bc99-bf8396625c24') as a_presence,
  (select count(*) from public.profile_tags where user_id = '44661640-1793-4b26-bc99-bf8396625c24') as a_tags,
  (select count(*) from public.profile_tags where given_by = '44661640-1793-4b26-bc99-bf8396625c24' and user_id <> '44661640-1793-4b26-bc99-bf8396625c24') as a_tags_given_others,
  (select count(*) from public.window_layouts where user_id = '44661640-1793-4b26-bc99-bf8396625c24') as a_layout,
  (select count(*) from public.user_history where person = '44661640-1793-4b26-bc99-bf8396625c24') as a_history,
  (select count(*) from public.user_plays where person = '44661640-1793-4b26-bc99-bf8396625c24') as a_plays,
  (select count(*) from public.watch_rooms where host_id = '44661640-1793-4b26-bc99-bf8396625c24' or original_host_id = '44661640-1793-4b26-bc99-bf8396625c24') as a_rooms,
  (select count(*) from public.watch_rooms where id = 'da3492a6-e9f0-4bca-9deb-4c0125d6f4a4') as a_room,
  (select count(*) from public.watch_crowns where room_id = 'da3492a6-e9f0-4bca-9deb-4c0125d6f4a4') as a_room_crowns,
  (select count(*) from public.watch_members where room_id = 'da3492a6-e9f0-4bca-9deb-4c0125d6f4a4') as a_room_members,
  (select count(*) from public.watch_queue where room_id = 'da3492a6-e9f0-4bca-9deb-4c0125d6f4a4') as a_room_queue,
  (select count(*) from public.watch_messages where room_id = 'da3492a6-e9f0-4bca-9deb-4c0125d6f4a4') as a_room_chat,
  (select count(*) from public.watch_members where user_id = '44661640-1793-4b26-bc99-bf8396625c24' and room_id <> 'da3492a6-e9f0-4bca-9deb-4c0125d6f4a4') as a_elsewhere_members,
  (select count(*) from public.watch_queue where added_by = '44661640-1793-4b26-bc99-bf8396625c24' and room_id <> 'da3492a6-e9f0-4bca-9deb-4c0125d6f4a4') as a_elsewhere_queue,
  (select count(*) from public.watch_crowns where (user_id = '44661640-1793-4b26-bc99-bf8396625c24' or given_by = '44661640-1793-4b26-bc99-bf8396625c24') and room_id <> 'da3492a6-e9f0-4bca-9deb-4c0125d6f4a4') as a_elsewhere_crowns,
  (select count(*) from public.forum_threads where id in (
  '1c237998-5284-4179-95c0-a4dd90d8184f', '20d51df3-e2b2-44c8-b9cf-a27e8d13ab17', '3a60efc2-f756-41aa-8191-22f09c416e27',
  '3d3b6d38-f06a-4086-8da0-cfaff598ea7e', '3e85c73c-dc36-4bdc-9a91-fa7fb67cd272', '41cf40a1-bcd4-45f4-bdb5-24e0894ff697',
  '4a852a0a-db1b-4fd3-9a96-aabb276e80e4', '5dc85f50-f407-4bb3-a87e-990ed9875ca0', '68887a1c-fb04-4f8f-adc8-d64f2bd3accd',
  '791f22ba-318d-45dd-900c-a9d9337da307', '9929c62a-aaa6-49ed-b389-9f9b2b6fc384', 'a632a249-be71-45ad-bbbd-522cfc862308',
  'aaafd088-af16-4224-bd7a-aecd08424332', 'c39bd4f8-c2b5-4984-934a-96a18f688cdd', 'cc3122b1-bc25-4606-b4f1-655ab5bcac96',
  'ff79ffd2-72c3-4cc4-a37f-5927dfea67b9'
) and author_id = '6d89898c-7aa3-47e1-9093-306faeac8679') as b_threads,
  (select count(*) from public.forum_comments where thread_id in (
  '1c237998-5284-4179-95c0-a4dd90d8184f', '20d51df3-e2b2-44c8-b9cf-a27e8d13ab17', '3a60efc2-f756-41aa-8191-22f09c416e27',
  '3d3b6d38-f06a-4086-8da0-cfaff598ea7e', '3e85c73c-dc36-4bdc-9a91-fa7fb67cd272', '41cf40a1-bcd4-45f4-bdb5-24e0894ff697',
  '4a852a0a-db1b-4fd3-9a96-aabb276e80e4', '5dc85f50-f407-4bb3-a87e-990ed9875ca0', '68887a1c-fb04-4f8f-adc8-d64f2bd3accd',
  '791f22ba-318d-45dd-900c-a9d9337da307', '9929c62a-aaa6-49ed-b389-9f9b2b6fc384', 'a632a249-be71-45ad-bbbd-522cfc862308',
  'aaafd088-af16-4224-bd7a-aecd08424332', 'c39bd4f8-c2b5-4984-934a-96a18f688cdd', 'cc3122b1-bc25-4606-b4f1-655ab5bcac96',
  'ff79ffd2-72c3-4cc4-a37f-5927dfea67b9'
)) as b_thread_replies,
  (select count(*) from public.forum_notifications where thread_id in (
  '1c237998-5284-4179-95c0-a4dd90d8184f', '20d51df3-e2b2-44c8-b9cf-a27e8d13ab17', '3a60efc2-f756-41aa-8191-22f09c416e27',
  '3d3b6d38-f06a-4086-8da0-cfaff598ea7e', '3e85c73c-dc36-4bdc-9a91-fa7fb67cd272', '41cf40a1-bcd4-45f4-bdb5-24e0894ff697',
  '4a852a0a-db1b-4fd3-9a96-aabb276e80e4', '5dc85f50-f407-4bb3-a87e-990ed9875ca0', '68887a1c-fb04-4f8f-adc8-d64f2bd3accd',
  '791f22ba-318d-45dd-900c-a9d9337da307', '9929c62a-aaa6-49ed-b389-9f9b2b6fc384', 'a632a249-be71-45ad-bbbd-522cfc862308',
  'aaafd088-af16-4224-bd7a-aecd08424332', 'c39bd4f8-c2b5-4984-934a-96a18f688cdd', 'cc3122b1-bc25-4606-b4f1-655ab5bcac96',
  'ff79ffd2-72c3-4cc4-a37f-5927dfea67b9'
)) as b_thread_notifications,
  (select count(*) from public.forum_pins where thread_id in (
  '1c237998-5284-4179-95c0-a4dd90d8184f', '20d51df3-e2b2-44c8-b9cf-a27e8d13ab17', '3a60efc2-f756-41aa-8191-22f09c416e27',
  '3d3b6d38-f06a-4086-8da0-cfaff598ea7e', '3e85c73c-dc36-4bdc-9a91-fa7fb67cd272', '41cf40a1-bcd4-45f4-bdb5-24e0894ff697',
  '4a852a0a-db1b-4fd3-9a96-aabb276e80e4', '5dc85f50-f407-4bb3-a87e-990ed9875ca0', '68887a1c-fb04-4f8f-adc8-d64f2bd3accd',
  '791f22ba-318d-45dd-900c-a9d9337da307', '9929c62a-aaa6-49ed-b389-9f9b2b6fc384', 'a632a249-be71-45ad-bbbd-522cfc862308',
  'aaafd088-af16-4224-bd7a-aecd08424332', 'c39bd4f8-c2b5-4984-934a-96a18f688cdd', 'cc3122b1-bc25-4606-b4f1-655ab5bcac96',
  'ff79ffd2-72c3-4cc4-a37f-5927dfea67b9'
)) as b_thread_pins,
  (select count(*) from public.recommendations where forum_thread_id in (
  '1c237998-5284-4179-95c0-a4dd90d8184f', '20d51df3-e2b2-44c8-b9cf-a27e8d13ab17', '3a60efc2-f756-41aa-8191-22f09c416e27',
  '3d3b6d38-f06a-4086-8da0-cfaff598ea7e', '3e85c73c-dc36-4bdc-9a91-fa7fb67cd272', '41cf40a1-bcd4-45f4-bdb5-24e0894ff697',
  '4a852a0a-db1b-4fd3-9a96-aabb276e80e4', '5dc85f50-f407-4bb3-a87e-990ed9875ca0', '68887a1c-fb04-4f8f-adc8-d64f2bd3accd',
  '791f22ba-318d-45dd-900c-a9d9337da307', '9929c62a-aaa6-49ed-b389-9f9b2b6fc384', 'a632a249-be71-45ad-bbbd-522cfc862308',
  'aaafd088-af16-4224-bd7a-aecd08424332', 'c39bd4f8-c2b5-4984-934a-96a18f688cdd', 'cc3122b1-bc25-4606-b4f1-655ab5bcac96',
  'ff79ffd2-72c3-4cc4-a37f-5927dfea67b9'
)) as b_thread_recommendations,
  (select count(*) from public.watch_rooms where id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
) and host_id = '6d89898c-7aa3-47e1-9093-306faeac8679' and original_host_id = '6d89898c-7aa3-47e1-9093-306faeac8679' and ended_at is not null) as b_rooms,
  (select count(*) from public.watch_members where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
)) as b_members,
  (select count(*) from public.watch_queue where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
)) as b_queue,
  (select count(*) from public.watch_crowns where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
)) as b_crowns,
  (select count(*) from public.watch_messages where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
)) as b_chat,
  (select count(*) from public.room_canvases where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
)) as b_canvases,
  (select count(*) from public.watch_guest_tries where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
)) + (select count(*) from public.watch_join_attempts where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
))
    + (select count(*) from public.watch_room_links where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
)) + (select count(*) from public.watch_room_passwords where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
)) as b_other_room_rows,
  (select count(*) from public.forum_notifications where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
)) as b_room_notifications,
  (select count(*) from public.watch_members where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
) and user_id not in (select id from hidden))
    + (select count(*) from public.watch_queue where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
) and added_by is not null and added_by not in (select id from hidden))
    + (select count(*) from public.watch_crowns where room_id in (
  '05b143a9-18ed-4843-b9bb-c7ca7485666f', '21c5713d-9731-4d48-b2bc-31f61ed8ba3a', '301a053f-6644-44ee-8108-168c306bae0d',
  '323599d6-d6f5-4a19-ac34-86df5222761f', '5e87ed56-5a6f-4552-a48a-8087a7bddd86', '6ab8d4be-5ece-44af-bb40-d43bfc50ba51',
  '773d66f4-a8b7-4963-8bc0-61db4d7a6e30', '7be7f212-0877-4336-b53a-8c38affc5c2c', '8e9309e4-7422-4ba8-a82b-d0b55ff8af5a',
  '93b062a8-7c1a-4fd8-95d2-b9f5fafc0a94', 'c874fe2a-94d6-48bd-a3bd-ee65ea4ce50a', 'ee6a6f94-ed9e-441c-a912-f1979f43e8b0',
  'f43adac7-52b0-4e84-865c-38a26b0d5183'
) and (user_id not in (select id from hidden) or given_by not in (select id from hidden))) as b_real,
  (select count(*) from public.watch_rooms where id = 'dcc13d48-b685-42f0-b764-e4e3296847f8') as kept_room,
  (select count(*) from public.profiles) as all_profiles,
  (select count(*) from auth.users) as all_auth_users,
  (select count(*) from public.forum_threads) as all_threads,
  (select count(*) from public.forum_comments) as all_replies,
  (select count(*) from public.watch_rooms) as all_rooms
