/**
 * PORTABLE: LIVECAP. How many free bodies a galaxy may hold live (CYCLICAL scale, for push 6, SPEC-starfield-3.md):
 * the cap climbs while whole frames stay quick and drops the moment they don't, so a fast machine fills its sky and a slow
 * one never chokes. Pure: the frame times are handed in and there is no clock (time is the frames' own lengths summed).
 *
 *   const cap = makeLiveCap({ least: 100, most: 2000, step: 50 });
 *   ...each frame:  sb.mostFree = cap(frameMs);
 *
 * - The judgement is over the last 3 s of frames (the median and the 95th percentile of their lengths).
 * - UP one step when that window is whole (3 s of frames since the cap last changed), its median is at most 8 ms and its 95th at
 *   most 12 ms, and the quiet has passed.
 * - DOWN one step at once (checked every few frames, once 20 frames at this cap are in) when the median is over 8 ms or the 95th over
 *   12 ms: it does not wait for the 3 s to fill. Never under `least`, never over `most`.
 * - QUIET: 10 s after stepping down before it may climb. A climb that fails (a step down before the next 3 s window has
 *   even closed) doubles the quiet for the next try (10, 20, 40, 80, 160 s, then 160 s), so a load right at the line settles rather than flaps; a
 *   step down after a longer calm is not a failed climb and puts the quiet back to 10 s.
 * - Starts at `least`. Allocates nothing per call once made.
 */
export const WINDOW_MS = 3000;
export const MEDIAN_MS = 8;
export const P95_MS = 12;
export const QUIET_MS = 10_000;
const QUIET_CAP = 16;
/** Frames in at this cap before a step down may be judged (a lone spike never drops it). */
const MIN_FRAMES = 20;
/** How often (in frames) the window is judged. */
const EVERY = 4;
const MOST_SAMPLES = 4096;

export type LiveCapOptions = { least?: number; most?: number; step?: number; /** Where it starts (its least unless given). */ from?: number };

/** A frame's length as the dials count it (one that is not a number counts as nothing). */
const frameOf = (frameMs: number): number => (Number.isFinite(frameMs) && frameMs > 0 ? frameMs : 0);

/**
 * The judge behind a dial: fed each frame's length, it says -1 (these frames are too slow), 1 (a whole window of quick ones) or
 * 0 (nothing to say yet). `clear` starts its window afresh, as a dial does when it moves.
 */
export type FrameJudge = { feed: (frameMs: number) => -1 | 0 | 1; clear: () => void };

export function makeFrameJudge(): FrameJudge {
  const ring = new Float64Array(MOST_SAMPLES); // the window's frames, oldest first from head - size
  const sorted = new Float64Array(MOST_SAMPLES); // the same, in order
  let head = 0; // next write
  let size = 0;
  let spanMs = 0; // the window's frames added up
  let sinceCall = 0;

  const clear = (): void => {
    head = 0;
    size = 0;
    spanMs = 0;
    sinceCall = 0;
  };

  /** Puts v into the sorted window (no allocation: a binary search and a move inside the array). */
  const insert = (v: number): void => {
    let lo = 0;
    let hi = size;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid] < v) lo = mid + 1;
      else hi = mid;
    }
    sorted.copyWithin(lo + 1, lo, size);
    sorted[lo] = v;
    size += 1;
  };
  const remove = (v: number): void => {
    let lo = 0;
    let hi = size;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid] < v) lo = mid + 1;
      else hi = mid;
    }
    sorted.copyWithin(lo, lo + 1, size);
    size -= 1;
  };

  const feed = (frameMs: number): -1 | 0 | 1 => {
    const f = frameOf(frameMs);
    // Add the frame; the oldest leave while the rest still hold a whole window.
    if (size === MOST_SAMPLES) {
      const old = ring[head];
      spanMs -= old;
      remove(old);
    }
    ring[head] = f;
    head = (head + 1) % MOST_SAMPLES;
    insert(f);
    spanMs += f;
    for (;;) {
      const oldest = ring[(head - size + MOST_SAMPLES) % MOST_SAMPLES];
      if (size > 1 && spanMs - oldest >= WINDOW_MS) {
        spanMs -= oldest;
        remove(oldest);
      } else break;
    }
    sinceCall += 1;
    if (sinceCall < EVERY) return 0;
    sinceCall = 0;

    // The window's median and 95th.
    const median = sorted[size >> 1];
    const p95 = sorted[Math.min(size - 1, Math.floor(size * 0.95))];
    const over = median > MEDIAN_MS || p95 > P95_MS;

    if (over) return size < MIN_FRAMES ? 0 : -1;
    return spanMs >= WINDOW_MS || size === MOST_SAMPLES ? 1 : 0;
  };
  return { feed, clear };
}

/**
 * A dial: a number that goes up and down by `step` between `least` and `most`, with the quiet after a step down (and its
 * doubling after a climb that failed). `tick` counts a frame; `up` and `down` say whether they moved it.
 */
export type Dial = { at: () => number; tick: (frameMs: number) => void; up: () => boolean; down: (from?: number) => boolean };

export function makeDial(opts: LiveCapOptions = {}): Dial {
  const least = Math.max(1, Math.floor(opts.least ?? 100));
  const most = Math.max(least, Math.floor(opts.most ?? 2000));
  const step = Math.max(1, Math.floor(opts.step ?? 50));
  let cap = Math.min(most, Math.max(least, Math.floor(opts.from ?? least)));
  let sinceStep = 0; // frame time since it last moved
  let quietLeft = 0; // frame time still owed before a climb
  let quietMs = QUIET_MS;
  let lastWasUp = false;
  return {
    at: () => cap,
    tick: (frameMs) => {
      const f = frameOf(frameMs);
      sinceStep += f;
      if (quietLeft > 0) quietLeft -= f;
    },
    up: () => {
      if (cap >= most || quietLeft > 0) return false;
      cap = Math.min(most, cap + step);
      lastWasUp = true;
      sinceStep = 0;
      return true;
    },
    // (`from`: a room whose top was not in use comes down from what was, so one step is felt.)
    down: (from = cap) => {
      if (cap <= least) return false;
      // This drop's quiet is the current one; a failed climb (this cap was reached only a moment ago) doubles the next.
      quietLeft = quietMs;
      quietMs = sinceStep < WINDOW_MS * 2 && lastWasUp ? Math.min(QUIET_MS * QUIET_CAP, quietMs * 2) : QUIET_MS;
      cap = Math.max(least, Math.min(cap, from) - step);
      lastWasUp = false;
      sinceStep = 0;
      return true;
    },
  };
}

export function makeLiveCap(opts: LiveCapOptions = {}): (frameMs: number) => number {
  const judge = makeFrameJudge();
  const dial = makeDial(opts);
  return (frameMs: number): number => {
    dial.tick(frameMs);
    const said = judge.feed(frameMs);
    if ((said < 0 && dial.down()) || (said > 0 && dial.up())) judge.clear();
    return dial.at();
  };
}

/** CROWD.md's rooms (C8): how many bodies may be added, how many grains shown (dots) and how many of them awake (LIGHT). */
export type Rooms = { bodies: number; dots: number; light: number };
/** What is in use this frame, the same three. */
export type RoomsUsed = Rooms;
export type RoomsOptions = { bodies?: LiveCapOptions; dots?: { least: number; most: number; step: number; from?: number }; light?: { least: number; step: number } };

/**
 * PORTABLE: LIVEROOMS. Two dials on one judge (CROWD.md, "Rooms"): the bodies' (push 6's, as it was) and the crowd's (its dots
 * and its LIGHT grains, together). Frames running slow bring the CROWD's down first, from what it really shows; the bodies' only
 * once the crowd takes no more than its floor. Quick frames let the bodies' up first (they are the visitor's own), then the
 * crowd's; each only while it is near its own room. With no crowd at all it is push 6's dial, number for number.
 *
 *   const rooms = makeLiveRooms();
 *   ...each frame:  const { bodies, dots, light } = rooms(frameMs, used);    // the same object every time
 */
export function makeLiveRooms(opts: RoomsOptions = {}): (frameMs: number, used: RoomsUsed) => Rooms {
  const dots = opts.dots ?? { least: 150, most: 3000, step: 150 };
  const light = opts.light ?? { least: 200, step: 200 };
  const stepBodies = Math.max(1, Math.floor(opts.bodies?.step ?? 50));
  const judge = makeFrameJudge();
  const heavy = makeDial(opts.bodies);
  const crowd = makeDial(dots);
  const out: Rooms = { bodies: 0, dots: 0, light: 0 };
  const lightAt = (room: number): number => light.least + Math.round((room - dots.least) / dots.step) * light.step;
  const give = (): Rooms => {
    out.bodies = heavy.at();
    out.dots = crowd.at();
    out.light = lightAt(out.dots);
    return out;
  };
  give();

  return (frameMs, used) => {
    const room = heavy.at();
    const nearBodies = used.bodies >= room - stepBodies && used.bodies <= room;
    // The dots' room that would just hold the crowd as it is (its LIGHT grains counted in the same steps).
    const held = Math.max(used.dots, dots.least + Math.ceil(Math.max(0, used.light - light.least) / light.step) * dots.step);
    const needs = dots.least + Math.ceil(Math.max(0, held - dots.least) / dots.step) * dots.step;
    const nearCrowd = (used.dots > 0 || used.light > 0) && held > crowd.at() - dots.step;
    const overFloor = needs > dots.least && crowd.at() > dots.least;
    if (!nearBodies && !nearCrowd && !overFloor) return out;
    if (nearBodies) heavy.tick(frameMs);
    crowd.tick(frameMs);
    const said = judge.feed(frameMs);
    let moved = false;
    if (said < 0) moved = overFloor ? crowd.down(needs) : nearBodies && heavy.down();
    else if (said > 0) moved = (nearBodies && heavy.up()) || (nearCrowd && crowd.up());
    if (moved) {
      judge.clear();
      give();
    }
    return out;
  };
}
