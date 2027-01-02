-- The little of Supabase that the repository's own schema and migrations stand on, for a THROWAWAY Postgres (room-link.sh). Never run this on a
-- real database.
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls; create role authenticator nologin; create role supabase_admin nologin;
create schema extensions; create extension pgcrypto with schema extensions;
create schema auth; create schema storage; create schema realtime; create schema cron; create schema net; create schema vault;
grant usage on schema auth, public, storage, realtime, extensions to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
create table auth.users (id uuid primary key, email text, is_anonymous boolean not null default false, raw_user_meta_data jsonb, raw_app_meta_data jsonb, created_at timestamptz not null default now(),
  updated_at timestamptz, last_sign_in_at timestamptz, email_confirmed_at timestamptz, banned_until timestamptz, encrypted_password text);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt() ->> 'sub', '')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt() ->> 'role' $$;
create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid, owner_id text, metadata jsonb, created_at timestamptz default now());
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name, '/'))[1 : array_length(string_to_array(name, '/'), 1) - 1] $$;
create function storage.filename(name text) returns text language sql immutable as $$ select split_part(name, '/', -1) $$;
create table realtime.messages (id uuid default gen_random_uuid(), topic text, extension text, payload jsonb, event text, private boolean);
alter table realtime.messages enable row level security;
create function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic', true), '') $$;
create function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language sql as $$ select $$;
create table cron.job (jobid bigserial, jobname text, schedule text, command text);
create function cron.schedule(a text, b text, c text) returns bigint language sql as $$ select 1::bigint $$;
create function cron.unschedule(a text) returns boolean language sql as $$ select true $$;
create function cron.unschedule(a bigint) returns boolean language sql as $$ select true $$;
create view vault.decrypted_secrets as select null::text as name, null::text as decrypted_secret where false;
create publication supabase_realtime;
