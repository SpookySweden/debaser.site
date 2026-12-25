/**
 * LAND WITHOUT WATER (docs/lanes/land-without-water/BRIEF.md): one square of a world on which nothing flows. Nothing has to be grown there: `sample` (planet.ts) gives the height of any place at any fineness by itself, its
 * past and all (past.ts). So a square needs no parent and no order, and whoever makes it makes the same one.
 *
 * This file is the plain way: every sample asked for by itself. What the page uses must come to the same (`dead-fast.ts`).
 */
import { BIOME, type Biome } from '../biome';
import { snoise } from '../noise';
import { PAST, type Past } from '../past';
import { OUT, RELIEF, sample, type World } from '../planet';
import { pock, swell, type Bare } from './dead-pock';
import { LAND } from './finer';
import { DEAD, deadKind, type DeadKind } from './paper-dead';
import { LIFTED, deadPaper } from './paper-dead-card';
import { CORE, EDGE, RADIUS, SIDE, facePoint, type Square, type Three } from './squares';

const N = SIDE * SIDE;
/** Levels up to this one are drawn as a map: their inks go with them. */
export const MAPPED = 3;
/** The finest level made here: under it a square is made out of its parent (`finer.ts`). */
export const FINEST = 8;
/** A height of 1 in metres. */
export const METRES = RELIEF * RADIUS;

/** What a square is made of: its heights (planet.ts's, not lifted yet) and what lies there (paper-dead.ts). */
export type DeadLie = { h: Float64Array; kinds: Uint8Array };

/** Which of the land's own kinds each of them is, from 700 m a sample down: bare ground all of them, and each with an ink of its own in the table (`dead-land.ts` deadLook). */
export const AS: Readonly<Record<DeadKind, number>> = { [DEAD.DUST]: LAND.SOIL, [DEAD.HIGH]: LAND.GRAVEL, [DEAD.FLOOD]: LAND.SCREE, [DEAD.RAY]: LAND.SAND, [DEAD.FROST]: LAND.ICE, [DEAD.ROCK]: LAND.ROCK, [DEAD.GORGE]: LAND.HEATH };

/** WHAT LIES THERE IS DECIDED ONCE, at the map's finest level: a wall is bare rock where the ground at large is steep, seen with that level's samples. (Told by each level's own samples nearly all ground near by would be rock: the finer one looks the steeper it is.) */
export const AT_LARGE = 2 / 4 ** MAPPED / CORE;
/** ...and besides whatever is as steep as loose ground can't lie: a rise of so much to one along (23 degrees). */
export const TOO_STEEP = 0.42;
/** The slope at large over a square finer than the map's (heights a radian), a number a sample: asked for at every eighth sample of the face (fourth on the first level), evenly between. */
export function atLarge(w: World, l: number, f: number, i: number, j: number): Float64Array {
  const side = 2 / 4 ** l, step = side / CORE, G = l === MAPPED + 1 ? 4 : 8, M = Math.ceil((CORE + 2 * EDGE) / G) + 2, from = Math.ceil(EDGE / G) * G, P: Three = [0, 0, 0], at = new Float64Array(M * M), out = new Float64Array(N);
  for (let r = 0; r < M; r += 1) for (let c = 0; c < M; c += 1) { facePoint(f, -1 + i * side + (c * G - from) * step, -1 + j * side + (r * G - from) * step, P); sample(w, P[0], P[1], P[2], AT_LARGE, true); at[r * M + c] = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]); }
  for (let y = 0, k = 0; y < SIDE; y += 1) { const v = (y - EDGE + from) / G, r = Math.floor(v), q = v - r; for (let x = 0; x < SIDE; x += 1, k += 1) { const u = (x - EDGE + from) / G, c = Math.floor(u), p = u - c, o = r * M + c; out[k] = (at[o] * (1 - p) + at[o + 1] * p) * (1 - q) + (at[o + M] * (1 - p) + at[o + M + 1] * p) * q; } }
  return out;
}

/** ...and as today's ground calls it, for whoever asks what lies there (`land-at.ts`). */
export const biomeOf = (kind: number): Biome => (kind === LAND.GRAVEL ? BIOME.UPLAND : kind === LAND.SCREE ? BIOME.MARE : kind === LAND.SAND ? BIOME.RAY : kind === LAND.ICE ? BIOME.FROST : kind === LAND.ROCK || kind === LAND.HEATH ? BIOME.ROCK : BIOME.REGOLITH);

/** What lies at a place whose height, slope (heights a radian) and lava are known. A world without a past (a kept one) has its low plains for floods. `cell`: a sample of the map's (a gorge's floor and a long scarp's wall are told by it, and stay what they were there on the way down). */
export function kindAt(p: Past | undefined, x: number, y: number, z: number, h: number, slope: number, lava: boolean, tear: number, cell = 0): DeadKind {
  const steep = slope * RELIEF;
  if (p !== undefined) return deadKind(p, x, y, z, h, steep, lava, tear, cell);
  return steep > 0.03 ? DEAD.ROCK : h < 0 ? DEAD.FLOOD : h > 0.2 ? DEAD.HIGH : DEAD.DUST;
}

/** Its small craters: as many as its past has; a world whose past isn't told has old ground's. */
export const bareOf = (w: World): Bare => ({ seed: w.past?.seed ?? w.seed, small: w.past?.small ?? 0.3 });

/** A square, a sample at a time. */
export function lieOf(w: World, l: number, f: number, i: number, j: number): DeadLie {
  const side = 2 / 4 ** l, step = side / CORE, broad = l > MAPPED ? atLarge(w, l, f, i, j) : null, P: Three = [0, 0, 0], h = new Float64Array(N), kinds = new Uint8Array(N);
  for (let y = 0, k = 0; y < SIDE; y += 1) for (let x = 0; x < SIDE; x += 1, k += 1) {
    facePoint(f, -1 + i * side + (x - EDGE) * step, -1 + j * side + (y - EDGE) * step, P);
    h[k] = sample(w, P[0], P[1], P[2], step, true);
    const own = Math.sqrt(OUT[1] * OUT[1] + OUT[2] * OUT[2] + OUT[3] * OUT[3]), slope = broad === null || own * RELIEF > TOO_STEEP ? own : broad[k], lava = w.past !== undefined && PAST[4] > 0;
    kinds[k] = kindAt(w.past, P[0], P[1], P[2], h[k], slope, lava, w.past === undefined ? 0 : snoise(w.past.lobes, P[0] * 60, P[1] * 60, P[2] * 60), Math.max(step, AT_LARGE));
  }
  return { h, kinds };
}

/** ...as the drawer takes one. */
export function squareOf(l: number, f: number, i: number, j: number, { h, kinds }: DeadLie, bare: Bare | null = null): Square {
  const high = new Float32Array(N), kind = new Uint8Array(N);
  for (let k = 0; k < N; k += 1) { high[k] = (h[k] + LIFTED) * METRES; kind[k] = AS[kinds[k] as DeadKind]; }
  const S: Square = { l, f, i, j, h: high, kind, wet: new Uint8Array(N), cover: new Uint8Array(N), lines: new Float32Array(0) };
  if (l <= MAPPED) S.paper = deadPaper(kinds);
  if (bare !== null && l > MAPPED) swell(high, bare, l, f, i, j);
  if (bare !== null && l === FINEST) { pock(high, bare, l, f, i, j, 0); S.bare = bare; }
  return S;
}
