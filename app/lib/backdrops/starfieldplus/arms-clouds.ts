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

type Kernel = { readonly memory: WebAssembly.Memory; open(): number; window(w: number, h: number): number; at(what: number): number; coarser(): void; clouds(w: number, h: number, many: number): void; lay(w: number, h: number, ground: number): void; work(what: number): number };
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

/** How many there are in a galaxy with all its gas and young suns; how tall they stand; how bright the lit ones are; how large the great folds are drawn; from how large on (dots, half its length) one is asked every fourth dot, and every second; how much the smallest folds, seen from near by, tear it (`small`). */
export const CLOUDS = { dark: 620, lit: 190, tall: 1, light: 0.7, folds: 1.7, small: 0.6, every: [150, 48] as [number, number], /** The dear truth (the checks): this many dots of the picture are one real one. */ fine: 1, /** How much coarser the folds are read than the dots are. */ soft: 1, always: false };
/** Numbers a cloud, as the kernel reads them. */
const EACH = 16;
type Dealt = { readonly list: Float32Array; readonly many: number };
const DEALT = new Map<string, Dealt>();
const KEPT = 4;

const hash = (a: number, b: number, c: number, d: number): number => {
  let h = Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b) ^ Math.imul(c, 0xc2b2ae35) ^ Math.imul(d, 0x27d4eb2f);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
};
const part = (h: number): number => (h >>> 0) / 4294967296;

/** Where a galaxy's clouds lie: the more gas (or births) its maps have at a place, the likelier; each long along its arm. The same for everybody, in the same order for good: with less gas the last of them go first. */
export function cloudsOf(seed: number, map: Float32Array, gas: number, young: number): Dealt {
  const [dark, lit] = [Math.round(CLOUDS.dark * Math.min(1.4, gas)), Math.round(CLOUDS.lit * Math.min(1, young))];
  const key = `${seed}|${dark}|${lit}|${CLOUDS.tall}`;
  const had = DEALT.get(key);
  if (had !== undefined) return had;
  const top = [0, 0];
  for (let n = 0; n < SIDE * SIDE; n += 7) {
    top[0] = Math.max(top[0], map[n * MAPS + 4]);
    top[1] = Math.max(top[1], map[n * MAPS + 2]);
  }
  const place = (v: number): number => Math.min(SIDE - 1, Math.max(0, ((v / BOX + 0.5) * SIDE) | 0));
  const list = new Float32Array((dark + lit) * EACH);
  let many = 0;
  for (const [want, which, salt, much, off] of [[dark, 4, 21, 2.2, 0], [lit, 2, 31, 1.6, 1]] as const) {
    const at = (x: number, z: number): number => map[(place(z) * SIDE + place(x)) * MAPS + which];
    const most = Math.max(1e-6, top[off]);
    for (let n = 0, got = 0; got < want && n < want * 60; n += 1) {
      const r = 0.16 + 0.82 * Math.sqrt(part(hash(seed, n, salt, 1)));
      const t = part(hash(seed, n, salt, 2)) * Math.PI * 2;
      const [x, z] = [r * Math.cos(t), r * Math.sin(t)];
      if (part(hash(seed, n, salt, 3)) > Math.min(1, (at(x, z) / most) * much)) continue;
      const e = 0.012;
      const [dx, dz] = [at(x + e, z) - at(x - e, z), at(x, z + e) - at(x, z - e)];
      const along = Math.hypot(dx, dz) > 1e-6 ? Math.atan2(dx, -dz) : t + Math.PI / 2;
      const h = hash(seed, n, salt, 9);
      const o = many * EACH;
      if (off === 0) {
        // Dark: flat; most small, a few great ones.
        const a = 0.012 + 0.075 * part(hash(h, 1, 1, 1)) ** 2.5;
        list.set([x, (part(hash(h, 2, 1, 1)) - 0.5) * 0.02 * CLOUDS.tall, z, Math.cos(along), Math.sin(along), a, a * (0.13 + 0.12 * part(hash(h, 3, 1, 1))) * CLOUDS.tall, a * (0.2 + 0.2 * part(hash(h, 4, 1, 1)))], o);
      } else {
        const a = 0.006 + 0.026 * part(hash(h, 1, 2, 1)) ** 2;
        list.set([x, (part(hash(h, 2, 2, 1)) - 0.5) * 0.012, z, Math.cos(along), Math.sin(along), a, a * 0.7, a * 0.8], o);
        list[o + 11] = (h >>> 5) % 5 < 2 ? 1 : 2;
      }
      for (let k = 0; k < 3; k += 1) list[o + 8 + k] = part(hash(h, 5, 5, k + 1));
      list[o + 12] = 1;
      many += 1;
      got += 1;
    }
  }
  const out = { list, many };
  if (DEALT.size >= KEPT) DEALT.delete(DEALT.keys().next().value as string);
  DEALT.set(key, out);
  return out;
}

const put = { list: null as Float32Array | null, folds: null as Uint8Array | null, w: 0, h: 0 };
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
  put.folds = folds;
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
  if (wide === w) sheet.set(pixels.length === w * h ? pixels : pixels.subarray(0, w * h));
  else for (let y = 0; y < h; y += 1) sheet.set(pixels.subarray(y * w, y * w + w), y * wide);
  k.lay(w, h, ground >>> 0);
  if (seam.veil.length !== w * h) clearSeam(w, h);
  Object.assign(seam, { w, h });
  if (wide === w) {
    pixels.set(sheet);
    seam.veil.set(veil);
    seam.veilFar.set(far);
  } else for (let y = 0; y < h; y += 1) {
    const from = y * wide;
    pixels.set(sheet.subarray(from, from + w), y * w);
    seam.veil.set(veil.subarray(from, from + w), y * w);
    seam.veilFar.set(far.subarray(from, from + w), y * w);
  }
  return true;
}
/** The planes alone, in the kernel's own memory (the checks look at them there). */
export function cloudsOnly(k: Kernel, w: number, h: number, camera: Camera, unit: number, clouds: Dealt, folds: Uint8Array, share: number): boolean {
  if (put.w !== w || put.h !== h) {
    if (k.window(w, h) === 0) return false;
    Object.assign(put, { w, h });
  }
  if (put.folds !== folds) foldsIn(k, folds);
  if (put.list !== clouds.list) {
    new Float32Array(k.memory.buffer, k.at(1), clouds.list.length).set(clouds.list);
    put.list = clouds.list;
  }
  const by = 1 / camera.focal;
  const P = new Float32Array(k.memory.buffer, k.at(0), 32);
  P.set([camera.x / unit, camera.y / unit, camera.z / unit, camera.fx, camera.fy, camera.fz, camera.rx * by, camera.ry * by, camera.rz * by, camera.ux * by, camera.uy * by, camera.uz * by, share, CLOUDS.light, CLOUDS.fine, CLOUDS.folds]);
  P.set([CLOUDS.always ? 1 : 4, 0, CLOUDS.soft, CLOUDS.every[0], CLOUDS.every[1], CLOUDS.small], 25);
  k.clouds(w, h, clouds.many);
  return true;
}
