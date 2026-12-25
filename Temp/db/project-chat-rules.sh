#!/usr/bin/env bash
# Change C (a project's chat) on a THROWAWAY Postgres: its rules asked as every kind of person, then its undo (the database is the shape
# it was, and it refuses once a line exists). Only on GitHub's computers:
#   node scripts/fleet.cjs PROJDB -- "bash Temp/db/project-chat-rules.sh"
#   BREAK="<sql>" runs that after the migration, to show the questions catch a broken rule.
set -euo pipefail
[ "${FLEET:-}" = "1" ] || { echo "only on the fleet: it starts a database server"; exit 1; }
sudo systemctl start postgresql.service
db() { sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d chatrules "$@" > /dev/null; }
show() { sudo -u postgres psql -X -q -t -A -v ON_ERROR_STOP=1 -d chatrules "$@"; }
sudo -u postgres createdb -E UTF8 -T template0 chatrules
M=supabase/migrations
C=$M/20261225200000_project_chat.sql
UNDO=supabase/cleanup/20261225-undo-project-chat.sql
db < Temp/db/project-rules-stub.sql
db < Temp/db/project-docs-rules-stub.sql
for f in 20261113022846_live_docs 20261224063129_member_projects; do db < $M/$f.sql; done
# The reports table and file_report as moderation made them, and the two block questions.
awk '/^create table if not exists public.reports \(/,/^grant select on public.reports to authenticated;/' $M/20261120090000_moderation.sql | db
awk '/^create or replace function public.file_report\(/,/^\$\$;/' $M/20261120090000_moderation.sql | db
echo "create or replace function public.blocked_by_me(person uuid) returns boolean language sql stable security definer set search_path = '' as \$\$ select exists (select 1 from public.blocks b where b.blocker = auth.uid() and b.blocked = person) \$\$;
grant execute on function public.blocked_by_me(uuid) to authenticated;
revoke all on function public.file_report(uuid, text, text, text, text) from public, anon; grant execute on function public.file_report(uuid, text, text, text, text) to authenticated;" | db
echo "select t.world();" | db
# A project with CHAT already among its shelves before the change: it is given its #general by the change itself.
echo "insert into public.projects (id, name, owner, visibility, shelves) values (t.doc('early'), 'Early', t.id('owner'), 'private', '{chat}');" | db
shape() { show < Temp/db/project-docs-shape.sql; }
shape > /tmp/shape.before
db < $C
db < $C
echo "ok the migration runs, and runs again"
if [ -n "${BREAK:-}" ]; then echo "$BREAK" | db; fi
# The undo, on a copy where nobody has spoken.
sudo -u postgres createdb -T chatrules chatundo
sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d chatundo < $UNDO > /dev/null
sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d chatundo < $UNDO > /dev/null
if ! diff /tmp/shape.before <(sudo -u postgres psql -X -q -t -A -d chatundo < Temp/db/project-docs-shape.sql) > /tmp/shape.diff; then head -20 /tmp/shape.diff; echo "RULE FAILED: the undo does not put the database back"; exit 1; fi
echo "ok the undo (run twice) puts the database back the shape it was"
sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d chatrules < Temp/db/project-chat-rules-test.sql > /tmp/chat.out 2>&1 || { grep -E "ERROR|FAILED|CONTEXT|LINE" /tmp/chat.out | head -20; exit 1; }
grep -oE "ok change C.*" /tmp/chat.out
shape > /tmp/shape.with
if sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d chatrules < $UNDO > /tmp/refused.out 2>&1; then echo "RULE FAILED: the undo ran with lines said"; exit 1; fi
grep -q "nothing was undone" /tmp/refused.out || { head -5 /tmp/refused.out; echo "RULE FAILED: the undo refused for another reason"; exit 1; }
diff /tmp/shape.with <(shape) > /dev/null || { echo "RULE FAILED: a refused undo changed something"; exit 1; }
echo "ok with lines said the undo refuses, and nothing changes"
