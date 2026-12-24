/**
 * PAPER LAND: a tile's ground as the sheets are cut from it (kept with the tile). Its samples stand some nine cells apart on the screen, and read straight
 * from one to the next they gave every outline corners, every shadow boxes and every lake square ends. So a smooth surface is laid over them once (a cubic
 * spline over the samples and those just past the tile's edges, FINE places to each), and the kind of ground at each of its places is the one with most
 * say there by the same weights: shores wander, small crumbs of another kind are gone.
 */
import { BIOMES, isSea } from './biome';
import type { World } from './planet';
import { FA, TILE, faceOf, facePoint, finest, type Tile, type WorldTiles } from './tiles';
import { DENSE, denser, kindsOf } from './ground-kinds';
import type { Net } from './ground-net';

const STEPS = TILE - 1;
/** Places to each of a tile's own samples; along a side, the last shared with the next tile. */
export const FINE = 4;
export const PLACES = STEPS * FINE + 1;
const PAD = TILE + 2;

export type Sheet = {
  height: Float32Array;
  kind: Uint8Array;
  /** ...and where the four round a place are all of one kind, that one (else 255): what most cells ask. */
  flat: Uint8Array;
  /** How much of the ground about each place is water (0 to 255): how far out from the shore it lies. */
  pool: Uint8Array;
  /** THE NEW GROUND: the kinds at its samples and those just past its edges, as they were laid from; and the net cut from it (ground-net.ts), once there is one. */
  about: Uint8Array;
  /** ...how many places lie between two of those (FINE, or half as many where the kinds are the next finer map's), and how many of them there are a row. */
  aboutFine: number;
  aboutWide: number;
  /** ...and what its own kinds were (ground-kinds.ts). */
  said: Uint8Array;
  net?: Net;
  /** ...and how its ground climbs, some way past its edges too (ground-net.ts `climbsOf`), once that is asked. */
  climbs?: Float32Array;
  /** The one kind it is all over, or -1. */
  single: number;
  /** Which kinds are drawn alike, when it was laid (`FAMILIES`). */
  of: number;
  /** ...and which baking of the world's ground it lies over (`bakingOf`). */
  baking: number;
  /** Some of the ground past its edges was not there in full: to be laid again, this many times so far, last at this clock. */
  rough: boolean;
  tries: number;
  at: number;
  /** The picture it was last found good for (STAMP). */
  seen: number;
};
/** Which picture this is: one more each. A surface good for it is asked nothing more. */
export const STAMP = { is: 0 };

/** The spline's four weights at each of the places between two samples. */
const WEIGHTS = Float64Array.from({ length: FINE * 4 }, (_, n) => {
  const x = ((n / 4) | 0) / FINE;
  const y = 1 - x;
  return [(y * y * y) / 6, (3 * x * x * x - 6 * x * x + 4) / 6, (3 * y * y * y - 6 * y * y + 4) / 6, (x * x * x) / 6][n % 4];
});
const P = new Float64Array(3);
const heights = new Float64Array(PAD * PAD);
const kinds = new Uint8Array(PAD * PAD);
const lone = new Uint8Array(PAD * PAD);
const between = new Float64Array(PLACES * PAD);
const votes = new Float64Array(256);

/** The sum of the kinds as they are drawn now (paper.ts `familiesOf`). */
export const FAMILIES = { id: 0 };

/** The one place for a map of what covers the ground (paper.ts says how). */
export const COVER: { at: ((world: World, tile: Tile, kinds: Uint8Array) => void) | null } = { at: null };

/** THE NEW GROUND: the kinds, and how wet it is, from samples twice as close as the heights' (ground-kinds.ts `denser`): as below, two places to each. */
const near = new Uint8Array(DENSE * DENSE);
const nearLone = new Uint8Array(DENSE * DENSE);
function denseKinds(kind: Uint8Array, pool: Uint8Array, family: Uint8Array): void {
  const R = DENSE, two = FINE / 2;
  for (let k = 0; k < R * R; k += 1) near[k] = family[near[k]];
  nearLone.set(near);
  for (let j = 1; j < R - 1; j += 1) for (let i = 1; i < R - 1; i += 1) {
    const n = j * R + i, own = near[n], a = near[n - 1], b = near[n + 1], c = near[n - R], d = near[n + R];
    if (own !== a && own !== b && own !== c && own !== d) nearLone[n] = a === b || a === c || a === d ? a : b === c || b === d ? b : c;
  }
  near.set(nearLone);
  for (let y = 0, at = 0; y < PLACES; y += 1) {
    const j = Math.min(2 * STEPS - 1, (y / two) | 0), g = (y - j * two) * 2;
    for (let x = 0; x < PLACES; x += 1, at += 1) {
      const i = Math.min(2 * STEPS - 1, (x / two) | 0), f = (x - i * two) * 2, n = j * R + i, first = near[n + R + 1];
      let one = true;
      for (let r = 0; r < 4 && one; r += 1) for (let s = 0; s < 4; s += 1) if (j + r < R && i + s < R && near[n + r * R + s] !== first) { one = false; break; }
      if (one) { kind[at] = first; pool[at] = WATER[first] * 255; continue; }
      let best = first, most = 0, wet = 0;
      for (let r = 0; r < 4; r += 1) for (let s = 0; s < 4; s += 1) {
        const w = END[g * 4 + r] * END[f * 4 + s];
        if (w === 0) continue;
        const b = near[n + r * R + s], sum = (votes[b] += w);
        wet += WATER[b] * w;
        if (sum > most) { most = sum; best = b; }
      }
      for (let r = 0; r < 4; r += 1) for (let s = 0; s < 4; s += 1) if (j + r < R && i + s < R) votes[near[n + r * R + s]] = 0;
      kind[at] = best;
      pool[at] = Math.min(255, Math.round(wet * 255));
    }
  }
}
/** The spline's weights at each place between two samples, and at the second of them. */
export const END = Float64Array.from({ length: (FINE + 1) * 4 }, (_, n) => (n < FINE * 4 ? WEIGHTS[n] : [0, 1 / 6, 4 / 6, 1 / 6][n - FINE * 4]));

/** Which baking of its ground a world is at: another while its tiles are baked again (its rivers in, its turning edited) and once they all are, so that a surface laid beside a tile still to come is laid again. */
export const bakingOf = (wt: WorldTiles): number => (wt.again ?? 0) * 2 + (wt.stale.length === 0 ? 1 : 0);

/** Whether the ground past a tile's edges is there in full by now (asked for, where it isn't: a level a time): only then is its surface worth laying again. (Laid again without, it cost a slow drag most of its time.) */
export function roundIn(wt: WorldTiles, t: Tile, frame: number, was: Sheet | null, clock: number): boolean {
  let all = true;
  for (let n = 0; n < 4 * (STEPS + 2); n += 2) {
    const side = (n / (STEPS + 2)) | 0;
    const on = (n % (STEPS + 2)) / STEPS;
    const off = side & 1 ? 1 + 1 / STEPS : -1 / STEPS;
    facePoint(t.face, t.a0 + (side < 2 ? on : off) * t.side, t.b0 + (side < 2 ? off : on) * t.side, P);
    faceOf(P[0], P[1], P[2]);
    if (finest(wt, FA[0], FA[1], FA[2], t.level, frame).level < t.level) all = false;
  }
  if (!all && was !== null) was.at = clock;
  return all;
}

/** The surface over tile `t`; `family`: each kind of ground's, as it is drawn. */
export function sheetOf(wt: WorldTiles, t: Tile, family: Uint8Array, frame: number, clock: number): Sheet {
  const was = t.sheet;
  if (was !== null && was.seen === STAMP.is) return was;
  if (was !== null && was.said === kindsOf(wt, t, frame, clock) && was.of === FAMILIES.id && was.baking === bakingOf(wt) && !(was.rough && was.tries < 4 && clock - was.at > 0.4 && roundIn(wt, t, frame, was, clock))) {
    was.seen = STAMP.is;
    return was;
  }
  let rough = false;
  const own = kindsOf(wt, t, frame, clock);
  for (let j = 0; j < PAD; j += 1) {
    for (let i = 0; i < PAD; i += 1) {
      const n = j * PAD + i;
      if (i > 0 && j > 0 && i <= TILE && j <= TILE) {
        const k = (j - 1) * TILE + i - 1;
        heights[n] = t.height[k];
        kinds[n] = family[own[k]];
        continue;
      }
      // (Past its edge: the next tile's, over a face's edge too. Not there yet: the coarser one's, and it is asked for.)
      facePoint(t.face, t.a0 + ((i - 1) / STEPS) * t.side, t.b0 + ((j - 1) / STEPS) * t.side, P);
      faceOf(P[0], P[1], P[2]);
      const q = finest(wt, FA[0], FA[1], FA[2], t.level, frame);
      if (q.level < t.level) rough = true;
      const u = Math.min(STEPS, Math.max(0, ((FA[1] - q.a0) / q.side) * STEPS));
      const v = Math.min(STEPS, Math.max(0, ((FA[2] - q.b0) / q.side) * STEPS));
      const a = u >= STEPS ? STEPS - 1 : u | 0;
      const b = v >= STEPS ? STEPS - 1 : v | 0;
      const x = u - a;
      const y = v - b;
      const k = b * TILE + a;
      const H = q.height;
      heights[n] = (H[k] * (1 - x) + H[k + 1] * x) * (1 - y) + (H[k + TILE] * (1 - x) + H[k + TILE + 1] * x) * y;
      kinds[n] = family[kindsOf(wt, q, frame, clock)[k + (x > 0.5 ? 1 : 0) + (y > 0.5 ? TILE : 0)]];
    }
  }
  // (One sample alone among others of another kind is a crumb, not a place: it takes its neighbours'.)
  for (let j = 1; j <= TILE; j += 1) for (let i = 1; i <= TILE; i += 1) {
    const n = j * PAD + i;
    const own = kinds[n];
    const [a, b, c, d] = [kinds[n - 1], kinds[n + 1], kinds[n - PAD], kinds[n + PAD]];
    lone[n] = own !== a && own !== b && own !== c && own !== d ? (a === b || a === c || a === d ? a : b === c || b === d ? b : c) : own;
  }
  for (let j = 1; j <= TILE; j += 1) for (let i = 1; i <= TILE; i += 1) kinds[j * PAD + i] = lone[j * PAD + i];
  const height = was?.height ?? new Float32Array(PLACES * PLACES);
  const pool = was?.pool ?? new Uint8Array(PLACES * PLACES);
  const kind = was?.kind ?? new Uint8Array(PLACES * PLACES);
  // (A sheet of water lies level: its height is the water's, not the shore's with it. Along the rows first, then down.)
  for (let j = 0; j < PAD; j += 1) {
    for (let x = 0; x < PLACES; x += 1) {
      const i = Math.min(STEPS - 1, (x / FINE) | 0);
      const f = x - i * FINE;
      const k = j * PAD + i;
      if (f === FINE) between[j * PLACES + x] = (heights[k + 1] + 4 * heights[k + 2] + (i + 3 < PAD ? heights[k + 3] : heights[k + 2])) / 6;
      else between[j * PLACES + x] = heights[k] * WEIGHTS[f * 4] + heights[k + 1] * WEIGHTS[f * 4 + 1] + heights[k + 2] * WEIGHTS[f * 4 + 2] + heights[k + 3] * WEIGHTS[f * 4 + 3];
    }
  }
  const dense = denser(wt, t, near);
  if (dense) denseKinds(kind, pool, family);
  for (let y = 0; y < PLACES; y += 1) {
    const j = Math.min(STEPS - 1, (y / FINE) | 0);
    const g = y - j * FINE;
    const w0 = g === FINE ? 0 : WEIGHTS[g * 4];
    const w1 = g === FINE ? 1 / 6 : WEIGHTS[g * 4 + 1];
    const w2 = g === FINE ? 4 / 6 : WEIGHTS[g * 4 + 2];
    const w3 = g === FINE ? 1 / 6 : WEIGHTS[g * 4 + 3];
    for (let x = 0; x < PLACES; x += 1) {
      const at = y * PLACES + x;
      const c = j * PLACES + x;
      height[at] = between[c] * w0 + between[c + PLACES] * w1 + between[c + 2 * PLACES] * w2 + between[c + 3 * PLACES] * w3;
      if (dense) continue;
      const i = Math.min(STEPS - 1, (x / FINE) | 0);
      const f = x - i * FINE;
      // (Its kind: where the sixteen samples round it are of one, that one.)
      const n = j * PAD + i;
      const first = kinds[n + PAD + 1];
      let one = true;
      for (let r = 0; r < 4 && one; r += 1) for (let s = 0; s < 4; s += 1) if (kinds[n + r * PAD + s] !== first) { one = false; break; }
      if (one) {
        kind[at] = first;
        pool[at] = WATER[first] * 255;
        continue;
      }
      let best = first;
      let most = 0;
      let wet = 0;
      for (let r = 0; r < 4; r += 1) {
        const wr = r === 0 ? w0 : r === 1 ? w1 : r === 2 ? w2 : w3;
        for (let s = 0; s < 4; s += 1) {
          const ws = f === FINE ? (s === 0 ? 0 : s === 2 ? 4 / 6 : 1 / 6) : WEIGHTS[f * 4 + s];
          const b = kinds[n + r * PAD + s];
          const sum = (votes[b] += wr * ws);
          wet += WATER[b] * wr * ws;
          if (sum > most) {
            most = sum;
            best = b;
          }
        }
      }
      for (let r = 0; r < 4; r += 1) for (let s = 0; s < 4; s += 1) votes[kinds[n + r * PAD + s]] = 0;
      kind[at] = best;
      pool[at] = Math.min(255, Math.round(wet * 255));
    }
  }
  if (COVER.at !== null) COVER.at(wt.world, t, kind);
  let single = kind[0];
  for (let k = 1; k < kind.length && single >= 0; k += 1) if (kind[k] !== single) single = -1;
  const flat = was?.flat ?? new Uint8Array(PLACES * PLACES);
  for (let y = 0; y < PLACES - 1; y += 1) for (let x = 0, k = y * PLACES; x < PLACES - 1; x += 1, k += 1) {
    const b = kind[k];
    flat[k] = b === kind[k + 1] && b === kind[k + PLACES] && b === kind[k + PLACES + 1] ? b : 255;
  }
  const out: Sheet = { height, kind, flat, pool, about: dense ? near.slice() : kinds.slice(), aboutFine: dense ? FINE / 2 : FINE, aboutWide: dense ? DENSE : PAD, said: own, single, of: FAMILIES.id, baking: bakingOf(wt), rough, tries: (was?.tries ?? 0) + 1, at: clock, seen: STAMP.is };
  // (What was cut from the old one is still what is seen: the new cut takes its place evenly, ground-net.ts `goOver`.)
  if (was?.net !== undefined) t.before = was.net;
  t.sheet = out;
  return out;
}

/** Kinds that are water. */
export const WATER = Uint8Array.from({ length: 256 }, (_, b) => (b < BIOMES * 2 && isSea(b % BIOMES) ? 1 : 0));
