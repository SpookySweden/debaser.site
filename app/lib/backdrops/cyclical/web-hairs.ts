import { gatherLattice, movesAt } from './web-cloth';
import { FINE } from './web-hull';
import { carriedBy, galaxiesIn, type Galaxies } from './web-galaxies';
import { grownAt, laidOut, NET, netOf, netTo, PER, type Cloth, type Net } from './web-net';
import { RANKS, rankOf, type Grains } from './web-points';
import { CYCLICAL_SEED, hash } from './rails';
import { middleOf, type Warp } from './web-loom';
import { LATTICES, SIDE, type Ripples } from './web-ripples';
import { glideOf } from './web-glide';
import { D, H, pow, W } from './web-zoom-law';
import { FALL, further, growths, lawOf, nearer, newRoom, wholeRun, type Law, type Room, type Run } from './web-zoom';

/**
 * THE WEB'S STRANDS AND HAIRS, as the helper makes them for the page: PATCHES, one to a depth. At 1 a patch is as wide as a map (the block's own coarse run), and each after it a quarter
 * of the one before, down to 5; from farther out one sees the web as `web-cloth.ts` has it. Each is a ball of single points about a place, in a measure of its own (`web-zoom.ts` says how it is gathered). The page asks for the next one while one steers at it.
 */
export const DEPTHS = { first: 1, last: 5, /** Of its width: how far from its middle a patch reaches. */ ball: 0.66 };
/** How wide the picture is that a depth is made for (map widths). 0: the whole box the map lies in, once round (`under-hairs.ts`). */
export const wideOf = (depth: number): number => (depth === 0 ? SIDE : pow(4, 1 - depth));
type V3 = readonly [number, number, number];
/** What one asks for: a depth, about a place. `first`: the block's ripples, once a cycle. */
export type Steered = { /** The net all depths carry is wanted too (once). */ net?: boolean; u: number; n: number; minute: number; /** The minute it runs on to. */ until?: number; /** It goes on where the last one of its depth ends: the same dots, a step further. */ follows?: boolean; place: V3; depth: number; first?: Float32Array; amp?: number };
/** One patch: its points, in boxes that are shares of the ball's width, counted from its middle; `middle`, `ball`: where that is, in map widths. */
export type Patch = { n: number; u: number; minute: number; until: number; depth: number; middle: V3; /** How far it is moved with the galaxy it hangs on (`under-pane.ts`). */ by?: V3; /** And how much of that is the last few cells to its strand. */ slid?: V3; ball: number; grains: Grains; galaxies: Galaxies; /** Its cloth, for the pictures at rest, and the net (`web-still.ts`): the page hands both on to that helper and keeps neither. */ cloth?: Cloth; net?: Net; /** The first: how the page's own points come to where it has them (`web-glide.ts`). */ glide?: Float32Array; ms: number; dots: number; room: number };

/** `dots`: how many a run may have; `points`: about how many it is shown by while one moves, `matter`: this share of them by their matter, all others by the room they stand for: so that a hollow has as many as a rope. `thin`: no hollow counts for thinner than this against even matter. `mesh`, `whole`: squares of a run's mesh, and dots along the block's. */
export const HAIRS = { dots: 900_000, points: 900_000, matter: 0.3, thin: 0.12, box: 32, mesh: 128, whole: 128, /** So many steps a patch's dots go on, before others are dealt out about the place. */ goes: 10, /** Squares each way in which its thickness is read. */ seen: 128, /** Where it lies thinner than this against the patch's threads, a galaxy is fainter; from so many times it on it would be lost among the others. */ lone: 1.5, crowd: 3 };
/** The bytes of a patch's points: how much matter each stands for (a ball's width cubed of even matter is 1), and its heat; both on the logarithm. */
export const BYTES = { much: { from: -26, steps: 14 }, heat: { from: -44, steps: 7 } };
const byte = (v: number, { from, steps }: { from: number; steps: number }): number => Math.max(1, Math.min(255, Math.floor((Math.log2(v) - from) * steps + 0.5)));

/** No points at all: a patch that is seen by its woven leaves alone (`under-hairs.ts`). */
export const NOTHING = (): Grains => ({ brick: 1 / HAIRS.box, count: 0, at: new Uint32Array(0), much: new Uint8Array(0), fold: new Uint8Array(0), box: new Float32Array(0), first: new Uint32Array(1), held: new Float32Array(0) });
/** A run made into points: each anywhere on its cloth, where the net has taken it. */
export function strewn(room: Room, net: number, cloth: Cloth, ball: number, depth: number): { grains: Grains; weigh: (x: number, y: number, z: number) => number } {
  const mark = room.mark();
  const { run: k } = room;
  const F = (): Float32Array => new Float32Array(room.memory.buffer);
  const side = HAIRS.seen;
  const cell = (2.1 * ball) / side;
  const mesh = room.take(32);
  new Int32Array(room.memory.buffer, mesh, 4).set([side, side, side, 0]);
  F().set([-(cell * side) / 2, -(cell * side) / 2, -(cell * side) / 2, 1 / cell], mesh / 4 + 4);
  const thick = room.take(side * side * side * 4);
  const dots = room.take(cloth.dots.byteLength);
  F().set(cloth.dots, dots / 4);
  const cube = (cloth.d / cell) * (cloth.d / cell) * (cloth.d / cell);
  k.laid(mesh, dots, cloth.dots.length / 4, cube, thick);
  const near = new Float32Array(room.memory.buffer, thick, side * side * side).slice();
  // How many points a piece of cloth gets: by the room it stands for, and a share by its matter.
  const { q, r, d } = cloth;
  const parents = q.length / 3;
  const r3 = r * r * r;
  const room1 = new Float32Array(parents);
  let [all, held] = [0, 0];
  for (let i = 0; i < parents; i += 1) {
    const at = [0, 0, 0];
    for (let j = i * r3; j < (i + 1) * r3; j += 1) for (let c = 0; c < 3; c += 1) at[c] += cloth.dots[j * 4 + c] / r3;
    if (at[0] * at[0] + at[1] * at[1] + at[2] * at[2] > ball * ball * 1.1) continue;
    const s = at.map((v) => Math.max(0, Math.min(side - 1, Math.floor(v / cell + side / 2))));
    room1[i] = 1 / Math.max(HAIRS.thin, near[(s[2] * side + s[1]) * side + s[0]]);
    all += room1[i];
    held += 1;
  }
  const many = new Uint8Array(parents);
  let sum = 0;
  for (let i = 0; i < parents; i += 1) {
    if (room1[i] === 0) continue;
    const want = HAIRS.points * ((room1[i] / all) * (1 - HAIRS.matter) + HAIRS.matter / held);
    many[i] = Math.max(1, Math.min(255, Math.floor(want + (hash(i, 61) % 4096) / 4096)));
    sum += many[i];
  }
  const laid = laidOut(room, net, cloth, wideOf(depth), 0, cloth.on !== cloth.dots);
  const counts = room.take(parents);
  new Uint8Array(room.memory.buffer, counts, parents).set(many);
  const out = room.take(sum * 16);
  const on = laid.later === 0 ? 0 : room.take(sum * 16);
  k.sown(laid.carrier, laid.later, cloth.grown[1], laid.q, counts, parents, out, on);
  // In boxes, and in each by rank.
  const f = F();
  const by = 1 / (2 * ball);
  const box = new Int32Array(sum).fill(-1);
  const boxes = HAIRS.box * HAIRS.box * HAIRS.box * RANKS;
  const begin = new Uint32Array(boxes + 1);
  for (let i = 0, o = out / 4; i < sum; i += 1, o += 4) {
    const [x, y, z] = [f[o] * by, f[o + 1] * by, f[o + 2] * by];
    const off = (x * x + y * y + z * z) * 4;
    // (Towards the ball's end they thin away.)
    if (!(off < 1) || (off > 0.6 && (hash(i, 62) % 4096) / 4096 > (1 - off) * 2.5)) continue;
    box[i] = ((Math.floor((z + 0.5) * HAIRS.box) * HAIRS.box + Math.floor((y + 0.5) * HAIRS.box)) * HAIRS.box + Math.floor((x + 0.5) * HAIRS.box)) * RANKS + rankOf(hash(i, 63));
    begin[box[i] + 1] += 1;
  }
  for (let i = 0; i < boxes; i += 1) begin[i + 1] += begin[i];
  const count = begin[boxes];
  const next = begin.slice();
  const [at, go, much, fold] = [new Uint32Array(count), on === 0 ? null : new Uint32Array(count), new Uint8Array(count), new Uint8Array(count)];
  const mass = (d * r * by) * (d * r * by) * (d * r * by);
  let far = 0;
  const cut = (v: number): number => Math.max(0, Math.min(1023, Math.floor((v - Math.floor(v)) * 1024)));
  const go1 = (from: number, to: number): number => {
    const v = Math.max(-511, Math.min(511, Math.round((to - from) * by * HAIRS.box * 128)));
    far = Math.max(far, Math.abs(v));
    return v + 512;
  };
  for (let p = 0, i = 0; p < parents; p += 1) {
    const share = byte(mass / Math.max(1, many[p]), BYTES.much);
    for (let j = 0; j < many[p]; j += 1, i += 1) {
      if (box[i] < 0) continue;
      const to = next[box[i]]++;
      const [o, o2] = [out / 4 + i * 4, on / 4 + i * 4];
      at[to] = ((cut((f[o + 2] * by + 0.5) * HAIRS.box) << 20) | (cut((f[o + 1] * by + 0.5) * HAIRS.box) << 10) | cut((f[o] * by + 0.5) * HAIRS.box)) >>> 0;
      much[to] = share;
      fold[to] = byte(Math.max(1e-30, f[o + 3]), BYTES.heat);
      if (go !== null) go[to] = f[o2] > 1e6 ? 512 * 1049601 : ((go1(f[o + 2], f[o2 + 2]) << 20) | (go1(f[o + 1], f[o2 + 1]) << 10) | go1(f[o], f[o2])) >>> 0;
    }
  }
  const some: number[] = [];
  for (let i = 0; i < boxes; i += RANKS) if (begin[i + RANKS] > begin[i]) some.push(i / RANKS);
  const grains: Grains = { brick: 1 / HAIRS.box, count, at, much, fold, box: new Float32Array(some.length * 3), first: new Uint32Array(some.length * RANKS + 1), held: new Float32Array(some.length) };
  if (go !== null) Object.assign(grains, { go, far: (far * 1.7321) / 128 / HAIRS.box });
  some.forEach((i, j) => {
    for (let r1 = 1; r1 <= RANKS; r1 += 1) grains.first[j * RANKS + r1] = begin[i * RANKS + r1];
    grains.box.set([(i % HAIRS.box) / HAIRS.box - 0.5, (Math.floor(i / HAIRS.box) % HAIRS.box) / HAIRS.box - 0.5, Math.floor(i / HAIRS.box / HAIRS.box) / HAIRS.box - 0.5], j * 3);
  });
  // (How thick it lies about a place, against the patch's threads: half of all its matter lies thicker. 0 to 1.)
  const steps = new Float64Array(256);
  for (const v of near) if (v > 0) steps[Math.max(0, Math.min(255, Math.floor((Math.log2(v) + 13) * 8)))] += v;
  const whole = steps.reduce((a1, v) => a1 + v, 0);
  let [half, so] = [0, 0];
  while (half < 255 && so + steps[half] < whole / 2) so += steps[half++];
  const usual = pow(2, (half + 0.5) / 8 - 13);
  const weigh = (x: number, y: number, z: number): number => {
    const [a1, b1, c1] = [x, y, z].map((v) => Math.floor(v / cell + side / 2));
    if (a1 < 0 || b1 < 0 || c1 < 0 || a1 >= side || b1 >= side || c1 >= side) return 0;
    const v = near[(c1 * side + b1) * side + a1] / Math.max(1e-9, HAIRS.lone * usual);
    // (In a knot they stand so close that each would be lost in the others: there they are fainter again.)
    const over = (v * HAIRS.lone) / HAIRS.crowd;
    return v < 1 ? pow(v, 3.5) : over > 1 ? pow(over, -0.8) : 1;
  };
  room.back(mark);
  return { grains, weigh };
}
/** The block's own run about a place: it goes round, so what lies beside it is laid there again. */
export function unrolled(run: Run, place: V3, reach: number): Run {
  const { q, r, d, dots, on, middle } = run;
  const r3 = r * r * r * 4;
  const box = [W, H, D];
  const per = box.map((v) => Math.round(v / d / r));
  // (Two blocks to every side where it is only half as wide: a ball reaches farther than one.)
  const sides = Array.from({ length: 75 }, (_, c) => [(c % 3) - 1, (Math.floor(c / 3) % 5) - 2, Math.floor(c / 15) - 2]);
  const some: number[] = [];
  for (let i = 0; i < q.length / 3; i += 1) for (let c = 0; c < 75; c += 1) {
    const s = sides[c];
    const off = s.map((v, k) => dots[i * r3 + k] + middle[k] + v * box[k] - place[k]);
    if (off[0] * off[0] + off[1] * off[1] + off[2] * off[2] < reach * reach) some.push(i * 75 + c);
  }
  const q2 = new Int32Array(some.length * 3);
  const a = new Float32Array(some.length * r3);
  const b = on === dots ? a : new Float32Array(some.length * r3);
  some.forEach((v, j) => {
    const i = Math.floor(v / 75);
    const s = sides[v % 75];
    for (let k = 0; k < 3; k += 1) q2[j * 3 + k] = q[i * 3 + k] + s[k] * per[k];
    for (let o = 0; o < r3; o += 1) {
      const by = o % 4 === 3 ? 0 : s[o % 4] * box[o % 4] + middle[o % 4] - place[o % 4];
      a[j * r3 + o] = dots[i * r3 + o] + by;
      b[j * r3 + o] = on[i * r3 + o] + by;
    }
  });
  return { ...run, q: q2, dots: a, on: b, count: a.length / 4, middle: place, above: true };
}
/** A run's cloth, counted from the ball's own middle (`moved`: how far that has gone from the run's). */
function clothFrom({ q, r, d, dots, on }: Run, moved: readonly number[], grown: readonly [number, number]): Cloth {
  const less = (list: Float32Array): Float32Array => {
    const out = list.slice();
    for (let i = 0; i < out.length; i += 4) for (let c = 0; c < 3; c += 1) out[i + c] -= moved[c];
    return out;
  };
  const now = less(dots);
  return { q: q.slice(), r, d, dots: now, on: on === dots ? now : less(on), grown };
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
/** What is handed on and lives longer than the patch is made out here, where it holds only what it is given (`under-hairs.ts` says why). */
const seedsOf = (u: number, n: number) => (k: number): number => hash(CYCLICAL_SEED, 53, u, n, k);
function itself<T>(run: T): () => T {
  return () => run;
}
/** The helper's side: what it has gathered, kept so that the next patch goes on from it. */
export function makeHairs(/** Told of every patch that leaves can be woven of (`web-loom.ts`). */ warp: ((its: Omit<Warp, 'name'>) => void) | null = null): (asked: Steered) => Patch {
  let cycle: { key: string; first: Float32Array; law: Law; amp: number } | null = null;
  let room: Room | null = null;
  let net = 0;
  /** All of one moment: the block, coarse; how far off the page's own web stands from it at the place; and the runs so far. */
  let chain: { minute: number; whole: Run; shift: V3 | null; /** The page's points' way to it. */ glide: Float32Array | null; runs: (Run | undefined)[]; off: Int16Array; /** The steps all of them go, and until when. */ gs: number[]; until: number; /** How far the ball about each has gone along with what is in it. */ moved: number[][] } | null = null;
  const within = (p: V3, q: V3, far: number): boolean => (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]) + (p[2] - q[2]) * (p[2] - q[2]) < far * far;
  return ({ net: tells = false, u, n, minute, until = minute, follows = false, place, depth, first, amp }) => {
    const t0 = performance.now();
    const key = `${u} ${n}`;
    room ??= newRoom(1024);
    let told: Net | undefined;
    if (net === 0) {
      // (The same net in every cycle: its own box has no part in the map.)
      told = netOf(room, CYCLICAL_SEED);
      net = room.take(told.at.byteLength);
      new Float32Array(room.memory.buffer, net, told.at.length).set(told.at);
    }
    if (cycle === null || cycle.key !== key) {
      if (first === undefined || amp === undefined) throw new Error('no ripples to go on from');
      cycle = { key, first, amp, law: lawOf(first, amp, seedsOf(u, n), room) };
      chain = null;
    }
    const top = movesAt(minute);
    const ahead = until > minute ? movesAt(until) : 0;
    if (follows && chain !== null && chain.until === minute && until > minute && chain.gs.length < HAIRS.goes + FALL.steps) {
      const { whole, runs, gs, moved } = chain;
      gs.push(ahead);
      Object.assign(chain, { minute, until, whole: further(cycle.law, whole, null, gs) });
      runs.forEach((run, k) => {
        if (run !== undefined && k > DEPTHS.first) moved[k] = [0, 1, 2].map((c) => (moved[k]?.[c] ?? 0) + driftIn(run, moved[k] ?? [0, 0, 0], DEPTHS.ball * wideOf(k))[c]);
      });
    }
    if (chain === null || chain.minute !== minute) {
      const last: typeof chain = chain;
      const { off } = gatherLattice({ n, u, amp: cycle.amp, at: [cycle.first, cycle.first] } satisfies Ripples, 1, minute, null);
      const gs = [...growths(top), ...(ahead > top ? [ahead] : [])];
      chain = { minute, until, gs, moved: [], whole: wholeRun(cycle.law, gs, HAIRS.whole, [HAIRS.whole, HAIRS.whole / 2, HAIRS.whole / 2], ahead), shift: null, glide: null, runs: [], off };
      // (While it goes on it stays laid over the page's web as it was: laid anew it would leap.)
      if (last !== null && minute > last.minute && minute - last.minute < 9) chain.shift = last.shift;
    }
    const its = chain;
    // (The page's web and this one fall by two laws, and a rope stands up to a hundredth of a map elsewhere: so both are laid over one another at the first place asked for: by the same matter, not by what is alike. Everywhere else the page's points glide to this one (`web-glide.ts`), and from then on all is told in its own places: so it is never slid again.)
    const shift = (its.shift ??= apartAt(its.whole, its.off, place));
    const goal = place.map((v, c) => v - shift[c]) as unknown as V3;
    let above = its.whole;
    for (let k = DEPTHS.first + 1; k <= depth; k += 1) {
      let run = its.runs[k];
      // (Kept while the place still lies well within it; one that is made again takes all finer ones with it.)
      const its1 = run === undefined ? goal : (run.middle.map((v, c) => v + (its.moved[k]?.[c] ?? 0)) as unknown as V3);
      if (run !== undefined && run.steps < its.gs.length - 1 && (follows || within(its1, goal, 0.3 * wideOf(k)))) {
        run = further(cycle.law, run, above, its.gs);
        its.runs[k] = run;
      } else if (run === undefined || (k === depth ? !within(its1, goal, 1e-9) : !within(its1, goal, 0.3 * wideOf(k)))) {
        its.moved.length = k;
        run = nearer(cycle.law, above, goal, (DEPTHS.ball + 0.02) * wideOf(k), its.gs, HAIRS.dots, [HAIRS.mesh, HAIRS.mesh, HAIRS.mesh], ahead);
        its.runs.length = k;
        its.runs[k] = run;
      }
      above = run;
    }
    // (The first is the block's own run itself, about the place.)
    const mine = depth === DEPTHS.first ? unrolled(its.whole, goal, DEPTHS.ball + 0.04) : above;
    if (depth === DEPTHS.first) its.moved[depth] = [0, 0, 0];
    const ball = DEPTHS.ball * wideOf(depth);
    const moved = its.moved[depth] ?? [0, 0, 0];
    // (The leaves are of the moment it begins with: without the step it runs on.)
    if (depth >= DEPTHS.first) warp?.({ over: itself(mine), ground: { law: cycle.law, near: depth === DEPTHS.first ? its.whole : above, far: depth <= DEPTHS.first + 1 ? its.whole : (its.runs[depth - 1] as Run), gs: ahead > top ? its.gs.slice(0, -1) : its.gs.slice(), middle: middleOf(mine, moved), wide: wideOf(depth), depth } });
    const about = mine.middle.map((v, c) => v + moved[c]) as unknown as V3;
    const cloth = clothFrom(mine, moved, [grownAt(minute), grownAt(until)]);
    const { grains, weigh } = strewn(room, net, cloth, ball, depth);
    const parent = depth <= DEPTHS.first + 1 ? null : (its.runs[depth - 1] as Run);
    const had = parent === null ? clothOf(its.off) : carriedBy(parent);
    const less = parent === null ? mine.middle.map((v, c) => v + shift[c]) : mine.middle.map((v, c) => v - parent.middle[c]);
    const threads = new Float32Array(room.memory.buffer, net, NET.dim[0] * NET.dim[1] * NET.dim[2] * 4);
    const galaxies = galaxiesIn(mine, depth, hash(CYCLICAL_SEED, 59, u, n), (x, y, z, out) => {
      if (!had(x, y, z, out)) return false;
      for (let c = 0; c < 3; c += 1) out[c] -= less[c];
      return true;
    }, weigh, cycle.first, cycle.amp, moved, [netTo(threads, (mine.d * PER) / wideOf(depth), cloth.grown[0]), netTo(threads, (mine.d * PER) / wideOf(depth), cloth.grown[1])]);
    // (Read where the chain begins, and kept while it goes on: both webs run on alike.)
    if (depth === DEPTHS.first) its.glide ??= glideOf(its.whole, its.off, shift);
    return { n, u, minute, until, depth, ...(depth === DEPTHS.first && its.glide !== null ? { glide: its.glide.slice() } : {}), middle: about.map((v, c) => v + shift[c]) as unknown as V3, ball, grains, galaxies, cloth, ...(tells && told !== undefined ? { net: told } : {}), ms: performance.now() - t0, dots: mine.count, room: room.most() };
  };
}

/** Where the page's own web has a piece of the block's cloth. */
function clothOf(off: Int16Array): (x: number, y: number, z: number, out: Float64Array) => boolean {
  const l = LATTICES[1];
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
export function apartAt(whole: Run, off: Int16Array, place: V3): V3 {
  const l = LATTICES[1];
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
/** How far the two are slid over one another: squares each way about the place, the farthest slide, and what a square of slide costs (so that where nothing tells, the pieces of cloth decide). `knot`: how much it counts that as much lies at the very place, `core` squares about it, as in the page's web: else what is alike all about can win, and the knot one steers at goes out as it opens. `on`: 0 since the points glide: what is alike is often another rope (at the greatest knot 0.047 of a map off), and the same matter must come to the same place. */
export const SLIDE = { half: 9, far: 6, cost: 0.004, on: 0, knot: 0.5, core: 2.6 };
/** And from there, slid until thread lies on thread and knot on knot: where what lies about the place in the one is most like the other. So what one steers at is still there when it opens. */
function overlaid(whole: Run, off: Int16Array, place: V3, from: V3): V3 {
  if (SLIDE.on === 0) return from;
  const l = LATTICES[1];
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
  // (How much lies at the place itself, in the one and in the other slid by so much.)
  const core: number[][] = [];
  for (let k = -3; k < 3; k += 1) for (let j = -3; j < 3; j += 1) for (let i = -3; i < 3; i += 1) if ((i + 0.5) * (i + 0.5) + (j + 0.5) * (j + 0.5) + (k + 0.5) * (k + 0.5) < SLIDE.core * SLIDE.core) core.push([i, j, k]);
  const lies = (list: Float32Array, n: number, a: number, b: number, c: number): number => Math.log(1 + core.reduce((sum, [i, j, k]) => sum + Math.exp(list[((n / 2 + k - c) * n + n / 2 + j - b) * n + n / 2 + i - a]) - 1, 0) / core.length);
  const own = lies(mine, wide, 0, 0, 0);
  const held = (a: number, b: number, c: number): number => (own > 0.7 ? SLIDE.knot * Math.min(1, lies(hers, reach, a, b, c) / own) : 0);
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
    return (xy - (x * y) / n) / Math.sqrt(Math.max(1e-9, (xx - (x * x) / n) * (yy - (y * y) / n))) - SLIDE.cost * Math.sqrt(a * a + b * b + c * c) + held(a, b, c);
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
