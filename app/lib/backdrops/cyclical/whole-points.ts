/**
 * THE WHOLE (`whole-words.ts`), its matter: a universe's file read, and the points it is drawn with. Made ahead by gravity alone (`Temp/WHOLE-UNIVERSE/make.cjs`): a box two map widths each way, the map's own block of ripples in its
 * middle, run by the same steps as the true map's table. The file has where a million dots of it stand at four moments of the hour, and how hot each has become where streams met. Here every piece of cloth between eight neighbouring dots gives
 * points, more the wider it has been drawn out, each with its even share of the matter: so a hollow keeps its hairs, and a rope is the many pieces that lie over each other there. Pure, and the same in every browser.
 */
export const UNIT = 24000;
export const MOMENTS = 4;
/** A universe's file, read: how far each dot has gone (`unit` to a map width) at each moment, the growth of each, and where each dot of the lattice is in the lists (-1: outside the ball). */
export type Table = { /** Where the body's middle is on the map, from the map's middle (map widths): the knot everything falls to in the end. */ off: readonly [number, number]; n: number; side: number; unit: number; grow: Float32Array; count: number; gone: Int16Array[]; hot: Uint8Array; which: Int32Array };
/** All the points, in an order in which every beginning of it is a fair picture of the whole. `at`: x, y, z at one moment after another, `UNIT` to a map width, from the body's middle; `thick`: how thick matter lies about it then; `share`, `hot`: how much of the matter it is, and how hot. */
export type Points = { off: readonly [number, number]; n: number; count: number; grow: Float32Array; at: Int16Array; thick: Uint8Array; share: Uint8Array; hot: Uint8Array };

/** The box, in map widths; the ball within it that is drawn, by where matter began: out to `full` all of it, thinning to none at `none`, uneven by `waves`. */
export const BODY = { box: 2, reach: 1, full: 0.72, none: 0.94, waves: 0.03 };
const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How much there is of the matter that began there: the body thins out and is never cut. (It has to be gone before 1, `none` and twice `waves` together: there the box ends, and flat.) */
export function thereOf(x: number, y: number, z: number): number {
  const uneven = BODY.waves * (Math.sin(5.1 * x + 1.3) * Math.sin(4.3 * y + 0.4) + Math.sin(4.7 * z + 2.1) * Math.sin(5.6 * x + 0.9));
  const t = clamp((Math.hypot(x, y, z) + uneven - BODY.full) / (BODY.none - BODY.full));
  return 1 - t * t * (3 - 2 * t);
}

/** The same bytes `pack.cjs` writes; null: it is no such file. */
export function readTable(file: ArrayBuffer): Table | null {
  if (file.byteLength < 64) return null;
  const head = new DataView(file);
  if (head.getUint32(0) !== 0x57484f4c || ![1, 2, 3].includes(head.getUint32(4, true)) || head.getUint16(14, true) !== MOMENTS) return null;
  const [n, side, count, unit] = [head.getUint32(8, true), head.getUint16(12, true), head.getUint32(16, true), head.getUint16(20, true)];
  const all = count * (MOMENTS * 3 + 1);
  // (The first files held a ball cut out of the box; since the second it is the whole box, which closes on itself; since the third the lines of its lattice wander: `whole-wander.ts`.)
  const whole = head.getUint32(4, true) >= 2;
  if (count === 0 || file.byteLength !== 64 + all * 2) return null;
  const which = new Int32Array(side ** 3).fill(-1);
  const d = BODY.box / side;
  let found = 0;
  const off = (v: number): number => (v + 0.25) * d - 1;
  for (let z = 0, i = 0; z < side; z += 1) for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1, i += 1) if (whole || Math.hypot(off(x), off(y), off(z)) < BODY.reach + d) which[i] = found++;
  if (found !== count) return null;
  const bytes = new Uint8Array(file, 64);
  let o = 0;
  const next = (): number => {
    const v = bytes[o] | (bytes[o + all] << 8);
    o += 1;
    return (v >>> 1) ^ -(v & 1);
  };
  const gone: Int16Array[] = [];
  const now = new Int16Array(count);
  for (let k = 0; k < MOMENTS; k += 1) {
    const mine = new Int16Array(count * 3);
    for (let c = 0; c < 3; c += 1) {
      const own = (x: number, y: number, z: number): number => {
        if (x < 0 || y < 0 || z < 0) return 0;
        const i = which[(z * side + y) * side + x];
        return i < 0 ? 0 : now[i];
      };
      for (let z = 0, i = 0; z < side; z += 1) for (let y = 0; y < side; y += 1) for (let x = 0; x < side; x += 1, i += 1) {
        const at = which[i];
        if (at >= 0) now[at] = next() + Math.round((own(x - 1, y, z) + own(x, y - 1, z) + own(x, y, z - 1)) / 3);
      }
      for (let i = 0; i < count; i += 1) mine[i * 3 + c] = now[i] + (k === 0 ? 0 : gone[k - 1][i * 3 + c]);
    }
    gone.push(mine);
  }
  const hot = new Uint8Array(count);
  for (let i = 0, was = 0; i < count; i += 1) hot[i] = was += next();
  return { off: [head.getFloat32(40, true), head.getFloat32(44, true)], n, side, unit, grow: Float32Array.from({ length: MOMENTS }, (_, k) => head.getFloat32(24 + k * 4, true)), count, gone, hot, which };
}

/** `stroke`: a piece of cloth this wide (map widths) is one point, a wider one more, to `most`; of those drawn together to much less only so many are laid (`least`), each for the ones left out too. `full`: so many pieces' matter is the most one point can stand for. */
export const STREW = { stroke: 0.0155, more: 1.35, most: 4, least: 0.3, full: 3.4 };
/** How many squares each way matter is weighed in. */
const MESH = 256;
/** The thickness as a byte: eight steps to a doubling, from a sixteenth of the even on. */
export const thickOf = (byte: number): number => 2 ** (byte / 16 - 4);

function dice(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function strew({ off, n, side, unit, grow, gone, hot, which }: Table): Points {
  const d = BODY.box / side;
  const last = gone[MOMENTS - 1];
  const corner = new Int32Array(8);
  const begin = (v: number): number => (v + 0.25) * d - 1;
  /** The eight dots a piece hangs by; false: it isn't all in the ball. */
  const hangs = (x: number, y: number, z: number): boolean => {
    for (let c = 0; c < 8; c += 1) {
      const [X, Y, Z] = [x + (c & 1), y + ((c >> 1) & 1), z + (c >> 2)];
      if (X >= side || Y >= side || Z >= side) return false;
      corner[c] = which[(Z * side + Y) * side + X];
      if (corner[c] < 0) return false;
    }
    return true;
  };
  /** How many points a piece gives: by the longest of its ways across in the end, so they are the same ones all hour. */
  const many = (): number => {
    let long = 0;
    for (const c of [1, 2, 4, 7]) {
      const [a, b] = [corner[0] * 3, corner[c] * 3];
      long = Math.max(long, Math.hypot((last[b] - last[a]) / unit + (c & 1 ? d : 0), (last[b + 1] - last[a + 1]) / unit + (c & 2 ? d : 0), (last[b + 2] - last[a + 2]) / unit + (c & 4 ? d : 0)));
    }
    return Math.max(STREW.least, Math.min(STREW.most, (long / STREW.stroke) ** STREW.more));
  };
  const mark = (x: number, y: number, z: number): number => {
    let v = Math.imul(x * 73856093 ^ y * 19349663 ^ z * 83492791 ^ n, 0x5bd1e995);
    v = Math.imul(v ^ (v >>> 15), 0x85ebca6b);
    return ((v ^ (v >>> 13)) >>> 0) / 4294967296;
  };
  /** `share`: how much of a piece's matter each of its points stands for. */
  const each = (act: (x: number, y: number, z: number, share: number, points: number) => void): void => {
    for (let z = 0; z < side - 1; z += 1) for (let y = 0; y < side - 1; y += 1) for (let x = 0; x < side - 1; x += 1) {
      const there = thereOf(begin(x + 0.5), begin(y + 0.5), begin(z + 0.5));
      if (there <= 0.02 || !hangs(x, y, z)) continue;
      const wants = many();
      // (A part of a point is a point for some of them, and by the piece's own number, so they are the same ones whenever it is asked.)
      const points = Math.floor(wants + mark(x, y, z));
      if (points > 0) act(x, y, z, there / wants, points);
    }
  };
  let count = 0;
  each((x, y, z, part, points) => void (count += points));
  const at = new Int16Array(count * 3 * MOMENTS);
  const share = new Uint8Array(count);
  const warm = new Uint8Array(count);
  // (Dealt out over the list by a step that has nothing in common with its length: so its beginning is a fair picture of it all.)
  let step = Math.floor(count * 0.6180339887) | 1;
  const common = (a: number, b: number): number => (b === 0 ? a : common(b, a % b));
  while (common(step, count) !== 1) step += 2;
  let to = 0;
  const random = dice(n * 7919 + 17);
  each((x, y, z, part, points) => {
    for (let s = 0; s < points; s += 1) {
      const [u, v, w] = [random(), random(), random()];
      to = (to + step) % count;
      share[to] = Math.max(1, Math.min(255, Math.round((part / STREW.full) * 255)));
      let heat = 0;
      for (let c = 0; c < 8; c += 1) {
        const by = (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v) * (c & 4 ? w : 1 - w);
        heat += hot[corner[c]] * by;
        for (let k = 0; k < MOMENTS; k += 1) for (let q = 0; q < 3; q += 1) sums[k * 3 + q] += gone[k][corner[c] * 3 + q] * by;
      }
      warm[to] = Math.round(heat * 16);
      const from = [begin(x + u), begin(y + v), begin(z + w)];
      for (let k = 0; k < MOMENTS; k += 1) for (let q = 0; q < 3; q += 1) {
        at[(k * count + to) * 3 + q] = Math.max(-32767, Math.min(32767, Math.round((from[q] + sums[k * 3 + q] / unit) * UNIT)));
        sums[k * 3 + q] = 0;
      }
    }
  });
  // How thick matter lies about each point, moment by moment.
  const thick = new Uint8Array(count * MOMENTS);
  const mesh = new Float32Array(MESH ** 3);
  const square = (v: number): number => Math.max(1, Math.min(MESH - 2, Math.floor((v / UNIT + 1.28) * (MESH / 2.56))));
  // (One dot of the lattice, in even matter, is so much in one square.)
  const even = ((255 / STREW.full) * (side / BODY.box) ** 3 * (2.56 / MESH) ** 3);
  for (let k = 0; k < MOMENTS; k += 1) {
    mesh.fill(0);
    for (let i = 0, o = k * count * 3; i < count; i += 1, o += 3) mesh[(square(at[o + 2]) * MESH + square(at[o + 1])) * MESH + square(at[o])] += share[i] / even;
    for (const s of [1, MESH, MESH * MESH]) {
      let was = 0;
      // (In place, along each way: what was there before is kept for the next.)
      if (s === 1) for (let i = 1; i < mesh.length - 1; i += 1) [was, mesh[i]] = [mesh[i], 0.25 * was + 0.5 * mesh[i] + 0.25 * mesh[i + 1]];
      else {
        const before = new Float32Array(s);
        for (let i = s; i < mesh.length - s; i += 1) {
          const j = i % s;
          const own = mesh[i];
          mesh[i] = 0.25 * before[j] + 0.5 * own + 0.25 * mesh[i + s];
          before[j] = own;
        }
      }
    }
    for (let i = 0, o = k * count * 3; i < count; i += 1, o += 3) thick[k * count + i] = Math.max(0, Math.min(255, Math.round((Math.log2(mesh[(square(at[o + 2]) * MESH + square(at[o + 1])) * MESH + square(at[o])] + 1e-6) + 4) * 16)));
  }
  return { off, n, count, grow, at, thick, share, hot: warm };
}
const sums = new Float64Array(MOMENTS * 3);

/** Where a growth lies among the moments: 0 at the first, 3 at the last (before the first: under 0, from where all began). */
export function momentOf(grow: Float32Array, g: number): number {
  if (g <= grow[0]) return g / grow[0] - 1;
  let k = 1;
  while (k < MOMENTS - 1 && g > grow[k]) k += 1;
  return Math.min(MOMENTS - 1, k - 1 + (g - grow[k - 1]) / (grow[k] - grow[k - 1]));
}
