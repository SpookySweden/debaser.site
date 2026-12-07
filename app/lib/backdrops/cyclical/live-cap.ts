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

export type LiveCapOptions = { least?: number; most?: number; step?: number };

export function makeLiveCap(opts: LiveCapOptions = {}): (frameMs: number) => number {
  const least = Math.max(1, Math.floor(opts.least ?? 100));
  const most = Math.max(least, Math.floor(opts.most ?? 2000));
  const step = Math.max(1, Math.floor(opts.step ?? 50));
  const ring = new Float64Array(MOST_SAMPLES); // the window's frames, oldest first from head - size
  const sorted = new Float64Array(MOST_SAMPLES); // the same, in order
  let head = 0; // next write
  let size = 0;
  let spanMs = 0; // the window's frames added up
  let cap = least;
  let sinceStep = 0; // frame time since the cap last changed
  let quietLeft = 0; // frame time still owed before a climb
  let quietMs = QUIET_MS;
  let sinceCall = 0;
  let lastWasUp = false;

  const clear = (): void => {
    head = 0;
    size = 0;
    spanMs = 0;
    sinceStep = 0;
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

  return (frameMs: number): number => {
    const f = Number.isFinite(frameMs) && frameMs > 0 ? frameMs : 0;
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
    sinceStep += f;
    if (quietLeft > 0) quietLeft -= f;
    sinceCall += 1;
    if (sinceCall < EVERY) return cap;
    sinceCall = 0;

    // The window's median and 95th.
    const median = sorted[size >> 1];
    const p95 = sorted[Math.min(size - 1, Math.floor(size * 0.95))];
    const over = median > MEDIAN_MS || p95 > P95_MS;

    if (over) {
      if (size < MIN_FRAMES || cap <= least) return cap;
      // This drop's quiet is the current one; a failed climb (this cap was reached only a moment ago) doubles the next.
      quietLeft = quietMs;
      quietMs = sinceStep < WINDOW_MS * 2 && lastWasUp ? Math.min(QUIET_MS * QUIET_CAP, quietMs * 2) : QUIET_MS;
      cap = Math.max(least, cap - step);
      lastWasUp = false;
      clear();
      return cap;
    }
    if (cap < most && (spanMs >= WINDOW_MS || size === MOST_SAMPLES) && quietLeft <= 0) {
      cap = Math.min(most, cap + step);
      lastWasUp = true;
      clear();
    }
    return cap;
  };
}
