/**
 * The ball cut in pieces: three finenesses, each four times finer or more than the one before (WORLD the whole ball as one net, then REGION and
 * COUNTRY pieces), and who has a say at a place. Only where things are: no land is read here.
 * WORLD LADDER: and five more under them, each four times finer (`deep.ts`, `docs/lanes/world-ladder/PIECE.md`).
 */
import { FA, faceOf, facePoint } from '../tiles';
import { smooth } from './grid';

/** Cells along a side of a cube's face in the whole world's net. */
export const NET = 96;
/** Samples along a piece's side; how many more are grown all round it and thrown away; how many of those are kept for its neighbours' and children's sake. */
export const CORE = 128;
export const PAD = 24;
export const EDGE = 16;
/** A piece as it is grown, and as it is kept. */
export const GROWS = CORE + 2 * PAD;
export const KEEPS = CORE + 2 * EDGE;
/** Neighbours are blended over this many samples to either side of their joint. */
export const BAND = 10;
export const NAMES = ['WORLD', 'REGION', 'COUNTRY', 'DISTRICT', 'VALE', 'PARISH', 'FARM', 'FIELD', 'METRE'] as const;
/** COUNTRY, the finest the rain itself makes. Under it lies the world's own fine noise; with `GROWN.deep` the ladder's land, down to `DEEPEST`. */
export const FINEST = 2;
export const DEEPEST = 7;
/** (METRE, 1.5 m a sample, has its name and its place here; its land is another's to make.) */
/** Pieces along a face's side at each fineness. */
export const ACROSS = [1, 4, 16, 64, 256, 1024, 4096, 16384, 65536];
/** A sample's size at each (radians, at a face's middle). */
export const SIZE = ACROSS.map((n, l) => (l === 0 ? 2 / NET : 2 / n / CORE));

/** A piece's name: its fineness, face and place there, in one whole number. REGION and COUNTRY have the small numbers they always had; the ladder's are greater than any int32 and under 2^38 (no bit sums on them). */
const PLACES = 65536;
const OLD = (FINEST + 1) * 6 * 64 * 64;
export const nameOf = (l: number, f: number, i: number, j: number): number => (l <= FINEST ? ((l * 6 + f) * 64 + i) * 64 + j : ((l * 6 + f) * PLACES + i) * PLACES + j);
export const faceIn = (name: number): number => Math.floor(name < OLD ? name / 4096 : name / (PLACES * PLACES)) % 6;
export type Where = { l: number; f: number; i: number; j: number; a0: number; b0: number; side: number };
export function whereIs(name: number): Where {
  const places = name < OLD ? 64 : PLACES;
  const j = name % places;
  const i = Math.floor(name / places) % places;
  const lf = Math.floor(name / (places * places));
  const l = Math.floor(lf / 6);
  const side = 2 / ACROSS[l];
  return { l, f: lf % 6, i, j, a0: -1 + i * side, b0: -1 + j * side, side };
}

/** Each face's outward, right and up. */
const AXES = Array.from({ length: 6 }, (_, f) => {
  const P = new Float64Array(3);
  const at = (a: number, b: number): number[] => {
    facePoint(f, a, b, P);
    return [...P];
  };
  const out = at(0, 0);
  return [out, at(1, 0).map((v, k) => Math.round(v * Math.SQRT2 - out[k])), at(0, 1).map((v, k) => Math.round(v * Math.SQRT2 - out[k]))].flat();
});
/** Where a place lies on a face's own plane, though it be past that face's edge: into `ON`. */
export const ON = new Float64Array(2);
export function onFace(f: number, x: number, y: number, z: number): void {
  const e = AXES[f];
  const d = x * e[0] + y * e[1] + z * e[2];
  ON[0] = (x * e[3] + y * e[4] + z * e[5]) / d;
  ON[1] = (x * e[6] + y * e[7] + z * e[8]) / d;
}

const inRow = (v: number, t: number): number => {
  const i = Math.floor(((v + 1) / 2) * t);
  return i < 0 ? 0 : i >= t ? t - 1 : i;
};
/** The net's cell a place is in; the piece of a fineness it is in. */
export function cellAt(x: number, y: number, z: number): number {
  faceOf(x, y, z);
  return (FA[0] * NET + inRow(FA[2], NET)) * NET + inRow(FA[1], NET);
}
export function pieceAt(l: number, x: number, y: number, z: number): number {
  faceOf(x, y, z);
  return nameOf(l, FA[0], inRow(FA[1], ACROSS[l]), inRow(FA[2], ACROSS[l]));
}

/** Who has a say at a place: up to four pieces, where in each (samples of a KEPT piece), and how much. Read straight after `whoAt`. */
export const WHO = { name: new Float64Array(4), x: new Float64Array(4), y: new Float64Array(4), k: new Float64Array(4) };
const P = new Float64Array(3);
let many = 0;
function ask(l: number, f: number, a: number, b: number, k: number, x: number, y: number, z: number): void {
  if (k <= 0) return;
  facePoint(f, a, b, P);
  faceOf(P[0], P[1], P[2]);
  const g = FA[0];
  const i = inRow(FA[1], ACROSS[l]);
  const j = inRow(FA[2], ACROSS[l]);
  const name = nameOf(l, g, i, j);
  const side = 2 / ACROSS[l];
  onFace(g, x, y, z);
  const u = ((ON[0] + 1 - i * side) / side) * CORE + EDGE;
  const v = ((ON[1] + 1 - j * side) / side) * CORE + EDGE;
  if (name === WHO.name[0] || u < 0 || v < 0 || u > KEEPS - 1 || v > KEEPS - 1) {
    WHO.k[0] += k;
    return;
  }
  WHO.name[many] = name;
  WHO.x[many] = u;
  WHO.y[many] = v;
  WHO.k[many] = k;
  many += 1;
}
/** One piece, but near a joint two, at a corner up to four: how many. Its own piece is the first. */
export function whoAt(l: number, x: number, y: number, z: number): number {
  faceOf(x, y, z);
  const f = FA[0];
  const a = FA[1];
  const b = FA[2];
  const t = ACROSS[l];
  const side = 2 / t;
  const i = inRow(a, t);
  const j = inRow(b, t);
  const u = ((a + 1 - i * side) / side) * CORE;
  const v = ((b + 1 - j * side) / side) * CORE;
  WHO.name[0] = nameOf(l, f, i, j);
  WHO.x[0] = u + EDGE;
  WHO.y[0] = v + EDGE;
  WHO.k[0] = 1;
  many = 1;
  const dx = u < BAND ? -1 : u > CORE - BAND ? 1 : 0;
  const dy = v < BAND ? -1 : v > CORE - BAND ? 1 : 0;
  if (dx === 0 && dy === 0) return 1;
  const inX = dx === 0 ? 1 : smooth(-BAND, BAND, dx < 0 ? u : CORE - u);
  const inY = dy === 0 ? 1 : smooth(-BAND, BAND, dy < 0 ? v : CORE - v);
  WHO.k[0] = inX * inY;
  const step = side * 0.02;
  const pa = dx < 0 ? -1 + i * side - step : -1 + (i + 1) * side + step;
  const pb = dy < 0 ? -1 + j * side - step : -1 + (j + 1) * side + step;
  if (dx !== 0) ask(l, f, pa, b, (1 - inX) * inY, x, y, z);
  if (dy !== 0) ask(l, f, a, pb, inX * (1 - inY), x, y, z);
  if (dx !== 0 && dy !== 0) ask(l, f, pa, pb, (1 - inX) * (1 - inY), x, y, z);
  return many;
}

/** The net read smoothly at a place: its four cells and their shares, read straight after `netAt`. */
export const FOUR = new Int32Array(4);
export const SHARE = new Float64Array(4);
export function netAt(x: number, y: number, z: number): void {
  faceOf(x, y, z);
  const f = FA[0];
  const u = ((FA[1] + 1) / 2) * NET - 0.5;
  const v = ((FA[2] + 1) / 2) * NET - 0.5;
  const i = Math.floor(u);
  const j = Math.floor(v);
  for (let k = 0; k < 4; k += 1) {
    const a = i + (k & 1);
    const b = j + (k >> 1);
    if (a >= 0 && b >= 0 && a < NET && b < NET) FOUR[k] = (f * NET + b) * NET + a;
    else {
      facePoint(f, ((a + 0.5) / NET) * 2 - 1, ((b + 0.5) / NET) * 2 - 1, P);
      FOUR[k] = cellAt(P[0], P[1], P[2]);
    }
    SHARE[k] = ((k & 1) === 1 ? u - i : 1 - u + i) * (k >> 1 === 1 ? v - j : 1 - v + j);
  }
}
export const onNet = (g: ArrayLike<number>): number => g[FOUR[0]] * SHARE[0] + g[FOUR[1]] * SHARE[1] + g[FOUR[2]] * SHARE[2] + g[FOUR[3]] * SHARE[3];
