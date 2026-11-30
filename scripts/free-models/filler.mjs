/*
 * FREE MODELS: the idle filler (SERVER, drives the gaming PC). While the guard says the card is free and no session is
 * asking, it gives the card the next job on its list, one at a time (Luke, 2026-11-30: "Code map, then tagging").
 *   node scripts/free-models/filler.mjs            keep going
 *   node scripts/free-models/filler.mjs --once     one job, then stop
 * Pause it: a file `filler.stop` in the state folder; delete the file and it carries on. On SERVER a sign-in task
 * keeps it running from its own copy of main (`server-task/install.mjs`).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { codeFiles, mapOne, staleFiles } from './code-map.mjs';
import { alone, queueAt, workOne } from './drafts.mjs';
import { nightShift } from './night.mjs';
import { bugHunt, changelog, lore } from './nightly.mjs';
import { saveMapStatus, watchCard } from './ops-record.mjs';
import { gamingPc } from './pc.mjs';
import { localProvider, takeGpu } from './providers.mjs';
import { makeState } from './state.mjs';
import { makeSwitchboard, ROOT } from './switchboard.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const MINUTE = 60_000;

/** Is the card the filler's to use? Only with a fresh guard saying so: no guard, no filling. */
export const cardFree = (probe) => !!probe && !!probe.guard && probe.guard.age < 20 && (probe.guard.state === 'idle' || probe.guard.state === 'busy');

/**
 * One round of MEDIA tagging (LOCAL-TAGGING). It runs its own Ollama, so the guard is asked to stand aside for the round
 * (it still stops everything for a game). A small round, so a session's question never waits long.
 */
export async function taggingRound({ pc, state, run = () => spawnSync(process.execPath, [join(HERE, '..', 'local-tagging.mjs'), '--limit', '30', '--minutes', '1'], { encoding: 'utf8', timeout: 5 * MINUTE, windowsHide: true, cwd: join(HERE, '..', '..') }), pause = sleep }) {
  const at = Date.now();
  let out = '';
  if (!(await pc.lend(300))) return false;
  try {
    // Give the guard two of its looks to put its Ollama away.
    for (let tries = 0; tries < 10; tries += 1) {
      await pause(3000);
      const now = await pc.probe();
      if (now?.guard?.state === 'paused-for-game' || !now) return false;
      if (now.guard?.state === 'lent' && !now.ollama) break;
    }
    out = String(run().stdout ?? '');
  } finally {
    await pc.lend(0);
  }
  const saved = Number(/Saved (\d+) tagged/.exec(out)?.[1] ?? 0);
  const why = saved > 0 ? undefined : (/(PC not free[^\n]*|FAILED[^\n]*|No new waiting items[^\n]*)/.exec(out)?.[1] ?? 'nothing saved');
  state.record({ kind: 'tagging', caller: 'filler', provider: 'local', ok: saved > 0, items: saved, seconds: Math.round((Date.now() - at) / 1000), why });
  return saved > 0;
}

/**
 * Maps one file whose entry is missing or out of date. A file the model fails on twice is passed over until the filler
 * starts again, so one bad file never holds up the rest. One miss is often just a session's question holding the card,
 * so the job only rests after three in a row: the card is not to stand idle (Luke, 2026-11-30).
 */
export async function mapRound({ board, root, failed, stale = staleFiles, map = mapOne, left = () => {} }) {
  const waiting = stale(board.state, root);
  left(waiting.length);
  const file = waiting.find((candidate) => (failed.get(candidate.hash) ?? 0) < 2);
  if (!file) return false;
  const result = await map(board, file, root);
  if (result !== 'no model') {
    failed.delete('in a row');
    return true;
  }
  failed.set(file.hash, (failed.get(file.hash) ?? 0) + 1);
  const inARow = (failed.get('in a row') ?? 0) + 1;
  failed.set('in a row', inARow < 3 ? inARow : 0);
  return inARow < 3;
}

/**
 * The jobs in order (queued drafts, the night shift, the changelog and nightly lists, code map, then tagging); the first that has work does one piece of it, and a job with
 * nothing to do is left alone for a while. `holdsCard`: the filler takes the card's lock for it. Drafts and the code map
 * must not: they ask through the switchboard, and the local provider takes the lock itself.
 */
export function makeJobs({ pc, state, board, root = ROOT }) {
  const failed = new Map();
  const queue = queueAt(state.dir);
  // The filler asks the one local model, so its misses are not held against a job: a session's worker may well do it.
  const skip = new Set();
  const draft = async () => {
    const result = await workOne({ queue, board, skip, counts: false });
    if (result === null) skip.clear();
    return result === true;
  };
  return [
    { name: 'drafts', holdsCard: false, restMinutes: 1, run: () => alone(queue, draft) },
    // The whole check suite, once a night when owed: it starts the run on the gaming PC and returns, so the card carries on.
    { name: 'night checks', holdsCard: false, restMinutes: 10, run: nightShift({ board, root }) },
    // The /admin/ops lists. Each says at once when it has nothing due, so they come before the long code map.
    { name: 'changelog', holdsCard: false, restMinutes: 30, run: () => changelog({ board, root }) },
    { name: 'bug hunt', holdsCard: false, restMinutes: 30, run: () => bugHunt({ board, root }) },
    { name: 'lore', holdsCard: false, restMinutes: 120, run: () => lore({ board, root }) },
    { name: 'code map', holdsCard: false, restMinutes: 10, run: () => mapRound({ board, root, failed, left: (n) => saveMapStatus(state.dir, n, codeFiles(root).length) }) },
    { name: 'tagging', holdsCard: true, restMinutes: 60, run: () => taggingRound({ pc, state }) },
  ];
}

/** The loop. While `filler.stop` is there it waits (nothing is given to the card); take the file away and it carries on. */
export async function fill({ state, pc, jobs, once = false, pause = sleep, say = console.log, rounds = Infinity }) {
  const resting = new Map();
  const stopFile = join(state.dir, 'filler.stop');
  let stopped = false;
  for (let round = 0; round < rounds; round += 1) {
    if (existsSync(stopFile)) {
      if (!stopped) say('filler: paused (filler.stop)');
      stopped = true;
      if (once) return;
      await pause(MINUTE);
      continue;
    }
    if (stopped) say('filler: carrying on');
    stopped = false;
    if (!cardFree(await pc.probe())) {
      if (once) return say('filler: the card is not free (no guard, a game, or the PC is off).');
      await pause(MINUTE);
      continue;
    }
    const job = jobs.find((j) => (resting.get(j.name) ?? 0) < Date.now());
    if (!job) {
      if (once) return say('filler: nothing to do.');
      await pause(5 * MINUTE);
      continue;
    }
    const release = job.holdsCard ? takeGpu(state.dir) : () => {};
    if (!release) {
      await pause(10_000);
      continue;
    }
    let worked = false;
    try {
      worked = await job.run();
    } catch (error) {
      say(`filler: ${job.name} failed (${error.name})`);
    } finally {
      release();
    }
    say(`filler: ${new Date().toISOString().slice(11, 19)}Z ${job.name} ${worked ? 'did some work' : 'had nothing it could do'}`);
    if (!worked) resting.set(job.name, Date.now() + job.restMinutes * MINUTE);
    if (once) return;
    // A moment for a waiting question to take the card.
    await pause(5000);
  }
}

/** One filler at a time on SERVER (the start-up task's, or one started by hand). */
export function onlyOne(dir) {
  const lock = join(dir, 'filler.lock');
  try {
    process.kill(Number(readFileSync(lock, 'utf8')), 0);
    return false;
  } catch {
    writeFileSync(lock, String(process.pid));
    return true;
  }
}

async function main() {
  const state = makeState();
  if (!onlyOne(state.dir)) return console.log('filler: another one is already running');
  const pc = gamingPc;
  process.env.FM_CALLER ||= 'filler';
  // The gaming PC only: the hosted free allowances are kept for sessions.
  const board = makeSwitchboard({ state, providers: [localProvider({ stateDir: state.dir })] });
  const jobs = makeJobs({ pc, state, board });
  console.log(`filler: started (${jobs.map((job) => job.name).join(', ')})`);
  // The card's day, minute by minute, for the /admin/ops page.
  const unwatch = watchCard({ dir: state.dir, pc });
  try {
    await fill({ state, pc, jobs, once: process.argv.includes('--once') });
  } finally {
    unwatch();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
