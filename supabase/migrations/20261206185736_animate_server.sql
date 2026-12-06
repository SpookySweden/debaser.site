-- ANIMATE on the server (SPEC-pixel-mode.md "The server plan", card R1206-05, push 5): every ANIMATE project kept on SERVER for its
-- owner, kept palettes, and a SHARE LINK per drawing. Luke's answers (2026-12-06 ~12:25Z, relayed by coordinator-1206): "cardbot part 5
-- 1b, on the big drive 2b 3c, we have a 4tb drive,  okay to all listed db changes". Applied only after his typed OK to this file and its
-- dry run, relayed by the coordinator, with `npm run db:backup` first.
--
-- What this adds, in plain words. Nothing existing is deleted or changed:
--   1. animate_projects: one row per ANIMATE project you keep on the server (its browser id, name, size, frames, speed, pixel or not,
--      made and changed, newest version, total size, a small picture for the list, and when you put it in the 30-day bin).
--   2. animate_versions: one row per saved version of a project (when, KEPT or not, its size, how many files, and its manifest file).
--   3. animate_palettes: one row per palette you keep (name, 1 to 256 #rrggbb colours, where it came from, its place in the list, starred).
--   4. animate_shares: one row per share link (which project and version, a fingerprint of the link's secret part: the secret itself is
--      never stored, on or off, download allowed or not, how often it was opened). One link that is on per project at a time.
--   5. animate_share_files: the files a share link may show (the version's manifest and the files it lists).
--   6. animate_share_opens: when each link was opened, kept an hour, for the 60-a-minute and 600-an-hour limit. Nobody can read it.
--   7. animate_disk: one row, the big drive's free space and when it was read, written by a SERVER task. Nobody can read it.
--   8. A private storage folder `animate` (each file up to 64 MB) laid out <you>/<project>/files/<fingerprint> and
--      <you>/<project>/versions/<version>.json. Supabase Storage on SERVER already keeps its files on I:, the 4 TB drive.
--   9. Three functions: may this account add a file now (the drive has 50 GB free, read in the last 30 minutes, and this account added
--      fewer than 300 files and 500 MB in the last minute); is this file shown by a link that is on; and open a share link.
-- Owner only, tables 1-5: only you can read, add, change or delete your own rows; a guest (a visitor let into a room without an account)
-- reads none; a banned account adds nothing. The owner is filled in by the database from who is signed in. Deleting the account deletes
-- its rows (its files stay until a clean-up in the supabase/cleanup/ pattern, with Luke's OK). Files: only you read, add and delete your
-- own; a file is never replaced (each name is its own fingerprint). Signed out, a file can be read only while a share link that is on
-- lists it; a link is opened only through animate_share_open, which needs the whole secret.
--
-- Re-runnable: tables, indexes and the folder if missing (the folder's settings are put back), constraints and policies dropped and
-- recreated by name, functions replaced, grants revoked before given.

-- 1. Projects ----------------------------------------------------------------------------------------------------------------------------

create table if not exists public.animate_projects (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  local_id text not null,
  name text not null,
  width integer not null,
  height integer not null,
  frames integer not null default 0,
  fps integer not null default 12,
  pixel boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  head_version uuid,
  total_bytes bigint not null default 0,
  thumb_path text,
  binned_at timestamptz
);

alter table public.animate_projects drop constraint if exists animate_projects_local_once;
alter table public.animate_projects add constraint animate_projects_local_once unique (owner, local_id);

alter table public.animate_projects drop constraint if exists animate_projects_local_shape;
alter table public.animate_projects add constraint animate_projects_local_shape check (char_length(local_id) between 1 and 80);

alter table public.animate_projects drop constraint if exists animate_projects_name_shape;
alter table public.animate_projects add constraint animate_projects_name_shape check (char_length(name) between 1 and 80);

alter table public.animate_projects drop constraint if exists animate_projects_size_shape;
alter table public.animate_projects add constraint animate_projects_size_shape
  check (width between 1 and 8192 and height between 1 and 8192 and frames between 0 and 100000 and fps between 1 and 120 and total_bytes >= 0);

-- The small picture is one of the project's own files.
alter table public.animate_projects drop constraint if exists animate_projects_thumb_shape;
alter table public.animate_projects add constraint animate_projects_thumb_shape
  check (thumb_path is null or thumb_path ~ ('^' || owner::text || '/' || id::text || '/files/[0-9a-f]{64}$'));

create index if not exists animate_projects_owner_idx on public.animate_projects (owner, updated_at desc);

alter table public.animate_projects enable row level security;

drop policy if exists "own animate projects readable" on public.animate_projects;
create policy "own animate projects readable" on public.animate_projects
  for select to authenticated using (owner = (select auth.uid()));

drop policy if exists "own animate projects addable" on public.animate_projects;
create policy "own animate projects addable" on public.animate_projects
  for insert to authenticated
  with check (owner = (select auth.uid()) and not (select public.is_guest()) and not (select public.is_banned()));

-- "own animate projects changeable" is made in section 2, once animate_versions exists (it reads it).

drop policy if exists "own animate projects deletable" on public.animate_projects;
create policy "own animate projects deletable" on public.animate_projects
  for delete to authenticated using (owner = (select auth.uid()));

drop policy if exists "guests stay out" on public.animate_projects;
create policy "guests stay out" on public.animate_projects as restrictive for select to authenticated using (not (select public.is_guest()));

revoke all on public.animate_projects from public, anon, authenticated;
grant select, insert, update, delete on public.animate_projects to authenticated;

-- 2. Versions ----------------------------------------------------------------------------------------------------------------------------

create table if not exists public.animate_versions (
  id uuid primary key default gen_random_uuid(),
  project uuid not null references public.animate_projects (id) on delete cascade,
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  kept boolean not null default false,
  bytes bigint not null default 0,
  files integer not null default 0,
  manifest_path text not null
);

alter table public.animate_versions drop constraint if exists animate_versions_manifest_once;
alter table public.animate_versions add constraint animate_versions_manifest_once unique (manifest_path);

-- The manifest's name is fixed by the row: <owner>/<project>/versions/<id>.json.
alter table public.animate_versions drop constraint if exists animate_versions_manifest_shape;
alter table public.animate_versions add constraint animate_versions_manifest_shape
  check (manifest_path = owner::text || '/' || project::text || '/versions/' || id::text || '.json');

alter table public.animate_versions drop constraint if exists animate_versions_size_shape;
alter table public.animate_versions add constraint animate_versions_size_shape check (bytes >= 0 and files >= 0);

create index if not exists animate_versions_project_idx on public.animate_versions (project, created_at desc);
create index if not exists animate_versions_owner_idx on public.animate_versions (owner);

-- The project's newest version; the project stays when a version goes.
alter table public.animate_projects drop constraint if exists animate_projects_head_version_fkey;
alter table public.animate_projects add constraint animate_projects_head_version_fkey
  foreign key (head_version) references public.animate_versions (id) on delete set null;

drop policy if exists "own animate projects changeable" on public.animate_projects;
-- The newest version must be one of this project's own.
create policy "own animate projects changeable" on public.animate_projects
  for update to authenticated
  using (owner = (select auth.uid()))
  with check (
    owner = (select auth.uid())
    and (head_version is null or exists (
      select 1 from public.animate_versions v where v.id = head_version and v.project = animate_projects.id and v.owner = (select auth.uid())
    ))
  );

alter table public.animate_versions enable row level security;

drop policy if exists "own animate versions readable" on public.animate_versions;
create policy "own animate versions readable" on public.animate_versions
  for select to authenticated using (owner = (select auth.uid()));

drop policy if exists "own animate versions addable" on public.animate_versions;
create policy "own animate versions addable" on public.animate_versions
  for insert to authenticated
  with check (
    owner = (select auth.uid()) and not (select public.is_guest()) and not (select public.is_banned())
    and exists (select 1 from public.animate_projects p where p.id = project and p.owner = (select auth.uid()))
  );

drop policy if exists "own animate versions changeable" on public.animate_versions;
create policy "own animate versions changeable" on public.animate_versions
  for update to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()) and exists (select 1 from public.animate_projects p where p.id = project and p.owner = (select auth.uid())));

drop policy if exists "own animate versions deletable" on public.animate_versions;
create policy "own animate versions deletable" on public.animate_versions
  for delete to authenticated using (owner = (select auth.uid()));

drop policy if exists "guests stay out" on public.animate_versions;
create policy "guests stay out" on public.animate_versions as restrictive for select to authenticated using (not (select public.is_guest()));

revoke all on public.animate_versions from public, anon, authenticated;
grant select, insert, update, delete on public.animate_versions to authenticated;

-- 3. Palettes ----------------------------------------------------------------------------------------------------------------------------

create table if not exists public.animate_palettes (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  colours text[] not null,
  source text,
  position integer not null default 0,
  starred boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.animate_palettes drop constraint if exists animate_palettes_name_shape;
alter table public.animate_palettes add constraint animate_palettes_name_shape check (char_length(name) between 1 and 60);

-- 1 to 256 colours, each #rrggbb in small letters, none empty, none holding a comma (each exactly 7 characters).
alter table public.animate_palettes drop constraint if exists animate_palettes_colours_shape;
alter table public.animate_palettes add constraint animate_palettes_colours_shape
  check (
    cardinality(colours) between 1 and 256
    and array_position(colours, null) is null
    and char_length(array_to_string(colours, '')) = 7 * cardinality(colours)
    and array_to_string(colours, ',') ~ '^#[0-9a-f]{6}(,#[0-9a-f]{6})*$'
  );

alter table public.animate_palettes drop constraint if exists animate_palettes_source_shape;
alter table public.animate_palettes add constraint animate_palettes_source_shape check (source is null or char_length(source) between 1 and 200);

create index if not exists animate_palettes_owner_idx on public.animate_palettes (owner, position);

alter table public.animate_palettes enable row level security;

drop policy if exists "own animate palettes readable" on public.animate_palettes;
create policy "own animate palettes readable" on public.animate_palettes
  for select to authenticated using (owner = (select auth.uid()));

drop policy if exists "own animate palettes addable" on public.animate_palettes;
create policy "own animate palettes addable" on public.animate_palettes
  for insert to authenticated
  with check (owner = (select auth.uid()) and not (select public.is_guest()) and not (select public.is_banned()));

drop policy if exists "own animate palettes changeable" on public.animate_palettes;
create policy "own animate palettes changeable" on public.animate_palettes
  for update to authenticated using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

drop policy if exists "own animate palettes deletable" on public.animate_palettes;
create policy "own animate palettes deletable" on public.animate_palettes
  for delete to authenticated using (owner = (select auth.uid()));

drop policy if exists "guests stay out" on public.animate_palettes;
create policy "guests stay out" on public.animate_palettes as restrictive for select to authenticated using (not (select public.is_guest()));

revoke all on public.animate_palettes from public, anon, authenticated;
grant select, insert, update, delete on public.animate_palettes to authenticated;

-- 4. Share links -------------------------------------------------------------------------------------------------------------------------

create table if not exists public.animate_shares (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project uuid not null references public.animate_projects (id) on delete cascade,
  version uuid references public.animate_versions (id) on delete set null,
  token_hash bytea not null,
  is_on boolean not null default true,
  allow_download boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  opens bigint not null default 0
);

alter table public.animate_shares drop constraint if exists animate_shares_token_once;
alter table public.animate_shares add constraint animate_shares_token_once unique (token_hash);

-- A SHA-256 is 32 bytes.
alter table public.animate_shares drop constraint if exists animate_shares_token_shape;
alter table public.animate_shares add constraint animate_shares_token_shape check (octet_length(token_hash) = 32);

create index if not exists animate_shares_owner_idx on public.animate_shares (owner, project);
-- One link that is on per project: NEW LINK turns the old one off first.
create unique index if not exists animate_shares_one_on_idx on public.animate_shares (project) where is_on;

alter table public.animate_shares enable row level security;

drop policy if exists "own animate shares readable" on public.animate_shares;
create policy "own animate shares readable" on public.animate_shares
  for select to authenticated using (owner = (select auth.uid()));

-- Only for your own project, and only at one of that project's own versions.
drop policy if exists "own animate shares addable" on public.animate_shares;
create policy "own animate shares addable" on public.animate_shares
  for insert to authenticated
  with check (
    owner = (select auth.uid()) and not (select public.is_guest()) and not (select public.is_banned())
    and exists (select 1 from public.animate_projects p where p.id = project and p.owner = (select auth.uid()))
    and (version is null or exists (select 1 from public.animate_versions v where v.id = version and v.project = animate_shares.project and v.owner = (select auth.uid())))
  );

drop policy if exists "own animate shares changeable" on public.animate_shares;
create policy "own animate shares changeable" on public.animate_shares
  for update to authenticated
  using (owner = (select auth.uid()))
  with check (
    owner = (select auth.uid())
    and exists (select 1 from public.animate_projects p where p.id = project and p.owner = (select auth.uid()))
    and (version is null or exists (select 1 from public.animate_versions v where v.id = version and v.project = animate_shares.project and v.owner = (select auth.uid())))
  );

drop policy if exists "own animate shares deletable" on public.animate_shares;
create policy "own animate shares deletable" on public.animate_shares
  for delete to authenticated using (owner = (select auth.uid()));

drop policy if exists "guests stay out" on public.animate_shares;
create policy "guests stay out" on public.animate_shares as restrictive for select to authenticated using (not (select public.is_guest()));

revoke all on public.animate_shares from public, anon, authenticated;
grant select, insert, update, delete on public.animate_shares to authenticated;

-- 5. The files a share link shows --------------------------------------------------------------------------------------------------------

create table if not exists public.animate_share_files (
  share uuid not null references public.animate_shares (id) on delete cascade,
  path text not null,
  owner uuid not null default auth.uid() references auth.users (id) on delete cascade,
  primary key (share, path)
);

create index if not exists animate_share_files_path_idx on public.animate_share_files (path);

alter table public.animate_share_files enable row level security;

drop policy if exists "own animate share files readable" on public.animate_share_files;
create policy "own animate share files readable" on public.animate_share_files
  for select to authenticated using (owner = (select auth.uid()));

-- Only into your own link, and only a file inside that link's own project folder.
drop policy if exists "own animate share files addable" on public.animate_share_files;
create policy "own animate share files addable" on public.animate_share_files
  for insert to authenticated
  with check (
    owner = (select auth.uid()) and not (select public.is_guest()) and not (select public.is_banned())
    and exists (
      select 1 from public.animate_shares s
      where s.id = share and s.owner = (select auth.uid())
        and path ~ ('^' || s.owner::text || '/' || s.project::text || '/(files/[0-9a-f]{64}|versions/[0-9a-f-]{36}\.json)$')
    )
  );

drop policy if exists "own animate share files deletable" on public.animate_share_files;
create policy "own animate share files deletable" on public.animate_share_files
  for delete to authenticated using (owner = (select auth.uid()));

drop policy if exists "guests stay out" on public.animate_share_files;
create policy "guests stay out" on public.animate_share_files as restrictive for select to authenticated using (not (select public.is_guest()));

revoke all on public.animate_share_files from public, anon, authenticated;
grant select, insert, delete on public.animate_share_files to authenticated;

-- 6. Opens, for the limit (written only by animate_share_open; nobody reads it) ------------------------------------------------------------

create table if not exists public.animate_share_opens (
  share uuid not null references public.animate_shares (id) on delete cascade,
  opened_at timestamptz not null default now()
);

create index if not exists animate_share_opens_share_idx on public.animate_share_opens (share, opened_at);

alter table public.animate_share_opens enable row level security;
revoke all on public.animate_share_opens from public, anon, authenticated;

-- 7. The big drive's free space (one row, written by a SERVER task as the database's own user; nobody reads it) ---------------------------

create table if not exists public.animate_disk (
  id boolean primary key default true,
  free_bytes bigint not null,
  read_at timestamptz not null default now()
);

alter table public.animate_disk drop constraint if exists animate_disk_one_row;
alter table public.animate_disk add constraint animate_disk_one_row check (id);

alter table public.animate_disk enable row level security;
revoke all on public.animate_disk from public, anon, authenticated;

-- 8. Functions ---------------------------------------------------------------------------------------------------------------------------

-- May this account add a file to `animate` now? The drive has 50 GB free by a reading under 30 minutes old (a dead reader can't hide a full
-- drive), and this account added fewer than 300 files and 500 MB there in the last minute. A function, because a rule on storage.objects
-- may not read storage.objects (20261106023721_stream_art_upload_rule.sql; Temp/check-storage-rules.cjs).
create or replace function public.animate_upload_allowed()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1 from public.animate_disk d
      where d.free_bytes >= 53687091200 and d.read_at > now() - interval '30 minutes'
    )
    and (
      select count(*) < 300 and coalesce(sum(coalesce((o.metadata ->> 'size')::bigint, 0)), 0) < 524288000
      from storage.objects o
      where o.bucket_id = 'animate'
        and o.owner_id = (auth.uid())::text
        and o.created_at > now() - interval '1 minute'
    );
$$;
revoke all on function public.animate_upload_allowed() from public, anon;
grant execute on function public.animate_upload_allowed() to authenticated, service_role;

-- Is this file listed by a share link that is on?
create or replace function public.animate_file_shared(file text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.animate_share_files f
      join public.animate_shares s on s.id = f.share
    where f.path = file and s.is_on and s.version is not null
  );
$$;
revoke all on function public.animate_file_shared(text) from public;
grant execute on function public.animate_file_shared(text) to anon, authenticated, service_role;

-- Open a share link by its whole secret (43 letters: 32 random bytes, base64url). Only a link that is on and points at a version answers:
-- the drawing's name, size, speed, frames, its manifest's path, and whether DOWNLOAD is allowed. Anything else answers null. At most 60
-- opens a minute and 600 an hour per link (answers {"busy": true}); opens older than an hour are cleared as it goes.
create or replace function public.animate_share_open(token text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  hit record;
  last_minute integer;
  last_hour integer;
begin
  if token is null or token !~ '^[A-Za-z0-9_-]{43}$' then
    return null;
  end if;

  select s.id, s.allow_download, v.manifest_path, p.name, p.width, p.height, p.fps, p.frames, p.pixel
    into hit
    from public.animate_shares s
      join public.animate_versions v on v.id = s.version
      join public.animate_projects p on p.id = s.project
    where s.token_hash = sha256(convert_to(token, 'UTF8')) and s.is_on;
  if not found then
    return null;
  end if;

  delete from public.animate_share_opens where share = hit.id and opened_at < now() - interval '1 hour';
  select count(*) filter (where opened_at > now() - interval '1 minute'), count(*)
    into last_minute, last_hour
    from public.animate_share_opens where share = hit.id;
  if last_minute >= 60 or last_hour >= 600 then
    return jsonb_build_object('busy', true);
  end if;

  insert into public.animate_share_opens (share) values (hit.id);
  update public.animate_shares set opens = opens + 1 where id = hit.id;

  return jsonb_build_object(
    'name', hit.name, 'width', hit.width, 'height', hit.height, 'fps', hit.fps, 'frames', hit.frames,
    'pixel', hit.pixel, 'manifest', hit.manifest_path, 'allow_download', hit.allow_download
  );
end;
$$;
revoke all on function public.animate_share_open(text) from public;
grant execute on function public.animate_share_open(text) to anon, authenticated, service_role;

-- 9. The folder and its rules ------------------------------------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('animate', 'animate', false, 67108864, array[
  'application/json', 'application/gzip', 'image/png', 'image/jpeg', 'image/webp', 'image/gif',
  'audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/webm', 'audio/mp4', 'audio/flac'
])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "own animate files readable" on storage.objects;
create policy "own animate files readable" on storage.objects
  for select to authenticated
  using (bucket_id = 'animate' and (storage.foldername(name))[1] = (select auth.uid())::text and not (select public.is_guest()));

-- Signed out or in: only a file a share link that is on lists.
drop policy if exists "shared animate files readable" on storage.objects;
create policy "shared animate files readable" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'animate' and public.animate_file_shared(name));

-- Into your own folder, inside one of your own projects, named by its fingerprint or as a version's manifest; within the limits above.
drop policy if exists "own animate files addable" on storage.objects;
create policy "own animate files addable" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'animate'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/(files/[0-9a-f]{64}|versions/[0-9a-f-]{36}\.json)$'
    and not (select public.is_guest()) and not (select public.is_banned())
    and exists (select 1 from public.animate_projects p where p.id::text = (storage.foldername(objects.name))[2] and p.owner = (select auth.uid()))
    and public.animate_upload_allowed()
  );

drop policy if exists "own animate files deletable" on storage.objects;
create policy "own animate files deletable" on storage.objects
  for delete to authenticated
  using (bucket_id = 'animate' and (storage.foldername(name))[1] = (select auth.uid())::text and not (select public.is_guest()));

-- No change rule: a file's name is its fingerprint, so a file is never replaced.

-- To check after the push:
--   select tablename, policyname, permissive, cmd from pg_policies where tablename like 'animate%' order by 1, 2;
--   select policyname, cmd, roles from pg_policies where schemaname = 'storage' and policyname like '%animate%' order by 1;
--   select id, public, file_size_limit, allowed_mime_types from storage.buckets where id = 'animate';
--   node Temp/check-storage-rules.cjs ; node Temp/check-guests.cjs
