import { growthAt } from './cycle';
import { GENTLE } from './rails';
import { gathered, liesLent } from './web-gather';
import { FINE, type Gathered } from './web-hull';
import { LIFE } from './web-life';
import { ease, LATTICES, MIDDLE, SIDE, sizeOf, type Lattice, type Ripples } from './web-ripples';

/**
 * THE WEB IN DEPTH, its cloth: where every piece of it is at a minute of the hour, and `carry`, which says it for any piece. Pure: the same
 * ripples, centre and minute give the same places.
 */

/** Of the way past its thread a dot still goes: a knot has a body. From far; and in the room, which is the block's own lattice (it hands over to the coarser one at its faces, so nothing steps). */
export const KEEP = { far: 0.12, room: 0.2 };
/**
 * HOW FAR THIS WEB GATHERS against the gentle map: twice as far. One number for the whole web, near and far. (At 1, the map's own, its galaxies lie 3 cells from the nearest thread and not 5; but the great ropes are not
 * there: tried on 25 December, `docs/lanes/one-more-roll/FEEDBACK.md`, 09:23Z.)
 */
export const GROW = 2;
/** How far places have moved at a minute: the gentle map's own law (`movesAt` in `rails.ts`), `grow` times; for every cycle, those before `GENTLE_FROM` too. */
export const movesAt = (minute: number, grow = GROW): number => grow * GENTLE.share * (GENTLE.open + (1 - GENTLE.open) * growthAt(minute / 60));

/** THE CENTRE: nothing tells it before `from`; then a mass gathers there, a part of it by `seen`, all of it by `full` (minutes). `mass`, `soft`, `wide` in map widths. */
export const CENTRE = { from: 20, seen: 27, part: 0.1, full: 36, mass: 0.0025, soft: 0.05, wide: 0.08, /** No nearer the block than this: it lies far outside all that can be seen. */ off: 0.38, /** And no farther from its middle: the block lies inside the shape, off its middle. */ within: 0.84 };
export type Centre = { /** Where its mass begins in the cloth. */ from: readonly [number, number, number]; /** Where the knot stands. */ place: readonly [number, number, number]; /** The shape's middle: some way from here to the map's own block, so that both lie well within it, and the centre not dead in the middle, where it would give itself away. */ middle: readonly [number, number, number] };
/** How far from the centre to the block's middle the shape's own middle lies. */
const BETWEEN = 0.36;
const middleOf = (place: readonly [number, number, number]): [number, number, number] => [0, 1, 2].map((q) => place[q] + BETWEEN * nearest(MIDDLE[q] - place[q])) as [number, number, number];
export function strengthAt(minute: number): number {
  if (minute <= CENTRE.from) return 0;
  if (minute <= CENTRE.seen) return ((minute - CENTRE.from) / (CENTRE.seen - CENTRE.from)) * CENTRE.part;
  return Math.min(1, CENTRE.part + ((minute - CENTRE.seen) / (CENTRE.full - CENTRE.seen)) * (1 - CENTRE.part));
}

/** The shortest way round the box. */
export const nearest = (d: number): number => d - SIDE * Math.round(d / SIDE);

/** The cloth at one minute. */
export type Cloth = { minute: number; at: readonly [Gathered, Gathered] };

/** One lattice gathered; the centre's mass goes in before the cloth folds, so that the threads themselves turn to it. */
export function gatherLattice(ripples: Ripples, k: number, minute: number, centre: Centre | null, lent = false): Gathered {
  const l = LATTICES[k];
  const by = (movesAt(minute) * ripples.amp) / (l.cell * l.cell);
  const strength = centre === null ? 0 : strengthAt(minute);
  // (The block's lattice lies too far from the centre to feel it: `off`, `wide`.)
  if (centre === null || strength === 0 || l.name === 'C') return gathered(ripples.at[k], by, l, l.name === 'C' ? KEEP.room : KEEP.far, null, lent);
  const M = (CENTRE.mass * strength) / (l.cell * l.cell);
  const [nx, ny, nz] = l.dim;
  const soft = CENTRE.soft * CENTRE.soft;
  // (Each way's own distance², and its share of how the pull dies away.)
  const ways = [0, 1, 2].map((q) => Float64Array.from({ length: l.dim[q] }, (_, i) => {
    const d = nearest(l.from[q] + i * l.cell - centre.from[q]);
    return d * d;
  }));
  const [DX, DY, DZ] = ways;
  const [EX, EY, EZ] = ways.map((way) => way.map((v) => Math.exp(-v / CENTRE.wide)));
  const add = (T: Float32Array): void => {
    for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) {
      const far = DZ[z] + DY[y];
      if (far >= 0.6) {
        i += nx;
        continue;
      }
      const much = M * EZ[z] * EY[y];
      for (let x = 0; x < nx; x += 1, i += 1) {
        const q = far + DX[x];
        if (q < 0.6) T[i] += (much * EX[x]) / Math.sqrt(q + soft);
      }
    }
  };
  return gathered(ripples.at[k], by, l, KEEP.far, add, lent);
}
/** `lent`: good only until the next is asked for (`gathered`). */
export function clothAt(ripples: Ripples, minute: number, centre: Centre | null, lent = false): Cloth {
  const at = [0, 1].map((k) => gatherLattice(ripples, k, minute, centre, lent)) as [Gathered, Gathered];
  handOver(1, at[0], at[1]);
  live(at, minute);
  return { minute, at };
}

/** All of the cloth goes through its life (`web-life.ts`), which is nothing yet. */
function live(at: readonly Gathered[], minute: number): void {
  const life = LIFE.at;
  if (life === null) return;
  const out = new Float64Array(4);
  at.forEach((g, k) => {
    const l = LATTICES[k];
    const lit = new Uint8Array(sizeOf(l));
    for (let z = 0, i = 0; z < l.dim[2]; z += 1) for (let y = 0; y < l.dim[1]; y += 1) for (let x = 0; x < l.dim[0]; x += 1, i += 1) {
      const began = [l.from[0] + x * l.cell, l.from[1] + y * l.cell, l.from[2] + z * l.cell];
      const to = l.cell / FINE;
      for (let q = 0; q < 3; q += 1) out[q] = began[q] + g.off[i * 3 + q] * to;
      out[3] = 1;
      life(out[0], out[1], out[2], minute, out);
      for (let q = 0; q < 3; q += 1) {
        const off = nearest(out[q] - began[q]) / to;
        g.off[i * 3 + q] = Math.max(-32768, Math.min(32767, Math.round(off)));
        g.far = Math.max(g.far, Math.abs(off) / FINE);
      }
      lit[i] = Math.round(255 * Math.max(0, Math.min(1, out[3])));
    }
    g.lit = lit;
  });
}

/** How much a lattice says of a piece of cloth: all of it inside, less and less to its faces, where the coarser one takes over. */
export function heldOf(l: Lattice, x: number, y: number, z: number): number {
  if (l.edge === 0) return 1;
  let least = Infinity;
  for (let q = 0; q < 3; q += 1) {
    const v = q === 0 ? x : q === 1 ? y : z;
    least = Math.min(least, v - l.from[q], l.from[q] + l.dim[q] * l.cell - v);
  }
  return ease(least / l.edge);
}
const fold = (v: number, n: number): number => ((v % n) + n) % n;
/** A lattice's own word on the piece at a place: how far it has gone (map widths), what it gave up, and how much of its light there is, into `out`. */
function read(l: Lattice, { off, hot, lit }: Gathered, x: number, y: number, z: number, out: Float64Array): void {
  const [nx, ny, nz] = l.dim;
  const u = (x - l.from[0]) / l.cell;
  const v = (y - l.from[1]) / l.cell;
  const w = (z - l.from[2]) / l.cell;
  const [a, b, c] = [Math.floor(u), Math.floor(v), Math.floor(w)];
  const [fu, fv, fw] = [u - a, v - b, w - c];
  out[0] = out[1] = out[2] = out[3] = 0;
  let light = 0;
  for (let q = 0; q < 8; q += 1) {
    const part = (q & 1 ? fu : 1 - fu) * ((q >> 1) & 1 ? fv : 1 - fv) * (q >> 2 ? fw : 1 - fw);
    if (part === 0) continue;
    const i = (fold(c + (q >> 2), nz) * ny + fold(b + ((q >> 1) & 1), ny)) * nx + fold(a + (q & 1), nx);
    out[0] += part * off[i * 3];
    out[1] += part * off[i * 3 + 1];
    out[2] += part * off[i * 3 + 2];
    out[3] += part * hot[i];
    light += part * (lit === undefined ? 1 : lit[i] / 255);
  }
  const by = l.cell / FINE;
  for (let q = 0; q < 4; q += 1) out[q] *= by;
  if (out.length > 4) out[4] = light;
}
/** A lattice inside another says less and less to its faces, where it says what the coarser one does: so a thread runs from one into the other. */
function handOver(k: number, coarse: Gathered, fine: Gathered): void {
  const l = LATTICES[k];
  const [nx, ny, nz] = l.dim;
  const wide = l.edge / l.cell;
  const { off, hot } = fine;
  const out = new Float64Array(4);
  const by = FINE / l.cell;
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) {
    const row = Math.min(z, nz - z, y, ny - y);
    for (let x = 0; x < nx; x += 1, i += 1) {
      const least = Math.min(row, x, nx - x);
      if (least >= wide) {
        // (On to the row's other end.)
        const on = nx - 2 * Math.ceil(wide);
        if (x === Math.ceil(wide) && on > 1) {
          x += on - 1;
          i += on - 1;
        }
        continue;
      }
      const own = ease(least / wide);
      read(LATTICES[k - 1], coarse, l.from[0] + x * l.cell, l.from[1] + y * l.cell, l.from[2] + z * l.cell, out);
      for (let q = 0; q < 3; q += 1) off[i * 3 + q] = Math.round(off[i * 3 + q] * own + out[q] * by * (1 - own));
      hot[i] = Math.min(65535, Math.round(hot[i] * own + out[3] * by * (1 - own)));
    }
  }
}
const inside = (l: Lattice, x: number, y: number, z: number): boolean => x >= l.from[0] && y >= l.from[1] && z >= l.from[2] && x <= l.from[0] + (l.dim[0] - 1) * l.cell && y <= l.from[1] + (l.dim[1] - 1) * l.cell && z <= l.from[2] + (l.dim[2] - 1) * l.cell;
/**
 * CARRY: how far the piece of cloth that began at (x, y, z) has gone by now, and what it gave up, into `out` (map widths, four; a fifth, if there is room for it: how much of its light there is): out of the finest
 * lattice that holds it. The box goes round, so any place may be asked for; one side of the box and the other are the same place. What comes back is
 * UNFOLDED: the block goes round by itself where the box about it does not, so a piece that leaves the block's face goes on into the box and does not come in at the other side.
 */
export function movedBy(cloth: Cloth, x: number, y: number, z: number, out: Float64Array): Float64Array {
  const X = MIDDLE[0] + nearest(x - MIDDLE[0]);
  const Y = MIDDLE[1] + nearest(y - MIDDLE[1]);
  const Z = MIDDLE[2] + nearest(z - MIDDLE[2]);
  const k = inside(LATTICES[1], X, Y, Z) ? 1 : 0;
  read(LATTICES[k], cloth.at[k], X, Y, Z, out);
  return out;
}
const CARRIED = new Float64Array(4);
/** Where the piece of cloth that began at `q` is, between two moments of the cloth (`minute` in or between theirs). */
export function carry(q: readonly [number, number, number], minute: number, before: Cloth, after: Cloth = before): [number, number, number] {
  const span = after.minute - before.minute;
  const t = span === 0 ? 0 : Math.max(0, Math.min(1, (minute - before.minute) / span));
  const out: [number, number, number] = [q[0], q[1], q[2]];
  for (const [cloth, part] of [[before, 1 - t], [after, t]] as const) {
    if (part === 0) continue;
    movedBy(cloth, q[0], q[1], q[2], CARRIED);
    for (let k = 0; k < 3; k += 1) out[k] += part * CARRIED[k];
  }
  return out;
}

/** How much lies in each part of the whole box (1: even), by its own lattice: `COARSE` parts each way, twice as wide as its squares. */
const COARSE = 128;
export function liesOf(g: Gathered): Float32Array {
  const l = LATTICES[0];
  const { off } = g;
  const [nx, ny, nz] = l.dim;
  const n = COARSE;
  const quick = liesLent(g, l, nx / n);
  if (quick !== null) return quick;
  const out = new Float32Array(n * n * n);
  const by = n / nx;
  const much = by * by * by;
  for (let z = 0, i = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, i += 1) {
    const u = (x + off[i * 3] / FINE) * by;
    const v = (y + off[i * 3 + 1] / FINE) * by;
    const w = (z + off[i * 3 + 2] / FINE) * by;
    const [a, b, c] = [Math.floor(u), Math.floor(v), Math.floor(w)];
    const [fu, fv, fw] = [u - a, v - b, w - c];
    for (let q = 0; q < 8; q += 1) out[((((c + (q >> 2)) & (n - 1)) * n + ((b + ((q >> 1) & 1)) & (n - 1))) * n) + ((a + (q & 1)) & (n - 1))] += much * (q & 1 ? fu : 1 - fu) * ((q >> 1) & 1 ? fv : 1 - fv) * (q >> 2 ? fw : 1 - fw);
  }
  return out;
}

/** A great knot is weighed over so much about it (map widths), and its middle found within so much; near the bounds of where it may stand (`CENTRE.off`, `within`) it counts less and less, over so much. */
const KNOT = { wide: 0.07, about: 0.06, soft: 0.1 };
/**
 * THE HEAVIEST GREAT KNOT of the box's own cloth at 27:00, without any centre. Weighed over a good tenth of a map: so it hangs on the long waves alone, and is the same however finely the cloth is read. (Until 25 December it
 * was the one most threads led to; how many one counts hangs on the reading, and the same waves on twice as many squares had another centre in eight cycles of ten.)
 */
export function chooseCentre(ripples: Ripples): Centre {
  const l = { from: LATTICES[0].from, cell: SIDE / COARSE };
  const n = COARSE;
  const early = gatherLattice(ripples, 0, 27, null, true);
  const lies = liesOf(early);
  // (Weighed on half as many squares: what is that large needs no more.)
  const m = n / 2;
  let now = new Float32Array(m * m * m);
  for (let z = 0, i = 0; z < n; z += 1) for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1, i += 1) now[((z >> 1) * m + (y >> 1)) * m + (x >> 1)] += lies[i] / 8;
  const passes = Math.round((1.5 * KNOT.wide * KNOT.wide) / (4 * l.cell * l.cell));
  for (let pass = 0; pass < passes; pass += 1) for (const s of [1, m, m * m]) {
    const next = new Float32Array(now.length);
    const wide = s * m;
    for (let i = 0; i < now.length; i += 1) {
      const at = Math.floor(i / s) % m;
      next[i] = (now[at > 0 ? i - s : i - s + wide] + now[i] + now[at < m - 1 ? i + s : i + s - wide]) / 3;
    }
    now = next;
  }
  let best = 0;
  let at = [0, 0, 0];
  for (let z = 0, i = 0; z < m; z += 1) for (let y = 0; y < m; y += 1) for (let x = 0; x < m; x += 1, i += 1) {
    if (now[i] <= best) continue;
    const p = [x, y, z].map((v, q) => l.from[q] + (2 * v + 0.5) * l.cell);
    const d = p.map((v, q) => nearest(v - MIDDLE[q]));
    const off = Math.max(...d.map((v, q) => Math.abs(v) - (q === 0 ? 0.5 : 0.25)));
    const way = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
    const much = now[i] * ease((off - CENTRE.off) / KNOT.soft) * ease((CENTRE.within - way) / KNOT.soft);
    if (much > best) [best, at] = [much, p];
  }
  // (A cycle without one that fits: the middle of the shape is then a place with no knot yet, and one gathers there.)
  if (best === 0) {
    const bare = [MIDDLE[0], MIDDLE[1] - 1.1, MIDDLE[2]] as const;
    return { place: bare, from: bare, middle: middleOf(bare) };
  }
  // Its own middle: to where most of what lies about it is, and again from there.
  const reach = Math.ceil(KNOT.about / l.cell);
  for (let round = 0; round < 12; round += 1) {
    const [a, b, c] = at.map((v, q) => Math.round((v - l.from[q]) / l.cell));
    const sum = [0, 0, 0, 0];
    for (let k = -reach - 1; k <= reach + 1; k += 1) for (let j = -reach - 1; j <= reach + 1; j += 1) for (let i = -reach - 1; i <= reach + 1; i += 1) {
      const d = [a + i, b + j, c + k].map((v, q) => l.from[q] + v * l.cell - at[q]);
      const near = 1 - (d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) / (KNOT.about * KNOT.about);
      if (near <= 0) continue;
      const v = lies[(fold(c + k, n) * n + fold(b + j, n)) * n + fold(a + i, n)] * near;
      for (let q = 0; q < 3; q += 1) sum[q] += v * d[q];
      sum[3] += v;
    }
    if (sum[3] <= 0) break;
    at = at.map((v, q) => v + sum[q] / sum[3]);
  }
  const knot = { x: (at[0] - l.from[0]) / l.cell, y: (at[1] - l.from[1]) / l.cell, z: (at[2] - l.from[2]) / l.cell };
  // Where in the cloth what lies there began: there its mass is put.
  let [sx, sy, sz, many] = [0, 0, 0, 0];
  const [ax, ay, az] = LATTICES[0].dim;
  const by = n / ax;
  const off1 = (v: number): number => v - n * Math.round(v / n);
  for (let z = 0, i = 0; z < az; z += 1) for (let y = 0; y < ay; y += 1) for (let x = 0; x < ax; x += 1, i += 1) {
    const [dx, dy, dz] = [(early.off[i * 3] / FINE) * by, (early.off[i * 3 + 1] / FINE) * by, (early.off[i * 3 + 2] / FINE) * by];
    const [u, v, w] = [off1(x * by + dx - knot.x), off1(y * by + dy - knot.y), off1(z * by + dz - knot.z)];
    if (u * u + v * v + w * w >= 4) continue;
    sx -= dx;
    sy -= dy;
    sz -= dz;
    many += 1;
  }
  const place = [l.from[0] + knot.x * l.cell, l.from[1] + knot.y * l.cell, l.from[2] + knot.z * l.cell] as const;
  const began = [sx, sy, sz].map((v) => (v / Math.max(1, many)) * l.cell);
  return { place, from: [place[0] + began[0], place[1] + began[1], place[2] + began[2]], middle: middleOf(place) };
}
