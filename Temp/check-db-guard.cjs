/**
 * The database tool's refusals (scripts/db.cjs, since the accounts were lost on 2026-11-06). Runs nothing against any database.
 *   node Temp/check-db-guard.cjs
 */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { readFileSync } = require('node:fs');
const os = require('node:os');
const { isRead, writeProblem } = require(path.join(__dirname, '..', 'scripts', 'db.cjs'));

const file = { fromFile: true, viaNpm: true, destructive: false };
const refused = (sql, how = file) => assert.notEqual(writeProblem(sql, how), null, sql);
const allowed = (sql, how = file) => assert.equal(writeProblem(sql, how), null, sql);

// The statement that did it, as the database received it.
refused('delete from auth.users u');
refused('delete from auth.users u', { fromFile: false, viaNpm: true, destructive: true });
// Any write on npm's command line, because the tool can't tell it was cut short.
refused("update public.profiles set bio = 'x' where id = '1'", { fromFile: false, viaNpm: true, destructive: false });
allowed("update public.profiles set bio = 'x' where id = '1'", { fromFile: false, viaNpm: false, destructive: false });
// No where, in any shape, and a where hiding in a comment or a string doesn't count.
refused('update public.profiles set bio = null');
refused('delete from public.forum_threads -- where id = 1');
refused("delete from public.forum_threads; select 'where'");
refused('with gone as (delete from public.forum_threads returning id) select count(*) from gone');
// Accounts and whole tables need the second flag; with it, a where is still needed for a delete.
refused("delete from auth.users where email = 'a'");
allowed("delete from auth.users where email = 'a'", { ...file, destructive: true });
refused('delete from auth.users', { ...file, destructive: true });
refused('truncate public.forum_threads');
refused('drop table public.forum_threads');
allowed('drop table public.forum_threads', { ...file, destructive: true });
// A clean-up with its filter on later lines, from a file, runs.
allowed("delete from public.watch_rooms r\nwhere r.id = 'x';");
// Migrations' ordinary business isn't caught.
allowed('alter table public.profiles add column if not exists a text; create index if not exists b on public.profiles (a);');
allowed('create or replace function public.f() returns void language plpgsql as $$ begin delete from public.t; end; $$;');
allowed('do $$ begin update public.t set a = 1; end $$;');
// Giving or taking the right to update or delete changes no row (the game's game_worker role, 2026-11-09)...
allowed('grant select, insert, update on game.worlds to game_worker;');
allowed('revoke update, delete on game.worlds from game_worker;');
// ...but a real update riding after one still needs its where.
refused('grant update on game.worlds to game_worker; update game.worlds set tick = 0');
console.log('  ok    writeProblem');

// A `with` that carries a delete, insert, update or merge is a write (R1130-37). The R1130-29 clean-up, a `with` holding two
// deletes, ran as "read ::" on 2026-11-30: no --write asked, no writeProblem, and --read-only would have let it through.
const cleanup = path.join(__dirname, '..', 'supabase', 'cleanup', 'test-account-leftovers-2026-11-30', 'delete.sql');
const write = (sql) => assert.equal(isRead(sql), false, sql);
const read = (sql) => assert.equal(isRead(sql), true, sql);
write(readFileSync(cleanup, 'utf8'));
write('with gone as (delete from public.forum_threads returning id) select count(*) from gone');
write("WITH n AS (INSERT INTO public.t (a) VALUES ('x') RETURNING id) SELECT * FROM n");
write('with u as (update public.t set a = 1 where id = 2 returning id) select * from u');
write('with s as (select 1) merge into public.t using s on true when matched then do nothing');
// A `--` inside a string is not a comment, so it can't hide the delete after it on the same line; nor can quoting the strip
// once misread (a quote inside a quoted name, an E'' escape, a dollar tag with a digit or in capitals) swallow it.
write("with x as (select '--') delete from public.t where true");
write('with x as (select 1 as "--") delete from public.t returning 1');
write(`with x as (select 1 as "it's") delete from public.t returning 1 -- '`);
write(`with x as (select E'\\'') delete from public.t returning 1 -- '`);
write(`with x as (select $a1$'$a1$) delete from public.t returning 1 -- '`);
write(`with x as (select $A$ $a$ ' $A$) delete from public.t returning 1 -- '`);
// The same misreading can't hide the missing where from writeProblem either.
refused("with x as (select '--') delete from public.t");
refused("with x as (select '/*') delete from public.t /* */");
refused("update public.t set a = 'x' -- where id = 1");
// Once it counts as a write it meets writeProblem like any other: the clean-up itself passes from a file...
assert.equal(writeProblem(readFileSync(cleanup, 'utf8'), file), null);
// ...and a hidden delete with no where, or on accounts, is refused.
refused('with gone as (delete from public.forum_threads returning id) select count(*) from gone');
refused("with gone as (delete from auth.users where email = 'a' returning id) select 1");
// An honest `with ... select` stays a read, and a write word in a string, a comment or a dollar quote doesn't change that.
read("with recent as (select id, updated_at from public.watch_rooms where created_at > now() - interval '1 day') select count(*) from recent");
read("with x as (select id from public.forum_threads where title = 'delete me; update you') select * from x");
read('-- update the counts later\nwith x as (select 1 as n) /* insert here */ select n from x');
read('with x as (select $$merge$$ as word) select word from x');
read('select 1');
write('delete from public.t where id = 1');
console.log('  ok    isRead: a with that carries a write is a write');

// EXPLAIN ANALYZE runs the statement it explains (R1130-38): it is a read only when that statement is. A plain EXPLAIN runs
// nothing, so it stays a read whatever it explains.
write('explain analyze delete from public.t where id = 1');
write('explain (analyze, buffers) update public.t set a = 1');
write('EXPLAIN ANALYSE VERBOSE insert into public.t (a) values (1)');
write('explain (format json, analyze true) with g as (delete from public.t returning 1) select * from g');
read('explain analyze select * from public.t');
read('explain delete from public.t where id = 1');
read('explain (costs off, verbose) update public.t set a = 1');
// ...and once a write, it meets writeProblem like the statement it explains.
refused('explain (analyze, buffers) update public.t set a = 1');
// Postgres nests block comments; where the strip can't tell a comment's depth, the statement is a write, and a write is
// refused (a nested comment could hide the real where, or a delete).
write("with x as (select 1 /* /* */ ' */) delete from public.t returning 1 -- '");
write('select 1 /* not closed');
refused('delete from public.t /* /* */ where */');
// A quoted option or schema name is still that word (Opus review): "analyze" still runs, "auth" is still the accounts...
write('explain ("analyze") delete from public.t where id = 1');
refused('explain ("analyze", buffers) update public.t set a = 1');
refused('delete from "auth".users where id = 1');
refused('delete from "auth"."users" where true');
// ...but a quoted "where" is a name, not a where.
refused('delete from public.t returning "where"');
allowed('delete from public.t where "id" = 1');
// A `$` inside a name starts no dollar quote, so it can't swallow the delete after it.
write('with x as (select 1 as a$b$) delete from public.t returning 1 -- $b$');
console.log('  ok    isRead: explain analyze is what it explains; nested comments are writes');

// R1130-40: two statements in one are a write (the second is never looked at as a read), and `select ... into` makes a table.
write('select 1; delete from public.t where id = 1');
write('select 1;delete from public.t');
write('select 1; select 2');
write('select 1 -- one\n; /* two */ update public.t set a = 1 where id = 1');
read('select 1;');
read('select 1;  -- the end\n /* really */ \n');
read("select ';' as semi, 'a; delete from t' as words");
read('select 1 as "a;b"');
write('select * into public.copy from public.t');
write('SELECT id INTO TEMP gone FROM public.t');
write('with x as (select 1 as a) select a into public.copy from x');
write('explain analyze select * into public.copy from public.t');
write('explain (analyze) select 1 into public.copy');
read('explain select * into public.copy from public.t');
read("select 'into the night' as words");
// The strip must not blank more than Postgres does (Opus review of R1130-40): a `--` comment also ends at a bare carriage return,
// and a letter past ASCII is a name letter, so `é$a$` is a name and `$é$` a dollar tag.
write('select 1 -- note\r; delete from auth.users');
refused('update public.t set a = 1 where id = 1 -- x\r; delete from public.t');
write('select 1 as é$a$; delete from public.t where id = 1; select 1 as é$a$');
write('with x as (select 1 as é$a$) delete from public.t where id = 1 returning 1 as é$a$');
refused('update public.t set a = 1 where id = 1 returning 1 as é$a$; delete from auth.users; select 1 as é$a$');
write('select $é$ $$ $é$ as x; delete from public.t where id = 1; select $$ as y $$');
read('select $é$ a; b $é$ as words');
read('select 1 -- note\r\n');
// ...and a word that excuses (a where, a create function) is a whole word only: `éwhere` is an alias, and the delete has no where.
refused('delete from public.t éwhere');
refused('delete from public.t whereé');
refused('update public.t set a = 1 returning 1 as écreate function');
allowed('delete from public.t where id = 1');
console.log('  ok    isRead: two statements and select ... into are writes');

// The tool itself, always with --dry-run (and --cloud, so no machine's settings are needed) so nothing could reach a database whatever isRead says: --read-only refuses the
// clean-up before anything else, and lets an honest `with ... select` through to the preview.
const dry = (args) =>
  spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'db.cjs'), '--dry-run', '--cloud', ...args], {
    encoding: 'utf8',
    env: { ...process.env, npm_lifecycle_event: 'db', SUPABASE_ACCESS_TOKEN: 'not-a-token', NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co' },
    cwd: os.tmpdir(),
  });
const refusedRead = dry(['--read-only', '--file', cleanup]);
assert.equal(refusedRead.status, 1, refusedRead.stdout + refusedRead.stderr);
assert.match(refusedRead.stderr, /--read-only was given but the statement is not a read/);
assert.doesNotMatch(refusedRead.stdout, /nothing is run/);
const honest = dry(['--read-only', 'with x as (select 1 as n) select n from x']);
assert.equal(honest.status, 0, honest.stdout + honest.stderr);
assert.match(honest.stdout, /\(nothing is run\)/);
console.log('  ok    --read-only refuses the clean-up and passes an honest with ... select (dry runs only)');

// The tool itself: through npm's name, a command-line write stops before any credential or database is asked for. Pointed at
// the old cloud project with a made-up token (2026-12-22), so that a broken guard reaches nothing: without `--cloud` this
// sent the delete at the live database on SERVER and trusted the guard alone, and no other machine got as far as the guard.
const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'scripts', 'db.cjs'), '--cloud', '--write', 'delete from auth.users u'], {
  encoding: 'utf8',
  env: { ...process.env, npm_lifecycle_event: 'db', SUPABASE_ACCESS_TOKEN: 'not-a-token', NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co' },
  cwd: path.join(__dirname, '..'),
});
assert.equal(run.status, 1);
assert.match(run.stderr, /refused, and nothing was run/);
console.log('  ok    the delete that lost the accounts is refused before anything is asked');
console.log('db guard checks passed');
