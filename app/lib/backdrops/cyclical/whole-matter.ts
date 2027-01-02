import { Balls } from './whole-blocks';
import { packed, partOf } from './whole-laws';
import { BODY, MOMENTS, type Table } from './whole-points';

/**
 * THE WHOLE ROAD, its matter as both drawers take it (`whole-laws.ts`): the dots of a universe's file (`readTable`) at their four moments, each with how thick matter lies about it then and how hot it is, and the pieces of cloth that hang
 * between them. No point is dealt here: that is the drawers' work, by what the eye sees. Pure.
 */
export type Matter = {
  n: number; side: number; /** From dot to dot, map widths; one step of `dots`, map widths. */ gap: number; step: number; grow: Float32Array; off: readonly [number, number];
  /** How many dots there are; where each began in the lattice (x, y, z: `packed`); where each is in the lists. */
  count: number; home: Uint32Array; which: Int32Array;
  /** Two words a dot, one moment after another: how far it has gone, x and y; z, how thick (a byte), how hot (a byte). */
  dots: Uint32Array;
  /** Every piece whose eight dots are there, x, y, z: round the box, where the file has all of it. (How much of it is shown is the drawers' own: the round cut lies about what one looks at.) */
  pieces: Uint32Array;
  /** Where each bunch of them is (`whole-blocks.ts`). */
  balls: Float32Array;
};
/** The squares matter is weighed in: so many each way, over so many map widths. */
const MESH = 256;
const WIDE = BODY.box;
/** Where in a piece it is weighed: four places that stand evenly in it. */
const WEIGHED = [[0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]].map(([u, v, w]) => Float32Array.from({ length: 8 }, (_, c) => (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w)));

/** A piece's corner `c` of eight is the next dot along x, y, z, by the three bits of `c`. */
const near = (d: number): number => d - WIDE * Math.round(d / WIDE);
/** Pieces lie in the list by blocks of so many each way, for a drawer to leave out whole blocks nobody sees. */
export const BLOCK = 8;
/** (Two million pieces at four moments: so plain loops over plain lists, and not a list made in any of them. It took 19.6 s on a good computer before.) */
export function matterOf({ n, side, unit, grow, count, gone, hot, which, off }: Table): Matter {
  const gap = WIDE / side;
  const home = new Uint32Array(count);
  const all = new Uint32Array(side ** 3);
  let many = 0;
  for (let z = 0, i = 0; z < side; z += 1) for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1, i += 1) if (which[i] >= 0) home[which[i]] = packed(x, y, z);
  // By blocks; and within one, first all whose places are even, then those odd along x, and so on: so each 64 of a whole block are spread over all of it.
  const blocks = Math.ceil(side / BLOCK);
  for (let b = 0; b < blocks ** 3; b += 1) {
    const [bx, by, bz] = [(b % blocks) * BLOCK, (Math.floor(b / blocks) % blocks) * BLOCK, Math.floor(b / blocks ** 2) * BLOCK];
    for (let odd = 0; odd < 8; odd += 1) for (let z = bz + (odd >> 2); z < Math.min(side, bz + BLOCK); z += 2) for (let y = by + ((odd >> 1) & 1); y < Math.min(side, by + BLOCK); y += 2) for (let x = bx + (odd & 1); x < Math.min(side, bx + BLOCK); x += 2) {
      const [x1, y1, z1] = [(x + 1) % side, (y + 1) % side, (z + 1) % side];
      const [row, up, back, both] = [(z * side + y) * side, (z * side + y1) * side, (z1 * side + y) * side, (z1 * side + y1) * side];
      if (which[row + x] < 0 || which[row + x1] < 0 || which[up + x] < 0 || which[up + x1] < 0 || which[back + x] < 0 || which[back + x1] < 0 || which[both + x] < 0 || which[both + x1] < 0) continue;
      all[many] = packed(x, y, z);
      many += 1;
    }
  }
  const pieces = all.slice(0, many);
  const balls = new Balls(pieces, gap);
  const dots = new Uint32Array(count * 2 * MOMENTS);
  const at = new Float32Array(count * 3);
  const mesh = new Float32Array(MESH ** 3);
  const sq = MESH / WIDE;
  const last = MESH - 1;
  // (One piece's matter, lying even, in one square.)
  const even = WEIGHED.length * 255 * (1 / (sq * gap)) ** 3;
  const [dx, dy, dz] = [new Float64Array(8), new Float64Array(8), new Float64Array(8)];
  const corner = new Int32Array(8);
  for (let k = 0; k < MOMENTS; k += 1) {
    const went = gone[k];
    for (let i = 0; i < count; i += 1) {
      const from = home[i];
      for (let c = 0; c < 3; c += 1) at[i * 3 + c] = (partOf(from, c) + 0.25) * gap - 1 + went[i * 3 + c] / unit;
    }
    mesh.fill(0);
    for (let m = 0; m < many; m += 1) {
      const piece = pieces[m];
      const x0 = partOf(piece, 0);
      const y0 = partOf(piece, 1);
      const z0 = partOf(piece, 2);
      const x1 = (x0 + 1) % side;
      const y1 = (y0 + 1) % side;
      const z1 = (z0 + 1) % side;
      for (let c = 0; c < 8; c += 1) corner[c] = which[((c & 4 ? z1 : z0) * side + (c & 2 ? y1 : y0)) * side + (c & 1 ? x1 : x0)] * 3;
      const ox = at[corner[0]];
      const oy = at[corner[0] + 1];
      const oz = at[corner[0] + 2];
      // (Counted from the first of them, round the box: no piece is torn by its seam.)
      for (let c = 0; c < 8; c += 1) {
        const o = corner[c];
        dx[c] = near(at[o] - ox);
        dy[c] = near(at[o + 1] - oy);
        dz[c] = near(at[o + 2] - oz);
      }
      balls.piece(k, m, ox + dx[7] / 2, oy + dy[7] / 2, oz + dz[7] / 2, Math.max(dx[1] * dx[1] + dy[1] * dy[1] + dz[1] * dz[1], dx[2] * dx[2] + dy[2] * dy[2] + dz[2] * dz[2], dx[4] * dx[4] + dy[4] * dy[4] + dz[4] * dz[4], dx[7] * dx[7] + dy[7] * dy[7] + dz[7] * dz[7]));
      for (let p = 0; p < WEIGHED.length; p += 1) {
        const shares = WEIGHED[p];
        let x = 0;
        let y = 0;
        let z = 0;
        for (let c = 0; c < 8; c += 1) {
          x += dx[c] * shares[c];
          y += dy[c] * shares[c];
          z += dz[c] * shares[c];
        }
        mesh[((Math.floor((z + oz) * sq + MESH / 2) & last) * MESH + (Math.floor((y + oy) * sq + MESH / 2) & last)) * MESH + (Math.floor((x + ox) * sq + MESH / 2) & last)] += 255;
      }
    }
    for (const s of [1, MESH, MESH * MESH]) runTogether(mesh, s);
    for (let i = 0; i < count; i += 1) {
      const o = (k * count + i) * 2;
      const thick = Math.max(0, Math.min(255, Math.round((Math.log2(weighed(mesh, at[i * 3] * sq + MESH / 2 - 0.5, at[i * 3 + 1] * sq + MESH / 2 - 0.5, at[i * 3 + 2] * sq + MESH / 2 - 0.5) / even + 1e-6) + 4) * 16)));
      dots[o] = ((went[i * 3] & 65535) | (went[i * 3 + 1] << 16)) >>> 0;
      dots[o + 1] = ((went[i * 3 + 2] & 65535) | (thick << 16) | (Math.min(255, hot[i] * 16) << 24)) >>> 0;
    }
  }
  return { n, side, gap, step: 1 / unit, grow, off, count, home, which, dots, pieces, balls: balls.all };
}

/** Each square with a quarter of either neighbour along one way, in place, round the box. `s`: from one square to the next along it. Whole rows of `s` squares at once, as they lie in the store. */
function runTogether(mesh: Float32Array, s: number): void {
  const [first, before, own] = [new Float32Array(s), new Float32Array(s), new Float32Array(s)];
  for (let from = 0; from < mesh.length; from += s * MESH) {
    for (let j = 0; j < s; j += 1) {
      first[j] = mesh[from + j];
      before[j] = mesh[from + (MESH - 1) * s + j];
    }
    for (let k = 0; k < MESH; k += 1) {
      const row = from + k * s;
      const final = k === MESH - 1;
      for (let j = 0; j < s; j += 1) {
        own[j] = mesh[row + j];
        mesh[row + j] = 0.25 * before[j] + 0.5 * own[j] + 0.25 * (final ? first[j] : mesh[row + s + j]);
        before[j] = own[j];
      }
    }
  }
}
/** What lies at a place, between the eight squares about it. */
function weighed(mesh: Float32Array, x: number, y: number, z: number): number {
  const X = Math.floor(x);
  const Y = Math.floor(y);
  const Z = Math.floor(z);
  const u = x - X;
  const v = y - Y;
  const w = z - Z;
  const last = MESH - 1;
  const x0 = X & last;
  const x1 = (X + 1) & last;
  const near0 = (Z & last) * MESH;
  const near1 = ((Z + 1) & last) * MESH;
  const a = (near0 + (Y & last)) * MESH;
  const b = (near0 + ((Y + 1) & last)) * MESH;
  const c = (near1 + (Y & last)) * MESH;
  const d = (near1 + ((Y + 1) & last)) * MESH;
  const front = (mesh[a + x0] * (1 - u) + mesh[a + x1] * u) * (1 - v) + (mesh[b + x0] * (1 - u) + mesh[b + x1] * u) * v;
  const behind = (mesh[c + x0] * (1 - u) + mesh[c + x1] * u) * (1 - v) + (mesh[d + x0] * (1 - u) + mesh[d + x1] * u) * v;
  return front * (1 - w) + behind * w;
}
