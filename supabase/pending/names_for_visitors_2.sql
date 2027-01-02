-- NOT RUN, and kept outside supabase/migrations on purpose: see names_for_visitors_1.sql. Only after step 1 AND the code that reads
-- open_author_id and open_author_label for a visitor are live and read back.
--
-- In plain words: a signed-out visitor, and every search engine, can no longer ask the database for who wrote a post or a reply; only for
-- the second name. Members see what they saw. Names written inside a post's own words stay, and so does each person's profile page.
-- The way back: grant select on public.forum_threads, public.forum_comments to anon;
--
-- Columns are given by name, so one added later is readable by no visitor until a migration says so.
revoke select on public.forum_threads, public.forum_comments from anon;
grant select (
  id, title, body, open_author_id, open_author_label, anchor_kind, anchor_id, anchor_label, tags, media_src, media_alt, media_width,
  media_height, track, created_at, hidden_at, hidden_reason
) on public.forum_threads to anon;
grant select (
  id, thread_id, body, open_author_id, open_author_label, tags, parent_id, media_src, media_alt, media_width, media_height, track,
  created_at, hidden_at, hidden_reason
) on public.forum_comments to anon;
