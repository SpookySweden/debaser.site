/**
 * METRE (`docs/lanes/metre/METRE.md`): level 8 of the ladder, 1.52 m a sample, 195 m a piece. Names and places are the ladder's own (`grown/ball.ts`, level 8). Here: how long a step of a sample is, and what a piece reads. No land is read.
 * Nothing on the site reads this folder.
 */
import { FA, faceOf, facePoint } from '../tiles';
import { ACROSS, CORE, DEEPEST, EDGE, KEEPS, ON, SIZE, WHO, onFace, whereIs, whoAt } from '../grown/ball';
import { RADIUS } from '../grown/deep';

export const METRE = DEEPEST + 1; /* REAL E10 */
/** Samples along a face's side; FIELD's samples along it. */
export const SAMPLES = ACROSS[METRE] * CORE;
export const NODES = SAMPLES / 4;
/** A sample at a face's middle (metres). */
export const UNIT = SIZE[METRE] * RADIUS;
const P = new Float64Array(3);

/**
 * How samples lie at (a, b) of a face. A step of (dx, dy) of this level's samples is (`along` dx + `skew` dy, `over` dy) metres on two square ways, the first along the face's own a:
 * so it is sqrt(ee dx dx + 2 ff dx dy + gg dy dy) metres long.
 */
export type Metric = { ee: number; ff: number; gg: number; along: number; skew: number; over: number };
export const newMetric = (): Metric => ({ ee: 0, ff: 0, gg: 0, along: 0, skew: 0, over: 0 });
export function metric(a: number, b: number, into: Metric = newMetric()): Metric {
  const m = 1 + a * a + b * b;
  const k = (UNIT * UNIT) / (m * m);
  into.ee = k * (1 + b * b);
  into.gg = k * (1 + a * a);
  into.ff = -k * a * b;
  into.along = Math.sqrt(into.ee);
  into.skew = into.ff / into.along;
  into.over = Math.sqrt(into.gg - into.skew * into.skew);
  return into;
}
/** Metres on those two square ways, as samples: into `TO`. */
export const TO = new Float64Array(2);
export function toSamples(m: Metric, east: number, north: number): void {
  TO[1] = north / m.over;
  TO[0] = (east - m.skew * TO[1]) / m.along;
}
/** How many samples aside, along a and along b, a circle of so many metres reaches. */
export const reachX = (m: Metric, metres: number): number => (metres * Math.sqrt(m.gg)) / (m.along * m.over);
export const reachY = (m: Metric, metres: number): number => metres / m.over;

/** What a piece may read lies within so many metres of what it keeps: a stone's way there twice, and a river's bends. */
export const FAR = 300;
/** So many nodes (FIELD's samples) round what a piece keeps are asked for all they are: a tree's shade, twice; the samples grown all round. */
export const RIM = 8;
/** The land a piece reads on one face: `box` what it keeps there (nodes: first and last along a, along b), and the square of nodes FAR round that. */
export type Round = { g: number; box: readonly [number, number, number, number]; i0: number; j0: number; w: number; t: number; /** So many nodes from its rim on nothing but heights is asked. */ inner: number };
const M = newMetric();
function round(g: number, box: readonly [number, number, number, number]): Round {
  metric(((box[0] + box[2]) / 2 / NODES) * 2 - 1, ((box[1] + box[3]) / 2 / NODES) * 2 - 1, M);
  const mx = Math.ceil(reachX(M, FAR - 8) / 4);
  const my = Math.ceil(reachY(M, FAR - 8) / 4);
  return { g, box, i0: box[0] - mx, j0: box[1] - my, w: box[2] - box[0] + 2 * mx + 1, t: box[3] - box[1] + 2 * my + 1, inner: Math.min(mx, my) - RIM - 4 };
}
/** Its own face first, then those beyond the cube's edges that lie so near. */
export function roundOf(name: number): Round[] {
  const { f, i, j } = whereIs(name);
  const e = EDGE / 4;
  const own = round(f, [i * 32 - e, j * 32 - e, i * 32 + 32 + e, j * 32 + 32 + e]);
  const out = [own];
  const [x0, y0] = own.box;
  const wide = KEEPS / 4;
  for (const [a, b, past] of [[-1, 0, own.i0 < 0], [1, 0, own.i0 + own.w > NODES], [0, -1, own.j0 < 0], [0, 1, own.j0 + own.t > NODES]] as const) {
    if (!past) continue;
    // (The face beyond that edge: the one a point just past it is on.)
    facePoint(f, a === 0 ? ((x0 + wide / 2) / NODES) * 2 - 1 : a * 1.001, b === 0 ? ((y0 + wide / 2) / NODES) * 2 - 1 : b * 1.001, P);
    faceOf(P[0], P[1], P[2]);
    const g = FA[0];
    if (g === f || out.some((o) => o.g === g)) continue;
    const box: [number, number, number, number] = [1e9, 1e9, -1e9, -1e9];
    for (let y = 0; y <= 4; y += 1) for (let x = 0; x <= 4; x += 1) {
      facePoint(f, ((x0 + (wide * x) / 4) / NODES) * 2 - 1, ((y0 + (wide * y) / 4) / NODES) * 2 - 1, P);
      onFace(g, P[0], P[1], P[2]);
      const u = ((ON[0] + 1) / 2) * NODES;
      const v = ((ON[1] + 1) / 2) * NODES;
      box[0] = Math.min(box[0], Math.floor(u) - 1);
      box[1] = Math.min(box[1], Math.floor(v) - 1);
      box[2] = Math.max(box[2], Math.ceil(u) + 1);
      box[3] = Math.max(box[3], Math.ceil(v) + 1);
    }
    out.push(round(g, box));
  }
  return out;
}
const PARENTS = new Map<number, readonly number[]>();
/** The FIELD pieces that must be there first, in a fixed order. */
export function metreParents(name: number): readonly number[] {
  const had = PARENTS.get(name);
  if (had !== undefined) return had;
  const found = new Set<number>();
  for (const r of roundOf(name)) {
    // (Two nodes over: what a curve reads. A step is under a joint's band, so none is stepped over.)
    const nx = Math.ceil((r.w + 3) / 8);
    const ny = Math.ceil((r.t + 3) / 8);
    for (let y = 0; y <= ny; y += 1) for (let x = 0; x <= nx; x += 1) {
      facePoint(r.g, ((r.i0 - 2 + ((r.w + 3) * x) / nx) / NODES) * 2 - 1, ((r.j0 - 2 + ((r.t + 3) * y) / ny) / NODES) * 2 - 1, P);
      const n = whoAt(DEEPEST, P[0], P[1], P[2]);
      for (let k = 0; k < n; k += 1) found.add(WHO.name[k]);
    }
  }
  const list = [...found].sort((p, q) => p - q);
  if (PARENTS.size > 4000) PARENTS.clear();
  PARENTS.set(name, list);
  return list;
}
