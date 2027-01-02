/**
 * EVERY SPECK A SUN, step 1: the crowd of suns on the way to one sun of a spiral galaxy. Each dot of it is a sun of its own, with an address (`suns-by-address.ts` is the law), none is kept, and the light of those too faint to be told
 * apart is the galaxy's own body behind them, as it always was, less what these carry of it (`CARRIED`). Switched OFF: every picture is as it was, cell for cell.
 *
 * It is there where one is among a galaxy's suns, and not from outside: `HEARTH` is its picture there. As it comes, the old far stars go, which were no places.
 */
import { type Palette, dye } from '../engine';
import { livedBy } from '../starfieldplus/sun-now';
import type { StarState } from '../starfieldplus/state';
import type { Camera } from '../starfieldplus/universe';
import type { Field } from './field';
import { LY_PER_UNIT } from './layout';
import { bornOf, KINDS, LIT, STEPS, SWOLLEN, TIP, YOUNG_FROM, SIDE, tablesBy, type Tables } from './suns-by-address';
import { CLEARLY, type Look } from './clear-look';
import { CROWD } from './suns-by-address-kernel';
import { SUNS } from './suns-switch';

/** A sun's light on a dot, by one over how far off it is, to this power: near ones stand out of the crowd. (The kernel has it as two square roots.) */
export const LIGHT = 1.25;
/**
 * POINT OR GLOW, NEVER BOTH: how much of the body's light is in suns that stand here by themselves. Its grains begin some 5,750 light-years off (`body.ts` BODY_NEAR); so far off only the four greatest kinds still show one by one, and by
 * Allen's table they give 6 in 100 of a disc's light. (Nearer there is no body, and all the light is these suns'.)
 */
export const CARRIED = 0.06;
export const ANY_SUN = {
  /** (`suns-switch.ts`; `?suns=1`.) */
  get on(): boolean { return SUNS.on; },
  set on(v: boolean) { SUNS.on = v; },
  /** How bright: so many light-years off a sun as bright as Vega fills one dot, and by `LIGHT` more the nearer it is; `faint` is taken off every sun, so the faintest come up from nothing. */
  shines: 850,
  faint: 0.26,
  /** The widest one spills over its dot (in dots), and how hard its edge is. */
  spill: 13,
  crisp: 1.15,
  /** How thick the dust is that lies before them. */
  dust: 6,
  /** Nearer than so many light-years one goes out softly as it is passed. */
  near: 9,
  /** ...and nearer than this share of the way to the sun one is nearest to: out there one goes so fast that they would only flash by. */
  passes: 0.3,
  /** While the hand turns the view: how much of a picture's time the eye is open, the longest line (dots), how much of the light is lost that its way across the picture would spread (of a bright sun: one that shows with `spares` of a dot's light loses half as much, a fainter one hardly any: dimmed alike the many faint ones went out, and the sky was empty while it turned), from how many dots a picture on it is wholly so, and in how many seconds that goes again when the turn ends (to about a third): all the light back in one picture was a flash. */
  turning: { open: 0.25, most: 3, dulls: 1, spares: 0.8, from: 1.5, ends: 0.25 },
  /** It comes in as one comes among the suns: none so far from the nearest of today's (light-years), all of it so near. */
  from: 9000,
  whole: 3500,
};

type Kernel = {
  readonly memory: WebAssembly.Memory;
  open(): number; window(cells: number): number; at(what: number): number; begin(): void; galaxy(): void; named(): void; told(what: number): number;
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
export function tablesFor(field: Field, lit: number = LIT): Tables {
  return TABLES.get(field) ?? (made(field, SIDE, lit) as Tables);
}
/** ...or some rows of them: a galaxy one only comes near to has them made ahead, a little in every picture, so that they are there when its suns come. (All at once they take some 50 to 70 ms.)
 * Who is among them before the tables are (`SOON` rows a picture then) has the sky as it is without the crowd till they are, and then it comes in over `RISES` seconds: no picture waits. */
const BEGUN = new WeakMap<object, (rows: number) => Tables | null>(), ROWS = 4, SOON = 12, RISES = 0.6;
/** When a galaxy's tables were done that somebody was waiting for (seconds of its state). */
const RISEN = new WeakMap<object, number>();
function made(field: Field, rows: number, lit: number): Tables | null {
  let by = BEGUN.get(field);
  if (by === undefined) BEGUN.set(field, (by = tablesBy(field, LY_PER_UNIT, lit)));
  const t = by(rows);
  if (t !== null) { TABLES.set(field, t); BEGUN.delete(field); }
  return t;
}

/** How much of its paleness a faint sun's ink loses. */
const DEEP = 0.6;
/** The inks, each mixed of the page's own dyes: sixteen hot ones, sixteen swollen ones. */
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
    const ink = [0, 8, 16].map((c) => ((p >>> c) & 255) * (1 - much) + ((q >>> c) & 255) * much), least = Math.min(...ink), most = Math.max(...ink), deep = most / Math.max(1, most - DEEP * least);
    // (And 32 on, the same ones deeper, for the faint: a pale ink made dark is grey.)
    for (let c = 0; c < 3; c += 1) [out[n * 4 + c], out[(n + 32) * 4 + c]] = [ink[c], (ink[c] - DEEP * least) * deep];
  };
  for (let n = 0; n < 16; n += 1) { put(n, HOT[n % 8]); put(16 + n, COOL[n % 8]); }
}

/** How far the nearest of today's suns is, in light-years. */
function nearestLy(state: StarState, camera: Camera): number {
  let near = Infinity;
  for (const s of state.systems) near = Math.min(near, (s.x - camera.x) ** 2 + (s.y - camera.y) ** 2 + (s.z - camera.z) ** 2);
  return Math.sqrt(near) * LY_PER_UNIT;
}

/** How much of the crowd is there: as one comes among the suns, and not in a picture from outside (`outside`: HEARTH's share of it). Spirals only, and only while suns shine there. (A browser without the kernel keeps today's sky: nothing goes where nothing would come.) `still`: one picture and no more, so it is whole. */
export function crowdShare(state: StarState, camera: Camera, outside: number, still = false): number {
  const field = state.portrait?.field as unknown as Field | undefined;
  if (!ANY_SUN.on || state.features.omega !== true || field?.kind !== 'spiral' || open() === null) return 0;
  const lived = livedBy(state);
  if (lived === null) return 0;
  const t = Math.max(0, Math.min(1, (ANY_SUN.from - nearestLy(state, camera)) / (ANY_SUN.from - ANY_SUN.whole)));
  const share = t * t * (3 - 2 * t) * Math.max(0, 1 - outside);
  if (TABLES.has(field)) return share <= 0 || still ? share : share * risen(field, state.t + state.heldT);
  if (share > 0 && still) return share;
  if (made(field, share > 0 ? SOON : ROWS, litOf(lived.book)) !== null && share > 0) RISEN.set(field, state.t + state.heldT);
  return 0;
}
function risen(field: Field, at: number): number {
  const from = RISEN.get(field);
  if (from === undefined) return 1;
  const t = (at - from) / RISES;
  // (Another visit's clock begins anew: its suns are there.)
  if (!(t >= 0 && t < 1)) { RISEN.delete(field); return 1; }
  return t * t * (3 - 2 * t);
}
/** How bright suns are to the eye by their weight (the Sun 1): absolute magnitudes of Allen's table, between them by the weight's logarithm. */
const MAGNITUDES = [[0.1, 16], [0.2, 13.4], [0.5, 9.5], [0.8, 6], [1, 4.8], [1.5, 2.9], [2, 1.6], [3, 0], [5, -1.1], [8, -2.2], [12, -3.1], [18, -4], [25, -4.6], [40, -5.3], [60, -5.7]] as const; /* REAL C25 */
const eased = (t: number): number => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
/** Which of the 32 inks is the nearest to a colour. */
function nearestInk(inks: Float32Array, ink: number): number {
  let best = 0, least = Infinity;
  for (let n = 0; n < 32; n += 1) {
    const off = (inks[n * 4] - (ink & 255)) ** 2 + (inks[n * 4 + 1] - ((ink >>> 8) & 255)) ** 2 + (inks[n * 4 + 2] - ((ink >>> 16) & 255)) ** 2;
    if (off < least) [best, least] = [n, off];
  }
  return best;
}
/** What a swollen sun's light loses to the eye by being red (its heat in kelvin: bolometric corrections of giants, as measured): most of it is heat. */
const REDDER = [[2900, 5], [3200, 3.3], [3500, 2.05], [3750, 1.5], [4000, 1.05], [4250, 0.75], [4500, 0.5], [5000, 0.28], [5800, 0.08]] as const; /* REAL C26 */
const between = (list: ReadonlyArray<readonly [number, number]>, at: number, by: (v: number) => number): number => {
  let n = 1;
  while (n < list.length - 1 && list[n][0] < at) n += 1;
  const [[a, va], [b, vb]] = [list[n - 1], list[n]];
  return va + (vb - va) * Math.max(0, Math.min(1, by(at / a) / by(b / a)));
};
/** What the glare asks of a sun (`sun-now.ts` SunNow). */
type Shone = { readonly weight: number; readonly state: string; readonly size: number; readonly bare: number; readonly beat: number; readonly dust: number };
/**
 * HOW BRIGHT A SUN IS NOW (absolute magnitude): by its weight while it only shines; swollen, by how wide it is and how hot. A giant is so many of our Sun wide as it was times what it has swollen, and the wider the cooler (the giants' branch: 4,800 kelvin at ten
 * of our Sun's radii, about 3,200 at two hundred): light goes by width twice and heat four times. So a sun like ours, weak all its life, ends outshining all but the greatest. (Arcturus, Aldebaran and Betelgeuse come out within half a magnitude.)
 */
export function magnitudeOf(sun: Shone): number {
  const own = between(MAGNITUDES, sun.weight, Math.log), grown = Math.log(Math.max(1, sun.size)) / Math.log(4);
  if (grown <= 0) return own;
  const wide = sun.size * sun.weight ** (sun.weight < 1 ? 0.8 : 0.57), heat = Math.max(2900, Math.min(5800, 4800 * (wide / 10) ** -0.14 * sun.weight ** 0.1));
  const giant = 4.74 - 5 * Math.log10(wide) - 10 * Math.log10(heat / 5772) + between(REDDER, heat, (v) => v - 1), t = Math.min(1, grown);
  return own + (giant - own) * t * t * (3 - 2 * t);
}
/**
 * THE GLARE OF A GREAT SUN, in dots: one of today's suns among the crowd glares as a crowd's sun of its light does (the kernel's `lay`: how far it spills over its dot), so the greatest keep a glow from afar, the lesser the farther off one is, and the many are points.
 * By its light as it is now (`magnitudeOf`): in an old galaxy the red giants. An ember is no more than a point. `units`: how far off, in the galaxy's own. (1.3: what the glow's drawing is asked for to be seen so wide.)
 */
export function glareOf(sun: Shone, units: number): number {
  // (What its heart still gives as it is laid bare is mostly no light for the eye.)
  const shows = Math.max(0, sun.beat * (1 - sun.dust) * (sun.state === 'ember' ? 1 - sun.bare : 1));
  const light = ((ANY_SUN.shines * 10 ** (-0.2 * magnitudeOf(sun)) * Math.sqrt(shows)) / Math.max(1, units * LY_PER_UNIT)) ** LIGHT - ANY_SUN.faint;
  if (light <= 1) return 0;
  const r = Math.sqrt(light);
  return 1.3 * Math.min(ANY_SUN.spill, 1.05 * r * (1 + (0.03 * (r - 1)) / (1 + 0.12 * r))) * Math.min(1, (light - 1) / 2);
}
/** The step a galaxy's first suns lit at. */
const litOf = (book: { readonly from?: number }): number => book.from ?? LIT;
/** How much of the body's light the crowd has taken over: that of its four greatest kinds, as far as they are still made. */
export function carriedBy(state: StarState, crowd: number): number {
  const lived = crowd > 0 ? livedBy(state) : null;
  if (lived === null) return 0;
  const k = KINDS.length - 1;
  return CARRIED * crowd * bornOf(k, (lived.f * STEPS) / KINDS[k].lasts - 0.5, litOf(lived.book));
}

/** What the last picture had, for the checks: how many suns, how many were gone through, in how many clusters, and how many of those were dealt anew; where each stands, how far off, how bright, in which ink, how far it has come since the last picture, and its address. */
export function crowdSeen(): { readonly many: number; readonly dealt: number; readonly boxes: number; readonly anew: number; readonly x: Float32Array; readonly y: Float32Array; readonly far: Float32Array; readonly light: Float32Array; readonly ink: Uint32Array; readonly dx: Float32Array; readonly dy: Float32Array; readonly address: Float64Array } | null {
  const k = open();
  if (k === null) return null;
  const many = k.told(0);
  k.named();
  return { many, dealt: k.told(1), boxes: k.told(2), anew: k.told(3), x: floats(k, 7, many), y: floats(k, 8, many), far: floats(k, 9, many), light: floats(k, 10, many), ink: new Uint32Array(k.memory.buffer, k.at(11), many).map((n) => n & 31), dx: floats(k, 14, many), dy: floats(k, 15, many), address: longs(k, 12, many) };
}

/** The inks as the kernel has them, four numbers each: 32, and 32 deeper (the checks). */
export function inksNow(): Float32Array {
  const k = open();
  return k === null ? new Float32Array(256) : floats(k, 3, 256);
}

/**
 * WHERE THE EYE WAS A PICTURE AGO, kept by each galaxy's own state: a quick sun's light lies along the way it went since (the kernel's `deal`). None after a leap, or where the crowd was not there a moment ago: then suns are dots.
 * (The same moment drawn twice has the same way.)
 */
/** (`kept`: how quick the turn was before this picture, in dots a sixtieth of a second, going down since; `left`: the same after it; `pace`: how much of the way since the last picture falls in one sixtieth, so that a slow computer, which draws fewer, loses no more light in a turn than a quick one.) */
type Way = { at: number; has: boolean; now: Float64Array; was: Float64Array; kept: number; left: number; pace: number };
const WAYS = new WeakMap<object, Way>();
/** Farther than so many light-years in one picture is a leap; longer ago than so many seconds was another flight. */
const LEAP = 600, AGO = 0.25;
/** (A view thrown round at a stroke is as a quick turn to what comes after it.) */
const MOST_KEPT = 12;
/** ...into the kernel's numbers, from 17 on. */
function cameSince(state: StarState, camera: Camera, D: Float64Array): void {
  let way = WAYS.get(state);
  if (way === undefined) WAYS.set(state, (way = { at: Number.NaN, has: false, now: new Float64Array(13), was: new Float64Array(13), kept: 0, left: 0, pace: 1 }));
  const at = state.t + state.heldT;
  if (at !== way.at) {
    const then = way.now;
    way.now = way.was;
    way.was = then;
    way.has = at > way.at && at - way.at < AGO;
    way.kept = way.has ? way.left * Math.exp((way.at - at) / ANY_SUN.turning.ends) : 0;
    if (way.kept < 0.05) way.kept = 0;
    way.left = way.kept;
    way.pace = way.has ? Math.min(1, 1 / (60 * (at - way.at))) : 1;
    way.at = at;
    const e = way.now;
    [e[0], e[1], e[2], e[3], e[4], e[5], e[6], e[7], e[8], e[9], e[10], e[11], e[12]] = [camera.x, camera.y, camera.z, camera.fx, camera.fy, camera.fz, camera.rx, camera.ry, camera.rz, camera.ux, camera.uy, camera.uz, camera.focal];
  }
  const { now: e, was: o } = way;
  let far = 0;
  for (let k = 0; k < 3; k += 1) { D[17 + k] = (e[k] - o[k]) * LY_PER_UNIT; far += D[17 + k] * D[17 + k]; }
  D[20] = 0;
  if (!way.has || far > LEAP * LEAP) {
    way.kept = way.left = 0;
    return;
  }
  if (far === 0 && way.kept === 0) return;
  // (How the view was turned then, by how it is now; less than a twentieth of a dot is no turn.)
  let turned = Math.abs(o[12] / e[12] - 1);
  for (let a = 0; a < 3; a += 1) for (let b = 0; b < 3; b += 1) {
    const v = o[3 + a * 3] * e[3 + b * 3] + o[4 + a * 3] * e[4 + b * 3] + o[5 + a * 3] * e[5 + b * 3];
    D[21 + a * 3 + b] = v;
    if (a !== b) turned = Math.max(turned, Math.abs(v));
  }
  D[30] = o[12];
  const dots = Math.max(turned * e[12] * way.pace, way.kept), much = Math.min(1, Math.max(0, dots - 0.05) / ANY_SUN.turning.from);
  way.left = Math.min(MOST_KEPT, dots);
  D[31] = much * much * (3 - 2 * much);
  D[32] = way.kept;
  D[33] = way.pace;
  D[20] = dots > 0.05 ? 2 : 1;
}

/** One picture's crowd, over what is there: the brighter of the two in every dot. `camera`: in the galaxy's own numbers. */
export function drawCrowd(state: StarState, pixels: Uint32Array, w: number, h: number, camera: Camera, palette: Palette, ground: number, share: number, look: Look | null = null, ink = 0): void {
  const field = state.portrait?.field as unknown as Field | undefined, lived = livedBy(state), k = open();
  if (share <= 0 || field === undefined || lived === null || k === null) return;
  const t = tablesFor(field, litOf(lived.book));
  if (now.room !== w * h) {
    if (k.window(w * h) === 0) return;
    now.room = w * h;
  }
  if (now.of !== t) {
    new Uint16Array(k.memory.buffer, k.at(4), t.lies.length).set(t.lies);
    new Uint8Array(k.memory.buffer, k.at(5), t.dust.length).set(t.dust);
    KINDS.forEach((kind, n) => longs(k, 2, KINDS.length * 8).set([kind.box, kind.each, kind.high, kind.lasts, kind.shines, n === TIP ? 2 : n >= YOUNG_FROM ? 1 : 0, SWOLLEN[n], t.lit], n * 8));
    // (Nothing the kernel keeps from one picture to the next is from another galaxy.)
    k.galaxy();
    now.of = t;
  }
  inked(k, palette);
  const P = floats(k, 0, 64);
  P[13] = share;
  P[18] = ANY_SUN.spill;
  P[19] = ANY_SUN.faint;
  P[21] = ANY_SUN.crisp;
  P[24] = ANY_SUN.dust;
  P[27] = (ANY_SUN.faint + 0.02) ** (1 / LIGHT);
  new Uint32Array(k.memory.buffer, k.at(0), 64)[16] = ground >>> 0;
  P[28] = ANY_SUN.turning.open;
  P[29] = ANY_SUN.turning.most;
  P[30] = ANY_SUN.turning.dulls;
  P[31] = ANY_SUN.turning.spares;
  // (ONE SUN TO READ: `clear-look.ts`. The sun one looks at is laid as one of these, as bright as the eye has it.)
  P[32] = look?.x ?? 0;
  P[33] = look?.y ?? 0;
  P[34] = look === null ? 0 : 1 / (look.wide * look.wide);
  P[35] = look?.softens ?? 0;
  P[36] = look?.quiet ?? 1;
  P[37] = look === null || look.much <= 0 ? 0 : Math.max(0, look.much * (1 - eased(look.along * 2)) * ((ANY_SUN.shines * 10 ** (-0.2 * Math.min(CLEARLY.seen, look.sun === null ? 99 : magnitudeOf(look.sun)))) / look.ly) ** LIGHT - ANY_SUN.faint);
  P[38] = P[37] > 0 ? nearestInk(floats(k, 3, 128), ink) : 0;
  const D = longs(k, 1, 34);
  D.set([camera.x * LY_PER_UNIT, camera.y * LY_PER_UNIT, camera.z * LY_PER_UNIT, camera.fx, camera.fy, camera.fz, camera.rx, camera.ry, camera.rz, camera.ux, camera.uy, camera.uz, camera.focal, lived.f * STEPS, ANY_SUN.shines, t.seed, Math.max(ANY_SUN.near, state.systems.length === 0 ? 0 : ANY_SUN.passes * nearestLy(state, camera))]);
  cameSince(state, camera, D);
  k.begin();
  k.sky(w, h);
  for (let n = 0; n < KINDS.length; n += 1) k.deal(n, w, h);
  const picture = new Uint32Array(k.memory.buffer, k.at(6), w * h);
  picture.set(pixels.length === w * h ? pixels : pixels.subarray(0, w * h));
  k.lay(w, h);
  pixels.set(picture);
}
