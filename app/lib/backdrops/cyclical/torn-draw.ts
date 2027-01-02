import { mix } from '../engine';
import { FLAT } from './hole-look';
import { hash } from './rails';
import { BESIDE, standAt, TORN, type Torn } from './torn';

/**
 * A GALAXY TORN BY A HOLE, one moment of it drawn (docs/lanes/torn-galaxy/BRIEF.md): its few hundred stars (`torn.ts`) as a body and not as points. Each star
 * stands for a small clump of its own colour: a dot of the clump lies a little way from it toward (or away from) two of those that stood beside it in the galaxy, so the
 * clump is drawn out, bent and wound up exactly as they are. (Mixed round the hole, by how far out and how far turned: between two stars on the
 * ring a dot is on the ring.) What goes behind the hole has its light bent round it, nothing of it is ever on the disc; what comes towards us
 * is brighter, what is nearer in whiter; and it is all put down in a few tones by the site's dither.
 */
export const TORN_LOOK = {
  /** Dots there are for a hole whose disc is `at` cells: as many to a cell of the picture at every size, between the least and the most. */
  dots: 14_000,
  at: 32,
  least: 1500,
  most: 20_000,
  /** How far toward each of its two neighbours a dot lies at the most, and how far away from them. */
  loose: 0.5,
  past: 0.18,
  tones: 6,
  /** How much brighter for coming towards us, how white near the ring. */
  beam: 0.44,
  white: 0.7,
  hot: 2.2,
  bend: 0.77,
};
const UP = Math.sqrt(1 - FLAT * FLAT);
/** How a ring lies to us: how flat it is seen, how much of its depth is toward us (`up`; under 0: its lower half is the near one), and which way round it runs (`way`, 1 or -1). The old holes' all lay one way; each new one (`one-hole.ts` `planeOf`) has its own. */
export type Lies = { readonly flat: number; readonly up: number; readonly way: number };
const LAY: Lies = { flat: FLAT, up: UP, way: 1 };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const c01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

const STEPS = 4096;
const SINE = Float32Array.from({ length: STEPS + STEPS / 4 }, (_, n) => Math.sin((n / STEPS) * 2 * Math.PI));
/** How hot what is so far out is, 64 steps to a disc. */
const HOTS = 1024;
const HOT = Float32Array.from({ length: HOTS + 1 }, (_, n) => c01((2.15 / Math.max(1.4, n / 64)) ** 2.2));
/** How bright so much light is, 0 to 1: by its logarithm, full at 22 (from a table: it is asked for every cell). */
const TONES = 4096;
const TONES_PER = (TONES * 1.6) / 22;
const TONE = Float32Array.from({ length: TONES + 1 }, (_, n) => Math.log1p((n * 22) / TONES) / Math.log1p(22));
const PER = STEPS / (2 * Math.PI);

/** A galaxy's dots: whose clump each is of, the two it leans to, and how much. */
type Dots = { a: Uint16Array; b: Uint16Array; c: Uint16Array; q: Float32Array; s: Float32Array };
const DOTS = new WeakMap<Torn, Dots>();
function dotsOf(torn: Torn): Dots {
  let d = DOTS.get(torn);
  if (d !== undefined) return d;
  const n = TORN_LOOK.most;
  d = { a: new Uint16Array(n), b: new Uint16Array(n), c: new Uint16Array(n), q: new Float32Array(n), s: new Float32Array(n) };
  const from = hash(torn.seed, 0x70a3) / 4294967296;
  // (Star after star, so that the first so many are an even share of each; the first dot of a star is the star.)
  const step = 0.6180339887498949;
  for (let k = 0; k < n; k += 1) {
    const i = k % torn.n;
    const luck = hash(torn.seed, 0x70a4, k);
    d.a[k] = i;
    d.b[k] = torn.beside[i * BESIDE + (luck % BESIDE)];
    d.c[k] = torn.beside[i * BESIDE + ((luck >>> 8) % BESIDE)];
    if (k < torn.n) continue;
    // (A little to the other side too: a clump that only leaned inward would make the whole galaxy narrower than its stars are.)
    d.q[k] = ((from + k * step) % 1) * (TORN_LOOK.loose + TORN_LOOK.past) - TORN_LOOK.past;
    d.s[k] = ((luck >>> 12) / 1048576) * (TORN_LOOK.loose + TORN_LOOK.past) - TORN_LOOK.past;
  }
  DOTS.set(torn, d);
  return d;
}

/** A place round the hole as it is seen: across and down in discs, and how far behind the hole it is (under 0). */
export function seenAt(x: number, y: number, z: number, view: Pick<TornView, 'tilt' | 'turn' | 'lies'>): { x: number; y: number; deep: number } {
  const { flat, up, way } = view.lies ?? LAY;
  const [c, s] = [Math.cos(view.turn), Math.sin(view.turn)];
  const [a, b] = [x * c - y * s, (x * s + y * c) * way];
  const deep = -b * up + z * flat;
  let [u, v] = [a, b * flat + z * up];
  if (deep < 0) {
    const r = Math.max(1e-3, Math.hypot(u, v));
    const to = (r + Math.sqrt(r * r + 4 * TORN_LOOK.bend * -deep)) / 2;
    [u, v] = [(u * to) / r, (v * to) / r];
  }
  const [ct, st] = [Math.cos(view.tilt), Math.sin(view.tilt)];
  return { x: u * ct - v * st, y: u * st + v * ct, deep };
}
/** The way on the screen (across, down, away from the eye) as the ring's plane has it, before the way in is turned. */
export function inPlane(x: number, y: number, away: number, view: Pick<TornView, 'tilt' | 'turn' | 'lies'>): readonly [number, number, number] {
  const { flat, up, way } = view.lies ?? LAY;
  const [ct, st] = [Math.cos(view.tilt), Math.sin(view.tilt)];
  const [u, v] = [x * ct + y * st, -x * st + y * ct];
  const b = (v * flat - away * up) * way;
  const [c, s] = [Math.cos(view.turn), Math.sin(view.turn)];
  return [u * c + b * s, -u * s + b * c, v * up + away * flat];
}
/** Where it is put: the hole's middle, disc and ring's lean; `turn` turns the way in within the ring's plane. */
export type TornView = { w: number; h: number; cx: number; cy: number; r: number; tilt: number; turn: number; lies?: Lies; /** The other holes' discs on the picture: none of it is ever on one. */ others?: readonly Dark[] };
export type Dark = { readonly x: number; readonly y: number; readonly r: number };
const onDark = (others: readonly Dark[], x: number, y: number): boolean => {
  for (let n = 0; n < others.length; n += 1) {
    const o = others[n];
    const [dx, dy] = [x + 0.5 - o.x, y + 0.5 - o.y];
    if (dx * dx + dy * dy < o.r * o.r) return true;
  }
  return false;
};
/** What it is drawn in: a star's ink by its age (0 to 1), its dust's, white, the page's floor. `light`: 0 to 1, how much of it there is (less of it is fewer dots, not dimmer ones). */
export type TornInks = { ink: (age: number) => number; dust: number; white: number; floor: number; light: number; gain?: number };

/** What has come to each cell: its light, that light's red, green and blue, its dust. (Side by side: a dot touches one place in the memory, not five.) */
const EACH = 5;
let sum = new Float32Array(0);
let cells = new Int32Array(0);
const AGES = 16;
const INK = new Float32Array(AGES * 3);

/** One moment `t` of it put down on `px`. Returns the cells it lit. */
export function drawTorn(px: Uint32Array, torn: Torn, t: number, view: TornView, inks: TornInks): number {
  const { w, h, cx, cy, r } = view;
  if (!(r > 0) || !(inks.light > 0)) return 0;
  if (cells.length < px.length) [sum, cells] = [new Float32Array(px.length * EACH), new Int32Array(px.length)];
  const { flat, up, way } = view.lies ?? LAY;
  const others = view.others ?? [];
  const stand = standAt(torn, t, up * way, flat);
  const dots = dotsOf(torn);
  const many = Math.round(Math.max(TORN_LOOK.least, Math.min(TORN_LOOK.most, TORN_LOOK.dots * (r / TORN_LOOK.at) ** 2)));
  // (As bright at every size: what one dot is worth goes by how many there are and how big the hole is.)
  const each = (42_000 / many) * (r / TORN_LOOK.at) ** 2 * (inks.gain ?? 1);
  const shown = Math.round(many * Math.min(1, inks.light));
  const [ca, sa] = [Math.cos(view.tilt) * r, Math.sin(view.tilt) * r];
  const [wr, wg, wb] = [inks.white & 255, (inks.white >>> 8) & 255, (inks.white >>> 16) & 255];
  for (let k = 0; k < AGES; k += 1) {
    const ink = inks.ink((k + 0.5) / AGES);
    for (let q = 0; q < 3; q += 1) INK[k * 3 + q] = (ink >>> (q * 8)) & 255;
  }
  const { rho, turn, z, toward, lost } = stand;
  const { a: dotA, b: dotB, c: dotC, q: dotQ, s: dotS } = dots;
  const { age: ages, gas } = torn;
  const { bend, beam, hot: hotter, white: whiter } = TORN_LOOK;
  const [acc, list, turned, nearest] = [sum, cells, view.turn, TORN.gone];
  let touched = 0;
  for (let k = 0; k < shown; k += 1) {
    const i = dotA[k];
    if (lost[i] === 1) continue;
    let j = dotB[k];
    let m = dotC[k];
    if (lost[j] === 1) j = i;
    if (lost[m] === 1) m = i;
    const q = dotQ[k];
    const s = dotS[k];
    const p = 1 - q - s;
    const out = rho[i] * p + rho[j] * q + rho[m] * s;
    // (Nearer in than anything lasts: a dot past the end of its clump, not matter.)
    if (out < nearest) continue;
    const at = (turn[i] * p + turn[j] * q + turn[m] * s + turned) * PER;
    const step = Math.floor(at) & (STEPS - 1);
    const x = out * SINE[step + STEPS / 4];
    const y = out * SINE[step] * way;
    const high = z[i] * p + z[j] * q + z[m] * s;
    const deep = -y * up + high * flat;
    let u = x;
    let v = y * flat + high * up;
    if (deep < 0) {
      // Behind the hole: its light comes round it, the ray's place on the sky that much farther out.
      const b = Math.max(1e-3, Math.sqrt(u * u + v * v));
      const to = (b + Math.sqrt(b * b + 4 * bend * -deep)) / 2;
      if (to < 1.02) continue;
      u *= to / b;
      v *= to / b;
    }
    const X = Math.floor(cx + u * ca - v * sa);
    const Y = Math.floor(cy + u * sa + v * ca);
    if (X < 0 || Y < 0 || X >= w || Y >= h || (others.length > 0 && onDark(others, X, Y))) continue;
    const cell = Y * w + X;
    const o = cell * EACH;
    if (acc[o] === 0 && acc[o + 4] === 0) {
      list[touched] = cell;
      touched += 1;
    }
    const age = ages[i];
    if (age < 0) {
      acc[o + 4] += each;
      continue;
    }
    const comes = Math.max(0.35, 1 + beam * (toward[i] * p + toward[j] * q + toward[m] * s));
    const hot = HOT[Math.min(HOTS, Math.floor(Math.sqrt(out * out + high * high) * 64))];
    const l = comes * comes * comes * (1 + hotter * hot) * (gas[i] === 1 ? 1.25 : 1) * each;
    const pale = whiter * hot;
    const ink = Math.min(AGES - 1, Math.floor(age * AGES)) * 3;
    acc[o] += l;
    acc[o + 1] += (INK[ink] + (wr - INK[ink]) * pale) * l;
    acc[o + 2] += (INK[ink + 1] + (wg - INK[ink + 1]) * pale) * l;
    acc[o + 3] += (INK[ink + 2] + (wb - INK[ink + 2]) * pale) * l;
  }
  let lit = 0;
  for (let k = 0; k < touched; k += 1) {
    const cell = cells[k];
    const o = cell * EACH;
    const dusty = sum[o + 4];
    const d = BAYER[((Math.floor(cell / w) & 3) << 2) + ((cell % w) & 3)];
    if (dusty > 0) {
      const part = Math.floor(Math.min(1, dusty * 0.5) * 3 + d * 0.9) / 3;
      if (part > 0) px[cell] = mix(px[cell] === 0 ? inks.floor : px[cell], inks.dust, 0.55 * part);
    }
    const l = sum[o];
    if (l > 0) {
      const part = Math.min(1, Math.floor(TONE[Math.min(TONES, Math.floor(l * TONES_PER))] * TORN_LOOK.tones + d) / TORN_LOOK.tones);
      if (part > 0) {
        lit += 1;
        const c = (0xff000000 | (Math.round(sum[o + 3] / l) << 16) | (Math.round(sum[o + 2] / l) << 8) | Math.round(sum[o + 1] / l)) >>> 0;
        px[cell] = mix(px[cell] === 0 ? inks.floor : px[cell], part > 0.86 ? mix(c, inks.white, (part - 0.86) * 3) : c, 0.3 + 0.7 * part);
      }
    }
    sum[o] = sum[o + 1] = sum[o + 2] = sum[o + 3] = sum[o + 4] = 0;
  }
  return lit;
}

/** From far off: one short bright stroke, `STROKE` of its stars, along the way they are strewn. */
export const STROKE = 10;
const LINES = new WeakMap<Torn, Int32Array>();
function lineOf(torn: Torn): Int32Array {
  let line = LINES.get(torn);
  if (line !== undefined) return line;
  // (Of its suns, those a like share of the way along it apart, a while after the hole; not its loose ends.)
  const { turn } = standAt(torn, 60, UP, FLAT);
  const suns = Array.from({ length: torn.n }, (_, i) => i).filter((i) => torn.age[i] >= 0).sort((a, b) => turn[a] - turn[b] || a - b);
  line = Int32Array.from({ length: STROKE }, (_, k) => suns[Math.floor((0.15 + (0.7 * (k + 0.5)) / STROKE) * suns.length)]);
  LINES.set(torn, line);
  return line;
}
export function drawStroke(px: Uint32Array, torn: Torn, t: number, view: TornView, inks: TornInks): number {
  const { w, h, cx, cy, r } = view;
  const line = lineOf(torn);
  const { flat, up, way } = view.lies ?? LAY;
  const stand = standAt(torn, t, up * way, flat, line);
  let lit = 0;
  for (const i of line) {
    if (stand.lost[i] === 1) continue;
    const at = seenAt(stand.rho[i] * Math.cos(stand.turn[i]), stand.rho[i] * Math.sin(stand.turn[i]), stand.z[i], view);
    if (at.deep < 0 && Math.hypot(at.x, at.y) < 1.02) continue;
    const [x, y] = [Math.floor(cx + at.x * r), Math.floor(cy + at.y * r)];
    if (x < 0 || y < 0 || x >= w || y >= h || onDark(view.others ?? [], x, y)) continue;
    const cell = y * w + x;
    px[cell] = mix(px[cell] === 0 ? inks.floor : px[cell], mix(inks.ink(torn.age[i]), inks.white, 0.65), inks.light);
    lit += 1;
  }
  return lit;
}
