/**
 * SERVER ONLY: what the machines are doing, for LIVE. From the shared heavy-step tool's own small files (which step holds
 * which lane, which was sent to a worker, what ran today), the free models' record of the graphics card, and GitHub's
 * public list of this repository's runs. Reads only; no key, no program run. No browser file may import this one.
 */
import { open, readdir, readFile, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { githubFrom, NO_GITHUB, type Github, type Machine, type Machines, type MachineWord } from './live-more';
import { spanWords, usageFrom } from './ops-format';

/** The public repository the site is built from. */
const RUNS = 'https://api.github.com/repos/SpookySweden/debaser.site/actions/runs';
const DAY_MS = 24 * 60 * 60 * 1000;
/** Only the end of the step record is read: today is never further back than this. */
const TAIL = 1.5 * 1024 * 1024;
const LEDGER = 'heavy-step.ledger.jsonl';

const inside = (...parts: string[]) => path.join(/* turbopackIgnore: true */ ...(parts as [string, ...string[]]));

async function names(folder: string): Promise<string[]> {
  try {
    return await readdir(/* turbopackIgnore: true */ folder);
  } catch {
    return [];
  }
}

async function json(file: string): Promise<Record<string, unknown> | null> {
  try {
    const read: unknown = JSON.parse(await readFile(/* turbopackIgnore: true */ file, 'utf8'));
    return typeof read === 'object' && read !== null && !Array.isArray(read) ? (read as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function tail(file: string): Promise<string | null> {
  let handle;
  try {
    handle = await open(/* turbopackIgnore: true */ file, 'r');
    const { size } = await handle.stat();
    const from = Math.max(0, size - TAIL);
    const buffer = Buffer.alloc(size - from);
    await handle.read(buffer, 0, buffer.length, from);
    return buffer.toString('utf8');
  } catch {
    return null;
  } finally {
    await handle?.close();
  }
}

const stepFolders = new Map<string, string>();

/** The folder the heavy-step tool keeps its files in: the app's own notes folder that holds its record. Null when none does. */
export async function findStepFolder(home = os.homedir()): Promise<string | null> {
  // Once found it is kept, for as long as the record is still there: there are hundreds of folders to look through.
  const known = stepFolders.get(home);
  if (known !== undefined && (await names(known)).includes(LEDGER)) return known;
  const root = inside(home, 'AppData', 'Local', 'Claude-Data');
  for (const app of await names(root)) {
    const notes = inside(root, app, 'side-session-notes');
    for (const session of await names(notes)) {
      try {
        await stat(/* turbopackIgnore: true */ inside(notes, session, LEDGER));
        stepFolders.set(home, inside(notes, session));
        return inside(notes, session);
      } catch {
        // not this one
      }
    }
  }
  return null;
}

/** Minutes of today covered by the steps of a machine: two side by side count once. */
export function busyToday(ledger: string, machine: RegExp, now: number): number {
  const start = new Date(now).setHours(0, 0, 0, 0);
  const spans: [number, number][] = [];
  for (const line of ledger.split('\n')) {
    if (!line.includes('"ended"')) continue;
    let step: Record<string, unknown>;
    try {
      step = JSON.parse(line);
    } catch {
      continue;
    }
    if (typeof step.machine !== 'string' || !machine.test(step.machine)) continue;
    const from = Math.max(start, Date.parse(String(step.started)));
    const to = Math.min(now, Date.parse(String(step.ended)));
    if (to > from) spans.push([from, to]);
  }
  let total = 0;
  let end = 0;
  for (const [from, to] of spans.sort((a, b) => a[0] - b[0])) {
    if (to <= end) continue;
    total += to - Math.max(from, end);
    end = to;
  }
  return total / 60_000;
}

/** The last time a step ended on a machine, in ms; 0 when none in what was read. */
function lastEnded(ledger: string, machine: RegExp): number {
  let last = 0;
  for (const line of ledger.split('\n')) {
    const found = /"ended":"([^"]+)"[^\n]*"machine":"([^"]+)"/.exec(line);
    if (found !== null && machine.test(found[2])) last = Math.max(last, Date.parse(found[1]) || 0);
  }
  return last;
}

function alive(pid: unknown): boolean {
  if (typeof pid !== 'number' || !Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as { code?: string }).code === 'EPERM';
  }
}

/* ---------------------------------------------------------------- the graphics card */

const KINDS = ['busy', 'idle', 'game', 'away'] as const;
type Kind = (typeof KINDS)[number];
type Card = { day: string; minutes: Record<Kind, number>; mtime: number };
const cardSeen = new Map<string, { card: Card; now: Kind | null }>();

/**
 * The free models write down each day's minutes by what the card was doing, about once a minute. What it is doing now is
 * the kind that grew since the last look: unknown on the first look, and once the record stops being written.
 */
async function readCard(models: string, now: number): Promise<{ today: Card | null; doing: Kind | null }> {
  const file = inside(models, 'card-days.json');
  const days = await json(file);
  const day = new Date(now).toISOString().slice(0, 10);
  const raw = days?.[day] as Partial<Record<Kind, unknown>> | undefined;
  let mtime = 0;
  try {
    mtime = (await stat(/* turbopackIgnore: true */ file)).mtimeMs;
  } catch {
    // no record
  }
  if (raw === undefined) return { today: null, doing: null };
  const minutes = Object.fromEntries(KINDS.map((kind) => [kind, typeof raw[kind] === 'number' ? (raw[kind] as number) : 0])) as Record<Kind, number>;
  const card = { day, minutes, mtime };
  const before = cardSeen.get(file);
  // Only a look from a few minutes ago says anything about now: over an hour away, what grew most was not what it is doing.
  const close = before !== undefined && before.card.day === day && mtime - before.card.mtime < 5 * 60_000;
  let doing = close ? before.now : null;
  if (close && mtime > before.card.mtime) {
    const grown = KINDS.map((kind) => [kind, minutes[kind] - before.card.minutes[kind]] as const).sort((a, b) => b[1] - a[1])[0];
    if (grown[1] > 0) doing = grown[0];
  }
  if (before === undefined || before.card.day !== day || mtime !== before.card.mtime) cardSeen.set(file, { card, now: doing });
  return { today: card, doing: now - mtime < 5 * 60_000 ? doing : null };
}

/* ---------------------------------------------------------------- GitHub's computers */

export type Fetcher = (url: string) => Promise<{ ok: boolean; status: number; headers: { get(name: string): string | null }; json(): Promise<unknown> }>;

type GithubKept = { at: number; answer: Github; good: Github | null; jobs: Map<string, { at: number; answer: unknown }>; remaining: number; waitUntil: number };
const newGithub = (): GithubKept => ({ at: 0, answer: NO_GITHUB, good: null, jobs: new Map(), remaining: 60, waitUntil: 0 });
/** A count older than this says nothing any more (GitHub's askings come back within the hour). */
const GOOD_FOR_MS = 75 * 60_000;

/** The last count, while it is young enough to mean something; else nothing is known. */
const lastGood = (kept: GithubKept, now: number): Github => (kept.good !== null && kept.good.asOf !== null && now - Date.parse(kept.good.asOf) < GOOD_FOR_MS ? kept.good : NO_GITHUB);
const githubKept = new WeakMap<Fetcher, GithubKept>();

const ask: Fetcher = (url) => fetch(url, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'debaser-ops' }, cache: 'no-store', signal: AbortSignal.timeout(5000) });

/**
 * GitHub's public answers, without a key: 60 askings an hour. So an answer is kept a minute (longer as the askings run
 * out). When they are gone, or GitHub doesn't answer, the last count stands and says how old it is; with none, it is
 * "can't tell", never 0.
 */
export async function readGithub(now: number, fetcher: Fetcher = ask): Promise<Github> {
  let kept = githubKept.get(fetcher);
  if (kept === undefined) githubKept.set(fetcher, (kept = newGithub()));
  const keep = kept.remaining < 15 ? 5 * 60_000 : 60_000;
  if (now - kept.at < keep && kept.at > 0) return kept.answer;
  if (now < kept.waitUntil) return lastGood(kept, now);
  const get = async (url: string): Promise<unknown> => {
    const response = await fetcher(url);
    const left = response.headers.get('x-ratelimit-remaining');
    const reset = Number(response.headers.get('x-ratelimit-reset'));
    if (left !== null) kept.remaining = Number(left);
    if (!response.ok) {
      if (kept.remaining === 0 && reset > 0) kept.waitUntil = reset * 1000;
      throw new Error(`GitHub answered ${response.status}`);
    }
    return response.json();
  };
  try {
    const runs = await get(`${RUNS}?per_page=100`);
    const live = (((runs as { workflow_runs?: unknown })?.workflow_runs as { id?: unknown; status?: unknown }[] | undefined) ?? []).filter((run) => run.status !== 'completed').slice(0, 12);
    const jobs: unknown[] = [];
    for (const run of live) {
      const id = String(run.id);
      let had = kept.jobs.get(id);
      if (had === undefined || now - had.at > 2 * keep) {
        had = { at: now, answer: await get(`${RUNS}/${encodeURIComponent(id)}/jobs?per_page=100`) };
        kept.jobs.set(id, had);
      }
      jobs.push(had.answer);
    }
    for (const id of kept.jobs.keys()) if (!live.some((run) => String(run.id) === id)) kept.jobs.delete(id);
    kept.answer = githubFrom(runs, jobs, now);
    if (kept.answer.running !== null) kept.good = kept.answer;
  } catch {
    kept.answer = lastGood(kept, now);
  }
  kept.at = now;
  return kept.answer;
}

/* ---------------------------------------------------------------- all of them */

export type MachineFolders = {
  models: string;
  /** The heavy-step tool's folder; found by itself when not given. */
  steps?: string | null;
  /** A made-up answer from GitHub, for the made-up files. */
  githubFile?: string;
};

const held = (lock: Record<string, unknown> | null) => lock !== null && typeof lock.started === 'string' && (lock.pid === undefined || lock.pid === null || alive(lock.pid));

export async function readMachines(folders: MachineFolders, now: number, fetcher?: Fetcher): Promise<Machines> {
  const steps = folders.steps === undefined ? await findStepFolder() : folders.steps;
  const ledger = steps === null ? null : await tail(inside(steps, LEDGER));
  const files = new Set(steps === null ? [] : await names(steps));
  const [card, usage, github] = await Promise.all([
    readCard(folders.models, now),
    tail(inside(folders.models, 'ledger.jsonl')),
    folders.githubFile !== undefined
      ? json(folders.githubFile).then((made) => githubFrom(made?.runs, Array.isArray(made?.jobs) ? made.jobs : [], now))
      : readGithub(now, fetcher),
  ]);

  // The steps that are out on a worker right now.
  const out = steps === null ? [] : await Promise.all((await names(inside(steps, 'heavy-step.out'))).filter((name) => name.endsWith('.json')).map((name) => json(inside(steps, 'heavy-step.out', name))));
  const sent = out.filter((job): job is Record<string, unknown> => job !== null && alive(job.pid));
  const locks = steps === null ? [] : await Promise.all(['heavy-step.lock', 'heavy-step.second.lock', 'heavy-step.light.lock'].map((name) => json(inside(steps, name))));
  const here = locks.filter(held);
  const game = steps === null ? null : await json(inside(steps, 'server-game.json'));
  const gameOn = files.has('server-game-hold.on') || (game !== null && typeof game.on === 'string' && game.on !== '' && typeof game.at === 'number' && now - game.at < 5 * 60_000);

  const minutesToday = (now - new Date(now).setHours(0, 0, 0, 0)) / 60_000;
  const busy = (machine: RegExp) => (ledger === null ? null : busyToday(ledger, machine, now));
  const ranLine = (minutes: number | null) => (minutes === null ? "Tests today: can't tell." : `Tests today: ${spanWords(minutes)} of ${spanWords(minutesToday)}.`);
  const machine = (key: string, name: string, word: MachineWord, pattern: RegExp, extra: string[] = []): Machine => {
    const minutes = busy(pattern);
    return { key, name, word, lines: [...extra, ranLine(minutes)], busy: minutes, of: minutes === null ? null : minutesToday };
  };
  const workerWord = (worker: string, idle: MachineWord): MachineWord => {
    if (steps === null) return "Can't tell";
    if (files.has(`${worker}.off`)) return 'Off';
    if (sent.some((job) => job.worker === worker)) return 'Working';
    return idle;
  };

  const serverWord: MachineWord = steps === null ? "Can't tell" : gameOn ? 'Gaming' : here.length > 0 ? 'Working' : 'Free';
  const pcWord: MachineWord = workerWord('gaming-pc', card.doing === 'busy' ? 'Working' : card.doing === 'game' ? 'Gaming' : card.doing === 'idle' ? 'Free' : "Can't tell");
  const cardLine = card.today === null ? "Graphics card today: can't tell." : `Graphics card today: working ${spanWords(card.today.minutes.busy)}, free ${spanWords(card.today.minutes.idle)}, gaming ${spanWords(card.today.minutes.game)}, out of reach ${spanWords(card.today.minutes.away)}.`;
  const recently = (pattern: RegExp, minutes: number) => ledger !== null && now - lastEnded(ledger, pattern) < minutes * 60_000;

  const answers = usage === null ? null : usageFrom(usage).days.find((day) => day.date === new Date(now).toISOString().slice(0, 10));
  return {
    github,
    machines: [
      machine('server', 'SERVER (runs the site)', serverWord, /^SERVER/),
      machine('gaming-pc', 'Gaming PC', pcWord, /^gaming-pc$/, [cardLine]),
      // Your own laptop: nothing asks it, so without a step lately nobody knows whether it is on.
      machine('laptop', 'Laptop', workerWord('laptop', recently(/^laptop$/, 30) ? 'Free' : "Can't tell"), /^laptop$/),
      // The rented computer switches itself off after 15 minutes with nothing to do.
      machine('google', 'Google computer', workerWord('google', recently(/^google$/, 15) ? 'Free' : 'Asleep'), /^google$/),
    ],
    freeAnswers: usage === null ? null : { answered: answers?.answered ?? 0, asked: answers?.asked ?? 0 },
  };
}
