-- The little of Supabase that change A (member projects) stands on, for a THROWAWAY Postgres (project-rules.sh). Never run this on a real database.
-- The four questions (is_guest, is_banned, is_admin, has_blocked) are copied from the repository's own migrations and schema.sql.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;
create table auth.users (id uuid primary key, email text, is_anonymous boolean not null default false);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
grant usage on schema auth, public to anon, authenticated, service_role;

-- As Supabase does: a new table or function is open to everybody until a migration says otherwise, so a missed revoke shows here too.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Anonymous',
  show_name_to_visitors boolean not null default false,
  banned_at timestamptz
);
create table public.moderators (user_id uuid primary key);
create table public.blocks (blocker uuid not null, blocked uuid not null, primary key (blocker, blocked));

create function public.is_guest() returns boolean language sql stable set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'is_anonymous' = 'true', false);
$$;
create function public.is_banned(user_id uuid default auth.uid()) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles p where p.id = user_id and p.banned_at is not null);
$$;
create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.moderators m where m.user_id = auth.uid());
$$;
create function public.has_blocked(blocker uuid, blocked uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.blocks b where b.blocker = $1 and b.blocked = $2);
$$;
revoke all on function public.has_blocked(uuid, uuid) from public, anon, authenticated;

create table public.animate_disk (id boolean primary key default true, free_bytes bigint not null, read_at timestamptz not null default now());
alter table public.animate_disk enable row level security;
revoke all on public.animate_disk from public, anon, authenticated;

create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean not null default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (
  id serial primary key,
  bucket_id text not null,
  name text not null,
  owner_id text,
  metadata jsonb,
  created_at timestamptz not null default now()
);
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated;
grant select, insert, delete on storage.objects to anon, authenticated;
grant usage on sequence storage.objects_id_seq to anon, authenticated;
