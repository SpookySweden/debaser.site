/*
 * FREE MODELS, the night shift (Luke, 2026-11-30: "Yes, nightly when due (Recommended)"): once a night, when the whole
 * check suite is owed, it runs on GitHub's computers (`scripts/fleet.cjs`, free) and the result is left for the morning
 * in `I:\DEBASER\sessions\night\<date>.json`, each failure with a free model's guess at why. No Claude usage.
 *
 * Neither the gaming PC nor SERVER runs a check (2027-01-01: a run sent to the PC lost its line, the order to stop never
 * arrived, and it went on unseen for seven hours until his PC could hardly move). The checks GitHub cannot judge
 * (`scripts/fleet-home.json`: speed, a graphics card, the real database, the live site, SERVER itself) are named NOT
 * JUDGED, never counted as passed.
 *
 * It goes behind everybody: before it sends, it counts the jobs running and waiting there, and begins only when the lanes
 * leave room for it (the account has 40 computers, the night takes up to 16). No room, or no answer: another look in ten
 * minutes, until the night is over.
 *
 * Owed: no full run on record, one a week old, one with a failure that is not red on purpose, or a push since it that
 * changed something every check depends on.
 * The run's stamp goes to `night\last-full.json`, which `npm run checks:changed` reads, so day sessions stop owing it.
 * A run some check of which gave no answer writes no stamp and stays owed.
 */
import { spawn, spawnSync } from 'node:child_process';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const SESSIONS = 'I:\\DEBASER\\sessions';
/** SERVER's own clock: from 1 in the morning, no new run after 6. */
export const NIGHT = { from: 1, to: 6 };
const WEEK = 7 * 86_400_000;
/** A wait still going after this is given up on. */
const MOST_MS = 2 * 3600_000;
const MOST_EXPLAINED = 10;
const SHARDS = 24;
/**
 * The most one of GitHub's computers may take. The fleet's own 25 ended one with checks whose times it had not learnt yet
 * (the first real night, 2027-01-01: 32 checks unanswered), and nobody is waiting at night.
 */
const MINUTES = 60;
/** The account's computers at GitHub, and how many one run of the fleet holds at once (fleet.yml, max-parallel). */
export const COMPUTERS = 40;
export const TAKES = 16;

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

const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const textOf = (file) => {
  try {
    return file ? readFileSync(file, 'utf8') : '';
  } catch {
    return '';
  }
};

/**
 * What GitHub's computers said, check by check. `fleet`: what `fleet.cjs --result` wrote. Every check asked of a computer
 * must have its own line in that computer's log: one with none (the computer was let go, hung, or gave no log) is
 * `missing`, never passed. A name that is no part of the suite (`fleet.suite`: the runner leaves some out of every run)
 * is not asked for. `home`: fleet-home.json, the checks that never went, with why.
 */
export function readFleet(fleet, { home = {}, text = textOf } = {}) {
  const passed = [];
  const failed = [];
  const notJudged = [];
  const skipped = [];
  const missing = [];
  const inSuite = fleet.suite?.length ? new Set(fleet.suite) : null;
  /** A check too long for one computer runs in parts, and is judged only when every part has answered. */
  const parts = new Map();
  for (const job of fleet.jobs ?? []) {
    const log = text(job.log);
    const part = /^node Temp\/(check-[\w.-]+\.cjs) --shard /.exec(job.command ?? '')?.[1];
    if (part) {
      const so = parts.get(part) ?? { red: null, gone: false };
      if (job.conclusion === 'failure') so.red ??= log.split('\n').filter((line) => /^(FAIL|\w*Error|AssertionError)/.test(line)).pop() ?? 'a part of it failed';
      else if (job.conclusion !== 'success') so.gone = true;
      parts.set(part, so);
      continue;
    }
    for (const name of /--names (\S+)/.exec(job.command ?? '')?.[1].split(',') ?? []) {
      const line = new RegExp(`^(ok|FAIL|n/j|skip) +${literal(name)}(?=\\s|$)[ \\t]*(.*)$`, 'm').exec(log);
      const said = line?.[2].trim().slice(0, 500) ?? '';
      if (!line && inSuite && !inSuite.has(name)) continue;
      if (!line) missing.push(name);
      else if (line[1] === 'ok') passed.push(name);
      else if (line[1] === 'FAIL') failed.push({ name, said });
      else if (line[1] === 'n/j') notJudged.push({ name, said });
      else skipped.push(name);
    }
  }
  for (const [name, so] of parts) {
    if (so.red !== null) failed.push({ name, said: so.red.slice(0, 500) });
    else if (so.gone) missing.push(name);
    else passed.push(name);
  }
  for (const name of (fleet.atHome ?? []).filter((n) => !inSuite || inSuite.has(n))) notJudged.push({ name, said: `not judged on GitHub: ${String(home[name] ?? 'it stays at home').slice(0, 200)}` });
  const total = passed.length + failed.length + notJudged.length + skipped.length + missing.length;
  return { passed: passed.length, total, failed, notJudged, skipped, missing };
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

/**
 * How many jobs are running or waiting at GitHub now, everybody's; null when it cannot be asked. `ask(path)`: GitHub's
 * answer for this repository, or null.
 */
export async function busyJobs(ask) {
  let busy = 0;
  for (const status of ['in_progress', 'queued', 'waiting', 'pending']) {
    const runs = (await ask(`actions/runs?status=${status}&per_page=100`))?.workflow_runs;
    if (!runs) return null;
    for (const run of runs) {
      const jobs = (await ask(`actions/runs/${run.id}/jobs?per_page=100`))?.jobs;
      if (!jobs) return null;
      // A run whose jobs are not laid out yet is at least one.
      busy += jobs.length === 0 ? 1 : jobs.filter((job) => job.status !== 'completed').length;
    }
  }
  return busy;
}

/** GitHub's answers, signed in the way fleet.cjs is: the sign-in is held in memory and never printed. */
function askGithub(root) {
  const signIn = spawnSync('gh', ['auth', 'token'], { encoding: 'utf8', windowsHide: true, timeout: 30_000 });
  const token = signIn.status === 0 ? signIn.stdout.trim() : '';
  const repo = git(root, 'remote', 'get-url', 'origin')?.replace(/^.*github\.com[:/]/, '').replace(/\.git$/, '');
  if (!token || !repo) return async () => null;
  return fresh(join(root, 'scripts', 'fleet-wait.cjs')).github({ repo, token, sleep: (ms) => new Promise((done) => setTimeout(done, ms)) }).ask;
}

/** Whether the night may begin: the jobs of the others leave it the computers it takes. */
export const room = async (root) => {
  const busy = await busyJobs(askGithub(root));
  return { ok: busy !== null && busy + TAKES <= COMPUTERS, busy };
};

/** Sends the suite to GitHub and waits for it; resolves when fleet.cjs has ended. Its words go to `log`, its answer to `result`. */
export async function startRun({ root, log, result, mostMs = MOST_MS }) {
  mkdirSync(dirname(log), { recursive: true });
  // Never another night's answer read as this one's.
  rmSync(result, { force: true });
  const out = openSync(log, 'w');
  await new Promise((done) => {
    const child = spawn(process.execPath, [join(root, 'scripts', 'fleet.cjs'), 'NIGHT-SHIFT', '--checks', 'all', '--shards', String(SHARDS), '--minutes', String(MINUTES), '--no-main', '--result', result], { cwd: root, stdio: ['ignore', out, out], windowsHide: true });
    // Only the waiting here is given up: what still runs at GitHub hurts nobody, and the fleet lets it go at its next send.
    const stop = setTimeout(() => child.kill(), mostMs);
    const finished = () => {
      clearTimeout(stop);
      done();
    };
    child.on('exit', finished);
    child.on('error', finished);
  });
  closeSync(out);
}

/** What a failed check is for: the comment at its top. */
function about(root, name) {
  for (const folder of ['Temp', 'scripts']) {
    const file = join(root, folder, name);
    if (existsSync(file)) return readFileSync(file, 'utf8').split('*/')[0].slice(0, 1500);
  }
  return '';
}

/** Why, in a free hosted model's words (the code and GitHub's logs are public). Never the gaming PC's model, never a paid one. */
async function explainOne(board, root, failure) {
  try {
    const answer = await board.ask('explain', {
      question: 'This automatic check of a website failed overnight. In one or two plain sentences, for an owner who does not read code: what it was checking and the likely cause from what it said. Say "not sure" rather than guess.',
      text: `check: ${failure.name}\nits own description:\n${about(root, failure.name)}\n\nit said:\n${failure.said}`,
      privacy: 'outside-ok',
      without: ['local', 'claude'],
    });
    return answer.ok ? answer.text.replace(/\s+/g, ' ').trim().slice(0, 400) : '';
  } catch {
    return '';
  }
}

/** Writes the morning's result, and the stamp when every check that went gave its answer. */
export async function report({ board, root, sessions, fleet, log = '', now, started, knownRed, sha = '' }) {
  const dir = nightDir(sessions);
  // The night it began, however late the result is written.
  const date = localDate(new Date(started));
  const minutes = Math.round((now.getTime() - started) / 60_000);
  const head = { date, at: now.toISOString(), on: 'GitHub' };
  const run = fleet ? readFleet(fleet, { home: readJson(join(root, 'scripts', 'fleet-home.json'), {}) }) : null;
  if (!run || run.total === 0) {
    const said = /^fleet: NOT RUN: (.*)$/m.exec(log)?.[1] ?? 'GitHub gave no result';
    writeJson(join(dir, `${date}.json`), { ...head, finished: false, stopped: said.slice(0, 200), minutes, failed: [], knownRed: [] });
    return false;
  }
  const commit = fleet.head || sha;
  const real = run.failed.filter((f) => !knownRed.includes(f.name));
  const failed = [];
  for (const [at, failure] of real.entries()) failed.push({ ...failure, why: at < MOST_EXPLAINED ? await explainOne(board, root, failure) : '' });
  const red = run.failed.filter((f) => knownRed.includes(f.name)).map((f) => f.name);
  // Whole only when every check that went answered, and what went was the commit itself.
  const dirty = (fleet.changed ?? []).length > 0;
  const finished = run.missing.length === 0 && !dirty;
  const stopped = finished ? '' : dirty ? 'the folder it was sent from had changes of its own' : `${run.missing.length} checks gave no answer`;
  writeJson(join(dir, `${date}.json`), { ...head, finished, ...(finished ? {} : { stopped, missing: run.missing }), commit, passed: run.passed, total: run.total, minutes, failed, knownRed: red, notJudged: run.notJudged, url: fleet.url ?? '' });
  if (!finished) return false;
  writeJson(join(dir, 'last-full.json'), { at: now.toISOString(), commit, total: run.total, failed: run.failed.length, failedChecks: run.failed.map((f) => f.name), notJudged: run.notJudged.map((n) => n.name), on: 'GitHub' });
  return true;
}

/**
 * The filler's job. It starts the run and returns at once, so the filler carries on with other work; a later turn finds
 * it finished and writes the report. Returns true only when it wrote or started something.
 */
export function nightShift({ board, root, sessions, now = () => new Date(), run = startRun, free = room, log = git, say = console.log }) {
  let going = null;
  let waited = '';
  const write = async (job) => {
    const dir = nightDir(sessions);
    await report({ board, root, sessions, now: now(), ...job, fleet: readJson(join(dir, `${job.date}.fleet.json`), null), log: textOf(join(dir, `${job.date}.log`)) });
    say('filler: night shift: the result is written');
    return true;
  };
  return async function turn({ force = false } = {}) {
    if (going) {
      if (!going.over) return false;
      const done = going;
      going = null;
      return write(done);
    }
    const at = now();
    const dir = nightDir(sessions);
    // A night begun but never written up: the filler was restarted under it. Its answer may be there, or still coming.
    const tried = readJson(join(dir, 'tried.json'), null);
    if (tried?.started && !existsSync(join(dir, `${tried.date}.json`))) {
      if (!existsSync(join(dir, `${tried.date}.fleet.json`)) && at.getTime() - tried.started < MOST_MS) return false;
      return write({ date: tried.date, started: tried.started, knownRed: lists(root).knownRed, sha: tried.commit ?? '' });
    }
    const hour = at.getHours();
    if (!force && (hour < NIGHT.from || hour >= NIGHT.to)) return false;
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
    // The lanes always go first, a run asked for by hand too.
    const so = await free(root);
    if (!so.ok) {
      // Said once a night, not every ten minutes.
      if (waited !== date) say(`filler: night shift: waiting for room on GitHub (${so.busy === null ? 'it could not be asked' : `${so.busy} jobs running or waiting`})`);
      waited = date;
      return false;
    }
    // A night written once already today (forced): its result gives way to this run's.
    rmSync(join(dir, `${date}.json`), { force: true });
    writeJson(join(dir, 'tried.json'), { date, started: at.getTime(), why: why ?? 'asked for', commit: head });
    say(`filler: night shift: running the whole suite on GitHub (${why ?? 'asked for'})`);
    const job = { over: false, date, started: at.getTime(), knownRed, sha: head };
    going = job;
    run({ root, log: join(dir, `${date}.log`), result: join(dir, `${date}.fleet.json`) }).then(
      () => (job.over = true),
      () => (job.over = true),
    );
    return true;
  };
}
