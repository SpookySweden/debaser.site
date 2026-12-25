/*
 * Every run says how many tests asked how many claims, and one that asked none is red with words of its own (scripts/claims.cjs, coordinator 2026-12-25).
 *   node Temp/check-claims.cjs
 * The runner itself, in a folder made here, on tests broken on purpose.
 */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const SCRIPTS = path.join(__dirname, '..', 'scripts');
const { compare, learn } = require(path.join(SCRIPTS, 'claims.cjs'));
const { whose } = require(path.join(SCRIPTS, 'fleet-main.cjs'));

const base = fs.mkdtempSync(path.join(os.tmpdir(), 'claims-check-'));
/** One run of the runner over these tests. `without`: without the counting, as it was. */
function run(tests, { fleet = false, before = null, without = false } = {}) {
  const root = fs.mkdtempSync(path.join(base, 'p-'));
  fs.mkdirSync(path.join(root, 'scripts')); fs.mkdirSync(path.join(root, 'Temp'));
  fs.copyFileSync(path.join(SCRIPTS, 'run-checks.cjs'), path.join(root, 'scripts', 'run-checks.cjs'));
  for (const file of fs.readdirSync(SCRIPTS)) if (/^(checks-changed|checks-pool|known-red-checks|tsc|claims)[\w-]*\.cjs$/.test(file) && !(without && file === 'claims.cjs')) fs.copyFileSync(path.join(SCRIPTS, file), path.join(root, 'scripts', file));
  if (before) fs.writeFileSync(path.join(root, 'scripts', 'fleet-claims.json'), JSON.stringify(before));
  for (const [name, text] of Object.entries(tests)) fs.writeFileSync(path.join(root, 'Temp', name), text);
  const env = { ...process.env, FLEET: fleet ? '1' : '' };
  for (const key of ['CLAIMS_DIR', 'NODE_OPTIONS', 'DEBASER_CHECK_POOL', 'DEBASER_CHECK_JOBS']) delete env[key];
  const { status, stdout, stderr } = spawnSync(process.execPath, ['scripts/run-checks.cjs', '--only', 'check-zz'], { cwd: root, env, encoding: 'utf8' });
  const out = String(stdout);
  return { code: status, out: out + stderr, last: out.trim().split('\n').pop() };
}
const said = (r) => `${r.code}: ${r.out.slice(-700)}`;

try {
  const three = "const assert = require('node:assert/strict');\nfor (let k = 0; k < 30000; k += 1) assert.equal(k, k);\nassert.ok(true);\nif (process.argv[2] === 'part') assert.deepEqual([1], [1]);\nelse require('node:child_process').execFileSync(process.execPath, [__filename, 'part']);\nconsole.log('all of it holds');\n";
  const own = "const ok = (yes, words) => { if (!yes) throw new Error(words); console.log(`ok   ${words}`); };\nok(true, 'one');\nok(true, 'two');\n";
  let r = run({ 'check-zz-a.cjs': three, 'check-zz-b.cjs': own });
  assert.ok(r.code === 0 && r.last === '2/2 checks passed; 2 tests asked 5 claims', `three places (one in a loop, one in a process of its own), and two lines (${said(r)})`);

  r = run({ 'check-zz-a.cjs': "console.log('fine');\n" });
  assert.ok(r.code === 0 && /1 test asked 0 claims \(1 ask in a way of their own that can't be counted\)$/.test(r.last), `one that can't be counted is named as that (${said(r)})`);

  // One that counts for itself is believed, and one that counted none has asked nothing.
  const counts = (n) => `const assert = require('node:assert');\nif (process.argv[2]) assert.ok(false);\nconsole.log('zz: ok (${n} held; days within 2.4%)');\n`;
  r = run({ 'check-zz-a.cjs': counts(16) });
  assert.ok(r.code === 0 && r.last === '1/1 checks passed; 1 test asked 16 claims', `its own count (${said(r)})`);
  r = run({ 'check-zz-a.cjs': counts(0) });
  assert.ok(r.code === 1 && /TESTED NOTHING: it ended without one claim/.test(r.out), `its own count of none (${said(r)})`);

  // Broken on purpose, four ways.
  for (const [how, text, words] of [
    ['asks nothing', "const assert = require('node:assert/strict');\nfor (const one of []) assert.ok(one);\nconsole.log('the list holds');\n", 'it ended without one claim: the list holds'],
    ['a file is not there', "const assert = require('node:assert/strict');\nconst t = require('node:fs').readFileSync('Temp/zz-out/x.js', 'utf8');\nassert.ok(t);\n", 'it crashed before it told of any claim: Error: ENOENT'],
    ['reads another folder than it compiles into', "const assert = require('node:assert/strict');\nassert.ok(require('./zz-other/x.js'));\n", 'it crashed before it told of any claim: Error: Cannot find module'],
    ['is not compiled', "/*\n * npx tsc app/none.ts --outDir Temp/zz-out\n */\nconst assert = require('node:assert/strict');\nassert.ok(true);\n", 'it was not compiled'],
  ]) {
    r = run({ 'check-zz-a.cjs': text, 'check-zz-b.cjs': own });
    assert.ok(r.code === 1 && r.out.includes(`TESTED NOTHING: ${words}`), `${how}: red, in words of its own (${said(r)})`);
    assert.ok(r.last.startsWith('1/2 checks passed; 1 test asked 2 claims; 1 CRASHED, no red claim: check-zz-a.cjs (TESTED NOTHING)'), `${how}: and on the last line (${r.last})`);
  }

  // Fewer than in the last green run: said by name; and only on GitHub, where that run was.
  r = run({ 'check-zz-a.cjs': three, 'check-zz-b.cjs': own }, { fleet: true, before: { 'check-zz-a.cjs': 7, 'check-zz-b.cjs': 2 } });
  assert.ok(r.code === 0 && r.last === '2/2 checks passed; 2 tests asked 5 claims (the last green run: 9); FEWER CLAIMS THAN BEFORE: check-zz-a.cjs 3 of 7', `fewer is a finding (${said(r)})`);
  assert.ok(/^CLAIMS check-zz-a\.cjs 3, check-zz-b\.cjs 2$/m.test(r.out), `and the numbers go to the fleet (${said(r)})`);
  r = run({ 'check-zz-a.cjs': three }, { before: { 'check-zz-a.cjs': 7 } });
  assert.ok(r.last === '1/1 checks passed; 1 test asked 3 claims', `elsewhere it is not compared (${said(r)})`);

  // What a red claim says is the same with the counting and without.
  for (const text of ["require('node:assert/strict').equal(1, 2);\n", "const assert = require('node:assert');\nassert.ok(1 > 2);\n", "require('node:assert').strict.deepEqual({ a: 1 }, { a: 2 });\n", "require('node:assert').throws(() => 1, /x/);\n"]) {
    const [now, was] = [false, true].map((without) => run({ 'check-zz-a.cjs': text }, { without }).out.match(/^FAIL .*$/m)?.[0]);
    assert.ok(was !== undefined && now === was, `a red claim in the same words (${now} | ${was})`);
  }

  const names = compare({ 'check-a.cjs': 3, 'check-b.cjs': 4, 'check-new.cjs': 5 }, { 'check-a.cjs': 3, 'check-b.cjs': 4, 'check-gone.cjs': 9 });
  assert.equal(names.said, '3 tests asked 12 claims (the last green run: 7, for the 2 that were in it, which now asked 7)', 'only the same tests are compared');
  assert.deepEqual(compare({ 'check-a.cjs': 353000, 'check-b.cjs': 100000, 'check-c.cjs': 11 }, { 'check-a.cjs': 353174, 'check-b.cjs': 353174, 'check-c.cjs': 12 }).fewer, ['check-b.cjs 100000 of 353174', 'check-c.cjs 11 of 12'], 'a loop that came by a little less often is no finding');
  assert.deepEqual([learn({ a: 5 }, { a: 3, b: 1 }), learn({ a: 5 }, { a: 3 }, true)], [{ a: 5, b: 1 }, { a: 3 }], 'fewer does not become the new measure by itself');

  // Not sorted in with "red on main too".
  const nothing = 'TESTED NOTHING: it crashed before it told of any claim: Error: Cannot find module';
  const line = (name, words) => ({ ok: false, text: `FAIL ${name}   ${words}` });
  const list = whose(new Map([['check-a.cjs', nothing], ['check-b.cjs', nothing], ['check-c.cjs', 'AssertionError: round']]), new Map([['check-a.cjs', line('check-a.cjs', nothing)], ['check-b.cjs', { ok: true }], ['check-c.cjs', line('check-c.cjs', 'AssertionError: round')]]));
  assert.deepEqual([list.nothingThere, list.nothing, list.main, list.mine, list.other], [['check-a.cjs'], ['check-b.cjs'], ['check-c.cjs'], [], []], 'a list of its own, here only and on main as well');
  console.log('ok: tests and claims on the last line; asked nothing, a file not found, another folder, not compiled: red, TESTED NOTHING, never "red as on main"; fewer than before is named; red claims in the same words as without it');
} finally {
  fs.rmSync(base, { recursive: true, force: true });
}
