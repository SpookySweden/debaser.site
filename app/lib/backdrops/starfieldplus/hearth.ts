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
import type { Camera } from './universe';

/** The one switch. Off: every picture is as it was, cell for cell. */
export const HEARTH = { on: false };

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

/** The site's dyes the inks are mixed of. */
type Dyes = 'royal-blue' | 'light-blue' | 'orchid' | 'butter' | 'vellum' | 'rose' | 'light-red' | 'apricot' | 'amber' | 'cream' | 'tangerine';
/** The inks at an age (0 its first suns, 1 burnt out): the old suns' goes from cream over apricot to light red. */
export function inksAt(dye: (name: Dyes) => number, age: number): Inks {
  const d = (name: Dyes): Ink => inkOf(dye(name));
  const a = clamp01(age);
  const old = a < 0.3 ? mixed(d('cream'), d('apricot'), a / 0.3) : mixed(d('apricot'), d('light-red'), (0.75 * (a - 0.3)) / 0.7);
  const [violet, deep] = [mixed(d('royal-blue'), d('orchid'), 0.62), mixed(d('royal-blue'), d('orchid'), 0.25)];
  return {
    old: mixed(old, d('light-red'), 0.35), rim: mixed(d('apricot'), d('light-red'), 0.5 * Math.max(0, a - 0.4)), amber: mixed(d('amber'), d('apricot'), 0.6 * Math.max(0, a - 0.4)), pale: mixed(d('butter'), d('vellum'), 0.6),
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
const BYTE = 200;

/** The disc as it looks from a slant (1: from straight above; more, the flatter one looks): `out` is written over when one is given. */
export function dress(map: Float32Array, n: number, slant: number, inks: Inks, out: Dress = newDress(n)): Dress {
  const p = out.rgb;
  const { old: O, blue: B, white: W, birth: F, cold: C } = inks;
  for (let q = 0, c = 0; q < n * n * MAPS; q += MAPS, c += 4) {
    const gas = map[q + 4];
    const young = map[q + 2];
    if (gas + young + map[q] + map[q + 1] + map[q + 3] < 1e-4) {
      p[c] = p[c + 1] = p[c + 2] = 0;
      p[c + 3] = 255;
      continue;
    }
    // Before the lit gas the lanes stand black; what is behind the gas comes through less, what lies in it half.
    const tau = gas * slant * 0.6;
    const black = 1 - 0.62 * Math.min(1, tau / 2.4);
    const half = 1 / (1 + 0.5 * tau);
    const y = young * slant * half;
    const s = map[q + 3] * slant * half;
    const o = 0.27 * map[q] * slant * black * (0.35 + 0.65 * half);
    const b = 0.5 * y * (0.45 + 0.55 * black);
    const f = 0.121 * s * Math.sqrt(s);
    const w = 0.1 * map[q + 1] * slant * black * half + 0.035 * y * y;
    let r = O[0] * o + B[0] * b + W[0] * w + F[0] * f;
    let g = O[1] * o + B[1] * b + W[1] * w + F[1] * f;
    let l = O[2] * o + B[2] * b + W[2] * w + F[2] * f;
    const k = squeeze(0.35 * r + 0.45 * g + 0.2 * l + 1e-6);
    r *= k;
    g *= k;
    l *= k;
    // The cold gas shows of itself only where nothing burns.
    const m = Math.min(1.6, gas * slant);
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

/** The heart is a ball pressed this flat; a line passing farther from it than the root of `HEART_FAR` has none of its light. */
const FLAT = 1.612;
const HEARTS = 1024;
const HEART_WIDE = 1.44;
const HEART_FAR = 0.6;
/** How much of the heart a line of sight has, by how near it passes: once for the page. */
let through: Float32Array | null = null;
function heartLight(): Float32Array {
  if (through !== null) return through;
  through = new Float32Array(HEARTS);
  for (let i = 0; i < HEARTS; i += 1) {
    const b = ((i + 0.5) / HEARTS) ** 2 * HEART_WIDE;
    let s = 0;
    for (let k = 0; k < 400; k += 1) {
      const z = ((k + 0.5) / 400) * 1.2;
      const d = Math.sqrt(b + z * z);
      s += Math.exp(-d / 0.052) * 42 + Math.exp(-d / 0.13) * 5 + Math.exp(-d / 0.011) * 420;
    }
    through[i] = s * 2 * (1.2 / 400) * 1.55;
  }
  return through;
}
/** The heart's light coloured and squeezed: three numbers for each of `HEARTS` distances. `much`: how much of it there is. */
export function heartTable(inks: Inks, much = 1): Float32Array {
  const light = heartLight();
  const a = new Float32Array(HEARTS * 3);
  for (let i = 0; i < HEARTS; i += 1) {
    const h = light[i] * much;
    const ink = h < 2.5 ? mixed(inks.rim, inks.amber, h / 2.5) : mixed(inks.amber, inks.pale, clamp01((h - 2.5) / 9));
    const v = 1.1 * h;
    const k = squeeze(v * (0.35 * ink[0] + 0.45 * ink[1] + 0.2 * ink[2]) + 1e-6);
    // (To nothing where it is cut off, or the cut would show as a rim.)
    const rim = clamp01((HEART_FAR - ((i + 0.5) / HEARTS) ** 2 * HEART_WIDE) / 0.25);
    for (let q = 0; q < 3; q += 1) a[i * 3 + q] = Math.min(255, ink[q] * v * k * BYTE) * rim;
  }
  return a;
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

/**
 * One picture of the disc and its heart, over what is there (`ground` where nothing is). `unit`: the galaxy's one, in the camera's units; `by`: how much of it there is, 0 to 1.
 */
export function drawDisc(pixels: Uint32Array, w: number, h: number, camera: Camera, unit: number, d: Dress, heart: Float32Array | null, by: number, ground: number): void {
  if (by <= 0) return;
  const { fx, fy, fz, rx, ry, rz, ux, uy, uz } = camera;
  const [ox, oy, oz] = [camera.x / unit, camera.y / unit, camera.z / unit];
  const inv = 1 / camera.focal;
  const most = (BOX / 2) ** 2 * 0.97;
  const [sx, sy, sz] = [rx * inv, ry * inv, rz * inv];
  for (let y = 0; y < h; y += 1) {
    const up = (h / 2 - y - 0.5) * inv;
    const dx = fx + up * ux + (0.5 - w / 2) * sx;
    const dy = fy + up * uy + (0.5 - w / 2) * sy;
    const dz = fz + up * uz + (0.5 - w / 2) * sz;
    // The cells of this row whose line of sight meets the disc, as one stretch: where |its place there| is under the disc's edge, said without a division (so squared, in x).
    const [ax, az, bx, bz] = [ox * dy - oy * dx, oz * dy - oy * dz, ox * sy - oy * sx, oz * sy - oy * sz];
    const A = bx * bx + bz * bz - most * sy * sy;
    const B = ax * bx + az * bz - most * dy * sy;
    const C = ax * ax + az * az - most * dy * dy;
    const D = B * B - A * C;
    let from = 0;
    let to = w;
    if (A > 1e-12) {
      if (D <= 0) continue;
      const root = Math.sqrt(D);
      from = Math.max(0, Math.ceil((-B - root) / A));
      to = Math.min(w, Math.floor((-B + root) / A) + 1);
    }
    // (And where it goes down to it, not up from it.)
    if (Math.abs(sy) > 1e-12) {
      const edge = -dy / sy;
      if ((sy > 0) === (oy > 0)) to = Math.min(to, Math.ceil(edge));
      else from = Math.max(from, Math.floor(edge) + 1);
    } else if (dy * oy >= 0) continue;
    if (from < to) someCells(pixels, d.cells, d.n, heart, by, ground, (y & 3) << 2, y * w, from, to, ox, oy, oz, dx + sx * from, dy + sy * from, dz + sz * from, sx, sy, sz);
  }
}

/** So many cells of a row between two places in the disc that are worked out whole: between them even steps are right to a tenth of a map's place. */
const RUN = 8;
/** Cells `from` to `to` of a row, seen from `o` along `d` (a step a cell `s`). (By itself, so that it is made fast once and stays so.) */
function someCells(pixels: Uint32Array, cells: Uint32Array, n: number, heart: Float32Array | null, by: number, ground: number, row: number, start: number, from: number, to: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, sx: number, sy: number, sz: number): void {
  const last = n - 1;
  const k = n / BOX;
  const half = n / 2 - 0.5;
  const F2 = FLAT * FLAT;
  const OO = ox * ox + oy * oy * F2 + oz * oz;
  const past = OO - HEART_FAR;
  let t = -oy / dy;
  let u = (ox + dx * t) * k + half;
  let v = (oz + dz * t) * k + half;
  for (let x0 = from; x0 < to; x0 += RUN) {
    const many = to - x0 < RUN ? to - x0 : RUN;
    const [ex, ey, ez] = [dx + sx * many, dy + sy * many, dz + sz * many];
    t = -oy / ey;
    const u1 = (ox + ex * t) * k + half;
    const v1 = (oz + ez * t) * k + half;
    const su = (u1 - u) / many;
    const sv = (v1 - v) / many;
    for (let x = x0, end = x0 + many; x < end; x += 1, u += su, v += sv, dx += sx, dy += sy, dz += sz) {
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
      if (heart !== null) {
        const at = ox * dx + oy * dy * F2 + oz * dz;
        const long = dx * dx + dy * dy * F2 + dz * dz;
        if (at * at > past * long) {
          const near = OO - (at * at) / long;
          const H = ((Math.sqrt((near > 0 ? near : 0) / HEART_WIDE) * HEARTS) | 0) * 3;
          const comes = (ag >>> 24) / 255;
          r += heart[H] * comes * (1 - r / 420);
          g += heart[H + 1] * comes * (1 - g / 420);
          l += heart[H + 2] * comes * (1 - l / 420);
        }
      }
      const top = by * (r > g ? (r > l ? r : l) : g > l ? g : l);
      if (top < 1) continue;
      const s = by * STEP[((row + (x & 3)) << 9) + (top >= LEVELS ? LEVELS - 1 : top | 0)];
      if (s === 0) continue;
      const i = start + x;
      const under = pixels[i] === 0 ? ground : pixels[i];
      const rest = 1 - (top * s) / (by * 255);
      r = r * s + (under & 255) * rest;
      g = g * s + ((under >>> 8) & 255) * rest;
      l = l * s + ((under >>> 16) & 255) * rest;
      pixels[i] = (0xff000000 | ((l > 255 ? 255 : l) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)) >>> 0;
    }
    u = u1;
    v = v1;
  }
}
