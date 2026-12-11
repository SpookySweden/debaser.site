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
  /**
   * Push 4: the matches that finished since the last message, each once per reader, with the log folder it was read from
   * (HISTORY's key). A new reader (CARDBOT opened again, a reconnect) reads the whole log and names them all again: the
   * repository keeps each one once.
   */
  finished: FinishedMatch[];
};

export type FinishedMatch = { folder: string; view: MatchView };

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

/**
 * The midnights a log has passed: its lines carry a clock and no date, so a clock well before the line above's is a new
 * day (a minute's grace for lines written out of order). A game left open and silent past the same time the next day
 * can't be told apart.
 */
export class LogDay {
  day = 0;
  private last = -1;

  line(line: string): void {
    const m = /^D (\d{1,2}):(\d{2}):(\d{2})/.exec(line);
    if (!m) return;
    const now = Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
    if (now < this.last - 60) this.day += 1;
    this.last = now;
  }
}

/** Whether someone else's game is being watched after this line (the game's own marks, as HearthSim's hslog reads them). */
function spectatingAfter(line: string, before: boolean): boolean {
  if (!line.includes('================== ')) return before;
  if (line.includes('Start Spectator Game') || line.includes('Begin Spectating')) return true;
  return line.includes('End Spectator') ? false : before;
}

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
  // Push 4: each match's log folder (null until the first tick names it), the ones already named finished, and the ones a
  // new match closed in this tick (settled, waiting for the tick's message).
  // Only the match being read and the ones closed in this tick are held: a finished match's whole game isn't kept for the visit.
  let lastFolder: string | null = null;
  const folderOf = new Map<MatchTracker, string | null>();
  let toldCurrent = false;
  const closed: MatchTracker[] = [];
  let when = new LogDay();
  let spectating = false;
  const follower = new LogFollower(
    folder,
    (line) => {
      lines += 1;
      when.line(line);
      spectating = spectatingAfter(line, spectating);
      if (edges.seen(line) === 'start') {
        if (tracker !== null) {
          // The next match began: the last one's lines are all written (told again only if it wasn't told already).
          (tracker as MatchTracker).finish();
          if (toldCurrent) folderOf.delete(tracker);
          else closed.push(tracker);
        }
        tracker = new MatchTracker(when.day, spectating);
        toldCurrent = false;
        folderOf.set(tracker, lastFolder);
      }
      tracker?.line(line);
    },
    {
      onRestart: () => {
        edges.restart();
        when = new LogDay();
        spectating = false;
        // A new launch may be a new folder: matches begun after this take the folder this tick ends on, not the last one.
        lastFolder = null;
        if (tracker !== null && !toldCurrent) closed.push(tracker);
        else if (tracker !== null) folderOf.delete(tracker);
        tracker = null;
      },
      wait,
    },
  );

  /** The matches over since the last message, each told once. */
  const newlyFinished = (current: string | null): FinishedMatch[] => {
    const out: FinishedMatch[] = [];
    const tell = (t: MatchTracker): boolean => {
      const view = t.view();
      const from = folderOf.get(t) ?? current;
      if (!view.over || from === null) return false;
      out.push({ folder: from, view });
      return true;
    };
    // A closed match is told now or never (one that never ended, the game quit mid-match, is no finished match).
    for (const t of closed.splice(0)) {
      tell(t);
      folderOf.delete(t);
    }
    if (tracker !== null && !toldCurrent) toldCurrent = tell(tracker as MatchTracker);
    return out;
  };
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
      const current = done.state.kind === 'reading' || done.state.kind === 'no-log' ? done.state.folder : null;
      const finished = newlyFinished(current);
      if (current !== null) {
        // Matches still unnamed (begun before the first tick named the folder) take this folder.
        for (const [t, f] of folderOf) if (f === null) folderOf.set(t, current);
        lastFolder = current;
      }
      say({ type: 'status', status, lines, refused, largestKept: follower.largestKept, match, finished });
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
