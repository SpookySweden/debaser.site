-- TAG STATION's "TAGGING STOPPED: THE $75 LIMIT IS REACHED" notice (Luke, 2026-11-30: "Yes, change it to 75 (Recommended)").
-- The tagging limit is now $75 (app/lib/web/tagging.ts). This function still answered yes from $59.90 (migration
-- 20261105135926_web_word_facts.sql), so the notice would have said "stopped" while tagging ran on to $75.
--
-- What this changes, and nothing else: the one number in web_tag_limit_reached, from 59.9 to 75. The body, security definer,
-- search_path and the grants to anon and authenticated (20261109011919_media_visitors_tag_limit.sql) are copied as they are.
-- No table, row or other function is touched.
-- Re-runnable: `create or replace`, grants given again to the same roles.

create or replace function public.web_tag_limit_reached()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(t.usd), 0) >= 75 from public.web_tag_spend t;
$$;

grant execute on function public.web_tag_limit_reached() to anon, authenticated;
