/**
 * PORTABLE: PREFETCH (CYCLICAL OMEGA, SPEC-starfield-3, D9 (a)): which galaxy to make ahead in idle time.
 *
 * Making a galaxy takes time, so in idle frames OMEGA makes AHEAD the one the visitor is most likely to dive into next
 * (and keeps it: `keep.ts`). `prefetchAt` answers each frame with that dot's seed, or null when nothing is worth making.
 *
 * How it picks:
 *  - Only dots within `reach` (screen units) of the pointer are candidates, and only while the view is zoomed in to at least
 *    `zoomShare` of `zoomMost` (far out, no dive is near: null, and whatever was held is forgotten).
 *  - A dot's score is how near the pointer it is (1 at the pointer, 0 at `reach`) plus up to AHEAD for lying along the
 *    camera's `heading` (minus up to AHEAD for lying behind it). The ahead term fades in over the nearest quarter of `reach`
 *    (under the pointer, direction means nothing). Without a usable heading (null, NaN, zero length) only nearness counts.
 *  - HYSTERESIS: the held dot stays until a rival scores better than it by `switchMargin` AND has led that way for `holdMs`
 *    without a break (a rival that stops leading by the margin starts over). If the held dot falls out of reach (or the view
 *    zooms out) it is simply gone: the best dot takes over at once.
 *  - Exact ties go to the dot that comes first in `dots`.
 *
 * Junk: a non-finite pointer, zoom, zoomMost or `nowMs` gives null and leaves the state alone; empty or missing dots give
 * null (the held dot is forgotten); a non-finite dot position or seed is skipped; a bad heading is "still".
 *
 * No DOM, no engine imports, no Math.random, no clock reads (time comes in as `nowMs`). It never changes `view`, `heading`
 * or `dots`. `Prefetch` is plain numbers and booleans: structured-clone safe, copy-able mid-run. `prefetchAt` allocates
 * nothing per call for column inputs (a returned seed over 2^31 may be boxed by the engine; nothing else is).
 *
 * Wiring (CYCLICAL, not done here): `const pf = newPrefetch()` once; each idle frame: `const seed = prefetchAt(pf, { px, py,
 * heading: moving ? [dx, dy] : null, zoom, zoomMost }, { seed: dotSeeds, x: dotScreenX, y: dotScreenY }, nowMs)`, then
 * `if (seed !== null && !has(keep, seed)) makeAhead(seed)`. (A `view` object and a `heading` pair held by the caller and
 * refilled each frame keep the call itself allocation-free.)
 */

export type PrefetchOpts = {
  /** How long a rival must have led by the margin before it replaces the held dot (ms). */
  holdMs: number;
  /** How much better (score units, 0..~1.2) a rival must be than the held dot. */
  switchMargin: number;
  /** Candidates lie within this many screen units of the pointer. */
  reach: number;
  /** The share of `zoomMost` below which nothing is made ahead. */
  zoomShare: number;
};

export type Prefetch = {
  holdMs: number;
  switchMargin: number;
  reach: number;
  zoomShare: number;
  /** The held dot's seed (meaningful only while `heldOn`; any number can be a seed). */
  held: number;
  heldOn: boolean;
  /** The rival's seed (meaningful only while `rivalOn`) and the time it first led by the margin. */
  rival: number;
  rivalOn: boolean;
  rivalSince: number;
};

export type PrefetchView = {
  px: number;
  py: number;
  /** The camera's motion direction (any length), or null when still. */
  heading: ArrayLike<number> | null;
  zoom: number;
  zoomMost: number;
};

/** Dots as columns (typed arrays: nothing allocated per call), `n` dots (default: the shortest column) ... */
export type DotColumns = { n?: number; seed: ArrayLike<number>; x: ArrayLike<number>; y: ArrayLike<number> };
/** ... or as objects. */
export type DotList = ReadonlyArray<{ readonly seed: number; readonly x: number; readonly y: number }>;

export const DEFAULTS: Readonly<PrefetchOpts> = { holdMs: 400, switchMargin: 0.15, reach: 120, zoomShare: 0.6 };
/** The most the heading moves a score (ahead: plus, behind: minus). */
export const AHEAD = 0.2;
/** The ahead term fades in over this share of `reach` from the pointer. */
export const FADE = 0.25;

function pick(v: unknown, fallback: number, least: number, inclusive: boolean): number {
  return typeof v === 'number' && Number.isFinite(v) && (inclusive ? v >= least : v > least) ? v : fallback;
}

export function newPrefetch(opts?: Partial<PrefetchOpts>): Prefetch {
  return {
    holdMs: pick(opts?.holdMs, DEFAULTS.holdMs, 0, true),
    switchMargin: pick(opts?.switchMargin, DEFAULTS.switchMargin, 0, true),
    reach: pick(opts?.reach, DEFAULTS.reach, 0, false),
    zoomShare: pick(opts?.zoomShare, DEFAULTS.zoomShare, 0, true),
    held: 0,
    heldOn: false,
    rival: 0,
    rivalOn: false,
    rivalSince: 0,
  };
}

/** Forgets the held dot and any rival (the page left the cosmos, or the galaxy changed under it). */
export function resetPrefetch(p: Prefetch): void {
  p.heldOn = false;
  p.rivalOn = false;
}

/** The held seed, or null. */
export function heldOf(p: Prefetch): number | null {
  return p.heldOn ? p.held : null;
}

/** The seed of the galaxy to make ahead now, or null. See the header. */
export function prefetchAt(p: Prefetch, view: PrefetchView, dots: DotColumns | DotList | null | undefined, nowMs: number): number | null {
  const px = view.px;
  const py = view.py;
  const zoom = view.zoom;
  const zoomMost = view.zoomMost;
  if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(zoom) || !Number.isFinite(zoomMost) || !Number.isFinite(nowMs)) return null;
  if (!(zoomMost > 0)) return null;
  if (zoom < p.zoomShare * zoomMost) {
    p.heldOn = false;
    p.rivalOn = false;
    return null;
  }

  // The heading as a unit vector (hx, hy), or (0, 0) for none.
  let hx = 0;
  let hy = 0;
  const h = view.heading;
  if (h !== null && h !== undefined) {
    const ax = h[0];
    const ay = h[1];
    const len = Math.sqrt(ax * ax + ay * ay);
    if (len > 1e-9 && Number.isFinite(len)) {
      hx = ax / len;
      hy = ay / len;
    }
  }

  const reach = p.reach;
  const fade = reach * FADE;
  const heldOn = p.heldOn;
  const held = p.held;
  let best = 0;
  let bestScore = -Infinity;
  let bestOn = false;
  let heldScore = 0;
  let heldFound = false;

  const listed = Array.isArray(dots);
  const cols = dots as DotColumns | null | undefined;
  const list = dots as DotList | null | undefined;
  let n = 0;
  if (cols !== null && cols !== undefined) {
    if (listed) n = (list as DotList).length;
    else {
      n = cols.n !== undefined ? cols.n : Math.min(cols.seed.length, cols.x.length, cols.y.length);
      if (!(n > 0)) n = 0;
    }
  }

  for (let i = 0; i < n; i += 1) {
    let s: number;
    let dx: number;
    let dy: number;
    if (listed) {
      const o = (list as DotList)[i];
      s = o.seed;
      dx = o.x - px;
      dy = o.y - py;
    } else {
      s = (cols as DotColumns).seed[i];
      dx = (cols as DotColumns).x[i] - px;
      dy = (cols as DotColumns).y[i] - py;
    }
    const d = Math.sqrt(dx * dx + dy * dy);
    if (!(d <= reach) || s !== s) continue; // out of reach, or a non-finite position or seed
    let score = 1 - d / reach;
    if (d > 0 && (hx !== 0 || hy !== 0)) {
      const cos = (dx * hx + dy * hy) / d;
      score += AHEAD * cos * (d >= fade ? 1 : d / fade);
    }
    if (score > bestScore) {
      bestScore = score;
      best = s;
      bestOn = true;
    }
    if (heldOn && s === held && !heldFound) {
      heldFound = true;
      heldScore = score;
    }
  }

  if (!bestOn) {
    p.heldOn = false;
    p.rivalOn = false;
    return null;
  }
  if (!heldOn || !heldFound || best === held) {
    // Nothing held, the held dot is gone, or it is still the best: no contest.
    if (!heldOn || !heldFound) {
      p.held = best;
      p.heldOn = true;
    }
    p.rivalOn = false;
    return p.held;
  }

  // A rival leads. It must lead by the margin, and keep doing so for holdMs.
  if (bestScore - heldScore >= p.switchMargin) {
    if (!p.rivalOn || p.rival !== best || nowMs < p.rivalSince) {
      p.rival = best;
      p.rivalOn = true;
      p.rivalSince = nowMs;
    }
    if (nowMs - p.rivalSince >= p.holdMs) {
      p.held = best;
      p.rivalOn = false;
    }
  } else {
    p.rivalOn = false;
  }
  return p.held;
}
