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

/** The map, `s` cells the universe's width, `cx`, `cy` at the middle. */
/** `rough`: DETAIL under HIGH: where a row looks is worked out for every other row, and the one after it has the same. */
type Roughly = { readonly rough?: boolean };
export type FlatView = Roughly & { readonly s: number; readonly cx: number; readonly cy: number };
/** From inside, at the place `cx`, `cy` of the map: the whole of it lies round you twice over (once, its bubbles would each be a hand across), by the way you look. */
export type RoundView = Roughly & { /** How many times over it lies round you, twice a turn (halves alone join up). */ readonly turns?: number; readonly cx: number; readonly cy: number; readonly eye: { readonly focal: number; readonly fx: number; readonly fy: number; readonly fz: number; readonly rx: number; readonly ry: number; readonly rz: number; readonly ux: number; readonly uy: number; readonly uz: number } };
export type SoupView = FlatView | RoundView;

/** Which squares the cells of a row lie between, and how far along. */
type Spots = { a: Int32Array; b: Int32Array; t: Float32Array; ra: Int32Array; rb: Int32Array; ty: Float32Array };
const newSpots = (w: number): Spots => ({ a: new Int32Array(w), b: new Int32Array(w), t: new Float32Array(w), ra: new Int32Array(w), rb: new Int32Array(w), ty: new Float32Array(w) });
/** `band`, `cap`: from inside, by turn and height, and straight over the pole, where turns run together; `much`: how much of the second each cell takes. */
const newAims = (w: number) => ({ flat: true, capped: false, w, h: 0, band: newSpots(w), cap: newSpots(w), much: new Float32Array(w) });
/** Two looks at once can be aimed: the one after `look(n)`. */
const looks = [newAims(0), newAims(0)];
let looking = 0;
let aims = looks[0];
export function look(n: 0 | 1): void {
  looking = n;
  aims = looks[n];
}
/** From inside: squares a radian, both ways; from how high (the sine) the poles' own lie takes over, and by where it has. */
const ROUND = (2 * SW) / TAU;
const CAPS = [0.62, 0.86] as const;
const along256 = new Float32Array(SW);
/** From inside, where a row looks is worked out every this many cells, and run straight between. */
const EVERY = 8;

/** Says which picture the rows after it are of. */
export function aim(view: SoupView, w: number, h: number): void {
  if (aims.w !== w) aims = looks[looking] = newAims(w);
  Object.assign(aims, { w, h, flat: !('eye' in view) });
  if ('eye' in view) return;
  const { a, b, t } = aims.band;
  for (let x = 0; x < w; x += 1) {
    const u = view.cx + (x + 0.5 - w / 2) / view.s;
    const gx = (u - Math.floor(u)) * SW - 0.5;
    const x0 = Math.floor(gx);
    a[x] = x0 & (SW - 1);
    b[x] = (x0 + 1) & (SW - 1);
    t[x] = gx - x0;
  }
}
/** The row after `aim`. */
export function aimRow(view: SoupView, y: number): void {
  const { w, h, band, cap, much } = aims;
  if (!('eye' in view)) {
    const v = (view.cy + (y + 0.5 - h / 2) / view.s) * 2;
    const gy = (v - Math.floor(v)) * SH - 0.5;
    const y0 = Math.floor(gy);
    band.ra[0] = (y0 & (SH - 1)) * SW;
    band.rb[0] = ((y0 + 1) & (SH - 1)) * SW;
    band.ty[0] = gy - y0;
    return;
  }
  const { focal, fx, fy, fz, rx, ry, rz, ux, uy, uz } = view.eye;
  const round = ROUND * (view.turns ?? 1);
  const [fromX, fromY] = [view.cx * SW - 0.5, view.cy * 2 * SH - 0.5];
  const up = (h / 2 - y - 0.5) / focal;
  aims.capped = false;
  let [wasX, wasY, wasPX, wasPY, wasM] = [0, 0, 0, 0, 0];
  for (let from = -EVERY; from < w; from += EVERY) {
    const right = (from + EVERY + 0.5 - w / 2) / focal;
    const [dx, dy, dz] = [fx + rx * right + ux * up, fy + ry * right + uy * up, fz + rz * right + uz * up];
    const flat = Math.hypot(dx, dz);
    const tall = Math.atan2(dy, flat);
    const x = fromX + Math.atan2(dx, dz) * round;
    const gx = from < 0 ? x : wasX + wrap(x - wasX, SW * 2 * (view.turns ?? 1));
    const gy = fromY - tall * round;
    // (Over a pole: as far from its middle as it is from straight up. The two poles look at two places.)
    const out = ((Math.PI / 2 - Math.abs(tall)) * round) / (flat + 1e-9);
    const px = fromX + dx * out + (dy < 0 ? SW / 2 : 0);
    const py = fromY + dz * out;
    const m = ease(clamp01((Math.abs(Math.sin(tall)) - CAPS[0]) / (CAPS[1] - CAPS[0])));
    if (from >= 0) {
      const many = Math.min(EVERY, w - from);
      spots(band, from, many, wasX, gx, wasY, gy);
      spots(cap, from, many, wasPX, px, wasPY, py);
      for (let k = 0; k < many; k += 1) much[from + k] = wasM + ((m - wasM) * k) / EVERY;
      if (m > 0 || wasM > 0) aims.capped = true;
    }
    [wasX, wasY, wasPX, wasPY, wasM] = [gx, gy, px, py, m];
  }
}
function spots(to: Spots, from: number, many: number, x0: number, x1: number, y0: number, y1: number): void {
  for (let k = 0; k < many; k += 1) {
    const [px, py] = [x0 + ((x1 - x0) * k) / EVERY, y0 + ((y1 - y0) * k) / EVERY];
    const [ix, iy] = [Math.floor(px), Math.floor(py)];
    const x = from + k;
    to.a[x] = ix & (SW - 1);
    to.b[x] = (ix + 1) & (SW - 1);
    to.t[x] = px - ix;
    to.ra[x] = (iy & (SH - 1)) * SW;
    to.rb[x] = ((iy + 1) & (SH - 1)) * SW;
    to.ty[x] = py - iy;
  }
}
const between = (field: Float32Array, { a, b, t, ra, rb, ty }: Spots, x: number): number => {
  const [A, C, s] = [field[ra[x] + a[x]], field[rb[x] + a[x]], t[x]];
  const top = A + (field[ra[x] + b[x]] - A) * s;
  return top + (C + (field[rb[x] + b[x]] - C) * s - top) * ty[x];
};
/** A field along that row, between its squares, a cell each (or every `every`th alone). */
export function rowOf(field: Float32Array, out: Float32Array, every = 1): void {
  const { w, flat, band, cap, capped, much } = aims;
  if (flat) {
    const { a, b, t, ra, rb, ty } = band;
    // (The screen's row has its own row of the squares first, then only goes along it.)
    const [ra0, rb0, ty0] = [ra[0], rb[0], ty[0]];
    for (let x = 0; x < SW; x += 1) along256[x] = field[ra0 + x] + (field[rb0 + x] - field[ra0 + x]) * ty0;
    for (let x = 0; x < w; x += every) out[x] = along256[a[x]] + (along256[b[x]] - along256[a[x]]) * t[x];
    return;
  }
  for (let x = 0; x < w; x += every) out[x] = between(field, band, x);
  if (capped) for (let x = 0; x < w; x += every) if (much[x] > 0) out[x] += (between(field, cap, x) - out[x]) * much[x];
}
/** Which way a field rises along that row, a cell each (over two squares; the map alone). */
export function slopesOf(field: Float32Array, across: Float32Array, down: Float32Array): void {
  const { a, ra, rb } = aims.band;
  const [up, low] = [(ra[0] - SW + SIZE) % SIZE, (rb[0] + SW) % SIZE];
  for (let x = 0; x < aims.w; x += 1) {
    const g = a[x];
    across[x] = (field[ra[0] + ((g + 2) & (SW - 1))] - field[ra[0] + ((g - 2) & (SW - 1))]) / 4;
    down[x] = (field[low + g] - field[up + g]) / 3;
  }
}
/** How many cells wide a square is seen. */
export const cellsOf = (view: SoupView): number => ('eye' in view ? view.eye.focal / ROUND : view.s / SW);
/** Which cell a place of the grid is seen in (-1: none; from inside, the one of its four that is nearest the way you look, and none over the poles). */
export function cellOf(view: SoupView, gx: number, gy: number): number {
  const { w, h } = aims;
  let [x, y] = [0, 0];
  if ('eye' in view) {
    const { focal, fx, fy, fz, rx, ry, rz, ux, uy, uz } = view.eye;
    const [ahead, high] = [Math.atan2(fx, fz), Math.asin(clamp01(Math.abs(fy))) * Math.sign(fy)];
    const yaw = ahead + wrap((gx - view.cx * SW) / ROUND - ahead, SW / ROUND);
    const pitch = high + wrap((view.cy * 2 * SH - gy) / ROUND - high, SH / ROUND);
    if (Math.abs(Math.sin(pitch)) > CAPS[0]) return -1;
    const [dx, dy, dz] = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
    const deep = dx * fx + dy * fy + dz * fz;
    if (deep < 0.1) return -1;
    x = Math.floor(w / 2 + ((dx * rx + dy * ry + dz * rz) / deep) * focal);
    y = Math.floor(h / 2 - ((dx * ux + dy * uy + dz * uz) / deep) * focal);
  } else {
    x = Math.floor(wrap(gx / SW - view.cx, 1) * view.s + w / 2);
    y = Math.floor(wrap((gy / SH) * 0.5 - view.cy, 0.5) * view.s + h / 2);
  }
  return x < 0 || x >= w || y < 0 || y >= h ? -1 : y * w + x;
}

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
