/*
 * Checks started bare on SERVER are GitHub's, and nothing becomes public by itself (scripts/not-here.cjs, 2026-12-25). Nothing is sent.
 *   node Temp/check-not-here.cjs
 *   node Temp/check-not-here.cjs --plants      the same with the question about each open thing taken out, one after another: each must go red
 * They go only from there, only when neither heavy-step nor the fleet started them, only when they take a minute or more, and only when all of it is on origin already; what git has open is read in a repository made here.
 */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const SOURCE = path.join(__dirname, '..', 'scripts', 'not-here.cjs');

if (process.argv.includes('--plants')) {
  const { spawnSync } = require('node:child_process');
  const text = fs.readFileSync(SOURCE, 'utf8');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'not-here-plants-'));
  try {
    for (const [name, from, to] of [
      ['an uncommitted change leaves', "const changed = git('diff', '--name-only', 'HEAD')", "const changed = [] ?? git('diff', '--name-only', 'HEAD')"],
      ['a commit not on origin leaves', 'const unpushed = there?.length ? []', 'const unpushed = true ? ["", ""].slice(2)'],
      ['a new file leaves its judge without it', "const fresh = (git('ls-files', '--others', '--exclude-standard') ?? [])", 'const fresh = [\'\'].slice(1)'],
    ]) {
      let planted = text.split(from).join(to);
      if (name.startsWith('a commit')) planted = planted.replace('if (!there?.length && unpushed.length === 0)', 'if (false)');
      assert.notEqual(planted, text, `the plant "${name}" finds its place`);
      const file = path.join(dir, 'planted.cjs');
      fs.writeFileSync(file, planted);
      const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, NOT_HERE_SOURCE: file }, encoding: 'utf8' });
      assert.ok(run.status !== 0 && /AssertionError/.test(run.stderr), `MISSED: ${name}\n${run.stdout}${run.stderr}`);
      console.log(`caught: ${name}: ${run.stderr.split('\n').find((line) => line.startsWith('AssertionError')).slice(0, 140)}`);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  process.exit(0);
}
const { decide, kept, mayGo, openIn, hand } = require(process.env.NOT_HERE_SOURCE || SOURCE);

const names = ['check-a.cjs', 'check-b.cjs', 'check-c.cjs'];
const ask = (over = {}) => decide({ onServer: true, names, seconds: { 'check-a.cjs': 50, 'check-b.cjs': 40, 'check-c.cjs': 300 }, home: { 'check-c.cjs': 'the live site' }, ...over });
assert.deepEqual([ask().go, ask().took, ask().left], [['check-a.cjs', 'check-b.cjs'], 90, ['check-c.cjs']], 'they are GitHub\'s, but for the one that must stay, which is named');
for (const [why, over] of [['on any other machine', { onServer: false }], ['with --here', { argv: ['--here'] }], ['with --plan', { argv: ['--changed', '--plan'] }], ['under a minute', { names: ['check-a.cjs'] }], ['only what must stay', { names: ['check-c.cjs'] }], ['no checks at all', { names: [] }]])
  assert.deepEqual(ask(over).go, [], `${why}: they run where they are`);
assert.equal(ask({ names: ['check-x1.cjs', 'check-x2.cjs', 'check-x3.cjs'] }).go.length, 3, 'three nobody has timed count as a minute');
for (const env of [{ HEAVY_STEP_TURN: 'X:1' }, { HEAVY_STEP_HERE: 'X:1' }, { FLEET: '1' }, { CI: 'true' }, { NOT_HERE: 'off' }]) assert.ok(kept(env) && ask({ env }).go.length === 0, `kept with ${JSON.stringify(env)}`);
assert.ok(!kept({}), 'and with nothing it is not kept');

assert.equal(mayGo({}).go, true, 'nothing open: it goes by itself');
for (const open of [{ changed: ['a'] }, { unpushed: ['a'] }, { fresh: ['a'] }]) {
  assert.equal(mayGo(open).go, false, `never by itself with ${JSON.stringify(open)}`);
  assert.equal(mayGo({ ...open, argv: ['--send'] }).go, true, 'only when told to');
}

// A repository of its own: what is open in it, step by step.
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'not-here-'));
try {
  const work = path.join(home, 'work');
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (/^GIT_/.test(key)) delete env[key];
  const git = (...words) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'core.autocrlf=false', ...words], { cwd: fs.existsSync(work) ? work : home, env, stdio: ['ignore', 'pipe', 'ignore'] });
  git('init', '-q', '--bare', 'origin.git');
  git('clone', '-q', path.join(home, 'origin.git'), work);
  const put = (name, text) => fs.writeFileSync(path.join(work, name), text);
  // In place of scripts/fleet.cjs one that only notes that it was started: that is what "it leaves" means here.
  const left = path.join(home, 'left');
  const leaves = (...argv) => {
    fs.rmSync(left, { force: true });
    const code = hand('verify', 'npm run verify --', work, ['X'], argv);
    assert.equal(code, fs.existsSync(left) ? 0 : 3, 'sent: its exit code; nothing ran: 3');
    return fs.existsSync(left);
  };
  const open = () => { const { changed, unpushed, fresh } = openIn(work); return [changed, unpushed, fresh].map((list) => list.join()).join('|'); };
  put('one.ts', '1');
  fs.mkdirSync(path.join(work, 'scripts'));
  put('scripts/fleet.cjs', `require('node:fs').writeFileSync(${JSON.stringify(left)}, '1');`);
  git('add', '.'); git('commit', '-qm', 'one'); git('push', '-q', 'origin', 'HEAD:main'); git('fetch', '-q', 'origin');
  assert.equal(open(), '||', 'all of it is on origin');
  assert.equal(leaves(), true, 'all of it on origin: it leaves');
  put('one.ts', '2');
  assert.equal(open(), 'one.ts||', 'an uncommitted change is seen');
  assert.equal(leaves(), false, 'an uncommitted change does not leave');
  assert.equal(leaves('--send'), true, 'only when told to');
  git('add', '.');
  assert.equal(open(), 'one.ts||', 'a staged one as well');
  git('commit', '-qm', 'two');
  assert.equal(open(), '|one.ts|', 'a commit that is not pushed is seen, with its file');
  assert.equal(leaves(), false, 'a commit that is not on origin does not leave');
  git('push', '-q', 'origin', 'HEAD:claude/lane'); git('fetch', '-q', 'origin');
  assert.equal(open(), '||', 'on any branch of origin it is public already');
  put('new.ts', '1'); put('note.txt', '1');
  assert.equal(open(), '||new.ts', 'a new file of code is named, a note is not (it never goes)');
  assert.equal(leaves(), false, 'with a new file git does not know, nothing leaves');
  assert.equal(mayGo(openIn(home)).go, false, 'where git does not answer, nothing goes');
} finally {
  fs.rmSync(home, { recursive: true, force: true });
}
console.log('bare on SERVER, a minute or more: to GitHub, and only what is public already; everything else is said and does not run');
