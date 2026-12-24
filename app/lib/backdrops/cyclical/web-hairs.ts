import { gatherLattice, movesAt } from './web-cloth';
import { FINE } from './web-hull';
import { carriedBy, galaxiesIn, type Galaxies } from './web-galaxies';
import { byteOf, RANKS, type Grains } from './web-points';
import { CYCLICAL_SEED, hash } from './rails';
import { LATTICES, type Ripples } from './web-ripples';
import { D, H, pow, W } from './web-zoom-law';
import { besideOf, lawOf, nearer, newRoom, wholeRun, type Law, type Room, type Run } from './web-zoom';

/**
 * THE WEB'S STRANDS AND HAIRS, as the helper makes them for the page: PATCHES, one to a depth. Depth 1 is the web as `web-cloth.ts` has it; at 2 a patch is a quarter of a map wide, and each after it a quarter
 * of the one before, down to 5. Each is a ball of single points about a place, in a measure of its own (`web-zoom.ts` says how it is gathered). The page asks for the next one while one steers at it.
 */
export const DEPTHS = { first: 2, last: 5, /** Of its width: how far from its middle a patch reaches. */ ball: 0.66 };
/** How wide the picture is that a depth is made for (map widths). */
export const wideOf = (depth: number): number => pow(4, 1 - depth);
type V3 = readonly [number, number, number];
/** What one asks for: a depth, about a place (1: only what all of them go on from, the block's own coarse run, made while nobody waits for it yet). `first`: the block's ripples, once a cycle. */
export type Steered = { u: number; n: number; minute: number; place: V3; depth: number; first?: Float32Array; amp?: number };
/** One patch: its points, in boxes that are shares of the ball's width, counted from its middle; `middle`, `ball`: where that is, in map widths. */
export type Patch = { n: number; u: number; minute: number; depth: number; middle: V3; ball: number; grains: Grains; galaxies: Galaxies; ms: number; dots: number; room: number };

/** `dots`: how many a run may have; `points`: about how many it is shown by. `box`: boxes across a ball. `thin`: how much fewer, `dim`: how much weaker they get as the cloth lies thicker.  `mesh`, `whole`: squares of a run's mesh, and dots along the block's. */
export const HAIRS = { dots: 900_000, points: 900_000, box: 32, thin: 0.5, dim: 0.12, light: 260, /** The usual thickness of a patch's threads (`strewn`), and how far the light goes with them (0: not at all, 1: wholly). */ usual: [0, 0, 5, 40, 250, 500], adapts: 0.8, /** Where it lies thinner than this against the patch's threads, a galaxy is fainter. */ lone: 0.7, /** How much a thread's standing out counts. */ stand: 0.8, /** So many times thicker than the patch's threads is a knot. */ heart: 3, /** Thinner than this (against even matter) is a hollow. */ bare: [0, 0, 1, 9, 26, 40], mesh: 128, whole: 128, /** Ink by how many doublings of the thickness: from, to. */ cold: [0, 0, -0.5, 1, 2, 3], hot: [0, 0, 8, 11, 12.5, 14.5] };

/** For the benches: how thick the last patch's threads lay. */
export const THICK = { last: 0 };
const lies0 = (room: Room, at: number, side: number): Float32Array => new Float32Array(room.memory.buffer, at, side * side * side).slice();
/** Run together over `r` squares each way, twice. */
function smoothed(from: Float32Array, n: number, r: number): Float32Array {
  let now = from;
  for (let pass = 0; pass < 2; pass += 1) for (const step of [1, n, n * n]) {
    const to = new Float32Array(now.length);
    const by = 1 / (2 * r + 1);
    for (let i = 0; i < now.length; i += 1) {
      const k = Math.floor(i / step) % n;
      if (k > 0) continue;
      let sum = 0;
      for (let j = -r; j <= r; j += 1) sum += j < 0 ? 0 : now[i + j * step];
      for (let j = 0; j < n; j += 1) {
        to[i + j * step] = sum * by;
        sum += (j + r + 1 < n ? now[i + (j + r + 1) * step] : 0) - (j - r >= 0 ? now[i + (j - r) * step] : 0);
      }
    }
    now = to;
  }
  return now;
}
/** A run made into points. */
export function strewn(room: Room, run: Run, middle: V3, ball: number, depth: number): { grains: Grains; weigh: (x: number, y: number, z: number) => number } {
  const mark = room.mark();
  const { run: k } = room;
  const put = (list: Int32Array | Float32Array | Uint8Array): number => {
    const at = room.take(list.byteLength);
    new Uint8Array(room.memory.buffer, at, list.byteLength).set(new Uint8Array(list.buffer, list.byteOffset, list.byteLength));
    return at;
  };
  const side = HAIRS.mesh;
  const cell = (2.1 * ball) / side;
  const local = middle.map((v, c) => v - run.middle[c]);
  const mesh = room.take(32);
  new Int32Array(room.memory.buffer, mesh, 4).set([side, side, side, 0]);
  new Float32Array(room.memory.buffer, mesh + 16, 4).set([...local.map((v) => v - (cell * side) / 2), 1 / cell]);
  const at = put(run.dots);
  run.beside ??= besideOf(run.q);
  const beside = put(run.beside);
  const thick = room.take(side * side * side * 4);
  const cube = (run.d / cell) * (run.d / cell) * (run.d / cell);
  k.laid(mesh, at, run.count, cube, thick);
  const near = lies0(room, thick, side);
  // A thread shows by how far it stands out from what lies about it, in a hollow as in a rope: there faint feeders run in to it, and here the cord is many strands.
  {
    const about = smoothed(near, side, 3);
    const f = new Float32Array(room.memory.buffer, thick, side * side * side);
    for (let i = 0; i < f.length; i += 1) if (f[i] > 0) f[i] *= Math.exp(HAIRS.stand * Math.log(Math.max(0.3, Math.min(3, f[i] / Math.max(1e-9, about[i])))));
  }
  // How many points a piece of cloth has by how thick it lies (eight steps to a doubling, from 2^-12 on): so many that all of them come to about `points`.
  const lies = new Float32Array(room.memory.buffer, thick, side * side * side);
  const steps = Float64Array.from({ length: 256 }, (_, i) => pow(2, (i + 0.5) / 8 - 13));
  // Its light goes by how thick its own threads lie (half of all its matter lies thicker), so that a weak one is seen as well as a strong one; set once for the patch, never by the picture.
  const mass = new Float64Array(256);
  for (let i = 0; i < lies.length; i += 1) if (near[i] > 0) mass[Math.max(0, Math.min(255, Math.floor((Math.log2(near[i]) + 13) * 8)))] += near[i];
  const whole = mass.reduce((a1, v) => a1 + v, 0);
  let [half, so] = [0, 0];
  while (half < 255 && so + mass[half] < whole / 2) so += mass[half++];
  const sees = pow(Math.max(0.004, Math.min(4, steps[half] / HAIRS.usual[depth])), HAIRS.adapts);
  const bare = HAIRS.bare[depth] * sees;
  // (Beyond `heart` it is a knot: a crowd of points, each no brighter, with black between; white only in its smallest middle.)
  const heart = steps[half] * HAIRS.heart;
  // (Under `bare` it is a hollow: a stray point here and there.)
  THICK.last = steps[half];
  const thin = steps.map((v) => pow(v, -HAIRS.thin) * (v < bare ? (v / bare) * (v / bare) : 1) * (v > heart ? pow(heart / v, 0.8) : 1));
  let sum = 0;
  for (let i = 0; i < lies.length; i += 1) if (lies[i] > 0) sum += (near[i] / cube) * thin[Math.max(0, Math.min(255, Math.floor((Math.log2(lies[i]) + 13) * 8)))];
  const per = HAIRS.points / Math.max(1, sum);
  // (What a point stands for: the matter of its share of the cloth, weaker where much lies; against the picture's own width.)
  const unit = (run.d * run.d * run.d) / (ball * ball * ball);
  const many = Float32Array.from(thin, (v) => Math.min(12, per * v));
  const light = Uint8Array.from(many, (v, i) => byteOf(Math.max(1e-4, ((HAIRS.light / sees) * unit * pow(steps[i], -HAIRS.dim) * Math.min(1, steps[i] / bare) * (steps[i] > heart ? pow(heart / steps[i], 0.9) : 1)) / Math.max(1e-6, v))));
  const [cold, hot] = [HAIRS.cold[depth], HAIRS.hot[depth]];
  const inks = Uint8Array.from(steps, (v) => Math.round(250 * Math.max(0, Math.min(1, (Math.log2(v / sees) - cold) / (hot - cold)))));
  const [a, b, c] = [put(many), put(light), put(inks)];
  const p = put(Float32Array.from([...local, 2 * ball, 0]));
  const boxes = HAIRS.box * HAIRS.box * HAIRS.box * RANKS;
  const next = room.take(boxes * 4);
  new Uint32Array(room.memory.buffer, next, boxes).fill(0);
  const strew = (out: number, much: number, fold: number, write: number): number => k.strew(at, beside, run.q.length / 3, run.r, mesh, thick, p, HAIRS.box, a, b, c, 1, next, out, much, fold, write);
  const count = strew(0, 0, 0, 0);
  const counts = new Uint32Array(room.memory.buffer, next, boxes).slice();
  const begin = new Uint32Array(boxes + 1);
  const some: number[] = [];
  for (let i = 0; i < boxes; i += 1) begin[i + 1] = begin[i] + counts[i];
  for (let i = 0; i < boxes; i += RANKS) if (begin[i + RANKS] > begin[i]) some.push(i / RANKS);
  const [out, much, fold] = [room.take(count * 4), room.take(count), room.take(count)];
  new Uint32Array(room.memory.buffer, next, boxes).set(begin.subarray(0, boxes));
  strew(out, much, fold, 1);
  const grains: Grains = {
    brick: 1 / HAIRS.box, count, at: new Uint32Array(room.memory.buffer, out, count).slice(), much: new Uint8Array(room.memory.buffer, much, count).slice(), fold: new Uint8Array(room.memory.buffer, fold, count).slice(),
    box: new Float32Array(some.length * 3), first: new Uint32Array(some.length * RANKS + 1), held: new Float32Array(some.length),
  };
  some.forEach((i, j) => {
    for (let r = 1; r <= RANKS; r += 1) grains.first[j * RANKS + r] = begin[i * RANKS + r];
    grains.box.set([(i % HAIRS.box) / HAIRS.box - 0.5, (Math.floor(i / HAIRS.box) % HAIRS.box) / HAIRS.box - 0.5, Math.floor(i / HAIRS.box / HAIRS.box) / HAIRS.box - 0.5], j * 3);
  });
  // (How thick it lies about a place, against the patch's threads: 0 to 1.)
  const weigh = (x: number, y: number, z: number): number => {
    const [a1, b1, c1] = [x, y, z].map((v) => Math.floor(v / cell + side / 2));
    if (a1 < 0 || b1 < 0 || c1 < 0 || a1 >= side || b1 >= side || c1 >= side) return 0;
    const v = near[(c1 * side + b1) * side + a1] / Math.max(1e-9, HAIRS.lone * steps[half]);
    // (In a knot they stand so close that each would be lost in the others: there they are fainter again.)
    const over = (v * HAIRS.lone) / HAIRS.heart;
    return v < 1 ? v * v : over > 1 ? pow(over, -0.8) : 1;
  };
  room.back(mark);
  return { grains, weigh };
}
/** The helper's side: what it has gathered, kept so that the next patch goes on from it. */
export function makeHairs(): (asked: Steered) => Patch {
  let cycle: { key: string; first: Float32Array; law: Law; amp: number } | null = null;
  let room: Room | null = null;
  /** All of one moment: the block, coarse; how far off the page's own web stands from it at the place; and the runs so far. */
  let chain: { minute: number; whole: Run; at: V3; shift: V3; runs: (Run | undefined)[]; off: Int16Array } | null = null;
  const within = (p: V3, q: V3, far: number): boolean => (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2]) < far * far;
  return ({ u, n, minute, place, depth, first, amp }) => {
    const t0 = performance.now();
    const key = `${u} ${n}`;
    room ??= newRoom(1024);
    if (cycle === null || cycle.key !== key) {
      if (first === undefined || amp === undefined) throw new Error('no ripples to go on from');
      cycle = { key, first, amp, law: lawOf(first, amp, (k) => hash(CYCLICAL_SEED, 53, u, n, k), room) };
      chain = null;
    }
    const top = movesAt(minute);
    if (chain === null || chain.minute !== minute) {
      const { off } = gatherLattice({ n, u, amp: cycle.amp, at: [cycle.first, cycle.first, cycle.first] } satisfies Ripples, 2, minute, null);
      chain = { minute, whole: wholeRun(cycle.law, top, HAIRS.whole, [HAIRS.whole, HAIRS.whole / 2, HAIRS.whole / 2]), at: [9, 9, 9], shift: [0, 0, 0], runs: [], off };
    }
    const its = chain;
    // (The page's web and this one fall by two laws, and a rope stands up to a hundredth of a map elsewhere: so both are laid over one another at the place.)
    if (!within(place, its.at, 0.05)) {
      its.at = place;
      its.shift = apartAt(its.whole, its.off, place);
      its.runs = [];
    }
    const none: Grains = { brick: 1, count: 0, at: new Uint32Array(0), much: new Uint8Array(0), fold: new Uint8Array(0), box: new Float32Array(0), first: new Uint32Array(1), held: new Float32Array(0) };
    if (depth < DEPTHS.first) return { n, u, minute, depth, middle: place, ball: 1, grains: none, galaxies: { name: new Float64Array(0), light: new Float32Array(0), was: new Float32Array(0), at: new Float32Array(0), weight: new Float32Array(0), known: new Uint8Array(0) }, ms: performance.now() - t0, dots: chain.whole.count, room: room.most() };
    const goal = place.map((v, c) => v - its.shift[c]) as unknown as V3;
    let above = its.whole;
    for (let k = DEPTHS.first; k <= depth; k += 1) {
      let run = its.runs[k];
      // (Kept while the place still lies well within it; one that is made again takes all finer ones with it.)
      if (run === undefined || (k === depth ? !within(run.middle, goal, 1e-9) : !within(run.middle, goal, 0.3 * wideOf(k)))) {
        run = nearer(cycle.law, above, goal, (DEPTHS.ball + 0.02) * wideOf(k), top, HAIRS.dots, [HAIRS.mesh, HAIRS.mesh, HAIRS.mesh], k < DEPTHS.last);
        its.runs.length = k;
        its.runs[k] = run;
      }
      above = run;
    }
    const ball = DEPTHS.ball * wideOf(depth);
    const { grains, weigh } = strewn(room, above, above.middle, ball, depth);
    const mine = above;
    const parent = depth === DEPTHS.first ? null : (its.runs[depth - 1] as Run);
    const had = parent === null ? clothOf(its.off) : carriedBy(parent);
    const less = parent === null ? mine.middle.map((v, c) => v + its.shift[c]) : mine.middle.map((v, c) => v - parent.middle[c]);
    const galaxies = galaxiesIn(mine, depth, hash(CYCLICAL_SEED, 59, u, n), (x, y, z, out) => {
      if (!had(x, y, z, out)) return false;
      for (let c = 0; c < 3; c += 1) out[c] -= less[c];
      return true;
    }, weigh);
    return { n, u, minute, depth, middle: above.middle.map((v, c) => v + its.shift[c]) as unknown as V3, ball, grains, galaxies, ms: performance.now() - t0, dots: above.count, room: room.most() };
  };
}

/** Where the page's own web has a piece of the block's cloth. */
function clothOf(off: Int16Array): (x: number, y: number, z: number, out: Float64Array) => boolean {
  const l = LATTICES[2];
  const [nx, ny, nz] = l.dim;
  const by = l.cell / FINE;
  return (x, y, z, out) => {
    const u = [x / l.cell, y / l.cell, z / l.cell + nz / 2];
    const f = u.map(Math.floor);
    out[0] = x;
    out[1] = y;
    out[2] = z;
    for (let c = 0; c < 8; c += 1) {
      const s = [f[0] + (c & 1), f[1] + ((c >> 1) & 1), f[2] + (c >> 2)];
      const part = (c & 1 ? u[0] - f[0] : 1 - u[0] + f[0]) * ((c >> 1) & 1 ? u[1] - f[1] : 1 - u[1] + f[1]) * (c >> 2 ? u[2] - f[2] : 1 - u[2] + f[2]);
      const i = ((((s[2] % nz) + nz) % nz) * ny + (((s[1] % ny) + ny) % ny)) * nx + (((s[0] % nx) + nx) % nx);
      for (let k = 0; k < 3; k += 1) out[k] += part * off[i * 3 + k] * by;
    }
    return true;
  };
}
/** How far the page's web stands from the block's run about a place: by the very pieces of cloth that lie there. */
function apartAt(whole: Run, off: Int16Array, place: V3): V3 {
  const l = LATTICES[2];
  const [nx, ny] = l.dim;
  const step = Math.round(whole.d / l.cell);
  const box = [W, H, D];
  const sum = [0, 0, 0];
  let all = 0;
  const { q, r, dots, middle } = whole;
  for (let i = 0, o = 0; i < q.length; i += 3) for (let z = 0; z < r; z += 1) for (let y = 0; y < r; y += 1) for (let x = 0; x < r; x += 1, o += 4) {
    const s = [(q[i] * r + x) * step + (step >> 1), (q[i + 1] * r + y) * step + (step >> 1), (q[i + 2] * r + z) * step + (step >> 1)];
    const j = ((s[2] + l.dim[2] / 2) * ny + s[1]) * nx + s[0];
    let far = 0;
    const d = [0, 0, 0];
    for (let c = 0; c < 3; c += 1) {
      const there = s[c] * l.cell + (off[j * 3 + c] * l.cell) / FINE;
      const v = there - place[c];
      const near = v - box[c] * Math.round(v / box[c]);
      far += near * near;
      const e = there - (dots[o + c] + middle[c]);
      d[c] = e - box[c] * Math.round(e / box[c]);
    }
    if (far > 0.02 * 0.02) continue;
    const w = 1 - far / (0.02 * 0.02);
    for (let c = 0; c < 3; c += 1) sum[c] += w * d[c];
    all += w;
  }
  return all === 0 ? [0, 0, 0] : [sum[0] / all, sum[1] / all, sum[2] / all];
}
