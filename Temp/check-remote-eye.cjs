/*
 * REMOTE with no browser window (R1201-16 part B): what holds scripts/remote-eye.cjs, tested with no device, site or
 * browser. The coordinator's conditions (2026-12-01 ~20:15Z):
 *   (a) "Log its length only ... Never the text. A check case: type a marker string, grep the log and the console output
 *       for it, absent."
 *   (b) "whenever the target is a real device ... the off files are read from the real folder, the real match probe runs
 *       and the action is logged in the real log, whatever the environment says. A check case for each of the three."
 *   (5) (~20:35Z) the text comes only from stdin (`type <device> -`); on the command line it is refused and not repeated,
 *       since heavy-step's ledger keeps command lines.
 *   node Temp/check-remote-eye.cjs
 *
 * Each case runs the tool's module in a child process with a test home (REMOTE_EYE_HOME) somewhere else, because the
 * folders are read when the module loads. The real folder lives only on SERVER. What the check leaves there: one line
 * in actions.jsonl with session CHECK (case 3) and nothing else; the off file it makes for a made-up device is removed.
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REAL_FOLDER = 'I:\\DEBASER\\sessions\\remote';
// The real folder is SERVER's own (its I: drive). A full run of the checks on a worker (the gaming PC has no I:) skips this
// check cleanly instead of failing on mkdir (coordinator 2026-12-02: STARFIELD's full run, ENOENT); SERVER's runs do every
// case. Judged by the folder above the real one, which this check never makes.
if (!fs.existsSync(path.dirname(REAL_FOLDER))) {
  console.log(`check-remote-eye: SKIPPED on this machine: ${path.dirname(REAL_FOLDER)} is not here (the real folder is SERVER's own); SERVER's runs do every case`);
  process.exit(0);
}
const TOOL = process.env.CHECK_REMOTE_EYE_TOOL || path.join(__dirname, '..', 'scripts', 'remote-eye.cjs');
const TEST_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'remote-eye-check-'));
const DEVICE = `zzcheck${process.pid}`;
const MARK = `Mark${crypto.randomBytes(6).toString('hex')}`;
let passed = 0;
const failed = [];
// Every case runs, so a red run shows each one that fails.
const same = (actual, expected, what) => {
  try {
    assert.deepEqual(actual, expected, what);
    passed += 1;
  } catch {
    failed.push(`${what}: got ${JSON.stringify(actual)}, wanted ${JSON.stringify(expected)}`);
  }
};

/** Run `code` in a child with the tool loaded as `eye`; returns what it printed (JSON on its last line). */
function child(code, env = {}) {
  const r = spawnSync(process.execPath, ['-e', `const eye = require(${JSON.stringify(TOOL)}); (async () => { ${code} })().catch((e) => { console.log('THREW ' + e.message); process.exit(1); });`], { encoding: 'utf8', env: { ...process.env, REMOTE_EYE_HOME: TEST_HOME, ...env }, timeout: 60000, windowsHide: true });
  return { status: r.status, out: `${r.stdout || ''}${r.stderr || ''}` };
}
const lastJson = (out) => JSON.parse(out.trim().split(/\r?\n/).pop());
const read = (file) => { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } };

let madeOff = null;
try {
  /* ------------------------------------------------------------------ nothing moves the real folder */
  same(lastJson(child('console.log(JSON.stringify(eye.REAL));').out), REAL_FOLDER, 'the real folder is the fixed one, with a test home set');

  /* ------------------------------------------------------------------ (b1) the real off files are read */
  fs.mkdirSync(REAL_FOLDER, { recursive: true });
  madeOff = path.join(REAL_FOLDER, `off-${DEVICE}`);
  fs.writeFileSync(madeOff, 'made by Temp/check-remote-eye.cjs for a made-up device; removed when it ends\n');
  same(lastJson(child(`console.log(JSON.stringify(eye.switchedOff(${JSON.stringify(DEVICE)})));`).out), madeOff, 'an off file in the real folder stops the call while a test home is set');
  fs.rmSync(madeOff, { force: true });
  madeOff = null;
  fs.writeFileSync(path.join(TEST_HOME, `off-${DEVICE}`), 'test home\n');
  same(lastJson(child(`console.log(JSON.stringify(eye.switchedOff(${JSON.stringify(DEVICE)})));`).out), path.join(TEST_HOME, `off-${DEVICE}`), "the test home's own off file counts as well");
  fs.rmSync(path.join(TEST_HOME, `off-${DEVICE}`), { force: true });

  /* ------------------------------------------------------------------ (b2) the real match probe runs */
  // No programs to be found (PATH empty): the real probe cannot ask, so the honest answer is 'unknown'. A fake 'no'
  // that skipped the probe would say 'no'.
  const noPath = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.toUpperCase() !== 'PATH'));
  const probe = (device, fake) => spawnSync(process.execPath, ['-e', `console.log(JSON.stringify(require(${JSON.stringify(TOOL)}).matchOn(${JSON.stringify(device)})))`], { encoding: 'utf8', env: { ...noPath, PATH: '', REMOTE_EYE_HOME: TEST_HOME, REMOTE_EYE_FAKE_MATCH: fake }, timeout: 60000, windowsHide: true });
  same([lastJson(probe('server', 'no').stdout), lastJson(probe('pc', 'no').stdout)], ['unknown', 'unknown'], "REMOTE_EYE_FAKE_MATCH 'no' does not skip the real probe (server and pc)");
  same(lastJson(child("console.log(JSON.stringify(eye.matchOn('server')));", { REMOTE_EYE_FAKE_MATCH: 'match' }).out), 'match', "a fake 'match' may only make it stricter");

  /* ------------------------------------------------------------------ (b3) the action lands in the real log */
  const realLog = path.join(REAL_FOLDER, 'actions.jsonl');
  child(`eye.logAction({ session: 'CHECK', device: ${JSON.stringify(DEVICE)}, action: 'check-remote-eye', marker: ${JSON.stringify(`log-${MARK}`)} }); console.log('null');`);
  const realLine = read(realLog).split(/\r?\n/).find((line) => line.includes(`log-${MARK}`));
  same(Boolean(realLine) && JSON.parse(realLine).test_home === TEST_HOME, true, 'the action is in the real actions.jsonl, naming the test home');
  same(read(path.join(TEST_HOME, 'actions.jsonl')).includes(`log-${MARK}`), true, 'and copied to the test home');

  /* ------------------------------------------------------------------ (a) typed text: its length only */
  const record = lastJson(child(`console.log(JSON.stringify(eye.actionRecord({ what: 'type', device: 'pc', session: 'TOOLING', text: ${JSON.stringify(MARK)} }, 'a.png', 'b.png')));`).out);
  same([JSON.stringify(record).includes(MARK), record.typed_length], [false, MARK.length], 'the type record holds the length and not the text');
  // The whole tool, typing the marker: stopped by the test home's off file, and with a letter it cannot send.
  fs.writeFileSync(path.join(TEST_HOME, 'off-pc'), 'test home\n');
  // The text from stdin (`type pc -`), the only form there is.
  const cli = (text) => spawnSync(process.execPath, [TOOL, 'type', 'pc', '-', '--session', 'TOOLING'], { input: text, encoding: 'utf8', env: { ...process.env, REMOTE_EYE_HOME: TEST_HOME, SCREENS_HEADLESS_KEY: '' }, timeout: 60000, windowsHide: true });
  // Windows line ends in the middle count as Enter (a second opinion, 2026-12-01): OFF (4), not a refused letter (2).
  const runs = [cli(`${MARK}\n`), cli(`${MARK}\u00e9`), cli(`${MARK}\r\nsecond line\r\n`)];
  // (coordinator ~20:35Z) The text on the command line, where heavy-step's ledger would keep it: refused, not repeated.
  const onLine = spawnSync(process.execPath, [TOOL, 'type', 'pc', `line-${MARK}`, '--session', 'TOOLING'], { encoding: 'utf8', env: { ...process.env, REMOTE_EYE_HOME: TEST_HOME, SCREENS_HEADLESS_KEY: '' }, timeout: 60000, windowsHide: true });
  fs.rmSync(path.join(TEST_HOME, 'off-pc'), { force: true });
  same(runs.map((r) => [r.status, `${r.stdout}${r.stderr}`.includes(MARK)]), [[4, false], [2, false], [4, false]], 'typing the marker from stdin: OFF (4), a refused letter (2), and Windows line ends mid-text OFF (4), the marker in no output');

  /* ------------------------------------------------------------------ the lock: taken over only from a holder that is gone */
  const lockFile = path.join(TEST_HOME, 'eye.lock');
  const take = () => { try { return lastJson(child(`console.log(JSON.stringify(eye.takeLockAt(${JSON.stringify(lockFile)})));`).out); } catch { return 'threw'; } };
  fs.writeFileSync(lockFile, '');
  const freshEmpty = take();
  const old = new Date(Date.now() - 60000);
  fs.writeFileSync(lockFile, '');
  fs.utimesSync(lockFile, old, old);
  const staleEmpty = take();
  fs.writeFileSync(lockFile, String(process.pid));
  const liveHolder = take();
  fs.rmSync(lockFile, { force: true });
  const none = take();
  fs.rmSync(lockFile, { force: true });
  same([freshEmpty, staleEmpty, liveHolder, none], [false, true, false, true], 'the lock: an empty one just made is held, an old empty one is taken over, a live holder keeps it, none is free');
  same([onLine.status, /stdin only/.test(onLine.stdout), `${onLine.stdout}${onLine.stderr}`.includes(MARK)], [2, true, false], 'the marker on the command line: refused (2), "stdin only", the marker not repeated');
  const times = (file) => read(file).split(MARK).length - 1;
  same([times(realLog), times(path.join(TEST_HOME, 'actions.jsonl'))], [1, 1], "the marker is in neither log but for case 3's own log- line");

  if (failed.length > 0) throw new Error(`${failed.length} failed:\n  ${failed.join('\n  ')}`);
  console.log(`check-remote-eye: ${passed} passed`);
} catch (error) {
  console.log(`check-remote-eye: FAILED after ${passed}: ${String(error && error.message).slice(0, 2000)}`);
  process.exitCode = 1;
} finally {
  if (madeOff) fs.rmSync(madeOff, { force: true });
  fs.rmSync(TEST_HOME, { recursive: true, force: true });
}
