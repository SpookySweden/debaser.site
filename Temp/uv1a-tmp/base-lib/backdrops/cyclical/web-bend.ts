import { LIT_FROM, WINDOW } from './hole-look';
import { STILL_FROM } from './cycle';
import { hash, type Cycle, type RailState } from './rails';

/**
 * UV3b THE WEB ANSWERS, the bend (GALAXY-LIFE.md section 17: "the threads of the web near it bend toward it"; Luke chose "The web
 * answers" on the u2b sheet, 2026-12-13). A hole that is taking something draws the web's goo toward itself: every goo cell within
 * `REACH` discs of it is shown where it would be if it had been pulled in, so the threads lean toward the hole, stretch along the
 * pull and wind a little round it. Light only: the matter, the stars and the hole's own drawing are laid after this, untouched.
 *
 * Read from the rails' own record of what the hole takes (`cycle.feeds`, the same list `hole-look.ts` reads), so it is the same for
 * every visitor at the same moment, none before COSMIC DAWN and none from POINT B on (every hole is quiet and still there). It
 * grows with how much the hole took in the last WINDOW and eases back as the takes leave it. Nothing moves by itself: the bend is a
 * function of the place relative to the hole alone (the hole's centre is rounded to a whole cell), so when the camera moves the
 * bent web moves with the rest of the goo and its dither never crawls.
 *
 * PORTABLE: pure, no clock, no browser, no `Math.random`; only writes the pixels it is given (and its own scratch copy of them).
 */

/** The switch (the strips draw each moment with and without it; off, nothing here draws). */
export const BEND = { on: true };
/** How far out the pull reaches, in discs (of the hole's disc), at most half the screen's height. */
export const REACH = 7;
export const REACH_FRAME = 0.5;
/** The farthest a cell is shown pulled, as a share of the reach (at the disc's edge, full strength). */
export const PULL = 0.4;
/** The turn, in radians, a thread winds round the hole at the disc's edge, full strength. */
export const SWIRL = 0.55;
/** Takes in the window at which the pull is 63% of full (`1 - exp(-taken / TAKES)`). */
export const TAKES = 5;
/** A hole smaller than this many cells across bends nothing the eye can see. */
export const LEAST_DISC = 1.5;
/** One cell of web is left alone round the disc (the same clear cell as the hole's own light). */
export const CLEAR = 1;
/** The radial table's resolution: steps a cell. */
const STEPS = 2;

/** What the sim lends: its own functions, so this file never imports `sim.ts`. */
export type UniverseFrame = {
  cycle: Cycle;
  rails: Pick<RailState, 't' | 'f' | 'holeX' | 'holeY' | 'holeMass' | 'matterX' | 'matterY'>;
  /** The view: cells to a universe unit, the screen's offsets, the universe's span in cells, and whether its copies show. */
  s: number;
  ox: number;
  oy: number;
  ws: number;
  hs: number;
  free: boolean;
  discOf: (mass: number, s: number, h: number) => number;
  /** The share of its full disc a hole has now (none given: all of it). */
  grown?: (k: number) => number;
  copiesOf: (c: number, span: number, size: number, reach: number, free: boolean) => number[];
};

const lowerBound = (list: Float32Array, t: number): number => {
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] <= t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
};

/** How hard hole `k` pulls at universe time `t` (the cycle at share `f`), 0 to 1: from what it took in the last WINDOW. */
export function pullOf(cycle: Cycle, k: number, t: number, f: number): number {
  if (f >= STILL_FROM || f < LIT_FROM || f >= cycle.joins[k]) return 0;
  const list = cycle.feeds[k];
  const taken = lowerBound(list, t) - lowerBound(list, t - WINDOW);
  return taken > 0 ? 1 - Math.exp(-taken / TAKES) : 0;
}

/** Which way hole `id`'s threads wind (seeded: -1 or 1). */
export const windOf = (id: number): number => ((hash(0x3b91, id) & 1) === 0 ? 1 : -1);

let SCRATCH = new Uint32Array(0);
/** The radial step of a squared distance (a whole number: the cell offsets are whole): the table spares a root and a rounding a cell. */
let STEP_OF = new Uint16Array(0);
const stepsFor = (d2max: number): Uint16Array => {
  if (STEP_OF.length <= d2max) {
    STEP_OF = new Uint16Array(Math.max(d2max + 1, STEP_OF.length * 2));
    for (let q = 0; q < STEP_OF.length; q += 1) STEP_OF[q] = Math.round(Math.sqrt(q) * STEPS);
  }
  return STEP_OF;
};
let FROM = new Float32Array(0);
let COS = new Float32Array(0);
let SIN = new Float32Array(0);

/**
 * The web round one hole drawn pulled toward it: `pixels` (`w` by `h`), the hole's disc `r` cells across (radius) at (`cx`, `cy`),
 * its `pull` (0 to 1), and `wind` (-1 or 1). A cell `d` from the middle shows what lies `d + PULL * reach * pull * (1 - d/reach)^1.5`
 * out and a little round the other way, so the threads stretch toward the hole and lean round it. Nothing within the disc and one clear cell,
 * nothing from the reach out. `copy` is an unbent copy of `pixels` (the same size) to read from. Returns the cells it set.
 */
export function bendWeb(pixels: Uint32Array, copy: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, pull: number, wind: number): number {
  if (!(pull > 0) || !(r >= LEAST_DISC)) return 0;
  const reach = Math.min(r * REACH, REACH_FRAME * h);
  const clear = r + CLEAR;
  if (!(reach > clear + 2)) return 0;
  const mx = Math.round(cx);
  const my = Math.round(cy);
  const n = Math.ceil(reach * STEPS) + 2;
  if (FROM.length < n) {
    FROM = new Float32Array(n);
    COS = new Float32Array(n);
    SIN = new Float32Array(n);
  }
  // Per radial step: the place it is shown from, as a ratio of its own distance, and the turn.
  for (let i = 0; i < n; i += 1) {
    const d = i / STEPS;
    if (d <= clear || d >= reach) {
      FROM[i] = 1;
      COS[i] = 1;
      SIN[i] = 0;
      continue;
    }
    const u = 1 - d / reach;
    const e = u * Math.sqrt(u);
    FROM[i] = (d + PULL * reach * pull * e) / d;
    const turn = wind * SWIRL * pull * e;
    COS[i] = Math.cos(turn);
    SIN[i] = Math.sin(turn);
  }
  const x0 = Math.max(0, Math.floor(mx - reach));
  const x1 = Math.min(w - 1, Math.ceil(mx + reach));
  const y0 = Math.max(0, Math.floor(my - reach));
  const y1 = Math.min(h - 1, Math.ceil(my + reach));
  const reach2 = reach * reach;
  const stepOf = stepsFor(Math.ceil(reach2));
  const clear2 = clear * clear;
  let set = 0;
  for (let y = y0; y <= y1; y += 1) {
    const dy = y - my;
    for (let x = x0; x <= x1; x += 1) {
      const dx = x - mx;
      const d2 = dx * dx + dy * dy;
      if (d2 <= clear2 || d2 >= reach2) continue;
      const i = stepOf[d2];
      const k = FROM[i];
      const c = COS[i];
      const s = SIN[i];
      const sx = mx + Math.round((dx * c - dy * s) * k);
      const sy = my + Math.round((dx * s + dy * c) * k);
      pixels[y * w + x] = sx >= 0 && sy >= 0 && sx < w && sy < h ? copy[sy * w + sx] : 0;
      set += 1;
    }
  }
  return set;
}

/**
 * Every hole that is taking something draws the web round it pulled toward it (before the matter and the holes are laid on `pixels`,
 * which at this point hold the goo alone). Nothing when no hole pulls: not even a copy. Biggest pull first, at most `MOST` holes.
 */
export const MOST = 24;
export function bendWebToHoles(pixels: Uint32Array, w: number, h: number, frame: UniverseFrame): number {
  const { cycle, rails } = frame;
  if (!BEND.on || rails.f >= STILL_FROM || rails.f < LIT_FROM) return 0;
  const holes = cycle.holes.length;
  let list: { k: number; pull: number; r: number }[] | null = null;
  for (let k = 0; k < holes; k += 1) {
    if (!(rails.holeMass[k] > 0)) continue;
    const pull = pullOf(cycle, k, rails.t, rails.f);
    if (!(pull > 0)) continue;
    const r = frame.discOf(rails.holeMass[k], frame.s, h) * (frame.grown?.(k) ?? 1);
    if (!(r >= LEAST_DISC)) continue;
    (list ??= []).push({ k, pull, r });
  }
  if (list === null) return 0;
  if (list.length > MOST) list = list.sort((a, b) => b.r * b.pull - a.r * a.pull).slice(0, MOST);
  if (SCRATCH.length !== pixels.length) SCRATCH = new Uint32Array(pixels.length);
  SCRATCH.set(pixels);
  let set = 0;
  const { s, ox, oy, ws, hs, free } = frame;
  for (const { k, pull, r } of list) {
    const reach = Math.min(r * REACH, REACH_FRAME * h);
    const wind = windOf(cycle.holes[k].id);
    for (const cx of frame.copiesOf(rails.holeX[k] * s - ox, ws, w, reach, free)) {
      for (const cy of frame.copiesOf(rails.holeY[k] * s - oy, hs, h, reach, free)) set += bendWeb(pixels, SCRATCH, w, h, cx, cy, r, pull, wind);
    }
  }
  return set;
}
