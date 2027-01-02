#!/usr/bin/env bash
# supabase/pending/room_link_for_guests.sql and its undo, tried on a THROWAWAY Postgres with made-up people, on the repository's own schema and
# migrations; then again with one fault planted at a time, each of which the questions must catch. Only on GitHub's computers
# (node scripts/fleet.cjs ROOMLINK -- "bash Temp/db/room-link.sh"): it starts the machine's own Postgres and makes databases in it.
set -euo pipefail
[ "${FLEET:-}" = "1" ] || { echo "only on the fleet: it starts a database server"; exit 1; }
sudo systemctl start postgresql.service
D=base
db() { sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d "$D" "$@" > /dev/null; }
show() { sudo -u postgres psql -X -q -t -A -v ON_ERROR_STOP=1 -d "$D" "$@"; }
ask() { if show < "$1" > /tmp/out 2>&1; then return 0; fi; grep -E "ERROR|FAILED|CONTEXT" /tmp/out | head -5 > /tmp/why; return 1; }
sudo -u postgres createdb -E UTF8 -T template0 base
db < Temp/db/room-link-stub.sql
# Every statement that can run here does; what stands on a part of Supabase that isn't here is counted, and what matters is held below.
for f in supabase/schema.sql supabase/migrations/*.sql; do sudo -u postgres psql -X -q -d base < "$f" > /dev/null 2> /tmp/e || true; grep "ERROR" /tmp/e | sed "s|^|$(basename "$f"): |" >> /tmp/errors || true; done
echo "statements that could not run here: $(wc -l < /tmp/errors)"; grep -iE "watch|guest|room|handle_new|profiles|blocks" /tmp/errors | head -20 || true
# The functions asked here are the ones the site runs (read there, 2 January 2027).
echo "select string_agg(n.f || ' ' || n.m, ', ') from (values ('guest_request_gate','a262ae65617faf451fc0282440c0109a'), ('guest_set_name','29febad631d8dbfba507b046106c9120'), ('is_guest','7cdf24353d78365362bc4d0648ec3774'),
  ('is_room_member','73cd45d79861e79b232a00d0e72be583'), ('room_may_talk','0325e96a25fd62228c6f56ef8dac26fe'), ('watch_join','3444b58b2dcbaefb3612cf34e5045d38'), ('watch_join_link','5778cba24a1cf6bc6180700b4c367671'),
  ('watch_remove_member','f8ba71842ab4abdbabdc59ac2e5bd61c'), ('watch_room_door','61ddb64d3ced07f0d7095533b8799cea')) n(f, m)
  where not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = n.f and md5(replace(p.prosrc, chr(13), '')) = n.m);" | show > /tmp/other
[ -z "$(tr -d '[:space:]' < /tmp/other)" ] || { echo "FAILED: not the site's own: $(cat /tmp/other)"; exit 1; }
echo "ok the nine functions asked here are the site's own, letter for letter"
db < Temp/db/room-link-world.sql
fns() { echo "select string_agg(pg_get_functiondef(oid) || coalesce(proacl::text, ''), '|' order by proname) from pg_proc where proname in ('guest_request_gate', 'watch_join_link') and pronamespace = 'public'::regnamespace;" | show | md5sum; }
fns > /tmp/fns.before
ask Temp/db/room-link-before.sql || { cat /tmp/why; exit 1; }
grep "^ok" /tmp/out
db < supabase/pending/room_link_for_guests.sql
db < supabase/pending/room_link_for_guests.sql
echo "ok the change runs, and runs again"
copy() { sudo -u postgres createdb -T base "$1"; D=$1; }

copy clean
ask Temp/db/room-link-test.sql || { cat /tmp/why; exit 1; }
grep "^ok" /tmp/out

# One fault at a time, by changing one line of a function, or one right.
fault() { # name, function, from, to
  copy "$1"
  echo "do \$f\$ declare d text := pg_get_functiondef('public.$2'::regprocedure); begin if position(\$a\$$3\$a\$ in d) = 0 then raise exception 'no such line'; end if; execute replace(d, \$a\$$3\$a\$, \$b\$$4\$b\$); end \$f\$;" | db
  caught "$1"
}
caught() { if ask Temp/db/room-link-test.sql; then echo "FAILED: the fault '$1' was not caught"; exit 1; fi; grep -q "FAILED:" /tmp/why || { cat /tmp/why; exit 1; }; echo "ok fault '$1' caught: $(grep -o 'FAILED:.*' /tmp/why | head -1)"; }
fault any_secret_opens 'watch_join_link(text)' 'where l.token = link and' 'where left(l.token, 0) = left(link, 0) and'
fault half_a_secret_opens 'watch_join_link(text)' 'where l.token = link and' 'where starts_with(l.token, link) and'
fault guesses_without_end 'watch_join_link(text)' 'attempt.tries + 1 >= 10' 'attempt.tries + 1 >= 10000'
fault put_out_comes_back 'watch_join_link(text)' 'm.user_id = caller and m.removed_at is not null' 'm.user_id = caller and false'
fault blocked_comes_in 'watch_join_link(text)' 'b.blocked = caller' 'false'
fault gate_wide_open 'guest_request_gate()' 'if not public.is_guest() then return; end if;' 'return;'
fault one_member_sees_all 'is_room_member(uuid)' 'm.room_id = room and ' ''
copy secrets_readable; echo "grant select on public.watch_room_links to authenticated; create policy x on public.watch_room_links for select using (true);" | db; caught secrets_readable
copy rooms_listed; echo "create policy x on public.watch_rooms for select using (true);" | db; caught rooms_listed

copy undone
db < supabase/pending/room_link_for_guests_undo.sql
db < supabase/pending/room_link_for_guests_undo.sql
fns | diff /tmp/fns.before - > /dev/null || { echo "FAILED: the undo left something behind"; exit 1; }
[ "$(echo "select to_regclass('public.watch_link_tries') is null;" | show)" = "t" ] || { echo "FAILED: the undo left the count"; exit 1; }
ask Temp/db/room-link-before.sql || { cat /tmp/why; exit 1; }
echo "ok the undo runs, and runs again: both functions are what they were, letter for letter, and answer as today"
