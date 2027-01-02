-- NOT RUN, and kept outside supabase/migrations on purpose: `npm run db:push` applies everything in that folder.
-- After the owner's own typed OK, move it there under a fresh timestamp (`npm run db:new -- names_for_visitors_1`).
--
-- Names on the board for signed-out visitors (SPEC-privacy-decisions.md, row 5: ANON tags). Step 1 of 2; nothing looks different after it.
--
-- In plain words: every post and reply gets a second name beside its own, the one a signed-out visitor may see. It is the real name when its
-- writer lets visitors see it (profiles.show_name_to_visitors), and ANON when not. The database writes it, whatever a browser sends, and
-- writes it again when a person turns the switch. Posts with no account behind them keep the name they have. Nothing is deleted.
--
-- The order: this file; then the site's code that reads the second name for a visitor, and a switch on the PRIVACY tab; then step 2, which
-- takes the real name away from visitors. Step 2 before the code is live would empty the board for everyone signed out.
-- The way back: drop the three triggers, the two functions and the four columns.

alter table public.forum_threads  add column if not exists open_author_id uuid, add column if not exists open_author_label text not null default 'ANON';
alter table public.forum_comments add column if not exists open_author_id uuid, add column if not exists open_author_label text not null default 'ANON';

create or replace function public.open_author_stamp()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.author_id is null then
    new.open_author_id := null;
    new.open_author_label := new.author_label;
  elsif coalesce((select p.show_name_to_visitors from public.profiles p where p.id = new.author_id), false) then
    new.open_author_id := new.author_id;
    new.open_author_label := new.author_label;
  else
    new.open_author_id := null;
    new.open_author_label := 'ANON';
  end if;
  return new;
end;
$$;
revoke all on function public.open_author_stamp() from public, anon, authenticated;

-- After forum_threads_stamp and forum_comments_stamp: triggers of one kind run by name.
drop trigger if exists open_author_stamp on public.forum_threads;
create trigger open_author_stamp before insert or update on public.forum_threads for each row execute function public.open_author_stamp();
drop trigger if exists open_author_stamp on public.forum_comments;
create trigger open_author_stamp before insert or update on public.forum_comments for each row execute function public.open_author_stamp();

-- The switch turned: that person's own posts and replies are stamped again.
create or replace function public.open_author_follow()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.forum_threads  set author_label = author_label where author_id = new.id;
  update public.forum_comments set author_label = author_label where author_id = new.id;
  return null;
end;
$$;
revoke all on function public.open_author_follow() from public, anon, authenticated;
drop trigger if exists open_author_follow on public.profiles;
create trigger open_author_follow after update of show_name_to_visitors on public.profiles
  for each row when (old.show_name_to_visitors is distinct from new.show_name_to_visitors) execute function public.open_author_follow();

-- What stands there already is stamped once. No word of any post changes.
update public.forum_threads  set author_label = author_label where id is not null;
update public.forum_comments set author_label = author_label where id is not null;
