/*
 * The night shift (SPEC-free-models.md; Luke, 2026-11-30: "Yes, nightly when due (Recommended)"): the whole suite runs
 * on GitHub's computers once a night when owed (never the gaming PC, 2027-01-01), and the morning gets a short result.
 * Everything outside is pretended here: no GitHub, no model, no git, nothing outside a temporary folder.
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

  /* ------------------------------------------------------------------ what GitHub's computers said */
  const red = require(path.join(ROOT, 'scripts/known-red-checks.cjs'))[0].check;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fm-night-'));
  const logFile = (name, lines) => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, lines.join('\n'));
    return file;
  };
  const one = logFile('one.log', ['ok   check-a.cjs                        fine', `FAIL ${red.padEnd(34)} AssertionError: locked`, 'FAIL check-b.cjs                        AssertionError: the key is missing', 'n/j  check-c.cjs                        NOT JUDGED: stale build']);
  const two = logFile('two.log', ['ok   check-a-long.cjs                   fine']);
  const job = (command, conclusion, log) => ({ name: command.slice(0, 20), command, conclusion, log });
  const checks = (names) => `npm run -s checks -- --jobs 3 --names ${names}`;
  const answer = (over = {}) => ({
    url: 'https://github.com/o/r/actions/runs/1',
    head: 'abc1234',
    changed: [],
    atHome: ['check-db.cjs'],
    jobs: [job(checks(`check-a.cjs,${red},check-b.cjs,check-c.cjs`), 'failure', one), job(checks('check-a-long.cjs'), 'success', two), job('node Temp/check-big.cjs --shard 1/2', 'success', null), job('node Temp/check-big.cjs --shard 2/2', 'success', null)],
    ...over,
  });
  const read1 = night.readFleet(answer(), { home: { 'check-db.cjs': 'the real database' } });
  same([read1.passed, read1.total, read1.missing], [3, 7, []], 'two ok and the check in parts; the total counts every check, home ones too');
  same(read1.failed, [{ name: red, said: 'AssertionError: locked' }, { name: 'check-b.cjs', said: 'AssertionError: the key is missing' }], 'the red ones, with what they said');
  same(read1.notJudged.map((n) => n.name), ['check-c.cjs', 'check-db.cjs'], "a check's own NOT JUDGED and the home ones, never passed");
  ok(read1.notJudged[1].said.includes('the real database'), 'a home one says why it stayed home');
  // The runner leaves a few checks out of every suite: named to a computer, they are no part of it and owe no line.
  const left = night.readFleet(answer({ suite: ['check-a-long.cjs'], jobs: [job(checks('check-a-long.cjs,check-by-hand.cjs'), 'success', two)], atHome: ['check-by-hand.cjs'] }));
  same([left.passed, left.total, left.missing, left.notJudged], [1, 1, [], []], 'a check no suite runs is not counted at all');
  // Planted: a computer that was let go gave no log. Its checks are missing, not passed.
  const gone = night.readFleet(answer({ jobs: [job(checks('check-a.cjs,check-a-long.cjs'), 'cancelled', two), job('node Temp/check-big.cjs --shard 1/2', 'success', null), job('node Temp/check-big.cjs --shard 2/2', 'cancelled', null)] }));
  same([gone.passed, gone.missing], [1, ['check-a.cjs', 'check-big.cjs']], 'no line, or a part with no answer: missing (and a name that only starts another is not taken for it)');
  same(night.readFleet(answer({ jobs: [job('node Temp/check-big.cjs --shard 1/2', 'failure', one)], atHome: [] })).failed.map((f) => f.name), ['check-big.cjs'], 'one red part: the check is red');

  /* ------------------------------------------------------------------ one night */
  const sessions = path.join(dir, 'sessions');
  let clock = new Date(2026, 0, 10, 14, 0, 0);
  let head = 'aaaa111';
  let finish = null;
  const runs = [];
  const asked = [];
  const said = [];
  let busy = 0;
  const board = { ask: async (kind, request) => (asked.push({ kind, ...request }), { ok: true, text: 'It looked for a key\nand it was gone.' }) };
  const options = {
    board,
    root: ROOT,
    sessions,
    now: () => clock,
    log: (root, ...args) => (args[0] === 'rev-parse' ? head : args[0] === 'diff' ? 'app/page.tsx' : ''),
    run: (run) => (runs.push(run), new Promise((done) => (finish = (fleet, said = '') => (fs.writeFileSync(run.log, said), fleet && fs.writeFileSync(run.result, JSON.stringify(fleet)), done())))),
    say: (line) => said.push(line),
    free: async () => ({ ok: busy !== null && busy + night.TAKES <= night.COMPUTERS, busy }),
  };
  const turn = night.nightShift(options);
  const folder = path.join(sessions, 'night');
  const settled = () => new Promise((done) => setImmediate(done));

  same(await turn(), false, 'not by day');
  clock = new Date(2026, 0, 10, 2, 0, 0);
  // The lanes go first: with too few computers left, or no answer, nothing is sent and the night is not used up.
  busy = 25;
  same([await turn(), await turn()], [false, false], 'the lanes have the computers: it waits');
  busy = null;
  same(await turn(), false, 'GitHub cannot be asked: it waits');
  ok(runs.length === 0 && !fs.existsSync(path.join(folder, 'tried.json')) && said.filter((l) => /waiting for room/.test(l)).length === 1, 'nothing sent, the night not used up, said once');
  busy = 24;
  same(await turn(), true, 'owed, at night, room for 16: it starts');
  same([runs.length, path.basename(runs[0].result)], [1, '2026-01-10.fleet.json'], 'one send');
  same(await turn(), false, 'still at GitHub: nothing to do');
  finish(answer());
  await settled();
  clock = new Date(2026, 0, 10, 2, 25, 0);
  same(await turn(), true, 'finished: it writes the result');
  const result = read(path.join(folder, '2026-01-10.json'));
  same([result.finished, result.on, result.commit, result.passed, result.total, result.minutes], [true, 'GitHub', 'abc1234', 3, 7, 25], 'the morning result');
  same(result.failed, [{ name: 'check-b.cjs', said: 'AssertionError: the key is missing', why: 'It looked for a key and it was gone.' }], 'real failures, each explained');
  same(result.knownRed, [red], 'red on purpose listed apart');
  same(result.notJudged.map((n) => n.name), ['check-c.cjs', 'check-db.cjs'], 'named as not judged');
  same([asked.length, asked[0].without], [1, ['local', 'claude']], "asked once, never of the gaming PC's model or a paid one");
  const stamp = read(path.join(folder, 'last-full.json'));
  same([stamp.total, stamp.failed, stamp.failedChecks, stamp.notJudged], [7, 2, [red, 'check-b.cjs'], ['check-c.cjs', 'check-db.cjs']], 'the stamp checks:changed reads');
  same(await turn(), false, 'once a night, even though a failure still owes one');

  clock = new Date(2026, 0, 11, 2, 0, 0);
  same(await turn(), true, 'the next night it goes again for the failure');
  finish(null, 'fleet: NOT RUN: GitHub could not be reached\n');
  await settled();
  same(await turn(), true, 'a run that gave nothing back is written as such');
  const nothing = read(path.join(folder, '2026-01-11.json'));
  same([nothing.finished, nothing.stopped], [false, 'GitHub could not be reached'], 'not finished, with why');
  same(read(path.join(folder, 'last-full.json')).total, 7, 'and the stamp is left alone');

  // Planted: one computer lost. No stamp, and the lost checks are named.
  clock = new Date(2026, 0, 12, 2, 0, 0);
  same(await turn(), true, 'and again');
  finish(answer({ head: 'ffff999', jobs: [job(checks('check-a.cjs,check-a-long.cjs'), 'cancelled', two)] }));
  await settled();
  same(await turn(), true, 'written');
  const lost = read(path.join(folder, '2026-01-12.json'));
  same([lost.finished, lost.missing, lost.stopped], [false, ['check-a.cjs'], '1 checks gave no answer'], 'unfinished, naming what gave no answer');
  same(read(path.join(folder, 'last-full.json')).commit, 'abc1234', 'and the stamp still names the last whole run');

  clock = new Date(2026, 0, 13, 2, 0, 0);
  same(await turn(), true, 'again');
  finish(answer({ changed: ['app/page.tsx'] }));
  await settled();
  await turn();
  same(read(path.join(folder, '2026-01-13.json')).finished, false, 'sent from a folder with changes of its own: no stamp for a commit that did not run');

  clock = new Date(2026, 0, 14, 2, 0, 0);
  fs.writeFileSync(path.join(folder, 'last-full.json'), JSON.stringify({ at: new Date(2026, 0, 13, 3).toISOString(), commit: 'aaaa111', total: 7, failed: 0, failedChecks: [] }));
  same(await turn(), false, 'green and nothing that moves every check: no run');
  same(runs.length, 4, 'four sends in all');

  /* ------------------------------------------------------------------ the filler restarted under a run */
  const again = path.join(dir, 'again');
  const nightOf = path.join(again, 'night');
  fs.mkdirSync(nightOf, { recursive: true });
  clock = new Date(2026, 0, 15, 2, 30);
  fs.writeFileSync(path.join(nightOf, 'tried.json'), JSON.stringify({ date: '2026-01-15', started: new Date(2026, 0, 15, 2).getTime(), commit: 'cccc333' }));
  const restarted = night.nightShift({ ...options, sessions: again });
  same([await restarted(), runs.length], [false, 4], 'no answer yet: it waits, and starts no second run');
  fs.writeFileSync(path.join(nightOf, '2026-01-15.fleet.json'), JSON.stringify(answer({ head: '' })));
  same(await restarted(), true, 'the answer is there: the result is written from it');
  same([read(path.join(nightOf, '2026-01-15.json')).finished, read(path.join(nightOf, 'last-full.json')).commit], [true, 'cccc333'], 'finished, on the commit asked for when the answer names none');

  /* ------------------------------------------------------------------ counting GitHub's jobs */
  const answers = {
    'actions/runs?status=in_progress&per_page=100': { workflow_runs: [{ id: 1 }, { id: 2 }] },
    'actions/runs?status=queued&per_page=100': { workflow_runs: [{ id: 3 }] },
    'actions/runs?status=waiting&per_page=100': { workflow_runs: [] },
    'actions/runs?status=pending&per_page=100': { workflow_runs: [] },
    'actions/runs/1/jobs?per_page=100': { jobs: [{ status: 'in_progress' }, { status: 'queued' }, { status: 'completed' }] },
    'actions/runs/2/jobs?per_page=100': { jobs: [{ status: 'in_progress' }] },
    'actions/runs/3/jobs?per_page=100': { jobs: [] },
  };
  same(await night.busyJobs(async (p) => answers[p] ?? null), 4, 'running and waiting jobs, finished ones not; a run with none laid out counts one');
  same(await night.busyJobs(async (p) => (p.includes('runs/2/') ? null : answers[p])), null, 'half an answer is no answer');

  /* ------------------------------------------------------------------ the send itself, with a pretend fleet */
  const pretend = path.join(dir, 'root');
  fs.mkdirSync(path.join(pretend, 'scripts'), { recursive: true });
  fs.writeFileSync(path.join(pretend, 'scripts/fleet.cjs'), "const a = process.argv.slice(2); require('fs').writeFileSync(a[a.indexOf('--result') + 1], JSON.stringify({ args: a })); console.log('sent');\n");
  const out = { log: path.join(dir, 'send', 'x.log'), result: path.join(dir, 'send', 'x.fleet.json') };
  await night.startRun({ root: pretend, ...out });
  same(read(out.result).args.slice(0, 9), ['NIGHT-SHIFT', '--checks', 'all', '--shards', '24', '--minutes', '60', '--no-main', '--result'], 'the whole suite, over 24 computers');
  same(fs.readFileSync(out.log, 'utf8').trim(), 'sent', 'its words kept');
  fs.writeFileSync(path.join(pretend, 'scripts/fleet.cjs'), 'setInterval(() => {}, 1000);\n');
  const began = Date.now();
  await night.startRun({ root: pretend, ...out, mostMs: 300 });
  ok(Date.now() - began < 20_000 && !fs.existsSync(out.result), 'a wait that never ends is given up, and no older answer is left to be read');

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
  same(newestStamp([own, theirs]).total, 7, "the night's newer run wins over the folder's older one");
  fs.writeFileSync(own, JSON.stringify({ at: '2027-01-01T00:00:00Z', total: 1 }));
  same(newestStamp([own, theirs]).total, 1, "a newer run of the folder's own wins");
  same(newestStamp([theirs, own]).total, 1, 'whichever order');
  fs.writeFileSync(own, '{ half');
  same(newestStamp([own, theirs]).total, 7, 'an unreadable stamp is passed over');
  same(newestStamp([own, path.join(dir, 'none.json')]), null, 'none at all');

  fs.rmSync(dir, { recursive: true, force: true });

  console.log(`PASS ${passed} night shift checks`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
