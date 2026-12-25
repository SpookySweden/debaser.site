-- Members' own projects (SPEC-new-projects.md; the PROJECTS thinker's DESIGN.md, "Change A: projects, people, the list, files"). Applied only
-- after Luke's typed OK to this file and its dry run, with `npm run db:backup` first. DEBASER's own project stays written in the code.
--
-- What this adds, in plain words. Nothing existing is deleted or changed:
--   1. projects: one row per project (address, name, one line, cover, colour, who sees it, which shelves are on, its owner, dates). At most
--      20 a person. The database makes the address from the name, once: a rename keeps it, and a taken one gets -2, -3...
--   2. project_people: who works on a project besides its owner: MANAGER, EDITOR or READER, a free credit line, and the shelves an editor may
--      work on (not set = all, an empty list = none). At most 100 a project.
--   3. project_items: the rows on the list shelves (notes, links, concepts, gallery, music, board, timeline). At most 1000 a project.
--   4. A storage folder `project-files`: pictures and sound only, 20 MB a file, laid out <project>/<concepts|gallery|music|cover>/<random>.<ext>.
--      A file opens for anybody who has its address, which can't be guessed (as document pictures do); nobody can list other people's files.
--   5. The functions these rules ask, and two that give out names.
--
-- Who may do what:
--   - see a project: EVERYONE, anybody, signed in or not. MEMBERS, every account. PRIVATE, its owner and its people only: moderators get no key.
--   - see a shelf's rows: whoever sees the project, while the shelf is on. A shelf that is off is seen only by the owner and managers.
--   - add, change and remove rows and add files: the owner, managers, and editors on the shelves they were given, while the shelf is on.
--   - settings and people: the owner and managers. Nobody changes their own role or shelves; anybody may take themself off a project; nobody
--     can add a person who has blocked them.
--   - delete a project (with its people and rows): its owner, or a moderator who can already see it.
--   - a banned account only reads (it may still take itself off a project). Stream guests get nothing.
--   - signed out: no names or account ids can be read from the tables. The two name functions answer ANONYMOUS, with no id, for anybody
--     whose "show my name to visitors" is off.
-- Deleting a project or an account does not delete the files: the site removes a project's files first, and any left over stay until a
-- clean-up in the supabase/cleanup/ pattern, with Luke's OK.
--
-- Re-runnable: tables, indexes and the folder if missing (the folder's settings are put back), constraints, triggers and policies dropped and
-- recreated by name, functions replaced, grants revoked before given.

-- 1. Projects ----------------------------------------------------------------------------------------------------------------------------

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  line text not null default '',
  cover text,
  colour text not null default '',
  visibility text not null default 'private',
  shelves text[] not null default '{}',
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  owner_label text not null default 'Unknown',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects drop constraint if exists projects_slug_once;
alter table public.projects add constraint projects_slug_once unique (slug);

alter table public.projects drop constraint if exists projects_slug_shape;
alter table public.projects add constraint projects_slug_shape
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60 and slug not in ('debaser', 'cyclical-omega', 'new'));

alter table public.projects drop constraint if exists projects_words_shape;
alter table public.projects add constraint projects_words_shape
  check (char_length(btrim(name)) >= 1 and char_length(name) <= 60 and char_length(line) <= 140);

-- '' is the page's own ink; otherwise #rrggbb in small letters, as app/lib/profile/name-colours.ts holds them.
alter table public.projects drop constraint if exists projects_colour_shape;
alter table public.projects add constraint projects_colour_shape check (colour = '' or colour ~ '^#[0-9a-f]{6}$');

alter table public.projects drop constraint if exists projects_visibility_list;
alter table public.projects add constraint projects_visibility_list check (visibility in ('private', 'members', 'public'));

alter table public.projects drop constraint if exists projects_shelves_list;
alter table public.projects add constraint projects_shelves_list
  check (
    array_position(shelves, null) is null
    and shelves <@ array['concepts', 'lore', 'music', 'notes', 'links', 'docs', 'animate', 'board', 'timeline', 'gallery', 'people', 'chat']::text[]
  );

-- The cover is one of the project's own files.
alter table public.projects drop constraint if exists projects_cover_shape;
alter table public.projects add constraint projects_cover_shape
  check (
    cover is null
    or cover ~ ('^' || id::text || '/cover/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|jpeg|webp|gif)$')
  );

create index if not exists projects_owner_idx on public.projects (owner);
create index if not exists projects_newest_idx on public.projects (created_at desc);

alter table public.projects enable row level security;
revoke all on public.projects from public, anon, authenticated;

-- 2. People ------------------------------------------------------------------------------------------------------------------------------

create table if not exists public.project_people (
  project uuid not null references public.projects (id) on delete cascade,
  person uuid not null references auth.users (id) on delete cascade,
  label text not null default 'Unknown',
  role text not null default 'reader',
  credit text not null default '',
  -- Not set: all shelves. An empty list: none.
  shelves text[],
  added_by uuid default auth.uid() references auth.users (id) on delete set null,
  added_at timestamptz not null default now(),
  primary key (project, person)
);

alter table public.project_people drop constraint if exists project_people_role_list;
alter table public.project_people add constraint project_people_role_list check (role in ('manager', 'editor', 'reader'));

alter table public.project_people drop constraint if exists project_people_credit_shape;
alter table public.project_people add constraint project_people_credit_shape check (char_length(credit) <= 40);

alter table public.project_people drop constraint if exists project_people_shelves_list;
alter table public.project_people add constraint project_people_shelves_list
  check (
    shelves is null
    or (
      array_position(shelves, null) is null
      and shelves <@ array['concepts', 'lore', 'music', 'notes', 'links', 'docs', 'animate', 'board', 'timeline', 'gallery', 'people', 'chat']::text[]
    )
  );

create index if not exists project_people_person_idx on public.project_people (person);
create index if not exists project_people_added_by_idx on public.project_people (added_by);

alter table public.project_people enable row level security;
revoke all on public.project_people from public, anon, authenticated;

-- 3. The list ----------------------------------------------------------------------------------------------------------------------------

create table if not exists public.project_items (
  id uuid primary key default gen_random_uuid(),
  project uuid not null references public.projects (id) on delete cascade,
  shelf text not null,
  title text not null default '',
  body text not null default '',
  url text not null default '',
  file text,
  thumb text,
  file_bytes bigint,
  seconds double precision,
  lane text,
  on_date date,
  date_words text not null default '',
  assignee uuid references auth.users (id) on delete set null,
  position double precision not null,
  added_by uuid default auth.uid() references auth.users (id) on delete set null,
  added_label text not null default 'Unknown',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.project_items drop constraint if exists project_items_shelf_list;
alter table public.project_items add constraint project_items_shelf_list
  check (shelf in ('notes', 'links', 'concepts', 'gallery', 'music', 'board', 'timeline'));

alter table public.project_items drop constraint if exists project_items_words_shape;
alter table public.project_items add constraint project_items_words_shape
  check (char_length(title) <= 120 and char_length(body) <= 5000 and char_length(date_words) <= 60);

-- http or https only, so a row can never carry a script.
alter table public.project_items drop constraint if exists project_items_url_shape;
alter table public.project_items add constraint project_items_url_shape
  check (url = '' or (char_length(url) <= 2000 and url ~* '^https?://\S+$'));

-- A note needs a title; a link needs an address and a title.
alter table public.project_items drop constraint if exists project_items_needs;
alter table public.project_items add constraint project_items_needs
  check ((shelf not in ('notes', 'links') or btrim(title) <> '') and (shelf <> 'links' or url <> ''));

-- A file and its small picture sit in this project's own folder for this shelf (so only CONCEPTS, GALLERY and MUSIC rows can have one).
alter table public.project_items drop constraint if exists project_items_file_shape;
alter table public.project_items add constraint project_items_file_shape
  check (
    (
      (file is null and thumb is null)
      or shelf in ('concepts', 'gallery', 'music')
    )
    and (
      file is null
      or file ~ ('^' || project::text || '/' || shelf || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|jpeg|webp|gif|mp3|m4a|ogg|wav|flac)$')
    )
    and (
      thumb is null
      or thumb ~ ('^' || project::text || '/' || shelf || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(png|jpg|jpeg|webp|gif)$')
    )
  );

-- (Not-a-number counts as bigger than everything here, so these refuse it too.)
alter table public.project_items drop constraint if exists project_items_numbers_shape;
alter table public.project_items add constraint project_items_numbers_shape
  check (
    (file_bytes is null or file_bytes between 0 and 20971520)
    and (seconds is null or (seconds >= 0 and seconds <= 86400))
    and "position" > '-Infinity'::double precision and "position" < 'Infinity'::double precision
  );

alter table public.project_items drop constraint if exists project_items_lane_list;
alter table public.project_items add constraint project_items_lane_list check (lane is null or lane in ('todo', 'doing', 'done'));

create index if not exists project_items_shelf_idx on public.project_items (project, shelf, "position");
create index if not exists project_items_added_by_idx on public.project_items (added_by);
create index if not exists project_items_assignee_idx on public.project_items (assignee);

alter table public.project_items enable row level security;
revoke all on public.project_items from public, anon, authenticated;

-- 4. Who may do what ---------------------------------------------------------------------------------------------------------------------
-- Security definer, so the rules below can ask about people without going round in circles. Each answers only about whoever is calling, and
-- a project that is missing answers the same as one the caller can't see. $1 is the project and $2 the shelf: their names are also column
-- names, so the numbers keep the two apart.

-- 'owner', 'manager', 'editor', 'reader', or null. What the caller is, banned or not; what a banned account may do is settled below.
create or replace function public.project_role(project uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p.owner = auth.uid() then 'owner'
    else (select r.role from public.project_people r where r.project = p.id and r.person = auth.uid())
  end
  from public.projects p
  where p.id = $1 and auth.uid() is not null and not public.is_guest();
$$;
revoke all on function public.project_role(uuid) from public, anon, authenticated;
grant execute on function public.project_role(uuid) to authenticated, service_role;

create or replace function public.can_read_project(project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not public.is_guest() and exists (
    select 1 from public.projects p
    where p.id = $1
      and (
        p.visibility = 'public'
        or (p.visibility = 'members' and auth.uid() is not null)
        or public.project_role(p.id) is not null
      )
  );
$$;
revoke all on function public.can_read_project(uuid) from public, anon, authenticated;
grant execute on function public.can_read_project(uuid) to anon, authenticated, service_role;

-- Settings and people: the owner and managers, unless banned.
create or replace function public.can_manage_project(project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and not public.is_guest()
    and not public.is_banned()
    and coalesce(public.project_role($1) in ('owner', 'manager'), false);
$$;
revoke all on function public.can_manage_project(uuid) from public, anon, authenticated;
grant execute on function public.can_manage_project(uuid) to authenticated, service_role;

create or replace function public.can_read_shelf(project uuid, shelf text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.can_read_project($1) and exists (
    select 1 from public.projects p
    where p.id = $1 and ($2 = any (p.shelves) or public.project_role(p.id) in ('owner', 'manager'))
  );
$$;
revoke all on function public.can_read_shelf(uuid, text) from public, anon, authenticated;
grant execute on function public.can_read_shelf(uuid, text) to anon, authenticated, service_role;

create or replace function public.can_edit_shelf(project uuid, shelf text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
    and not public.is_guest()
    and not public.is_banned()
    and exists (
      select 1 from public.projects p
      where p.id = $1
        and $2 = any (p.shelves)
        and (
          p.owner = auth.uid()
          or exists (
            select 1 from public.project_people r
            where r.project = p.id
              and r.person = auth.uid()
              and (r.role = 'manager' or (r.role = 'editor' and (r.shelves is null or $2 = any (r.shelves))))
          )
        )
    );
$$;
revoke all on function public.can_edit_shelf(uuid, text) from public, anon, authenticated;
grant execute on function public.can_edit_shelf(uuid, text) to authenticated, service_role;

-- 5. Guards ------------------------------------------------------------------------------------------------------------------------------

-- Each shelf once, in the order the site lists them. One the site doesn't know is kept, so the table's own rule refuses it.
create or replace function public.project_shelves_tidy(given text[])
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array(
    select s from unnest($1) as u (s)
    group by s
    order by array_position(
      array['concepts', 'lore', 'music', 'notes', 'links', 'docs', 'animate', 'board', 'timeline', 'gallery', 'people', 'chat']::text[], s
    )
  );
$$;
revoke all on function public.project_shelves_tidy(text[]) from public, anon, authenticated;

-- The name an account goes by now, for the labels.
create or replace function public.project_name_of(account uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select nullif(btrim(p.display_name), '') from public.profiles p where p.id = $1), 'Unknown');
$$;
revoke all on function public.project_name_of(uuid) from public, anon, authenticated;

-- A name as an address, the same as docSlug in app/lib/docs/rules.ts.
create or replace function public.project_slug_base(name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select rtrim(left(btrim(
    regexp_replace(
      lower(regexp_replace(normalize($1, NFKD), '[\u0300-\u036F]', '', 'g') collate "C"),
      '[^a-z0-9]+', '-', 'g'
    ), '-'), 60), '-');
$$;
revoke all on function public.project_slug_base(text) from public, anon, authenticated;

-- A project's owner and address are the database's. Making one takes a turn, so two made at once can't get one address or pass the limit.
create or replace function public.projects_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  base text;
  tail text;
  try text;
  n integer := 1;
begin
  new.name := btrim(regexp_replace(new.name, '\s+', ' ', 'g'));
  new.line := btrim(regexp_replace(new.line, '\s+', ' ', 'g'));
  if new.shelves is not null then
    new.shelves := public.project_shelves_tidy(new.shelves);
  end if;
  new.updated_at := now();

  if tg_op = 'UPDATE' then
    new.id := old.id;
    new.slug := old.slug;
    new.owner := old.owner;
    new.owner_label := old.owner_label;
    new.created_at := old.created_at;
    return new;
  end if;

  if me is not null then
    new.owner := me;
  end if;
  new.owner_label := public.project_name_of(new.owner);
  new.created_at := now();

  perform pg_advisory_xact_lock(hashtextextended('member-projects', 0));

  if (select count(*) from public.projects p where p.owner = new.owner) >= 20 then
    raise exception 'that is 20 projects, the most one person can have';
  end if;

  base := coalesce(nullif(public.project_slug_base(new.name), ''), 'project');
  try := base;
  while try in ('debaser', 'cyclical-omega', 'new') or exists (select 1 from public.projects p where p.slug = try) loop
    n := n + 1;
    tail := '-' || n::text;
    try := rtrim(left(base, 60 - char_length(tail)), '-') || tail;
  end loop;
  new.slug := try;
  return new;
end;
$$;
revoke all on function public.projects_guard() from public, anon, authenticated;

drop trigger if exists projects_guard on public.projects;
create trigger projects_guard before insert or update on public.projects
  for each row execute function public.projects_guard();

-- People: real accounts only, never the owner, never somebody who has blocked whoever is adding them, at most 100 a project.
create or replace function public.project_people_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  new.credit := btrim(regexp_replace(new.credit, '\s+', ' ', 'g'));
  -- Not set means all shelves, so it stays not set.
  if new.shelves is not null then
    new.shelves := public.project_shelves_tidy(new.shelves);
  end if;

  if tg_op = 'UPDATE' then
    if me is not null and old.person = me and (new.role is distinct from old.role or new.shelves is distinct from old.shelves) then
      raise exception 'nobody changes their own role or shelves' using errcode = '42501';
    end if;
    new.project := old.project;
    new.person := old.person;
    new.label := old.label;
    new.added_at := old.added_at;
    -- It may still go empty: that is the database itself, when the account that added them is deleted.
    if new.added_by is not null then
      new.added_by := old.added_by;
    end if;
    return new;
  end if;

  -- Asked first, so the answers below tell an outsider nothing about a project.
  if me is not null and not public.can_manage_project(new.project) then
    raise exception 'only the owner and managers add people' using errcode = '42501';
  end if;
  if me is not null then
    new.added_by := me;
  end if;
  new.added_at := now();

  if exists (select 1 from public.projects p where p.id = new.project and p.owner = new.person) then
    raise exception 'the owner is already on it';
  end if;
  if not exists (select 1 from auth.users u where u.id = new.person and not coalesce(u.is_anonymous, false)) then
    raise exception 'no such account';
  end if;
  if new.added_by is not null and public.has_blocked(new.person, new.added_by) then
    raise exception 'you can''t add this person' using errcode = '42501';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('project-people:' || new.project::text, 0));
  if (select count(*) from public.project_people r where r.project = new.project) >= 100 then
    raise exception 'that is 100 people, the most a project can have';
  end if;

  new.label := public.project_name_of(new.person);
  return new;
end;
$$;
revoke all on function public.project_people_guard() from public, anon, authenticated;

drop trigger if exists project_people_guard on public.project_people;
create trigger project_people_guard before insert or update on public.project_people
  for each row execute function public.project_people_guard();

-- Rows: at most 1000 a project, last in the order unless told a place, and never moved to another project or shelf.
create or replace function public.project_items_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  held bigint;
  furthest double precision;
begin
  new.title := btrim(regexp_replace(new.title, '\s+', ' ', 'g'));
  new.date_words := btrim(regexp_replace(new.date_words, '\s+', ' ', 'g'));
  new.updated_at := now();

  if tg_op = 'UPDATE' then
    new.id := old.id;
    new.project := old.project;
    new.shelf := old.shelf;
    new.added_label := old.added_label;
    new.created_at := old.created_at;
    -- It may still go empty: that is the database itself, when the account that added the row is deleted.
    if new.added_by is not null then
      new.added_by := old.added_by;
    end if;
    if new."position" is null then
      new."position" := old."position";
    end if;
  else
    -- Asked first, so the answers below tell an outsider nothing about a project.
    if me is not null and not public.can_edit_shelf(new.project, new.shelf) then
      raise exception 'you can''t add to this shelf' using errcode = '42501';
    end if;
    if me is not null then
      new.added_by := me;
    end if;
    new.added_label := public.project_name_of(new.added_by);
    new.created_at := now();

    perform pg_advisory_xact_lock(hashtextextended('project-items:' || new.project::text, 0));
    select count(*), max(i."position") into held, furthest from public.project_items i where i.project = new.project;
    if held >= 1000 then
      raise exception 'that is 1000 rows, the most a project can have';
    end if;
    if new."position" is null then
      new."position" := greatest(coalesce(furthest, 0), 0) + 1;
    end if;
  end if;

  -- A card is for somebody on the project.
  if new.assignee is not null and (tg_op = 'INSERT' or new.assignee is distinct from old.assignee)
    and not exists (select 1 from public.projects p where p.id = new.project and p.owner = new.assignee)
    and not exists (select 1 from public.project_people r where r.project = new.project and r.person = new.assignee) then
    raise exception 'that person is not on the project';
  end if;

  return new;
end;
$$;
revoke all on function public.project_items_guard() from public, anon, authenticated;

drop trigger if exists project_items_guard on public.project_items;
create trigger project_items_guard before insert or update on public.project_items
  for each row execute function public.project_items_guard();

-- 6. Rules: projects ---------------------------------------------------------------------------------------------------------------------

-- Signed out, only these columns: no owner, no name. A visitor's page must ask for columns by name.
grant select (id, slug, name, line, cover, colour, visibility, shelves, created_at, updated_at) on public.projects to anon;
grant select on public.projects to authenticated;
grant insert (name, line, colour, visibility, shelves) on public.projects to authenticated;
grant update (name, line, cover, colour, visibility, shelves) on public.projects to authenticated;
grant delete on public.projects to authenticated;

drop policy if exists "projects seen by visitors" on public.projects;
create policy "projects seen by visitors" on public.projects
  for select to anon using (visibility = 'public');

-- Read off the row itself where it can be, so a project just made can be handed back by the same insert (the function sees the table as it
-- stood before, when the new row was not there yet).
drop policy if exists "projects seen by who may" on public.projects;
create policy "projects seen by who may" on public.projects
  for select to authenticated
  using (visibility in ('public', 'members') or owner = (select auth.uid()) or public.can_read_project(id));

drop policy if exists "projects made by accounts" on public.projects;
create policy "projects made by accounts" on public.projects
  for insert to authenticated
  with check (owner = (select auth.uid()) and not (select public.is_guest()) and not (select public.is_banned()));

drop policy if exists "projects changed by owner and managers" on public.projects;
create policy "projects changed by owner and managers" on public.projects
  for update to authenticated
  using (public.can_manage_project(id))
  with check (public.can_manage_project(id));

drop policy if exists "projects removed by owner or moderator" on public.projects;
create policy "projects removed by owner or moderator" on public.projects
  for delete to authenticated
  using (
    not (select public.is_guest())
    and case
      when owner = (select auth.uid()) then not (select public.is_banned())
      else (select public.is_admin()) and public.can_read_project(id)
    end
  );

drop policy if exists "guests stay out" on public.projects;
create policy "guests stay out" on public.projects as restrictive for select to authenticated using (not (select public.is_guest()));

-- 7. Rules: people -----------------------------------------------------------------------------------------------------------------------

-- Signed out: nothing at all (project_credits below is a visitor's only way to the names).
grant select on public.project_people to authenticated;
grant insert (project, person, role, credit, shelves) on public.project_people to authenticated;
grant update (role, credit, shelves) on public.project_people to authenticated;
grant delete on public.project_people to authenticated;

-- PEOPLE is a shelf like the others: off, only the owner and managers see it. Everybody sees their own row.
drop policy if exists "project people seen with the shelf" on public.project_people;
create policy "project people seen with the shelf" on public.project_people
  for select to authenticated
  using (person = (select auth.uid()) or public.can_read_shelf(project, 'people'));

drop policy if exists "project people added by owner and managers" on public.project_people;
create policy "project people added by owner and managers" on public.project_people
  for insert to authenticated
  with check (public.can_manage_project(project));

drop policy if exists "project people changed by owner and managers" on public.project_people;
create policy "project people changed by owner and managers" on public.project_people
  for update to authenticated
  using (public.can_manage_project(project))
  with check (public.can_manage_project(project));

drop policy if exists "project people leave or are removed" on public.project_people;
create policy "project people leave or are removed" on public.project_people
  for delete to authenticated
  using (not (select public.is_guest()) and (person = (select auth.uid()) or public.can_manage_project(project)));

drop policy if exists "guests stay out" on public.project_people;
create policy "guests stay out" on public.project_people as restrictive for select to authenticated using (not (select public.is_guest()));

-- 8. Rules: the list ---------------------------------------------------------------------------------------------------------------------

-- Signed out, only these columns: not who added a row, nor who it is for.
grant select (
  id, project, shelf, title, body, url, file, thumb, file_bytes, seconds, lane, on_date, date_words, "position", created_at, updated_at
) on public.project_items to anon;
grant select on public.project_items to authenticated;
grant insert (project, shelf, title, body, url, file, thumb, file_bytes, seconds, lane, on_date, date_words, assignee, "position")
  on public.project_items to authenticated;
grant update (title, body, url, file, thumb, file_bytes, seconds, lane, on_date, date_words, assignee, "position")
  on public.project_items to authenticated;
grant delete on public.project_items to authenticated;

drop policy if exists "project items seen with the shelf" on public.project_items;
create policy "project items seen with the shelf" on public.project_items
  for select to anon, authenticated
  using (public.can_read_shelf(project, shelf));

drop policy if exists "project items added by shelf editors" on public.project_items;
create policy "project items added by shelf editors" on public.project_items
  for insert to authenticated
  with check (public.can_edit_shelf(project, shelf));

drop policy if exists "project items changed by shelf editors" on public.project_items;
create policy "project items changed by shelf editors" on public.project_items
  for update to authenticated
  using (public.can_edit_shelf(project, shelf))
  with check (public.can_edit_shelf(project, shelf));

drop policy if exists "project items removed by shelf editors" on public.project_items;
create policy "project items removed by shelf editors" on public.project_items
  for delete to authenticated
  using (public.can_edit_shelf(project, shelf));

drop policy if exists "guests stay out" on public.project_items;
create policy "guests stay out" on public.project_items as restrictive for select to authenticated using (not (select public.is_guest()));

-- 9. Names -------------------------------------------------------------------------------------------------------------------------------
-- The names people go by now. Signed out, somebody who hides their name from visitors, or whose account is gone, is ANONYMOUS with no id.
-- Nothing comes back for a project, or a shelf, the caller can't read.

-- The owner first, then the people in the order they were added. `part` is 'owner' or 'person'.
create or replace function public.project_credits(project uuid)
returns table (part text, person uuid, name text, role text, credit text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.part,
    case when auth.uid() is null and not coalesce(f.show_name_to_visitors, false) then null else c.account end,
    case
      when auth.uid() is null and not coalesce(f.show_name_to_visitors, false) then 'ANONYMOUS'
      else coalesce(nullif(btrim(f.display_name), ''), c.label)
    end,
    c.standing,
    c.words
  from (
    select 'owner'::text as part, p.owner as account, p.owner_label as label, 'owner'::text as standing, ''::text as words,
      0 as place, p.created_at as since
    from public.projects p
    where p.id = $1 and public.can_read_project(p.id)
    union all
    select 'person'::text, r.person, r.label, r.role, r.credit, 1, r.added_at
    from public.project_people r
    where r.project = $1 and public.can_read_shelf($1, 'people')
  ) c
  left join public.profiles f on f.id = c.account
  order by c.place, c.since, c.account;
$$;
revoke all on function public.project_credits(uuid) from public, anon, authenticated;
grant execute on function public.project_credits(uuid) to anon, authenticated, service_role;

-- Who added each row, on the shelves the caller can read.
create or replace function public.project_item_names(project uuid)
returns table (item uuid, person uuid, name text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    i.id,
    case when auth.uid() is null and not coalesce(f.show_name_to_visitors, false) then null else i.added_by end,
    case
      when auth.uid() is null and not coalesce(f.show_name_to_visitors, false) then 'ANONYMOUS'
      else coalesce(nullif(btrim(f.display_name), ''), i.added_label)
    end
  from public.projects p
  join public.project_items i on i.project = p.id
  left join public.profiles f on f.id = i.added_by
  where p.id = $1
    and public.can_read_project($1)
    and (i.shelf = any (p.shelves) or public.project_role($1) in ('owner', 'manager'))
  order by i.shelf, i."position", i.id;
$$;
revoke all on function public.project_item_names(uuid) from public, anon, authenticated;
grant execute on function public.project_item_names(uuid) to anon, authenticated, service_role;

-- 10. Files ------------------------------------------------------------------------------------------------------------------------------

-- May this account add a file to this project now? The big drive has 50 GB free by a reading under 30 minutes old, this account added fewer
-- than 300 files and 500 MB here in the last minute, and the project's files come to under 2 GB. A function, because a rule on
-- storage.objects may not read storage.objects (20261106023721_stream_art_upload_rule.sql). Somebody not on the project is answered no.
create or replace function public.project_upload_allowed(project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(public.project_role($1) in ('owner', 'manager', 'editor'), false)
    and exists (
      select 1 from public.animate_disk d
      where d.free_bytes >= 53687091200 and d.read_at > now() - interval '30 minutes'
    )
    and (
      select count(*) < 300 and coalesce(sum(coalesce((o.metadata ->> 'size')::bigint, 0)), 0) < 524288000
      from storage.objects o
      where o.bucket_id = 'project-files'
        and o.owner_id = (auth.uid())::text
        and o.created_at > now() - interval '1 minute'
    )
    and (
      select coalesce(sum(coalesce((o.metadata ->> 'size')::bigint, 0)), 0) < 2147483648
      from storage.objects o
      where o.bucket_id = 'project-files' and o.name like $1::text || '/%'
    );
$$;
revoke all on function public.project_upload_allowed(uuid) from public, anon, authenticated;
grant execute on function public.project_upload_allowed(uuid) to authenticated, service_role;

-- A file's address taken apart: {project, folder}, or null for anything not laid out <project>/<folder>/<uuid>.<ext>. Pictures go in every
-- folder; sound only in music.
create or replace function public.project_file_parts(file text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    regexp_match($1, '^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/(concepts|gallery|music|cover)/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:png|jpg|jpeg|webp|gif)$'),
    regexp_match($1, '^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/(music)/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:mp3|m4a|ogg|wav|flac)$')
  );
$$;
revoke all on function public.project_file_parts(text) from public, anon, authenticated;

-- May the caller add this file? A cover: the owner and managers. The rest: whoever may edit that shelf.
create or replace function public.project_file_addable(file text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  parts text[] := public.project_file_parts($1);
begin
  if parts is null or auth.uid() is null or public.is_guest() or public.is_banned() then
    return false;
  end if;
  if parts[2] = 'cover' then
    if not public.can_manage_project(parts[1]::uuid) then return false; end if;
  elsif not public.can_edit_shelf(parts[1]::uuid, parts[2]) then
    return false;
  end if;
  return public.project_upload_allowed(parts[1]::uuid);
end;
$$;
revoke all on function public.project_file_addable(text) from public, anon, authenticated;
grant execute on function public.project_file_addable(text) to authenticated, service_role;

-- May the caller delete this file? Whoever uploaded it, the project's owner and managers, or a moderator who can see the project.
create or replace function public.project_file_removable(file text, uploader text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  parts text[] := public.project_file_parts($1);
begin
  if parts is null or auth.uid() is null or public.is_guest() then
    return false;
  end if;
  if public.is_admin() and public.can_read_project(parts[1]::uuid) then
    return true;
  end if;
  if public.is_banned() then
    return false;
  end if;
  return coalesce($2 = (auth.uid())::text, false) or public.can_manage_project(parts[1]::uuid);
end;
$$;
revoke all on function public.project_file_removable(text, text) from public, anon, authenticated;
grant execute on function public.project_file_removable(text, text) to authenticated, service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-files', 'project-files', true, 20971520, array[
  'image/png', 'image/jpeg', 'image/webp', 'image/gif',
  'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/flac', 'audio/x-flac'
])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Only for those who may delete it: Storage has to find a file before it can delete it. Nobody else can list anything.
drop policy if exists "project files seen by who may delete them" on storage.objects;
create policy "project files seen by who may delete them" on storage.objects
  for select to authenticated
  using (bucket_id = 'project-files' and public.project_file_removable(name, owner_id));

drop policy if exists "project files added by shelf editors" on storage.objects;
create policy "project files added by shelf editors" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'project-files' and public.project_file_addable(name));

drop policy if exists "project files deletable" on storage.objects;
create policy "project files deletable" on storage.objects
  for delete to authenticated
  using (bucket_id = 'project-files' and public.project_file_removable(name, owner_id));

-- No change rule: a file is never replaced.

-- To check after the push:
--   select tablename, policyname, permissive, cmd, roles from pg_policies where tablename in ('projects', 'project_people', 'project_items') order by 1, 2;
--   select policyname, cmd, roles from pg_policies where schemaname = 'storage' and policyname like 'project files%' order by 1;
--   select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'project-files';
--   select table_name, column_name from information_schema.column_privileges where grantee = 'anon' and table_name in ('projects', 'project_people', 'project_items') order by 1, 2;
--     (no owner, owner_label, added_by, added_label or assignee, and no project_people at all)
--   select proname, prosecdef, proacl from pg_proc where pronamespace = 'public'::regnamespace and (proname like 'project%' or proname in ('can_read_project', 'can_manage_project', 'can_read_shelf', 'can_edit_shelf')) order by 1;
--   select n, public.project_slug_base(n) from unnest(array['THE GLASS CORRIDOR', 'Café  Olé!', '---', 'DEBASER']) n;
--     (the-glass-corridor, cafe-ole, nothing, debaser)
--   node Temp/check-storage-rules.cjs ; node Temp/check-guests.cjs
