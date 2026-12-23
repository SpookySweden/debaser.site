/**
 * THE COARSER LAND'S RIVERS, as a piece made from it needs them: the whole net's cells, or its parents' samples, each by one number, whichever it is.
 */
import { facePoint } from '../tiles';
import { CORE, EDGE, KEEPS, NET, PAD, SIZE, WHO, cellAt, whereIs, whoAt, type Where } from './ball';
import { DX, DY } from './grid';
import type { Piece, WorldLand } from './pieces';

export type Coarse = {
  /** The place a point is in; the next place down its water (-1: it ends); where a place is (into `to`); its height and its water (radians squared of rain). */
  of(x: number, y: number, z: number): number;
  down(c: number): number;
  at(c: number, to: Float64Array): void;
  h(c: number): number;
  water(c: number): number;
  /** Every place on land in the piece, its margin or a little past it with more than this much water, each once (and some farther off). */
  each(water: number, call: (c: number) => void): void;
};

const K2 = KEEPS * KEEPS;

export function coarseOf(p: Where, world: WorldLand, parents: ReadonlyMap<number, Piece>, names: readonly number[]): Coarse {
  if (p.l === 1) {
    return {
      of: cellAt,
      down: (c) => world.rec[c],
      at: (c, to) => to.set(world.at.subarray(c * 3, c * 3 + 3)),
      h: (c) => world.h[c],
      water: (c) => world.area[c],
      each(water, call) {
        for (let c = 0; c < 6 * NET * NET; c += 1) if (world.area[c] >= water && world.h[c] > 0) call(c);
      },
    };
  }
  const piece = (c: number): Piece => parents.get(Math.floor(c / K2)) as Piece;
  return {
    of(x, y, z) {
      whoAt(p.l - 1, x, y, z);
      return WHO.name[0] * K2 + Math.round(WHO.y[0]) * KEEPS + Math.round(WHO.x[0]);
    },
    down(c) {
      const v = c % K2;
      const d = piece(c).rec[v];
      if (d === 8) return -1;
      const x = (v % KEEPS) + DX[d];
      const y = Math.floor(v / KEEPS) + DY[d];
      return x < 0 || y < 0 || x >= KEEPS || y >= KEEPS ? -1 : c + DX[d] + DY[d] * KEEPS;
    },
    at(c, to) {
      const o = whereIs(Math.floor(c / K2));
      const v = c % K2;
      facePoint(o.f, o.a0 + (((v % KEEPS) - EDGE) / CORE) * o.side, o.b0 + ((Math.floor(v / KEEPS) - EDGE) / CORE) * o.side, to);
    },
    h: (c) => piece(c).h[c % K2],
    water: (c) => piece(c).area[c % K2],
    each(water, call) {
      const reach = (p.side * (PAD + 16)) / CORE;
      for (const name of names) {
        const o = parents.get(name) as Piece;
        // (Its own ground only: what it holds of its neighbours' is theirs to tell. On the same face as the piece, only the rows that run through it.)
        const here = whereIs(name);
        const same = here.f === p.f;
        const row = (v: number, from: number): number => EDGE + Math.max(0, Math.min(CORE, Math.floor(((v - from) / here.side) * CORE)));
        const [x0, x1] = same ? [row(p.a0 - reach, here.a0), row(p.a0 + p.side + reach, here.a0)] : [EDGE, EDGE + CORE];
        const [y0, y1] = same ? [row(p.b0 - reach, here.b0), row(p.b0 + p.side + reach, here.b0)] : [EDGE, EDGE + CORE];
        for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) if (o.area[y * KEEPS + x] >= water && o.h[y * KEEPS + x] > 0) call(name * K2 + y * KEEPS + x);
      }
    },
  };
}
/** The size of a sample of the land before (radians). */
export const sizeBefore = (p: Where): number => SIZE[p.l - 1];
