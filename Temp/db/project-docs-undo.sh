#!/usr/bin/env bash
# Change B's UNDO (supabase/cleanup/20261225-undo-project-documents.sql) on a THROWAWAY Postgres: before, apply, undo, and the database is
# the same shape and answers the same; it runs with an empty project folder there; it refuses, changing nothing, once a project
# document exists. Only on GitHub's computers:
#   node scripts/fleet.cjs PROJDB -- "bash Temp/db/project-docs-undo.sh"
#   BREAK="<sql>" runs that after the first undo, to show the comparison catches an undo that left something behind.
set -euo pipefail
[ "${FLEET:-}" = "1" ] || { echo "only on the fleet: it starts a database server"; exit 1; }
sudo systemctl start postgresql.service
db() { sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d docundo "$@" > /dev/null; }
show() { sudo -u postgres psql -X -q -t -A -v ON_ERROR_STOP=1 -d docundo "$@"; }
sudo -u postgres createdb -E UTF8 -T template0 docundo
M=supabase/migrations
B=$M/20261225124232_project_documents.sql
UNDO=supabase/cleanup/20261225-undo-project-documents.sql
db < Temp/db/project-rules-stub.sql
db < Temp/db/project-docs-rules-stub.sql
for f in 20261113022846_live_docs 20261113032500_doc_pictures_upload_rule 20261113133339_docs_rules_tightened \
  20261130221032_lore_pages_by_moderators 20261224063129_member_projects 20261225120000_docs_two_faults; do db < $M/$f.sql; done
echo "select t.world();" | db
echo "select t.ask_all('before');" | db
shape() { show < Temp/db/project-docs-shape.sql; }
same() { if ! diff /tmp/shape.before <(shape) > /tmp/shape.diff; then head -30 /tmp/shape.diff; echo "UNDO FAILED: not so: $1"; exit 1; fi; echo "ok $1"; }
shape > /tmp/shape.before

db < $B
if diff -q /tmp/shape.before <(shape) > /dev/null; then echo "UNDO FAILED: change B changed nothing, so this proves nothing"; exit 1; fi
db < $UNDO
db < $UNDO
if [ -n "${BREAK:-}" ]; then echo "$BREAK" | db; fi
same "the database is the shape it was before change B, after the undo run twice"
echo "select t.ask_all('after');" | db
echo "select 'CHANGED for ' || who || ': ' || what || ': ' || coalesce(b.answer, 'nothing') || ' -> ' || coalesce(a.answer, 'nothing')
  from (select * from t.answers where stage = 'before') b full join (select * from t.answers where stage = 'after') a using (who, what)
  where a.answer is distinct from b.answer order by 1 limit 20;" | show > /tmp/changed.out
if [ -s /tmp/changed.out ]; then cat /tmp/changed.out; echo "UNDO FAILED: ordinary documents answer differently"; exit 1; fi
echo "select 'ok ' || count(*) || ' answers about ordinary documents and folders are the same as before' from t.answers where stage = 'after';" | show

db < $B
echo "insert into public.projects (id, name, owner, visibility, shelves) values (t.doc('project'), 'Glass', t.id('owner'), 'private', '{lore,docs}');
select t.login('owner'); set role authenticated; select public.project_doc_folder(t.doc('project'), 'docs'); reset role; select t.login(null);" | db
db < $UNDO
same "with an empty project folder there, the undo still puts everything back"

db < $B
echo "select t.login('owner'); set role authenticated;
insert into public.docs (title, access, folder_id) values ('IN IT', 'project', public.project_doc_folder(t.doc('project'), 'docs'));
reset role; select t.login(null);" | db
shape > /tmp/shape.with
if sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d docundo < $UNDO > /tmp/refused.out 2>&1; then echo "UNDO FAILED: it ran with a project document there"; exit 1; fi
grep -q "there are documents in projects: nothing was undone" /tmp/refused.out || { cat /tmp/refused.out | head -10; echo "UNDO FAILED: refused for another reason"; exit 1; }
diff /tmp/shape.with <(shape) > /dev/null || { echo "UNDO FAILED: a refused undo changed something"; exit 1; }
[ "$(echo "select count(*) from public.docs where access = 'project';" | show)" = "1" ] || { echo "UNDO FAILED: the document went"; exit 1; }
echo "ok with a project document there it refuses, and nothing changes"
