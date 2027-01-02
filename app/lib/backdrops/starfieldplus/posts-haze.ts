/**
 * THE POSTS, way A (docs/lanes/the-posts/BRIEF.md): a galaxy's disc as one comes down through it: a line of sight for every few dots, gone along in stretches none of which can step over the disc, for how much gas lies
 * in one is worked out exactly (the disc thins out from its middle as e^(-height)). So there are no sheets and no gaps between them. The sums are a small kernel's (`posts-haze-kernel.ts`, from `Temp/posts/haze.c`); here
 * is what it is told: HEARTH's own five maps, inks and heart, so that both show one galaxy. With no WebAssembly there is none of it, and today's way stays (`hazeHere`).
 */
import type { Camera } from './universe';
import { ARMS } from './arms';
import { BOX, MAPS, SIDE, STEP_OF, type Heart, type Inks, type Left } from './hearth';
import { FOLDS_SIDE, foldsBySlices } from './nebula/folds';
import { HAZE } from './posts-haze-kernel';

type Kernel = { readonly memory: WebAssembly.Memory; open(): number; window(many: number, cells: number): number; at(what: number): number; coarser(): void; march(W: number, H: number, from: number, every: number): void; mend(W: number, H: number, from: number, turned: number, gone: number): void; lay(w: number, h: number, W: number, H: number, by: number, share: number, ground: number, veil: number, opens: number, hides: number): void; level(many: number): number; work(): number };
/**
 * The switch (the checks), and the numbers one can turn, each from where the flat disc hands over (0) to where one is in the gas (1): how thick the dust; how rough the gas; how much of the old suns' light; how much the cold
 * gas shows of itself; what is too faint to count (`toe`: so that it is dark between the bright places); how far a cloud's young light and its births are drawn in when one stands beside them (`young`, `births`), and how blue it is. And how long a stretch
 * is: a share of the way so far (`grow`), or to the next of a few heights over the disc and under it (`thin`, and 1.8 and 4 times `rise`). `sure`: folds no stretch is short enough for are left out, the sooner the greater it is, or they would swim (from high over the disc, and in the gas; `low`: from so high the one, so low the other). `until`: no line goes farther than this (the checks).
 */
type Two = readonly [number, number];
export const LOOK = { on: true, dust: [0.7, 1.55] as Two, lumps: [0.6, 1] as Two, old: [0.27, 0.12] as Two, cold: [0.3, 0.27] as Two, toe: [0, 0.45] as Two, young: [0, 0.1] as Two, births: [0, 0.12] as Two, blue: [1, 1.6] as Two, grow: 0.4, thin: 0.005, rise: 0.011, sure: [24, 14] as Two, low: [0.1, 0.035] as Two, until: 9, /** How long a stretch really is, of what `grow` allows: short, or a line guesses the clouds between two places it asks, otherwise in every picture. */ often: 0.2, /** How much of the heart's light is a glow (the rest its suns have). */ heart: 1 };
/**
 * ...with GALAXY ARMS (`arms.ts`), where clouds with an edge and suns stand in it: the march is what lies far behind them, darker between the arms; for a galaxy with all its young suns and for one with none, and between the two by how many it has left.
 */
/** (`toe` is never nought: where there is no gas at all it is divided by, and the picture was black.) */
export const LOOK_ARMS = {
  young: { dust: [0.5, 1.3] as Two, old: [0.27, 0.05] as Two, cold: [0.55, 0.3] as Two, toe: [0.01, 0.9] as Two, young: [0, 0.1] as Two, births: [0, 0.06] as Two, blue: [1.3, 3.5] as Two, heart: [1, 0.15] as Two },
  old: { dust: [0.7, 1.9] as Two, old: [0.27, 0.1] as Two, cold: [0.05, 0.008] as Two, toe: [0.01, 0.45] as Two, young: [0, 0.1] as Two, births: [0, 0.12] as Two, blue: [1, 0.8] as Two, heart: [1, 0.12] as Two },
};
/** From so high over the disc (radii) to so little: the march's look, and the heart's glow. */
const LOOK_HIGH: Two = [0.36, 0.012];
const HEART_HIGH: Two = [0.5,0.15];
/** What the march looks like in a galaxy with so many young suns left. */
function lookNow(young: number, high: number): Omit<typeof LOOK, 'on'> & { /** How much of the suns a while old is a glow: in an old galaxy, among its arms, they are suns. */ readonly white: number } {
  if (!ARMS.on) return { ...LOOK, white: 1 };
  const [a, b] = [LOOK_ARMS.old, LOOK_ARMS.young];
  const t = Math.min(1, young);
  const mid = (p: Two, q: Two): Two => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  // (All of it by how high over the disc one is, and not by how much of the picture is the march's: where it takes the flat disc's place it looks as that did.)
  const by = ([from, to]: Two): number => Math.max(0, Math.min(1, Math.log(from / Math.max(1e-4, high)) / Math.log(from / to)));
  const down = by(LOOK_HIGH);
  const now = (p: Two, q: Two): Two => {
    const v = mid(p, q);
    const at = v[0] + (v[1] - v[0]) * down;
    return [at, at];
  };
  // (The heart's glow, in steps of a fiftieth, for its table is made anew: from above a gold ball, on the way down to the coast ever less of it, from among the arms a small crowd of suns.)
  const heart = mid(a.heart, b.heart);
  const glows = heart[0] * (heart[1] / heart[0]) ** (Math.round(50 * by(HEART_HIGH)) / 50);
  return { ...LOOK, dust: now(a.dust, b.dust), old: now(a.old, b.old), cold: now(a.cold, b.cold), toe: now(a.toe, b.toe), young: now(a.young, b.young), births: now(a.births, b.births), blue: now(a.blue, b.blue), heart: glows, white: 1 - 0.8 * down * (1 - t) };
}
let kernel: Kernel | null | undefined;
let opened: ArrayBuffer | null = null;
let rooms = { many: 0, cells: 0 };
/** What was put in last: whose maps, whose heart. */
const inside = { whose: Number.NaN, map: null as Float32Array | null, left: '', folds: null as Uint8Array | null, heart: null as Float32Array | null, glows: 1, young: 1, /** DOTS AND GLOW: how much cold gas there is to so much dust, and how much of the light is glow. */ cold: 1, glow: 1 };

export function hazeKernel(): Kernel | null {
  if (kernel !== undefined) return kernel;
  try {
    kernel = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(HAZE), (c) => c.charCodeAt(0)))).exports as unknown as Kernel;
    if (kernel.open() === 0) kernel = null;
    else new Float32Array(kernel.memory.buffer, kernel.at(2), STEP_OF.length).set(turned(STEP_OF));
  } catch {
    kernel = null;
  }
  return kernel;
}
/** The page's pattern has a place's levels together; the kernel wants a level's places. */
function turned(pattern: Float32Array): Float32Array {
  const out = new Float32Array(pattern.length);
  for (let q = 0; q < 16; q += 1) for (let level = 0; level < 512; level += 1) out[level * 16 + q] = pattern[q * 512 + level];
  return out;
}
/** The folds (NEBULAE's own block of stirred gas, half a second's work once for the page), made ahead with the first galaxy, a piece at a time. */
let folds: Uint8Array | null = null;
/** The folds, if they are made. */
export const foldsMade = (): Uint8Array | null => folds;
export function* readyFolds(): Generator<void, void, void> {
  if (hazeKernel() === null) return;
  folds ??= yield* foldsBySlices();
}
/** A galaxy's maps on their way into the kernel, a piece a picture. */
let coming: { readonly map: Float32Array; readonly key: string; readonly work: Generator<void, void, void> } | null = null;
let folding: Generator<void, void, void> | null = null;
/** (Not made with the galaxy, the folds take so long of each picture.) */
const PIECE_MS = 1.5;
/**
 * Whether galaxy `map` can be drawn here now; if not, it is worked at. `hold`: the march is to be seen just now, so what it has of the SAME galaxy stands (`whose`), and the newer maps wait till nobody looks.
 */
export function hazeReady(whose: number, map: Float32Array, left: Left, hold: boolean): boolean {
  if (!LOOK.on || hazeKernel() === null) return false;
  if (folds === null) {
    folding ??= readyFolds();
    const until = performance.now() + PIECE_MS;
    while (performance.now() < until) if (folding.next().done === true) break;
    return false;
  }
  const key = keyOf(left);
  const has = inside.map !== null && inside.whose === whose;
  if (has && inside.map === map && inside.left === key) return true;
  if (has && hold) return true;
  if (coming === null || coming.map !== map || coming.key !== key) coming = { map, key, work: hazeMaps(whose, map, left, folds) };
  if (coming.work.next().done === true) coming = null;
  return inside.map !== null && inside.whose === whose;
}

/** In what state its maps are put in. */
const keyOf = ({ gas, young, dust, glow }: Left): string => `${gas}|${young}|${dust ?? gas}|${glow ?? 1}`;
/** How far round a place its young suns light the cold gas (places of the map). */
const LAMP = 6;
/** How far out the heart's own light is all there is (places of the map). */
const COURT = 20;
/** The maps put in, some rows a call; pauses between. Eight small numbers a place: the five, and how much light falls on the gas there. */
export function* hazeMaps(whose: number, map: Float32Array, left: Left, folds: Uint8Array): Generator<void, void, void> {
  const k = hazeKernel();
  const key = keyOf(left);
  if (k === null || (inside.map === map && inside.left === key && inside.folds === folds)) return;
  // (Only a little older, the same galaxy's stand meanwhile; another's never do.)
  if (inside.whose !== whose) inside.map = null;
  if (inside.folds !== folds) {
    // (A place wider each way than it is, its first again: what is asked for between two never has to go round.)
    const [f, wide] = [FOLDS_SIDE, FOLDS_SIDE + 1];
    const to = new Uint8Array(k.memory.buffer, k.at(4), wide ** 3);
    for (let c = 0; c < wide; c += 1) for (let b = 0; b < wide; b += 1) {
      const from = ((c % f) * f + (b % f)) * f;
      const at = (c * wide + b) * wide;
      to.set(folds.subarray(from, from + f), at);
      to[at + f] = folds[from];
    }
    inside.folds = folds;
    yield;
  }
  const n = SIDE;
  // (The light of the young suns, spread: once along, once down.)
  const lamp = new Float32Array(n * n);
  const row = new Float32Array(n * n);
  for (const [from, to, step, line] of [[null, row, 1, n], [row, lamp, n, 1]] as const) {
    for (let a = 0; a < n; a += 1) {
      let sum = 0;
      const at = (b: number): number => (b < 0 || b >= n ? 0 : from === null ? Math.min(8, map[(a * line + b * step) * MAPS + 2]) + 0.4 * map[(a * line + b * step) * MAPS] : from[a * line + b * step]);
      for (let b = -LAMP; b <= LAMP; b += 1) sum += at(b);
      for (let b = 0; b < n; b += 1) {
        to[a * line + b * step] = sum / (2 * LAMP + 1);
        sum += at(b + LAMP + 1) - at(b - LAMP);
      }
    }
    yield;
  }
  // (DOTS AND GLOW, as `dress` has it: the light that meets no dust is not in the gas but in the suns, `drawGrainsIn`.)
  const [thick, glow] = [left.dust ?? left.gas, left.glow ?? 1];
  const lit = left.young * glow;
  const small = (v: number): number => Math.min(32767, Math.round(v * 1024));
  for (let y = 0; y < n; y += 1) {
    const out = new Int16Array(k.memory.buffer, k.at(3) + y * n * 16, n * 8);
    for (let x = 0; x < n; x += 1) {
      const [q, o] = [(y * n + x) * MAPS, x * 8];
      out[o] = small(map[q] * glow);
      out[o + 1] = small(map[q + 1] * glow);
      // (The few blue suns of the heart's own court are drawn one by one: as light spread over their places they were a grey ball before the gold, come near.)
      const court = Math.min(1, ((x + 0.5 - n / 2) ** 2 + (y + 0.5 - n / 2) ** 2) / COURT ** 2);
      out[o + 2] = small(map[q + 2] * lit * court);
      out[o + 3] = small(map[q + 3] * lit * court);
      out[o + 4] = small(map[q + 4] * thick);
      out[o + 5] = small(0.22 + 0.78 * Math.min(1.6, lamp[y * n + x] * 0.8));
    }
    if (y % 64 === 63) yield;
  }
  k.coarser();
  Object.assign(inside, { whose, map, left: key, young: left.young, cold: Math.min(6, left.gas / Math.max(0.02, thick)), glow });
}

/** Those of a galaxy's own suns that stand in it, each a dot of its own ink where it is, dimmed by the gas before it: by how much of the line lies this side of it. (The brighter of the two in each colour: a sun never darkens.) */
export type Grains = { readonly n: number; readonly x: Float32Array; readonly y: Float32Array; readonly z: Float32Array; readonly light: Uint8Array; readonly heat: Uint8Array };
export function drawGrainsIn(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, grains: Grains, inks: Uint32Array, share: number, bare = 0): void {
  const { W, H, by, sky } = seenThrough;
  if (sky === null || share <= 0) return;
  const { x: cx, y: cy, z: cz, fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
  const [near, far] = [GRAIN.near * unit, GRAIN.far * unit];
  const step = Math.max(1, Math.ceil(grains.n / (GRAIN.most * (1 + bare))));
  // (`bare`: how much of the galaxy's light is no glow: its suns have it, so more of them are bright.)
  const [least, few, dim] = [0.1 + 0.25 * bare, 5 - 3.5 * bare, 0.3 + 0.5 * bare];
  // (How bright each may be, by its luck, once: most are too faint to show, and are asked nothing more.)
  for (let l = 0; l < 256; l += 1) lucky[l] = share * (least + (1 - least) * (l / 255) ** few);
  const { x: gx, y: gy, z: gz } = grains;
  for (let n = 0; n < grains.n; n += step) {
    const most = lucky[(Math.imul(n + 5, 0x9e3779b1) >>> 16) & 255];
    if (most < FAINT) continue;
    const x = gx[n] - cx;
    const y = gy[n] - cy;
    const z = gz[n] - cz;
    const d = x * fx + y * fy + z * fz;
    if (d < near || most * Math.min(1, dim + far / d) < FAINT) continue;
    const X = (w / 2 + ((x * rx + y * ry + z * rz) * focal) / d) | 0;
    const Y = (h / 2 - ((x * ux + y * uy + z * uz) * focal) / d) | 0;
    if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    const tau = sky[(Math.min(H - 1, (Y / by) | 0) * W + Math.min(W - 1, (X / by) | 0)) * 4 + 3];
    // (It comes and goes softly where one passes it; a far one is fainter.)
    const much = most * Math.min(1, (d - near) / near) * Math.min(1, dim + far / d) * Math.exp(-tau * Math.min(1, d / (GRAIN.behind * unit)));
    if (much < FAINT) continue;
    const i = Y * w + X;
    const p = pixels[i];
    const ink = inks[grains.heat[n]];
    const [r, g, b] = [(ink & 255) * much, ((ink >>> 8) & 255) * much, ((ink >>> 16) & 255) * much];
    pixels[i] = (0xff000000 | (Math.max((p >>> 16) & 255, b) << 16) | (Math.max((p >>> 8) & 255, g) << 8) | Math.max(p & 255, r)) >>> 0;
  }
}
/** The most of them; none nearer than so much of the galaxy's radius; full so near; and all the gas of a line is before those so far off. */
const FAINT = 0.04;
const lucky = new Float32Array(256);
const GRAIN = { most: 4500, near: 0.012, far: 0.25, behind: 0.8 };

/** GALAXY ARMS: so many times as bright the march is laid as it is worked out: low in the disc it had a third of the light of the flat disc it stands for (tried: 1, 1.5, 1.7 and 2). */
export const MARCH = { lift: 1.7 };
/** GALAXY ARMS: the cold gas's own glow, lit by the young suns round it, is left out near by (`from`, radii along the line: only so much of it, `floor`) and is all there farther off (`full`): near by it was an even sheet with no fold in it, and there that light is suns. */
export const COLD_NEAR = { from: 0.08, full: 0.42, floor: 0.12 };
/** What stands before the march (the arms' clouds): how much each square of four dots by four lets through at the most, and from how little on nothing is laid behind it. */
export type Before = { readonly through: Float32Array; readonly hides: number };
/** How bright a picture leaves the eye as it is, how much of what is over or under that it makes up for (all: 1), and how far it closes and opens. */
const EYE = { rests: 0.155, much: 0.68, least: 0.45, most: 2.2, /** ...and with GALAXY ARMS, where suns carry the light: opened wide, an old galaxy's last gas was a grey sheet. */ suns: 1.5 };
/** What the last march had: how many lines, how many dots one stands for, and (four numbers a line) its colour and how much gas is before it. */
export const seenThrough = { W: 0, H: 0, by: 1, sky: null as Float32Array | null, /** (Four numbers a line: how much dust there is up to 0.07, 0.2, 0.5 and 1.2 of the galaxy's radius.) */ upto: null as Float32Array | null, /** Another number with every march. */ made: 0 };
/**
 * One picture of it over what is there. `every`: a line of sight for so many dots, each way; `turns`: only every second row of lines anew, the others as the last picture had them (1 and 2, in turn); 3: nothing has moved, none anew.
 * `share`: how much of it, 0 to 1; `near`: how far one has come into it, 0 to 1 (`LOOK`); `veil`: how much of what is there goes for it; `moves`: how far the view has turned and the eye has gone since the last picture (`mend` in the kernel's source).
 */
export function drawHaze(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, inks: Inks, heart: Heart | null, every: number, share: number, ground: number, near: number, turns: 0 | 1 | 2 | 3 = 0, veil = 0, moves: Two = [0, 0], before: Before | null = null): boolean {
  const k = hazeKernel();
  if (k === null || inside.map === null) return false;
  const [W, H] = [Math.ceil(w / every), Math.ceil(h / every)];
  if (rooms.many !== W * H || rooms.cells !== w * h) {
    if (k.window(W * H, w * h) === 0) return false;
    rooms = { many: W * H, cells: w * h };
    turns = 0;
  }
  const LOOKS = lookNow(inside.young, Math.abs(camera.y / unit));
  const { buffer } = k.memory;
  if (opened !== buffer) {
    opened = buffer;
    inside.heart = null;
  }
  const by = every / camera.focal;
  const P = new Float32Array(buffer, k.at(0), 64);
  P.set([camera.x / unit, camera.y / unit, camera.z / unit, camera.fx, camera.fy, camera.fz, camera.rx * by, camera.ry * by, camera.rz * by, camera.ux * by, camera.uy * by, camera.uz * by, 1 / BOX, (BOX / 2 - 0.03) ** 2, heart?.flat ?? 0, heart?.reach ?? 1]);
  [inks.old, inks.blue, inks.white, inks.birth, inks.cold].forEach((ink, n) => P.set(ink, 16 + n * 3));
  if (LOOKS.white < 1) for (let c = 22; c < 25; c += 1) P[c] *= LOOKS.white;
  // (How far down in the gas the eye itself is: 0 to 1.)
  const inIt = Math.max(0, Math.min(1, (LOOKS.low[0] - Math.abs(camera.y / unit)) / (LOOKS.low[0] - LOOKS.low[1])));
  const at = ([far, close]: Two): number => far + (close - far) * near;
  P.set([at(LOOKS.dust), at(LOOKS.lumps), by, LOOKS.grow, at(LOOKS.cold) * inside.cold, LOOKS.thin, LOOKS.rise, at(LOOKS.toe), at(LOOKS.young), at(LOOKS.births), at(LOOKS.old), at(LOOKS.blue), LOOKS.sure[0] + (LOOKS.sure[1] - LOOKS.sure[0]) * inIt, inIt, LOOKS.until, LOOKS.often, ARMS.on ? 1 : 0], 34);
  P.set([COLD_NEAR.from, 1 / (COLD_NEAR.full - COLD_NEAR.from), COLD_NEAR.floor], 51);
  if (heart !== null && (inside.heart !== heart.a || inside.glows !== LOOKS.heart)) {
    const table = new Float32Array(buffer, k.at(1), 1024 * 4);
    for (let i = 0; i < 1024; i += 1) for (let c = 0; c < 3; c += 1) table[i * 4 + c] = heart.a[i * 3 + c] * LOOKS.heart;
    inside.heart = heart.a;
    inside.glows = LOOKS.heart;
  }
  // (The middle of the picture is the middle of the lines, whatever is over at the edge: a line's dots are `every` from the corner.)
  shifted(P, W, H, w, h, every);
  if (turns !== 3) {
    k.march(W, H, 0, 1);
    seenThrough.made += 1;
  }
  // (The eye closes a little where all is bright, a cloud one stands beside, and opens where all is dark: so no roll is a flash.)
  const opens = Math.max(EYE.least, Math.min(ARMS.on ? EYE.suns + (EYE.most - EYE.suns) * Math.min(1, inside.young) : EYE.most, ((EYE.rests * (0.35 + 0.65 * inside.glow)) / Math.max(0.01, k.level(W * H))) ** EYE.much)) ** near;
  const picture = new Uint32Array(buffer, k.at(6), w * h);
  picture.set(pixels.length === w * h ? pixels : pixels.subarray(0, w * h));
  if (before !== null) new Float32Array(buffer, k.at(8), before.through.length).set(before.through);
  k.lay(w, h, W, H, every, share, ground >>> 0, veil, ARMS.on ? opens * MARCH.lift : opens, before?.hides ?? 0);
  pixels.set(picture);
  Object.assign(seenThrough, { W, H, by: every, sky: new Float32Array(buffer, k.at(5), W * H * 4), upto: new Float32Array(buffer, k.at(7), W * H * 4) });
  return true;
}
function shifted(P: Float32Array, W: number, H: number, w: number, h: number, every: number): void {
  const [a, b] = [W / 2 - w / every / 2, H / 2 - h / every / 2];
  for (let c = 0; c < 3; c += 1) P[3 + c] += a * P[6 + c] - b * P[9 + c];
}

/** Where the last march was seen from, and how often it has been gone on with: so a view that stands still is not worked out again, and one that moves has every second row anew in turn. */
const last = { from: new Float64Array(16), odd: 0, fresh: 0, of: '' };
/** Moved by less than this share of a line's width, it stands. */
const STANDS = 0.02;
/** How many dots a line of sight stands for, each way: about as many lines whatever the window, for each asks often (`often`). (GALAXY ARMS: fewer, for what has an edge stands before it; and calmer so: 185 flashes on the bench's way, 273 before.) */
export const everyOf = (cells: number): number => (cells > 150_000 ? 10 : cells > 100_000 ? 9 : 8) * (ARMS.on ? (cells > 150_000 ? 2.2 : 1.5) : 1);
/** One picture of it, as `drawHaze`, with what can be kept from the last one kept. `of`: whose, and in what light. */
export function hazeNow(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, inks: Inks, heart: Heart | null, share: number, ground: number, near: number, of: string, veil: number, before: Before | null = null): boolean {
  const now = [camera.x / unit, camera.y / unit, camera.z / unit, camera.fx, camera.fy, camera.fz, camera.rx, camera.ry, camera.rz, camera.focal, near];
  const name = `${of}|${w}|${h}|${inside.left}`;
  const close = Math.max(0.05, Math.hypot(now[0], now[1], now[2]) - 1);
  let moved = 0;
  for (let n = 0; n < now.length; n += 1) moved = Math.max(moved, Math.abs(now[n] - last.from[n]) / (n < 3 ? Math.min(close, 0.2) : 1));
  // (How the picture itself has moved; what it is drawn in may change besides.)
  const went: [number, number] = [0, Math.hypot(now[0] - last.from[0], now[1] - last.from[1], now[2] - last.from[2])];
  for (let n = 3; n < 9; n += 1) went[0] = Math.max(went[0], Math.abs(now[n] - last.from[n]));
  const every = everyOf(w * h);
  const line = every / camera.focal;
  let turns: 0 | 1 | 2 | 3 = 0;
  if (name === last.of) {
    if (moved < STANDS * line) turns = last.fresh >= 2 ? 3 : ((1 + (last.odd ^= 1)) as 1 | 2);
    else turns = moved > JUMP ? 0 : ((1 + (last.odd ^= 1)) as 1 | 2);
  }
  if (moved >= STANDS * line || turns === 0) {
    last.from.set(now);
    last.fresh = turns === 0 ? 2 : 0;
  }
  if (turns === 1 || turns === 2) last.fresh += 1;
  last.of = name;
  return drawHaze(pixels, w, h, camera, unit, inks, heart, every, share, ground, near, turns, veil, went, before);
}
/** Moved by more than this between two pictures (a flight, a view put elsewhere) all of it is worked out anew. */
const JUMP = 0.12;
