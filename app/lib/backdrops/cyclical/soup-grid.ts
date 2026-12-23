import { dye, mix, type Palette } from '../engine';
import { SEEING } from '../seeing/layers';
import { ease } from './cycle';

/** CYCLICAL OMEGA's hot soup, the grid it is worked out on (`soup.ts`, and its end, `clearing.ts`): 256 by 128 squares over the universe, going round both ways. */
export const SW = 256;
export const SH = 128;
export const SIZE = SW * SH;
export const TAU = Math.PI * 2;
export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far through a stretch, eased. */
export const through = (f: number, [a, b]: readonly [number, number]): number => ease(clamp01((f - a) / (b - a)));
/** The same, even. */
export const along = (f: number, [a, b]: readonly [number, number]): number => clamp01((f - a) / (b - a));
export const wrap = (v: number, span: number): number => v - span * Math.round(v / span);
export function dealt(a: number, b: number, c: number): number {
  let v = Math.imul(a ^ 0x51ed270b, 0x9e3779b1) ^ Math.imul(b + 0x2545f491, 0x85ebca6b) ^ Math.imul(c + 0x3ad8025f, 0xc2b2ae35);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
  return ((v ^ (v >>> 15)) >>> 0) / 4294967296;
}

/** Smooth noise that goes round, `cols` by `rows` patches over the universe, 0 to 1. */
export function patches(cols: number, rows: number, seed: number): (x: number, y: number) => number {
  const at = Float32Array.from({ length: cols * rows }, (_, i) => dealt(i % cols, Math.floor(i / cols), seed));
  return (x, y) => {
    const [gx, gy] = [(x / SW) * cols, (y / SH) * rows];
    const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
    const [tx, ty] = [ease(gx - ix), ease(gy - iy)];
    const get = (a: number, b: number): number => at[((((iy + b) % rows) + rows) % rows) * cols + ((((ix + a) % cols) + cols) % cols)];
    const a = get(0, 0) + (get(1, 0) - get(0, 0)) * tx;
    const b = get(0, 1) + (get(1, 1) - get(0, 1)) * tx;
    return a + (b - a) * ty;
  };
}

/**
 * The waves are put back together on a grid of half the squares each way (nothing it carries is smaller than two of them, and it is a
 * fifth of the work), then doubled. Two laws by a wave's size, worked out for a quarter of the waves: the rest mirror them.
 */
export const HW = SW / 2;
export const HH = SH / 2;
export const HALF = HW * HH;
export const QW = HW / 2 + 1;
export const QH = HH / 2 + 1;
export const lawA = new Float64Array(QW * QH);
export const lawB = new Float64Array(QW * QH);
export const quarter = Uint16Array.from({ length: HALF }, (_, i) => Math.min(Math.floor(i / HW), HH - Math.floor(i / HW)) * QW + Math.min(i % HW, HW - (i % HW)));
export const quarterK2 = Float64Array.from({ length: QW * QH }, (_, q) => ((TAU * (q % QW)) / SW) ** 2 + ((TAU * Math.floor(q / QW)) / SH) ** 2);
export const halfRe = new Float64Array(HALF);
export const halfIm = new Float64Array(HALF);
/** The long waves alone of a whole grid's (its values come out as the whole grid's own). */
export function longOf(all: Float64Array): Float64Array {
  return Float64Array.from({ length: HALF }, (_, i) => {
    const [x, y] = [i % HW, Math.floor(i / HW)];
    if (x === HW / 2 || y === HH / 2) return 0;
    return all[(y < HH / 2 ? y : y + HH) * SW + (x < HW / 2 ? x : x + HW)] / 4;
  });
}
/** A half grid doubled, each square between by the four about it, first along and then down. */
export function doubled(from: Float64Array, by: number, to: Float32Array): void {
  for (let y = 0; y < HH; y += 1) {
    const r = y * HW;
    const out = y * 2 * SW;
    for (let x = 0; x < HW; x += 1) {
      const here = from[r + x];
      to[out + x * 2] = here * by;
      to[out + x * 2 + 1] = ((here + from[r + ((x + 1) & (HW - 1))]) * 0.5625 - (from[r + ((x - 1) & (HW - 1))] + from[r + ((x + 2) & (HW - 1))]) * 0.0625) * by;
    }
  }
  for (let y = 0; y < HH; y += 1) {
    const b = y * 2 * SW;
    const a = ((y * 2 - 2) & (SH - 1)) * SW;
    const c = ((y * 2 + 2) & (SH - 1)) * SW;
    const d = ((y * 2 + 4) & (SH - 1)) * SW;
    const out = b + SW;
    for (let x = 0; x < SW; x += 1) to[out + x] = (to[b + x] + to[c + x]) * 0.5625 - (to[a + x] + to[d + x]) * 0.0625;
  }
}
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);

/* ---------------------------------------------------------------- where each cell of a picture looks */

/** `rough`: DETAIL under HIGH: where a row looks is worked out for every other row, and the one after it has the same. */
type Roughly = { readonly rough?: boolean };
/** The map, `s` cells the universe's width, `cx`, `cy` at the middle. */
export type FlatView = Roughly & { readonly s: number; readonly cx: number; readonly cy: number };
/** From inside, at the place `cx`, `cy` of the map: the whole of it lies round you twice over (once, its bubbles would each be a hand across), by the way you look. */
export type RoundView = Roughly & { /** How many times over it lies round you, twice a turn (halves alone join up). */ readonly turns?: number; readonly cx: number; readonly cy: number; readonly eye: { readonly focal: number; readonly fx: number; readonly fy: number; readonly fz: number; readonly rx: number; readonly ry: number; readonly rz: number; readonly ux: number; readonly uy: number; readonly uz: number } };
export type SoupView = FlatView | RoundView;

/** What has been worked out since it was last set to nought (`Temp/SOUP-FAST/work.cjs` counts it): places a look was aimed at, and places a field was read at. */
export const WORKED = { aimed: 0, read: 0 };

/** On the map: which squares the cells of a row lie between, and how far along; and the two rows of squares a row of cells lies between. */
const newAims = (w: number) => ({ w, h: 0, a: new Int32Array(w), b: new Int32Array(w), t: new Float32Array(w), ra: 0, rb: 0, ty: 0 });
/** Two looks at once can be aimed: the one after `look(n)`. */
const looks = [newAims(0), newAims(0)];
let looking = 0;
let aims = looks[0];
export function look(n: 0 | 1): void {
  looking = n;
  aims = looks[n];
}
const along256 = new Float32Array(SW);

/** Says which picture the rows after it are of (the map; from inside: `aimRound`). */
export function aim(view: FlatView, w: number, h: number): void {
  if (aims.w !== w) aims = looks[looking] = newAims(w);
  aims.h = h;
  const { a, b, t } = aims;
  for (let x = 0; x < w; x += 1) {
    const u = view.cx + (x + 0.5 - w / 2) / view.s;
    const gx = (u - Math.floor(u)) * SW - 0.5;
    const x0 = Math.floor(gx);
    a[x] = x0 & (SW - 1);
    b[x] = (x0 + 1) & (SW - 1);
    t[x] = gx - x0;
  }
  WORKED.aimed += w;
}
/** The row after `aim`. */
export function aimRow(view: FlatView, y: number): void {
  const v = (view.cy + (y + 0.5 - aims.h / 2) / view.s) * 2;
  const gy = (v - Math.floor(v)) * SH - 0.5;
  const y0 = Math.floor(gy);
  aims.ra = (y0 & (SH - 1)) * SW;
  aims.rb = ((y0 + 1) & (SH - 1)) * SW;
  aims.ty = gy - y0;
}
/** A field along that row, between its squares, a cell each (or every `every`th alone). */
export function rowOf(field: Float32Array, out: Float32Array, every = 1): void {
  const { w, a, b, t, ra, rb, ty } = aims;
  // (The screen's row has its own row of the squares first, then only goes along it.)
  for (let x = 0; x < SW; x += 1) {
    const top = field[ra + x];
    along256[x] = top + (field[rb + x] - top) * ty;
  }
  for (let x = 0; x < w; x += every) {
    const v = along256[a[x]];
    out[x] = v + (along256[b[x]] - v) * t[x];
  }
  WORKED.read += SW + Math.ceil(w / every);
}

/* ---------------------------------------------------------------- from inside: a coarse net of looks */

/** Squares a radian, both ways; from how high (the sine) the poles' own lie takes over, and by where it has. */
const ROUND = (2 * SW) / TAU;
const CAPS = [0.62, 0.86] as const;
/** Every how many cells, both ways, a field is read (smooth between them): about so many squares, never more than so many cells. */
const KNOT = 0.8;
const MOST = 8;
/**
 * A net of looks over the picture: where each of its knots looks is worked out only when the head turns, and kept. `band`, `cap`: by turn and height, and
 * straight over the pole, where turns run together (`much`: how much of the second each takes): the square before it, and how far on it lies, across and down.
 */
type Net = { key: string; step: number; w: number; h: number; wide: number; tall: number; band: Uint16Array; bandX: Float32Array; bandY: Float32Array; cap: Uint16Array; capX: Float32Array; capY: Float32Array; much: Float32Array; capped: boolean; /** What was read at each knot (`readRound`), by its place in the list. */ reads: Float32Array[]; line: Float32Array; weights: Float32Array };
const newNet = (w: number, h: number, step: number, wide: number, tall: number): Net => {
  const n = wide * tall;
  const floats = (): Float32Array => new Float32Array(n);
  // (Through four knots, by where a cell lies between the middle two: no creases, as straight lines from knot to knot would have.)
  const weights = new Float32Array(step * 4);
  for (let k = 0; k < step; k += 1) {
    const t = k / step;
    weights.set([-0.5 * t + t * t - 0.5 * t * t * t, 1 - 2.5 * t * t + 1.5 * t * t * t, 0.5 * t + 2 * t * t - 1.5 * t * t * t, -0.5 * t * t + 0.5 * t * t * t], k * 4);
  }
  return { key: '', step, w, h, wide, tall, band: new Uint16Array(n), bandX: floats(), bandY: floats(), cap: new Uint16Array(n), capX: floats(), capY: floats(), much: floats(), capped: false, reads: [], line: new Float32Array(wide), weights };
};
/** The net all about you, and the two of the far wall, whose lumps are finer. */
const nets: (Net | undefined)[] = [];
/** An arrow's way, -PI to PI, to a hundred-thousandth: eight times as quick as the exact one. */
function wayTo(y: number, x: number): number {
  const [ax, ay] = [x < 0 ? -x : x, y < 0 ? -y : y];
  const r = ax > ay ? ay / ax : ax / (ay + 1e-30);
  const r2 = r * r;
  const q = r * (0.999866 + r2 * (-0.3302995 + r2 * (0.180141 + r2 * (-0.085133 + r2 * 0.0208351))));
  const up = ax > ay ? q : Math.PI / 2 - q;
  const way = x < 0 ? Math.PI - up : up;
  return y < 0 ? -way : way;
}
/** Says how one looks, from inside: `net` 0 to 2 can be kept at once. */
export function aimRound(net: 0 | 1 | 2, view: RoundView, w: number, h: number): void {
  const { focal, fx, fy, fz, rx, ry, rz, ux, uy, uz } = view.eye;
  const round = ROUND * (view.turns ?? 1);
  const step = Math.max(1, Math.min(MOST, Math.floor((KNOT * focal) / round)));
  const [wide, tall] = [Math.floor((w - 1) / step) + 4, Math.floor((h - 1) / step) + 4];
  let to = nets[net];
  if (to === undefined || to.w !== w || to.h !== h || to.step !== step) nets[net] = to = newNet(w, h, step, wide, tall);
  const key = `${round} ${view.cx} ${view.cy} ${focal} ${fx} ${fy} ${fz} ${rx} ${ry} ${rz} ${ux} ${uy} ${uz}`;
  if (to.key === key) return;
  to.key = key;
  to.capped = false;
  const { band, bandX, bandY, cap, capX, capY, much } = to;
  const fromX = view.cx * SW - 0.5;
  const fromY = view.cy * 2 * SH - 0.5;
  let n = 0;
  for (let j = 0; j < tall; j += 1) {
    const up = (h / 2 - (j - 1) * step - 0.5) / focal;
    for (let i = 0; i < wide; i += 1, n += 1) {
      const right = ((i - 1) * step + 0.5 - w / 2) / focal;
      const dx = fx + rx * right + ux * up;
      const dy = fy + ry * right + uy * up;
      const dz = fz + rz * right + uz * up;
      const flat = Math.sqrt(dx * dx + dz * dz);
      const high = wayTo(dy, flat);
      const gx = fromX + wayTo(dx, dz) * round;
      const gy = fromY - high * round;
      const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
      band[n] = (iy & (SH - 1)) * SW + (ix & (SW - 1));
      bandX[n] = gx - ix;
      bandY[n] = gy - iy;
      const steep = (dy < 0 ? -dy : dy) / Math.sqrt(flat * flat + dy * dy);
      much[n] = steep <= CAPS[0] ? 0 : ease(clamp01((steep - CAPS[0]) / (CAPS[1] - CAPS[0])));
      if (much[n] === 0) continue;
      // (Over a pole: as far from its middle as it is from straight up. The two poles look at two places.)
      to.capped = true;
      const out = ((Math.PI / 2 - (high < 0 ? -high : high)) * round) / (flat + 1e-9);
      const px = fromX + dx * out + (dy < 0 ? SW / 2 : 0);
      const py = fromY + dz * out;
      const [jx, jy] = [Math.floor(px), Math.floor(py)];
      cap[n] = (jy & (SH - 1)) * SW + (jx & (SW - 1));
      capX[n] = px - jx;
      capY[n] = py - jy;
    }
  }
  WORKED.aimed += n;
}
/** A field between its squares. */
function between(field: Float32Array, at: number, tx: number, ty: number): number {
  const next = (at & ~(SW - 1)) | ((at + 1) & (SW - 1));
  const a = field[at];
  const c = field[(at + SW) & (SIZE - 1)];
  const top = a + (field[next] - a) * tx;
  return top + (c + (field[(next + SW) & (SIZE - 1)] - c) * tx - top) * ty;
}
/** A field read at a net's knots, kept as its `slot`th. */
export function readRound(net: 0 | 1 | 2, slot: number, field: Float32Array): void {
  const from = nets[net] as Net;
  const { band, bandX, bandY, cap, capX, capY, much, capped } = from;
  const out = (from.reads[slot] ??= new Float32Array(band.length));
  for (let n = 0; n < out.length; n += 1) out[n] = between(field, band[n], bandX[n], bandY[n]);
  if (capped) for (let n = 0; n < out.length; n += 1) if (much[n] > 0) out[n] += (between(field, cap[n], capX[n], capY[n]) - out[n]) * much[n];
  WORKED.read += out.length;
}
/** What was read there along row `y` of the picture, smooth from knot to knot, a cell each. */
export function rowRound(net: 0 | 1 | 2, slot: number, y: number, out: Float32Array): void {
  const { step, w, wide, reads, line, weights } = nets[net] as Net;
  const from = reads[slot];
  const j = Math.floor(y / step);
  const v = (y - j * step) * 4;
  const r = j * wide;
  const [a, b, c, d] = [weights[v], weights[v + 1], weights[v + 2], weights[v + 3]];
  for (let i = 0; i < wide; i += 1) line[i] = from[r + i] * a + from[r + wide + i] * b + from[r + 2 * wide + i] * c + from[r + 3 * wide + i] * d;
  for (let k = 0; k < step; k += 1) {
    const p = weights[k * 4];
    const q = weights[k * 4 + 1];
    const s = weights[k * 4 + 2];
    const t = weights[k * 4 + 3];
    for (let x = k, i = 0; x < w; x += step, i += 1) out[x] = line[i] * p + line[i + 1] * q + line[i + 2] * s + line[i + 3] * t;
  }
}

/** Part of the way (0 to 256) from one ink to another, in whole numbers: a cell's share of what `mix` costs is a fifth. */
export function blend(from: number, to: number, part: number): number {
  const rest = 256 - part;
  const red = (Math.imul(from & 0xff00ff, rest) + Math.imul(to & 0xff00ff, part) + 0x800080) >>> 8;
  const green = (Math.imul((from >>> 8) & 0xff, rest) + Math.imul((to >>> 8) & 0xff, part) + 0x80) & 0xff00;
  return (red & 0xff00ff) | green | 0xff000000;
}
/** The same cells, as numbers a loop can hold without a box for each. */
export const wholes = (pixels: Uint32Array): Int32Array => new Int32Array(pixels.buffer, pixels.byteOffset, pixels.length);

/** Which way a field rises along that row, a cell each (over two squares). */
export function slopesOf(field: Float32Array, across: Float32Array, down: Float32Array): void {
  const { a, ra, rb } = aims;
  const [up, low] = [(ra - SW + SIZE) % SIZE, (rb + SW) % SIZE];
  for (let x = 0; x < aims.w; x += 1) {
    const g = a[x];
    across[x] = (field[ra + ((g + 2) & (SW - 1))] - field[ra + ((g - 2) & (SW - 1))]) / 4;
    down[x] = (field[low + g] - field[up + g]) / 3;
  }
}
/** How many cells wide a square is seen on the map. */
export const cellsOf = (view: FlatView): number => view.s / SW;

/**
 * FOUR WAYS OF SEEING: what a layer makes of the soup's light (an ink, seen through it). NATURAL: as it is. GASES: its filters let through one narrow
 * line of hydrogen and little else, so all of it is a dim gold. HEAT: as it is, but cooling later (`soup.ts`, `LAGS`): infrared goes on seeing
 * what has gone orange to the eye. (WEIGHT asks nothing here: `seeing/weigh-web.ts` puts light on its own scale.)
 */
export function seenAs(ink: number, palette: Palette, ground: number): number {
  if (SEEING.layer !== 'gases') return ink;
  const light = (0.2126 * (ink & 255) + 0.7152 * ((ink >>> 8) & 255) + 0.0722 * ((ink >>> 16) & 255)) / 255;
  return mix(ground, mix(dye(palette, 'tangerine'), dye(palette, 'daffodil'), 0.5), 0.62 * light * light);
}
