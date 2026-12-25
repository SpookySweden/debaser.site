import { wideOf } from './web-hairs';
import { byteOf, RANKS, type Grains } from './web-points';
import { pow } from './web-zoom-law';
import { besideOf, type Room, type Run } from './web-zoom';

/**
 * INTO THE ROPE, its cloth made into points: strands and hairs as `web-hairs.ts` had them before the web of `?journey=1` was woven (`web-weave.ts`). The web under the map is still made and lit so: its bend, its light a depth and its budget were
 * all set by these points (`under-hairs.ts`, `under-pane.ts`). Whoever weaves this one too puts it in here and in `under-near.ts`, and both files go.
 */
/** Its patches: the first is a quarter of a map wide (farther out the map itself is seen). */
export const DEPTHS = { first: 2, last: 5, /** Of its width: how far from its middle a patch reaches. */ ball: 0.66 };
export { wideOf };
type V3 = readonly [number, number, number];

/** `dots`: how many a run may have; `points`: about how many it is shown by. `box`: boxes across a ball. `thin`: how much fewer, `dim`: how much weaker they get as the cloth lies thicker.  `mesh`, `whole`: squares of a run's mesh, and dots along the block's. */
export const HAIRS = { dots: 900_000, points: 300_000, box: 32, thin: 0.4, dim: 0.05, light: 260, /** The usual thickness of a patch's threads (`strewn`), and how far the light goes with them (0: not at all, 1: wholly). */ usual: [0, 0, 5, 40, 250, 500], adapts: 0.8, /** Where it lies thinner than this against the patch's threads, a galaxy is fainter. */ lone: 1.5, /** How much a thread's standing out counts. */ stand: 1.05, /** So many times thicker than the patch's threads is a knot. */ heart: 14, /** And from so many on a galaxy would be lost among the others. */ crowd: 3, /** Thinner than this (against even matter) is a hollow. */ bare: [0, 0, 10, 35, 70, 100], /** 1: each point lies along its strand, as far as the next. */ lines: 1, sure: -0.1, /** How much dimmer a point without a way of its own is, in steps of its byte: 14 are a half. */ lone0: 45, /** Thinner than this share of a hollow's edge is nothing at all. */ none: 0.6, mesh: 128, whole: 128, /** So many steps a patch's dots go on, before others are dealt out about the place. */ goes: 10, /** Squares each way in which its thickness is read, for how it is seen. */ seen: 128, /** Ink by how many doublings of the thickness: from, to. */ cold: [0, 0, -0.5, 1, 2, 3], hot: [0, 0, 8, 11, 12.5, 14.5] };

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
