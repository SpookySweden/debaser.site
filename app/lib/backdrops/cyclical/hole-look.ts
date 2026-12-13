import { mix } from '../engine';
import { STILL_FROM } from './cycle';
import { hash, type Cycle } from './rails';

/**
 * UV3a THE HOLE'S STATES (GALAXY-LIFE.md sections 15.3 and 17; Luke chose "The web answers" on the u2b sheet). A great hole
 * is dark: everything that shows it is something else's light, standing clear of the disc.
 *
 *  - QUIET: nothing taken in the last WINDOW of the cycle (36 seconds of a 60-minute one). Nothing is drawn but today's disc and ring.
 *  - FEEDING: it has taken something in the window: a tilted ring of lit matter, white inside and, outward, the colour of what it
 *    is eating (a galaxy's own colour by what it had left when it went in; the goo's own tone for goo). Brighter in four steps with
 *    how much it took.
 *  - BLAZING: it took a great deal: the ring white-hot, a dithered glare of the meal over about four discs, and two dotted jets out of
 *    the ring's plane, up to twelve discs long, knotted and uneven, thinning to nothing.
 *
 * Every state is read from the rails' own record of what each hole takes (`cycle.owner`, `swallow`, `gooOwner`, `gooSwallow`,
 * `takes`), so it is the same for every visitor at the same moment. None before COSMIC DAWN (nothing lit to eat), and from POINT B on
 * every hole is quiet, dark and still. PORTABLE: pure, no clock, no browser, no `Math.random`.
 */

/** The window a take counts in: a share of the cycle (36 seconds of 60 minutes). */
export const WINDOW = 0.01;
/** Nothing is lit before COSMIC DAWN (`cosmology.ts` ACTS: the first suns light at 0.25). */
export const LIT_FROM = 0.25;
/** Takes in the window for each step of brightness (1 to 4), and for BLAZING. */
export const LEVEL_AT: readonly number[] = [1, 3, 8, 20];
export const BLAZE_AT = 20;
/** One cell of sky between the disc and any light of the hole's. */
export const CLEAR = 1;
/** The ring's flatness (its short axis over its long), and its reach in discs outward at the first and last step. */
export const FLAT = 0.4;
export const RING_OUT: readonly [number, number] = [1.7, 2.9];
/** The glare's reach in discs, and the longest a jet goes in discs. */
export const GLARE_REACH = 4;
export const JET_LONGEST = 6;

export const QUIET = 0;
export const FEEDING = 1;
export const BLAZING = 2;

/** What a hole is doing, from the rails. */
export type HoleLook = {
  /** QUIET, FEEDING or BLAZING. */
  state: 0 | 1 | 2;
  /** 0 (quiet) or 1 to 4: how bright the ring is. */
  level: number;
  /** Takes in the window, how many of them were galaxies' dots, and the share that was goo. */
  taken: number;
  galaxies: number;
  gooShare: number;
  /** What the galaxies taken had left when they went in, 0 to 1 (the ramp's own scale: 1 fresh and blue, 0 ash). */
  left: number;
  /** The ring's lean (radians, a half turn), seeded for the hole. */
  tilt: number;
};

const QUIET_LOOK: HoleLook = { state: 0, level: 0, taken: 0, galaxies: 0, gooShare: 0, left: 0, tilt: 0 };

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

/** The ring's lean for hole `id`, seeded: 0 to a half turn. */
export const tiltOfHole = (id: number): number => (hash(0x7011, id) / 4294967296) * Math.PI;

type Cached = { key: number; look: HoleLook };
const CACHE = new WeakMap<object, Map<number, Cached>>();
/** One bucket is a fifth of the window: a look is worked out once for each, for each hole. */
const BUCKET = WINDOW / 5;

/**
 * What hole `k` is doing at universe time `t` (the cycle at share `f`). At most one scan of the cycle's dots a hole a bucket, and only for a
 * hole that took something (a quiet one costs two searches).
 */
export function holeLookOf(cycle: Cycle, k: number, t: number, f: number): HoleLook {
  if (f >= STILL_FROM || f < LIT_FROM) return QUIET_LOOK;
  const list = cycle.takes[k];
  const upTo = lowerBound(list, t);
  const from = lowerBound(list, t - WINDOW);
  const taken = upTo - from;
  if (taken <= 0) return QUIET_LOOK;
  let cache = CACHE.get(cycle);
  if (cache === undefined) CACHE.set(cycle, (cache = new Map()));
  const bucket = Math.floor(t / BUCKET);
  const hit = cache.get(k);
  if (hit !== undefined && hit.key === bucket) return hit.look;
  const lo = t - WINDOW;
  let galaxies = 0;
  let left = 0;
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if (cycle.owner[i] !== k) continue;
    const when = cycle.swallow[i];
    if (when <= lo || when > t) continue;
    galaxies += 1;
    const since = when - cycle.ignite[i];
    left += since >= 0 ? Math.exp(-since / cycle.tau[i]) : 1;
  }
  let level = 0;
  for (let j = 0; j < LEVEL_AT.length; j += 1) if (taken >= LEVEL_AT[j]) level = j + 1;
  const look: HoleLook = {
    state: taken >= BLAZE_AT ? BLAZING : FEEDING,
    level,
    taken,
    galaxies,
    gooShare: taken > 0 ? (taken - galaxies) / taken : 0,
    left: galaxies > 0 ? left / galaxies : 0,
    tilt: tiltOfHole(cycle.holes[k].id),
  };
  cache.set(k, { key: bucket, look });
  return look;
}

/** The share of the cycle until hole `k`'s next take after `t` (Infinity: no more), for the hover words. */
export function nextTakeIn(cycle: Cycle, k: number, t: number): number {
  const list = cycle.takes[k];
  const at = lowerBound(list, t);
  return at < list.length ? list[at] - t : Infinity;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const smooth = (u: number): number => {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
};
const luck = (a: number, b: number): number => hash(a, b) / 4294967296;

/** The colours a hole's light is made of (the sim reads them from its palette). */
export type HoleInks = { white: number; meal: number; floor: number };

/**
 * A hole's light, drawn over its disc's own drawing (`drawHole`): `r` the disc's radius in cells at (`cx`, `cy`); `phase` a slow count that
 * carries the jets' knots outward (from the cycle's share, so it is the same for everyone). Nothing is drawn within CLEAR of the disc,
 * and a quiet hole draws nothing at all.
 *
 * The ring is a thin tilted band of fine grains (never solid), uneven along its length, brighter and whiter on the side coming toward
 * you (a Doppler lean). A blazing hole's ring is hotter and denser, with a dithered glare of the meal falling off to about four discs.
 */
export function drawHoleLight(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, look: HoleLook, ink: HoleInks, id: number, phase: number): void {
  if (look.state === QUIET || !(r >= 0.5)) return;
  const blazing = look.state === BLAZING;
  const inner = (r + CLEAR + 2) / FLAT;
  const out = inner + Math.max(4, r * (0.25 + 0.1 * look.level));
  const cos = Math.cos(look.tilt);
  const sin = Math.sin(look.tilt);
  const dens = Math.min(0.95, (0.3 + 0.14 * look.level) * (blazing ? 1.25 : 1) * (r < 6 ? 3.5 : 1));
  const clear2 = (r + CLEAR) * (r + CLEAR);
  const reach = blazing ? Math.max(out, r * GLARE_REACH) : out;
  const x0 = Math.max(0, Math.floor(cx - reach));
  const x1 = Math.min(w - 1, Math.ceil(cx + reach));
  const y0 = Math.max(0, Math.floor(cy - reach));
  const y1 = Math.min(h - 1, Math.ceil(cy + reach));
  const BUCKETS = 24;
  for (let y = y0; y <= y1; y += 1) {
    const dy = y + 0.5 - cy;
    for (let x = x0; x <= x1; x += 1) {
      const dx = x + 0.5 - cx;
      const d2 = dx * dx + dy * dy;
      if (d2 <= clear2) continue;
      const u = dx * cos + dy * sin;
      const v = (dy * cos - dx * sin) / FLAT;
      const rho = Math.sqrt(u * u + v * v);
      const here = pixels[y * w + x] === 0 ? ink.floor : pixels[y * w + x];
      if (rho >= inner && rho <= out) {
        const along = (rho - inner) / Math.max(out - inner, 1);
        const lean = 0.5 + (0.5 * v) / rho;
        const spot = ((Math.atan2(v, u) / (2 * Math.PI) + 1) % 1) * BUCKETS;
        const a = Math.floor(spot);
        const blend = spot - a;
        const uneven = 0.5 + 0.5 * (luck(id * 13, a) * (1 - blend) + luck(id * 13, (a + 1) % BUCKETS) * blend);
        const keep = dens * uneven * (0.4 + 0.6 * lean) * Math.pow(1 - along, 1.2);
        if (luck(Math.round(dx) * 7919 + id, Math.round(dy)) < keep) {
          const hot = (blazing ? 0.55 : 0.35) * (1 - along) + 0.4 * lean * lean;
          pixels[y * w + x] = mix(ink.meal, ink.white, Math.min(1, hot));
          continue;
        }
      }
      if (blazing) {
        const k = 1 - Math.sqrt(d2) / (r * GLARE_REACH);
        if (k > 0 && k * k * 0.4 > BAYER[((Math.round(dy) & 3) << 2) + (Math.round(dx) & 3)]) pixels[y * w + x] = mix(here, ink.meal, 0.3 * k);
      }
    }
  }
  if (blazing) drawJets(pixels, w, h, cx, cy, r, look, ink, id, phase);
}

/**
 * Two jets out along the ring's short axis (square to its tilt): knotted and uneven, blobs with gaps between, slightly widening, thinning
 * and fading with distance, 3 to 6 discs long, starting clear of the disc.
 */
function drawJets(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, look: HoleLook, ink: HoleInks, id: number, phase: number): void {
  const length = r * (3 + (3 * (look.level - 1)) / 3);
  const ax = -Math.sin(look.tilt);
  const ay = Math.cos(look.tilt);
  const start = r + CLEAR + 2;
  const seg = Math.max(3, r * 0.7);
  for (const side of [-1, 1]) {
    for (let i = 0; i < length; i += 1) {
      const u = i / length;
      const along = start + i;
      const shifted = i - phase * 0.35 * side + 1000 * seg;
      const k = Math.floor(shifted / seg);
      const inKnot = luck(id * 7 + side, k) < 0.6;
      if (!inKnot) continue;
      const within = (shifted - k * seg) / seg;
      const swell = Math.sin(Math.PI * within);
      const half = (0.8 + r * 0.16 * (0.4 + u)) * (0.4 + 0.6 * swell);
      const wob = (luck(id + side * 3, k) - 0.5) * 1.6 * u * Math.min(r, 6) * 0.5;
      for (let q = -Math.ceil(half); q <= Math.ceil(half); q += 1) {
        const fall = 1 - Math.abs(q) / (half + 1);
        if (luck(along * 31 + q * 17 + side, id) > (1 - u) * fall * 1.15) continue;
        const px = Math.round(cx + ax * along * side - ay * (wob + q));
        const py = Math.round(cy + ay * along * side + ax * (wob + q));
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        pixels[py * w + px] = mix(ink.white, ink.meal, Math.min(1, 0.2 + u * 0.8));
      }
    }
  }
}
