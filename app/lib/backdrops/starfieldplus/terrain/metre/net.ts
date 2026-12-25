/**
 * METRE (`docs/lanes/metre/METRE.md`): level 8 of the ladder, 1.52 m a sample, 195 m a piece. Here: names and places, and how long a step of a sample is. No land is read.
 * Nothing on the site reads this folder.
 */
import { FA, faceOf, facePoint } from '../tiles';
import { BAND, CORE, DEEPEST, EDGE, KEEPS, ON, WHO, onFace, whoAt, type Where } from '../grown/ball';
import { RADIUS } from '../grown/deep';
import { smooth } from '../grown/grid';

export const METRE = DEEPEST + 1;
/** Pieces along a face's side; samples along it; FIELD's samples along it. */
export const ACROSS8 = 65536;
export const SAMPLES = ACROSS8 * CORE;
export const NODES = SAMPLES / 4;
const PLACES = 65536;
const SIDE = 2 / ACROSS8;
/** A sample at a face's middle (metres). */
export const UNIT = (SIDE / CORE) * RADIUS;

export const metreName = (f: number, i: number, j: number): number => ((METRE * 6 + f) * PLACES + i) * PLACES + j;
export function metreWhere(name: number): Where {
  const j = name % PLACES;
  const i = Math.floor(name / PLACES) % PLACES;
  const lf = Math.floor(name / (PLACES * PLACES));
  return { l: Math.floor(lf / 6), f: lf % 6, i, j, a0: -1 + i * SIDE, b0: -1 + j * SIDE, side: SIDE };
}
const row = (v: number): number => {
  const i = Math.floor(((v + 1) / 2) * ACROSS8);
  return i < 0 ? 0 : i >= ACROSS8 ? ACROSS8 - 1 : i;
};
/** The piece a place (a unit point) is in. */
export function metreAt(x: number, y: number, z: number): number {
  faceOf(x, y, z);
  return metreName(FA[0], row(FA[1]), row(FA[2]));
}

/** Who has a say at a place: as `whoAt` has it on the levels above (up to four; its own piece first). */
export const WHO8 = { name: new Float64Array(4), x: new Float64Array(4), y: new Float64Array(4), k: new Float64Array(4) };
const P = new Float64Array(3);
let many = 0;
function ask(f: number, a: number, b: number, k: number, x: number, y: number, z: number): void {
  if (k <= 0) return;
  facePoint(f, a, b, P);
  const name = metreAt(P[0], P[1], P[2]);
  const o = metreWhere(name);
  onFace(o.f, x, y, z);
  const u = ((ON[0] - o.a0) / SIDE) * CORE + EDGE;
  const v = ((ON[1] - o.b0) / SIDE) * CORE + EDGE;
  if (name === WHO8.name[0] || u < 0 || v < 0 || u > KEEPS - 1 || v > KEEPS - 1) {
    WHO8.k[0] += k;
    return;
  }
  WHO8.name[many] = name;
  WHO8.x[many] = u;
  WHO8.y[many] = v;
  WHO8.k[many] = k;
  many += 1;
}
export function whoIn(x: number, y: number, z: number): number {
  faceOf(x, y, z);
  const f = FA[0];
  const a = FA[1];
  const b = FA[2];
  const i = row(a);
  const j = row(b);
  const u = ((a + 1 - i * SIDE) / SIDE) * CORE;
  const v = ((b + 1 - j * SIDE) / SIDE) * CORE;
  WHO8.name[0] = metreName(f, i, j);
  WHO8.x[0] = u + EDGE;
  WHO8.y[0] = v + EDGE;
  WHO8.k[0] = 1;
  many = 1;
  const dx = u < BAND ? -1 : u > CORE - BAND ? 1 : 0;
  const dy = v < BAND ? -1 : v > CORE - BAND ? 1 : 0;
  if (dx === 0 && dy === 0) return 1;
  const inX = dx === 0 ? 1 : smooth(-BAND, BAND, dx < 0 ? u : CORE - u);
  const inY = dy === 0 ? 1 : smooth(-BAND, BAND, dy < 0 ? v : CORE - v);
  WHO8.k[0] = inX * inY;
  const step = SIDE * 0.02;
  const pa = dx < 0 ? -1 + i * SIDE - step : -1 + (i + 1) * SIDE + step;
  const pb = dy < 0 ? -1 + j * SIDE - step : -1 + (j + 1) * SIDE + step;
  if (dx !== 0) ask(f, pa, b, (1 - inX) * inY, x, y, z);
  if (dy !== 0) ask(f, a, pb, inX * (1 - inY), x, y, z);
  if (dx !== 0 && dy !== 0) ask(f, pa, pb, (1 - inX) * (1 - inY), x, y, z);
  return many;
}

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
const PARENTS = new Map<number, readonly number[]>();
/** The FIELD pieces that must be there first, in a fixed order. */
export function metreParents(name: number): readonly number[] {
  const had = PARENTS.get(name);
  if (had !== undefined) return had;
  const { f, a0, b0 } = metreWhere(name);
  const m = metric(a0 + SIDE / 2, b0 + SIDE / 2);
  // (A little over: samples of FIELD round it that a curve reads.)
  const rx = reachX(m, FAR) + EDGE + 12;
  const ry = reachY(m, FAR) + EDGE + 12;
  const found = new Set<number>();
  const nx = Math.ceil((CORE + 2 * rx) / 32);
  const ny = Math.ceil((CORE + 2 * ry) / 32);
  for (let y = 0; y <= ny; y += 1) for (let x = 0; x <= nx; x += 1) {
    facePoint(f, a0 + ((-rx + ((CORE + 2 * rx) * x) / nx) / CORE) * SIDE, b0 + ((-ry + ((CORE + 2 * ry) * y) / ny) / CORE) * SIDE, P);
    const n = whoAt(DEEPEST, P[0], P[1], P[2]);
    for (let k = 0; k < n; k += 1) found.add(WHO.name[k]);
  }
  const list = [...found].sort((p, q) => p - q);
  if (PARENTS.size > 4000) PARENTS.clear();
  PARENTS.set(name, list);
  return list;
}
