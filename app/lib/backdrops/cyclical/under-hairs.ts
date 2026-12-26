import { GROW, movesAt } from './web-cloth';
import { PATCHES as DEPTHS } from './under-words';
import { HAIRS, NOTHING, unrolled, wideOf, type Patch } from './web-hairs';
import type { Warp } from './web-loom';
import { threadRoom } from './web-weave';
import { LATTICES, SIDE } from './web-ripples';
import { bent, levelOf, softened, stoodOut, type Level, type Seeker } from './under-bend';
import { liesOf } from './under-cloth';
import { CYCLICAL_SEED, hash } from './rails';
import { scaleOf } from './web-moment';
import { boxLawOf, boxRun, FALL, further, growths, lawOf, nearer, wholeRun, type Law, type Room, type Run } from './web-zoom';

/**
 * INTO THE ROPE, what the helper makes: PATCHES of the web (`web-zoom.ts` gathers them) with the map's galaxies on their threads (`under-bend.ts`): a run and the bend that belongs to it, of which the looms weave
 * the leaves (`warp`, `web-loom.ts`). ONE CLOTH: the same leaves by the same law as on the way in from the whole, laid by the bend the galaxies' threads were found with.
 *
 * All patches of a CHAIN hang on one another and are of one minute. The bend is chosen once for a chain. As the hour runs the chain goes on (`follows`) with the same bend, so that the piece of cloth a galaxy
 * was brought to stays its own; what the galaxy itself moves meanwhile the page adds, for the whole patch at once (`under-pane.ts`).
 */
type V3 = readonly [number, number, number];
export type UnderAsked = {
  u: number;
  n: number;
  /** The cycle's own (`PBH SPREAD`), for its ripples. */
  spread: number;
  minute: number;
  until: number;
  depth: number;
  /** The chain goes on where it ends: the same dots a step further. */
  follows?: boolean;
  /** Begun again from the map as it is now. */
  anew?: boolean;
  /** Which galaxy of the map is steered at, and how far from it the patch's middle is to lie. */
  pin: number;
  by: readonly [number, number];
  /** How far the coarser cloth has been moved to lie under that galaxy: this one is made of what lies there now (map widths). */
  slid?: V3;
  /** Where the map's galaxies are at `minute` (x, y, and how deep: NaN, it is told none yet; x NaN: gone), three each. With every chain begun anew. */
  map?: Float32Array;
  /** The block's ripples, once a cycle. */
  first?: Float32Array;
  amp?: number;
  /** Depth 0, the whole box the map lies in: its ripples and the shape's middle, once a cycle. */
  box?: { at: Float32Array; centre: V3 };
};
export type UnderPatch = Patch & { /** As it was asked for (`UnderAsked.slid`): `at` is counted from there. */ asked: V3; pin: number; /** Where the pinned galaxy stood in the patch's own space at `minute`, and how far its piece of cloth goes till `until`. */ at: V3; goes: V3; /** With a chain begun anew: how deep each galaxy's thread lies. */ depths: Float32Array | null; /** The light's scale, once a cycle (`scaleOf`). */ light: number; /** Of the whole box: the shape's middle. */ centre?: V3 };

/** The first patch that has a run and a level of the bend of its own: the one before it is the whole block, bent by the whole map's level. */
const FINER = 2;
/** So many dots a patch's run may have: it is not seen itself, it only pushes the leaves. */
const DOTS = 220_000;
/** THE WHOLE BOX, coarse: so many dots along it. A patch of it holds every place, for it goes round. And so far beside the map its bend has died away (map widths): there another web lies than the map shown again. */
const WHOLE = 128;
const ROUND = 9;
const BESIDE = 0.1;
/** How crowded a galaxy must stand to be on a thread: with so many of the middle one's neighbours, within so many cells of the whole map. */
const CROWD = { of: 0.7, within: 6 / 600 };
/** Which of the map's galaxies stand on threads. */
export function onThreads(map: Float32Array): Uint8Array {
  const n = map.length / 3;
  const { within } = CROWD;
  const [nx, ny] = [Math.floor(1 / within), Math.floor(0.5 / within)];
  const first = new Uint32Array(nx * ny + 1);
  const cell = (i: number): number => Math.min(ny - 1, Math.floor(map[i * 3 + 1] / within)) * nx + Math.min(nx - 1, Math.floor(map[i * 3] / within));
  for (let i = 0; i < n; i += 1) if (!Number.isNaN(map[i * 3])) first[cell(i) + 1] += 1;
  for (let i = 1; i < first.length; i += 1) first[i] += first[i - 1];
  const next = first.slice();
  const list = new Int32Array(first[first.length - 1]);
  for (let i = 0; i < n; i += 1) if (!Number.isNaN(map[i * 3])) list[next[cell(i)]++] = i;
  const many = new Uint16Array(n);
  for (let i = 0; i < n; i += 1) {
    if (Number.isNaN(map[i * 3])) continue;
    const at = cell(i);
    for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) {
      const c = (((Math.floor(at / nx) + b + ny) % ny) * nx) + (((at % nx) + a + nx) % nx);
      for (let j = first[c]; j < first[c + 1]; j += 1) {
        const dx = map[list[j] * 3] - map[i * 3];
        const dy = map[list[j] * 3 + 1] - map[i * 3 + 1];
        const [x, y] = [dx - Math.round(dx), dy - 0.5 * Math.round(dy * 2)];
        if (x * x + y * y < within * within) many[i] += 1;
      }
    }
  }
  const sorted = many.filter((_, i) => !Number.isNaN(map[i * 3])).sort();
  const least = CROWD.of * sorted[sorted.length >> 1];
  return Uint8Array.from(many, (v, i) => (!Number.isNaN(map[i * 3]) && v >= least ? 1 : 0));
}

type Chain = { minute: number; until: number; gs: number[]; whole: Run; box: Run | null; map: Float32Array; on: Uint8Array; depths: Float32Array | null; /** By depth; the whole map's first. */ levels: Level[]; runs: (Run | undefined)[]; /** Which galaxy each was made about, where its cloth's piece is now (unbent), and how far its middle lies from it. */ pins: (Pin | undefined)[] };
type Pin = { dot: number; piece: V3; by: readonly [number, number]; slid: V3 };

const shortest = (d: number, span: number): number => d - span * Math.round(d / span);
/** Where a place was before the bend. */
function unbent(levels: readonly Level[], at: V3): V3 {
  const back = [...at];
  const p = [0, 0, 0];
  for (let turn = 0; turn < 14; turn += 1) {
    for (let c = 0; c < 3; c += 1) p[c] = back[c];
    bent(levels, p);
    for (let c = 0; c < 3; c += 1) back[c] += at[c] - p[c];
  }
  return back as unknown as V3;
}
const bentAt = (levels: readonly Level[], at: V3): V3 => {
  const p = [...at];
  bent(levels, p);
  return p as unknown as V3;
};
/** How far the cloth about a place goes in the run's last step. */
function goesBy(run: Run, place: V3): V3 {
  const { dots, on, middle } = run;
  const [X, Y, Z] = [0, 1, 2].map((c) => place[c] - middle[c]);
  const sum = [0, 0, 0];
  let all = 1e-12;
  // (The nearest few count: by the sixth power of how far off they lie.)
  const soft = run.d * run.d * 0.04;
  for (let o = 0; o < dots.length; o += 4) {
    const [x, y, z] = [dots[o] - X, dots[o + 1] - Y, dots[o + 2] - Z];
    const q = soft / (x * x + y * y + z * z + soft);
    if (q < 0.002) continue;
    const w = q * q * q;
    all += w;
    for (let c = 0; c < 3; c += 1) sum[c] += w * (on[o + c] - dots[o + c]);
  }
  return [sum[0] / all, sum[1] / all, sum[2] / all];
}

/** Level 1, the whole map's: and how deep each galaxy's thread lies, for those that aren't told a depth yet. */
function wholeLevel(chain: Chain, pin: number): void {
  const { map, on, whole } = chain;
  const cell = 1 / 512;
  const lies = liesOf(whole, [0.5, 0.25, 0], [512, 256, 32], cell, 6, null);
  const who: number[] = [];
  for (let i = 0; i < on.length; i += 1) if (on[i] === 1) who.push(i);
  // (The one steered at comes to its rope here already, gently and from far: a patch can't move cloth so far within its own rim. One that stands loose too, if there is a rope within reach; else it waits for its hair.)
  if (on[pin] === 0) who.push(pin);
  // (How deep its rope lies is free: the page lays the web in the plane one looks at.)
  const was = map[pin * 3 + 2];
  map[pin * 3 + 2] = NaN;
  const seekers: Seeker[] = who.map((i) => ({ at: [map[i * 3], map[i * 3 + 1], map[i * 3 + 2]], much: i === pin ? 4 : 1, pin: i === pin }));
  const { level, threads } = levelOf(1, lies, seekers, { from: [0, 0], cell: 1 / 256, nx: 256, ny: 128, round: true, middle: [0.5, 0.25, 0], deep: 0.5, ball: 0 }, 1, 0.45);
  chain.levels = [level];
  if (on[pin] === 0 && !Number.isNaN(threads[(who.length - 1) * 3])) on[pin] = 1;
  const { depths } = chain;
  const its = threads[who.indexOf(pin) * 3 + 2];
  if (depths === null) {
    map[pin * 3 + 2] = Number.isNaN(its) ? was : its;
    return;
  }
  // (A loose one lies as deep as the threads round it: on squares of a fiftieth of a map, run together.)
  const [nx, ny] = [50, 25];
  let [sum, all] = [new Float64Array(nx * ny), new Float64Array(nx * ny).fill(1e-9)];
  const at = (i: number): number => Math.min(ny - 1, Math.floor(map[i * 3 + 1] * nx)) * nx + Math.min(nx - 1, Math.floor(map[i * 3] * nx));
  who.forEach((i, k) => {
    if (Number.isNaN(threads[k * 3])) return;
    depths[i] = threads[k * 3 + 2];
    sum[at(i)] += depths[i];
    all[at(i)] += 1;
  });
  for (let turn = 0; turn < 2; turn += 1) [sum, all] = [sum, all].map((list) => list.map((_, c) => {
    let s = 0;
    for (let b = -1; b <= 1; b += 1) for (let a = -1; a <= 1; a += 1) s += list[((Math.floor(c / nx) + b + ny) % ny) * nx + (((c % nx) + a + nx) % nx)];
    return s / 9;
  })) as [Float64Array<ArrayBuffer>, Float64Array<ArrayBuffer>];
  for (let i = 0; i < on.length; i += 1) if (Number.isNaN(depths[i]) && !Number.isNaN(map[i * 3])) depths[i] = sum[at(i)] / all[at(i)];
  for (let i = 0; i < on.length; i += 1) if (!Number.isNaN(map[i * 3])) map[i * 3 + 2] = depths[i];
}

/** What the web under the map hangs on now, for whoever goes on from it (`toward-make.ts`): its runs by depth, the galaxy steered at, and where that one's own piece of cloth is (unbent). `steps`: so many of `gs` lie before now. */
export type UnderCloth = { law: Law; gs: readonly number[]; steps: number; runs: readonly (Run | undefined)[]; pin: number; at: V3 | null; /** The bend all of it is laid by, and where that takes this piece. */ levels: readonly Level[]; to: V3 | null };
/** The helper's side: kept, what it has gathered. */
export function makeUnder(/** Told of every patch, for the looms. */ warp: ((its: Omit<Warp, 'name'>) => void) | null = null): { patch: (asked: UnderAsked) => UnderPatch; cloth: () => UnderCloth | null } {
  let cycle: { key: string; law: Law; light: number; box: { law: Law; centre: V3 } | null } | null = null;
  let room: Room | null = null;
  let chain: Chain | null = null;
  const top = (minute: number): number => movesAt(minute, GROW);
  const cloth = (): UnderCloth | null => {
    if (cycle === null || chain === null) return null;
    const { gs, minute, until, runs, whole, pins } = chain;
    const last = pins.filter((it) => it !== undefined).at(-1);
    return { law: cycle.law, gs, steps: gs.length - (until > minute ? 2 : 1), runs: [undefined, whole, ...runs.slice(FINER)], pin: last?.dot ?? -1, at: last?.piece ?? null, levels: chain.levels.slice(), to: last === undefined ? null : bentAt(chain.levels, last.piece) };
  };
  const patch = ({ u, n, minute, until, depth, follows = false, anew = false, pin, by, map, first, amp, box, slid = [0, 0, 0] }: UnderAsked): UnderPatch => {
    const t0 = performance.now();
    room ??= threadRoom();
    const key = `${u} ${n}`;
    if (cycle === null || cycle.key !== key) {
      if (first === undefined || amp === undefined) throw new Error('no ripples to go on from');
      cycle = { key, law: lawOf(first, amp, seedsOf(u, n), room), light: scaleOf(amp).light, box: null };
      chain = null;
    }
    const { law } = cycle;
    let told = false;
    if (follows && !anew && chain !== null && chain.until === minute && until > minute && chain.gs.length < HAIRS.goes + FALL.steps) {
      chain.runs.forEach((run, k) => {
        const its = (chain as Chain).pins[k];
        if (run !== undefined && its !== undefined) its.piece = goesBy(run, its.piece).map((v, c) => v + its.piece[c]) as unknown as V3;
      });
      chain.gs.push(top(until));
      Object.assign(chain, { minute, until, whole: further(law, chain.whole, null, chain.gs) });
    } else if (chain === null || anew || chain.minute !== minute) {
      if (map === undefined) throw new Error('no map to go by');
      const gs = [...growths(top(minute)), ...(until > minute ? [top(until)] : [])];
      const its = map.slice();
      let asks = false;
      for (let i = 0; i < its.length && !asks; i += 3) asks = !Number.isNaN(its[i]) && Number.isNaN(its[i + 2]);
      chain = { minute, until, gs, box: null, whole: wholeRun(law, gs, HAIRS.whole, [HAIRS.whole, HAIRS.whole / 2, HAIRS.whole / 2], top(until)), map: its, on: onThreads(its), depths: asks ? new Float32Array(its.length / 3).fill(NaN) : null, levels: [], runs: [], pins: [] };
      wholeLevel(chain, pin);
      told = asks;
    }
    const its = chain;
    if (depth === 0) {
      const amp1 = law.amp;
      const [{ from }] = LATTICES;
      if (box !== undefined) cycle.box = { law: boxLawOf(box.at, Math.round(Math.cbrt(box.at.length)), SIDE, from, amp1, () => 0, room), centre: box.centre };
      if (cycle.box === null) throw new Error('no box to go on from');
      if (its.box === null) its.box = boxRun(cycle.box.law, its.gs, WHOLE, SIDE, from, top(its.until));
      else if (its.box.steps < its.gs.length - 1) its.box = boxRun(cycle.box.law, its.gs, WHOLE, SIDE, from, top(its.until));
      const run = its.box;
      const middle = run.middle;
      warp?.({ over: itself(run), bend: { levels: [{ ...its.levels[0], beside: BESIDE }], to: middle }, ground: { law: cycle.box.law, near: run, far: run, gs: its.until > its.minute ? its.gs.slice(0, -1) : its.gs.slice(), middle, wide: SIDE, depth: 0 } });
      return { n, u, minute: its.minute, until: its.until, depth: 0, middle, asked: [0, 0, 0], ball: ROUND, grains: NOTHING(), galaxies: NONE(), ms: performance.now() - t0, dots: run.count, room: room.most(), pin, at: middle, goes: [0, 0, 0], depths: null, light: cycle.light, centre: cycle.box.centre };
    }
    // (The piece of cloth it stands on, where what is coarser has been moved under it.)
    const at = [0, 1, 2].map((c) => its.map[pin * 3 + c] - slid[c]) as unknown as V3;
    if (Number.isNaN(at[0])) throw new Error('that galaxy is gone');
    let above = its.whole;
    for (let k = FINER; k <= depth; k += 1) {
      const wide = wideOf(k);
      const run = its.runs[k];
      const last = its.pins[k];
      // (A coarser one is kept while what is steered at still lies well within it. One that is made again takes all finer ones with it.)
      const off = last === undefined ? Infinity : Math.max(...[0, 1].map((c) => Math.abs(shortest(at[c] + by[c] - its.map[last.dot * 3 + c] + last.slid[c] - last.by[c], c === 0 ? 1 : 0.5)))) / wide;
      if (run !== undefined && last !== undefined && run.steps < its.gs.length - 1 && (follows || off < 0.3)) its.runs[k] = further(law, run, above, its.gs);
      else if (run === undefined || last === undefined || (k === depth ? off > 1e-6 || last.dot !== pin : off > 0.3)) {
        its.runs.length = k;
        its.pins.length = k;
        its.levels.length = k - 1;
        const middle: V3 = [at[0] + by[0], at[1] + by[1], at[2]];
        const made = nearer(law, above, unbent(its.levels, middle), (DEPTHS.ball + 0.03) * wide, its.gs, DOTS, [HAIRS.mesh, HAIRS.mesh, HAIRS.mesh], top(its.until));
        its.runs[k] = made;
        its.levels.push(newLevel(its, made, k, pin, at, by));
        its.pins[k] = { dot: pin, piece: unbent(its.levels, at), by, slid };
      }
      above = its.runs[k] as Run;
    }
    // (At the first depth it is the block itself, about whatever place is asked for.)
    const mine = depth < FINER ? { dot: pin, piece: unbent(its.levels.slice(0, 1), at), by, slid } : (its.pins[depth] as Pin);
    const levels = its.levels.slice(0, depth);
    // (Where the galaxy's own piece of cloth is now, and where it goes.)
    const now = bentAt(levels, mine.piece);
    const step = goesBy(above, mine.piece);
    const then = bentAt(levels, mine.piece.map((v, c) => v + step[c]) as unknown as V3);
    const ball = DEPTHS.ball * wideOf(depth);
    const [whole, near] = [its.whole, above];
    const middle: V3 = [now[0] + mine.by[0], now[1] + mine.by[1], now[2]];
    const from = unbent(levels, middle);
    // (Its dots about there are laid out only for as long as it takes to say which leaves end here.)
    const over = depth < FINER ? wholeAbout(whole, from) : nearAbout(near, from);
    // (The leaves are of the minute it begins with: without the step it runs on.)
    warp?.({ over, bend: { levels: levels.slice(), to: middle }, ground: { law, near: above, far: depth <= FINER ? its.whole : (its.runs[depth - 1] as Run), gs: its.until > its.minute ? its.gs.slice(0, -1) : its.gs.slice(), middle: from, wide: wideOf(depth), depth } });
    return { n, u, minute: its.minute, until: its.until, depth, middle, asked: mine.slid, ball, grains: NOTHING(), galaxies: NONE(), ms: performance.now() - t0, dots: above.count, room: room.most(), pin: mine.dot, at: now, goes: [0, 1, 2].map((c) => then[c] - now[c]) as unknown as V3, depths: told ? its.depths : null, light: cycle.light };
  };
  return { patch, cloth };
}
/**
 * WHAT IS HANDED ON AND LIVES LONGER THAN THE PATCH is made out here, where it sees only what it is given. Written inside `patch` such a function holds all that one has in hand there: the ripples' seeds held the first chain of runs for good, 100 MB (found in a heap's snapshot).
 */
const seedsOf = (u: number, n: number) => (k: number): number => hash(CYCLICAL_SEED, 53, u, n, k);
const itself = (run: Run) => (): Run => run;
const wholeAbout = (whole: Run, from: V3) => (): ReturnType<typeof unrolled> => unrolled({ ...whole, on: whole.dots }, from, DEPTHS.ball + 0.06);
const nearAbout = (near: Run, from: V3) => (): ReturnType<typeof fromThere> => fromThere(near, from);
/** A run whose dots are counted from another middle: which of its pieces end near that is read off them (`leavesOf`). */
const fromThere = (run: Run, from: V3): Pick<Run, 'q' | 'r' | 'd' | 'dots'> => {
  const by = run.middle.map((v, c) => v - from[c]);
  return { q: run.q, r: run.r, d: run.d, dots: run.dots.map((v, i) => (i % 4 === 3 ? v : v + by[i % 4])) };
};
const NONE = (): Patch['galaxies'] => ({ name: new Float64Array(0), light: new Float32Array(0), was: new Float32Array(0), at: new Float32Array(0), go: new Float32Array(0), weight: new Float32Array(0), known: new Uint8Array(0), lives: new Float32Array(0) });
/** A patch's own level: for the galaxies in it, about the one steered at. */
function newLevel({ levels, map, on }: Chain, run: Run, k: number, pin: number, at: V3, by: readonly [number, number]): Level {
  const wide = wideOf(k);
  const cell = wide / 288;
  const laid = softened(softened(liesOf(run, at, [330, 196, 48], cell, 3, (p) => bent(levels, p), unbent(levels, at))));
  // (First which rope: by how thick it is alone. Finer, and for one in a hollow from the start: which strand, by how far it stands out.)
  const lies = k === FINER && on[pin] === 1 ? laid : stoodOut(laid);
  const seekers: Seeker[] = [];
  for (let i = 0; i < on.length; i += 1) {
    if (Number.isNaN(map[i * 3]) || (i !== pin && on[i] === 0 && k === FINER)) continue;
    const [x, y, z] = [shortest(map[i * 3] - map[pin * 3], 1), shortest(map[i * 3 + 1] - map[pin * 3 + 1], 0.5), map[i * 3 + 2] - map[pin * 3 + 2]];
    if (Math.abs(x) > 0.56 * wide || Math.abs(y) > 0.33 * wide || Math.abs(z) > 0.08 * wide) continue;
    seekers.push({ at: [at[0] + x, at[1] + y, at[2] + z], much: i === pin ? 4 : 1, pin: i === pin });
  }
  // (Nothing is left of it at the patch's own edge.)
  const ball = DEPTHS.ball * wide - Math.sqrt(by[0] * by[0] + by[1] * by[1]);
  return levelOf(k, lies, seekers, { from: [at[0] - 0.7 * wide, at[1] - 0.7 * wide], cell: wide / 80, nx: 113, ny: 113, round: false, middle: at, deep: 1.4 * wide, ball: Math.max(0.3 * wide, ball) }, wide, 0.4).level;
}
