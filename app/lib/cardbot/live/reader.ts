/**
 * The log reader's loop (SPEC-cardbot.md, push 2), run inside `reader.worker.ts` so a covered or minimised window never
 * pauses it (check A1: Chrome slows a hidden page's own timers, not its worker's). Kept apart from the worker file so the
 * checks run the same loop in Node with a folder of their own and a clock they move.
 *
 * Each tick reads what is new; the next comes after 1 s in a match and 5 s otherwise, or sooner when the browser says
 * something in the folder changed (`FileSystemObserver`, Chrome 133 and later, only ever a wake-up: the ticks go on
 * without it). After each tick it says where it stands as a `LiveStatus`, with the newest match in the log so far as a
 * `MatchView` (push 3: every line goes to the match tracker; each `CREATE_GAME` starts a new one).
 */
import { MatchTracker, type MatchView } from '../hearthstone/events';
import type { LiveStatus } from './connection';
import { LogFollower, type FolderLike } from './follower';
import { MatchEdges } from './match-edges';

export const TICK_IN_MATCH = 1000;
export const TICK_WAITING = 5000;

export type ToReader = { type: 'follow'; folder: FolderLike; picked: string } | { type: 'stop' };
export type FromReader = {
  type: 'status';
  status: LiveStatus;
  /** Lines read since the reader started (all launches), refused reads tried again, the largest string held. */
  lines: number;
  refused: number;
  largestKept: number;
  /** The newest match in the log (the one being played, or the last one finished); null before the first. */
  match: MatchView | null;
};

export type Clock = {
  now(): number;
  later(run: () => void, ms: number): unknown;
  cancel(timer: unknown): void;
};

export const realClock: Clock = {
  now: () => Date.now(),
  later: (run, ms) => setTimeout(run, ms),
  cancel: (timer) => clearTimeout(timer as ReturnType<typeof setTimeout>),
};

export type Observe = (folder: FolderLike, changed: () => void) => (() => void) | null;

/** The browser's own folder watch, where there is one. */
export const observeFolder: Observe = (folder, changed) => {
  const Observer = (globalThis as { FileSystemObserver?: new (callback: () => void) => { observe(handle: unknown, how: { recursive: boolean }): Promise<void>; disconnect(): void } })
    .FileSystemObserver;
  if (Observer === undefined) return null;
  try {
    const observer = new Observer(changed);
    void observer.observe(folder, { recursive: true }).catch(() => undefined);
    return () => observer.disconnect();
  } catch {
    return null;
  }
};

export type Reader = { stop(): void; wake(): void };

export function startReader(
  folder: FolderLike,
  picked: string,
  say: (message: FromReader) => void,
  clock: Clock = realClock,
  observe: Observe = observeFolder,
  wait?: (ms: number) => Promise<void>,
): Reader {
  const edges = new MatchEdges();
  let tracker: MatchTracker | null = null;
  let lines = 0;
  let refused = 0;
  const follower = new LogFollower(
    folder,
    (line) => {
      lines += 1;
      if (edges.seen(line) === 'start') tracker = new MatchTracker();
      tracker?.line(line);
    },
    {
      onRestart: () => {
        edges.restart();
        tracker = null;
      },
      wait,
    },
  );
  const started = clock.now();
  let grewAt = started;
  let first = true;
  let stopped = false;
  let ticking = false;
  let again = false;
  let timer: unknown = null;

  const tick = async () => {
    if (stopped) return;
    if (ticking) {
      again = true;
      return;
    }
    ticking = true;
    clock.cancel(timer);
    try {
      const done = await follower.tick();
      refused += done.refused;
      // The first reading of a log already there is not the game writing.
      if (done.read > 0 && !first) grewAt = clock.now();
      first = false;
      if (stopped) return;
      let status: LiveStatus;
      switch (done.state.kind) {
        case 'unreadable':
          status = done.state.reason === 'denied' ? { kind: 'ask', picked } : { kind: 'gone', picked };
          break;
        case 'empty':
          status = { kind: 'empty', picked };
          break;
        case 'no-log':
          status = { kind: 'no-log', picked, folder: done.state.folder };
          break;
        case 'reading':
          status = {
            kind: 'connected',
            picked,
            folder: done.state.folder,
            size: done.state.size,
            inMatch: edges.inMatch,
            finished: edges.finished,
            quietMs: clock.now() - grewAt,
          };
          break;
      }
      const match = status.kind === 'connected' && tracker !== null ? (tracker as MatchTracker).view() : null;
      say({ type: 'status', status, lines, refused, largestKept: follower.largestKept, match });
      // Denied: nothing more can be read until a press on the page; the page starts a new reader after it.
      if (status.kind === 'ask') {
        stop();
        return;
      }
    } finally {
      ticking = false;
    }
    if (stopped) return;
    if (again) {
      again = false;
      void tick();
      return;
    }
    timer = clock.later(() => void tick(), edges.inMatch ? TICK_IN_MATCH : TICK_WAITING);
  };

  const unobserve = observe(folder, () => void tick());
  const stop = () => {
    stopped = true;
    clock.cancel(timer);
    unobserve?.();
  };
  void tick();
  return { stop, wake: () => void tick() };
}
