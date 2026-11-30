-- UP NEXT's bigger algorithm (SPEC-up-next.md step 7): may BROWSER's video and music pages feed your suggestions?
-- One yes/no column on your own history settings row, starting on. Nothing else changes; the row's existing policies apply.
alter table public.user_history_settings add column if not exists browser_media_suggests boolean not null default true;
