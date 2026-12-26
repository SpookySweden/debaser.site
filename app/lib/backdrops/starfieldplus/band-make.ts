/**
 * THE NEAR WAYS, THE BAND ALL ROUND, being made: every line of sight from one sun, its galaxy's suns added up along it, dimmed by the dust before them, and the points of light that stand for them (`skySteps`). Some 1.3 seconds'
 * work: for a thread of its own (`band-helper.ts`), so a file here never leads to the one that starts it. No clock and no chance: the same sky for everybody.
 */
import { foldsAt, foldsBySlices } from './nebula/folds';
import type { SkyField } from './starsky';

/** A sky that is made: how bright each way is and how much of that is hot young suns' light; the light of its brightest seventieth, what an eye grown used to it calls bright; how much of the light of the galaxy's heart comes through as far as from there (`veil`); its grains, by the part of the sky they lie in: a way (three numbers), how bright, how hot, how wide the eye must be open. */
export type Sky = { old: Float32Array; young: Float32Array; eye: number; veil: Float32Array; grains: Float32Array[]; /** How much of the even light under its points it has (`evenOf`). */ even: number };
export const SIDE = 96;
const WAYS = 6 * SIDE * SIDE;
/**
 * The line of sight: so many steps, each so much longer than the last, out to 2.4 radii; how much the dust on it hides; how large a block of its folds is, as a share of how far off it lies (stirred gas has folds
 * of every size, and an eye makes out those that are as wide as this from where it is), and how much flatter than wide they lie, as all the disc's gas does; how the sum becomes light. `most`: of the light of its
 * suns too close together to tell apart, so little, and only where they are thickest: the band is points. (Smooth light was a brown smoke before one.)
 */
export const LINE = { steps: 20, first: 0.012, growth: 1.245, hides: 76, fold: 1.8, flat: 3, gain: 2, bend: 3.4, most: 50 };
/** How high the suns and the dust stand over a spiral's plane, in its radii: as the galaxy is drawn from outside and on the way in (its field has the suns 0.118 high: a wall, not a band); the dust half as high. */
const THIN = { stars: 1 / 0.045 - 1 / 0.118, dust: 1 / 0.024 - 1 / 0.041 };
const smooth = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** So many lines of sight, and so many of its grains, in one piece of the work. */
const A_PIECE = 256;
/** The band is suns: so many ways round, each with its own turn at being lit and its own light; the dust before them puts them out. */
const GRAINS = 560_000;
const DEALT = 4000;
/**
 * How bright a grain is: as real suns are counted, so many times more faint ones than bright. Of all there are, those brighter than `b` are (least / b) ** steep: one in ten is as bright as can be, more than half of them are not twice
 * the faintest. (All between four tenths and the whole, as they were, they were a wall.)
 */
export const LAW = { least: 0.17, steep: 1.3 };
/** They are kept by the part of the sky they lie in, so many to a side of each of its six faces (so those behind one cost nothing). */
export const BINS = 8;
/** Looking away from the heart the sky is darker, and the eye opens: so many times at the most. */
export const OPENS = 1.9;
function wayOf(n: number, out: Float64Array): void {
  const face = Math.floor(n / (SIDE * SIDE));
  const u = (((n % SIDE) + 0.5) / SIDE) * 2 - 1;
  const v = (((Math.floor(n / SIDE) % SIDE) + 0.5) / SIDE) * 2 - 1;
  const [x, y, z] = face === 0 ? [1, v, u] : face === 1 ? [-1, v, u] : face === 2 ? [u, 1, v] : face === 3 ? [u, -1, v] : face === 4 ? [u, v, 1] : [u, v, -1];
  const l = Math.hypot(x, y, z);
  [out[0], out[1], out[2]] = [x / l, y / l, z / l];
}
const read = { stars: 0, young: 0, gas: 0, dust: 0 };
/**
 * The folds at a place, their block TURNED so that no side of it stands up or lies along the plane. (Unturned it came round again straight over itself every two and a half degrees: one gap in the dust, over and over, was an upright
 * dark column through the band's whole height.)
 */
const foldsTurned = (folds: Uint8Array, x: number, y: number, z: number): number => foldsAt(folds, 0.36 * x + 0.48 * y - 0.8 * z, 0.6 * y - 0.8 * x, 0.48 * x + 0.64 * y + 0.6 * z);
/** How thick the threads are at a place so far off (all in blocks a radius wide): of the size an eye makes out from here, great lanes and what frays from them. 1 on the whole. */
function threadsAt(folds: Uint8Array, x: number, y: number, z: number, t: number): number {
  const one = 1 / (t * LINE.fold), fine = one * 2.7, up = y * LINE.flat;
  const f = 0.6 * foldsTurned(folds, x * one, up * one, z * one) + 0.4 * foldsTurned(folds, x * fine, up * fine, z * fine);
  return 24 * f ** 10;
}
const line = new Float64Array(3);
/** One sky as it is being made: the galaxy's gas and suns by place, its radius, and where it is seen from. */
export type Making = { field: SkyField; radius: number; /** Its suns lie in a disc. */ spiral: boolean; /** How much its dust hides. */ hides: number; x: number; y: number; z: number; folds: Uint8Array; veil: Float32Array; old: Float32Array; young: Float32Array; /** How much dust lies on each way, its folds left out. */ dim: Float32Array; eye: number; bins: number[][] };
/** The block of stirred gas its dust lies in: made once. */
let block: Uint8Array | null = null;
/** The sky of one place, a piece at a time. */
export function* skySteps(field: SkyField, radius: number, x: number, y: number, z: number, age: number): Generator<void, Sky, void> {
  if (block === null) block = yield* foldsBySlices();
  // (Much of an old galaxy's dust is gone into its suns: half of it stands before its heart still.)
  const hides = LINE.hides * (1 - 0.5 * smooth(0.45, 0.95, age)), spiral = (field as { readonly kind?: string }).kind === 'spiral';
  const band: Making = { field, radius, spiral, hides, veil: new Float32Array(WAYS), x, y, z, folds: block, old: new Float32Array(WAYS), young: new Float32Array(WAYS), dim: new Float32Array(WAYS), eye: 0, bins: Array.from({ length: 6 * BINS * BINS }, () => []) };
  for (let at = 0; at < WAYS; at += A_PIECE) { waysOf(band, at, Math.min(WAYS, at + A_PIECE)); yield; }
  band.eye = Float32Array.from(band.old).sort()[Math.floor(WAYS * 0.985)];
  for (let at = 0; at < GRAINS; at += DEALT) { grainsOf(band, at, Math.min(GRAINS, at + DEALT)); yield; }
  return { old: band.old, young: band.young, eye: band.eye, veil: band.veil, grains: band.bins.map(byNeed), even: (field as { readonly kind?: string }).kind === 'dwarf' ? evenOf(band.old, band.eye) : 1 };
}
/**
 * The even light under a band's points (`LINE.most`) is for where its suns are too close together to tell apart: in a disc's sky, a narrow place. A SMALL GALAXY has no band: seen from inside it is nearly as bright one way as another,
 * so all of it was "thickest", with the dust as holes in it, grey blotches over the whole sky. Such a sky has no more of that light on the whole than a disc's has (`DISC` of 1; those measured have 1.4 to 2.1 of 255, small galaxies 3 to 6), and the evener it is the sooner none.
 */
const DISC = 2.1 / 255;
export function evenOf(old: Float32Array, eye: number): number {
  if (eye <= 0) return 0;
  let all = 0;
  for (const light of old) all += Math.max(0, (LINE.most / 255) * lightOfBand(light / eye) ** 2 - FAINT);
  return Math.min(1, ((DISC * old.length) / Math.max(1e-9, all)) ** 6);
}
/** So faint a light under its suns is none (a share of all there is). */
export const FAINT = 0.008;
/** A part's grains, those an eye sees first before the rest. */
function byNeed(one: number[]): Float32Array {
  const many = one.length / 6, order = Array.from({ length: many }, (_, k) => k).sort((a, b) => one[a * 6 + 5] - one[b * 6 + 5]), out = new Float32Array(one.length);
  order.forEach((from, to) => { for (let c = 0; c < 6; c += 1) out[to * 6 + c] = one[from * 6 + c]; });
  return out;
}
/** The light and the dust along so many lines of sight. */
function waysOf(band: Making, from: number, end: number): void {
  const { field, radius, spiral, hides } = band, wide = 1 / radius, heartOff = Math.hypot(band.x, band.y, band.z) * wide;
  for (let way = from; way < end; way += 1) {
    wayOf(way, line);
    let t = 0, step = LINE.first, clear = 1, old = 0, young = 0, dim = 0, veil = 1;
    for (let k = 0; k < LINE.steps && clear > 0.02; k += 1) {
      const d = (t + step / 2) * radius;
      const px = band.x + line[0] * d, py = band.y + line[1] * d, pz = band.z + line[2] * d;
      // (Dust outlasts the gas it came with: an old galaxy has its black lanes still.)
      read.dust = 0;
      const at = field.at(px, py, pz, read);
      const over = Math.abs(py) * wide;
      const gas = at.gas ?? 0, dust = spiral ? read.dust * Math.exp(-over * THIN.dust) : read.dust;
      const light = (spiral ? at.stars * Math.exp(-over * THIN.stars) : at.stars) * step * clear;
      old += light;
      young += light * at.young + gas * at.young * step * clear * 0.5;
      if (dust > 0.004) {
        // (Threads with thin gas between: as much on the whole as if it lay evenly.)
        clear *= Math.exp(-hides * dust * step * threadsAt(band.folds, px * wide, py * wide, pz * wide, t + step / 2));
        dim += dust * step;
      }
      t += step;
      if (t < heartOff) veil = clear;
      step *= LINE.growth;
    }
    band.old[way] = old;
    band.veil[way] = veil;
    band.dim[way] = dim * hides;
    band.young[way] = Math.min(1, young / Math.max(1e-9, old) / 0.16);
  }
}
/** A grain's own numbers, the same everywhere: 0 to 1. */
const dealt = (n: number, salt: number): number => {
  let h = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** Which grains are lit in this sky: those whose turn comes before the light there. */
function grainsOf(band: Making, from: number, end: number): void {
  const { folds } = band, wide = 1 / band.radius;
  for (let k = from; k < end; k += 1) {
    // (More of them near the plane, where there is anything for them to be: three times as many as over one's head, and evenly fewer between.)
    const up = 2 * dealt(k, 1) - 1, turn = dealt(k, 2) * Math.PI * 2, y = up * (0.35 + 0.65 * Math.abs(up)), across = Math.sqrt(1 - y * y);
    const x = across * Math.cos(turn), z = across * Math.sin(turn);
    const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z);
    const face = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
    const [u, v] = face < 2 ? [z / ax, y / ax] : face < 4 ? [x / ay, z / ay] : [x / az, y / az];
    const at = (face * SIDE + Math.min(SIDE - 1, ((v + 1) / 2) * SIDE | 0)) * SIDE + Math.min(SIDE - 1, ((u + 1) / 2) * SIDE | 0);
    const turn3 = dealt(k, 3);
    let seen = band.old[at] / band.eye;
    if (turn3 > lightOfBand(seen * OPENS)) continue;
    // (The table's ways lie a degree apart; the finest threads are finer: read for each sun by itself, on two shells about one, as dark as there is dust that way.)
    if (band.dim[at] > 0.02) {
      const [ox, oy, oz] = [band.x * wide, band.y * wide * LINE.flat, band.z * wide];
      const near = 5 / 0.12, far = 5 / 0.4;
      const f = 0.5 * foldsTurned(folds, (ox + x * 0.12) * near, (oy + y * 0.12 * LINE.flat) * near, (oz + z * 0.12) * near) + 0.5 * foldsTurned(folds, (ox + x * 0.4) * far, (oy + y * 0.4 * LINE.flat) * far, (oz + z * 0.4) * far);
      seen *= Math.exp(-Math.min(2.5, band.dim[at]) * 6 * (f * f * f) ** 2);
      if (turn3 > lightOfBand(seen * OPENS)) continue;
    }
    // (Few bright and many faint, as suns are.)
    const bin = (face * BINS + Math.min(BINS - 1, ((v + 1) / 2) * BINS | 0)) * BINS + Math.min(BINS - 1, ((u + 1) / 2) * BINS | 0);
    // (Each the brighter the more suns stand behind it: where they are few, faint points on black, not snow.)
    band.bins[bin].push(x, y, z, Math.min(1, LAW.least * Math.max(1e-9, dealt(k, 4)) ** (-1 / LAW.steep)), band.young[at] * 0.7 + 0.3 * dealt(k, 5) ** 3, neededFor(turn3) / Math.max(1e-6, seen));
  }
}
/** How much light a grain whose turn that is needs to be lit (`lightOfBand` turned round, by a few steps of Newton's from above). */
function neededFor(turn: number): number {
  const want = -Math.log(Math.max(1e-9, 1 - turn)) / 0.45;
  let x = Math.min(want ** (1 / LINE.bend), Math.sqrt(want / FOOT));
  for (let n = 0; n < 3; n += 1) { const steep = x ** LINE.bend; x -= (steep + FOOT * x * x - want) / Math.max(1e-9, (LINE.bend * steep) / x + 2 * FOOT * x); }
  return x / LINE.gain;
}
/** How much of all there could be a way of so much light has (1: as bright as the eye calls bright). With a gentler foot (`FOOT`), for the band goes on all round the sky: by the steep law alone half the light was a tenth of the points, and it ended, upright, at the first cloud of dust on the far side from the heart. */
export const lightOfBand = (seen: number): number => { const x = seen * LINE.gain; return 1 - Math.exp(-(x ** LINE.bend + FOOT * x * x) * 0.45); };
const FOOT = 0.3;
