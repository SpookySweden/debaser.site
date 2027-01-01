#!/usr/bin/env bash
# Change B (documents in a project) run on a THROWAWAY Postgres, twice over, on top of the real documents migrations and change A. Asks every
# kind of person about ordinary documents before and after it (the answers must be the same), then about a project's documents. Only on
# GitHub's computers:
#   node scripts/fleet.cjs PROJDB --also <this and the two .sql files, and the migration if git doesn't have it yet> -- "bash Temp/db/project-docs-rules.sh"
#   BREAK="<sql>" runs that after the migration, to show the questions catch a broken rule.
set -euo pipefail
[ "${FLEET:-}" = "1" ] || { echo "only on the fleet: it starts a database server"; exit 1; }
sudo systemctl start postgresql.service
db() { sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d docrules "$@" > /dev/null; }
show() { sudo -u postgres psql -X -q -t -A -v ON_ERROR_STOP=1 -d docrules "$@"; }
sudo -u postgres createdb -E UTF8 -T template0 docrules
M=supabase/migrations
db < Temp/db/project-rules-stub.sql
db < Temp/db/project-docs-rules-stub.sql
for f in 20261113022846_live_docs 20261113032500_doc_pictures_upload_rule 20261113133339_docs_rules_tightened \
  20261130221032_lore_pages_by_moderators 20261224063129_member_projects 20261225120000_docs_two_faults; do db < $M/$f.sql; done
echo "select t.world();" | db
echo "select t.ask_all('before');" | db
db < $M/20261225124232_project_documents.sql
db < $M/20261225124232_project_documents.sql
echo "ok the migration runs, and runs again"
if [ -n "${BREAK:-}" ]; then echo "$BREAK" | db; fi
echo "select t.ask_all('after');" | db
echo "select 'CHANGED for ' || who || ': ' || what || ': ' || coalesce(b.answer, 'nothing') || ' -> ' || coalesce(a.answer, 'nothing')
  from (select * from t.answers where stage = 'before') b full join (select * from t.answers where stage = 'after') a using (who, what)
  where a.answer is distinct from b.answer order by 1 limit 20;" | show > /tmp/changed.out
if [ -s /tmp/changed.out ]; then cat /tmp/changed.out; echo "RULE FAILED: ordinary documents answer differently"; exit 1; fi
echo "select 'ok ordinary documents and folders: ' || count(*) || ' answers the same before and after (' || count(*) filter (where answer like 'did %' and answer <> 'did 0') || ' of them things done, ' || count(*) filter (where answer like 'refused%') || ' refused)' from t.answers where stage = 'after';" | show
echo "select 'note, today''s site: ' || what || ' -> ' || answer from t.answers where stage = 'before' and what like 'FAULT?%' order by 1;" | show
mended=$(echo "select count(*) from t.answers where stage = 'after' and what like 'FAULT?%' and answer like 'did %' and answer <> 'did 0';" | show)
[ "$mended" = "2" ] || { echo "RULE FAILED: the two DOCS faults are not mended with change B in ($mended of 2)"; exit 1; }
echo "ok both DOCS faults stay mended with change B in: the shared folder is removed, the account is deleted"
sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d docrules < Temp/db/project-docs-rules-test.sql > /tmp/docrules.out 2>&1 || { grep -E "ERROR|FAILED|CONTEXT|LINE" /tmp/docrules.out | head -20; exit 1; }
grep -oE "ok change B.*" /tmp/docrules.out
