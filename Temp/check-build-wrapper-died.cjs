/*
 * A BUILD WHOSE WRAPPER DIED IS NOT A FAILED BUILD (scripts/host/self-update.cjs judgeBuildFailure, buildWithRetry,
 * clearDeadHostingLock, waitForBuildLock; TOOLING-1218, 2026-12-19, coordinator-1218). At 03:29:54Z a builder ended every process
 * matching 'heavy-step', the site's own wrapper with them; the build finished whole but was written BUILD FAILED for c7febe51,
 * which is never tried again. Stand-in attempts only: no wrapper, no build, nothing under G:\DEBASER-HOST.
 *   node Temp/check-build-wrapper-died.cjs
 * CHECK_SELF_UPDATE: another self-update.cjs (the red-first proof against the old one).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const real = path.join(__dirname, '..', 'scripts', 'host', 'self-update.cjs');
const file = process.env.CHECK_SELF_UPDATE || real;
const su = require(file);
for (const name of ['judgeBuildFailure', 'buildWithRetry', 'clearDeadHostingLock', 'waitForBuildLock']) assert.equal(typeof su[name], 'function', `self-update exports ${name}`);

const GOOD_OUTPUT = '> next build\n Creating an optimized production build ...\n ✓ Compiled successfully\n ✓ Generating static pages (162/162)\nRoute (app)\n';
const PARTIAL_OUTPUT = '> next build\n Creating an optimized production build ...\n';
const ERROR_OUTPUT = '> next build\n Failed to compile.\n./app/x.ts\nType error: Property y does not exist\n';
const run = (results) => {
  const calls = { attempts: 0, clear: 0, settle: 0, log: [] };
  const out = su.buildWithRetry({
    attempt: () => { const r = results[Math.min(calls.attempts, results.length - 1)]; calls.attempts += 1; return r; },
    clearLock: () => { calls.clear += 1; },
    settle: () => { calls.settle += 1; },
    log: (t) => calls.log.push(t),
  });
  return { out, calls, text: calls.log.join('\n') };
};
const died = (extra) => ({ ok: false, viaWrapper: true, ledgerHasRun: false, buildIdNewer: false, output: PARTIAL_OUTPUT, ...extra });
const okBuild = { ok: true, viaWrapper: true, ledgerHasRun: true, buildIdNewer: true, output: GOOD_OUTPUT };

// 1. killed AFTER the build: the build finished whole, only the wrapper's status says failed
{
  const r = run([died({ output: GOOD_OUTPUT, buildIdNewer: true }), okBuild]);
  assert.equal(r.out.ok, true, 'a build whose wrapper died after it finished is not a failed build: built once more, passed');
  assert.equal(r.out.tries, 2);
  assert.equal(r.calls.attempts, 2, 'the same commit was built once more at once');
  assert.match(r.text, /WRAPPER DIED, the build did not fail/, 'update.log says which it was');
  assert.equal(r.calls.clear, 1, 'a dead wrapper clears its left-behind hosting lock');
  assert.equal(r.calls.settle, 1, 'and waits for an orphan build to let go before the second');
}
// 2. killed DURING the build: no ledger line, no error, no new BUILD_ID: still the wrapper that died
{
  const r = run([died(), okBuild]);
  assert.equal(r.out.ok, true);
  assert.equal(r.calls.attempts, 2);
  assert.match(r.text, /left no ledger line/);
}
// 3. a real build error is a failure, and is not tried again
{
  const r = run([{ ok: false, viaWrapper: true, ledgerHasRun: true, buildIdNewer: false, output: ERROR_OUTPUT }, okBuild]);
  assert.equal(r.out.ok, false, 'a real build error counts as failed');
  assert.equal(r.calls.attempts, 1, 'and is not built again');
  assert.match(r.text, /BUILD FAILED, a real build failure/);
  assert.equal(r.calls.clear, 0);
}
// 3b. an error in the output wins even when the wrapper left no ledger line (the wrapper may have died after a real failure)
{
  const r = run([died({ output: ERROR_OUTPUT }), okBuild]);
  assert.equal(r.out.ok, false);
  assert.equal(r.calls.attempts, 1);
}
// 4. two deaths in a row: failed, as today, after exactly two builds
{
  const r = run([died({ output: GOOD_OUTPUT, buildIdNewer: true })]);
  assert.equal(r.out.ok, false, 'two deaths in a row count as failed');
  assert.equal(r.calls.attempts, 2, 'exactly two builds, never a third');
  assert.match(r.text, /BUILD FAILED on the second try too \(the wrapper died again\)/);
}
// 4b. a death, then a real error: failed
{
  const r = run([died(), { ok: false, viaWrapper: true, ledgerHasRun: true, buildIdNewer: false, output: ERROR_OUTPUT }]);
  assert.equal(r.out.ok, false);
  assert.match(r.text, /second try too \(a real build failure\)/);
}
// 5. a clean first build is untouched
{
  const r = run([okBuild]);
  assert.deepEqual([r.out.ok, r.out.tries, r.calls.attempts, r.calls.clear, r.calls.settle], [true, 1, 1, 0, 0]);
}
// 6. a build NOT through the wrapper (no heavy-step on this machine): the ledger rule does not apply; only "finished, no error"
{
  assert.equal(su.judgeBuildFailure({ output: PARTIAL_OUTPUT, viaWrapper: false, ledgerHasRun: true, buildIdNewer: false }).died, false, 'no wrapper, nothing finished: a failure');
  assert.equal(su.judgeBuildFailure({ output: GOOD_OUTPUT, viaWrapper: false, ledgerHasRun: true, buildIdNewer: true }).died, true, 'no wrapper, finished, no error: not a failure of the build');
}
// 7. the left-behind hosting lock: only a lock whose process is gone is removed, and only that file
{
  const removed = [];
  const lock = 'G:\\scratch\\heavy-step.hosting.lock';
  const call = (text, alive) => su.clearDeadHostingLock({ lockFile: lock, read: () => { if (text === null) throw new Error('ENOENT'); return text; }, alive, unlink: (f) => removed.push(f) });
  assert.match(call(JSON.stringify({ pid: 4242, since: 'x' }), () => false), /cleared: pid 4242 is gone/);
  assert.deepEqual(removed, [lock], 'exactly the lock file was removed');
  removed.length = 0;
  assert.match(call(JSON.stringify({ pid: 4242 }), () => true), /alive: left alone/);
  assert.match(call('not json', () => false), /unreadable lock: left alone/);
  assert.equal(call(null, () => false), 'no lock');
  assert.deepEqual(removed, [], 'a live, unreadable or missing lock removes nothing');
}
// 8. waiting for an orphan build: leaves when the lock goes; never waits past the limit (a lock that stays)
{
  let t = 0;
  let polls = 0;
  const waited = su.waitForBuildLock({ lockPath: 'x', maxMs: 60000, everyMs: 1000, exists: () => { polls += 1; return polls <= 3; }, sleep: (ms) => { t += ms; }, now: () => t });
  assert.equal(waited, 3000, 'waited while the lock was there, then went on');
  t = 0;
  const stuck = su.waitForBuildLock({ lockPath: 'x', maxMs: 60000, everyMs: 5000, exists: () => true, sleep: (ms) => { t += ms; }, now: () => t });
  assert.ok(stuck >= 60000 && stuck < 70000, `a lock that never goes is waited for the limit only (${stuck} ms)`);
  t = 0;
  assert.equal(su.waitForBuildLock({ lockPath: 'x', exists: () => false, sleep: () => { throw new Error('slept'); }, now: () => t }), 0, 'no lock: no wait');
}
// 9. PLANT: the same file with the wrapper-died rule cut (as today): the dead-wrapper case is a failure again, so test 1 would fail
if (!process.env.CHECK_SELF_UPDATE) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'su-plant-'));
  try {
    const source = fs.readFileSync(real, 'utf8');
    const cut = source.replace("  if (viaWrapper && !ledgerHasRun) return { died: true,", "  if (false) return { died: true,").replace("  if (buildIdNewer) return { died: true,", "  if (false) return { died: true,");
    assert.notEqual(cut, source, 'the plant changed the rule');
    const plantFile = path.join(tmp, 'self-update.cjs');
    fs.writeFileSync(plantFile, cut);
    const planted = require(plantFile);
    const out = planted.buildWithRetry({ attempt: () => died({ output: GOOD_OUTPUT, buildIdNewer: true }), log: () => {} });
    assert.equal(out.ok, false, 'PLANT: with the rule cut a dead wrapper is a failed build again, the commit is lost (the check above would fail)');
    assert.equal(out.tries, 1);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
console.log('ok: a dead wrapper (after or during the build) is built once more and said so; a real error is a failure and not retried; two deaths are a failure after exactly two builds; only a dead process\'s hosting lock is removed; the wait for an orphan build is bounded; the plant (rule cut) is caught');
