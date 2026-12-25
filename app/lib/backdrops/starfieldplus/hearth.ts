/**
 * HEARTH (docs/lanes/hearth/BRIEF.md): a galaxy seen from outside as a galaxy looks. A gold heart, black lanes before the light, blue-white arms, a few rose fires where
 * suns are born, thin violet gas between. Pure sums over five maps (`../cyclical/hearth-map.ts`); when it is drawn and how much of it is `hearth-live.ts`'s.
 *
 *   once a galaxy (and while its gas arrives):  its maps
 *   once a slant:    `dress`: the disc as it looks from there, squeezed and coloured already, three bytes a place, and how much of the heart comes through it
 *   once an age:     `heartTable`: the round heart's own light, by how near to it a line of sight passes
 *   every picture:   `drawDisc`: where a cell's line of sight meets the disc, one look into the dress, one into the table, the page's 4 x 4 pattern in twenty steps
 *
 * Lengths are in the galaxy's own one (`unitOf`), its heart at 0, 0, 0; the maps are `BOX` wide.
 */
import { allOf, type Steps } from '../shared/slices';
import { drawComing } from './hearth-coming';
import type { Camera } from './universe';

/** The one switch. Off: every picture is as it was, cell for cell. */
export const HEARTH = { on: true as boolean };

/** How wide the maps are, in the galaxy's radius; how many places a side they have; how many maps lie side by side: old suns, suns a while old, young suns, births, gas. */
export const BOX = 2.8;
export const SIDE = 256;
export const MAPS = 5;

/** An ink, 0 to 1 a channel. */
export type Ink = readonly [number, number, number];
export type Inks = {
  /** The old suns of the disc, and the heart from its rim to its middle. */
  readonly old: Ink; readonly rim: Ink; readonly amber: Ink; readonly pale: Ink;
  readonly blue: Ink; readonly white: Ink; readonly birth: Ink;
  /** The cold gas between the arms. */
  readonly cold: Ink;
};
/** (`cells`: the same bytes, four at a time.) */
export type Dress = { readonly n: number; readonly rgb: Uint8Array; readonly cells: Uint32Array };
export function newDress(n: number): Dress {
  const cells = new Uint32Array(n * n);
  return { n, cells, rgb: new Uint8Array(cells.buffer) };
}

const mixed = (a: Ink, b: Ink, t: number): Ink => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const inkOf = (cell: number): Ink => [(cell & 255) / 255, ((cell >>> 8) & 255) / 255, ((cell >>> 16) & 255) / 255];

/** The dyes a backdrop has at hand that the inks are mixed of. */
type Dyes = 'royal-blue' | 'light-blue' | 'orchid' | 'vellum' | 'rose' | 'light-red' | 'tangerine' | 'daffodil';
/** The warm ones it lacks, mixed: apricot, amber, cream and butter, near enough to the site's own by those names. */
export function warmInks(d: (name: Dyes) => Ink): { apricot: Ink; amber: Ink; cream: Ink; butter: Ink } {
  const amber = mixed(mixed(d('tangerine'), d('vellum'), 0.45), d('daffodil'), 0.22);
  return { apricot: mixed(d('tangerine'), d('daffodil'), 0.16), amber, cream: mixed(d('vellum'), d('tangerine'), 0.12), butter: mixed(amber, d('vellum'), 0.2) };
}
/** The inks at an age (0 its first suns, 1 burnt out): the old suns' goes from cream over apricot to light red. (`small`: a dwarf's, all its life bluer.) */
export function inksAt(dye: (name: Dyes) => number, age: number, small = false): Inks {
  const d = (name: Dyes): Ink => inkOf(dye(name));
  const { apricot, amber, cream, butter } = warmInks(d);
  const a = clamp01(age);
  const old = a < 0.3 ? mixed(cream, apricot, 0.4 + (0.6 * a) / 0.3) : mixed(apricot, d('light-red'), (0.75 * (a - 0.3)) / 0.7);
  const [violet, deep] = [mixed(d('royal-blue'), d('orchid'), 0.62), mixed(d('royal-blue'), d('orchid'), 0.25)];
  const late = Math.max(0, a - 0.4);
  return {
    old: small ? mixed(mixed(d('light-blue'), cream, 0.45), old, 0.6 * a) : mixed(old, d('light-red'), 0.35), rim: mixed(apricot, d('light-red'), 0.5 * late), amber: mixed(amber, apricot, 0.6 * late), pale: mixed(butter, d('vellum'), 0.6),
    blue: mixed(d('royal-blue'), d('light-blue'), 0.8), white: d('vellum'), birth: mixed(d('rose'), d('light-red'), 0.55),
    cold: [violet[0] * 0.62 + deep[0] * 0.2, violet[1] * 0.62 + deep[1] * 0.2, violet[2] * 0.62 + deep[2] * 0.2],
  };
}

/** The squeeze (as an eye does it: the faint still shows, the bright keeps its colour), by brightness: so many times. */
const SQUEEZES = 4096;
const TOP = 64;
const SQUEEZE = (() => {
  const a = new Float32Array(SQUEEZES);
  for (let i = 0; i < SQUEEZES; i += 1) {
    const v = ((i + 0.5) / SQUEEZES) ** 2 * TOP;
    a[i] = (Math.asinh(v) / Math.asinh(12) / v) * 1.36;
  }
  return a;
})();
const squeeze = (v: number): number => SQUEEZE[Math.min(SQUEEZES - 1, (Math.sqrt(v / TOP) * SQUEEZES) | 0)];
/** A byte of a dress is worth this much of an ink (room is left over one: births and the heart are brighter than any ink). */
export const BYTE = 200;

/** How much of its gas, and of its young suns and births, a galaxy has left at its age. */
export type Left = { readonly gas: number; readonly young: number; /** DOTS AND GLOW: how thick the dust in it is, and how much of its suns' light the dust throws back (none given: the lanes go by the gas, and all of it). */ readonly dust?: number; readonly glow?: number };
const ALL: Left = { gas: 1, young: 1 };

/** The disc as it looks from a slant (1: from straight above; more, the flatter one looks): `out` is written over when one is given. (`from`, `to`: these rows of it alone, for one made over several pictures.) */
export function dress(map: Float32Array, n: number, slant: number, inks: Inks, left: Left = ALL, out: Dress = newDress(n), from = 0, to = n): Dress {
  const all = left.gas;
  const thick = left.dust ?? all;
  const glow = left.glow ?? 1;
  const lit = left.young * glow;
  const p = out.rgb;
  // (Looked at flat, one sees through more of it: but the thin gas would lie there as a skirt, and the births as beads, if they grew as the arms do.)
  const [thin, few] = [Math.min(slant, 1.9), Math.min(slant, 1.6 + 0.35 * (slant - 1.6))];
  const { old: O, blue: B, white: W, birth: F, cold: C } = inks;
  for (let q = from * n * MAPS, c = from * n * 4; c < to * n * 4; q += MAPS, c += 4) {
    const gas = map[q + 4] * all;
    const young = map[q + 2] * lit;
    if (gas + young + map[q] + map[q + 1] + map[q + 3] < 1e-4) {
      p[c] = p[c + 1] = p[c + 2] = 0;
      p[c + 3] = 255;
      continue;
    }
    // Before the lit gas the lanes stand black; what is behind the gas comes through less, what lies in it half.
    const tau = map[q + 4] * thick * slant * 0.6;
    const black = 1 - 0.62 * Math.min(1, tau / 2.4);
    const half = 1 / (1 + 0.5 * tau);
    const y = young * slant * half;
    const s = map[q + 3] * lit * few * half;
    const o = glow * 0.27 * map[q] * slant * black * (0.35 + 0.65 * half);
    const b = 0.5 * y * (0.45 + 0.55 * black);
    const f = 0.121 * s * Math.sqrt(s);
    const w = glow * 0.1 * map[q + 1] * slant * black * half + 0.035 * y * y;
    let r = O[0] * o + B[0] * b + W[0] * w + F[0] * f;
    let g = O[1] * o + B[1] * b + W[1] * w + F[1] * f;
    let l = O[2] * o + B[2] * b + W[2] * w + F[2] * f;
    const k = squeeze(0.35 * r + 0.45 * g + 0.2 * l + 1e-6);
    r *= k;
    g *= k;
    l *= k;
    // The cold gas shows of itself only where nothing burns.
    const m = Math.min(1.6, gas * thin);
    const cold = 0.336 * Math.sqrt(m) * (0.55 + 0.45 * Math.min(1, m)) * (0.55 + 0.45 * black);
    r += C[0] * cold * Math.max(0, 1 - 1.2 * r);
    g += C[1] * cold * Math.max(0, 1 - 1.2 * g);
    l += C[2] * cold * Math.max(0, 1 - 1.2 * l);
    p[c] = Math.min(255, r * BYTE);
    p[c + 1] = Math.min(255, g * BYTE);
    p[c + 2] = Math.min(255, l * BYTE);
    p[c + 3] = 255 * (0.5 + 0.5 * Math.exp(-tau));
  }
  return out;
}

/** A round light in the middle: three numbers for each of `HEARTS` distances a line of sight may pass it at, by the root, out to `reach`; and how flat the ball is pressed. */
export type Heart = { readonly a: Float32Array; readonly reach: number; readonly flat: number };
export const HEARTS = 1024;
/** A disc's heart, and a giant, which is nothing else: how far out each goes, how flat, and how bright it is so far from its middle. */
const BALLS = {
  disc: { reach: 0.8, flat: 1.612, much: 1.55, light: (d: number): number => Math.exp(-d / 0.052) * 42 + Math.exp(-d / 0.13) * 5 + Math.exp(-d / 0.011) * 420 },
  giant: { reach: 1.35, flat: 1, much: 0.65, light: (d: number): number => (26 / ((d / 0.07) ** 2.05 + 0.1)) * Math.exp(-((d / 0.95) ** 2.2)) },
} as const;
/** How much of a heart a line of sight has, by how near it passes: once for the page. */
const through: Partial<Record<keyof typeof BALLS, Float32Array>> = {};
function* heartSteps(kind: keyof typeof BALLS): Steps<Float32Array> {
  const kept = through[kind];
  if (kept !== undefined) return kept;
  const { reach, light, much } = BALLS[kind];
  const out = new Float32Array(HEARTS);
  for (let i = 0; i < HEARTS; i += 1) {
    const b = (((i + 0.5) / HEARTS) ** 2 * reach) ** 2;
    let s = 0;
    // (Finer near by, where all of the light is.)
    for (let k = 0; k < 400; k += 1) {
      const z = ((k + 0.5) / 400) ** 2 * 1.4;
      s += light(Math.sqrt(b + z * z)) * 2 * ((k + 0.5) / 400) * (1.4 / 400);
    }
    out[i] = s * 2 * much;
    if (i % 64 === 63) yield;
  }
  return (through[kind] = out);
}
const heartLight = (kind: keyof typeof BALLS): Float32Array => through[kind] ?? allOf(heartSteps(kind));
/** The heart's light coloured and squeezed. `much`: how much of it there is. */
/** What the heart's light takes to work out, once for the page (some ten milliseconds): made ahead, in pieces. */
export const readyHeart = (kind: keyof typeof BALLS): Steps<unknown> => heartSteps(kind);
export function heartTable(inks: Inks, kind: keyof typeof BALLS = 'disc', much = 1): Heart {
  const light = heartLight(kind);
  const { reach, flat } = BALLS[kind];
  const a = new Float32Array(HEARTS * 3);
  for (let i = 0; i < HEARTS; i += 1) {
    const h = light[i] * much;
    const ink = h < 2.5 ? mixed(inks.rim, inks.amber, (kind === 'giant' ? 0.6 : 1) * (h / 2.5)) : mixed(kind === 'giant' ? mixed(inks.rim, inks.amber, 0.6) : inks.amber, inks.pale, clamp01((h - 2.5) / 9));
    const v = 1.1 * h;
    const k = squeeze(v * (0.35 * ink[0] + 0.45 * ink[1] + 0.2 * ink[2]) + 1e-6);
    // (To nothing where it is cut off, or the cut would show as a rim.)
    const rim = clamp01((1 - ((i + 0.5) / HEARTS) ** 2) / (kind === 'giant' ? 0.9 : 0.35)) ** (kind === 'giant' ? 2 : 1);
    for (let q = 0; q < 3; q += 1) a[i * 3 + q] = Math.min(255, ink[q] * v * k * BYTE) * rim;
  }
  return { a, reach, flat };
}

/** Twenty steps of the page's 4 x 4 pattern: for each of its 16 places and each brightness, what a channel is taken times, to be the part of a full ink that shows. */
const STEPS = 20;
const LEVELS = 512;
const STEP = (() => {
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const a = new Float32Array(16 * LEVELS);
  for (let q = 0; q < 16; q += 1) for (let i = 1; i < LEVELS; i += 1) {
    const v = i / BYTE;
    a[q * LEVELS + i] = (Math.min(1, Math.floor(Math.min(1, v) * STEPS + (bayer[q] + 0.5) / 16) / STEPS) / v) * (255 / BYTE);
  }
  return a;
})();

/** Where a line that goes on as `a + b x` and `l0 + 2 l1 x + l2 x x` (its square) comes nearer than allowed: from, to; none: from is to. */
const span = { from: 0, to: 0 };
function between(A: number, B: number, C: number, w: number): void {
  // (A x x + 2 B x + C under nothing.)
  const D = B * B - A * C;
  if (A <= 1e-15) {
    span.from = 0;
    span.to = w;
    return;
  }
  if (D <= 0) {
    span.from = span.to = 0;
    return;
  }
  const root = Math.sqrt(D);
  span.from = Math.max(0, Math.ceil((-B - root) / A));
  span.to = Math.max(span.from, Math.min(w, Math.floor((-B + root) / A) + 1));
}

/**
 * HEARTH's hand-over: the clouds one flies among leave first, dot by dot, each whole till it goes, over the galaxy as it is from among its arms; when this much of the way is gone they all are, and only then does the
 * disc begin to come. Mixed with it to the end they hung before it as dim patches (the coordinator, 2026-12-24: "murky"); leaving while it came, a quarter of the pictures had both to draw, and those were the slow ones.
 */
export const CLOUDS_GONE = 0.15;
/**
 * IN WHICH ORDER THE CLOUDS' DOTS LEAVE as the disc comes (`draw-gas.ts`): the places of a square of 32 by 32, each next one as far as may be from those gone before it, from a first uneven sowing. So a share
 * of them is that share of the light whatever pattern the clouds are drawn in, and no pattern of its own is seen (an even one, 4 by 4 in 4 by 4, looked knitted). Once for the page, some milliseconds: made ahead.
 */
export const LEAVES = 32;
let leaving: Uint16Array | null = null;
export const leavesNow = (): Uint16Array => leaving ?? allOf(leavesSteps());
export function* leavesSteps(): Steps<Uint16Array> {
  if (leaving !== null) return leaving;
  const n = LEAVES * LEAVES;
  const full = Float32Array.from({ length: n }, (_, i) => ((Math.imul(Math.imul(i + 11, 0x9e3779b1) ^ (i >> 3), 0x85ebca6b) >>> 16) / 65536) * 0.35);
  const near: { x: number; y: number; much: number }[] = [];
  for (let y = -6; y <= 6; y += 1) for (let x = -6; x <= 6; x += 1) near.push({ x, y, much: Math.exp(-(x * x + y * y) / 4.5) });
  const order = new Uint16Array(n);
  for (let turn = 0; turn < n; turn += 1) {
    if (turn % 64 === 63) yield;
    let at = 0;
    for (let i = 1; i < n; i += 1) if (full[i] < full[at]) at = i;
    order[at] = turn;
    for (const { x, y, much } of near) full[(((at >> 5) + y) & 31) * LEAVES + ((at + x) & 31)] += much;
    full[at] = Infinity;
  }
  return (leaving = order);
}
/** What was there before (`bare`), where the clouds' dots have left: `left` of them are still there (`leavesNow`). */
export function putBack(pixels: Uint32Array, bare: Uint32Array, w: number, left: number): void {
  const order = leavesNow();
  const most = left * order.length;
  // (Which columns of each of its rows have left, once; then only those are gone to.)
  const cols: number[] = [];
  for (let row = 0; row < LEAVES; row += 1) {
    cols.length = 0;
    for (let c = 0; c < LEAVES; c += 1) if (order[row * LEAVES + c] >= most) cols.push(c);
    for (let start = row * w; start < pixels.length; start += LEAVES * w) for (const c of cols) for (let i = start + c, end = start + w; i < end; i += LEAVES) pixels[i] = bare[i];
  }
}

/**
 * One picture of the disc and its heart, over what is there (`ground` where nothing is). `unit`: the galaxy's one, in the camera's units; `by`: how much of it there is, 0 to 1.
 * With no dress there is only the heart (a giant): laid on as light, the brighter of the two in each colour, for
 * its own grains stand in it. With no heart there is only the disc (a dwarf).
 */
export function drawDisc(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, d: Dress | null, heart: Heart | null, by: number, ground: number): void {
  if (by <= 0) return;
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz } = camera;
  const [ox, oy, oz] = [camera.x / unit, camera.y / unit, camera.z / unit];
  const inv = 1 / camera.focal;
  const most = (BOX / 2) ** 2 * 0.97;
  if (by < 1 && drawComing(pixels, w, h, camera, unit, d, heart, by, ground, STEP, BOX, most)) return;
  const [sx, sy, sz] = [rx * inv, ry * inv, rz * inv];
  const F2 = heart === null ? 1 : heart.flat * heart.flat;
  const past = heart === null ? 0 : ox * ox + oy * oy * F2 + oz * oz - heart.reach * heart.reach;
  for (let y = 0; y < h; y += 1) {
    const up = (h / 2 - y - 0.5) * inv;
    const dx = fx + up * ux + (0.5 - w / 2) * sx;
    const dy = fy + up * uy + (0.5 - w / 2) * sy;
    const dz = fz + up * uz + (0.5 - w / 2) * sz;
    // The cells of this row whose line of sight meets the disc, as one stretch: where |its place there| is under the disc's edge, said without a division (so squared, in x).
    let [from, to] = [0, 0];
    if (d !== null) {
      const [ax, az, bx, bz] = [ox * dy - oy * dx, oz * dy - oy * dz, ox * sy - oy * sx, oz * sy - oy * sz];
      between(bx * bx + bz * bz - most * sy * sy, ax * bx + az * bz - most * dy * sy, ax * ax + az * az - most * dy * dy, w);
      [from, to] = [span.from, span.to];
      // (And where it goes down to it, not up from it.)
      if (Math.abs(sy) > 1e-12) {
        const edge = -dy / sy;
        if ((sy > 0) === (oy > 0)) to = Math.min(to, Math.ceil(edge));
        else from = Math.max(from, Math.floor(edge) + 1);
      } else if (dy * oy >= 0) to = from;
      if (from < to) (by < 1 ? cellsComing : someCells)(pixels, d.cells, d.n, heart, by, ground, (y & 3) << 2, y * w, from, to, ox, oy, oz, dx + sx * from, dy + sy * from, dz + sz * from, sx, sy, sz);
      else from = to = 0;
    }
    if (heart === null) continue;
    // The heart stands up over the disc: beside its stretch, and over its far edge, it is seen alone.
    const [a, b] = [ox * dx + oy * dy * F2 + oz * dz, ox * sx + oy * sy * F2 + oz * sz];
    between(past * (sx * sx + sy * sy * F2 + sz * sz) - b * b, past * (dx * sx + dy * sy * F2 + dz * sz) - a * b, past * (dx * dx + dy * dy * F2 + dz * dz) - a * a, w);
    const { from: h0, to: h1 } = span;
    if (h0 >= h1 || a + b * (h0 + h1) * 0.5 > 0) continue;
    const [e0, e1] = from < to ? [Math.min(h1, from), Math.max(h0, to)] : [h1, h1];
    if (h0 < e0) heartAlone(pixels, heart, by, ground, d === null, (y & 3) << 2, y * w, h0, e0, ox, oy, oz, dx, dy, dz, sx, sy, sz);
    if (e1 < h1) heartAlone(pixels, heart, by, ground, d === null, (y & 3) << 2, y * w, e1, h1, ox, oy, oz, dx, dy, dz, sx, sy, sz);
  }
}

/** The heart's own cells over bare sky, finished: for each step of its table and each place of the pattern (0: nothing there), for the heart, the share and the ground last asked for. */
const finished = { cells: new Uint32Array(HEARTS * 16), of: null as Float32Array | null, by: -1, ground: -1 };
function finish(heart: Heart, by: number, ground: number): Uint32Array {
  const { cells } = finished;
  if (finished.of === heart.a && finished.by === by && finished.ground === ground) return cells;
  Object.assign(finished, { of: heart.a, by, ground });
  for (let H = 0; H < HEARTS; H += 1) for (let q = 0; q < 16; q += 1) cells[(H << 4) + q] = laidOver(heart.a, H * 3, by, q, ground);
  return cells;
}
/** One cell of the heart's light over `under`; 0: none of it shows there. */
function laidOver(table: Float32Array, H: number, by: number, q: number, under: number): number {
  const r = table[H];
  const g = table[H + 1];
  const l = table[H + 2];
  const top = by * (r > g ? (r > l ? r : l) : g > l ? g : l);
  if (top < 1) return 0;
  const s = by * STEP[(q << 9) + (top >= LEVELS ? LEVELS - 1 : top | 0)];
  if (s === 0) return 0;
  const rest = 1 - (top * s) / (by * 255);
  const R = r * s + (under & 255) * rest;
  const G = g * s + ((under >>> 8) & 255) * rest;
  const L = l * s + ((under >>> 16) & 255) * rest;
  return (0xff000000 | ((L > 255 ? 255 : L) << 16) | ((G > 255 ? 255 : G) << 8) | (R > 255 ? 255 : R)) >>> 0;
}
/** Cells `from` to `to` of a row where only the heart is. */
function heartAlone(pixels: Uint32Array, heart: Heart, by: number, ground: number, light: boolean, row: number, start: number, from: number, to: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, sx: number, sy: number, sz: number): void {
  const F2 = heart.flat * heart.flat;
  const OO = ox * ox + oy * oy * F2 + oz * oz;
  const steps = HEARTS / Math.sqrt(heart.reach);
  // (While it comes there is another share of it in every picture: worked out cell by cell then, not a whole table for each.)
  const bare = by < 1 && !light ? null : finish(heart, by, ground);
  const placeAt = (x: number): number => {
    const X = dx + sx * x;
    const Y = dy + sy * x;
    const Z = dz + sz * x;
    const at = ox * X + oy * Y * F2 + oz * Z;
    const near = OO - (at * at) / (X * X + Y * Y * F2 + Z * Z);
    return Math.min(HEARTS - 1, Math.sqrt(Math.sqrt(near > 0 ? near : 0)) * steps);
  };
  let N0 = placeAt(from);
  for (let x0 = from; x0 < to; x0 += RUN) {
    const many = to - x0 < RUN ? to - x0 : RUN;
    const N1 = placeAt(x0 + many);
    const even = N1 - N0 < EVEN && N0 - N1 < EVEN && Math.abs(placeAt(x0 + many * 0.5) - (N0 + N1) / 2) < BENT;
    const sN = (N1 - N0) / many;
    for (let x = x0, N = N0; x < x0 + many; x += 1, N += sN) {
      const H = even ? N | 0 : placeAt(x) | 0;
      const q = row + (x & 3);
      const under = pixels[start + x];
      const cell = under !== 0 && !light ? laidOver(heart.a, H * 3, by, q, under) : bare === null ? laidOver(heart.a, H * 3, by, q, ground) : bare[(H << 4) + q];
      if (cell === 0) continue;
      if (under === 0 || !light) pixels[start + x] = cell;
      else {
        const rr = Math.max(under & 0xff, cell & 0xff);
        const gg = Math.max(under & 0xff00, cell & 0xff00);
        const ll = Math.max(under & 0xff0000, cell & 0xff0000);
        pixels[start + x] = (0xff000000 | ll | gg | rr) >>> 0;
      }
    }
    N0 = N1;
  }
}

/** So many cells of a row between two places in the disc that are worked out whole: between them even steps are right to a tenth of a map's place. */
const RUN = 8;
/** (While both views are there, longer ones; and in the first half of it, where the dress is seen this near, four cells have one place of it, as two have further off.) */
const RUN_BOTH = 16;
const FOUR = 0.6;
/** The heart's light is taken evenly along a run too, but where it changes faster than this many steps of its table, or half way along it is this far from the middle of the two ends (it passes the heart's own middle there, which would be left out). */
const EVEN = 60;
const BENT = 4;
/** So near that a place of the maps is wider than two cells, two cells side by side ask once (each still takes its own step of the pattern). */
const WIDE = 0.45;
/** (...and while both views are there, where nobody can tell, a good deal farther off.) */
const WIDE_BOTH = 1.5;
/** Cells `from` to `to` of a row, seen from `o` along `d` (a step a cell `s`). (By itself, so that it is made fast once and stays so.) */
function someCells(pixels: Uint32Array, cells: Uint32Array, n: number, heart: Heart | null, by: number, ground: number, row: number, start: number, from: number, to: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, sx: number, sy: number, sz: number): void {
  const last = n - 1;
  const k = n / BOX;
  const half = n / 2 - 0.5;
  const F2 = heart === null ? 1 : heart.flat * heart.flat;
  const table = heart === null ? STEP : heart.a;
  const steps = heart === null ? 0 : HEARTS / Math.sqrt(heart.reach);
  const OO = ox * ox + oy * oy * F2 + oz * oz;
  const part = by * 255;
  const [gr, gg, gb] = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
  let t = -oy / dy;
  let u = (ox + dx * t) * k + half;
  let v = (oz + dz * t) * k + half;
  /** How far along the heart's table the cell in hand is (its end and past it: none of its light). */
  const placeAt = (X: number, Y: number, Z: number): number => {
    const at = ox * X + oy * Y * F2 + oz * Z;
    const near = OO - (at * at) / (X * X + Y * Y * F2 + Z * Z);
    const N = Math.sqrt(Math.sqrt(near > 0 ? near : 0)) * steps;
    return N < HEARTS - 1 ? N : HEARTS - 1;
  };
  let N0 = heart === null ? HEARTS - 1 : placeAt(dx, dy, dz);
  for (let x0 = from; x0 < to; x0 += RUN) {
    const many = to - x0 < RUN ? to - x0 : RUN;
    const ex = dx + sx * many;
    const ey = dy + sy * many;
    const ez = dz + sz * many;
    t = -oy / ey;
    const u1 = (ox + ex * t) * k + half;
    const v1 = (oz + ez * t) * k + half;
    const su = (u1 - u) / many;
    const sv = (v1 - v) / many;
    const N1 = heart === null ? N0 : placeAt(ex, ey, ez);
    const none = N0 >= HEARTS - 1 && N1 >= HEARTS - 1;
    const even = N1 - N0 < EVEN && N0 - N1 < EVEN && (none || Math.abs(placeAt(dx + sx * many * 0.5, dy + sy * many * 0.5, dz + sz * many * 0.5) - (N0 + N1) / 2) < BENT);
    let N = N0;
    const sN = (N1 - N0) / many;
    const pair = Math.abs(su) + Math.abs(sv) < WIDE;
    let r0 = 0;
    let g0 = 0;
    let l0 = 0;
    for (let x = x0, end = x0 + many; x < end; x += 1, u += su, v += sv, N += sN) {
      if (!pair || ((x - x0) & 1) === 0) {
        const U = u | 0;
        const V = v | 0;
        if (u < 0 || v < 0 || U >= last || V >= last) {
          r0 = g0 = l0 = 0;
          continue;
        }
        // (Four places of the dress, mixed two channels at a time.)
        const A = V * n + U;
        const p = ((u - U) * 16) | 0;
        const q = ((v - V) * 16) | 0;
        const c0 = cells[A];
        const c1 = cells[A + 1];
        const c2 = cells[A + n];
        const c3 = cells[A + n + 1];
        const w3 = p * q;
        const w2 = (q << 4) - w3;
        const w1 = (p << 4) - w3;
        const w0 = 256 - w1 - w2 - w3;
        const rb = ((c0 & 0xff00ff) * w0 + (c1 & 0xff00ff) * w1 + (c2 & 0xff00ff) * w2 + (c3 & 0xff00ff) * w3) >>> 8;
        const ag = ((c0 >>> 8) & 0xff00ff) * w0 + ((c1 >>> 8) & 0xff00ff) * w1 + ((c2 >>> 8) & 0xff00ff) * w2 + ((c3 >>> 8) & 0xff00ff) * w3;
        r0 = rb & 255;
        g0 = (ag >>> 8) & 255;
        l0 = (rb >>> 16) & 255;
        if (!none) {
          const c = x - x0;
          const H = (even ? N | 0 : placeAt(dx + sx * c, dy + sy * c, dz + sz * c) | 0) * 3;
          const comes = (ag >>> 24) / 255;
          r0 += table[H] * comes * (1 - r0 / 420);
          g0 += table[H + 1] * comes * (1 - g0 / 420);
          l0 += table[H + 2] * comes * (1 - l0 / 420);
        }
      }
      const top = by * (r0 > g0 ? (r0 > l0 ? r0 : l0) : g0 > l0 ? g0 : l0);
      if (top < 1) continue;
      const s = by * STEP[((row + (x & 3)) << 9) + (top >= LEVELS ? LEVELS - 1 : top | 0)];
      if (s === 0) continue;
      const i = start + x;
      const under = pixels[i];
      const rest = 1 - (top * s) / part;
      const r = r0 * s + (under === 0 ? gr : under & 255) * rest;
      const g = g0 * s + (under === 0 ? gg : (under >>> 8) & 255) * rest;
      const l = l0 * s + (under === 0 ? gb : (under >>> 16) & 255) * rest;
      pixels[i] = (0xff000000 | ((l > 255 ? 255 : l) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)) >>> 0;
    }
    u = u1;
    v = v1;
    dx = ex;
    dy = ey;
    dz = ez;
    N0 = N1;
  }
}
/**
 * The same while it comes (`by` under 1), over what is left of the other view: each place of the dress for one, two or four cells, and the mixing in whole numbers, two colours at a time. A path of its own: it is
 * gone through beside a whole galaxy's other drawing, so it is the one that has to be quick.
 */
function cellsComing(pixels: Uint32Array, cells: Uint32Array, n: number, heart: Heart | null, by: number, ground: number, row: number, start: number, from: number, to: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, sx: number, sy: number, sz: number): void {
  const last = n - 1;
  const k = n / BOX;
  const half = n / 2 - 0.5;
  const F2 = heart === null ? 1 : heart.flat * heart.flat;
  const table = heart === null ? STEP : heart.a;
  const steps = heart === null ? 0 : HEARTS / Math.sqrt(heart.reach);
  const OO = ox * ox + oy * oy * F2 + oz * oz;
  const placeAt = (X: number, Y: number, Z: number): number => {
    const at = ox * X + oy * Y * F2 + oz * Z;
    const near = OO - (at * at) / (X * X + Y * Y * F2 + Z * Z);
    const N = Math.sqrt(Math.sqrt(near > 0 ? near : 0)) * steps;
    return N < HEARTS - 1 ? N : HEARTS - 1;
  };
  let t = -oy / dy;
  let u = (ox + dx * t) * k + half;
  let v = (oz + dz * t) * k + half;
  let N0 = heart === null ? HEARTS - 1 : placeAt(dx, dy, dz);
  // (A hair less than all of it: a full one's last step must not run over into the next colour.)
  const share = by * 0.994;
  for (let x0 = from; x0 < to; x0 += RUN_BOTH) {
    const many = to - x0 < RUN_BOTH ? to - x0 : RUN_BOTH;
    const ex = dx + sx * many;
    const ey = dy + sy * many;
    const ez = dz + sz * many;
    t = -oy / ey;
    const u1 = (ox + ex * t) * k + half;
    const v1 = (oz + ez * t) * k + half;
    const wide = (Math.abs(u1 - u) + Math.abs(v1 - v)) / many;
    const each = wide < FOUR && by < 0.5 ? 4 : wide < WIDE_BOTH ? 2 : 1;
    const su = ((u1 - u) * each) / many;
    const sv = ((v1 - v) * each) / many;
    const N1 = heart === null ? N0 : placeAt(ex, ey, ez);
    const none = N0 >= HEARTS - 1 && N1 >= HEARTS - 1;
    const even = N1 - N0 < EVEN && N0 - N1 < EVEN && (none || Math.abs(placeAt(dx + sx * many * 0.5, dy + sy * many * 0.5, dz + sz * many * 0.5) - (N0 + N1) / 2) < BENT);
    const sN = (N1 - N0) / many;
    for (let c = 0; c < many; c += each, u += su, v += sv) {
      const U = u | 0;
      const V = v | 0;
      if (u < 0 || v < 0 || U >= last || V >= last) continue;
      // (Four places of the dress, mixed two channels at a time.)
      const A = V * n + U;
      const p = ((u - U) * 16) | 0;
      const q = ((v - V) * 16) | 0;
      const c0 = cells[A];
      const c1 = cells[A + 1];
      const c2 = cells[A + n];
      const c3 = cells[A + n + 1];
      const w3 = p * q;
      const w2 = (q << 4) - w3;
      const w1 = (p << 4) - w3;
      const w0 = 256 - w1 - w2 - w3;
      const rb = ((c0 & 0xff00ff) * w0 + (c1 & 0xff00ff) * w1 + (c2 & 0xff00ff) * w2 + (c3 & 0xff00ff) * w3) >>> 8;
      const ag = ((c0 >>> 8) & 0xff00ff) * w0 + ((c1 >>> 8) & 0xff00ff) * w1 + ((c2 >>> 8) & 0xff00ff) * w2 + ((c3 >>> 8) & 0xff00ff) * w3;
      let r = rb & 255;
      let g = (ag >>> 8) & 255;
      let l = (rb >>> 16) & 255;
      if (!none) {
        const H = (even ? (N0 + sN * c) | 0 : placeAt(dx + sx * c, dy + sy * c, dz + sz * c) | 0) * 3;
        const comes = (ag >>> 24) / 255;
        r += table[H] * comes * (1 - r / 420);
        g += table[H + 1] * comes * (1 - g / 420);
        l += table[H + 2] * comes * (1 - l / 420);
      }
      // (Past a full one the pattern's step brings all three down together, so it keeps its hue: cut off one by one, the amber heart went green.)
      const most = r > g ? (r > l ? r : l) : g > l ? g : l;
      const level = (by * most) | 0;
      if (level < 1) continue;
      const lit = level >= LEVELS ? LEVELS - 1 : level;
      for (let x = x0 + c, end = Math.min(x0 + many, x + each); x < end; x += 1) {
        const s = STEP[((row + (x & 3)) << 9) + lit];
        if (s === 0) continue;
        // (What is laid and what is left of the rest come to no more than a full one: nothing to cut off.)
        const laid = share * s;
        const rest = (256 - most * laid * (256 / 255)) | 0;
        const i = start + x;
        const under = pixels[i] === 0 ? ground : pixels[i];
        pixels[i] = (0xff000000 | ((((under & 0xff00ff) * rest) >>> 8) & 0xff00ff) | ((((under & 0xff00) * rest) >>> 8) & 0xff00)) + (((l * laid) << 16) | ((g * laid) << 8) | (r * laid));
      }
    }
    u = u1;
    v = v1;
    dx = ex;
    dy = ey;
    dz = ez;
    N0 = N1;
  }
}
