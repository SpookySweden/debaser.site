/**
 * GALAXY ARMS (docs/lanes/galaxy-arms/BRIEF.md): the clouds of a galaxy's arms as one flies in among them: dark ones, long and torn, that hide what lies behind, and lit ones, rose about a birth and blue about young suns.
 * Where they lie comes from HEARTH's own maps, once a galaxy, at their true sizes (300 to 4,000 light-years) and in one place for good; how they are drawn is a small kernel's (`arms-kernel.ts`, from `Temp/arms/clouds.c`).
 * What they hide is left for the suns (`arms-seam.ts`). With no WebAssembly there are none of them.
 */
import { ARMS_KERNEL } from './arms-kernel';
import { clearSeam, seam } from './arms-seam';
import { BOX, MAPS, SIDE } from './hearth';
import { FOLDS_SIDE } from './nebula/folds';
import type { Camera } from './universe';

type Kernel = { readonly memory: WebAssembly.Memory; open(): number; window(w: number, h: number): number; at(what: number): number; coarser(): void; clouds(w: number, h: number, many: number): void; lay(w: number, h: number, ground: number): void; whole(w: number, h: number): void; work(what: number): number };
let kernel: Kernel | null | undefined;
export function cloudKernel(): Kernel | null {
  if (kernel !== undefined) return kernel;
  try {
    kernel = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(ARMS_KERNEL), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
    if (kernel.open() === 0) kernel = null;
  } catch {
    kernel = null;
  }
  return kernel;
}

/** How many there are in a galaxy with all its gas and young suns; how tall the dark ones stand when it is old; how bright the lit ones are; how large the great folds are drawn; from how large on (dots, half its length) one is asked every fourth dot, and every second; how much the smallest folds, seen from near by, tear it (`small`). */
export const CLOUDS = { dark: 620, lit: 190, /** From so little gas on the dark ones grow fewer. */ least: 0.6, tall: 1.5, light: 0.7, folds: 1.7, small: 0.6, every: [70, 24] as [number, number], /** The dear truth (the checks): this many dots of the picture are one real one. */ fine: 1, /** How much coarser the folds are read than the dots are. */ soft: 1, always: false, /** ...and the dark ones, which are flat, by so many times. */ flat: 2.3 };
/** Numbers a cloud, as the kernel reads them. */
const EACH = 16;
type Dealt = { readonly list: Float32Array; readonly many: number; readonly map?: Float32Array; /** For what gas and young suns its list is written, and whether the kernel has it so. */ of?: string; fresh?: boolean };
const DEALT = new Map<number, Dealt>();
const KEPT = 4;

const hash = (a: number, b: number, c: number, d: number): number => {
  let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35) ^ Math.imul(d, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
};
const part = (h: number): number => (h >>> 0) / 4294967296;

/** Where a galaxy's clouds lie: the more gas (or births) its maps have at a place, the likelier; each long along its arm. The same for everybody, in the same order for good. Some at a time: pauses between. */
function* dealt(seed: number, map: Float32Array): Generator<void, Dealt, void> {
  const top = [0, 0];
  for (let n = 0; n < SIDE * SIDE; n += 7) {
    top[0] = Math.max(top[0], map[n * MAPS + 4]);
    top[1] = Math.max(top[1], map[n * MAPS + 2]);
  }
  const place = (v: number): number => Math.min(SIDE - 1, Math.max(0, ((v / BOX + 0.5) * SIDE) | 0));
  const list = new Float32Array((CLOUDS.dark + CLOUDS.lit) * EACH);
  let many = 0;
  for (const [want, which, salt, much, off] of [[CLOUDS.dark, 4, 21, 2.2, 0], [CLOUDS.lit, 2, 31, 1.6, 1]] as const) {
    const at = (x: number, z: number): number => map[(place(z) * SIDE + place(x)) * MAPS + which];
    const most = Math.max(1e-6, top[off]);
    /** Which way the arm goes at a place. */
    const along = (x: number, z: number, or: number): number => {
      const e = 0.02;
      const [dx, dz] = [at(x + e, z) - at(x - e, z), at(x, z + e) - at(x, z - e)];
      return Math.hypot(dx, dz) > 1e-6 ? Math.atan2(dx, -dz) : or;
    };
    for (let n = 0, got = 0; got < want && n < want * 60; n += 1) {
      if (n % 1024 === 1023) yield;
      const r = 0.16 + 0.82 * Math.sqrt(part(hash(seed, n, salt, 1)));
      const t = part(hash(seed, n, salt, 2)) * Math.PI * 2;
      let [x, z] = [r * Math.cos(t), r * Math.sin(t)];
      if (part(hash(seed, n, salt, 3)) > Math.min(1, (at(x, z) / most) * much)) continue;
      const h = hash(seed, n, salt, 9);
      let way = along(x, z, t + Math.PI / 2);
      // Dark ones lie end to end along the arm, a few to a lane, each a little to the side of the one before, thin; the lanes are what one sees, not the single cloud. A lit one stands alone, each with its own length and lean.
      const chain = off === 0 ? 1 + Math.floor(6 * part(hash(h, 6, 1, 1)) ** 1.3) : 1;
      const size = off === 0 ? 0.014 + 0.05 * part(hash(h, 1, 1, 1)) ** 2 : 0.007 + 0.026 * part(hash(h, 1, 2, 1)) ** 2;
      // (Over the disc's middle and under it: most near it, a few well out of it, so that seen level its rim is no ruler's line.)
      const round = (part(hash(h, 2, 1, 1)) + part(hash(h, 2, 1, 2)) + part(hash(h, 2, 1, 3))) * 2 - 3;
      let y = round * (off === 0 ? 0.009 : 0.011);
      for (let k = 0; k < chain && got < want; k += 1) {
        const g = hash(h, k, 7, 1);
        const a = size * (off === 0 ? 0.7 + 0.9 * part(g) : 1);
        const lean = way + (part(hash(g, 1, 7, 1)) - 0.5) * (off === 0 ? 0.5 : 2.4);
        const o = many * EACH;
        const [flat, thin] = [part(hash(g, 3, 1, 1)), part(hash(g, 4, 1, 1))];
        list.set([x, y, z, Math.cos(lean), Math.sin(lean), a, a * (off === 0 ? 0.13 + 0.13 * flat : 0.42 + 0.4 * flat), a * (off === 0 ? 0.24 + 0.24 * thin : 0.45 + 0.45 * thin)], o);
        if (off === 1) list[o + 11] = (h >>> 5) % 5 < 2 ? 1 : 2;
        for (let q = 0; q < 3; q += 1) list[o + 8 + q] = part(hash(g, 5, 5, q + 1));
        // (Which of its kind it is, 0 to 1: with less gas or fewer young suns the last of them go first, one by one.)
        list[o + 13] = got / want;
        many += 1;
        got += 1;
        const [sx, sz] = [Math.cos(way), Math.sin(way)];
        const aside = (part(hash(g, 2, 7, 1)) - 0.5) * 0.5 * a;
        x += sx * a * 1.05 - sz * aside;
        z += sz * a * 1.05 + sx * aside;
        y += (part(hash(g, 3, 7, 1)) - 0.5) * 0.004;
        // (On along the arm, never back.)
        const next = along(x, z, way);
        way = Math.cos(next - way) < 0 ? next + Math.PI : next;
      }
    }
  }
  return { list, many, map, of: '' };
}
/**
 * What a galaxy has of them, by its gas and its young suns, one law for all: a young one some 620 dark ones and all its lit ones; an old one, with a fifth of its gas, a third of the dark ones, a little taller, and no lit ones; one with no gas none. Written over the list: a thousand small sums, when either has changed.
 */
function had(all: Dealt, gas: number, young: number): void {
  const of = `${gas}|${young}`;
  if (all.of === of) return;
  all.of = of;
  all.fresh = true;
  const aged = 1 - Math.min(1, young);
  const [dark, lit] = [Math.min(1, gas / CLOUDS.least), Math.min(1, young)];
  const tall = 1 + (CLOUDS.tall - 1) * aged;
  for (let n = 0; n < all.many; n += 1) {
    const o = n * EACH;
    const night = all.list[o + 11] === 0;
    all.list[o + 12] = Math.max(0, Math.min(1, ((night ? dark : lit) - all.list[o + 13]) * 20));
    if (night) all.list[o + 14] = tall;
  }
}
/** Those of galaxy `seed`, made at once if they are not (the checks); on the page `cloudsReady` has made them. */
export function cloudsOf(seed: number, map: Float32Array, gas: number, young: number): Dealt {
  let all = DEALT.get(seed);
  if (all === undefined) {
    const work = dealt(seed, map);
    let step = work.next();
    while (step.done !== true) step = work.next();
    all = step.value;
    keep(seed, all);
  }
  had(all, gas, young);
  return all;
}
function keep(seed: number, all: Dealt): void {
  DEALT.delete(seed);
  if (DEALT.size >= KEPT) DEALT.delete(DEALT.keys().next().value as number);
  DEALT.set(seed, all);
}
let dealing: { readonly seed: number; readonly map: Float32Array; readonly work: Generator<void, Dealt, void> } | null = null;
/** Whether the clouds of a galaxy can be drawn; if not, a piece of what is wanting is made. `hold`: they are to be seen just now, so the same galaxy's stand, whatever newer maps it has. */
export function cloudsReady(seed: number, map: Float32Array, folds: Uint8Array | null, hold: boolean): boolean {
  const k = cloudKernel();
  if (k === null) return true;
  if (folds === null) return false;
  if (put.folds !== folds) {
    foldsIn(k, folds);
    return false;
  }
  const has = DEALT.get(seed);
  if (has !== undefined && (has.map === map || hold)) return true;
  if (dealing === null || dealing.seed !== seed || dealing.map !== map) dealing = { seed, map, work: dealt(seed, map) };
  const step = dealing.work.next();
  if (step.done === true) {
    keep(seed, step.value);
    dealing = null;
  }
  return DEALT.has(seed);
}

const put = { list: null as Float32Array | null, folds: null as Uint8Array | null, w: 0, h: 0, /** What the planes in the kernel were worked out for, of how many clouds, and by what number the seam knows them. */ asked: new Float32Array(40), many: 0, made: -1, /** Whether the last picture's planes stood for this one. */ stood: false };
const asks = new Float32Array(40);
/** The folds put in, a place wider each way than they are, the first again: what is asked for between two never has to go round. */
function foldsIn(k: Kernel, folds: Uint8Array): void {
  const [f, wide] = [FOLDS_SIDE, FOLDS_SIDE + 1];
  const to = new Uint8Array(k.memory.buffer, k.at(2), wide ** 3);
  for (let c = 0; c < wide; c += 1) for (let b = 0; b < wide; b += 1) {
    const from = ((c % f) * f + (b % f)) * f;
    const at = (c * wide + b) * wide;
    to.set(folds.subarray(from, from + f), at);
    to[at + f] = folds[from];
  }
  k.coarser();
  Object.assign(put, { folds, made: -1 });
}

type Ink = readonly [number, number, number];
/** One picture of them over `pixels`; the seam's planes with it. `unit`: the galaxy's radius in the camera's numbers. */
export function drawClouds(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, clouds: Dealt, folds: Uint8Array, inks: { readonly rose: Ink; readonly blue: Ink }, share: number, ground: number): boolean {
  const k = cloudKernel();
  if (k === null || share <= 0 || !cloudsOnly(k, w, h, camera, unit, clouds, folds, share)) {
    clearSeam(w, h);
    return false;
  }
  const { buffer } = k.memory;
  const P = new Float32Array(buffer, k.at(0), 32);
  const [r, g, b] = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
  P.set([r * 1.3, g * 0.75, b * 0.9, ...inks.rose, ...inks.blue], 16);
  P[13] = CLOUDS.light;
  const wide = (w + 3) & ~3;
  const sheet = new Uint32Array(buffer, k.at(3), wide * h);
  const [veil, far] = [new Float32Array(buffer, k.at(4), wide * h), new Float32Array(buffer, k.at(5), wide * h)];
  const squares = (wide >> 2) * ((h + 3) >> 2);
  const square = { through: new Float32Array(buffer, k.at(8), squares), farthest: new Float32Array(buffer, k.at(9), squares) };
  if (wide === w) sheet.set(pixels.length === w * h ? pixels : pixels.subarray(0, w * h));
  else for (let y = 0; y < h; y += 1) sheet.set(pixels.subarray(y * w, y * w + w), y * wide);
  k.lay(w, h, ground >>> 0);
  if (wide === w) {
    // (The suns look at the planes where they lie.)
    pixels.set(sheet);
    Object.assign(seam, { w, h, veil, veilFar: far, square });
    return true;
  }
  if (!put.stood) clearSeam(w, h);
  for (let y = 0; y < h; y += 1) {
    const from = y * wide;
    pixels.set(sheet.subarray(from, from + w), y * w);
    if (put.stood) continue;
    seam.veil.set(veil.subarray(from, from + w), y * w);
    seam.veilFar.set(far.subarray(from, from + w), y * w);
  }
  seam.square = square;
  if (!put.stood) put.made = seam.made += 1;
  return true;
}
/** So little of what lies behind them comes through a square of dots that nothing need be laid there. (The clouds themselves are asked no further behind that: `hidden` in the kernel's source.) */
export const HIDES = 0.02;
/** The clouds of this picture worked out before anything is laid under them: how much comes through each square of four dots by four, at the most; null: there are none. (`drawClouds` finds them done.) */
export function cloudsBefore(w: number, h: number, camera: Camera, unit: number, clouds: Dealt, folds: Uint8Array, share: number): Float32Array | null {
  const k = cloudKernel();
  if (k === null || share <= 0 || !cloudsOnly(k, w, h, camera, unit, clouds, folds, share)) return null;
  return new Float32Array(k.memory.buffer, k.at(8), ((w + 3) >> 2) * ((h + 3) >> 2));
}
/** The planes alone, in the kernel's own memory (the checks look at them there). */
export function cloudsOnly(k: Kernel, w: number, h: number, camera: Camera, unit: number, clouds: Dealt, folds: Uint8Array, share: number): boolean {
  if (put.w !== w || put.h !== h) {
    if (k.window(w, h) === 0) return false;
    Object.assign(put, { w, h, made: -1 });
  }
  if (put.folds !== folds) foldsIn(k, folds);
  if (put.list !== clouds.list || clouds.fresh === true) {
    clouds.fresh = false;
    new Float32Array(k.memory.buffer, k.at(1), clouds.list.length).set(clouds.list);
    Object.assign(put, { list: clouds.list, made: -1 });
  }
  // (In a larger window a cloud is asked at no more places than in the small one: it has more dots, and no more in it.)
  const wide = CLOUDS.fine > 1 ? 1 : Math.min(1, 384 / w);
  const by = 1 / camera.focal;
  asks.set([camera.x / unit, camera.y / unit, camera.z / unit, camera.fx, camera.fy, camera.fz, camera.rx * by, camera.ry * by, camera.rz * by, camera.ux * by, camera.uy * by, camera.uz * by, share, CLOUDS.light, CLOUDS.fine, CLOUDS.folds]);
  asks.set([CLOUDS.always ? 1 : 4, 0, CLOUDS.soft, CLOUDS.every[0] * wide, CLOUDS.every[1] * wide, CLOUDS.small, CLOUDS.fine > 1 ? 1 : CLOUDS.flat], 25);
  // (While neither the eye nor a cloud has moved the planes are what they were: at rest a third of the picture's time went into working them out again. `made`: nor has anybody written over them.)
  put.stood = put.made === seam.made && put.many === clouds.many && asks.every((v, n) => v === put.asked[n]);
  if (put.stood) return true;
  put.asked.set(asks);
  new Float32Array(k.memory.buffer, k.at(0), 40).set(asks);
  k.clouds(w, h, clouds.many);
  put.many = clouds.many;
  put.made = seam.made += 1;
  return true;
}
