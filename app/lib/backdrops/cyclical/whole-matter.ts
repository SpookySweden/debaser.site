import { BODY, MOMENTS, thereOf, type Table } from './whole-points';

/**
 * THE WHOLE ROAD, its matter as both drawers take it (`whole-laws.ts`): the dots of a universe's file (`readTable`) at their four moments, each with how thick matter lies about it then and how hot it is, and the pieces of cloth that hang
 * between them. No point is dealt here: that is the drawers' work, by what the eye sees. Pure.
 */
export type Matter = {
  n: number; side: number; /** From dot to dot, map widths; one step of `dots`, map widths. */ gap: number; step: number; grow: Float32Array; off: readonly [number, number];
  /** How many dots there are; where each began in the lattice (x, y, z, eight bits each); where each is in the lists. */
  count: number; home: Uint32Array; which: Int32Array;
  /** Two words a dot, one moment after another: how far it has gone, x and y; z, how thick (a byte), how hot (a byte). */
  dots: Uint32Array;
  /** Every piece that is all there: x, y, z, and how much of it there is (the body thins out and is never cut). */
  pieces: Uint32Array;
};
/** The squares matter is weighed in: so many each way, over so many map widths. */
const MESH = 256;
const WIDE = 2.56;
/** Where in a piece it is weighed: four places that stand evenly in it. */
const WEIGHED = [[0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]].map(([u, v, w]) => Float32Array.from({ length: 8 }, (_, c) => (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w)));

export function matterOf({ n, side, unit, grow, count, gone, hot, which, off }: Table): Matter {
  const gap = BODY.box / side;
  const begin = (v: number): number => (v + 0.25) * gap - 1;
  const home = new Uint32Array(count);
  const list: number[] = [];
  const ways = Int32Array.from({ length: 8 }, (_, c) => (c & 1) + ((c >> 1) & 1) * side + (c >> 2) * side * side);
  for (let z = 0, i = 0; z < side; z += 1) for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1, i += 1) {
    if (which[i] < 0) continue;
    home[which[i]] = x | (y << 8) | (z << 16);
    if (x === side - 1 || y === side - 1 || z === side - 1) continue;
    const there = Math.round(255 * thereOf(begin(x + 0.5), begin(y + 0.5), begin(z + 0.5)));
    if (there > 5 && ways.every((way) => which[i + way] >= 0)) list.push((x | (y << 8) | (z << 16) | (there << 24)) >>> 0);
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
    for (let i = 0; i < count; i += 1) for (let c = 0; c < 3; c += 1) at[i * 3 + c] = begin((home[i] >>> (c * 8)) & 255) + went[i * 3 + c] / unit;
    mesh.fill(0);
    for (const piece of pieces) {
      const first = (((piece >>> 16) & 255) * side + ((piece >>> 8) & 255)) * side + (piece & 255);
      for (const shares of WEIGHED) {
        let [x, y, z] = [0, 0, 0];
        for (let c = 0; c < 8; c += 1) {
          const o = which[first + ways[c]] * 3;
          x += at[o] * shares[c];
          y += at[o + 1] * shares[c];
          z += at[o + 2] * shares[c];
        }
        const [X, Y, Z] = [(x * sq + MESH / 2) | 0, (y * sq + MESH / 2) | 0, (z * sq + MESH / 2) | 0];
        if (X > 0 && Y > 0 && Z > 0 && X < MESH - 1 && Y < MESH - 1 && Z < MESH - 1) mesh[(Z * MESH + Y) * MESH + X] += piece >>> 24;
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

/** Each square with a quarter of either neighbour along one way, in place. */
function runTogether(mesh: Float32Array, s: number): void {
  const before = new Float32Array(s);
  for (let i = s, j = 0; i < mesh.length - s; i += 1, j = j === s - 1 ? 0 : j + 1) {
    const own = mesh[i];
    mesh[i] = 0.25 * before[j] + 0.5 * own + 0.25 * mesh[i + s];
    before[j] = own;
  }
}
/** What lies at a place, between the eight squares about it. */
function weighed(mesh: Float32Array, x: number, y: number, z: number): number {
  const [X, Y, Z] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  if (X < 0 || Y < 0 || Z < 0 || X > MESH - 2 || Y > MESH - 2 || Z > MESH - 2) return 0;
  const [u, v, w] = [x - X, y - Y, z - Z];
  const o = (Z * MESH + Y) * MESH + X;
  const flat = (p: number): number => (mesh[p] * (1 - u) + mesh[p + 1] * u) * (1 - v) + (mesh[p + MESH] * (1 - u) + mesh[p + MESH + 1] * u) * v;
  return flat(o) * (1 - w) + flat(o + MESH * MESH) * w;
}
