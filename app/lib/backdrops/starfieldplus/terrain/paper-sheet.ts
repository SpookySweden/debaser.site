/**
 * PAPER LAND: a tile's ground as the sheets are cut from it (kept with the tile). Its samples stand some nine cells apart on the screen, and read straight
 * from one to the next they gave every outline corners, every shadow boxes and every lake square ends. So a smooth surface is laid over them once (a cubic
 * spline over the samples and those just past the tile's edges, FINE places to each), and the kind of ground at each of its places is the one with most
 * say there by the same weights: shores wander, small crumbs of another kind are gone.
 */
import { BIOMES, isSea } from './biome';
import { FA, TILE, faceOf, facePoint, finest, type Tile, type WorldTiles } from './tiles';

const STEPS = TILE - 1;
/** Places to each of a tile's own samples; along a side, the last shared with the next tile. */
export const FINE = 4;
export const PLACES = STEPS * FINE + 1;
const PAD = TILE + 2;

export type Sheet = {
  height: Float32Array;
  kind: Uint8Array;
  /** The one kind it is all over, or -1. */
  single: number;
  /** The parent's surface at the same places (null: none, or not asked for yet). */
  over: Float32Array | null;
  /** Some of the ground past its edges was not there in full: to be laid again, this many times so far, last at this clock. */
  rough: boolean;
  tries: number;
  at: number;
};

/** The spline's four weights at each of the places between two samples. */
const WEIGHTS = Float64Array.from({ length: FINE * 4 }, (_, n) => {
  const x = ((n / 4) | 0) / FINE;
  const y = 1 - x;
  return [(y * y * y) / 6, (3 * x * x * x - 6 * x * x + 4) / 6, (3 * y * y * y - 6 * y * y + 4) / 6, (x * x * x) / 6][n % 4];
});
const P = new Float64Array(3);
const heights = new Float64Array(PAD * PAD);
const kinds = new Uint8Array(PAD * PAD);
const between = new Float64Array(PLACES * PAD);
const votes = new Float64Array(256);

/** The surface over tile `t`; `family`: each kind of ground's, as it is drawn. */
export function sheetOf(wt: WorldTiles, t: Tile, family: Uint8Array, frame: number, clock: number): Sheet {
  const was = t.sheet;
  if (was !== null && !(was.rough && was.tries < 4 && clock - was.at > 0.4)) return was;
  let rough = false;
  for (let j = 0; j < PAD; j += 1) {
    for (let i = 0; i < PAD; i += 1) {
      const n = j * PAD + i;
      if (i > 0 && j > 0 && i <= TILE && j <= TILE) {
        const k = (j - 1) * TILE + i - 1;
        heights[n] = t.height[k];
        kinds[n] = family[t.biome[k]];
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
      kinds[n] = family[q.biome[k + (x > 0.5 ? 1 : 0) + (y > 0.5 ? TILE : 0)]];
    }
  }
  const height = was?.height ?? new Float32Array(PLACES * PLACES);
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
      const i = Math.min(STEPS - 1, (x / FINE) | 0);
      const f = x - i * FINE;
      // (Its kind: where the sixteen samples round it are of one, that one.)
      const n = j * PAD + i;
      const first = kinds[n + PAD + 1];
      let one = true;
      for (let r = 0; r < 4 && one; r += 1) for (let s = 0; s < 4; s += 1) if (kinds[n + r * PAD + s] !== first) { one = false; break; }
      if (one) {
        kind[at] = first;
        continue;
      }
      let best = first;
      let most = 0;
      for (let r = 0; r < 4; r += 1) {
        const wr = r === 0 ? w0 : r === 1 ? w1 : r === 2 ? w2 : w3;
        for (let s = 0; s < 4; s += 1) {
          const ws = f === FINE ? (s === 0 ? 0 : s === 2 ? 4 / 6 : 1 / 6) : WEIGHTS[f * 4 + s];
          const b = kinds[n + r * PAD + s];
          const sum = (votes[b] += wr * ws);
          if (sum > most) {
            most = sum;
            best = b;
          }
        }
      }
      for (let r = 0; r < 4; r += 1) for (let s = 0; s < 4; s += 1) votes[kinds[n + r * PAD + s]] = 0;
      kind[at] = best;
    }
  }
  let single = kind[0];
  for (let k = 1; k < kind.length && single >= 0; k += 1) if (kind[k] !== single) single = -1;
  const out: Sheet = { height, kind, single, over: null, rough, tries: (was?.tries ?? 0) + 1, at: clock };
  t.sheet = out;
  // (What was read off this one is read again.)
  for (const c of t.children) if (c !== null && c.sheet !== null) c.sheet.over = null;
  return out;
}

/** The parent's surface at a tile's places: its own comes in from it. */
export function sheetOver(wt: WorldTiles, t: Tile, family: Uint8Array, frame: number, clock: number): Float32Array {
  const own = t.sheet as Sheet;
  if (own.over !== null) return own.over;
  const H = sheetOf(wt, t.parent as Tile, family, frame, clock).height;
  const out = new Float32Array(PLACES * PLACES);
  const half = (PLACES - 1) / 2;
  const x0 = (t.i & 1) * half;
  const y0 = (t.j & 1) * half;
  for (let y = 0; y < PLACES; y += 1) {
    const j = Math.min(PLACES - 2, y0 + (y >> 1));
    const v = y0 + y / 2 - j;
    for (let x = 0; x < PLACES; x += 1) {
      const i = Math.min(PLACES - 2, x0 + (x >> 1));
      const u = x0 + x / 2 - i;
      const k = j * PLACES + i;
      out[y * PLACES + x] = (H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + PLACES] * (1 - u) + H[k + PLACES + 1] * u) * v;
    }
  }
  own.over = out;
  return out;
}

export const WATER = Uint8Array.from({ length: 256 }, (_, b) => (b < BIOMES * 2 && isSea(b % BIOMES) ? 1 : 0));
