/**
 * PORTABLE: GOVERNOR (CYCLICAL OMEGA, SPEC-starfield-3, D9 (b)): the frame governor that climbs back up.
 *
 * Today's AUTO (sim.ts `AUTO`, `watchFrame`) steps DETAIL down when a median frame time over its first five seconds is over 8 ms
 * and never climbs back. This is the same watch as a pure, portable piece that also climbs: fed each frame's cost and the time,
 * it keeps a rung (0 is the best picture, higher is cheaper) and says when the rung changes.
 *
 * No DOM, no engine imports, no clock of its own (the caller gives `nowMs`), and `Governor` is plain data (numbers and one
 * array of numbers), so it survives a structured clone (a worker's postMessage). Nothing here allocates per `feed`.
 *
 * The rules, in the words of the brief:
 *   - Windows run back to back, `window` ms each. A window closes on the first frame past its end; that frame belongs to the
 *     next window. A window of fewer than `least` frames decides nothing (and does not count as calm).
 *   - Median over `budgetMs` (the middle sample, as sim.ts takes it): step DOWN one rung, never two at once. One spike (a GC
 *     pause, a tab switch) cannot move a median, so it cannot step down.
 *   - Median at most CALM (0.6) of the budget, for `quietMs` of consecutive windows: climb one rung, and the quiet starts over.
 *     Between 0.6 and 1.0 of the budget is a dead band: no change, and the quiet starts over. That is what stops flapping.
 *   - A climb that fails (down again within two windows of it) multiplies `quietMs` by `backoff`, up to QUIET_CAP times the
 *     first quietMs.
 *   - With `beat` given (the map's AUTO, 2027-01-02), it is not the median that steps it down but the beats of the screen left with nothing new: a frame that
 *     takes longer than a beat leaves one empty, longer than two, two; over `missed` of all the window's beats is too many. What misses none keeps the best picture.
 *   - A gap over JUMP_MS between two feeds (a hidden tab, a suspended laptop) restarts the window instead of counting as a slow
 *     frame, and the quiet starts over.
 *
 * Wiring (CYCLICAL, not done here): `const g = newGovernor({ rungs: 3, budgetMs: 8, window: 5000, least: 5, quietMs: 60000,
 * backoff: 2 })`; each frame `const r = feed(g, frameMs, performance.now()); if (r !== null) setDetail(r)`; `rungOf(g)` reads
 * the rung; `reset(g)` when the grid changes or the sky starts again.
 */

/** A gap this long between two frames is a hidden tab or a sleep, not a slow frame. */
export const JUMP_MS = 2_000;
/** A median at most this share of the budget counts as calm (climbing needs calm; the band up to 1.0 is dead). */
export const CALM = 0.6;
/** `quietMs` never backs off past this many times its first value. */
export const QUIET_CAP = 16;
/** Most frames one window keeps (the latest, round and round): the median is over these. */
export const SAMPLES = 1024;

export type Governor = {
  rungs: number;
  budgetMs: number;
  window: number;
  least: number;
  /** The quiet needed to climb now (grows with failed climbs). */
  quietMs: number;
  /** The quiet it started with, and what a reset goes back to. */
  quietMs0: number;
  backoff: number;
  /** The calm share a climb needs, by the rung climbed to (AUTO EVERYWHERE); not given: CALM for all. */
  calm?: readonly number[];
  /** Steps down by missed beats: how long a frame may take (ms) and still be in time, and the share of beats that may be missed. */
  beat?: { ms: number; missed: number };
  rung: number;
  /** When the open window began, -1 before the first frame. */
  from: number;
  /** Frames seen in the open window. */
  n: number;
  /** The open window's frame times (a ring of SAMPLES). */
  buf: number[];
  /** When the current run of calm windows began, -1 if none. */
  calmFrom: number;
  /** When the last climb happened, -1 if none or already judged. */
  climbedAt: number;
  /** The time of the last feed. */
  last: number;
};

export type GovernorOpts = { rungs: number; budgetMs: number; window: number; least: number; quietMs: number; backoff: number; calm?: readonly number[]; beat?: { ms: number; missed: number } };

/** Today's AUTO: three rungs (HIGH, MEDIUM, LOW), 8 ms, a 5 s window, 5 frames at least, a minute of quiet. */
export const DEFAULTS: GovernorOpts = { rungs: 3, budgetMs: 8, window: 5_000, least: 5, quietMs: 60_000, backoff: 2 };

export function newGovernor(opts?: Partial<GovernorOpts>): Governor {
  const o = { ...DEFAULTS, ...opts };
  return {
    rungs: Math.max(1, Math.floor(o.rungs)),
    budgetMs: o.budgetMs,
    window: o.window,
    least: o.least,
    quietMs: o.quietMs,
    quietMs0: o.quietMs,
    backoff: o.backoff,
    ...(o.calm === undefined ? {} : { calm: [...o.calm] }),
    ...(o.beat === undefined ? {} : { beat: { ...o.beat } }),
    rung: 0,
    from: -1,
    n: 0,
    buf: new Array<number>(SAMPLES).fill(0),
    calmFrom: -1,
    climbedAt: -1,
    last: -1,
  };
}

export function rungOf(g: Governor): number {
  return g.rung;
}

/** Held at `rung`, its next window afresh (the caller did something else about the slow one). */
export function hold(g: Governor, rung: number): void {
  g.rung = rung;
  g.from = -1;
  g.n = 0;
  g.calmFrom = -1;
}

/** Back to the best rung, the first quiet and an empty watch (the caller's grid changed, or the sky started again). */
export function reset(g: Governor): void {
  g.rung = 0;
  g.quietMs = g.quietMs0;
  g.from = -1;
  g.n = 0;
  g.calmFrom = -1;
  g.climbedAt = -1;
  g.last = -1;
}

/** The middle sample of the first `m` of `a` (the upper middle for an even count, as sim.ts). Sorts them in place. */
function median(a: number[], m: number): number {
  for (let i = 1; i < m; i += 1) {
    const x = a[i];
    let j = i - 1;
    while (j >= 0 && a[j] > x) {
      a[j + 1] = a[j];
      j -= 1;
    }
    a[j + 1] = x;
  }
  return a[m >> 1];
}

/** The share of the screen's beats that the first `m` frames of `a` left with nothing new. */
function missedOf(a: number[], m: number, ms: number): number {
  let empty = 0;
  // (Three at most for one: a single long stumble is not a slow computer. The page never makes up for more either.)
  for (let i = 0; i < m; i += 1) empty += Math.min(3, Math.floor(a[i] / ms));
  return empty / (m + empty);
}

/** The closing window's verdict: the new rung, or null. */
function decide(g: Governor, nowMs: number): number | null {
  const m = Math.min(g.n, SAMPLES);
  if (m < g.least) {
    g.calmFrom = -1;
    return null;
  }
  const med = median(g.buf, m);
  const slow = g.beat === undefined ? med > g.budgetMs : missedOf(g.buf, m, g.beat.ms) > g.beat.missed;
  if (slow) {
    g.calmFrom = -1;
    if (g.rung >= g.rungs - 1) return null;
    if (g.climbedAt >= 0 && nowMs - g.climbedAt <= 2 * g.window) g.quietMs = Math.min(g.quietMs0 * QUIET_CAP, g.quietMs * g.backoff);
    g.climbedAt = -1;
    g.rung += 1;
    return g.rung;
  }
  if (med <= g.budgetMs * (g.calm?.[Math.max(0, g.rung - 1)] ?? CALM)) {
    if (g.calmFrom < 0) g.calmFrom = g.from;
    if (g.rung > 0 && nowMs - g.calmFrom >= g.quietMs) {
      g.rung -= 1;
      g.calmFrom = -1;
      g.climbedAt = nowMs;
      return g.rung;
    }
    return null;
  }
  g.calmFrom = -1;
  return null;
}

/**
 * One frame: its cost in ms and the time (ms, any steady clock). Returns the new rung when it changes, else null.
 * A frame that is not a number of at least 0 is ignored.
 */
export function feed(g: Governor, frameMs: number, nowMs: number): number | null {
  if (!(frameMs >= 0) || !(nowMs >= 0)) return null;
  const gap = nowMs - g.last;
  g.last = nowMs;
  if (g.from < 0 || gap > JUMP_MS || gap < 0 || frameMs > JUMP_MS) {
    g.from = nowMs;
    g.n = 0;
    g.calmFrom = -1;
    return null;
  }
  let moved: number | null = null;
  if (nowMs - g.from >= g.window) {
    moved = decide(g, nowMs);
    g.from = nowMs;
    g.n = 0;
  }
  g.buf[g.n % SAMPLES] = frameMs;
  g.n += 1;
  return moved;
}
