import { dye, mix, pixel, type Palette } from '../engine';
import { WIDTH } from './cosmology';
import { ease, STILL_FROM } from './cycle';
import { BY_HOLE, fallen, MASS, massDate, massEdge, massFar, massSide, shellAt } from './drawing-in';
import { massMiddle } from './drawing-out';
import { H, LAST_SWALLOW, W, type Cycle, type HolePlaces, type RailState } from './rails';

/**
 * THE DRAWING OUT, how it looks (the law: `drawing-in.ts` `MASS`; where things stand: `drawing-out.ts`; docs/lanes/drawing-out/BRIEF.md, MAP.png and
 * BAND.png). The map drawn long towards one side, its own copies behind it and beside it so that no picture has a bare border, and the edge of the
 * dark with the band before it: a last flare of gold where much comes together, then drawn long, reddened, its light gone, its form gone, and one pale
 * dot at its place. A black hole joins the edge, and its thread is drawn out along it.
 *
 * Everything is worked out as if the dark came from the left (`along`: cells from the picture's edge on the dark's side) and laid the right way
 * round by `lay`. Light, dots and dither only. Pure: no clock, no random (`luck` is seeded by the thing it is asked for).
 */
export const BAND_OUT = {
  /** How wide the band is, of how far the edge has come. */
  wide: 0.18,
  /** How far each galaxy's own step may be from its neighbours', both ways together. */
  own: 0.11,
  /** Where each step begins: drawn long, reddened, its light gone, its form gone, what it was gone. */
  long: 0.04, red: 0.2, light: 0.42, form: 0.6, was: 0.8,
  /** The last flare: how strong (0: none, for the check). */
  flare: 1,
};
/** The holes: a great dark's half width in widths of the map (`least` + `size` by the root of its mass), when it is that wide; and at the edge: how long it takes to go in, how long its thread is there, how long that is for the last born and the first. In minutes of an hour and widths of the map. */
export const GREAT_DARK = { least: 0.004, size: 0.005, grown: 8, join: 0.14, ride: 0.46, short: 0.03, long: 0.17 };
/** The map's copies: from how far off (nothing nearer is ever in a picture), and how many rows above and below. */
const COPIES = { from: 3.6, rows: 4, up: 1.21, down: 1.63 };
/** The far end of everything is no line: over this much of it (widths of the map at the turn) fewer and fewer are there. */
const THINS = 0.25;
/** Whether thing `i` of row `row` is still there so far off. */
const lasts = (X: number, i: number, row: number): boolean => X <= MASS.end - THINS || X <= MASS.end - THINS * luck(i, row, 33);
/** How long what has just gone in shows on the edge (6 seconds of the hour), in minutes. */
const LATE = 0.1;
/** The first minutes: the picture of before gives way to this one, cell by cell. */
export const COMES = 0.7;

const c01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const soft = (v: number): number => {
  const u = c01(v);
  return u * u * (3 - 2 * u);
};
/** A thing's own luck, 0 to 1. */
function luck(a: number, b = 0, c = 0): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483589);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  h = Math.imul(h, 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** How far the copies above and below are slid along the fall, more the farther from the map's own border: no seam, and no pattern there twice. */
const slide = (Y: number): number => (Y > H / 2 ? COPIES.down * (Y - H / 2) : Y < -H / 2 ? COPIES.up * (Y + H / 2) : 0);

/** A great dark's half width in widths of the map. */
export const greatDark = (mass: number): number => GREAT_DARK.least + GREAT_DARK.size * Math.sqrt(mass);
/** How far a hole has grown from its size at the turn to a great dark's, 0 to 1. */
export const darkGrown = (f: number): number => c01(((f - WIDTH.turn) * 60) / GREAT_DARK.grown);

/** What hole `k` weighs by what has fallen into it (its copies behind the edge have nothing of what the edge took). */
function fed(cycle: Cycle, k: number, f: number): number {
  const list = cycle.feeds[k];
  let [lo, hi] = [0, list.length];
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (list[mid] <= f) lo = mid + 1;
    else hi = mid;
  }
  return cycle.holes[k].mass0 + lo * cycle.unit;
}

/** The window onto the map: cells a unit, and how many of them left of and above the picture's corner the map begins. */
export type MassView = { s: number; ox: number; oy: number };
/** What the map's own drawing says of its galaxies: the ink of each now, and where one in a meeting is drawn (cells off its own place), or null; `own`: the map's own galaxies out of the band are drawn by the web itself (a view near enough for their shapes). */
export type MassAsk = { ink: (i: number) => number; off: (i: number) => { x: number; y: number } | null; one: (i: number) => boolean; disc: (k: number, mass: number) => number; own: boolean };

/** One moment of the law on one picture. */
export type Now = { f: number; t: number; side: 1 | -1; shell: number; edge: number; wide: number; at: number; down: number; s: number };
export function nowOf(cycle: Pick<Cycle, 'u' | 'n'>, f: number, w: number, { s, ox, oy }: MassView): Now {
  const t = f - WIDTH.turn;
  const side = massSide(cycle);
  const middle = massMiddle(t);
  const edge = massEdge(t);
  return { f, t, side, shell: shellAt(t), edge, wide: BAND_OUT.wide * edge * c01(t * 60 - 9), at: side === 1 ? (W / 2 - middle) * s - ox : w + ox - (W / 2 + middle) * s, down: (H / 2) * s - oy, s };
}
/** How far a thing `r` off is through the band: 0 at its outer side, 1 at the edge. */
const through = (now: Now, r: number): number => (now.wide > 0 ? 1 - (r - now.edge) / now.wide : -9);

/** Where every distance falls to now, read at even steps (`fallen`, for a hundred thousand grains a picture). */
const STEPS = 2048;
const falls = new Float32Array(STEPS + 2);
let perStep = 1;
function layFalls(t: number): void {
  perStep = STEPS / (MASS.end - COPIES.from);
  for (let k = 0; k <= STEPS + 1; k += 1) falls[k] = fallen(COPIES.from + k / perStep, t);
}
function fallsTo(X: number): number {
  const v = (X - COPIES.from) * perStep;
  const k = v | 0;
  return falls[k] + (falls[k + 1] - falls[k]) * (v - k);
}
/** How many rows of copies the picture can show above and below: from how far a row up or down still falls into it. */
function rowsOf(now: Now, h: number): number {
  let most = 0;
  const tall = Math.max(Math.abs(now.down), Math.abs(h - now.down)) / now.s;
  for (const X of [Math.max(COPIES.from, now.shell), MASS.end]) {
    const r = fallen(X, now.t);
    if (r > 0) most = Math.max(most, (tall * X) / r);
  }
  return Math.min(COPIES.rows, Math.ceil(Math.max(0, most - H / 2) / H));
}

/* ---------------------------------------------------------------- the dust */

type Dust = { key: string; f: number; part: number; parts: number; sum: Float32Array; layer: Uint32Array };
const DUSTS = new WeakMap<Cycle, Dust>();
/** The dust of the map and its copies, counted a cell each, then dots of its blue in four tones: a share of the grains a picture while time creeps, all of them after a jump. */
function dustOf(cycle: Cycle, rails: RailState, now: Now, w: number, h: number, rows: number, inks: Inks, whole: boolean): Uint32Array {
  let dust = DUSTS.get(cycle);
  if (dust === undefined || dust.sum.length !== w * h) DUSTS.set(cycle, (dust = { key: '', f: -1, part: 0, parts: 1, sum: new Float32Array(w * h), layer: new Uint32Array(w * h) }));
  const key = `${inks.key} ${now.s} ${now.down}`;
  const { goo } = cycle;
  // (No more parts than leave the grains within a cell of where they are.)
  const creep = (now.f - dust.f) * 60 * 0.6 * now.s;
  const jumped = whole || dust.key !== key || !(creep >= 0) || creep > 8;
  if (jumped) Object.assign(dust, { key, part: 0, parts: 1 });
  else if (dust.part === 0) dust.parts = Math.max(1, Math.min(8, Math.floor(1 / Math.max(1e-3, creep))));
  dust.f = now.f;
  const { sum } = dust;
  if (dust.part === 0) sum.fill(0);
  const { gooX, gooY, gooIn } = rails;
  for (let i = dust.part; i < goo.n; i += dust.parts) {
    if (gooIn[i] === 1 && cycle.gooBy[i] === BY_HOLE) continue;
    const far = massFar(now.side, gooX[i]);
    for (let row = -rows; row <= rows; row += 1) {
      const Y = gooY[i] - H / 2 + row * H;
      let X = far + slide(Y);
      X -= Math.floor(X - COPIES.from);
      for (; X <= MASS.end; X += 1) {
        if (X <= now.shell || !lasts(X, i, row)) continue;
        const r = fallsTo(X);
        const x = r * now.s + now.at;
        const y = ((Y * r) / X) * now.s + now.down;
        if (!(x >= 0 && x < w && y >= 0 && y < h)) continue;
        const v = through(now, r);
        sum[(y | 0) * w + (x | 0)] += v > 0.36 ? 1 - soft((v - 0.36) / 0.16) : 1;
      }
    }
  }
  dust.part += 1;
  if (dust.part < dust.parts) return dust.layer;
  dust.part = 0;
  const { layer } = dust;
  const full = (5 * goo.n) / (H * now.s * now.s);
  const tones = new Uint32Array(w * 5);
  for (let x = 0; x < w; x += 1) {
    const ink = mix(inks.dust, inks.deep, 0.8 * soft((c01(through(now, (x + 0.5 - now.at) / now.s)) - 0.15) / 0.2));
    for (let tone = 1; tone <= 4; tone += 1) tones[x * 5 + tone] = mix(inks.ground, ink, 0.125 * tone);
  }
  for (let i = 0, y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
    const v = sum[i];
    layer[i] = v <= 0 ? 0 : tones[x * 5 + Math.floor(Math.min(1, v / full) * 4 + BAYER[((y & 3) << 2) + (x & 3)])];
  }
  return layer;
}

/* ---------------------------------------------------------------- its inks */

type Inks = { key: string; of: Palette; ground: number; dust: number; deep: number; violet: number; rose: number; red: number; dull: number; place: number; pale: number; white: number; heat: Uint32Array };
let inksKept: Inks | null = null;
/** The run of heat: ember, rust, amber, gold, near white. */
const HEATS: readonly (readonly [number, number, number, number])[] = [[0, 92, 26, 40], [0.3, 196, 74, 34], [0.55, 246, 146, 40], [0.8, 255, 204, 84], [1, 255, 244, 206]];
function inksOf(palette: Palette, ground: number): Inks {
  if (inksKept !== null && inksKept.of === palette && inksKept.ground === ground) return inksKept;
  const heat = new Uint32Array(65);
  for (let n = 0; n <= 64; n += 1) {
    const v = n / 64;
    let k = 0;
    while (k < HEATS.length - 2 && v > HEATS[k + 1][0]) k += 1;
    const [a, b] = [HEATS[k], HEATS[k + 1]];
    heat[n] = mix(pixel(a[1], a[2], a[3]), pixel(b[1], b[2], b[3]), (v - a[0]) / (b[0] - a[0]));
  }
  const ink = (name: Parameters<typeof dye>[1]): number => dye(palette, name);
  inksKept = {
    key: `${ground} ${ink('royal-blue')} ${ink('orchid')} `, of: palette, ground, heat,
    dust: mix(ink('royal-blue'), ink('orchid'), 0.25), deep: ink('deep-red'), violet: mix(ink('royal-blue'), ink('orchid'), 0.45), rose: ink('light-red'),
    red: pixel(176, 18, 34), dull: pixel(122, 84, 84), place: pixel(190, 208, 255), pale: mix(ink('light-blue'), ink('vellum'), 0.6), white: pixel(255, 252, 240),
  };
  return inksKept;
}

/* ---------------------------------------------------------------- the picture */

/** The galaxies in the band, or before it where the flare may be: where, how far through, which, how strong the flare may be there. */
let [bandN, bandX, bandY, bandS, bandF, bandI] = [0, new Float32Array(4096), new Float32Array(4096), new Float32Array(4096), new Float32Array(4096), new Int32Array(4096)];
function intoBand(x: number, y: number, s: number, flare: number, i: number): void {
  if (bandN === bandX.length) {
    const more = (a: Float32Array): Float32Array<ArrayBuffer> => {
      const b = new Float32Array(a.length * 2);
      b.set(a);
      return b;
    };
    [bandX, bandY, bandS, bandF] = [more(bandX), more(bandY), more(bandS), more(bandF)];
    const i2 = new Int32Array(bandI.length * 2);
    i2.set(bandI);
    bandI = i2;
  }
  bandX[bandN] = x;
  bandY[bandN] = y;
  bandS[bandN] = s;
  bandF[bandN] = flare;
  bandI[bandN] = i;
  bandN += 1;
}
/** Where in the band the flare is, and how much of it there is where so much comes together. */
const flareAt = (q: number): number => soft((q + 0.2) / 0.2) * (1 - soft((q - 0.13) / 0.11));
export const flareOf = (together: number): number => BAND_OUT.flare * soft((together - 0.12) / 1.1);

let near = new Float32Array(0);
let nearTmp = new Float32Array(0);
/** A box blur of `reach` cells, twice over, in place. */
function blur(buf: Float32Array, tmp: Float32Array, w: number, h: number, reach: number): void {
  const size = 1 / (2 * reach + 1);
  for (let pass = 0; pass < 2; pass += 1) {
    for (let y = 0; y < h; y += 1) {
      const row = y * w;
      let sum = 0;
      for (let x = -reach; x < w; x += 1) {
        if (x + reach < w) sum += buf[row + x + reach];
        if (x - reach - 1 >= 0) sum -= buf[row + x - reach - 1];
        if (x >= 0) tmp[row + x] = sum * size;
      }
    }
    for (let x = 0; x < w; x += 1) {
      let sum = 0;
      for (let y = -reach; y < h; y += 1) {
        if (y + reach < h) sum += tmp[(y + reach) * w + x];
        if (y - reach - 1 >= 0) sum -= tmp[(y - reach - 1) * w + x];
        if (y >= 0) buf[y * w + x] = sum * size;
      }
    }
  }
}

/** One picture of the map drawn out, on `pixels` (cleared). `before`: the web's own drawing of the galaxies near enough to have shapes, laid between the dust and the band. */
export function drawMass(pixels: Uint32Array, w: number, h: number, view: MassView, cycle: Cycle & HolePlaces, rails: RailState, ask: MassAsk, palette: Palette, groundGiven: number, still: boolean, before: (() => void) | null = null): void {
  const { f } = rails;
  const now = nowOf(cycle, f, w, view);
  const { s, side, shell, edge, t, at, down } = now;
  // (A window one map wide, or a little less: 1. Nearer than that everything here is drawn that much bigger.)
  const nearer = (s * W) / w;
  const zoom = nearer < 1.5 ? 1 : nearer;
  const ground = groundGiven === 0 ? pixel(0, 0, 0) : groundGiven;
  const inks = inksOf(palette, ground);
  layFalls(t);
  const rows = rowsOf(now, h);
  const cell = (x: number, y: number): number => y * w + (side === 1 ? x : w - 1 - x);
  /** Ink over what is there, `a` of it. */
  const lay = (x: number, y: number, ink: number, a = 1): void => {
    if (x < 0 || y < 0 || x >= w || y >= h || !(a > 0)) return;
    const i = cell(x, y);
    pixels[i] = a >= 1 ? ink : mix(pixels[i] === 0 ? ground : pixels[i], ink, a);
  };

  // The dust, under everything.
  const dust = dustOf(cycle, rails, now, w, h, rows, inks, still);
  if (side === 1) pixels.set(dust);
  else for (let y = 0; y < h; y += 1) for (let x = 0, i = y * w, j = i + w - 1; x < w; x += 1) pixels[j - x] = dust[i + x];
  before?.();

  // The galaxies: those the band has not come near as the web has them, the rest kept for it.
  bandN = 0;
  const minute = 1 / 60;
  const RW = Math.min(7, Math.round(3 * zoom));
  const record = new Float32Array(edge > 0 ? h * RW : 0);
  const lately = shellAt(t - LATE * minute);
  const { matterX, matterY, matterIn } = rails;
  // (Where the flare may be, and the galaxies that count for it: the picture's columns from the edge to a little past it.)
  const ex = edge * s + at;
  const [nx0, nx1] = [Math.max(0, Math.floor(ex) - 8), Math.min(w, Math.ceil(ex + now.wide * 1.3 * s) + 8)];
  const nw = now.wide > 0 ? Math.max(0, nx1 - nx0) : 0;
  if (near.length < nw * h) [near, nearTmp] = [new Float32Array(nw * h), new Float32Array(nw * h)];
  else near.fill(0, 0, nw * h);
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if ((matterIn[i] === 1 && cycle.by[i] === BY_HOLE) || ask.one(i)) continue;
    const far = massFar(side, matterX[i]);
    const off = ask.off(i);
    let ink = 0;
    for (let row = -rows; row <= rows; row += 1) {
      const Y = matterY[i] - H / 2 + row * H;
      let X = far + slide(Y);
      X -= Math.floor(X - COPIES.from);
      for (; X <= MASS.end; X += 1) {
        if (X <= shell) {
          // (Just gone in: the edge is brighter there for a moment.)
          if (X <= lately || RW === 0) continue;
          const ago = (t - massDate(X)) / minute;
          if (!(ago >= 0 && ago < LATE)) continue;
          const y = ((Y * fallen(X, t - ago * minute)) / X) * s + down;
          const q = Math.floor((ago / LATE) * RW);
          const long = Math.round((1 + 3 * luck(i, 51)) * zoom);
          for (let e = -long; e <= long; e += 1) {
            const b = Math.round(y + e);
            if (b >= 0 && b < h) record[b * RW + q] += 1 - Math.abs(e) / (long + 1);
          }
          continue;
        }
        if (!lasts(X, i, row)) continue;
        const r = fallsTo(X);
        let x = r * s + at;
        let y = ((Y * r) / X) * s + down;
        const home = row === 0 && X === far;
        if (home && off !== null) {
          x += side * off.x;
          y += off.y;
        }
        if (!(x >= -12 && x < w + 12 && y >= -3 && y < h + 3)) continue;
        const v = through(now, r);
        const own = BAND_OUT.own * (luck(i, 41) - 0.5);
        const sj = v <= 0 ? 0 : c01(v + own);
        const a = Math.floor(x);
        const b = Math.floor(y);
        if (nw > 0 && a >= nx0 && a < nx1 && b >= 0 && b < h) near[b * nw + a - nx0] += 1 - soft((sj - 0.4) / 0.12);
        const flare = v > -0.26 ? flareAt(v + own) : 0;
        if (sj > BAND_OUT.long || flare > 0) {
          intoBand(x, y, sj, flare, i);
          continue;
        }
        if (ask.own && home) continue;
        if (a < 0 || b < 0 || a >= w || b >= h) continue;
        if (ink === 0) ink = ask.ink(i);
        pixels[cell(a, b)] = ink;
      }
    }
  }
  if (bandN > 0) {
    if (nw > 0) blur(near, nearTmp, nw, h, Math.max(2, Math.round(3 * zoom)));
    drawBand(w, h, now, cycle, rails, ask, inks, zoom, lay, nx0, nw);
  }
  drawRim(w, h, now, cycle, rails, ask, inks, zoom, lay, record, RW);

  // The end: the edge itself goes, and at POINT B there is nothing.
  if (f > LAST_SWALLOW) {
    const gone = ease((f - LAST_SWALLOW) / (STILL_FROM - LAST_SWALLOW));
    for (let i = 0; i < w * h; i += 1) if (pixels[i] !== 0) pixels[i] = mix(pixels[i], ground, gone);
  }
}

type Lay = (x: number, y: number, ink: number, a?: number) => void;

/** The galaxies in the band, and before it where the flare may be, in the picture last drawn: for the check. */
export const bandSeen = (): { x: number; y: number; s: number; flare: number; i: number }[] => Array.from({ length: bandN }, (_, n) => ({ x: bandX[n], y: bandY[n], s: bandS[n], flare: bandF[n], i: bandI[n] }));

/** The band: each galaxy as far through it as it is, those farthest from the edge first. */
function drawBand(w: number, h: number, now: Now, cycle: Cycle, rails: RailState, ask: MassAsk, inks: Inks, zoom: number, lay: Lay, nx0: number, nw: number): void {
  const per = cycle.matter.n / (H * now.s * now.s);
  const order = Uint32Array.from({ length: bandN }, (_, n) => n).sort((a, b) => bandS[a] - bandS[b]);
  const { long: L, red: R, light: D, form: F, was: P } = BAND_OUT;
  const big = zoom > 1.7;
  for (const n of order) {
    const [x, y, s, i] = [bandX[n], bandY[n], bandS[n], bandI[n]];
    const [a, b] = [Math.floor(x), Math.floor(y)];
    if (s >= P && soft((s - P) / 0.07) >= 0.5) {
      // What it was is gone: one pale dot, all alike, at its own place.
      lay(a, b, inks.place, 0.95);
      if (big) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) lay(a + dx, b + dy, inks.place, 0.95);
      continue;
    }
    if (soft((s - F) / 0.08) >= 0.5) {
      // Its form is gone: a few dull specks round its place.
      const specks = (big ? 11 : 5) + Math.round((big ? 6 : 3) * luck(i, 5));
      const wide = (5 + 12 * c01((s - F) / (P - F))) * (zoom > 1 ? 1.6 : 1);
      for (let q = 0; q < specks; q += 1) lay(a + Math.round((luck(i, q, 1) - 0.5) * wide * 1.3), b + Math.round((luck(i, q, 2) - 0.5) * wide), inks.dull, 0.75);
      continue;
    }
    const together = a >= nx0 && a < nx0 + nw && b >= 0 && b < h ? near[b * nw + a - nx0] / per : 0;
    const long = soft((s - L) / 0.14);
    const red = soft((s - R) / 0.1);
    const dull = soft((s - D) / 0.09);
    const hot = bandF[n] * flareOf(together);
    const burn = Math.min(1, Math.sqrt(rails.friction[i] * 6));
    const fresh = ask.ink(i);
    const heated = hot > 0 ? mix(fresh, inks.heat[Math.round(64 * (0.4 + 0.6 * hot * (0.85 + 0.15 * luck(i, 8))))], Math.min(1, 2 * hot)) : fresh;
    const ink = mix(mix(heated, inks.red, 0.94 * red), inks.dull, dull);
    // (Its own light until it is changed; from then on as bright as what is round it makes it.)
    const changed = Math.max(Math.min(1, 2 * hot), red);
    const light = Math.min(1, (0.5 + 0.5 * Math.min(1, 0.55 * together + 0.45 * burn)) * (1 + 1.2 * hot)) * (1 - 0.12 * dull);
    const a0 = 1 + (light - 1) * changed;
    const length = Math.round((zoom > 1 ? 1.4 : 1) * (big ? 1.5 : 1) * (1 + 7 * long) * (long > 0 ? 0.7 + 0.6 * luck(i, 3) : 1));
    for (let q = 0; q < Math.max(1, length); q += 1) {
      const tail = a0 * (1 - 0.55 * (q / length));
      lay(a + q, b, ink, tail);
      if (big && q < length * 0.8) lay(a + q, b + 1, ink, tail);
    }
    if (hot > 0.35 && !big && luck(i, 12) < hot) {
      lay(a + 1, b, ink, a0);
      lay(a, b + 1, ink, a0 * 0.8);
    }
    if (big && long < 0.5) {
      lay(a, b + 1, ink, a0 * 0.8);
      lay(a + 1, b, ink, a0 * 0.8);
      lay(a + 1, b + 1, ink, a0 * 0.6);
    }
  }
}

/** A hole on the picture: its middle and half width in cells, which, how near the edge it feels it (0 to 1), how far in it is, and how much it has just taken. */
type Dark = { x: number; y: number; r: number; k: number; near: number; u: number; meal: number };
/** A thread: where on the edge, its hole's half width and number, how far through its time, half its length and how many strands and how thick, all in cells. */
type Thread = { y: number; r: number; k: number; gone: number; v: number; half: number; strands: number; thick: number };

/** What the holes come to on this picture: those still round, and the threads of those that have joined. (For the check too.) */
export function darksOf(cycle: Cycle & HolePlaces, now: Now, w: number, h: number, holeX: Float32Array, holeY: Float32Array, ask: Pick<MassAsk, 'disc'>, zoom: number): { darks: Dark[]; threads: Thread[] } {
  const { s, t, edge, shell, at, down, f } = now;
  const [darks, threads]: [Dark[], Thread[]] = [[], []];
  const ex = edge * s + at;
  const minute = 1 / 60;
  const born = cycle.holes.map((hole) => hole.born);
  const [first, last] = [Math.min(...born), Math.max(...born)];
  const masses = cycle.holes.map((_, k) => fed(cycle, k, f));
  // (A thread is as thick as its hole was heavy with everything that fell into it, all its time through.)
  const whole = cycle.holes.map((hole, k) => hole.mass0 + cycle.feeds[k].length * cycle.unit);
  const heaviest = Math.max(1, ...whole);
  const rows = rowsOf(now, h) + 1;
  // (What is still on the edge at POINT B would be cut off there: the last threads are hurried.)
  const end = STILL_FROM - WIDTH.turn - 0.02 * minute;
  for (let k = 0; k < cycle.holes.length; k += 1) {
    const mass = masses[k];
    const r = ask.disc(k, mass);
    if (!(r > 0)) continue;
    const wide = r / s;
    const meal = c01((mass - fed(cycle, k, f - 0.75 * minute)) / 1.6);
    for (let row = -Math.min(rows, COPIES.rows); row <= Math.min(rows, COPIES.rows); row += 1) {
      const Y = holeY[k] - H / 2 + row * H;
      let X = massFar(now.side, holeX[k]) + slide(Y);
      X -= Math.floor(X - COPIES.from);
      for (; X <= MASS.end; X += 1) {
        const when = massDate(X);
        const since = (t - when) / minute;
        const own = X <= shell ? 0 : fallen(X, t);
        const y = ((Y * (since >= 0 ? fallen(X, when) : own)) / X) * s + down;
        const free = edge > 0.2 ? (own - edge) / wide : 99;
        const u = edge > 0.2 && since > -GREAT_DARK.join / 2 ? c01(since / GREAT_DARK.join + 0.5) : 0;
        // (Its middle crosses in `join`; from there on it goes on into the dark until nothing of it is left to see.)
        const middle = u > 0 ? Math.min(X > shell ? free : 1, 1 - 2.1 * u) : free;
        if (u < 1) {
          const x = u > 0 || free < 1 ? ex + middle * r : own * s + at;
          if (x > -r * 3 && x < w + r * 3 && y > -r * 4 && y < h + r * 4) darks.push({ x, y, r, k, near: edge > 0.2 ? soft((2.6 - middle) / 1.6) : 0, u, meal });
        }
        const hurry = Math.max(1, (GREAT_DARK.join * 0.75 + GREAT_DARK.ride) / Math.max(1e-3, (end - when) / minute));
        const gone = since * hurry - GREAT_DARK.join * 0.75;
        if (gone > 0 && gone < GREAT_DARK.ride) {
          const early = 1 - (born[k] - first) / Math.max(1e-6, last - first);
          threads.push({ y, r, k, gone, v: gone / GREAT_DARK.ride, half: (GREAT_DARK.short + (GREAT_DARK.long - GREAT_DARK.short) * early ** 1.5) * s, strands: Math.max(1, Math.round(3 * Math.sqrt(whole[k] / heaviest))), thick: Math.max(zoom > 1 ? 2 : 1, Math.round((zoom > 1 ? 4 : 2) * Math.sqrt(whole[k] / heaviest))) });
        }
      }
    }
  }
  return { darks, threads };
}

/** Two rounds made one where they come near each other, `k` cells of neck. */
function joined(a: number, b: number, k: number): number {
  const q = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - (q * q * k) / 4;
}

let line = new Float32Array(0);
let black = new Uint8Array(0);
/** The holes and the edge, each in its own box; then the threads along it. */
function drawRim(w: number, h: number, now: Now, cycle: Cycle & HolePlaces, rails: RailState, ask: MassAsk, inks: Inks, zoom: number, lay: Lay, record: Float32Array, RW: number): void {
  const { darks, threads } = darksOf(cycle, now, w, h, rails.holeX, rails.holeY, ask, zoom);
  const ex = now.edge * now.s + now.at;
  const there = now.edge > 0.02 && ex > -Math.max(8, ...darks.map((d) => d.r * 1.3));
  if (line.length !== h) line = new Float32Array(h);
  if (black.length !== w * h) black = new Uint8Array(w * h);
  else black.fill(0);
  for (let y = 0; y < h; y += 1) {
    let v = 0;
    if (there) {
      // It bulges towards a hole that is near, about as wide as the hole.
      for (const d of darks) if (d.near > 0) {
        const q = (y + 0.5 - d.y) / (d.r * 1.15);
        const sink = d.u > 0.5 ? 1 - soft((d.u - 0.5) * 2) * 0.35 : 1;
        v = Math.max(v, 0.62 * d.r * d.near * sink * Math.exp(-q * q));
      }
      // Then a low swell runs along it both ways.
      for (const d of threads) {
        const run = Math.abs(y + 0.5 - d.y);
        const calm = Math.max(0, 1 - d.gone / 0.3);
        if (calm <= 0) continue;
        const q = (run - (d.r * 0.6 + d.gone * 1.15 * now.s)) / (d.r * 0.42);
        v += 0.3 * d.r * calm * Math.exp(-q * q) + (d.gone < 0.1 ? 0.55 * d.r * (1 - d.gone / 0.1) * Math.exp(-((run / (d.r * 1.2)) ** 2)) : 0);
      }
    }
    line[y] = ex + v;
  }
  const row: Dark[] = [];
  for (let y = 0; y < h; y += 1) {
    row.length = 0;
    for (const d of darks) if (Math.abs(y + 0.5 - d.y) < d.r * 2.2 + 8) row.push(d);
    let from = w;
    if (there) {
      // (Behind the edge it is black: only the last few cells of it have anything to work out.)
      from = Math.max(0, Math.min(w, Math.floor(line[y]) - RW - 2));
      for (let x = 0; x < from; x += 1) {
        lay(x, y, BLACK);
        black[y * w + x] = 1;
      }
      span(y, from, Math.min(w, Math.ceil(line[y]) + 7), row);
    }
    // (Each hole's own stretch, none of it twice.)
    let done = there ? Math.min(w, Math.ceil(line[y]) + 7) : 0;
    row.sort((a, b) => a.x - a.r - (b.x - b.r));
    for (const d of row) {
      const reach = d.r * 2.2 + 7;
      const a = Math.max(done, Math.floor(d.x - reach));
      const b = Math.min(w, Math.ceil(d.x + reach));
      if (b > a) {
        span(y, a, b, row);
        done = b;
      }
    }
  }

  function span(y: number, x0: number, x1: number, holes: readonly Dark[]): void {
    for (let x = x0; x < x1; x += 1) {
      const toEdge = there ? x + 0.5 - line[y] : 1e9;
      let all = toEdge;
      let ring: Dark | null = null;
      let off = 1e9;
      let inside = false;
      let haze = 0;
      let meal = 0;
      for (const d of holes) {
        const dx = x + 0.5 - d.x;
        const dy = y + 0.5 - d.y;
        const sd = Math.sqrt(dx * dx + dy * dy) - d.r;
        if (sd > d.r * 1.2 + 6) continue;
        if (d.near > 0) all = joined(all, sd, Math.max(2, d.r * 0.9 * d.near));
        else if (sd <= 0) inside = true;
        if (sd > 0 && sd < off) [off, ring] = [sd, d];
        if (sd > 0) {
          const v = (0.1 + 0.55 * d.meal) * (1 - d.near) * Math.max(0, 1 - sd / d.r);
          if (v > haze) [haze, meal] = [v, d.meal];
        }
      }
      const dark = all <= 0;
      if (dark || inside) {
        lay(x, y, BLACK);
        black[y * w + x] = 1;
      }
      const fat = ring === null ? 0 : Math.max(1.1, Math.min(4.2, ring.r * 0.12));
      if (ring !== null && ring.near === 0 && off < fat + 1.2 && !dark) {
        // Its ring, brighter on one side: whole over another's dark too.
        const lean = 0.5 + 0.5 * Math.cos(Math.atan2(y - ring.y, x - ring.x) - luck(ring.k, 77) * 6.283);
        lay(x, y, mix(inks.pale, inks.white, 0.6 * lean), (0.55 + 0.45 * lean) * (off < fat ? 1 : 0.4));
        continue;
      }
      if (dark) {
        const q = Math.floor(line[y] - x - 0.5);
        if (there && q >= 0 && q < RW && all > toEdge - 1.5) {
          const v = Math.min(1, record[y * RW + q] * 0.7) * (1 - q / RW) ** 1.2;
          if (v > 0.06) lay(x, y, inks.pale, v);
        }
        continue;
      }
      if (inside) continue;
      if (haze > 0 && haze * haze * 1.3 > BAYER[((y & 3) << 2) + (x & 3)] * 0.6) lay(x, y, mix(inks.violet, inks.rose, meal), 0.5 * haze + 0.12);
      if (all < 4.5) {
        // The edge's bright rim, over a bulge without a break.
        let bright = 0;
        let f = 1.05;
        for (const d of holes) if (d.near > 0) {
          const dy = (y + 0.5 - d.y) / (d.r * 1.7);
          const v = d.near * Math.exp(-dy * dy * 1.2) * (d.x + d.r > ex - 1 ? 1 : 0);
          if (v > bright) [bright, f] = [v, 1.05 + (Math.max(1.1, Math.min(4.2, d.r * 0.12)) - 1.05) * v];
        }
        const lifted = c01((line[y] - ex) / 2.5);
        if (all < f + 0.4) lay(x, y, mix(inks.pale, inks.white, 0.7 * bright), Math.max(0.25 + 0.25 * luck(y >> 1, 4), 0.95 * bright, 0.85 * lifted) * (all < f ? 1 : 0.45));
      }
    }
  }

  // The threads: one strand plain and whole, and up to two that are shorter and wander across it.
  const px = zoom > 1 ? 2 : 1;
  for (const d of threads) {
    const grown = d.half * (0.12 + 0.88 * soft(d.v / 0.5));
    const fray = soft((d.v - 0.42) / 0.58);
    const fade = 1 - soft((d.v - 0.25) / 0.75);
    const spread = soft(d.v / 0.3);
    for (let j = 0; j < d.strands; j += 1) for (const up of [-1, 1]) {
      const end = grown * (j === 0 ? 1 : 0.35 + 0.5 * luck(j, d.k, up + 11));
      const bow = (luck(j, d.k, 3) - 0.5) * 2;
      for (let q = 0; q < end; q += px) {
        const u = q / end;
        const y = Math.round(d.y + up * q);
        if (y < 0 || y >= h) continue;
        if (luck(q >> (px - 1), j * 7 + up, d.k) > (j === 0 ? 1.3 : 1.02) - 0.25 * u - fray * (0.35 + 0.8 * u)) continue;
        const wander = j === 0 ? 0.9 * px * Math.sin(u * 5 + d.k) * u : px * (2.6 * Math.sin(u * (4 + 3 * luck(j, d.k)) + j * 2.4) + 2.2 * bow * u);
        const open = fray * u * u * d.r * (0.2 + 0.4 * j) * (0.5 + luck(j, d.k, up + 5));
        const x = Math.round(line[y] + 3 + spread * Math.abs(j * 1.4 * px + wander) + open);
        const fat = j === 0 ? Math.max(px, Math.round(d.thick * (1 - 0.7 * u))) : px;
        for (let e = 0; e < px; e += 1) for (let o = 0; o < fat; o += 1) {
          if (y + e >= h || x + o >= w || x + o < 0 || black[(y + e) * w + x + o] === 1) continue;
          lay(x + o, y + e, mix(inks.white, inks.place, 0.3 + 0.7 * fray), fade * (j === 0 ? 1 : 0.62) * (1 - 0.6 * u * u));
        }
      }
    }
  }
}
const BLACK = pixel(0, 0, 0);
