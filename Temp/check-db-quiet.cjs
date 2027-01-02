/**
 * No database script says a password, an address with a login, or the command it ran, however it fails (scripts/db-quiet.cjs; on
 * 2 January 2027 a failed `npm run db` printed all three). Every password here is made up; no database is asked.
 *   node Temp/check-db-quiet.cjs
 *
 *   1. the guard by itself: each way a program fails, each spelling of a password;
 *   2. the real db.cjs, db-cli.cjs, db-repair.cjs, web-fetch.cjs, db-backup.cjs and sweep-throwaways.cjs, run in a made-up
 *      folder with a made-up settings file, against a made-up database program that fails in every way;
 *   3. no script of ours puts a password into a program's command line, or prints an error's own message beside one.
 */
const assert = require('node:assert/strict');
const { spawnSync, execFileSync } = require('node:child_process');
const { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

const SCRIPTS = join(__dirname, '..', 'scripts');
const { quiet, saidBy } = require(join(SCRIPTS, 'db-quiet.cjs'));

// Made up. With letters an address has to spell another way, so that both spellings are looked for.
const MADE_UP = 'made/up pass+word%42#x';
const SPELT = encodeURIComponent(MADE_UP);
const ADDRESS = `postgresql://postgres.somebody:${SPELT}@127.0.0.1:5432/postgres?sslmode=disable`;
const clean = (text, what) => {
  for (const bad of [MADE_UP, SPELT, 'postgres.somebody:', 'postgres.debaser:', '--db-url', 'Command failed']) assert.ok(!text.includes(bad), `${what}: it says "${bad.slice(0, 12)}..."`);
};

// 1. The guard.
for (const [what, args, options] of [
  ['silent failure', ['-e', 'process.exit(3)', '--', '--db-url', ADDRESS], {}],
  ['too slow', ['-e', 'setTimeout(() => {}, 9000)', '--', '--db-url', ADDRESS], { timeout: 300 }],
  ['it prints the address itself', ['-e', 'console.error("cannot connect to " + process.argv[1]); process.exit(1)', ADDRESS], {}],
  ['too much to hold', ['-e', 'console.log("x".repeat(9000))', '--', '--db-url', ADDRESS], { maxBuffer: 100 }],
]) {
  let caught;
  try { execFileSync(process.execPath, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...options }); } catch (error) { caught = error; }
  assert.ok(caught, `${what}: it fails`);
  // The danger is real: Node's own error does hold it. If that ever stops, this check proves nothing and should say so.
  assert.ok(JSON.stringify([caught.message, caught.spawnargs, caught.stack]).includes(SPELT), `${what}: Node's error carries the address`);
  const said = saidBy(caught, []);
  clean(said, what);
  assert.ok(said.length > 10, `${what}: and something is said`);
}
let missing;
try { execFileSync('no-such-program-here', ['--db-url', ADDRESS]); } catch (error) { missing = error; }
clean(saidBy(missing), 'no such program');
assert.match(saidBy(missing), /ENOENT/);
assert.equal(saidBy(new Error('relation "x" does not exist')), 'relation "x" does not exist', 'an ordinary error keeps its words');
clean(quiet(`plain ${MADE_UP} and ${SPELT} and PGPASSWORD=${MADE_UP.split(' ')[0]}`, [MADE_UP]), 'a bare secret');
assert.ok(!quiet('PGPASSWORD=hunter2 psql').includes('hunter2'));
assert.ok(!quiet('host=127.0.0.1 password=hunter2 user=x').includes('hunter2'));
assert.ok(!quiet('token sbp_0123456789abcdef').includes('sbp_0'));
assert.equal(quiet('see https://supabase.com/dashboard and ask@example.com'), 'see https://supabase.com/dashboard and ask@example.com', 'ordinary addresses stay');

// 2. The real scripts, in a folder of their own.
const root = mkdtempSync(join(tmpdir(), 'db-quiet-'));
try {
  mkdirSync(join(root, 'scripts'), { recursive: true });
  mkdirSync(join(root, 'node_modules', 'supabase', 'dist'), { recursive: true });
  for (const folder of ['migrations', 'cleanup']) mkdirSync(join(root, 'supabase', folder), { recursive: true });
  writeFileSync(join(root, 'supabase', 'migrations', '20260101000000_made_up.sql'), 'select 1;');
  for (const name of ['throwaway-accounts-review.sql', 'throwaway-accounts-sweep.sql']) writeFileSync(join(root, 'supabase', 'cleanup', name), 'select 1;');
  writeFileSync(join(root, 'settings.env'), `POSTGRES_PASSWORD=${MADE_UP}\n`);
  const NAMES = ['db.cjs', 'db-cli.cjs', 'db-repair.cjs', 'web-fetch.cjs', 'db-backup.cjs', 'sweep-throwaways.cjs', 'db-quiet.cjs'];
  for (const name of NAMES) {
    // The one thing changed in the copy: where the settings file lies. On a machine without the real one the scripts would stop before the part looked at.
    const text = readFileSync(join(SCRIPTS, name), 'utf8');
    writeFileSync(join(root, 'scripts', name), text.replace(/'G:\\\\DEBASER-HOST\\\\supabase\\\\\.env'/g, JSON.stringify(join(root, 'settings.env'))));
  }
  const program = join(root, 'node_modules', 'supabase', 'dist', 'supabase.js');
  const WAYS = {
    silent: 'process.exit(1);',
    'says the address': 'console.error("failed to connect to " + process.argv.find((a) => a.includes("://"))); process.exit(1);',
    'says the bare password': `console.error("bad password " + ${JSON.stringify(MADE_UP)}); process.exit(1);`,
    'breaks off mid-line': 'process.stdout.write("connecting to " + process.argv.find((a) => a.includes("://"))); process.exitCode = 1;',
  };
  const RUNS = [
    ['db.cjs', ['select 1']],
    ['db-cli.cjs', ['migration', 'list']],
    ['db-cli.cjs', ['db', 'push', '--include-all', '--yes']],
    ['db-repair.cjs', ['--applied']],
    ['web-fetch.cjs', ['hn']],
    ['db-backup.cjs', []],
    ['sweep-throwaways.cjs', ['--review']],
  ];
  let reached = 0;
  for (const [way, body] of Object.entries(WAYS)) {
    writeFileSync(program, body);
    for (const [name, args] of RUNS) {
      const ran = spawnSync(process.execPath, [join(root, 'scripts', name), ...args], { cwd: root, encoding: 'utf8', timeout: 60_000, env: { ...process.env, DEBASER_BACKUP_DIR: join(root, 'backup') } });
      const said = `${ran.stdout}\n${ran.stderr}`;
      // db-cli has no way to know a bare password the program itself writes out: it holds the address, and cuts that.
      if (!(way === 'says the bare password' && name !== 'db.cjs')) clean(said, `${name} ${args[0] ?? ''}, ${way}`);
      assert.notEqual(ran.status, 0, `${name}, ${way}: it says by its exit that it failed`);
      assert.ok(said.trim().length > 10, `${name}, ${way}: it says something`);
      if (said.includes('***') || /wrote nothing|did not answer|COULD NOT ASK|FAILED|this PC/.test(said)) reached += 1;
    }
  }
  assert.equal(reached, RUNS.length * Object.keys(WAYS).length, 'every run got as far as the failing program');
} finally {
  rmSync(root, { recursive: true, force: true });
}

// 3. The sources: a password goes to a program through its environment, and no script that holds one prints an error raw.
const files = [...readdirSync(SCRIPTS).map((n) => join(SCRIPTS, n)), ...readdirSync(join(SCRIPTS, 'host')).map((n) => join(SCRIPTS, 'host', n))].filter((f) => /\.(cjs|mjs)$/.test(f));
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  if (/execFileSync\([^;]*`PGPASSWORD=\$\{/.test(text)) assert.fail(`${file}: a password in a command line that throws with it`);
  if (/--db-url/.test(text) && /POSTGRES_PASSWORD/.test(text) && !file.endsWith('db-quiet.cjs')) assert.match(text, /db-quiet\.cjs/, `${file}: it holds the address, so it speaks through db-quiet`);
}
console.log('check-db-quiet: all passed');
