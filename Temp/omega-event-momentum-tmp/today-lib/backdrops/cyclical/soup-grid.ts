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

/** What has been worked out since it was last set to nought (`Temp/SOUP-FAST/work.cjs` counts it): places a look was aimed at, places a field was read at, and times the fields themselves were made. */
export const WORKED = { aimed: 0, read: 0, made: 0 };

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
/** From inside, which way a cell looks is worked out every this many cells, both ways (and only when the head turns), and runs straight between. */
const EVERY = 8;
const newLooks = (w: number, h: number) => {
  // (From a net's first knot, before the picture, to its last, past it.)
  const wide = Math.ceil((w + 4 * EVERY) / EVERY) + 1;
  const tall = Math.ceil((h + 4 * EVERY) / EVERY) + 1;
  const make = (n = wide * tall): Float64Array => new Float64Array(n);
  return { key: '', w, h, wide, tall, yaw: make(), high: make(), capX: make(), capY: make(), much: make(), line: [0, 1, 2, 3, 4].map(() => make(wide)) };
};
let round = newLooks(0, 0);
/** An arrow's way, -PI to PI, to a hundred-thousandth: many times as quick as the exact one. */
function wayTo(y: number, x: number): number {
  const ax = x < 0 ? -x : x;
  const ay = y < 0 ? -y : y;
  const r = ax > ay ? ay / ax : ax / (ay + 1e-30);
  const r2 = r * r;
  const q = r * (0.999866 + r2 * (-0.3302995 + r2 * (0.180141 + r2 * (-0.085133 + r2 * 0.0208351))));
  const up = ax > ay ? q : Math.PI / 2 - q;
  const way = x < 0 ? Math.PI - up : up;
  return y < 0 ? -way : way;
}
/** Which way each eighth cell looks: turn, height, where it lies over a pole, and how much of that it takes. */
function lookRound(view: RoundView, w: number, h: number): void {
  const { focal, fx, fy, fz, rx, ry, rz, ux, uy, uz } = view.eye;
  if (round.w !== w || round.h !== h) round = newLooks(w, h);
  const key = `${focal} ${fx} ${fy} ${fz} ${rx} ${ry} ${rz} ${ux} ${uy} ${uz}`;
  if (round.key === key) return;
  round.key = key;
  const { wide, tall, yaw, high, capX, capY, much } = round;
  for (let j = 0, n = 0; j < tall; j += 1) {
    const up = (h / 2 - (j - 1) * EVERY - 0.5) / focal;
    for (let i = 0; i < wide; i += 1, n += 1) {
      const right = ((i - 1) * EVERY + 0.5 - w / 2) / focal;
      const dx = fx + rx * right + ux * up;
      const dy = fy + ry * right + uy * up;
      const dz = fz + rz * right + uz * up;
      const flat = Math.sqrt(dx * dx + dz * dz);
      yaw[n] = wayTo(dx, dz);
      high[n] = wayTo(dy, flat);
      // (Over a pole: as far from its middle as it is from straight up.)
      const out = (Math.PI / 2 - Math.abs(high[n])) / (flat + 1e-9);
      capX[n] = dx * out;
      capY[n] = dz * out;
      much[n] = ease(clamp01((Math.abs(dy) / Math.sqrt(flat * flat + dy * dy) - CAPS[0]) / (CAPS[1] - CAPS[0])));
    }
  }
  WORKED.aimed += wide * tall;
}

/**
 * A net over the picture, on whose knots alone the fields are read, a cell's own value smooth from knot to knot. `band`, `cap`: the square each knot lies
 * past, by turn and height, and straight over the pole, where turns run together (`much`: how much of the second it takes); and how far on it lies.
 */
type Net = { step: number; w: number; h: number; wide: number; tall: number; band: Uint16Array; bandX: Float32Array; bandY: Float32Array; cap: Uint16Array; capX: Float32Array; capY: Float32Array; much: Float32Array; capped: boolean; /** What was read at each knot (`readRound`), by its place in the list. */ reads: Float32Array[]; line: Float64Array };
const newNet = (w: number, h: number, step: number): Net => {
  const [wide, tall] = [Math.floor((w - 1) / step) + 4, Math.floor((h - 1) / step) + 4];
  const floats = (): Float32Array => new Float32Array(wide * tall);
  return { step, w, h, wide, tall, band: new Uint16Array(wide * tall), bandX: floats(), bandY: floats(), cap: new Uint16Array(wide * tall), capX: floats(), capY: floats(), much: floats(), capped: false, reads: [], line: new Float64Array(wide) };
};
/** The nets a picture can need at once: what is sharp about you; what is soft (`SOFT`); the far wall, whose lumps are finer, at two sizes. */
export const [SHARP, SOFT, WALL, WALL2] = [0, 1, 2, 3];
const nets: (Net | undefined)[] = [];
/** How many cells there are to a knot, each way, by how many cells wide a square is seen there: never so few knots that a lump or a thread is lost between them (but the wall, at its finest and by then dim, never more than every other cell). */
const stepOf = (net: number, cells: number): number => (net === SOFT ? Math.max(1, Math.min(EVERY, Math.floor(cells * 2.5))) : net === SHARP ? Math.max(1, Math.min(EVERY, Math.floor(cells * 0.8))) : Math.max(2, Math.min(EVERY, Math.ceil(cells))));
/** Says how one looks, from inside, on one of the nets. */
export function aimRound(net: number, view: RoundView, w: number, h: number): void {
  lookRound(view, w, h);
  const by = ROUND * (view.turns ?? 1);
  const step = stepOf(net, view.eye.focal / by);
  let to = nets[net];
  if (to === undefined || to.w !== w || to.h !== h || to.step !== step) nets[net] = to = newNet(w, h, step);
  to.capped = false;
  const { wide, tall, band, bandX, bandY, cap, capX, capY, much } = to;
  const { yaw, high, line } = round;
  const [yaws, highs, capXs, capYs, muches] = line;
  // (So many times round again that nothing is under nought, and a whole number is only cut short.)
  const fromX = (view.cx - Math.floor(view.cx)) * SW - 0.5 + SW * 64;
  const fromY = (view.cy * 2 - Math.floor(view.cy * 2)) * SH - 0.5 + SH * 64;
  for (let j = 0, n = 0; j < tall; j += 1) {
    const down = (j - 1) * step + EVERY;
    const r = Math.floor(down / EVERY);
    const t = down / EVERY - r;
    const a = r * round.wide;
    const b = a + round.wide;
    let polar = false;
    for (let i = 0; i < round.wide; i += 1) {
      yaws[i] = yaw[a + i] + wrap(yaw[b + i] - yaw[a + i], TAU) * t;
      highs[i] = high[a + i] + (high[b + i] - high[a + i]) * t;
      muches[i] = round.much[a + i] + (round.much[b + i] - round.much[a + i]) * t;
      if (muches[i] > 0) polar = true;
    }
    if (polar) for (let i = 0; i < round.wide; i += 1) {
      capXs[i] = round.capX[a + i] + (round.capX[b + i] - round.capX[a + i]) * t;
      capYs[i] = round.capY[a + i] + (round.capY[b + i] - round.capY[a + i]) * t;
    }
    if (polar) to.capped = true;
    for (let i = 0; i < wide; i += 1, n += 1) {
      const on = (i - 1) * step + EVERY;
      const k = (on / EVERY) | 0;
      const s = on / EVERY - k;
      const turn = yaws[k + 1] - yaws[k];
      const gx = fromX + (yaws[k] + (turn > Math.PI ? turn - TAU : turn < -Math.PI ? turn + TAU : turn) * s) * by;
      const lift = highs[k] + (highs[k + 1] - highs[k]) * s;
      const gy = fromY - lift * by;
      const ix = gx | 0;
      const iy = gy | 0;
      band[n] = (iy & (SH - 1)) * SW + (ix & (SW - 1));
      bandX[n] = gx - ix;
      bandY[n] = gy - iy;
      if (!polar) {
        much[n] = 0;
        continue;
      }
      much[n] = muches[k] + (muches[k + 1] - muches[k]) * s;
      // (The two poles look at two places.)
      const px = fromX + (capXs[k] + (capXs[k + 1] - capXs[k]) * s) * by + (lift < 0 ? SW / 2 : 0);
      const py = fromY + (capYs[k] + (capYs[k + 1] - capYs[k]) * s) * by;
      const jx = px | 0;
      const jy = py | 0;
      cap[n] = (jy & (SH - 1)) * SW + (jx & (SW - 1));
      capX[n] = px - jx;
      capY[n] = py - jy;
    }
  }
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
export function readRound(net: number, slot: number, field: Float32Array): void {
  const from = nets[net] as Net;
  const { band, bandX, bandY, cap, capX, capY, much, capped } = from;
  const out = (from.reads[slot] ??= new Float32Array(band.length));
  if (!capped) for (let n = 0; n < out.length; n += 1) out[n] = between(field, band[n], bandX[n], bandY[n]);
  else for (let n = 0; n < out.length; n += 1) {
    const part = much[n];
    if (part >= 1) out[n] = between(field, cap[n], capX[n], capY[n]);
    else {
      const v = between(field, band[n], bandX[n], bandY[n]);
      out[n] = part > 0 ? v + (between(field, cap[n], capX[n], capY[n]) - v) * part : v;
    }
  }
  WORKED.read += out.length;
}
/** What was read there along row `y` of the picture, a cell each: a curve through the knots (straight lines from one to the next would show as creases). */
export function rowRound(net: number, slot: number, y: number, out: Float32Array): void {
  const { step, w, wide, reads, line } = nets[net] as Net;
  const from = reads[slot];
  const j = Math.floor(y / step);
  const v = y / step - j;
  const r = (j + 1) * wide;
  if (v === 0) for (let i = 0; i < wide; i += 1) line[i] = from[r + i];
  else {
    const a = v * (-0.5 + v * (1 - 0.5 * v));
    const b = 1 + v * v * (-2.5 + 1.5 * v);
    const c = v * (0.5 + v * (2 - 1.5 * v));
    const d = v * v * (-0.5 + 0.5 * v);
    for (let i = 0; i < wide; i += 1) line[i] = from[r - wide + i] * a + from[r + i] * b + from[r + wide + i] * c + from[r + 2 * wide + i] * d;
  }
  if (step === 1) for (let x = 0; x < w; x += 1) out[x] = line[x + 1];
  else if (step === 2) {
    const pairs = w >> 1;
    for (let i = 0; i < pairs; i += 1) {
      out[2 * i] = line[i + 1];
      out[2 * i + 1] = (line[i + 1] + line[i + 2]) * 0.5625 - (line[i] + line[i + 3]) * 0.0625;
    }
    if (w & 1) out[w - 1] = line[pairs + 1];
  } else {
    // (Along each stretch by sums alone: how much it goes up a cell, how much that does, and that.)
    const e = 1 / step;
    for (let i = 0, x = 0; x < w; i += 1) {
      const p = line[i];
      const q = line[i + 1];
      const s = line[i + 2];
      const t = line[i + 3];
      const c1 = 0.5 * (s - p) * e;
      const c2 = (p - 2.5 * q + 2 * s - 0.5 * t) * e * e;
      const c3 = (1.5 * (q - s) + 0.5 * (t - p)) * e * e * e;
      let now = q;
      let goes = c1 + c2 + c3;
      let bends = 2 * c2 + 6 * c3;
      for (const end = Math.min(w, x + step); x < end; x += 1) {
        out[x] = now;
        now += goes;
        goes += bends;
        bends += 6 * c3;
      }
    }
  }
}
/** Whether two nets have their knots in the same cells; then what was read first on one can be made part of the way to the other's there, not cell by cell. */
export const alike = (a: number, b: number): boolean => nets[a]?.step === nets[b]?.step;
export function meld(net: number, other: number, part: number): void {
  const [a, b] = [(nets[net] as Net).reads[0], (nets[other] as Net).reads[0]];
  for (let n = 0; n < a.length; n += 1) a[n] += (b[n] - a[n]) * part;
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

/** Which way a field rises along that row, every other cell (over two squares). */
export function slopesOf(field: Float32Array, across: Float32Array, down: Float32Array): void {
  const { a, ra, rb } = aims;
  const [up, low] = [(ra - SW + SIZE) % SIZE, (rb + SW) % SIZE];
  for (let x = 0; x < aims.w; x += 2) {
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
