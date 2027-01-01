#!/usr/bin/env bash
# The two DOCS faults (supabase/migrations/20261225120000_docs_two_faults.sql) on a THROWAWAY Postgres: both seen failing
# on today's rules; after the fix they work, every answer about ordinary documents is the same, and nothing else opens;
# after the undo the database is the shape it was. Only on GitHub's computers:
#   node scripts/fleet.cjs PROJDB -- "bash Temp/db/docs-faults.sh"
#   BREAK="<sql>" runs that after the fix, to show the questions catch a broken one.
set -euo pipefail
[ "${FLEET:-}" = "1" ] || { echo "only on the fleet: it starts a database server"; exit 1; }
sudo systemctl start postgresql.service
M=supabase/migrations
FIX=$M/20261225120000_docs_two_faults.sql
UNDO=supabase/cleanup/20261225-undo-docs-two-faults.sql
sql() { sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d "$1" > /dev/null; }
show() { sudo -u postgres psql -X -q -t -A -v ON_ERROR_STOP=1 -d "$1"; }
sudo -u postgres createdb -E UTF8 -T template0 faults
sql faults < Temp/db/project-rules-stub.sql
sql faults < Temp/db/project-docs-rules-stub.sql
for f in 20261113022846_live_docs 20261113032500_doc_pictures_upload_rule 20261113133339_docs_rules_tightened \
  20261130221032_lore_pages_by_moderators 20261224063129_member_projects; do sql faults < $M/$f.sql; done
echo "select t.world();" | sql faults
# Each case on a fresh copy, so one deletion never helps or hinders the next; the setting up is committed first, as it is
# on the site (a row made in the same transaction is checked differently).
n=0
copy() { n=$((n + 1)); db="case$n"; sudo -u postgres createdb -T faults "$db"; }
remove_folder="select t.login('other'); set role authenticated; delete from public.doc_folders where id = t.doc('common');"
delete_account="delete from auth.users where id = t.id('owner');"
red() { # <what> <statement> <the words of the refusal>
  copy
  if echo "$2" | sudo -u postgres psql -X -q -v ON_ERROR_STOP=1 -d "$db" > /tmp/red.out 2>&1; then echo "FAILED: $1 did not fail"; exit 1; fi
  grep -q "$3" /tmp/red.out || { head -5 /tmp/red.out; echo "FAILED: $1 failed for another reason"; exit 1; }
  echo "ok seen failing: $1"
}
red "removing a shared folder that holds another's document" "$remove_folder" "only the owner changes who can see it"
red "deleting an account that last edited its own document" "$delete_account" "docs_owner_id_fkey"

echo "select t.ask_all('before');" | sql faults
shape() { show faults < Temp/db/project-docs-shape.sql; }
shape > /tmp/shape.before
sql faults < $FIX
sql faults < $FIX
if [ -n "${BREAK:-}" ]; then echo "$BREAK" | sql faults; fi
echo "select t.ask_all('after');" | sql faults
# Exactly four answers may change, and each is one of the two faults: they were refused and now go through. Every other
# answer about ordinary documents and folders is the same.
differ="(select * from t.answers where stage = 'before') b full join (select * from t.answers where stage = 'after') a using (who, what)
  where a.answer is distinct from b.answer"
echo "select who || ' | ' || split_part(what, ':', 1) || ' | ' || split_part(b.answer, ' ', 1) || ' -> ' || a.answer from $differ order by 1;" | show faults > /tmp/changed.out
cat > /tmp/wanted.out <<'WANTED'
mod | removes COMMON | refused -> did 1
nobody | FAULT? deleting the account of somebody with documents | refused -> did 1
other | FAULT? removing your shared folder while it holds somebody else's document | refused -> did 1
other | removes COMMON | refused -> did 1
WANTED
if ! diff <(sort /tmp/wanted.out) <(sort /tmp/changed.out); then echo "FAILED: ordinary documents answer differently"; exit 1; fi
echo "select 'ok of ' || count(*) || ' answers about ordinary documents and folders, four changed (the two faults) and no other' from t.answers where stage = 'after';" | show faults

check() { # <what> <sql that must answer t>
  got=$(echo "$2" | show "$db" | tail -1)
  [ "$got" = "t" ] || { echo "FAILED: $1 (answered: $got)"; exit 1; }
  echo "ok $1"
}

# Fault 1: the folder goes; the document is its owner's, unfiled, seen by exactly who saw it before.
copy
echo "insert into public.doc_folders (id, name, kind, owner_id, parent_id) values (t.doc('inner'), 'inner', 'shared', t.id('other'), t.doc('common'));
insert into public.docs (id, title, access, owner_id, folder_id, updated_by) values (t.doc('deep'), 'deep', 'shared', t.id('editor'), t.doc('inner'), t.id('reader'));
insert into public.doc_shares (doc_id, person_id, can_edit) values (t.doc('deep'), t.id('leaver'), false);
create table t.was as select id, title, access, owner_id, updated_by, updated_at from public.docs;" | sql "$db"
echo "$remove_folder" | sql "$db"
check "the shared folder and the one inside it are gone" "select not exists (select 1 from public.doc_folders where id in (t.doc('common'), t.doc('inner')));"
check "their documents are unfiled" "select bool_and(folder_id is null) from public.docs where id in (t.doc('public'), t.doc('deep'));"
check "and nothing else about any document changed" "select not exists (select id, title, access, owner_id, updated_by, updated_at from public.docs except select * from t.was);"
check "shares are as they were" "select count(*) = 1 from public.doc_shares where doc_id = t.doc('deep');"
copy
echo "select t.login('mod'); set role authenticated; delete from public.doc_folders where id = t.doc('common');" | sql "$db"
check "a moderator removes it too" "select folder_id is null and access = 'public' and owner_id = t.id('owner') from public.docs where id = t.doc('public');"

# Fault 2: the account goes; its documents stay with no owner.
copy
echo "create table t.was as select count(*) as docs from public.docs;" | sql "$db"
echo "$delete_account" | sql "$db"
check "the account that last edited its own documents is deleted" "select not exists (select 1 from auth.users where id = t.id('owner'));"
check "its documents are all still there" "select count(*) = (select docs from t.was) from public.docs;"
check "none still names it" "select not exists (select 1 from public.docs where owner_id = t.id('owner') or updated_by = t.id('owner'));"
echo "select t.login('editor'); set role authenticated; update public.docs set title = 'still writable' where id = t.doc('public');" | sql "$db"
check "and a public one is still written in" "select title = 'still writable' and owner_id is null from public.docs where id = t.doc('public');"
copy
echo "insert into public.doc_folders (id, name, kind, owner_id) values (t.doc('a'), 'a', 'home', t.id('leaver'));
insert into public.doc_folders (id, name, kind, owner_id, parent_id) values (t.doc('b'), 'b', 'home', t.id('leaver'), t.doc('a'));
insert into public.docs (id, title, access, owner_id, folder_id, updated_by) values (t.doc('mine'), 'mine', 'private', t.id('leaver'), t.doc('b'), t.id('leaver'));
insert into public.docs (id, title, access, owner_id, updated_by) values (t.doc('theirs'), 'theirs', 'public', t.id('editor'), t.id('leaver'));
select t.login('leaver');
insert into public.doc_comments (doc_id, body) values (t.doc('mine'), 'x'), (t.doc('theirs'), 'y');
insert into public.doc_versions (doc_id, yjs_state, name) values (t.doc('mine'), 'AA==', 'V');
select t.login(null);" | sql "$db"
echo "delete from auth.users where id = t.id('leaver');" | sql "$db"
check "an account with folders in folders, comments and versions is deleted" "select not exists (select 1 from auth.users where id = t.id('leaver'));"
check "somebody else's document it edited keeps its owner" "select owner_id = t.id('editor') and updated_by is null from public.docs where id = t.doc('theirs');"
copy
echo "delete from auth.users where id = t.id('other');" | sql "$db"
check "an account that owns a shared folder with another's document is deleted" "select folder_id = t.doc('common') from public.docs where id = t.doc('public');"

# What stays refused, and what stays put.
copy
refused() { # <who> <statement> <what>
  got=$(echo "select t.ask('$1', \$q\$$2\$q\$);" | show "$db")
  case "$got" in refused*) echo "ok still refused: $3";; *) echo "FAILED: $3 ($got)"; exit 1;; esac
}
refused editor "update public.docs set folder_id = null where id = t.doc('public')" "somebody else taking a document out of a folder that is there"
refused editor "update public.docs set access = 'private' where id = t.doc('public')" "somebody else changing who can see it"
echo "update public.docs set owner_id = null where id = t.doc('public');" | sql "$db"
check "the owner is not taken off while the account is there" "select owner_id = t.id('owner') from public.docs where id = t.doc('public');"

# The undo.
sql faults < $UNDO
sql faults < $UNDO
if ! diff /tmp/shape.before <(shape) > /tmp/shape.diff; then head -30 /tmp/shape.diff; echo "FAILED: the undo does not put the database back"; exit 1; fi
echo "ok after the undo (run twice) the database is the shape it was"
red "removing that folder, after the undo" "$remove_folder" "only the owner changes who can see it"
red "deleting that account, after the undo" "$delete_account" "docs_owner_id_fkey"
