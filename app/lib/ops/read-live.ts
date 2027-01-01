/**
 * SERVER ONLY: everything LIVE shows, from the coordinator's notes file and the saved chats. Reads only. No browser file
 * may import this one. The counting runs on beside the answer: a look never waits more than a moment for it, and the
 * page asks again.
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { count, KEPT_MS, lastWritten, newCounter, savedFiles, type Counter } from './live-chats';
import { notesFrom, windowFrom, type LiveAnswer, type LiveData, type LiveNotes } from './live-format';
import { doneFrom, liveShare, wishesFrom, type Wishes } from './live-more';
import { readLists } from './read-ops';
import { readMachines, type Fetcher } from './read-machines';

export type LiveFolders = {
  sessions: string;
  /** The saved chats: `~/.claude/projects`. */
  chats: string;
  /** Made-up files only: the time they are read at, so that "last hour" has something in it. */
  clock?: string;
  /** The free models' folder: the change list, the graphics card's day. */
  models: string;
  /** The heavy-step tool's folder (found by itself when not given) and a made-up GitHub answer. */
  steps?: string | null;
  githubFile?: string;
};

/** How long a look waits for the first count before it says "still counting" and asks to be asked again. */
const WAIT_MS = 1500;
/** The chats are looked at again no more often than this, however many times the page asks. */
const AGAIN_MS = 10_000;

type Kept = { counter: Counter; counted: number; ready: boolean; running: Promise<void> | null; wrote: Record<string, string>; found: boolean };
type Notes = { good: LiveNotes | null };

const counters = new Map<string, Kept>();
const notesKept = new Map<string, Notes>();

const keptFor = (root: string): Kept => {
  let kept = counters.get(root);
  if (kept === undefined) counters.set(root, (kept = { counter: newCounter(), counted: 0, ready: false, running: null, wrote: {}, found: true }));
  return kept;
};

/** A look at the saved chats, one at a time. */
function look(root: string, kept: Kept, now: number): Promise<void> {
  if (kept.running !== null) return kept.running;
  if (kept.ready && now - kept.counted < AGAIN_MS) return Promise.resolve();
  kept.running = (async () => {
    try {
      const files = await savedFiles(root);
      kept.found = files !== null;
      if (files !== null) {
        kept.wrote = lastWritten(files);
        await count(kept.counter, files, now);
      }
      kept.counted = now;
      kept.ready = true;
    } catch {
      // A look that fails leaves the last one standing.
    } finally {
      kept.running = null;
    }
  })();
  return kept.running;
}

/** The notes file; the last good ones while it is missing or half written (`old`). */
async function readNotes(sessions: string): Promise<{ notes: LiveNotes | null; old: boolean }> {
  const file = path.join(/* turbopackIgnore: true */ sessions, 'live', 'now.json');
  let read: LiveNotes | null = null;
  try {
    read = notesFrom(JSON.parse(await readFile(/* turbopackIgnore: true */ file, 'utf8')));
  } catch {
    read = null;
  }
  const kept = notesKept.get(file) ?? { good: null };
  notesKept.set(file, kept);
  if (read !== null) kept.good = read;
  return { notes: read ?? kept.good, old: read === null && kept.good !== null };
}

function newestAnswers(answers: LiveAnswer[]): Record<string, string> {
  const newest = new Map<string, number>();
  for (const answer of answers) newest.set(answer.chat, Math.max(newest.get(answer.chat) ?? 0, answer.t));
  return Object.fromEntries([...newest].map(([chat, at]) => [chat, new Date(at).toISOString()]));
}

const wishesKept = new Map<string, Wishes>();

/** `live/wishes.json`: the last good list while it is missing or half written; null when there never was one. */
export async function readWishes(sessions: string): Promise<Wishes | null> {
  const file = path.join(/* turbopackIgnore: true */ sessions, 'live', 'wishes.json');
  try {
    const read = wishesFrom(JSON.parse(await readFile(/* turbopackIgnore: true */ file, 'utf8')));
    if (read !== null) wishesKept.set(file, read);
  } catch {
    // the last good one stands
  }
  return wishesKept.get(file) ?? null;
}

/** Midnight this morning, by this computer's clock. */
const midnight = (now: number) => new Date(now).setHours(0, 0, 0, 0);

export async function readLive(folders: LiveFolders, options: { now?: number; waitMs?: number; fetcher?: Fetcher } = {}): Promise<LiveData> {
  const now = options.now ?? (folders.clock === undefined ? Date.now() : Date.parse(folders.clock));
  const kept = keptFor(folders.chats);
  const looking = look(folders.chats, kept, now);
  const waitMs = options.waitMs ?? WAIT_MS;
  // Waits for the first count only; later looks answer with what is known and bring it up to date for next time.
  if (!kept.ready) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([looking, new Promise<void>((done) => (timer = setTimeout(done, waitMs)))]);
    clearTimeout(timer);
  }
  const { notes, old } = await readNotes(folders.sessions);
  const all = [...kept.counter.answers.values()];
  const [changelog, machines] = await Promise.all([readLists(path.join(/* turbopackIgnore: true */ folders.models, 'changelog')), readMachines(folders, now, options.fetcher)]);
  return {
    done: doneFrom(notes?.done ?? [], changelog, now),
    machines,
    liveShare: kept.ready ? liveShare(all, now - KEPT_MS, notes) : null,
    now: new Date(now).toISOString(),
    notes,
    notesOld: old,
    // The made-up files carry their own times: their file times are only when they were checked out.
    wrote: folders.clock === undefined ? kept.wrote : newestAnswers(all),
    shares: kept.ready && kept.found ? { hour: windowFrom(all, now - 3_600_000, notes), today: windowFrom(all, midnight(now), notes), week: windowFrom(all, now - KEPT_MS, notes) } : null,
    countedAt: new Date(kept.counted || now).toISOString(),
    chatsFound: kept.found,
    leftOut: [...kept.counter.leftOut],
  };
}
