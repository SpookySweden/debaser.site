#!/usr/bin/env bash
# Change A (member projects) run on a THROWAWAY Postgres, twice over, then asked as every kind of person. Only on GitHub's computers
# (node scripts/fleet.cjs PROJDB -- "bash Temp/db/project-rules.sh"): it starts the machine's own Postgres and makes a database in it.
#   BREAK="<sql>" runs that after the migration, to show the questions catch a broken rule.
set -euo pipefail
[ "${FLEET:-}" = "1" ] || { echo "only on the fleet: it starts a database server"; exit 1; }
sudo systemctl start postgresql.service
db() { sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d rules "$@" > /dev/null; }
sudo -u postgres createdb -E UTF8 -T template0 rules
db < Temp/db/project-rules-stub.sql
db < supabase/migrations/20261224063129_member_projects.sql
db < supabase/migrations/20261224063129_member_projects.sql
echo "ok the migration runs, and runs again"
if [ -n "${BREAK:-}" ]; then echo "$BREAK" | db; fi
sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d rules < Temp/db/project-rules-test.sql > /tmp/rules.out 2>&1 || { grep -E "ERROR|FAILED|CONTEXT|LINE" /tmp/rules.out | head -20; exit 1; }
grep -E "^ok" /tmp/rules.out
