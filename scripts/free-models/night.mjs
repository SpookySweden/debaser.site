/*
 * FREE MODELS, the night shift (Luke, 2026-11-30: "Yes, nightly when due (Recommended)"): once a night, when the whole
 * check suite is owed, it runs on the gaming PC (never on SERVER) and the result is left for the morning in
 * `I:\DEBASER\sessions\night\<date>.json`, each failure with the local model's guess at why. No Claude usage.
 *
 * Owed: no full run on record, one a week old, one with a failure that is not red on purpose, or a push since it that
 * changed something every check depends on. Never while a game runs, the PC is busy, or `live-drives.off` is set.
 * A game that starts part way through ends the run within seconds (a watch started on the PC beside it,
 * pc-guard/night-watch.cjs): that night is written as stopped, not red, and the suite stays owed.
 * The run's stamp goes to `night\last-full.json`, which `npm run checks:changed` reads, so day sessions stop owing it.
 */
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, openSync, closeSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gamingPc } from './pc.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const SESSIONS = 'I:\\DEBASER\\sessions';
const HEAVY = 'C:\\Users\\lukek\\AppData\\Local\\Claude-Data\\claude_pzs8sxrjxfjjc\\side-session-notes\\local_4199eda8-86da-45a4-a7de-3c7b0c1c4383';
/** SERVER's own clock: from 1 in the morning, no new run after 6. */
export const NIGHT = { from: 1, to: 6 };
const WEEK = 7 * 86_400_000;
/** The suite takes about 20 minutes; one still going after this is given up on. */
const MOST_MS = 90 * 60_000;
const MOST_EXPLAINED = 10;

export const nightDir = (sessions = process.env.FM_SESSIONS_DIR || SESSIONS) => join(sessions, 'night');

function readJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(value, null, 2));
  renameSync(`${file}.tmp`, file);
}

const localDate = (now) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

/** Why the whole suite is owed, or null. `changed`: the files pushed since the last full run's commit. */
export function owed({ last, changed, everything, knownRed, now }) {
  const at = Date.parse(last?.at);
  if (!Number.isFinite(at)) return 'no full run on record';
  if (now.getTime() - at >= WEEK) return 'the last full run is a week old';
  const unexpected = Array.isArray(last.failedChecks) ? last.failedChecks.filter((name) => !knownRed.includes(name)) : last.failed === 0 ? [] : ['?'];
  if (unexpected.length > 0) return 'the last full run had a failure';
  if (changed === null) return 'git cannot say what changed since the last full run';
  const trigger = changed.find((file) => everything.includes(file));
  return trigger ? `${trigger} changed since the last full run` : null;
}

/** The pass and fail lines of a full run's output; null when it never reached its total. */
export function readRun(log) {
  const total = /^(\d+)\/(\d+) checks passed/m.exec(log);
  if (!total) return null;
  const failed = [...log.matchAll(/^FAIL (check-[\w.-]+\.cjs)[ \t]*(.*)$/gm)].map((m) => ({ name: m[1], said: m[2].trim().slice(0, 500) }));
  // Ran but could not judge (run-checks' "n/j" lines: a stale build, R1201-08): their own count, never passed or failed.
  const notJudged = [...log.matchAll(/^n\/j {2}(check-[\w.-]+\.cjs)[ \t]*(.*)$/gm)].map((m) => ({ name: m[1], said: m[2].trim().slice(0, 500) }));
  // "(gaming PC)" before 2026-12-01, "(the gaming PC)" since the lane took several workers; the last line as a fallback.
  const commit = /^worker \((?:the )?gaming PC\) at ([0-9a-f]{7,40})/im.exec(log)?.[1] ?? /^CHECKS \w+ on the gaming PC at ([0-9a-f]{7,40})/im.exec(log)?.[1] ?? '';
  return { passed: Number(total[1]), total: Number(total[2]), failed, notJudged, commit };
}

const git = (root, ...args) => {
  const out = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', timeout: 90_000, windowsHide: true, maxBuffer: 20_000_000 });
  return out.status === 0 ? out.stdout.trim() : null;
};

/** A file of the copy as it is now: the filler runs for weeks while its copy of main moves under it. */
function fresh(file) {
  const need = createRequire(file);
  delete need.cache[need.resolve(file)];
  return need(file);
}

/** The runner's own lists, read from the copy of main the run is of. */
export function lists(root) {
  const knownRed = fresh(join(root, 'scripts', 'known-red-checks.cjs')).map(({ check }) => check);
  const everything = [...fresh(join(root, 'scripts', 'checks-changed.cjs')).EVERYTHING];
  return { knownRed, everything };
}

/** The PC is on, no game is on it, and no job of another session holds it. */
export async function pcFree({ pc = gamingPc, heavy = process.env.FM_HEAVY_DIR || HEAVY } = {}) {
  if (existsSync(join(heavy, 'live-drives.off'))) return false;
  const state = await pc.probe();
  if (!state || state.league || state.crimson) return false;
  try {
    return fresh(join(heavy, 'remote-lane.cjs')).choose({ kind: 'checks' }, false).where === 'pc';
  } catch {
    return false;
  }
}

const STOPPED = 'night shift: stopped for a game';

/** Starts the suite on the PC; resolves with its output when it ends. */
export async function startRun({ root, sha, log, heavy = process.env.FM_HEAVY_DIR || HEAVY, pc = gamingPc, mostMs = MOST_MS }) {
  mkdirSync(dirname(log), { recursive: true });
  // No run that nothing on the PC would end for a game.
  const watch = await pc.nightWatch(sha, mostMs + 30 * 60_000);
  if (!watch) {
    writeFileSync(log, 'night shift: no watch for games could be started on the PC, so nothing was run\n');
    return readFileSync(log, 'utf8');
  }
  const out = openSync(log, 'w');
  let over = false;
  let lost = false;
  await new Promise((done) => {
    const child = spawn(process.execPath, [join(HERE, 'night-run.cjs'), join(heavy, 'remote-lane.cjs'), root, sha], { stdio: ['ignore', out, out], windowsHide: true });
    // End the job on the PC as well as everything started for it here (`kill` alone would leave both).
    const end = async () => {
      await pc.nightStop(sha);
      if (process.platform === 'win32') spawnSync('taskkill', ['/f', '/t', '/pid', String(child.pid)], { windowsHide: true });
      else child.kill('SIGKILL');
    };
    // Far too long, or the watch is gone while the run goes on.
    const stop = setTimeout(end, mostMs);
    watch.ended.then((left) => {
      if (left || over) return;
      lost = true;
      end();
    });
    const finished = () => {
      over = true;
      clearTimeout(stop);
      done();
    };
    child.on('exit', finished);
    child.on('error', finished);
  });
  closeSync(out);
  // The watch leaves within a few seconds of the run; its last word may still be on the way.
  let waiting;
  await Promise.race([watch.ended, new Promise((done) => (waiting = setTimeout(done, 15_000)))]);
  clearTimeout(waiting);
  if (watch.why()) appendFileSync(log, `\n${STOPPED} (${watch.why()})\n`);
  else if (lost) appendFileSync(log, '\nnight shift: the watch on the PC was lost, so the run was ended\n');
  watch.close();
  return readFileSync(log, 'utf8');
}

/** What a failed check is for: the comment at its top. */
function about(root, name) {
  for (const folder of ['Temp', 'scripts']) {
    const file = join(root, folder, name);
    if (existsSync(file)) return readFileSync(file, 'utf8').split('*/')[0].slice(0, 1500);
  }
  return '';
}

async function explainOne(board, root, failure) {
  try {
    const answer = await board.ask('explain', {
      question: 'This automatic check of a website failed overnight. In one or two plain sentences, for an owner who does not read code: what it was checking and the likely cause from what it said. Say "not sure" rather than guess.',
      text: `check: ${failure.name}\nits own description:\n${about(root, failure.name)}\n\nit said:\n${failure.said}`,
      privacy: 'local-only',
    });
    return answer.ok ? answer.text.replace(/\s+/g, ' ').trim().slice(0, 400) : '';
  } catch {
    return '';
  }
}

/** Writes the morning's result, and the stamp (here and on the PC) when the suite really ran to its end. */
export async function report({ board, root, sessions, text, now, started, knownRed, sha = '', pc = gamingPc }) {
  const dir = nightDir(sessions);
  // The night it began, however late the result is written.
  const date = localDate(new Date(started));
  const run = readRun(text);
  // The log's own line says what the worker really ran; with none, the commit the night asked for (R1204-18: the 12-02
  // and 12-03 stamps said "", from a filler loaded before the label fix, and nobody could tell what they were of).
  if (run && !run.commit) run.commit = sha;
  const minutes = Math.round((now.getTime() - started) / 60_000);
  if (!run) {
    const stopped = text.includes(STOPPED);
    writeJson(join(dir, `${date}.json`), { date, at: now.toISOString(), finished: false, ...(stopped ? { stopped: 'a game started' } : {}), minutes: stopped ? 0 : minutes, failed: [], knownRed: [] });
    return false;
  }
  const real = run.failed.filter((f) => !knownRed.includes(f.name));
  const failed = [];
  for (const [at, failure] of real.entries()) failed.push({ ...failure, why: at < MOST_EXPLAINED ? await explainOne(board, root, failure) : '' });
  const red = run.failed.filter((f) => knownRed.includes(f.name)).map((f) => f.name);
  writeJson(join(dir, `${date}.json`), { date, at: now.toISOString(), finished: true, commit: run.commit, passed: run.passed, total: run.total, minutes, failed, knownRed: red, notJudged: run.notJudged });
  const stamp = { at: now.toISOString(), commit: run.commit, total: run.total, failed: run.failed.length, failedChecks: run.failed.map((f) => f.name) };
  writeJson(join(dir, 'last-full.json'), stamp);
  await pc.nightStamp(stamp);
  return true;
}

/**
 * The filler's job. It starts the run and returns at once, so the card carries on with other work; a later turn finds it
 * finished and writes the report. Returns true only when it wrote or started something.
 */
export function nightShift({ board, root, sessions, now = () => new Date(), free = pcFree, run = startRun, log = git, say = console.log, pc = gamingPc }) {
  let going = null;
  const write = async (job) => {
    await report({ board, root, sessions, pc, now: now(), ...job });
    say('filler: night shift: the result is written');
    return true;
  };
  return async function turn({ force = false } = {}) {
    if (going) {
      if (going.text === null) return false;
      const done = going;
      going = null;
      return write(done);
    }
    const at = now();
    // A night begun but never written up: the filler was restarted under it. Its log has the answer, in time.
    const dirNow = nightDir(sessions);
    const tried = readJson(join(dirNow, 'tried.json'), null);
    if (tried?.started && !existsSync(join(dirNow, `${tried.date}.json`))) {
      const file = join(dirNow, `${tried.date}.log`);
      const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
      if (!readRun(text) && at.getTime() - tried.started < MOST_MS) return false;
      return write({ text, started: tried.started, knownRed: lists(root).knownRed, sha: tried.commit ?? '' });
    }
    const hour = at.getHours();
    if (!force && (hour < NIGHT.from || hour >= NIGHT.to)) return false;
    const dir = nightDir(sessions);
    const date = localDate(at);
    // Once a night, however it went.
    if (!force && readJson(join(dir, 'tried.json'), {}).date === date) return false;
    const last = readJson(join(dir, 'last-full.json'), null);
    log(root, 'fetch', '-q', 'origin', 'main');
    const head = log(root, 'rev-parse', 'origin/main');
    if (!head) return false;
    const diff = last?.commit ? log(root, 'diff', '--name-only', '--no-renames', last.commit, head) : null;
    const { knownRed, everything } = lists(root);
    const why = owed({ last, changed: diff === null ? null : diff.split('\n'), everything, knownRed, now: at });
    if (!why && !force) return false;
    if (!(await free())) return false;
    writeJson(join(dir, 'tried.json'), { date, started: at.getTime(), why: why ?? 'asked for', commit: head });
    say(`filler: night shift: running the whole suite on the gaming PC (${why ?? 'asked for'})`);
    const job = { text: null, started: at.getTime(), knownRed, sha: head };
    going = job;
    run({ root, sha: head, log: join(dir, `${date}.log`) }).then(
      (text) => (job.text = text),
      () => (job.text = ''),
    );
    return true;
  };
}
