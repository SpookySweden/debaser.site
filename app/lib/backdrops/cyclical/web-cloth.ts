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
export type Centre = { /** Where its mass begins in the cloth. */ from: readonly [number, number, number]; /** Where the knot stands. */ place: readonly [number, number, number]; /** How many threads lead to it. */ threads: number; /** The shape's middle: some way from here to the map's own block, so that both lie well within it, and the centre not dead in the middle, where it would give itself away. */ middle: readonly [number, number, number] };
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

/** One lattice gathered and drawn together; the centre's mass goes in before the cloth folds, so that the threads themselves turn to it. */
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

/** On balls of these sizes about a knot its threads are counted (map widths): the farther out they still are, the more they count. */
const BALLS = [0.07, 0.11, 0.16, 0.22];
const WAYS = 700;
/**
 * THE KNOT MOST THREADS LEAD TO, in the box's own cloth without any centre: round each of the heaviest, how many separate thick places there are on balls of growing size.
 * A tie (within a twentieth): the one that ends the hour heaviest.
 */
export function chooseCentre(ripples: Ripples): Centre {
  const l = { from: LATTICES[0].from, cell: SIDE / COARSE };
  const n = COARSE;
  const run = (lies: Float32Array): Float32Array => {
    let now = lies;
    for (const s of [1, n, n * n]) {
      const next = new Float32Array(now.length);
      const wide = s * n;
      for (let i = 0; i < now.length; i += 1) {
        const at = Math.floor(i / s) % n;
        next[i] = (now[at > 0 ? i - s : i - s + wide] + now[i] + now[at < n - 1 ? i + s : i + s - wide]) / 3;
      }
      now = next;
    }
    return now;
  };
  const ending = run(liesOf(gatherLattice(ripples, 0, 50, null, true)));
  // (Lent, and so gathered last: it is asked again at the end.)
  const early = gatherLattice(ripples, 0, 27, null, true);
  const lies = run(liesOf(early));
  const id = (x: number, y: number, z: number): number => (fold(z, n) * n + fold(y, n)) * n + fold(x, n);
  const knots: { x: number; y: number; z: number; v: number; end: number; score: number; threads: number }[] = [];
  for (let z = 0; z < n; z += 1) for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
    const v = lies[id(x, y, z)];
    if (v < 3) continue;
    let top = true;
    for (let q = 0; q < 125 && top; q += 1) if (lies[id(x + (q % 5) - 2, y + (Math.floor(q / 5) % 5) - 2, z + Math.floor(q / 25) - 2)] > v) top = false;
    if (!top) continue;
    const off = [0, 1, 2].map((q) => Math.abs(nearest(l.from[q] + [x, y, z][q] * l.cell - MIDDLE[q])) - (q === 0 ? 0.5 : 0.25));
    const way = Math.sqrt([0, 1, 2].reduce((sum, q) => sum + nearest(l.from[q] + [x, y, z][q] * l.cell - MIDDLE[q]) * nearest(l.from[q] + [x, y, z][q] * l.cell - MIDDLE[q]), 0));
    if (Math.max(...off) < CENTRE.off || way > CENTRE.within) continue;
    let end = 0;
    for (let q = 0; q < 125; q += 1) end = Math.max(end, ending[id(x + (q % 5) - 2, y + (Math.floor(q / 5) % 5) - 2, z + Math.floor(q / 25) - 2)]);
    knots.push({ x, y, z, v, end, score: 0, threads: 0 });
  }
  knots.sort((p, q) => q.v - p.v || p.z - q.z || p.y - q.y || p.x - q.x);
  const asked = knots.slice(0, 80);
  const ways = Array.from({ length: WAYS }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / WAYS;
    const s = Math.sqrt(1 - y * y);
    return [s * Math.cos(i * 2.399963), y, s * Math.sin(i * 2.399963)];
  });
  const beside = ways.map((p) => ways.map((q, j) => [j, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]]).filter(([, v]) => v > 0.975).map(([j]) => j));
  for (const knot of asked) {
    for (const r of BALLS) {
      const on = ways.map((d) => lies[id(Math.round(knot.x + (d[0] * r) / l.cell), Math.round(knot.y + (d[1] * r) / l.cell), Math.round(knot.z + (d[2] * r) / l.cell))] > 2.2);
      const seen = new Uint8Array(WAYS);
      let many = 0;
      for (let i = 0; i < WAYS; i += 1) {
        if (!on[i] || seen[i] === 1) continue;
        many += 1;
        const todo = [i];
        seen[i] = 1;
        while (todo.length > 0) for (const j of beside[todo.pop() as number]) if (on[j] && seen[j] === 0) {
          seen[j] = 1;
          todo.push(j);
        }
      }
      knot.score += many * r;
      knot.threads = Math.max(knot.threads, many);
    }
  }
  // (A cycle without one that fits: the middle of the shape is then a place with no knot yet, and one gathers there.)
  if (asked.length === 0) {
    const bare = [MIDDLE[0], MIDDLE[1] - 1.1, MIDDLE[2]] as const;
    return { place: bare, from: bare, threads: 0, middle: middleOf(bare) };
  }
  const best = Math.max(...asked.map((knot) => knot.score));
  const [knot] = asked.filter(({ score }) => score >= 0.95 * best).sort((p, q) => q.end - p.end);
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
  return { place, from: [place[0] + began[0], place[1] + began[1], place[2] + began[2]], threads: knot.threads, middle: middleOf(place) };
}
