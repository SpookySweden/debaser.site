-- Made-up people and two rooms, and the way each person asks: as the site's web route does, through the gate first. (room-link.sh)
create schema t;
grant usage on schema t to anon, authenticated;
create function t.id(n int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
-- One request by person `n` (0: nobody signed in), at `place` of the web route; its answer as text, or the refusal's code.
create function t.ask(n int, place text, q text, method text default 'POST') returns text language plpgsql as $$
declare got text; guest boolean := coalesce((select is_anonymous from auth.users where id = t.id(n)), false);
begin
  begin
    perform set_config('request.jwt.claims', case when n = 0 then '' else json_build_object('sub', t.id(n), 'role', 'authenticated', 'is_anonymous', guest)::text end, true);
    perform set_config('request.path', place, true), set_config('request.method', method, true);
    execute 'set local role ' || case when n = 0 then 'anon' else 'authenticated' end;
    perform public.guest_request_gate();
    execute q into got;
    execute 'reset role';
  exception when others then got := 'refused ' || sqlstate;
  end;
  perform set_config('request.jwt.claims', '', true);
  return got;
end $$;
create function t.link(n int, secret text) returns text language sql as $$ select t.ask(n, '/rpc/watch_join_link', format('select public.watch_join_link(%L)::text', secret)) $$;
create function t.ok(what text, got text, want text) returns text language plpgsql as $$
begin
  if got is distinct from want then raise exception 'FAILED: %: % and not %', what, coalesce(got, 'nothing'), coalesce(want, 'nothing'); end if;
  return 'ok ' || what || ': ' || coalesce(got, 'nothing');
end $$;
create table t.said (who int, secret text);
insert into auth.users (id, email, raw_user_meta_data) select t.id(n), 'p' || n || '@example.test', json_build_object('display_name', 'PERSON ' || n)::jsonb from generate_series(1, 6) n;
insert into auth.users (id, is_anonymous) select t.id(n), true from generate_series(11, 16) n;
insert into public.watch_rooms (id, host_id, original_host_id, original_host_label, origin, is_public, privacy)
  values (t.id(101), t.id(1), t.id(1), 'PERSON 1', 'music', false, 'private'), (t.id(102), t.id(2), t.id(2), 'PERSON 2', 'music', false, 'private');
insert into t.said select n, t.ask(n, '/rpc/watch_own_link', 'select public.watch_own_link(false)') from generate_series(1, 2) n;
insert into public.watch_messages (room_id, author_id, author_label, body) values (t.id(101), t.id(1), 'PERSON 1', 'HELLO IN ONE'), (t.id(102), t.id(2), 'PERSON 2', 'HELLO IN TWO');
create function t.secret(n int) returns text language sql as $$ select secret from t.said where who = n $$;
