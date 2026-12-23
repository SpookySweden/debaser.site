/**
 * THE HAND's places: the ground's own level 11 tiles, 16 x 16 places each (a place is one step of the tile, about 390 m on an Earth-sized world), and who
 * lies beside whom, over a cube's edge too. A place is the middle between four samples of its tile, so both sides of a cube's edge see the same places.
 *
 * A tile has four sides: 0 toward +a (x 15), 1 toward -a (x 0), 2 toward +b (y 15), 3 toward -b (y 0). `pos` runs along a side: y on 0 and 1, x on 2 and 3.
 */
import { FA, faceOf, facePoint } from '../tiles';

export const LEVEL = 11;
/** Tiles along a face, places along a tile. */
export const ALONG = 1 << LEVEL;
export const ACROSS = 16;

export const keyOf = (face: number, i: number, j: number): number => face * 4194304 + j * ALONG + i;
export const faceIn = (key: number): number => Math.floor(key / 4194304);
export const iIn = (key: number): number => key % ALONG;
export const jIn = (key: number): number => Math.floor(key / ALONG) % ALONG;

/** What lies over each face's four edges: the face there, the side of it that is met, whether that side runs the other way, and which of the cube's three ways the edge runs (its colour). */
const OVER: { face: number; side: number; back: boolean; colour: number }[] = [];
const P = new Float64Array(3);
for (let face = 0; face < 6; face += 1) {
  for (let side = 0; side < 4; side += 1) {
    const at = (along: number): [number, number, number] => {
      const out = side === 0 || side === 2 ? 1.001 : -1.001;
      facePoint(face, side < 2 ? out : along, side < 2 ? along : out, P);
      faceOf(P[0], P[1], P[2]);
      return [FA[0], FA[1], FA[2]];
    };
    const [f, a, b] = at(0.5);
    const met = Math.abs(a) > Math.abs(b) ? (a > 0 ? 0 : 1) : b > 0 ? 2 : 3;
    const along = met < 2 ? b : a;
    // (The edge runs along the axis that neither face looks along.)
    OVER.push({ face: f, side: met, back: along < 0, colour: 2 + (3 - (face >> 1) - (f >> 1)) });
  }
}

/** The tile beside `key` over `side` (`along`: how many go to a face's side, for a coarser level's): into BESIDE (its key, the side of it that is met, 1 if that side runs the other way, the border's colour). */
export const BESIDE = new Int32Array(4);
export function beside(key: number, side: number, along = ALONG): void {
  const face = faceIn(key);
  const i = iIn(key);
  const j = jIn(key);
  const ni = side === 0 ? i + 1 : side === 1 ? i - 1 : i;
  const nj = side === 2 ? j + 1 : side === 3 ? j - 1 : j;
  if (ni >= 0 && nj >= 0 && ni < along && nj < along) {
    BESIDE[0] = keyOf(face, ni, nj);
    BESIDE[1] = side ^ 1;
    BESIDE[2] = 0;
    BESIDE[3] = side >> 1;
    return;
  }
  const o = OVER[face * 4 + side];
  let far = side < 2 ? j : i;
  if (o.back) far = along - 1 - far;
  const edge = o.side === 0 || o.side === 2 ? along - 1 : 0;
  BESIDE[0] = o.side < 2 ? keyOf(o.face, edge, far) : keyOf(o.face, far, edge);
  BESIDE[1] = o.side;
  BESIDE[2] = o.back ? 1 : 0;
  BESIDE[3] = o.colour;
}

/** A tile laid out flat beside the one a stroke is in: a place (x, y) of it lies at (ox + ax * x + bx * y, oy + ay * x + by * y), counted in places from that tile's first. */
export type Laid = { key: number; far: number; ox: number; oy: number; ax: number; ay: number; bx: number; by: number };

/** Every tile within `far` tiles of `key`, the nearest first, each laid out once. */
export function around(key: number, far: number): Laid[] {
  const out: Laid[] = [{ key, far: 0, ox: 0, oy: 0, ax: 1, ay: 0, bx: 0, by: 1 }];
  const seen = new Set([key]);
  for (let n = 0; n < out.length; n += 1) {
    const t = out[n];
    if (t.far >= far) break;
    for (let side = 0; side < 4; side += 1) {
      beside(t.key, side);
      const other = BESIDE[0];
      if (seen.has(other)) continue;
      seen.add(other);
      const met = BESIDE[1];
      const way = BESIDE[2] === 1 ? -1 : 1;
      // Outward over the side, and along it, as they lie flat.
      const s = side === 0 || side === 2 ? 1 : -1;
      const outX = side < 2 ? s * t.ax : s * t.bx;
      const outY = side < 2 ? s * t.ay : s * t.by;
      const goX = (side < 2 ? t.bx : t.ax) * way;
      const goY = (side < 2 ? t.by : t.ay) * way;
      // The met side's own inward way is our outward one.
      const inward = met === 0 || met === 2 ? -1 : 1;
      const [ax, ay, bx, by] = met < 2 ? [outX * inward, outY * inward, goX, goY] : [goX, goY, outX * inward, outY * inward];
      // Our place at pos 0 of the side, one step out, is its place at the pos that meets it.
      const x0 = side === 0 ? 15 : 0;
      const y0 = side === 2 ? 15 : 0;
      const fromX = t.ox + t.ax * x0 + t.bx * y0 + outX;
      const fromY = t.oy + t.ay * x0 + t.by * y0 + outY;
      const pos = way < 0 ? 15 : 0;
      const [mx, my] = met < 2 ? [met === 0 ? 15 : 0, pos] : [pos, met === 2 ? 15 : 0];
      out.push({ key: other, far: t.far + 1, ox: fromX - ax * mx - bx * my, oy: fromY - ay * mx - by * my, ax, ay, bx, by });
    }
  }
  return out;
}

/** The place a point of the sphere (planet frame) lies in: its tile and where in it, into AT (key, x, y). */
export const AT = new Int32Array(3);
export function placeAt(x: number, y: number, z: number): void {
  faceOf(x, y, z);
  const most = ALONG * ACROSS - 1;
  const i = Math.max(0, Math.min(most, Math.floor(((FA[1] + 1) / 2) * ALONG * ACROSS)));
  const j = Math.max(0, Math.min(most, Math.floor(((FA[2] + 1) / 2) * ALONG * ACROSS)));
  AT[0] = keyOf(FA[0], i >> 4, j >> 4);
  AT[1] = i & 15;
  AT[2] = j & 15;
}

/** Chance: a table of place, step and what for, and the world's own number; never the machine's. */
export function chance(a: number, b: number, c: number): number {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1440670441);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}
