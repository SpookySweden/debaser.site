import { bendSky } from '../starfieldplus/lensing';
import { dye, mix, pixel, type Palette } from '../engine';
import { WIDTH } from './cosmology';
import { ease, STILL_FROM } from './cycle';
import { BY_HOLE, fallen, MASS, massDate, massEdge, massFar, massSide, shellAt } from './drawing-in';
import { massMiddle } from './drawing-out';
import { dotsBy, dustBy, type DustAsk } from './mass-dust';
import { toneOf } from './mass-dust-hand';
import { askDust, dustFree, dustReady } from './mass-dust-helper';
import { tiltOfHole } from './hole-look';
import { ONE_HOLE, soft as softly, type Hole } from './one-hole';
import { addBehind, behindsOf, bendRound, bodiesOf, bodyAt, drawBodies, fallingAt, farOf, isBehind, layBehinds, shownNow, type Behinds, type Body, type Great, type HolesAsk, type Shown } from './one-hole-map';
import { H, LAST_SWALLOW, W, type Cycle, type HolePlaces, type RailState } from './rails';

/**
 * THE DRAWING OUT, how it looks (the law: `drawing-in.ts` `MASS`; where things stand: `drawing-out.ts`; docs/lanes/drawing-out/BRIEF.md, MAP.png and
 * BAND.png). The map drawn long towards one side, its own copies behind it and beside it so that no picture has a bare border, and the edge of the
 * dark with the band before it: a last flare of gold where much comes together, then drawn long, reddened, its light gone, its form gone, and one pale
 * dot at its place. A black hole joins the edge, and at that spot the pale dust lies thicker for a while: its record.
 *
 * WHAT ONE SEES IS MATTER OR LIGHT THAT IS REALLY THERE (Luke, 2026-12-24): nothing is laid over the picture. The dark has no line and a hole no ring of
 * its own. A hole is seen by what stands behind it, bent round it (`bendSky`), and by what it eats, which glows; with neither it is hardly seen.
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
/**
 * The holes: a great dark's half width in widths of the map (`least` + `size` by the root of its mass), and when it is that wide; how long it takes to go
 * in at the edge. Its record there, the pale dust at the spot: how long it stays (`stays`, and as much as `longer` more by its weight), how far along the
 * edge it lies each way for the last born and the first, how many grains at most. In minutes of an hour and widths of the map.
 * `bend`: its ring of bent light, in discs; `glow`: how strongly a big meal glows (0: neither, for the check).
 */
export const GREAT_DARK = { least: 0.004, size: 0.005, grown: 8, join: 0.14, stays: 0.45, longer: 0.5, short: 0.02, long: 0.1, grains: 50, bend: 1.75, glow: 1 };
/** The glow of a meal: a flat ring, tilted (`flat`; its far half, bent up over the hole, `far`), from `inner` to `outer` discs; how much of a meal (in galaxies' worth in 45 seconds, 0 to 1) begins to show and shows whole. */
const MEAL = { flat: 0.5, far: 0.74, inner: 1.42, outer: 2.9, from: 0.35, full: 1 };
/** The map's copies: from how far off (nothing nearer is ever in a picture), and how many rows above and below. */
const COPIES = { from: 3.6, rows: 4, up: 1.21, down: 1.63 };
/** The far end of everything is no line: over this much of it (widths of the map at the turn) fewer and fewer are there. */
const THINS = 0.25;
/** Whether thing `i` of row `row` is still there so far off. */
const lasts = (X: number, i: number, row: number): boolean => X <= MASS.end - THINS || X <= MASS.end - THINS * luck(i, row, 33);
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
export type MassAsk = { ink: (i: number) => number; off: (i: number) => { x: number; y: number } | null; one: (i: number) => boolean; disc: (k: number, mass: number) => number; meal: (k: number) => number; own: boolean;
  /** ONE BLACK HOLE (`one-hole-map.ts`), when it is on. */
  holes?: HolesAsk | null };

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
let falls = new Float32Array(STEPS + 2);
/** (The next picture's, for the helper.) */
let fallsNext = new Float32Array(STEPS + 2);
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
/**
 * Which copies can fall into the picture at all, `mx` and `my` cells round it counted in: of the first, the second and the third width of the map from `COPIES.from`, four numbers each: from how far off to
 * how far, and from how far across to how far (none: from more than to). A little more than need be, never less: what it leaves out would have been found off the picture one by one.
 */
const COPIES_IN = new Float64Array(12);
function copiesIn(now: Now, w: number, h: number, mx: number, my: number): Float64Array {
  const [r0, r1] = [(-mx - now.at) / now.s, (w + mx - now.at) / now.s];
  for (let c = 0; c < 3; c += 1) {
    // (`falls` is read in straight lines from step to step, and so what falls how far for how far off is least at one of the steps.)
    let [from, to, least] = [Infinity, -Infinity, Infinity];
    for (let k = Math.max(0, Math.floor(c * perStep) - 1); k <= Math.min(STEPS + 1, Math.ceil((c + 1) * perStep) + 1); k += 1) {
      if (falls[Math.min(STEPS + 1, k + 1)] < r0 || falls[Math.max(0, k - 1)] > r1) continue;
      const X = COPIES.from + k / perStep;
      from = Math.min(from, X);
      to = Math.max(to, X);
      least = Math.min(least, falls[k] / X);
    }
    const o = c * 4;
    COPIES_IN[o] = from - 2 / perStep;
    COPIES_IN[o + 1] = to + 2 / perStep;
    const sure = least > 1e-4 && now.down >= 0 && now.down <= h;
    COPIES_IN[o + 2] = from > to ? 1 : sure ? ((-my - now.down) / (now.s * least)) * 1.001 - 0.001 : -Infinity;
    COPIES_IN[o + 3] = from > to ? -1 : sure ? ((h + my - now.down) / (now.s * least)) * 1.001 + 0.001 : Infinity;
  }
  return COPIES_IN;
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

/** `own`: the layer was made here, and not long ago (not by the helper). */
type Dust = { own: boolean; key: string; f: number; part: number; parts: number; sum: Float32Array; layer: Uint32Array };
const DUSTS = new WeakMap<Cycle, Dust>();
/** What is asked of the kernel for the dust at `now` (its falls are in `falls`): but for which of the grains. */
function askOf(cycle: Cycle, rails: RailState, now: Now, w: number, h: number, rows: number): Omit<DustAsk, 'part' | 'parts'> {
  return {
    n: cycle.goo.n, rows, right: now.side === 1, w, h, x: rails.gooX, y: rails.gooY, in: rails.gooIn, by: cycle.gooBy, hole: BY_HOLE, falls,
    num: [now.s, now.at, now.down, now.shell, now.edge, now.wide, H, W, MASS.far - 0.5, COPIES.from, MASS.end, THINS, perStep, COPIES.up, COPIES.down, 0, ...copiesIn(now, w, h, 0, 0)],
  };
}
/** The dust's five tones in every column of the picture: redder near the edge. */
function tonesOf(now: Now, w: number, inks: Inks): Uint32Array {
  const tones = new Uint32Array(w * 5);
  for (let x = 0; x < w; x += 1) {
    const ink = mix(inks.dust, inks.deep, 0.8 * soft((c01(through(now, (x + 0.5 - now.at) / now.s)) - 0.15) / 0.2));
    for (let tone = 1; tone <= 4; tone += 1) tones[x * 5 + tone] = mix(inks.ground, ink, 0.125 * tone);
  }
  return tones;
}
/** So much of the dust's way, in cells, may the helper's layer be off the picture's own moment: a picture and a half of the quickest it goes. */
const NEAR_ENOUGH = 1.6;
/** Where the dust goes so slowly that it is counted here in more parts than this, there is little to help with. */
const HELPED = 3;
/**
 * The dust of the map and its copies, counted a cell each, then dots of its blue in four tones: a share of the grains a picture while time creeps, all of them after a jump. Where time goes quicker than that, a helper thread makes the
 * next picture's while this one is drawn (`mass-dust-helper.ts`; `nowAt`: the law at another moment); what is not ready is made here.
 */
function dustOf(cycle: Cycle, rails: RailState, now: Now, w: number, h: number, rows: number, inks: Inks, whole: boolean, nowAt: (f: number) => Now): Uint32Array {
  let dust = DUSTS.get(cycle);
  if (dust === undefined || dust.sum.length !== w * h) DUSTS.set(cycle, (dust = { own: false, key: '', f: -1, part: 0, parts: 1, sum: new Float32Array(w * h), layer: new Uint32Array(w * h) }));
  const key = `${inks.key} ${now.s} ${now.down}`;
  const { goo } = cycle;
  // (No more parts than leave the grains within a cell of where they are.)
  const far = 60 * 0.6 * now.s;
  const goes = now.f - dust.f;
  const creep = goes * far;
  const jumped = whole || dust.key !== key || !(creep >= 0) || creep > 8;
  if (jumped) Object.assign(dust, { key, part: 0, parts: 1 });
  else if (dust.part === 0) dust.parts = Math.max(1, Math.min(8, Math.floor(1 / Math.max(1e-3, creep))));
  dust.f = now.f;
  const full = (5 * goo.n) / (H * now.s * now.s);
  if (!jumped && dust.parts <= HELPED && creep > 0) {
    const ready = dustReady(dust, key, now.f, NEAR_ENOUGH / far);
    const next = now.f + goes;
    if (next < STILL_FROM && dustFree()) {
      const then = nowAt(next);
      [falls, fallsNext] = [fallsNext, falls];
      layFalls(then.t);
      askDust(dust, key, next, askOf(cycle, rails, then, w, h, rowsOf(then, h)), full, tonesOf(then, w, inks), BAYER);
      [falls, fallsNext] = [fallsNext, falls];
    }
    if (ready !== null) {
      Object.assign(dust, { own: false, part: 0 });
      return ready;
    }
  }
  // (The first of its own after the helper's: all at once, or its last own layer would come up again, long out of date.)
  if (!dust.own) Object.assign(dust, { own: true, part: 0, parts: 1 });
  const { sum } = dust;
  const { gooX, gooY, gooIn } = rails;
  const counted = dustBy({ ...askOf(cycle, rails, now, w, h, rows), part: dust.part, parts: dust.parts }, dust);
  if (!counted && dust.part === 0) sum.fill(0);
  if (!counted) for (let i = dust.part; i < goo.n; i += dust.parts) {
    if (gooIn[i] === 1 && cycle.gooBy[i] === BY_HOLE) continue;
    const from = massFar(now.side, gooX[i]);
    for (let row = -rows; row <= rows; row += 1) {
      const Y = gooY[i] - H / 2 + row * H;
      let X = from + slide(Y);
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
  const tones = tonesOf(now, w, inks);
  if (dotsBy(dust, w, h, full, tones, BAYER, (v, step) => toneOf(v, step, full), layer)) return layer;
  for (let i = 0, y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
    const v = sum[i];
    layer[i] = v <= 0 ? 0 : tones[x * 5 + Math.floor(Math.min(1, v / full) * 4 + BAYER[((y & 3) << 2) + (x & 3)])];
  }
  return layer;
}

/* ---------------------------------------------------------------- its inks */

type Inks = { key: string; of: Palette; ground: number; dust: number; deep: number; red: number; dull: number; place: number; heat: Uint32Array };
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
    dust: mix(ink('royal-blue'), ink('orchid'), 0.25), deep: ink('deep-red'),
    red: pixel(176, 18, 34), dull: pixel(122, 84, 84), place: pixel(190, 208, 255),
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
let downs = new Float64Array(0);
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
    // (Down the picture a row at a time, each column with a sum of its own: the same sums, and no jumping about.)
    if (downs.length < w) downs = new Float64Array(w);
    downs.fill(0, 0, w);
    for (let y = -reach; y < h; y += 1) {
      const [on, off, to] = [(y + reach) * w, (y - reach - 1) * w, y * w];
      if (y + reach < h) for (let x = 0; x < w; x += 1) downs[x] += tmp[on + x];
      if (y - reach - 1 >= 0) for (let x = 0; x < w; x += 1) downs[x] -= tmp[off + x];
      if (y >= 0) for (let x = 0; x < w; x += 1) buf[to + x] = downs[x] * size;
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
  const dust = dustOf(cycle, rails, now, w, h, rows, inks, still, (at2) => nowOf(cycle, at2, w, view));
  if (side === 1) pixels.set(dust);
  else for (let y = 0; y < h; y += 1) for (let x = 0, i = y * w, j = i + w - 1; x < w; x += 1) pixels[j - x] = dust[i + x];
  before?.();

  // ONE BLACK HOLE: the holes as they are now; what falls into them, and what stands behind them, is drawn with them.
  const ones = ask.holes != null && ONE_HOLE.on ? onesOf(cycle, now, w, h, ask.holes, zoom) : null;
  const falling = ones !== null ? fallingAt(cycle, f) : null;

  // The galaxies: those the band has not come near as the web has them, the rest kept for it.
  bandN = 0;
  const { matterX, matterY, matterIn } = rails;
  // (Where the flare may be, and the galaxies that count for it: the picture's columns from the edge to a little past it.)
  const ex = edge * s + at;
  const [nx0, nx1] = [Math.max(0, Math.floor(ex) - 8), Math.min(w, Math.ceil(ex + now.wide * 1.3 * s) + 8)];
  const nw = now.wide > 0 ? Math.max(0, nx1 - nx0) : 0;
  if (near.length < nw * h) [near, nearTmp] = [new Float32Array(nw * h), new Float32Array(nw * h)];
  else near.fill(0, 0, nw * h);
  const at4 = copiesIn(now, w, h, 13, 4);
  const [low, high] = [Math.min(at4[2], at4[6], at4[10]), Math.max(at4[3], at4[7], at4[11])];
  for (let i = 0; i < cycle.matter.n; i += 1) {
    if ((matterIn[i] === 1 && cycle.by[i] === BY_HOLE) || ask.one(i) || (falling !== null && falling[i] === 1)) continue;
    const far = massFar(side, matterX[i]);
    const off = ask.off(i);
    let ink = 0;
    for (let row = -rows; row <= rows; row += 1) {
      const Y = matterY[i] - H / 2 + row * H;
      // (One in a meeting is drawn off its place.)
      if (off === null && (Y < low || Y > high)) continue;
      let X = far + slide(Y);
      X -= Math.floor(X - COPIES.from);
      for (let o = 0; X <= MASS.end; X += 1, o += 4) {
        if (X <= shell || (off === null && (X < at4[o] || X > at4[o + 1] || Y < at4[o + 2] || Y > at4[o + 3]))) continue;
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
        if (ones !== null && isBehind(ones.bents, side === 1 ? a : w - 1 - a, b)) {
          addBehind(ones.bents, side === 1 ? x : w - x, y, ink);
          continue;
        }
        pixels[cell(a, b)] = ink;
      }
    }
  }
  if (bandN > 0) {
    if (nw > 0) blur(near, nearTmp, nw, h, Math.max(2, Math.round(3 * zoom)));
    drawBand(w, h, now, cycle, rails, ask, inks, zoom, lay, nx0, nw);
  }
  drawHoles(pixels, w, h, now, cycle, rails, ask, inks, zoom, lay, ones);

  // The end: the last of the dust goes, and at POINT B there is nothing.
  if (f > LAST_SWALLOW) {
    const gone = ease((f - LAST_SWALLOW) / (STILL_FROM - LAST_SWALLOW));
    for (let i = 0; i < w * h; i += 1) if (pixels[i] !== 0) pixels[i] = mix(pixels[i], ground, gone);
  }
}

type Lay = (x: number, y: number, ink: number, a?: number) => void;

/** The galaxies in the band, and before it where the flare may be, in the picture last drawn: for the check. */
export const bandSeen = (): { x: number; y: number; s: number; flare: number; i: number }[] => Array.from({ length: bandN }, (_, n) => ({ x: bandX[n], y: bandY[n], s: bandS[n], flare: bandF[n], i: bandI[n] }));

const orderBits = new Uint32Array(1);
const orderOf = new Float32Array(orderBits.buffer);
/** The band's galaxies by how far through it they are, those equally far in their own order: each its step's bits and its number in one number, which a list of numbers sorts by itself. (No step is under 0, and there bits go up as the numbers do.) */
function byStep(): Uint32Array {
  const keys = new Float64Array(bandN);
  for (let n = 0; n < bandN; n += 1) {
    orderOf[0] = bandS[n] + 0;
    keys[n] = orderBits[0] * 2097152 + n;
  }
  keys.sort();
  return Uint32Array.from(keys, (key) => key % 2097152);
}
/** The band: each galaxy as far through it as it is, those farthest from the edge first. */
function drawBand(w: number, h: number, now: Now, cycle: Cycle, rails: RailState, ask: MassAsk, inks: Inks, zoom: number, lay: Lay, nx0: number, nw: number): void {
  const per = cycle.matter.n / (H * now.s * now.s);
  const order = byStep();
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

/** A hole on the picture: its middle and half width in cells, which, how near the edge it feels it (0 to 1), how far in it is, how strongly its meal glows. */
type Dark = { x: number; y: number; r: number; k: number; near: number; u: number; meal: number };
/** A record: where on the edge, its hole's half width and number, how long since (minutes) and how long it stays, how far each way it lies (cells), how many grains; `swell`: how far the dark still stands out there. */
type Mark = { y: number; r: number; k: number; gone: number; stays: number; half: number; grains: number; swell: number };

/** What the holes come to on this picture: those still round, and the records of those that have joined. (For the check too.) */
export function darksOf(cycle: Cycle & HolePlaces, now: Now, w: number, h: number, holeX: Float32Array, holeY: Float32Array, ask: Pick<MassAsk, 'disc'>, zoom: number): { darks: Dark[]; marks: Mark[] } {
  const { s, t, edge, shell, at, down, f } = now;
  const [darks, marks]: [Dark[], Mark[]] = [[], []];
  const ex = edge * s + at;
  const minute = 1 / 60;
  const born = cycle.holes.map((hole) => hole.born);
  const [first, last] = [Math.min(...born), Math.max(...born)];
  // (A record is by all that ever fell into its hole.)
  const whole = cycle.holes.map((hole, k) => hole.mass0 + cycle.feeds[k].length * cycle.unit);
  const heaviest = Math.max(1, ...whole);
  const rows = Math.min(COPIES.rows, rowsOf(now, h) + 1);
  const end = STILL_FROM - WIDTH.turn - 0.02 * minute;
  for (let k = 0; k < cycle.holes.length; k += 1) {
    const mass = fed(cycle, k, f);
    const r = ask.disc(k, mass);
    if (!(r > 0)) continue;
    const wide = r / s;
    const heavy = Math.sqrt(whole[k] / heaviest);
    const early = 1 - (born[k] - first) / Math.max(1e-6, last - first);
    const meal = soft((c01((mass - fed(cycle, k, f - 0.75 * minute)) / 1.6) - MEAL.from) / (MEAL.full - MEAL.from));
    for (let row = -rows; row <= rows; row += 1) {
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
          if (x > -r * 6 && x < w + r * 6 && y > -r * 6 && y < h + r * 6) darks.push({ x, y, r, k, near: edge > 0.2 ? soft((2.6 - middle) / 1.6) : 0, u, meal });
        }
        const gone = since - GREAT_DARK.join / 2;
        // (The last ones are hurried: at POINT B none is there.)
        const stays = Math.min(GREAT_DARK.stays + GREAT_DARK.longer * heavy, (end - when) / minute - GREAT_DARK.join / 2);
        const half = (GREAT_DARK.short + (GREAT_DARK.long - GREAT_DARK.short) * early ** 1.5) * s;
        if (gone > 0 && gone < stays && y > -half * 2 && y < h + half * 2) {
          marks.push({ y, r, k, gone, stays, half, grains: Math.round(GREAT_DARK.grains * heavy * heavy * (zoom > 1 ? 1.5 : 1)) + 4, swell: gone < 0.1 ? 0.55 * r * (1 - gone / 0.1) : 0 });
        }
      }
    }
  }
  return { darks, marks };
}

/** Two rounds made one where they come near each other, `k` cells of neck. */
function joined(a: number, b: number, k: number): number {
  const q = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.min(a, b) - (q * q * k) / 4;
}

/** What `one-hole-map.ts` has to know of this map. */
export const GREAT: Great = { size: (mass) => greatDark(mass), grown: (f) => darkGrown(f), from: COPIES.from, slide: (Y) => slide(Y), rows: COPIES.rows };
/** The holes as one law has them: what is shown, and as `drawHoles` goes on to use them (`darks`, for the edge; `marks`, where one went in). */
export type Ones = { ask: HolesAsk; shown: Shown[]; bents: Behinds; darks: Dark[]; marks: Mark[] };
/** How far off, in its half widths, the edge begins to draw a hole's ring over to it. */
const DRAWS = 5.5;
/** The edge comes on so many half widths of a hole while that goes in by about two. */
const SLOWER = 8;
const inTo = (free: number): number => (free >= 1 ? free : 1 - (2.1 * (1 - free)) / (1 + SLOWER));
export function onesOf(cycle: Cycle & HolePlaces, now: Now, w: number, h: number, given: HolesAsk, zoom: number): Ones {
  const { s, t, edge, at, down, f, side } = now;
  const minute = 1 / 60;
  const ex = edge * s + at;
  const [darks, marks]: [Dark[], Mark[]] = [[], []];
  const real = (x: number): number => (side === 1 ? x : w - x);
  const held = (body: Body, place: { x: number; y: number }, r: number): ReturnType<NonNullable<HolesAsk['edge']>> => {
    if (!(edge > 0.2)) return { ...place, r, near: 0, pull: undefined, still: true, shown: 1 };
    const X = farOf(cycle, body, f);
    const since = (t - massDate(X)) / minute;
    // Where it is against the edge, in its own half widths, and nothing else, says how far in it is: so it never leaps to it. (Once they touch it goes in
    // slower than the edge comes on, or it would be gone in a moment.)
    const free = (real(place.x) - ex) / r;
    const middle = inTo(free);
    const u = c01((1 - middle) / 2.1);
    if (u >= 1) return null;
    const x = ex + middle * r;
    // (Where it went in, it stays: it goes no farther along the edge.)
    const y = since >= 0 ? bodyAt(cycle, body, WIDTH.turn + massDate(X), true, null, true).y * s + down : place.y;
    const near = soft((2.6 - middle) / 1.6);
    darks.push({ x, y, r, k: body.lead, near, u, meal: 0 });
    const drawn = soft((DRAWS - middle) / (DRAWS - 1.4));
    const gone = 1 - soft(u * 1.15);
    // Its ring is drawn out towards the edge before it goes in, the side that is nearer first; it has no light left at the edge.
    // (And of what falls to a hole farther off, nothing is seen in the dark either.)
    const pull: Hole['pull'] = (dot) => {
      const e = real(dot.x) - ex;
      // (Too far from the edge to be moved: only what fell into the dark is gone. `still` says so.)
      if (drawn <= 0) return e > 4 * r || e + ex - (line.length === h ? line[Math.min(h - 1, Math.max(0, Math.floor(dot.y)))] : ex) > 0 ? 1 : 0;
      const g = drawn * softly((middle * r + 2.6 * r - e) / (5.2 * r));
      const drew = e - g * Math.max(0, e) * 0.62;
      dot.x = real(ex + drew);
      dot.y += (y - dot.y) * 0.3 * g;
      const row = Math.min(h - 1, Math.max(0, Math.floor(dot.y)));
      const over = drew + ex - (line.length === h ? line[row] : ex);
      return (1 - drawn + drawn * softly(over / (1.1 * r))) * gone * (over > 0 ? 1 : 0);
    };
    return { x: real(x), y, r, near, pull, still: drawn <= 0, shown: 1 };
  };
  const ask: HolesAsk = { ...given, near: false, w, h, f, s, flat: GREAT, ws: 0, hs: 0, cell: (x, y) => ({ x: real(x * s + at), y: y * s + down }), edge: held };
  const shown = shownNow(cycle, ask);
  // What has gone in: the dust where it did lies thicker for a while.
  const whole = cycle.holes.map((hole, k) => hole.mass0 + cycle.feeds[k].length * cycle.unit);
  const heaviest = Math.max(1, ...whole);
  const born = cycle.holes.map((hole) => hole.born);
  const [first, last] = [Math.min(...born), Math.max(...born)];
  const end = STILL_FROM - WIDTH.turn - 0.02 * minute;
  if (edge > 0.2) for (const body of bodiesOf(cycle, GREAT).bodies) {
    if (body.to <= f) continue;
    const X = farOf(cycle, body, f);
    const when = massDate(X);
    if (t < when || t - when > 3 * minute) continue;
    const { y: across, mass, grown } = bodyAt(cycle, body, WIDTH.turn + when, true, null, true);
    const y = across * s + down;
    const r = ask.disc(mass, grown);
    // (Since the last of it went in.)
    let [lo, hi] = [when, t];
    const deep = (at: number): boolean => ((fallen(X, at) - massEdge(at)) * s) / r <= -SLOWER * 0.97; // (A moment early: no picture without either.)
    if (!(r > 0) || !deep(t)) continue;
    for (let q = 0; q < 14; q += 1) {
      const mid = (lo + hi) / 2;
      if (deep(mid)) hi = mid;
      else lo = mid;
    }
    const gone = (t - hi) / minute;
    const heavy = Math.min(1, Math.sqrt(body.holes.reduce((sum, k) => sum + whole[k], 0) / heaviest));
    const early = 1 - (born[body.lead] - first) / Math.max(1e-6, last - first);
    const stays = Math.min(GREAT_DARK.stays + GREAT_DARK.longer * heavy, (end - hi) / minute);
    const half = (GREAT_DARK.short + (GREAT_DARK.long - GREAT_DARK.short) * early ** 1.5) * s;
    if (gone < stays && y > -half * 2 && y < h + half * 2) marks.push({ y, r, k: body.id, gone, stays, half, grains: Math.round(GREAT_DARK.grains * heavy * heavy * (zoom > 1 ? 1.5 : 1)) + 4, swell: 0.403 * r * (1 - soft(gone / 0.3)) });
  }
  return { ask, shown, bents: behindsOf(ask, shown), darks, marks };
}

let line = new Float32Array(0);
/** The dark's edge in every row of the picture (`ex`, and bulging). */
export function layLine(h: number, ex: number, there: boolean, darks: readonly Dark[], marks: readonly Mark[]): Float32Array {
  if (line.length !== h) line = new Float32Array(h);
  for (let y = 0; y < h; y += 1) {
    let v = 0;
    if (there) {
      // It bulges towards a hole that is near, about as wide as the hole; where one has just gone in it is a moment coming back.
      for (const d of darks) if (d.near > 0) {
        const q = (y + 0.5 - d.y) / (d.r * 1.15);
        const sink = d.u > 0.5 ? 1 - soft((d.u - 0.5) * 2) * 0.35 : 1;
        v = Math.max(v, 0.62 * d.r * d.near * sink * Math.exp(-q * q));
      }
      for (const m of marks) if (m.swell > 0) v = Math.max(v, m.swell * Math.exp(-(((y + 0.5 - m.y) / (m.r * 1.2)) ** 2)));
    }
    line[y] = ex + v;
  }
  return line;
}
/** What the holes do to the light behind them, the holes, what they eat, and the dark: none of it has a line. */
function drawHoles(pixels: Uint32Array, w: number, h: number, now: Now, cycle: Cycle & HolePlaces, rails: RailState, ask: MassAsk, inks: Inks, zoom: number, lay: Lay, ones: Ones | null = null): void {
  const { darks, marks } = ones ?? darksOf(cycle, now, w, h, rails.holeX, rails.holeY, ask, zoom);
  const ex = now.edge * now.s + now.at;
  const there = now.edge > 0.02 && ex > -Math.max(8, ...darks.map((d) => d.r * 1.3));
  layLine(h, ex, there, darks, marks);
  // What stands AT a hole is hidden by it; only what stands behind is bent. So its place is emptied first, and no ray that comes close by its middle finds anything there.
  const across = (d: Dark): number => (now.side === 1 ? d.x : w - d.x);
  const bends = darks.filter((d) => d.u < 0.5 && d.r >= 1);
  if (ones !== null) {
    for (const one of ones.shown) for (const d of one.discs) clear(d.x, d.y, d.r + 0.7, (i) => (pixels[i] = 0));
    // (Going into the dark, it bends less and less that is its own.)
    const bend = ones.shown.map((one) => (one.near > 0 ? { ...one, lenses: one.lenses.map((l) => ({ ...l, r: l.r * (1 - 0.8 * one.near) })) } : one));
    bendRound(pixels, ones.ask, bend);
    layBehinds(pixels, ones.ask, ones.bents);
  } else if (GREAT_DARK.bend > 0) {
    for (const d of bends) round(d, d.r + 0.7, (i) => (pixels[i] = 0));
    bends.sort((a, b) => a.r - b.r);
    for (const d of bends) bendSky(pixels, w, h, across(d), d.y, d.r * GREAT_DARK.bend * (1 - 2 * d.u), Math.max(1, (d.r * GREAT_DARK.bend) / 64));
  }
  // The dark, the holes, and the neck between them: black, and nothing round it.
  if (ones === null) for (const d of darks) if (d.near === 0) round(d, d.r, (i) => (pixels[i] = BLACK));
  if (there) for (let y = 0; y < h; y += 1) {
    const row = darks.filter((d) => d.near > 0 && Math.abs(y + 0.5 - d.y) < d.r * 2.2 + 8);
    const to = Math.min(w, Math.ceil(Math.max(line[y], ...row.map((d) => d.x + d.r)) + 1));
    // (Up to its edge it is all black; beyond, only a hole near by reaches into the picture.)
    const dark = Math.max(0, Math.min(w, Math.floor(line[y] + 0.5)));
    pixels.fill(BLACK, y * w + (now.side === 1 ? 0 : w - dark), y * w + (now.side === 1 ? dark : w));
    if (row.length > 0) for (let x = dark; x < to; x += 1) {
      let all = x + 0.5 - line[y];
      if (all > 0) for (const d of row) all = joined(all, Math.hypot(x + 0.5 - d.x, y + 0.5 - d.y) - d.r, Math.max(2, d.r * 0.9 * d.near));
      if (all <= 0) lay(x, y, BLACK);
    }
  }
  if (ones !== null) drawBodies(pixels, cycle, ones.ask, ones.shown);
  else if (GREAT_DARK.glow > 0) for (const d of darks) if (d.meal > 0) eats(d);

  // The records: pale dust where a hole went in, fewer and fewer of its grains left.
  const px = zoom > 1 ? 2 : 1;
  for (const m of marks) for (let q = 0; q < m.grains; q += 1) {
    const own = luck(q, m.k, 61);
    const age = m.gone / (m.stays * (0.35 + 0.65 * own));
    if (age >= 1) continue;
    // (Thickest at the spot itself: two throws together.)
    const y = Math.round(m.y + m.half * (luck(q, m.k, 62) + luck(q, m.k, 63) - 1));
    if (y < 0 || y >= h) continue;
    const x = Math.floor(line[y] + 1 + 0.1 * now.s * luck(q, m.k, 64) * luck(q, m.k, 65) * luck(q, m.k, 66));
    // (None on a hole that stands there, nor in the dark.)
    if (x < 0 || x >= w || pixels[y * w + (now.side === 1 ? x : w - 1 - x)] === BLACK) continue;
    // (ONE BLACK HOLE: the faintest nearest to the edge, and none goes at once.)
    const seen = ones === null ? 0.95 : (0.25 + 0.7 * soft((x - line[y]) / (0.05 * now.s))) * soft((1 - age) * 4) * soft(m.gone / 0.06);
    for (let e = 0; e < px * px; e += 1) lay(x + (e % px), y + Math.floor(e / px), inks.place, seen);
  }

  /** `put` at every cell within `r` of a hole's middle. */
  function round(d: Dark, r: number, put: (i: number) => void): void {
    clear(across(d), d.y, r, put);
  }
  function clear(cx: number, cy: number, r: number, put: (i: number) => void): void {
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, cy + r); y += 1) {
      const half = Math.sqrt(Math.max(0, r * r - (y + 0.5 - cy) ** 2));
      for (let x = Math.max(0, Math.ceil(cx - half - 0.5)); x + 0.5 <= cx + half && x < w; x += 1) put(y * w + x);
    }
  }
  /** What a hole eats glows as it winds in: a tilted ring, its far half bent up over the hole, brighter on the side that comes towards us. Fine dots, none where it is thin. */
  function eats(d: Dark): void {
    const tilt = tiltOfHole(cycle.holes[d.k].id);
    const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)];
    // (Gone in, it eats nothing more.)
    const strong = d.meal * GREAT_DARK.glow * (1 - d.near ** 2) * (1 - soft(d.u * 2));
    if (!(strong > 0.02)) return;
    const meal = ask.meal(d.k);
    const reach = d.r * MEAL.outer;
    for (let y = Math.max(0, Math.floor(d.y - reach)); y <= Math.min(h - 1, d.y + reach); y += 1) for (let x = Math.max(0, Math.floor(d.x - reach)); x <= Math.min(w - 1, d.x + reach); x += 1) {
      if (there && x + 0.5 < line[y]) continue;
      const [dx, dy] = [x + 0.5 - d.x, y + 0.5 - d.y];
      const u = (dx * cos + dy * sin) / d.r;
      const v = (dy * cos - dx * sin) / d.r;
      const rho = Math.sqrt(u * u + (v / (v > 0 ? MEAL.flat : MEAL.far)) ** 2);
      if (rho < MEAL.inner || rho > MEAL.outer) continue;
      const out = (rho - MEAL.inner) / (MEAL.outer - MEAL.inner);
      const towards = 0.5 + (0.5 * u) / rho;
      const bright = strong * (0.6 * (1 - out) ** 2.6 * (0.22 + 0.78 * towards * towards) + 0.5 * Math.max(0, 1 - out * 6) * towards ** 4);
      if (bright <= 0.42 * luck(Math.round(dx) + 4096, Math.round(dy) + 4096, d.k)) continue;
      lay(x, y, mix(mix(inks.dull, inks.heat[Math.round(64 * c01(0.3 + 0.75 * bright))], c01(0.35 + bright)), meal, 0.2), c01(0.45 + bright));
    }
  }
}
const BLACK = pixel(0, 0, 0);
