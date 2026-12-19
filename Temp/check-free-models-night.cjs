/*
 * The night shift (SPEC-free-models.md; Luke, 2026-11-30: "Yes, nightly when due (Recommended)"): the whole suite runs
 * on the gaming PC once a night when owed, and the morning gets a short result. Everything outside is pretended here:
 * no PC, no model, no git, nothing outside a temporary folder.
 *   node Temp/check-free-models-night.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
let passed = 0;
const same = (actual, expected, what) => {
  assert.deepEqual(actual, expected, what);
  passed += 1;
};
const ok = (value, what) => same(Boolean(value), true, what);

(async () => {
  const night = await import(pathToFileURL(path.join(ROOT, 'scripts/free-models/night.mjs')).href);
  const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

  /* ------------------------------------------------------------------ owed */
  const now = new Date(2026, 0, 10, 2, 0, 0);
  const base = { changed: [], everything: ['package.json'], knownRed: ['check-red.cjs'], now };
  const run = (daysAgo, failedChecks) => ({ at: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(), failed: failedChecks.length, failedChecks });
  same(night.owed({ ...base, last: null }), 'no full run on record', 'nothing on record owes one');
  same(night.owed({ ...base, last: run(1, []) }), null, 'a fresh green run owes nothing');
  same(night.owed({ ...base, last: run(1, ['check-red.cjs']) }), null, 'red on purpose is not owed');
  ok(night.owed({ ...base, last: run(8, []) }), 'a week old is owed');
  ok(night.owed({ ...base, last: run(1, ['check-other.cjs']) }), 'a real failure is owed');
  same(night.owed({ ...base, last: run(1, []), changed: ['app/page.tsx'] }), null, 'an ordinary push is covered by checks:changed');
  ok(night.owed({ ...base, last: run(1, []), changed: ['app/page.tsx', 'package.json'] }), 'a push that moves every check is owed');
  ok(night.owed({ ...base, last: run(1, []), changed: null }), 'not knowing what changed is owed');

  /* ------------------------------------------------------------------ reading a run */
  const log = [
    'worker (gaming PC) at abc1234: some commit',
    'ok   check-a.cjs                        fine',
    'FAIL check-red.cjs                      AssertionError: locked',
    'FAIL check-b.cjs                        AssertionError: the key is missing',
    '',
    '1/3 checks passed',
    'CHECKS FAILED on the gaming PC at abc1234 in 10s.',
  ].join('\n');
  same(night.readRun(log), { passed: 1, total: 3, commit: 'abc1234', failed: [{ name: 'check-red.cjs', said: 'AssertionError: locked' }, { name: 'check-b.cjs', said: 'AssertionError: the key is missing' }], notJudged: [] }, 'the pass and fail lines');
  // R1201-08: a check that could not judge (a stale build) is its own count, never a pass or a failure.
  const stale = night.readRun('ok   check-a.cjs  fine\nn/j  check-build-trace.cjs  NOT JUDGED: stale build: next.config.ts is newer than the build\n\n1/2 checks passed; 1 not judged: check-build-trace.cjs (stale build)\n');
  same([stale.passed, stale.total, stale.failed, stale.notJudged.map((n) => n.name)], [1, 2, [], ['check-build-trace.cjs']], 'a not-judged line is counted apart');
  same(night.readRun('ssh: connection reset'), null, 'a run that never reached its total is not a result');
  // Since the lane took several workers (2026-12-01 00:33Z) it prints "(the gaming PC)"; the first real night's stamp lost its commit to that.
  same(night.readRun('worker (the gaming PC) at 4067595: STATE: x\n\n302/302 checks passed\n').commit, '4067595', 'the commit, with the lane label of several workers');
  same(night.readRun('302/302 checks passed\nCHECKS PASSED on the gaming PC at def5678 in 9s.\n').commit, 'def5678', 'the commit from the last line when the first is missing');

  /* ------------------------------------------------------------------ one night */
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fm-night-'));
  const sessions = path.join(dir, 'sessions');
  let clock = new Date(2026, 0, 10, 14, 0, 0);
  let free = false;
  let head = 'aaaa111';
  let finish = null;
  const runs = [];
  const asked = [];
  const board = { ask: async (kind, request) => (asked.push({ kind, ...request }), { ok: true, text: 'It looked for a key\nand it was gone.' }) };
  const left = [];
  const options = {
    board,
    root: ROOT,
    sessions,
    now: () => clock,
    free: async () => free,
    log: (root, ...args) => (args[0] === 'rev-parse' ? head : args[0] === 'diff' ? 'app/page.tsx' : ''),
    run: (run) => (runs.push(run), new Promise((done) => (finish = done))),
    say: () => {},
    pc: { nightStamp: async (stamp) => (left.push(stamp), true) },
  };
  const turn = night.nightShift(options);
  const folder = path.join(sessions, 'night');

  same(await turn(), false, 'not by day');
  clock = new Date(2026, 0, 10, 2, 0, 0);
  same(await turn(), false, 'not while the PC is taken or a game runs');
  ok(!fs.existsSync(path.join(folder, 'tried.json')), 'and that does not use up the night');
  free = true;
  same(await turn(), true, 'owed, at night, PC free: it starts');
  same([runs.length, runs[0].sha], [1, 'aaaa111'], 'on main as pushed');
  same(await turn(), false, 'still running: the card goes to other jobs');
  const red = require(path.join(ROOT, 'scripts/known-red-checks.cjs'))[0].check;
  finish(log.replace('check-red.cjs', red));
  await new Promise((done) => setImmediate(done));
  clock = new Date(2026, 0, 10, 2, 25, 0);
  same(await turn(), true, 'finished: it writes the result');
  const result = read(path.join(folder, '2026-01-10.json'));
  same([result.finished, result.commit, result.passed, result.total, result.minutes], [true, 'abc1234', 1, 3, 25], 'the morning result');
  same(result.failed, [{ name: 'check-b.cjs', said: 'AssertionError: the key is missing', why: 'It looked for a key and it was gone.' }], 'real failures, each explained');
  same(result.knownRed, [red], 'red on purpose listed apart');
  same([asked.length, asked[0].privacy], [1, 'local-only'], 'explained by the local model only, known reds not at all');
  const stamp = read(path.join(folder, 'last-full.json'));
  same([stamp.total, stamp.failed, stamp.failedChecks], [3, 2, [red, 'check-b.cjs']], 'the stamp checks:changed reads');
  same(left, [stamp], 'and a copy of it left on the PC');
  same(await turn(), false, 'once a night, even though a failure still owes one');

  clock = new Date(2026, 0, 11, 2, 0, 0);
  same(await turn(), true, 'the next night it goes again for the failure');
  finish('ssh: connection reset');
  await new Promise((done) => setImmediate(done));
  same(await turn(), true, 'a run that broke off is written as such');
  same(read(path.join(folder, '2026-01-11.json')).finished, false, 'not finished');
  same(read(path.join(folder, 'last-full.json')).total, 3, 'and the stamp is left alone');

  clock = new Date(2026, 0, 12, 2, 0, 0);
  fs.writeFileSync(path.join(folder, 'last-full.json'), JSON.stringify({ at: new Date(2026, 0, 11, 3).toISOString(), commit: 'aaaa111', total: 3, failed: 0, failedChecks: [] }));
  same(await turn(), false, 'green and nothing that moves every check: no run');
  same(runs.length, 2, 'two runs in all');

  /* ------------------------------------------------------------------ a game starts part way through */
  const watching = require(path.join(ROOT, 'scripts/free-models/pc-guard/night-watch.cjs'));
  const lock = { kind: 'checks', sha: 'abc1234', pid: 77, started: new Date(5000).toISOString() };
  const looked = (over) => watching.look({ lock, sha: 'abc1234', since: 4000, game: 'Steam game 480', seen: false, ...over });
  same(looked({}), { do: 'stop', pid: 77 }, "a game ends the night's job");
  same(looked({ game: '' }), { do: 'wait', seen: true, missed: false }, 'no game: it goes on');
  same(looked({ lock: null }), { do: 'wait', seen: false, missed: false }, 'the job not begun yet');
  same(looked({ lock: null, seen: true }), { do: 'wait', seen: true, missed: true }, 'one look without the lock is not the end');
  same(looked({ lock: null, seen: true, missed: true }), { do: 'over' }, 'gone twice: the job ended, the watch leaves');
  same(
    [{ kind: 'verify' }, { sha: 'def5678' }, { pid: 'x' }, { started: new Date(1000).toISOString() }].map((over) => looked({ lock: { ...lock, ...over } }).do),
    ['wait', 'wait', 'wait', 'wait'],
    "never another session's job: another kind or commit, or one begun before the night's",
  );

  // The run itself, with a pretend lane and watch.
  const lane = path.join(dir, 'heavy');
  fs.mkdirSync(lane);
  const laneRuns = (body) => fs.writeFileSync(path.join(lane, 'remote-lane.cjs'), `exports.runOnPc = ${body};\n`);
  const pretendWatch = (why, ended = Promise.resolve(true)) => ({ ended, why: () => why, close: () => {} });
  const asked2 = [];
  const pretendPc = (over) => ({ nightWatch: async (sha) => (asked2.push(sha), pretendWatch('')), nightStop: async () => true, nightStamp: async () => true, ...over });
  const log2 = path.join(dir, 'run.log');
  laneRuns("async () => { console.log('worker (gaming PC) at abc1234: x'); console.log('ok   check-a.cjs  fine'); return null; }");
  const plain = await night.startRun({ root: ROOT, sha: 'abc1234', log: log2, heavy: lane, pc: pretendPc() });
  ok(asked2[0] === 'abc1234' && plain.includes('worker') && !plain.includes('stopped for a game'), 'the watch is started with the run; no game, nothing said of one');
  const stoppedText = await night.startRun({ root: ROOT, sha: 'abc1234', log: log2, heavy: lane, pc: pretendPc({ nightWatch: async () => pretendWatch('Steam game 480') }) });
  ok(stoppedText.includes('stopped for a game (Steam game 480)'), 'a run the watch ended says so');
  const where = path.join(dir, 'stopped');
  await night.report({ board, root: ROOT, sessions: where, text: stoppedText, now: new Date(2026, 0, 12, 7), started: new Date(2026, 0, 12, 2).getTime(), knownRed: [], pc: pretendPc() });
  const gamed = read(path.join(where, 'night', '2026-01-12.json'));
  same([gamed.finished, gamed.stopped, gamed.failed], [false, 'a game started', []], 'stopped, not red');
  ok(!fs.existsSync(path.join(where, 'night', 'last-full.json')), 'no stamp: still owed for another night');
  const unwatched = await night.startRun({ root: ROOT, sha: 'abc1234', log: log2, heavy: lane, pc: pretendPc({ nightWatch: async () => null }) });
  ok(unwatched.includes('nothing was run') && !unwatched.includes('worker'), 'no run without a watch on it');

  // Far too long: the job on the PC is ended too, not only the process here. The same when the line to the watch breaks.
  laneRuns('() => new Promise(() => setInterval(() => {}, 1000))');
  const ended = [];
  const stopping = { nightStop: async (sha) => (ended.push(sha), true) };
  await night.startRun({ root: ROOT, sha: 'abc1234', log: log2, heavy: lane, mostMs: 500, pc: pretendPc({ ...stopping, nightWatch: async () => pretendWatch('', new Promise((done) => setTimeout(() => done(true), 3000))) }) });
  same(ended, ['abc1234'], 'the PC is told to end it');
  const broke = await night.startRun({ root: ROOT, sha: 'abc1234', log: log2, heavy: lane, pc: pretendPc({ ...stopping, nightWatch: async () => pretendWatch('', new Promise((done) => setTimeout(() => done(false), 300))) }) });
  same([ended.length, broke.includes('watch on the PC was lost')], [2, true], 'a lost watch ends the run');

  /* ------------------------------------------------------------------ only a free PC */
  fs.writeFileSync(path.join(lane, 'remote-lane.cjs'), "exports.choose = () => ({ where: 'pc' });\n");
  const probe = (over) => night.pcFree({ heavy: lane, pc: { probe: async () => over && { steam: 0, league: false, ...over } } });
  same(await Promise.all([probe({}), probe(null), probe({ steam: 480 }), probe({ league: true }), probe({ crimson: true })]), [true, false, true, false, false], 'on, and no game on it');
  fs.writeFileSync(path.join(lane, 'remote-lane.cjs'), "exports.choose = () => ({ where: 'server' });\n");
  same(await probe({}), false, "not while the lane would not send it there (another session's job)");
  fs.writeFileSync(path.join(lane, 'remote-lane.cjs'), "exports.choose = () => ({ where: 'pc' });\n");
  fs.writeFileSync(path.join(lane, 'live-drives.off'), '');
  same(await probe({}), false, 'nor with live-drives.off set');

  /* ------------------------------------------------------------------ the filler restarted under a run */
  const again = path.join(dir, 'again');
  const nightOf = path.join(again, 'night');
  fs.mkdirSync(nightOf, { recursive: true });
  clock = new Date(2026, 0, 13, 2, 30);
  fs.writeFileSync(path.join(nightOf, 'tried.json'), JSON.stringify({ date: '2026-01-13', started: new Date(2026, 0, 13, 2).getTime() }));
  const restarted = night.nightShift({ ...options, sessions: again });
  same([await restarted(), runs.length], [false, 2], 'no log yet: it waits, and starts no second run');
  fs.writeFileSync(path.join(nightOf, '2026-01-13.log'), log);
  same(await restarted(), true, 'the log is whole: the result is written from it');
  same(read(path.join(nightOf, '2026-01-13.json')).finished, true, 'finished');

  /* ------------------------------------------------------------------ a log that names no commit (R1204-18) */
  // The 12-02 and 12-03 stamps said commit "" (a filler loaded before the label fix), so nobody could tell what they were
  // of. The commit the night asked for is known before the run starts: with no line naming one, the stamp says that.
  const unnamed = '\n> node scripts/run-checks.cjs\n\nok   check-a.cjs  fine\n\n1/1 checks passed\n';
  const blank = path.join(dir, 'blank');
  const blankNight = path.join(blank, 'night');
  head = 'bbbb222';
  clock = new Date(2026, 0, 14, 2, 0, 0);
  const unnamedNight = night.nightShift({ ...options, sessions: blank, log: (root, ...args) => (args[0] === 'rev-parse' ? head : '') });
  same(await unnamedNight(), true, 'no stamp yet: it starts');
  finish(unnamed);
  await new Promise((done) => setImmediate(done));
  same(await unnamedNight(), true, 'and writes the result');
  same([read(path.join(blankNight, '2026-01-14.json')).commit, read(path.join(blankNight, 'last-full.json')).commit], ['bbbb222', 'bbbb222'], 'a log naming no commit: the commit the night asked for, in the result and the stamp');
  const late = path.join(dir, 'late');
  const lateNight = path.join(late, 'night');
  fs.mkdirSync(lateNight, { recursive: true });
  fs.writeFileSync(path.join(lateNight, 'tried.json'), JSON.stringify({ date: '2026-01-14', started: new Date(2026, 0, 14, 2).getTime(), commit: 'cccc333' }));
  fs.writeFileSync(path.join(lateNight, '2026-01-14.log'), unnamed);
  same(await night.nightShift({ ...options, sessions: late })(), true, 'a restarted filler writes it up from the log');
  same(read(path.join(lateNight, 'last-full.json')).commit, 'cccc333', "and takes the commit from tried.json when the log names none");
  head = 'aaaa111';

  /* ------------------------------------------------------------------ the lists are read as they are now */
  const copy = path.join(dir, 'copy');
  fs.mkdirSync(path.join(copy, 'scripts'), { recursive: true });
  const listed = (red) => {
    fs.writeFileSync(path.join(copy, 'scripts/known-red-checks.cjs'), `module.exports = [${red.map((check) => `{ check: '${check}' }`)}];\n`);
    fs.writeFileSync(path.join(copy, 'scripts/checks-changed.cjs'), "module.exports = { EVERYTHING: new Set(['package.json']) };\n");
    return night.lists(copy).knownRed;
  };
  same([listed(['check-x.cjs']), listed([])], [['check-x.cjs'], []], 'a list changed under the running filler is seen');

  /* ------------------------------------------------------------------ checks:changed reads the stamp */
  const { newestStamp } = require(path.join(ROOT, 'scripts/checks-changed.cjs'));
  const own = path.join(dir, 'own.json');
  const theirs = path.join(folder, 'last-full.json');
  fs.writeFileSync(own, JSON.stringify({ at: '2026-01-01T00:00:00Z', total: 1 }));
  same(newestStamp([own, theirs]).total, 3, "the night's newer run wins over the folder's older one");
  fs.writeFileSync(own, JSON.stringify({ at: '2027-01-01T00:00:00Z', total: 1 }));
  same(newestStamp([own, theirs]).total, 1, "a newer run of the folder's own wins");
  same(newestStamp([theirs, own]).total, 1, 'whichever order');
  fs.writeFileSync(own, '{ half');
  same(newestStamp([own, theirs]).total, 3, 'an unreadable stamp is passed over');
  same(newestStamp([own, path.join(dir, 'none.json')]), null, 'none at all');

  fs.rmSync(dir, { recursive: true, force: true });

  console.log(`PASS ${passed} night shift checks`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
