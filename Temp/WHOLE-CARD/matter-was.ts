/* whole-matter.ts as it was on 2 January 2027, plain and slow: matter-same.cjs holds the quick one against it. */
import { packed, partOf } from '../../app/lib/backdrops/cyclical/whole-laws';
import { BODY, MOMENTS, type Table } from '../../app/lib/backdrops/cyclical/whole-points';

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
};
/** The squares matter is weighed in: so many each way, over so many map widths. */
const MESH = 256;
const WIDE = BODY.box;
/** Where in a piece it is weighed: four places that stand evenly in it. */
const WEIGHED = [[0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]].map(([u, v, w]) => Float32Array.from({ length: 8 }, (_, c) => (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w)));

const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7];
const eight = new Int32Array(8);
const near = (d: number): number => d - BODY.box * Math.round(d / BODY.box);
export function matterOf({ n, side, unit, grow, count, gone, hot, which, off }: Table): Matter {
  const gap = BODY.box / side;
  const begin = (v: number): number => (v + 0.25) * gap - 1;
  const home = new Uint32Array(count);
  const list: number[] = [];
  const corner = (x: number, y: number, z: number, c: number): number => which[(((z + (c >> 2)) % side) * side + ((y + ((c >> 1) & 1)) % side)) * side + ((x + (c & 1)) % side)];
  for (let z = 0, i = 0; z < side; z += 1) for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1, i += 1) {
    if (which[i] < 0) continue;
    home[which[i]] = packed(x, y, z);
    if (EIGHT.every((c) => corner(x, y, z, c) >= 0)) list.push(packed(x, y, z));
  }
  const pieces = Uint32Array.from(list);
  const dots = new Uint32Array(count * 2 * MOMENTS);
  const at = new Float32Array(count * 3);
  const mesh = new Float32Array(MESH ** 3);
  const sq = MESH / WIDE;
  // (One piece's matter, lying even, in one square.)
  const even = WEIGHED.length * 255 * (1 / (sq * gap)) ** 3;
  const rows = [1, MESH, MESH * MESH];
  for (let k = 0; k < MOMENTS; k += 1) {
    const went = gone[k];
    for (let i = 0; i < count; i += 1) for (let c = 0; c < 3; c += 1) at[i * 3 + c] = begin(partOf(home[i], c)) + went[i * 3 + c] / unit;
    mesh.fill(0);
    for (const piece of pieces) {
      for (const c of EIGHT) eight[c] = corner(partOf(piece, 0), partOf(piece, 1), partOf(piece, 2), c) * 3;
      for (const shares of WEIGHED) {
        let [x, y, z] = [0, 0, 0];
        for (let c = 0; c < 8; c += 1) {
          const o = eight[c];
          // (Counted from the first of them, round the box: no piece is torn by its seam.)
          x += near(at[o] - at[eight[0]]) * shares[c];
          y += near(at[o + 1] - at[eight[0] + 1]) * shares[c];
          z += near(at[o + 2] - at[eight[0] + 2]) * shares[c];
        }
        const [X, Y, Z] = [x + at[eight[0]], y + at[eight[0] + 1], z + at[eight[0] + 2]].map((v) => Math.floor(v * sq + MESH / 2) & (MESH - 1));
        mesh[(Z * MESH + Y) * MESH + X] += 255;
      }
    }
    for (const s of rows) runTogether(mesh, s);
    for (let i = 0; i < count; i += 1) {
      const o = (k * count + i) * 2;
      const [x, y, z] = [at[i * 3], at[i * 3 + 1], at[i * 3 + 2]];
      const thick = Math.max(0, Math.min(255, Math.round((Math.log2(weighed(mesh, x * sq + MESH / 2 - 0.5, y * sq + MESH / 2 - 0.5, z * sq + MESH / 2 - 0.5) / even + 1e-6) + 4) * 16)));
      dots[o] = ((went[i * 3] & 65535) | (went[i * 3 + 1] << 16)) >>> 0;
      dots[o + 1] = ((went[i * 3 + 2] & 65535) | (thick << 16) | (Math.min(255, hot[i] * 16) << 24)) >>> 0;
    }
  }
  return { n, side, gap, step: 1 / unit, grow, off, count, home, which, dots, pieces };
}

/** Each square with a quarter of either neighbour along one way, in place, round the box. */
const line = new Float32Array(MESH);
function runTogether(mesh: Float32Array, s: number): void {
  for (let i = 0; i < mesh.length; i += 1) {
    if (Math.floor(i / s) % MESH !== 0) continue;
    for (let k = 0; k < MESH; k += 1) line[k] = mesh[i + k * s];
    for (let k = 0; k < MESH; k += 1) mesh[i + k * s] = 0.25 * line[(k + MESH - 1) & (MESH - 1)] + 0.5 * line[k] + 0.25 * line[(k + 1) & (MESH - 1)];
  }
}
/** What lies at a place, between the eight squares about it. */
function weighed(mesh: Float32Array, x: number, y: number, z: number): number {
  const [X, Y, Z] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [x - X, y - Y, z - Z];
  const has = (a: number, b: number, c: number): number => mesh[(((Z + c) & (MESH - 1)) * MESH + ((Y + b) & (MESH - 1))) * MESH + ((X + a) & (MESH - 1))];
  const flat = (c: number): number => (has(0, 0, c) * (1 - u) + has(1, 0, c) * u) * (1 - v) + (has(0, 1, c) * (1 - u) + has(1, 1, c) * u) * v;
  return flat(0) * (1 - w) + flat(1) * w;
}
