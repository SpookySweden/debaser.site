/**
 * CANYONS IN BEDS (Luke, 2026-12-23: "C": beds in the rock, only where the land is really cut; `docs/lanes/canyons/BRIEF.md`). Rock lies in hard and soft layers. The same climb takes little
 * ground through a hard bed and much through a soft one: so the height of the land is drawn through ONE RISING CURVE, steep where the bed is hard. A curve of the height alone makes no joint,
 * turns no water round and runs level round every hill; and it is asked for at each sample of a tile, never kept in a piece, so a cliff is as sharp as the eye is near.
 *
 * Where: where the rain leaves the rock bare, and only where the land falls broadly. No rain reads it: it is the last word on the height (`ground.ts`).
 */
import { hash32, snoise } from '../noise';
import type { World } from '../planet';
import { READS, RUNS } from './canyon';
import { asRead, clamp, read, smooth } from './grid';
import type { Way } from './way';

/** Its switch (`GROWN.beds`) is in `switch.ts`: what draws the picture reads it there, and loads nothing of this while it is off. */
export { GROWN_BEDS as GROWN } from './switch';

/** One bed's pair: from this height (in the pile) a soft one so thick, a hard one over it so thick, the hard one's share of the climb, and its ink (0 to 3). */
type Bed = { z: number; soft: number; hard: number; tall: number; whole: number; ink: number };
export type Beds = {
  list: readonly Bed[];
  all: number;
  /** For each boundary between two beds: its height, the drawn height there, and the area under the curve up to there. */
  at: Float64Array;
  up: Float64Array;
  sum: Float64Array;
};
/** Pairs in a pile: a great one and a low one by turns. Over the last of them the pile begins again. */
const PAIRS = 6;
const from = (seed: number, k: number, n: number, least: number, more: number): number => least + (more * (hash32(seed, k, n) >>> 0)) / 4294967296;

/** A world's beds, from its seed: few and unequal. `low` false: its great ones alone, the low ones no steeper than the land (what an eye farther off can tell). */
export function makeBeds(seed: number, low = true): Beds {
  const list: Bed[] = [];
  const at = new Float64Array(PAIRS * 2 + 1);
  const up = new Float64Array(PAIRS * 2 + 1);
  const sum = new Float64Array(PAIRS * 2 + 1);
  let z = 0;
  for (let k = 0; k < PAIRS; k += 1) {
    const great = k % 2 === 0;
    const soft = great ? from(seed, k, 21, 0.1, 0.06) : from(seed, k, 21, 0.05, 0.04);
    const hard = great ? from(seed, k, 22, 0.005, 0.003) : from(seed, k, 22, 0.003, 0.002);
    const tall = great ? from(seed, k, 23, 0.72, 0.08) : from(seed, k, 23, 0.42, 0.1);
    const whole = soft + hard;
    list.push({ z, soft, hard, tall, whole, ink: (hash32(seed, k, 24) >>> 0) % 4 });
    // (Within a pair the soft bed below takes most of the way and little of the climb, the hard one over it the rest: its cliff stands on the slope and its top is the next ledge.)
    const n = k * 2;
    at[n + 1] = z + soft;
    up[n + 1] = great || low ? z + (1 - tall) * whole : z + soft;
    at[n + 2] = up[n + 2] = z + whole;
    for (let m = n + 1; m <= n + 2; m += 1) sum[m] = sum[m - 1] + ((up[m] + up[m - 1]) / 2) * (at[m] - at[m - 1]);
    z += whole;
  }
  return { list, all: z, at, up, sum };
}
const made = new WeakMap<World, { all: Beds; great: Beds }>();
export function bedsOf(w: World, low = true): Beds {
  let b = made.get(w);
  if (b === undefined) {
    b = { all: makeBeds(w.seed | 0), great: makeBeds(w.seed | 0, false) };
    made.set(w, b);
  }
  return low ? b.all : b.great;
}

/** Which of its beds a height lies in (of the pile: 2 k the soft one of a pair, 2 k + 1 the hard one), and how many whole piles are under it. */
const IN = { n: 0, k: 0 };
function find(b: Beds, h: number): void {
  IN.n = Math.floor(h / b.all);
  const r = h - IN.n * b.all;
  let k = 0;
  while (k < PAIRS * 2 - 1 && r >= b.at[k + 1]) k += 1;
  IN.k = k;
}
/** The height drawn through the beds: rising everywhere, and never far from the height itself. */
export function upOf(b: Beds, h: number): number {
  find(b, h);
  const { n, k } = IN;
  const r = h - n * b.all;
  return n * b.all + b.up[k] + ((r - b.at[k]) * (b.up[k + 1] - b.up[k])) / (b.at[k + 1] - b.at[k]);
}
/** The area under that curve, less the area under the height itself. */
function areaOf(b: Beds, h: number): number {
  find(b, h);
  const { n, k } = IN;
  const r = h - n * b.all;
  const d = r - b.at[k];
  const steep = (b.up[k + 1] - b.up[k]) / (b.at[k + 1] - b.at[k]);
  const pile = b.sum[PAIRS * 2] - (b.all * b.all) / 2;
  return n * pile + b.sum[k] + d * (b.up[k] + (steep * d) / 2) - (r * r) / 2;
}
/** What the beds add to a height, and by how much they steepen the land there, seen by an eye that takes in the heights within `wide` of it: into `DRAWN`. */
export const DRAWN = new Float64Array(2);
const SHARP = 1e-4;
export function drawn(b: Beds, h: number, wide: number): void {
  const r = wide < SHARP ? SHARP : wide;
  const high = upOf(b, h + r) - (h + r);
  const low = upOf(b, h - r) - (h - r);
  DRAWN[0] = (areaOf(b, h + r) - areaOf(b, h - r)) / (2 * r);
  DRAWN[1] = (high - low) / (2 * r);
}

/** How dry a land must be for its rock to lie bare: all of it under the second, none over the first (a hair under the brief's 0.30: the rain is asked at every eighth sample). And none in hard frost. */
const BARE = [0.285, 0.16];
const FROST = [-14, -4];
/** What the land must rise and fall by within so far of a place (radians) for its beds to come out: from this on (heights: no plain has it, 2 heights a radian over 0.02), and whole from as much as a great cliff climbs. */
const ROUND = 0.0072;
const FALLS = [0.045, 0.088];
/** All beds are tilted by so much up or down (heights), in waves so long. */
const TILT = 0.05;
const WAVE = 1.6;
/** The pile begins so far under the sea's height, and over the sea's height the beds come in so slowly (sooner, and low ground would sink under the sea). */
const UNDER_SEA = 0.06;
const SHORE = 0.3;
/** Green worlds: their beds stand in dry foothills, not in high ranges (the world's own height there). */
const FOOT = [0.42, 0.26];
/** So deeply cut (heights), a place shows its beds wherever it is, a plain or not. */
const WALLS = [0.041, 0.1];

/** How bare the rock lies, 0 to 1, by rain, warmth and how high the world's own land stands there. */
export const bareAt = (w: World, wet: number, heat: number, crest: number): number => smooth(BARE[0], BARE[1], wet) * smooth(FROST[0], FROST[1], heat) * (w.kind === 'desert' ? 1 : smooth(FOOT[0], FOOT[1], crest));

/** What is kept of it with the whole world's land, cell by cell: how bare the rock lies, and how far the beds are tilted. */
export type Rocks = { bare: Float32Array; tilt: Float32Array };
export function rocksOf(w: World, h: Float32Array, crest: Float32Array, wet: Float32Array, heat: Float32Array, at: Float32Array): Rocks {
  const cells = h.length;
  const bare = new Float32Array(cells);
  const tilt = new Float32Array(cells);
  for (let c = 0; c < cells; c += 1) {
    tilt[c] = UNDER_SEA + TILT * clamp(snoise(w.contNoise, at[c * 3] * WAVE + 3.1, at[c * 3 + 1] * WAVE - 8.2, at[c * 3 + 2] * WAVE + 5.5), -1, 1);
    if (h[c] > 0) bare[c] = bareAt(w, wet[c], heat[c], crest[c]);
  }
  return { bare, tilt };
}

/** What a height is seen with more (to either side, heights) where the beds only begin to come out: no low sharp step, but a slope that turns into a wall. */
export const SOFT = 0.1;
/** Every so many samples it is asked how much the land rises and falls round a place. */
const EACH = 2;
/**
 * HOW MUCH OF ITS BEDS EACH SAMPLE OF A FINEST PIECE SHOWS (0 to 1), into a new square; null: none does. `h` its land, `cut` how far that is cut (`canyon.ts`), `way` its water, `s` a sample's size.
 * Rock lies bare, and the land really falls there, or is cut. And the water keeps running down: the curve only ever lowers the land, so where a place would be drawn under the one it drains to, it
 * shows less of its beds, as little as it must. (The lowest first: each knows how the one it runs to is drawn.)
 */
export function shownIn(w: World, h: Float32Array, cut: Float32Array | null, way: Way, s: number, bare: (x: number, y: number) => number, tilt: (x: number, y: number) => number): Float32Array | null {
  const { n, rec, order, count } = way;
  const b = bedsOf(w);
  const R = Math.floor(ROUND / s);
  const M = Math.floor((n - 1) / EACH) + 1;
  const broad = new Float32Array(M * M);
  const shown = new Float32Array(n * n);
  const disc: number[] = [];
  for (let y = -R; y <= R; y += 1) for (let x = -R; x <= R; x += 1) if (x * x + y * y <= R * R && ((x + y) & 1) === 0) disc.push(x, y);
  for (let j = 0; j < M; j += 1) {
    for (let i = 0; i < M; i += 1) {
      const x = i * EACH;
      const y = j * EACH;
      if (bare(x, y) <= 0) continue;
      let low = h[y * n + x];
      let high = low;
      for (let k = 0; k < disc.length; k += 2) {
        const a = x + disc[k];
        const c = y + disc[k + 1];
        if (a < 0 || c < 0 || a >= n || c >= n) continue;
        const v = h[c * n + a];
        if (v < low) low = v;
        else if (v > high) high = v;
      }
      broad[j * M + i] = smooth(FALLS[0], FALLS[1], high - (low < 0 ? 0 : low));
    }
  }
  let any = false;
  for (let c = 0; c < n * n; c += 1) {
    const deep = cut === null ? 0 : cut[c];
    const g = h[c] - deep;
    const x = c % n;
    const y = (c - x) / n;
    const dry = g <= 0 ? 0 : bare(x, y);
    if (dry <= 0) continue;
    shown[c] = dry * (1 - (1 - read(broad, M, x / EACH, y / EACH)) * (1 - smooth(WALLS[0], WALLS[1], deep))) * smooth(0, SHORE, g);
    if (shown[c] > 0) any = true;
  }
  if (!any) return null;
  const drawnAt = new Float32Array(n * n);
  const settle = (): void => {
    for (let k = 0; k < count; k += 1) {
      const c = order[k];
      const g = h[c] - (cut === null ? 0 : cut[c]);
      drawnAt[c] = g;
      if (shown[c] <= 0) continue;
      const x = c % n;
      const z = g + tilt(x, (c - x) / n);
      const at = (much: number): number => {
        drawn(b, z, SOFT * (1 - much));
        return g + much * DRAWN[0];
      };
      const down = rec[c] < 0 ? -1 : drawnAt[rec[c]] + RUNS;
      let to = at(shown[c]);
      if (to < down) {
        // (Between none and what it had: halved eight times.)
        let none = 0;
        let too = shown[c];
        for (let m = 0; m < 8; m += 1) {
          const mid = (none + too) / 2;
          if (at(mid) < down) too = mid;
          else none = mid;
        }
        shown[c] = none;
        to = at(none);
      }
      drawnAt[c] = to;
    }
  };
  settle();
  // (...as the picture reads it, too.)
  const ground = new Float32Array(n * n);
  const share = new Float32Array(n * n);
  asRead(h, cut, ground, n);
  for (let m = 0; m < READS; m += 1) {
    asRead(shown, null, share, n);
    for (let k = 0; k < count; k += 1) {
      const c = order[k];
      drawnAt[c] = ground[c];
      if (share[c] <= 0) continue;
      const x = c % n;
      drawn(b, ground[c] + tilt(x, (c - x) / n), SOFT * (1 - share[c]));
      drawnAt[c] += share[c] * DRAWN[0];
      const j = rec[c];
      if (j < 0 || drawnAt[c] >= drawnAt[j]) continue;
      shown[c] *= 0.5;
      // (A lone sample has little say in what is read there: those beside it give way a little too.)
      if (x > 0 && x < n - 1 && c >= n && c < n * (n - 1)) for (const d of [-1, 1, -n, n]) shown[c + d] *= 0.8;
    }
  }
  settle();
  return shown;
}

/** WHAT ROCK IS AT A HEIGHT, for whoever lays colour on it (`bedAt` in `ground.ts`): the bed's number from below, whether it is a hard one, its ink. */
export type Rock = { bed: number; hard: boolean; ink: number };
export function rockAt(b: Beds, h: number): Rock {
  find(b, h);
  const { n, k } = IN;
  return { bed: n * PAIRS * 2 + k, hard: (k & 1) === 1, ink: b.list[k >> 1].ink };
}
