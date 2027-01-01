/**
 * "Not judged" (R1201-08, coordinator 2026-12-01): a stale build is counted apart in a plain checks run, and is a
 * failure in a run that has just built (DEBASER_JUST_BUILT=1).
 *
 * Builds throwaway project folders with a pretend build (.next/server/app/**\/*.nft.json lists, assets/, the sources),
 * copies in this checkout's scripts/run-checks.cjs (with what it requires) and Temp/check-build-trace.cjs, and runs the
 * real runner there, reading its exit code and its last line. A folder of other copies can be named instead
 * (`node Temp/check-not-judged.cjs <dir with run-checks.cjs and check-build-trace.cjs>`), which is how the old ones were
 * shown to fail it.
 *
 * And (2026-12-25): a check whose own code breaks says TESTED NOTHING, or after how many claims, and one that skips everything is not counted as passed.
 *
 * Steps: none to compile.
 */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const from = process.argv[2] ? path.resolve(process.argv[2]) : null;
const source = (name, home) => (from ? path.join(from, name) : path.join(ROOT, home, name));
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'not-judged-'));
let n = 0;

/** A project folder: fresh or stale build, a planted fault, extra checks. */
function project({ build = true, stale = false, fault = null, extra = {} } = {}) {
  const dir = path.join(base, `p${(n += 1)}`);
  const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true }); fs.writeFileSync(path.join(dir, rel), text); };
  for (const name of ['run-checks.cjs', 'checks-changed.cjs', 'known-red-checks.cjs']) put(`scripts/${name}`, fs.readFileSync(name === 'run-checks.cjs' ? source(name, 'scripts') : path.join(ROOT, 'scripts', name)));
  put('Temp/check-build-trace.cjs', fs.readFileSync(source('check-build-trace.cjs', 'Temp')));
  for (const [name, text] of Object.entries(extra)) put(`Temp/${name}`, text);
  put('assets/a.png', 'x');
  const sources = ['next.config.ts', 'app/api/music/upload/route.ts', 'app/api/profile/avatar/route.ts'];
  for (const s of sources) put(s, '// source\n');
  if (build) {
    put('.next/server/app/api/music/upload/route.js.nft.json', JSON.stringify({ files: fault === 'scratch' ? ['../../../../../../Temp/x.txt'] : [] }));
    put('.next/server/app/api/profile/avatar/route.js.nft.json', JSON.stringify({ files: [] }));
    put('.next/server/app/assets/[...path]/route.js.nft.json', JSON.stringify({ files: fault === 'artwork' ? [] : ['../../../../../assets/a.png'] }));
  }
  // Built an hour ago; the sources two hours ago (fresh) or just now (stale).
  const hourAgo = new Date(Date.now() - 3600e3);
  if (build) for (const f of ['api/music/upload/route.js.nft.json', 'api/profile/avatar/route.js.nft.json']) fs.utimesSync(path.join(dir, '.next/server/app', f), hourAgo, hourAgo);
  const when = stale ? new Date() : new Date(Date.now() - 7200e3);
  for (const s of sources) fs.utimesSync(path.join(dir, s), when, when);
  return dir;
}

function runChecks(dir, only, built) {
  const env = { ...process.env };
  delete env.DEBASER_JUST_BUILT;
  if (built) env.DEBASER_JUST_BUILT = '1';
  const r = spawnSync(process.execPath, ['scripts/run-checks.cjs', '--only', only], { cwd: dir, env, encoding: 'utf8', windowsHide: true });
  const last = String(r.stdout).trim().split('\n').pop();
  return { code: r.status, last, out: String(r.stdout) };
}

const said = (r) => `exit ${r.code}, last line: ${r.last}`;
try {
  let r = runChecks(project(), 'check-build-trace', false);
  assert.ok(r.code === 0 && /^1\/1 checks passed$/.test(r.last), `a fresh, right build passes (${said(r)})`);

  r = runChecks(project({ fault: 'scratch' }), 'check-build-trace', false);
  assert.ok(r.code === 1 && /failed: check-build-trace\.cjs/.test(r.last), `a planted fault (a list reaching Temp/) fails a plain run on a fresh build (${said(r)})`);

  r = runChecks(project({ fault: 'artwork' }), 'check-build-trace', false);
  assert.ok(r.code === 1 && /failed: check-build-trace\.cjs/.test(r.last), `a planted fault (artwork missing from /assets) fails a plain run on a fresh build (${said(r)})`);

  r = runChecks(project({ stale: true }), 'check-build-trace', false);
  assert.ok(r.code === 0 && r.last === '0/1 checks passed; 1 not judged: check-build-trace.cjs (stale build)' && /^n\/j {2}check-build-trace\.cjs +NOT JUDGED: stale build/m.test(r.out), `a stale build in a plain run is named "not judged", never passed, exit 0 (${said(r)})`);

  r = runChecks(project({ build: false }), 'check-build-trace', false);
  assert.ok(r.code === 0 && /1 not judged: check-build-trace\.cjs \(stale build\)/.test(r.last), `no build at all in a plain run is "not judged" too (${said(r)})`);

  r = runChecks(project({ stale: true }), 'check-build-trace', true);
  assert.ok(r.code === 1 && /failed: check-build-trace\.cjs/.test(r.last) && !/not judged/.test(r.last), `a stale build right after a build (DEBASER_JUST_BUILT=1) FAILS (${said(r)})`);

  r = runChecks(project({ build: false }), 'check-build-trace', true);
  assert.ok(r.code === 1 && /failed: check-build-trace\.cjs/.test(r.last), `no build right after a build FAILS (${said(r)})`);

  r = runChecks(project({ stale: true, fault: 'scratch' }), 'check-build-trace', false);
  assert.ok(r.code === 1 && /failed: check-build-trace\.cjs/.test(r.last), `a list reaching Temp/ fails even in a stale build (${said(r)})`);

  r = runChecks(project({ extra: { 'check-zz-crash.cjs': "throw new Error('boom');\n" } }), 'check-zz', false);
  assert.ok(r.code === 1 && /failed: check-zz-crash\.cjs/.test(r.last), `a crash (exit 1) is a failure (${said(r)})`);

  r = runChecks(project({ extra: { 'check-zz-three.cjs': "console.log('something went wrong');\nprocess.exit(3);\n" } }), 'check-zz', false);
  assert.ok(r.code === 1 && /failed: check-zz-three\.cjs/.test(r.last) && !/not judged/.test(r.last), `exit 3 WITHOUT its own "NOT JUDGED:" line is a failure (${said(r)})`);

  r = runChecks(project({ extra: { 'check-zz-marked.cjs': "console.log('NOT JUDGED: stale build: pretend');\nprocess.exit(3);\n" } }), 'check-zz', true);
  assert.ok(r.code === 1 && /failed: check-zz-marked\.cjs/.test(r.last), `the runner itself counts a "not judged" as failed right after a build (${said(r)})`);

  const one = (text, name = 'check-zz-one.cjs') => runChecks(project({ extra: { [name]: text } }), 'check-zz', false);
  r = one("console.log('  knots: 3');\nconst S = {};\nS.gone();\n");
  assert.ok(r.code === 1 && /^FAIL check-zz-one\.cjs +TESTED NOTHING: .*TypeError: S\.gone is not a function/m.test(r.out) && r.last === '0/1 checks passed; 1 CRASHED, no red claim: check-zz-one.cjs (TESTED NOTHING); failed: check-zz-one.cjs', `a crash before any claim says TESTED NOTHING (${said(r)})`);

  r = one("console.log('ok   1. first');\nconsole.log('ok   2. second');\nnull.x;\n");
  assert.ok(r.code === 1 && /CRASHED after 2 claims: TypeError/.test(r.out) && !/TESTED NOTHING/.test(r.out), `a crash after two claims says so (${said(r)})`);

  r = one("require('./no-such-file.cjs');\n");
  assert.ok(r.code === 1 && /TESTED NOTHING: .*Cannot find module/.test(r.out), `a missing module is a crash (${said(r)})`);

  r = one("require('node:assert').ok(false, 'the hole is TypeError: round');\n");
  assert.ok(r.code === 1 && r.last === '0/1 checks passed; failed: check-zz-one.cjs' && !/CRASHED|TESTED NOTHING/.test(r.out), `a claim gone red is no crash (${said(r)})`);
  // (Its own words, not the `throw new AssertionError(obj);` that Node prints above them and that is the same for every fault.)
  assert.ok(/^FAIL check-zz-one\.cjs +AssertionError \[ERR_ASSERTION\]: the hole is TypeError: round$/m.test(r.out) && !/throw new/.test(r.out), `a red claim is told in its own words (${r.out.slice(0, 300)})`);

  r = one("require('node:assert/strict').equal(1, 2);\n");
  assert.ok(/^FAIL check-zz-one\.cjs +AssertionError \[ERR_ASSERTION\]: Expected values to be strictly equal: 1 !== 2$/m.test(r.out), `one without words of its own says what was found (${r.out.slice(0, 300)})`);

  // (The red claim, and what stands under it, however many green ones came before: near-ways and metre were red one evening and showed four green lines.)
  r = one("for (const n of [1, 2, 3, 4, 5, 6]) console.log(n === 5 ? 'RED 5. a ring stands round the sun\\n      it steps by 0.14\\n      at 12 cells' : 'ok  ' + n + '. fine\\n      as measured');\nprocess.exit(1);\n");
  assert.ok(/^FAIL check-zz-one\.cjs +RED 5\. a ring stands round the sun it steps by 0\.14 at 12 cells$/m.test(r.out), `the red claim among green ones is the one that is told (${r.out.slice(0, 300)})`);

  r = one("console.error('RED  3. the ring is not round');\nprocess.exit(1);\n");
  assert.ok(/^FAIL check-zz-one\.cjs +RED {2}3\. the ring is not round/m.test(r.out), `one that says it without an error is told as before (${r.out.slice(0, 300)})`);

  r = one("throw new Error('4 of 9 are wrong');\n");
  assert.ok(r.code === 1 && !/CRASHED|TESTED NOTHING/.test(r.out), `a plain Error is a check's own red (${said(r)})`);

  for (const words of ['skip  no .env.test: the live probe needs two accounts', 'SKIP check-zz-one: Windows only', 'check-zz-one: skipped (no password)', 'no project here - the site runs on the mock stores, so there is nothing to check.']) {
    r = one(`console.log(${JSON.stringify(words)});\n`);
    assert.ok(r.code === 0 && /^skip check-zz-one\.cjs/m.test(r.out) && r.last === '0/1 checks passed; 1 skipped everything: check-zz-one.cjs', `"${words}" is skipped, not passed (${said(r)})`);
  }

  r = one("console.log('skip  the live part: no keys');\nconsole.log('ok   1. the rest holds');\n");
  assert.ok(r.code === 0 && r.last === '1/1 checks passed' && /^ok /m.test(r.out), `one that skips a part and tests the rest is passed (${said(r)})`);

  r = one("console.log('');\nconsole.log('the list holds');\n");
  assert.ok(r.code === 0 && /^ok +check-zz-one\.cjs +the list holds/m.test(r.out), `an empty first line hides nothing (${said(r)})`);

  console.log('ok: a stale build is "not judged" (named, never passed) in a plain run, a failure right after a build; faults still fail; exit 3 needs its own line; a crash is no red claim and says TESTED NOTHING, one that skips everything is not passed (25 cases)');
} finally {
  fs.rmSync(base, { recursive: true, force: true });
}
