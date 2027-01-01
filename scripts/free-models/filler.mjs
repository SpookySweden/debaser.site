/*
 * FREE MODELS: the idle filler (SERVER, drives the gaming PC). While the guard says the card is free and no session is
 * asking, it gives the card the next job on its list, one at a time (Luke, 2026-11-30: "Code map, then tagging").
 *   node scripts/free-models/filler.mjs            keep going
 *   node scripts/free-models/filler.mjs --once     one job, then stop
 * Pause it: a file `filler.stop` in the state folder; delete the file and it carries on. On SERVER a sign-in task
 * keeps it running from its own copy of main (`server-task/install.mjs`).
 * While a game has the card it says so once, and the code map carries on through the free hosted models (R1130-27):
 * program code only, one file a minute, and never past half of a provider's free day, so sessions keep theirs.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { codeFiles, mapOne, staleFiles } from './code-map.mjs';
import { alone, queueAt, workOne } from './drafts.mjs';
import { GEMINI_DAY, geminiProvider, groqProvider, OPENROUTER_DAY, openRouterProvider } from './hosted.mjs';
import { nightShift } from './night.mjs';
import { strayRound } from './strays.mjs';
import { bugHunt, changelog, lore } from './nightly.mjs';
import { saveMapStatus, watchCard } from './ops-record.mjs';
import { keepGuard, keepGuest } from './guest-keep.mjs';
import { cardTooHot, gamingPc, jobsHold } from './pc.mjs';
import { localProvider, Skip, takeGpu } from './providers.mjs';
import { makeState } from './state.mjs';
import { envValue, makeSwitchboard, ROOT } from './switchboard.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const MINUTE = 60_000;
// The PC guard's own pop-up, so both desks show the same one (requiring it starts nothing).
const guardService = createRequire(import.meta.url)('./pc-guard/guard-service.cjs');

/**
 * The PC's fan, on SERVER's desk too (R1204-22; Luke, 2026-12-04: "Phone push + desk pop-up (Recommended)"). The PC's guard
 * keeps the fan watch; each probe carries it (guard.fan, guard.fanSince). `marker` = { state, since }: what this desk was
 * last shown (fan-popup.json in the state folder). Returns the new marker and the event to show, or null. A stale or
 * missing guard changes nothing; the first look shows a stop already on, and only notes a fan that is fine.
 */
export function fanPopupStep(marker, probe) {
  const guard = probe?.guard;
  if (!guard || !(guard.age < 60) || (guard.fan !== 'ok' && guard.fan !== 'stopped')) return { marker, event: null };
  const now = { state: guard.fan, since: guard.fanSince ?? null };
  if (marker && marker.state === now.state && marker.since === now.since) return { marker, event: null };
  const event =
    now.state === 'stopped'
      ? { kind: 'fan-stopped', at: now.since, temp: probe.gpuTemp ?? '?' }
      : marker?.state === 'stopped'
        ? { kind: 'fan-back', at: now.since, temp: probe.gpuTemp ?? '?', fan: probe.gpuFan ?? null }
        : null;
  return { marker: now, event };
}

/** Shows the fan's pop-up on SERVER when the PC's fan watch changed; the marker is kept only once Windows took it. */
async function fanPopup(probe, dir, say, show = guardService.showToast) {
  const file = join(dir, 'fan-popup.json');
  let marker = null;
  try {
    marker = JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    // Nothing shown on this desk yet.
  }
  const step = fanPopupStep(marker, probe);
  if (step.marker === marker) return;
  if (step.event && !(await show(step.event))) return say(`filler: the fan pop-up could not be shown (${step.event.kind}); tried again next round`);
  if (step.event) say(`filler: ${new Date().toISOString().slice(11, 19)}Z the fan pop-up was shown (${step.event.kind})`);
  try {
    writeFileSync(`${file}.tmp`, JSON.stringify(step.marker));
    renameSync(`${file}.tmp`, file);
  } catch {
    // Shown again next round, never not at all.
  }
}

/** Is the card the filler's to use? Only with a fresh guard saying so: no guard, no filling. */
export const cardFree = (probe) => !!probe && !!probe.guard && probe.guard.age < 20 && (probe.guard.state === 'idle' || probe.guard.state === 'busy') && !jobsHold(probe) && !cardTooHot(probe);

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
      if (now?.guard?.state === 'paused-for-game' || now?.guard?.state === 'paused-for-heat' || !now) return false;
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
 * Which game has the gaming PC's card, or ''. The heavy-step lane's jobs count as one (R1130-36): while they hold the
 * model's memory the filler does what it does during a game (pc.mjs `jobsHold`).
 */
export const gameOn = (probe) => (probe?.league ? 'a League match' : probe?.crimson ? 'Crimson Desert' : probe?.guard && probe.guard.age < 20 && probe.guard.state === 'paused-for-game' ? 'a game' : jobsHold(probe));

/**
 * The hosted providers the filler may borrow, and each one's free day. Groq: console.groq.com/docs/rate-limits (read
 * 2026-11-30). Gemini: our own daily ceiling (hosted.mjs). OpenRouter's ':free' models: 1,000 requests a day, as
 * OpenRouter's own key endpoint (api/v1/key, free_model_daily_requests.limit) answered for the site's key on 2026-11-30
 * 23:3xZ (not free tier: Luke, "ive already done that before on openrouter"; the key's credit limit is 0, so nothing can
 * be spent); was 50, the lowest published tier (OPENROUTER_DAY, hosted.mjs). A provider not listed is never borrowed.
 */
export const FREE_DAY = {
  groq: { requests: 1000, tokens: 200_000 },
  gemini: { requests: GEMINI_DAY.requests, tokens: GEMINI_DAY.tokensIn },
  openrouter: { requests: OPENROUTER_DAY.requests },
};
/** Room kept for the answer when asking whether a file still fits. */
const ANSWER_TOKENS = 2000;

/**
 * Has today (UTC) already used half of this provider's free day? Everybody's calls count, the sessions' too, so the
 * filler never takes the other half from them.
 */
export function halfSpent(name, state, more = 0, now = new Date()) {
  const day = FREE_DAY[name];
  if (!day) return true;
  const date = now.toISOString().slice(0, 10);
  const today = state.ledger().filter((line) => line.provider === name && String(line.at).startsWith(date));
  let requests = today.length;
  let tokens = today.reduce((sum, line) => sum + (line.tokensIn ?? 0) + (line.tokensOut ?? 0), 0);
  if (name === 'gemini') {
    try {
      const kept = JSON.parse(readFileSync(join(state.dir, 'gemini-day.json'), 'utf8'));
      if (kept.day === date) {
        requests = Math.max(requests, kept.requests);
        tokens = Math.max(tokens, kept.tokensIn);
      }
    } catch {
      // Gemini not asked yet.
    }
  }
  if (name === 'openrouter') {
    // One ledger line can be several requests (one per model tried): the host's own counter is the truer figure.
    try {
      const kept = JSON.parse(readFileSync(join(state.dir, 'openrouter-requests.json'), 'utf8'));
      if (kept.day === date) requests = Math.max(requests, kept.requests);
    } catch {
      // OpenRouter not asked yet today.
    }
  }
  return requests + 1 > day.requests / 2 || (day.tokens !== undefined && tokens + more > day.tokens / 2);
}

/** The provider as the filler may use it: gone for the day once half of its free day is spent. */
export function halfOnly(provider, state) {
  const why = 'the other half of its free day is left to sessions';
  return {
    ...provider,
    available: () => provider.available() ?? (halfSpent(provider.name, state) ? why : null),
    async ask(request) {
      if (halfSpent(provider.name, state, (request.estTokens ?? 0) + ANSWER_TOKENS)) throw new Skip(why);
      return provider.ask(request);
    },
  };
}

/**
 * The free hosted providers the filler borrows for the code map, at all hours. Never Ollama's cloud (no free allowance),
 * never paid. Same state folder as the sessions', so the request counter and the model benches are shared.
 */
export const borrowed = (state, key = (name) => envValue(name)) =>
  [
    groqProvider({ key: key('GROQ_API_KEY'), stateDir: state.dir }),
    geminiProvider({ key: key('GEMINI_API_KEY'), stateDir: state.dir }),
    openRouterProvider({ key: key('OPENROUTER_API_KEY'), stateDir: state.dir }),
  ].map((provider) => halfOnly(provider, state));

/** What may be mapped by a hosted model: program code. Not supabase/ (its SQL can name real rows), no made-up site data. */
export const mayGoOut = ({ path }) => /^(app|scripts|extension|engine)\/.*\.(ts|tsx|js|mjs|cjs)$/.test(path) && !/(^|\/)(fixtures?\/|mock[-.])/.test(path);

/**
 * One file of the code map through a hosted model (at all hours since R1130-75; the name is from when it was only during a
 * game): one call at most. A file the guard keeps
 * at home, or that no hosted model could take, is passed over and left for the card. False when nothing was mapped.
 */
export async function gameMapRound({ board, root, passed, stale = staleFiles, map = mapOne, left = () => {} }) {
  const open = () => board.providers.some((provider) => !provider.available() && !board.state.blocked(provider.name));
  if (!open()) return false;
  const waiting = stale(board.state, root);
  left(waiting.length);
  for (const file of waiting.filter((candidate) => mayGoOut(candidate) && !passed.has(candidate.hash))) {
    const before = board.state.ledger().length;
    const result = await map(board, file, root);
    if (result === 'done') return true;
    passed.add(file.hash);
    // A file that stayed home cost nobody anything, so the next may be tried at once; one that was sent waits a minute.
    if (board.state.ledger().slice(before).some((line) => line.provider)) return false;
  }
  return false;
}

/**
 * The jobs in order (queued drafts, the night shift, the changelog and nightly lists, code map, then tagging); the first that has work does one piece of it, and a job with
 * nothing to do is left alone for a while. `holdsCard`: the filler takes the card's lock for it. Drafts and the code map
 * must not: they ask through the switchboard, and the local provider takes the lock itself. `anyCard`: it does not use
 * the card, so it takes its turn whatever the card does (a game, the PC off).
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
    // The whole check suite, once a night when owed: it sends it to GitHub and returns, so the filler carries on.
    { name: 'night checks', holdsCard: false, anyCard: true, restMinutes: 10, run: nightShift({ board, root }) },
    // Every half hour, in a game too (that is when a program left behind costs him most).
    { name: 'pc strays', holdsCard: false, anyCard: true, restMinutes: 30, run: () => strayRound({ pc }) },
    // The /admin/ops lists. Each says at once when it has nothing due, so they come before the long code map.
    { name: 'changelog', holdsCard: false, restMinutes: 30, run: () => changelog({ board, root }) },
    { name: 'bug hunt', holdsCard: false, restMinutes: 30, run: () => bugHunt({ board, root }) },
    { name: 'lore', holdsCard: false, restMinutes: 120, run: () => lore({ board, root }) },
    { name: 'code map', holdsCard: false, restMinutes: 10, run: () => mapRound({ board, root, failed, left: (n) => saveMapStatus(state.dir, n, codeFiles(root).length) }) },
    { name: 'tagging', holdsCard: true, restMinutes: 60, run: () => taggingRound({ pc, state }) },
  ];
}

/**
 * The loop. While `filler.stop` is there it waits (nothing is given to the card); take the file away and it carries on.
 * `duringGame`: one piece of work that needs no card (the hosted code map), tried once a minute at all hours.
 */
export async function fill({ state, pc, jobs, duringGame, once = false, pause = sleep, say = console.log, rounds = Infinity }) {
  const resting = new Map();
  const stopFile = join(state.dir, 'filler.stop');
  const clock = () => `${new Date().toISOString().slice(11, 19)}Z`;
  let stopped = false;
  let game = '';
  // R1130-75 step 5: the code-map backlog goes to the free hosted models at all hours (a game, the lane, the PC off or the
  // card free), one file a minute at most, each host only inside its half of the day (halfOnly).
  let hostedAt = 0;
  const hostedTurn = async () => {
    if (!duringGame) return;
    hostedAt = Date.now();
    try {
      if (await duringGame()) say(`filler: ${clock()} code map did some work on a free hosted model`);
    } catch (error) {
      say(`filler: the code map on a hosted model failed (${error.name})`);
    }
  };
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
    // The jobs that leave the card alone: a PC that is off, or has a game on it, holds nothing of them back.
    for (const job of jobs.filter((j) => j.anyCard && (resting.get(j.name) ?? 0) < Date.now())) {
      let worked = false;
      try {
        worked = await job.run();
      } catch (error) {
        say(`filler: ${job.name} failed (${error.name})`);
      }
      if (worked) say(`filler: ${clock()} ${job.name} did some work`);
      else resting.set(job.name, Date.now() + job.restMinutes * MINUTE);
    }
    const probe = await pc.probe();
    // Said once each way. A PC that cannot be reached says nothing about the game, so nothing changes then.
    if (probe) {
      const now = gameOn(probe);
      if (now && !game) say(`filler: ${clock()} ${now} has taken the card`);
      if (!now && game) say(`filler: ${clock()} ${game.startsWith('the heavy-step lane') ? 'the heavy-step lane' : 'the game'} has given the card back`);
      game = now;
      await fanPopup(probe, state.dir, say);
    }
    if (!cardFree(probe)) {
      if (once) return say('filler: the card is not free (no guard, a game, or the PC is off).');
      await hostedTurn();
      await pause(MINUTE);
      continue;
    }
    // The card is free too: the hosted code map still takes its one file a minute beside it.
    if (!once && Date.now() - hostedAt >= MINUTE) await hostedTurn();
    const job = jobs.find((j) => !j.anyCard && (resting.get(j.name) ?? 0) < Date.now());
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
  // The jobs ask the gaming PC only: the hosted free allowances are the sessions', but for the half the code map may
  // borrow, at all hours (R1130-75; the coordinator's default, 2026-11-30: "half the hosted day is left for sessions").
  const board = makeSwitchboard({ state, providers: [localProvider({ stateDir: state.dir })] });
  const jobs = makeJobs({ pc, state, board });
  const hosted = makeSwitchboard({ state, providers: borrowed(state) });
  const passed = new Set();
  const duringGame = () => gameMapRound({ board: hosted, root: ROOT, passed, left: (n) => saveMapStatus(state.dir, n, codeFiles(ROOT).length) });
  console.log(`filler: started (${jobs.map((job) => job.name).join(', ')})`);
  // The card's day, minute by minute, for the /admin/ops page.
  const unwatch = watchCard({ dir: state.dir, pc });
  // The gaming PC's standing guest is started again when it has gone (guest-keep.mjs).
  if (!process.argv.includes('--once')) {
    keepGuest();
    keepGuard(); // the match guard, too, is started again when it has gone
  }
  try {
    await fill({ state, pc, jobs, duringGame, once: process.argv.includes('--once') });
  } finally {
    unwatch();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
