/**
 * EVERY SPECK A SUN, step 1: the crowd of suns on the way to one sun of a spiral galaxy. Each dot of it is a sun of its own, with an address (`suns-by-address.ts` is the law), none is kept, and the light of those too faint to be told
 * apart lies behind them, with the dust before it (the kernel's `sky`, made of the same map). Switched OFF: every picture is as it was, cell for cell.
 *
 * It is there where one is among a galaxy's suns, and not from outside: `HEARTH` is its picture there. As it comes, the old far stars go, which were no places.
 */
import { type Palette, dye } from '../engine';
import { livedBy } from '../starfieldplus/sun-now';
import type { StarState } from '../starfieldplus/state';
import type { Camera } from '../starfieldplus/universe';
import type { Field } from './field';
import { LY_PER_UNIT } from './layout';
import { KINDS, STEPS, SWOLLEN, YOUNG_FROM, tablesOf, type Tables } from './suns-by-address';
import { CROWD } from './suns-by-address-kernel';

/** A sun's light on a dot, by one over how far off it is, to this power: near ones stand out of the crowd. (The kernel has it as two square roots.) */
export const LIGHT = 1.25;
export const ANY_SUN = {
  on: false as boolean,
  /** How bright: so many light-years off a sun as bright as Vega fills one dot, and by `LIGHT` more the nearer it is; `faint` is taken off every sun, so the faintest come up from nothing. */
  shines: 600,
  faint: 0.16,
  /** The widest one spills over its dot (in dots), and how hard its edge is. */
  spill: 13,
  crisp: 1.15,
  /** The glow: of the old suns, of the young, how thick the dust before it is, and the most it comes to (of 255). */
  old: 0.035,
  young: 0.045,
  dust: 6,
  most: 130,
  /** So faint a glow (of 255) is none. */
  none: 5,
  /** Nearer than so many light-years one goes out softly as it is passed. */
  near: 9,
  /** It comes in as one comes among the suns: none so far from the nearest of today's (light-years), all of it so near. */
  from: 9000,
  whole: 3500,
};

type Kernel = {
  readonly memory: WebAssembly.Memory;
  open(): number; window(cells: number): number; at(what: number): number; begin(): void; told(what: number): number;
  sky(w: number, h: number): void; deal(kind: number, w: number, h: number): void; lay(w: number, h: number): void;
};
let kernel: Kernel | null | undefined;
function open(): Kernel | null {
  if (kernel !== undefined) return kernel;
  try {
    kernel = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(CROWD), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
    if (kernel.open() === 0) kernel = null;
  } catch {
    kernel = null;
  }
  return kernel;
}
const floats = (k: Kernel, what: number, many: number): Float32Array => new Float32Array(k.memory.buffer, k.at(what), many);
const longs = (k: Kernel, what: number, many: number): Float64Array => new Float64Array(k.memory.buffer, k.at(what), many);

const TABLES = new WeakMap<object, Tables>();
/** The tables of a galaxy, made once and kept as long as its map is. */
export function tablesFor(field: Field): Tables {
  let t = TABLES.get(field);
  if (t === undefined) TABLES.set(field, (t = tablesOf(field, LY_PER_UNIT)));
  return t;
}

/** The inks, each mixed of the page's own dyes: sixteen hot ones, sixteen swollen ones, and the glow's two. */
const HOT = [['light-blue', 'white', 0.35], ['white', 'light-blue', 0.2], ['light-blue', 'white', 0.1], ['white', 'vellum', 0.3], ['light-blue', 'white', 0.6], ['white', 'white', 0], ['vellum', 'white', 0.5], ['light-blue', 'royal-blue', 0.25]] as const;
const COOL = [['tangerine', 'vellum', 0.35], ['tangerine', 'sepia-paper', 0.4], ['light-red', 'tangerine', 0.5], ['vellum', 'tangerine', 0.3], ['tangerine', 'white', 0.25], ['coral', 'tangerine', 0.6], ['sepia-paper', 'tangerine', 0.3], ['light-red', 'tangerine', 0.2]] as const;
const now = { room: 0, of: null as Tables | null, inked: '' };
function inked(k: Kernel, palette: Palette): void {
  const key = `${dye(palette, 'tangerine')}|${dye(palette, 'light-blue')}|${dye(palette, 'vellum')}|${dye(palette, 'white')}`;
  if (now.inked === key) return;
  now.inked = key;
  const out = floats(k, 3, 64 * 4);
  const put = (n: number, [a, b, much]: readonly [Parameters<typeof dye>[1], Parameters<typeof dye>[1], number]): void => {
    const [p, q] = [dye(palette, a), dye(palette, b)];
    for (let c = 0; c < 3; c += 1) out[n * 4 + c] = ((p >>> (8 * c)) & 255) * (1 - much) + ((q >>> (8 * c)) & 255) * much;
  };
  for (let n = 0; n < 16; n += 1) { put(n, HOT[n % 8]); put(16 + n, COOL[n % 8]); }
  put(60, ['tangerine', 'vellum', 0.45]);
  put(61, ['light-blue', 'white', 0.3]);
}

/** How much of the crowd is there: as one comes among the suns, and not in a picture from outside (`outside`: HEARTH's share of it). Spirals only, and only while suns shine there. */
export function crowdShare(state: StarState, camera: Camera, outside: number): number {
  if (!ANY_SUN.on || state.features.omega !== true || (state.portrait?.field as unknown as Field | undefined)?.kind !== 'spiral' || livedBy(state) === null) return 0;
  let near = Infinity;
  for (const s of state.systems) near = Math.min(near, (s.x - camera.x) ** 2 + (s.y - camera.y) ** 2 + (s.z - camera.z) ** 2);
  const t = Math.max(0, Math.min(1, (ANY_SUN.from - Math.sqrt(near) * LY_PER_UNIT) / (ANY_SUN.from - ANY_SUN.whole)));
  return t * t * (3 - 2 * t) * Math.max(0, 1 - outside);
}

/** What the last picture had, for the checks: how many suns, how many were dealt and how many boxes asked; where each stands, how far off, how bright, and its address. */
export function crowdSeen(): { readonly many: number; readonly dealt: number; readonly boxes: number; readonly x: Float32Array; readonly y: Float32Array; readonly far: Float32Array; readonly light: Float32Array; readonly address: Float64Array } | null {
  const k = open();
  if (k === null) return null;
  const many = k.told(0);
  return { many, dealt: k.told(1), boxes: k.told(2), x: floats(k, 7, many), y: floats(k, 8, many), far: floats(k, 9, many), light: floats(k, 10, many), address: longs(k, 12, many) };
}

/** One picture's crowd, over what is there: the brighter of the two in every dot. `camera`: in the galaxy's own numbers. */
export function drawCrowd(state: StarState, pixels: Uint32Array, w: number, h: number, camera: Camera, palette: Palette, ground: number, share: number): void {
  const field = state.portrait?.field as unknown as Field | undefined, lived = livedBy(state), k = open();
  if (share <= 0 || field === undefined || lived === null || k === null) return;
  const t = tablesFor(field);
  if (now.room !== w * h) {
    if (k.window(w * h) === 0) return;
    now.room = w * h;
  }
  if (now.of !== t) {
    new Uint16Array(k.memory.buffer, k.at(4), t.lies.length).set(t.lies);
    new Uint8Array(k.memory.buffer, k.at(5), t.dust.length).set(t.dust);
    KINDS.forEach((kind, n) => longs(k, 2, KINDS.length * 8).set([kind.box, kind.each, kind.high, kind.lasts, kind.shines, n >= YOUNG_FROM ? 1 : 0, SWOLLEN[n], 0], n * 8));
    now.of = t;
  }
  inked(k, palette);
  const P = floats(k, 0, 64);
  P[13] = share;
  P[18] = ANY_SUN.spill;
  P[19] = ANY_SUN.faint;
  P[21] = ANY_SUN.crisp;
  P[22] = ANY_SUN.old;
  P[23] = ANY_SUN.young;
  P[24] = ANY_SUN.dust;
  P[25] = ANY_SUN.most;
  P[26] = ANY_SUN.none;
  P[27] = (ANY_SUN.faint + 0.02) ** (1 / LIGHT);
  new Uint32Array(k.memory.buffer, k.at(0), 64)[16] = ground >>> 0;
  longs(k, 1, 17).set([camera.x * LY_PER_UNIT, camera.y * LY_PER_UNIT, camera.z * LY_PER_UNIT, camera.fx, camera.fy, camera.fz, camera.rx, camera.ry, camera.rz, camera.ux, camera.uy, camera.uz, camera.focal, lived.f * STEPS, ANY_SUN.shines, t.seed, ANY_SUN.near]);
  k.begin();
  k.sky(w, h);
  for (let n = 0; n < KINDS.length; n += 1) k.deal(n, w, h);
  const picture = new Uint32Array(k.memory.buffer, k.at(6), w * h);
  picture.set(pixels.length === w * h ? pixels : pixels.subarray(0, w * h));
  k.lay(w, h);
  pixels.set(picture);
}
