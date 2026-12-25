import { gatherLattice, movesAt } from './web-cloth';
import { FINE } from './web-hull';
import { carriedBy, galaxiesIn, type Galaxies } from './web-galaxies';
import { byteOf, RANKS, type Grains } from './web-points';
import { CYCLICAL_SEED, hash } from './rails';
import { LATTICES, type Ripples } from './web-ripples';
import { D, H, pow, W } from './web-zoom-law';
import { besideOf, FALL, further, growths, lawOf, nearer, newRoom, wholeRun, type Law, type Room, type Run } from './web-zoom';

/**
 * THE WEB'S STRANDS AND HAIRS, as the helper makes them for the page: PATCHES, one to a depth. Depth 1 is the web as `web-cloth.ts` has it; at 2 a patch is a quarter of a map wide, and each after it a quarter
 * of the one before, down to 5. Each is a ball of single points about a place, in a measure of its own (`web-zoom.ts` says how it is gathered). The page asks for the next one while one steers at it.
 */
export const DEPTHS = { first: 2, last: 5, /** Of its width: how far from its middle a patch reaches. */ ball: 0.66 };
/** How wide the picture is that a depth is made for (map widths). */
export const wideOf = (depth: number): number => pow(4, 1 - depth);
type V3 = readonly [number, number, number];
/** What one asks for: a depth, about a place (1: only what all of them go on from, the block's own coarse run, made while nobody waits for it yet). `first`: the block's ripples, once a cycle. */
export type Steered = { u: number; n: number; minute: number; /** The minute it runs on to. */ until?: number; /** It goes on where the last one of its depth ends: the same dots, a step further. */ follows?: boolean; place: V3; depth: number; first?: Float32Array; amp?: number };
/** One patch: its points, in boxes that are shares of the ball's width, counted from its middle; `middle`, `ball`: where that is, in map widths. */
export type Patch = { n: number; u: number; minute: number; until: number; depth: number; middle: V3; ball: number; grains: Grains; galaxies: Galaxies; ms: number; dots: number; room: number };

/** `dots`: how many a run may have; `points`: about how many it is shown by. `box`: boxes across a ball. `thin`: how much fewer, `dim`: how much weaker they get as the cloth lies thicker.  `mesh`, `whole`: squares of a run's mesh, and dots along the block's. */
export const HAIRS = { dots: 900_000, points: 300_000, box: 32, thin: 0.4, dim: 0.05, light: 260, /** The usual thickness of a patch's threads (`strewn`), and how far the light goes with them (0: not at all, 1: wholly). */ usual: [0, 0, 5, 40, 250, 500], adapts: 0.8, /** Where it lies thinner than this against the patch's threads, a galaxy is fainter. */ lone: 1.5, /** How much a thread's standing out counts. */ stand: 1.05, /** So many times thicker than the patch's threads is a knot. */ heart: 14, /** And from so many on a galaxy would be lost among the others. */ crowd: 3, /** Thinner than this (against even matter) is a hollow. */ bare: [0, 0, 10, 35, 70, 100], /** 1: each point lies along its strand, as far as the next. */ lines: 1, sure: -0.1, /** How much dimmer a point without a way of its own is, in steps of its byte: 14 are a half. */ lone0: 45, /** Thinner than this share of a hollow's edge is nothing at all. */ none: 0.6, mesh: 128, whole: 128, /** So many steps a patch's dots go on, before others are dealt out about the place. */ goes: 10, /** Squares each way in which its thickness is read, for how it is seen. */ seen: 128, /** Ink by how many doublings of the thickness: from, to. */ cold: [0, 0, -0.5, 1, 2, 3], hot: [0, 0, 8, 11, 12.5, 14.5] };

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
export function strewn(room: Room, run: Run, middle: V3, ball: number, depth: number, points = HAIRS.points): { grains: Grains; weigh: (x: number, y: number, z: number) => number } {
  const mark = room.mark();
  const { run: k } = room;
  const put = (list: Int32Array | Float32Array | Uint8Array): number => {
    const at = room.take(list.byteLength);
    new Uint8Array(room.memory.buffer, at, list.byteLength).set(new Uint8Array(list.buffer, list.byteOffset, list.byteLength));
    return at;
  };
  const side = HAIRS.seen;
  const cell = (2.1 * ball) / side;
  const local = middle.map((v, c) => v - run.middle[c]);
  const mesh = room.take(32);
  new Int32Array(room.memory.buffer, mesh, 4).set([side, side, side, 0]);
  new Float32Array(room.memory.buffer, mesh + 16, 4).set([...local.map((v) => v - (cell * side) / 2), 1 / cell]);
  const at = put(run.dots);
  const on = run.on === run.dots ? 0 : put(run.on);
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
  const thin = steps.map((v) => pow(v, -HAIRS.thin) * (v < bare * HAIRS.none ? 0 : v < bare ? (v / bare) * (v / bare) : 1) * (v > heart ? pow(heart / v, 0.8) : 1));
  let sum = 0;
  for (let i = 0; i < lies.length; i += 1) if (lies[i] > 0) sum += (near[i] / cube) * thin[Math.max(0, Math.min(255, Math.floor((Math.log2(lies[i]) + 13) * 8)))];
  const per = points / Math.max(1, sum);
  // (What a point stands for: the matter of its share of the cloth, weaker where much lies; against the picture's own width.)
  const unit = (run.d * run.d * run.d) / (ball * ball * ball);
  const many = Float32Array.from(thin, (v) => Math.min(12, per * v));
  const light = Uint8Array.from(many, (v, i) => byteOf(Math.max(1e-4, ((HAIRS.light / sees) * unit * pow(steps[i], -HAIRS.dim) * Math.min(1, steps[i] / bare) * (steps[i] > heart ? pow(heart / steps[i], 0.9) : 1)) / Math.max(1e-6, v))));
  const [cold, hot] = [HAIRS.cold[depth], HAIRS.hot[depth]];
  const inks = Uint8Array.from(steps, (v) => Math.round(250 * Math.max(0, Math.min(1, (Math.log2(v / sees) - cold) / (hot - cold)))));
  const [a, b, c] = [put(many), put(light), put(inks)];
  const p = put(Float32Array.from([...local, 2 * ball, 0, bare, HAIRS.sure, HAIRS.lone0]));
  const boxes = HAIRS.box * HAIRS.box * HAIRS.box * RANKS;
  const next = room.take(boxes * 4);
  new Uint32Array(room.memory.buffer, next, boxes).fill(0);
  const strew = (out: number, much: number, fold: number, write: number, go = 0, way = 0): number => k.strew(at, beside, run.q.length / 3, run.r, mesh, thick, p, HAIRS.box, a, b, c, 1, next, out, much, fold, write, on, go, way);
  const count = strew(0, 0, 0, 0);
  const counts = new Uint32Array(room.memory.buffer, next, boxes).slice();
  const begin = new Uint32Array(boxes + 1);
  const some: number[] = [];
  for (let i = 0; i < boxes; i += 1) begin[i + 1] = begin[i] + counts[i];
  for (let i = 0; i < boxes; i += RANKS) if (begin[i + RANKS] > begin[i]) some.push(i / RANKS);
  const [out, much, fold] = [room.take(count * 4), room.take(count), room.take(count)];
  new Uint32Array(room.memory.buffer, next, boxes).set(begin.subarray(0, boxes));
  const go = on === 0 ? 0 : room.take(count * 4);
  const way = HAIRS.lines === 1 ? room.take(count * 4) : 0;
  strew(out, much, fold, 1, go, way);
  const grains: Grains = {
    brick: 1 / HAIRS.box, count, at: new Uint32Array(room.memory.buffer, out, count).slice(), much: new Uint8Array(room.memory.buffer, much, count).slice(), fold: new Uint8Array(room.memory.buffer, fold, count).slice(),
    box: new Float32Array(some.length * 3), first: new Uint32Array(some.length * RANKS + 1), held: new Float32Array(some.length),
  };
  if (way !== 0) grains.way = new Uint32Array(room.memory.buffer, way, count).slice();
  if (go !== 0) {
    grains.go = new Uint32Array(room.memory.buffer, go, count).slice();
    let far = 0;
    for (const v of grains.go) for (let q = 0; q < 3; q += 1) far = Math.max(far, Math.abs(((v >>> (q * 10)) & 1023) - 512));
    grains.far = (far * 1.7321) / 128 / HAIRS.box;
  }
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
    const over = (v * HAIRS.lone) / HAIRS.crowd;
    return v < 1 ? pow(v, 3.5) : over > 1 ? pow(over, -0.8) : 1;
  };
  room.back(mark);
  return { grains, weigh };
}
/** How far what lies well inside a ball goes in the run's last step, all together. */
function driftIn({ dots, on }: Run, from: readonly number[], ball: number): number[] {
  const sum = [0, 0, 0];
  let n = 0;
  for (let o = 0; o < dots.length; o += 4) {
    const [x, y, z] = [dots[o] - from[0], dots[o + 1] - from[1], dots[o + 2] - from[2]];
    if (x * x + y * y + z * z > 0.3 * ball * ball) continue;
    for (let c = 0; c < 3; c += 1) sum[c] += on[o + c] - dots[o + c];
    n += 1;
  }
  return sum.map((v) => (n === 0 ? 0 : v / n));
}
/** The helper's side: what it has gathered, kept so that the next patch goes on from it. */
export function makeHairs(): (asked: Steered) => Patch {
  let cycle: { key: string; first: Float32Array; law: Law; amp: number } | null = null;
  let room: Room | null = null;
  /** All of one moment: the block, coarse; how far off the page's own web stands from it at the place; and the runs so far. */
  let chain: { minute: number; whole: Run; at: V3; shift: V3; runs: (Run | undefined)[]; off: Int16Array; /** The steps all of them go, and until when. */ gs: number[]; until: number; /** How far the ball about each has gone along with what is in it. */ moved: number[][] } | null = null;
  const within = (p: V3, q: V3, far: number): boolean => (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2]) < far * far;
  return ({ u, n, minute, until = minute, follows = false, place, depth, first, amp }) => {
    const t0 = performance.now();
    const key = `${u} ${n}`;
    room ??= newRoom(1024);
    if (cycle === null || cycle.key !== key) {
      if (first === undefined || amp === undefined) throw new Error('no ripples to go on from');
      cycle = { key, first, amp, law: lawOf(first, amp, (k) => hash(CYCLICAL_SEED, 53, u, n, k), room) };
      chain = null;
    }
    const top = movesAt(minute);
    const ahead = until > minute ? movesAt(until) : 0;
    if (follows && chain !== null && chain.until === minute && until > minute && chain.gs.length < HAIRS.goes + FALL.steps) {
      const { whole, runs, gs, moved } = chain;
      gs.push(ahead);
      Object.assign(chain, { minute, until, whole: further(cycle.law, whole, null, gs) });
      runs.forEach((run, k) => {
        if (run !== undefined) moved[k] = [0, 1, 2].map((c) => (moved[k]?.[c] ?? 0) + driftIn(run, moved[k] ?? [0, 0, 0], DEPTHS.ball * wideOf(k))[c]);
      });
    }
    if (chain === null || chain.minute !== minute) {
      const last: typeof chain = chain;
      const { off } = gatherLattice({ n, u, amp: cycle.amp, at: [cycle.first, cycle.first, cycle.first] } satisfies Ripples, 2, minute, null);
      const gs = [...growths(top), ...(ahead > top ? [ahead] : [])];
      chain = { minute, until, gs, moved: [], whole: wholeRun(cycle.law, gs, HAIRS.whole, [HAIRS.whole, HAIRS.whole / 2, HAIRS.whole / 2], ahead), at: [9, 9, 9], shift: [0, 0, 0], runs: [], off };
      // (While it goes on about the same place it stays laid over the page's web as it was: laid anew it would leap.)
      if (last !== null && minute > last.minute && minute - last.minute < 9 && within(place, last.at, 0.05)) Object.assign(chain, { at: last.at, shift: last.shift });
    }
    const its = chain;
    // (The page's web and this one fall by two laws, and a rope stands up to a hundredth of a map elsewhere: so both are laid over one another at the place.)
    if (!within(place, its.at, 0.05)) {
      its.at = place;
      its.shift = apartAt(its.whole, its.off, place);
      its.runs = [];
    }
    const none: Grains = { brick: 1, count: 0, at: new Uint32Array(0), much: new Uint8Array(0), fold: new Uint8Array(0), box: new Float32Array(0), first: new Uint32Array(1), held: new Float32Array(0) };
    if (depth < DEPTHS.first) return { n, u, minute, until, depth, middle: place, ball: 1, grains: none, galaxies: { name: new Float64Array(0), light: new Float32Array(0), was: new Float32Array(0), at: new Float32Array(0), go: new Float32Array(0), weight: new Float32Array(0), known: new Uint8Array(0), lives: new Float32Array(0) }, ms: performance.now() - t0, dots: chain.whole.count, room: room.most() };
    const goal = place.map((v, c) => v - its.shift[c]) as unknown as V3;
    let above = its.whole;
    for (let k = DEPTHS.first; k <= depth; k += 1) {
      let run = its.runs[k];
      // (Kept while the place still lies well within it; one that is made again takes all finer ones with it.)
      const its1 = run === undefined ? goal : (run.middle.map((v, c) => v + (its.moved[k]?.[c] ?? 0)) as unknown as V3);
      if (run !== undefined && run.steps < its.gs.length - 1 && (follows || within(its1, goal, 0.3 * wideOf(k)))) {
        run = further(cycle.law, run, above, its.gs, k < DEPTHS.last);
        its.runs[k] = run;
      } else if (run === undefined || (k === depth ? !within(its1, goal, 1e-9) : !within(its1, goal, 0.3 * wideOf(k)))) {
        its.moved.length = k;
        run = nearer(cycle.law, above, goal, (DEPTHS.ball + 0.02) * wideOf(k), its.gs, HAIRS.dots, [HAIRS.mesh, HAIRS.mesh, HAIRS.mesh], k < DEPTHS.last, ahead);
        its.runs.length = k;
        its.runs[k] = run;
      }
      above = run;
    }
    const ball = DEPTHS.ball * wideOf(depth);
    const moved = its.moved[depth] ?? [0, 0, 0];
    const about = above.middle.map((v, c) => v + moved[c]) as unknown as V3;
    const { grains, weigh } = strewn(room, above, about, ball, depth);
    const mine = above;
    const parent = depth === DEPTHS.first ? null : (its.runs[depth - 1] as Run);
    const had = parent === null ? clothOf(its.off) : carriedBy(parent);
    const less = parent === null ? mine.middle.map((v, c) => v + its.shift[c]) : mine.middle.map((v, c) => v - parent.middle[c]);
    const galaxies = galaxiesIn(mine, depth, hash(CYCLICAL_SEED, 59, u, n), (x, y, z, out) => {
      if (!had(x, y, z, out)) return false;
      for (let c = 0; c < 3; c += 1) out[c] -= less[c];
      return true;
    }, weigh, cycle.first, cycle.amp, moved);
    return { n, u, minute, until, depth, middle: about.map((v, c) => v + its.shift[c]) as unknown as V3, ball, grains, galaxies, ms: performance.now() - t0, dots: above.count, room: room.most() };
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
  return all === 0 ? [0, 0, 0] : overlaid(whole, off, place, [sum[0] / all, sum[1] / all, sum[2] / all]);
}
/** How far the two are slid over one another: squares each way about the place, the farthest slide, and what a square of slide costs (so that where nothing tells, the pieces of cloth decide). */
export const SLIDE = { half: 9, far: 6, cost: 0.004, on: 1 };
/** And from there, slid until thread lies on thread and knot on knot: where what lies about the place in the one is most like the other. So what one steers at is still there when it opens. */
function overlaid(whole: Run, off: Int16Array, place: V3, from: V3): V3 {
  if (SLIDE.on === 0) return from;
  const l = LATTICES[2];
  const [nx, ny, nz] = l.dim;
  const box = [W, H, D];
  const cell = 1 / 128;
  const wide = SLIDE.half * 2;
  const reach = wide + SLIDE.far * 2;
  const laidIn = (n: number, each: (add: (x: number, y: number, z: number) => void) => void): Float32Array => {
    const into = new Float32Array(n * n * n);
    each((x, y, z) => {
      const d = [x, y, z].map((v, c) => (v - box[c] * Math.round(v / box[c])) / cell + n / 2 - 0.5);
      const f = d.map(Math.floor);
      if (f[0] < 0 || f[1] < 0 || f[2] < 0 || f[0] >= n - 1 || f[1] >= n - 1 || f[2] >= n - 1) return;
      for (let c = 0; c < 8; c += 1) into[((f[2] + (c >> 2)) * n + f[1] + ((c >> 1) & 1)) * n + f[0] + (c & 1)] += (c & 1 ? d[0] - f[0] : 1 - d[0] + f[0]) * ((c >> 1) & 1 ? d[1] - f[1] : 1 - d[1] + f[1]) * (c >> 2 ? d[2] - f[2] : 1 - d[2] + f[2]);
    });
    return into;
  };
  const step = l.cell / FINE;
  const mine = laidIn(wide, (add) => {
    for (let z = 0, j = 0; z < nz; z += 1) for (let y = 0; y < ny; y += 1) for (let x = 0; x < nx; x += 1, j += 3) add(x * l.cell + off[j] * step - place[0], y * l.cell + off[j + 1] * step - place[1], (z - nz / 2) * l.cell + off[j + 2] * step - place[2]);
  });
  const hers = laidIn(reach, (add) => {
    for (let o = 0; o < whole.dots.length; o += 4) add(whole.dots[o] + whole.middle[0] + from[0] - place[0], whole.dots[o + 1] + whole.middle[1] + from[1] - place[1], whole.dots[o + 2] + whole.middle[2] + from[2] - place[2]);
  });
  // (By the logarithm, near one in full and less farther off: else one great knot at the edge would decide.)
  const per = whole.d / cell;
  for (let i = 0; i < mine.length; i += 1) mine[i] = Math.log(1 + mine[i] / 8);
  for (let i = 0; i < hers.length; i += 1) hers[i] = Math.log(1 + hers[i] * per * per * per);
  const near = Float32Array.from(mine, (_, i) => {
    const d = [i % wide, Math.floor(i / wide) % wide, Math.floor(i / wide / wide)].reduce((sum, v) => sum + (v + 0.5 - SLIDE.half) * (v + 0.5 - SLIDE.half), 0);
    return Math.max(0, 1 - d / (SLIDE.half * SLIDE.half));
  });
  const alike = (a: number, b: number, c: number): number => {
    let [n, x, y, xx, yy, xy] = [0, 0, 0, 0, 0, 0];
    for (let k = 0, i = 0; k < wide; k += 1) for (let j = 0; j < wide; j += 1) {
      const row = ((k + SLIDE.far - c) * reach + j + SLIDE.far - b) * reach + SLIDE.far - a;
      for (let q = 0; q < wide; q += 1, i += 1) {
        const w = near[i];
        if (w === 0) continue;
        const [u, v] = [mine[i], hers[row + q]];
        n += w;
        x += w * u;
        y += w * v;
        xx += w * u * u;
        yy += w * v * v;
        xy += w * u * v;
      }
    }
    return (xy - (x * y) / n) / Math.sqrt(Math.max(1e-9, (xx - (x * x) / n) * (yy - (y * y) / n))) - SLIDE.cost * Math.sqrt(a * a + b * b + c * c);
  };
  let best = [alike(0, 0, 0), 0, 0, 0];
  const far = SLIDE.far;
  for (let c = -far; c <= far; c += 1) for (let b = -far; b <= far; b += 1) for (let a = -far; a <= far; a += 1) {
    const v = alike(a, b, c);
    if (v > best[0]) best = [v, a, b, c];
  }
  SLID.last = [alike(0, 0, 0), ...best];
  return [from[0] + best[1] * cell, from[1] + best[2] * cell, from[2] + best[3] * cell];
}
/** For the benches: how alike they were as they lay, how alike slid, and by how many squares. */
export const SLID: { last: number[] } = { last: [] };
