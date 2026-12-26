import { bendSky } from '../starfieldplus/lensing';
import { dye, mix, pixel, type Palette } from '../engine';
import { WIDTH } from './cosmology';
import { ease, STILL_FROM } from './cycle';
import { BY_HOLE, DRAWN, fallen, MASS, massDate, massFar } from './drawing-in';
import { dotsBy, dustBy, type DustAsk } from './mass-dust';
import { toneOf } from './mass-dust-hand';
<<<<<<< HEAD
import { copiesIn, fallsNow, fallsTo, gatherBand, lasts, layBand, layFalls, planBand, rowsOf, stepsNow, THINS, turnFalls } from './mass-band';
=======
>>>>>>> origin/main
import { askDust, dustFree, dustMoment, dustReady } from './mass-dust-helper';
import { markOf } from './mass-rings-hand';
import { askRings, ringsFree, ringsMoment, ringsReady, type RingsReady } from './mass-rings-helper';
import { tiltOfHole } from './hole-look';
<<<<<<< HEAD
import { SEEING } from '../seeing/layers';
import { HEATED, ONE_HOLE } from './one-hole';
import { dropFabric, looseLeft, readWeave, weaveOn, weaving, type Make } from './mass-weave';
import { forgetHole } from './one-hole-fast';
import { heatsOf } from './ring-inks';
=======
import { HEATED, ONE_HOLE } from './one-hole';
>>>>>>> origin/main
import { addBehind, bendRound, drawBodies, fallingAt, isBehind, layBehinds, type HolesAsk } from './one-hole-map';
import { BAND_OUT, GREAT_DARK, COPIES, c01, soft, luck, slide, nowOf, through, onesOf, layLineOf, line, type MassView, type Now, type Dark, type Mark, type Ones } from './mass-holes';
import { H, LAST_SWALLOW, W, type Cycle, type CycleOptions, type HolePlaces, type RailState } from './rails';

<<<<<<< HEAD
export { bandSeen, flareOf } from './mass-band';
=======
>>>>>>> origin/main
export { BAND_OUT, darkGrown, GREAT, GREAT_DARK, greatDark, greatDisc, layLine, nowOf, onesOf, type MassView, type Now, type Ones } from './mass-holes';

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
/** The glow of a meal: a flat ring, tilted (`flat`; its far half, bent up over the hole, `far`), from `inner` to `outer` discs; how much of a meal (in galaxies' worth in 45 seconds, 0 to 1) begins to show and shows whole. */
const MEAL = { flat: 0.5, far: 0.74, inner: 1.42, outer: 2.9, from: 0.35, full: 1 };
<<<<<<< HEAD
=======
/** The far end of everything is no line: over this much of it (widths of the map at the turn) fewer and fewer are there. */
const THINS = 0.25;
/** Whether thing `i` of row `row` is still there so far off. */
const lasts = (X: number, i: number, row: number): boolean => X <= MASS.end - THINS || X <= MASS.end - THINS * luck(i, row, 33);
>>>>>>> origin/main
/** The first minutes: the picture of before gives way to this one, cell by cell. */
export const COMES = 0.7;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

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

/** What the map's own drawing says of its galaxies: the ink of each now, and where one in a meeting is drawn (cells off its own place), or null; `own`: the map's own galaxies out of the band are drawn by the web itself (a view near enough for their shapes). */
export type MassAsk = { ink: (i: number) => number; off: (i: number) => { x: number; y: number } | null; one: (i: number) => boolean; disc: (k: number, mass: number) => number; meal: (k: number) => number; own: boolean;
  /** ONE BLACK HOLE (`one-hole-map.ts`), when it is on. */
  holes?: HolesAsk | null;
  /** For the helper that works the rings out: how the cycle was made, and what a hole's disc goes by (`greatDisc`). */
<<<<<<< HEAD
  helped?: { made: CycleOptions; cells: number; apart: number };
  /** In the first moments (`COMES`): how far the new dust has come (0 to 1), when a cell's turn is (0 to 1), and the live map's own haze laid round what is lit. */
  comes?: { come: number; turn: (x: number, y: number) => number; haze: (into: Uint32Array) => void };
  /** Near by: how much of the dust is the map's own threads (`mass-weave.ts`), how they are made, and when a cell's turn is. */
  weave?: { share: number; make: Make; turn: (x: number, y: number) => number };
  /** Before the turn, for nobody to see. `ask`: only the helpers are asked for the first pictures after it. `galaxies`, `holes`: these are practised, so that the code is warm by then (the dust needs none: a kernel makes it). */
  soon?: 'ask' | 'galaxies' | 'holes' };
=======
  helped?: { made: CycleOptions; cells: number; apart: number } };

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
>>>>>>> origin/main

/* ---------------------------------------------------------------- the dust */

/** `own`: the layer was made here, and not long ago (not by the helper). `shown`: the moment it is of. */
type Dust = { own: boolean; key: string; f: number; goes: number; shown: number; part: number; parts: number; sum: Float32Array; layer: Uint32Array };
const DUSTS = new WeakMap<Cycle, Dust>();
/** What is asked of the kernel for the dust at `now` (its falls are in `falls`): but for which of the grains. */
function askOf(cycle: Cycle, rails: RailState, now: Now, w: number, h: number, rows: number): Omit<DustAsk, 'part' | 'parts'> {
  return {
<<<<<<< HEAD
    n: cycle.goo.n, rows, right: now.side === 1, w, h, x: rails.gooX, y: rails.gooY, in: rails.gooIn, by: cycle.gooBy, hole: BY_HOLE, falls: fallsNow(),
    num: [now.s, now.at, now.down, now.shell, now.edge, now.wide, H, W, MASS.far - 0.5, COPIES.from, MASS.end, THINS, stepsNow(), COPIES.up, COPIES.down, 0, ...copiesIn(now, w, h, 0, 0)],
=======
    n: cycle.goo.n, rows, right: now.side === 1, w, h, x: rails.gooX, y: rails.gooY, in: rails.gooIn, by: cycle.gooBy, hole: BY_HOLE, falls,
    num: [now.s, now.at, now.down, now.shell, now.edge, now.wide, H, W, MASS.far - 0.5, COPIES.from, MASS.end, THINS, perStep, COPIES.up, COPIES.down, 0, ...copiesIn(now, w, h, 0, 0)],
>>>>>>> origin/main
  };
}
/** The dust's five tones in every column of the picture: redder near the edge. */
function tonesOf(now: Now, w: number, inks: Inks): Uint32Array {
  const tones = new Uint32Array(w * 5);
<<<<<<< HEAD
  if (inks.tones !== undefined) {
    for (let x = 0; x < w; x += 1) for (let tone = 1; tone <= 4; tone += 1) tones[x * 5 + tone] = inks.tones[tone - 1];
    return tones;
  }
=======
>>>>>>> origin/main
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
/** So much of a picture's step may it be ahead of the picture: the next one, made here, would else step back. (What is asked for is the shorter of the last two steps on: after a picture that took long the next is as ever.) */
const AHEAD = 0.5;
<<<<<<< HEAD
/** The rings go round fast: so much of a step may they be beside the picture's moment, either way. (Asked for two pictures ahead: when a picture falls out, the one after it is there, and of just that moment.) */
const BESIDE = 0.2;
/** The band is many galaxies close together, some just in it, some just not yet: beside the picture's moment by no more than this much of a step. (A clock that counts whole milliseconds is off by half as much.) */
const BAND_BESIDE = 0.1;
/**
 * The dust of the map and its copies, counted a cell each, then dots of its blue in four tones: a share of the grains a picture while time creeps, all of them after a jump. Where time goes quicker than that, a helper thread makes the
 * next picture's while this one is drawn (`mass-dust-helper.ts`; `nowAt`: the law at another moment; `alone`: it is not to be asked); what is not ready is made here.
 */
export function dustOf(cycle: Cycle, rails: RailState, now: Now, w: number, h: number, rows: number, inks: Inks, whole: boolean, nowAt: (f: number) => Now, alone = false, askOnly = false): Uint32Array {
=======
/**
 * The dust of the map and its copies, counted a cell each, then dots of its blue in four tones: a share of the grains a picture while time creeps, all of them after a jump. Where time goes quicker than that, a helper thread makes the
 * next picture's while this one is drawn (`mass-dust-helper.ts`; `nowAt`: the law at another moment); what is not ready is made here.
 */
function dustOf(cycle: Cycle, rails: RailState, now: Now, w: number, h: number, rows: number, inks: Inks, whole: boolean, nowAt: (f: number) => Now): Uint32Array {
>>>>>>> origin/main
  let dust = DUSTS.get(cycle);
  if (dust === undefined || dust.sum.length !== w * h) DUSTS.set(cycle, (dust = { own: false, key: '', f: -1, goes: 0, shown: -1, part: 0, parts: 1, sum: new Float32Array(w * h), layer: new Uint32Array(w * h) }));
  const key = `${inks.key} ${now.s} ${now.down}`;
  const { goo } = cycle;
  // (No more parts than leave the grains within a cell of where they are.)
  const far = 60 * 0.6 * now.s;
  const goes = now.f - dust.f;
  const creep = goes * far;
  const jumped = whole || dust.key !== key || !(creep >= 0) || creep > 8;
  if (jumped) Object.assign(dust, { key, shown: -1, part: 0, parts: 1 });
  else if (dust.part === 0) dust.parts = Math.max(1, Math.min(8, Math.floor(1 / Math.max(1e-3, creep))));
  const step = Math.min(goes, dust.goes > 0 ? dust.goes : goes);
  Object.assign(dust, { f: now.f, goes });
  const full = (5 * goo.n) / (H * now.s * now.s);
<<<<<<< HEAD
  if (!alone && !jumped && dust.parts <= HELPED && creep > 0) {
    const ready = dustReady(dust, key, now.f, NEAR_ENOUGH / far, AHEAD * goes, dust.shown);
    const moment = dustMoment();
    const next = now.f + step;
    if (next > WIDTH.turn && next < STILL_FROM && dustFree()) {
      const then = nowAt(next);
      turnFalls();
      layFalls(then.t);
      askDust(dust, key, next, askOf(cycle, rails, then, w, h, rowsOf(then, h)), full, tonesOf(then, w, inks), BAYER);
      turnFalls();
=======
  if (!jumped && dust.parts <= HELPED && creep > 0) {
    const ready = dustReady(dust, key, now.f, NEAR_ENOUGH / far, AHEAD * goes, dust.shown);
    const moment = dustMoment();
    const next = now.f + step;
    if (next < STILL_FROM && dustFree()) {
      const then = nowAt(next);
      [falls, fallsNext] = [fallsNext, falls];
      layFalls(then.t);
      askDust(dust, key, next, askOf(cycle, rails, then, w, h, rowsOf(then, h)), full, tonesOf(then, w, inks), BAYER);
      [falls, fallsNext] = [fallsNext, falls];
>>>>>>> origin/main
    }
    if (ready !== null) {
      Object.assign(dust, { own: false, shown: moment, part: 0 });
      return ready;
    }
  }
<<<<<<< HEAD
  if (askOnly) return dust.layer;
=======
>>>>>>> origin/main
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
  dust.shown = now.f;
  const { layer } = dust;
  const tones = tonesOf(now, w, inks);
  if (dotsBy(dust, w, h, full, tones, BAYER, (v, step) => toneOf(v, step, full), layer)) return layer;
  for (let i = 0, y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
    const v = sum[i];
    layer[i] = v <= 0 ? 0 : tones[x * 5 + Math.floor(Math.min(1, v / full) * 4 + BAYER[((y & 3) << 2) + (x & 3)])];
  }
  return layer;
}

/** The moment the dust in the picture last drawn was of: for the check. */
export const dustSeen = (cycle: Cycle): number => DUSTS.get(cycle)?.shown ?? -1;

/* ---------------------------------------------------------------- its inks */

<<<<<<< HEAD
/** (`place` 0: that light is not seen in this view at all.) */
type Inks = { key: string; layer: typeof SEEING.layer; of: Palette; ground: number; dust: number; deep: number; red: number; dull: number; place: number; heat: Uint32Array;
  /** The dust's four tones as they are to be, the same all over (WEIGHT). */
  tones?: readonly number[] };
=======
type Inks = { key: string; of: Palette; ground: number; dust: number; deep: number; red: number; dull: number; place: number; heat: Uint32Array };
>>>>>>> origin/main
let inksKept: Inks | null = null;
/** The run of heat: ember, rust, amber, gold, near white. */
const HEATS: readonly (readonly [number, number, number, number])[] = [[0, 92, 26, 40], [0.3, 196, 74, 34], [0.55, 246, 146, 40], [0.8, 255, 204, 84], [1, 255, 244, 206]];
function inksOf(palette: Palette, ground: number): Inks {
<<<<<<< HEAD
  const { layer } = SEEING;
  if (inksKept !== null && inksKept.of === palette && inksKept.ground === ground && inksKept.layer === layer) return inksKept;
=======
  if (inksKept !== null && inksKept.of === palette && inksKept.ground === ground) return inksKept;
>>>>>>> origin/main
  const heat = new Uint32Array(65);
  for (let n = 0; n <= 64; n += 1) {
    const v = n / 64;
    let k = 0;
    while (k < HEATS.length - 2 && v > HEATS[k + 1][0]) k += 1;
    const [a, b] = [HEATS[k], HEATS[k + 1]];
    heat[n] = mix(pixel(a[1], a[2], a[3]), pixel(b[1], b[2], b[3]), (v - a[0]) / (b[0] - a[0]));
  }
  const ink = (name: Parameters<typeof dye>[1]): number => dye(palette, name);
<<<<<<< HEAD
  if (layer === 'heat' || layer === 'gases') {
    // (FOUR WAYS OF SEEING. The dust as the map's is dyed there, `darkmatter.ts`. In the band light is stretched: in HEAT it cools down its run and is gone before its last pale dots; and no filter of GASES lets that through either.)
    const run = heatsOf(layer, palette);
    const [bright, dark] = layer === 'heat' ? [ink('light-red'), ink('deep-red')] : [ink('daffodil'), ink('sepia-ink')];
    inksKept = { key: `${layer} ${ground} ${bright} ${dark} `, layer, of: palette, ground, heat: run, dust: mix(bright, dark, 0.5), deep: dark, red: run[8], dull: mix(ground, run[0], 0.45), place: 0 };
    return inksKept;
  }
  inksKept = {
    key: `${ground} ${ink('royal-blue')} ${ink('orchid')} `, layer, of: palette, ground, heat,
=======
  inksKept = {
    key: `${ground} ${ink('royal-blue')} ${ink('orchid')} `, of: palette, ground, heat,
>>>>>>> origin/main
    dust: mix(ink('royal-blue'), ink('orchid'), 0.25), deep: ink('deep-red'),
    red: pixel(176, 18, 34), dull: pixel(122, 84, 84), place: pixel(190, 208, 255),
  };
  return inksKept;
}

/* ---------------------------------------------------------------- the picture */

<<<<<<< HEAD
=======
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

>>>>>>> origin/main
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

<<<<<<< HEAD
  // (Before anything is drawn: the helper then has the whole of this picture's time.)
  if (ask.soon === 'ask') {
    if (ask.holes != null && ONE_HOLE.on) ringsAhead(cycle, now, w, h, view, ask, zoom, ground);
    dustOf(cycle, rails, now, w, h, rows, inks, false, (at2) => nowOf(cycle, at2, w, view), false, true);
    return;
  }
  const practises = ask.soon !== undefined;
  const rings = ask.holes != null && ONE_HOLE.on && !still ? ringsAhead(cycle, now, w, h, view, ask, zoom, ground) : null;

  // The dust, under everything.
  if (practises && noDust.length !== w * h) noDust = new Uint32Array(w * h);
  const dust = practises ? noDust : dustOf(cycle, rails, now, w, h, rows, inks, still, (at2) => nowOf(cycle, at2, w, view));
  const { comes, weave } = ask;
  const under = comes !== undefined || weave !== undefined;
  if (under) pixels.fill(0);
  else if (side === 1) pixels.set(dust);
=======
  // The dust, under everything.
  const dust = dustOf(cycle, rails, now, w, h, rows, inks, still, (at2) => nowOf(cycle, at2, w, view));
  if (side === 1) pixels.set(dust);
>>>>>>> origin/main
  else for (let y = 0; y < h; y += 1) for (let x = 0, i = y * w, j = i + w - 1; x < w; x += 1) pixels[j - x] = dust[i + x];
  before?.();

  // ONE BLACK HOLE: the holes as they are now; what falls into them, and what stands behind them, is drawn with them.
<<<<<<< HEAD
  const ones = ask.holes != null && ONE_HOLE.on ? onesOf(cycle, now, w, h, comes === undefined ? ask.holes : { ...ask.holes, come: comes.come }, zoom) : null;
  const falling = ones !== null ? fallingAt(cycle, f) : null;

  // The galaxies: those the band has not come near as the web has them; the band by itself (`mass-band.ts`), as the helper has worked it out, or here.
  let [last, ink] = [-1, 0];
  const rest = (i: number, x: number, y: number, a: number, b: number): void => {
    if (i !== last) [last, ink] = [i, ask.ink(i)];
    if (ones !== null && isBehind(ones.bents, side === 1 ? a : w - 1 - a, b)) return addBehind(ones.bents, side === 1 ? x : w - x, y, ink);
    pixels[cell(a, b)] = ink;
  };
  let plan = rings?.band ?? null;
  const aside = ask.soon !== 'holes' && gatherBand(cycle, rails, now, w, h, rows, ask, falling, plan === null, rest);
  // (One in a meeting is drawn off its own place, and stands in it: the helper knows nothing of that. On the whole map they all lie on it.)
  if (aside && plan !== null) {
    plan = null;
    gatherBand(cycle, rails, now, w, h, rows, ask, falling, true, null);
  }
  if (ask.soon !== 'holes') layBand(plan ?? planBand(cycle, rails.friction, now, w, h, zoom), zoom, inks, ask.ink, lay);
  if (ask.soon === 'galaxies') return;
  // (Everything else stands where it stood on the live map; only the dust is another, and the old haze gives way to it cell by cell. That lies round what is lit and keeps clear of it: so it comes after the galaxies.)
  if (comes !== undefined) {
    const { come, turn, haze } = comes;
    // (It creeps: laid anew every twentieth of a second of the universe's time, the same steps for everybody, and as it was in between; at once on another view.)
    const step = Math.floor(f * (ask.holes?.minutes ?? 60) * 60 * HAZE.each);
    const key = [step, w, h, view.s, view.ox, view.oy, inks.key].join(' ');
    if (hazes.length !== w * h) hazes = new Uint32Array(w * h);
    if (HAZE.of !== cycle || HAZE.key !== key) {
      Object.assign(HAZE, { of: cycle, key });
      hazes.set(pixels.subarray(0, w * h));
      haze(hazes);
      onlyHaze(hazes, pixels, w * h);
    }
    if (weave === undefined) shareOut(pixels, w, h, side, hazes, dust, come, turn);
  }
  if (weave !== undefined) {
    const there = weaveOn(cycle, weave.make, view.s, view.ox, view.oy, w, h);
    layWoven(pixels, w, h, side, there || !weaving() ? readWeave(cycle, rails, now, w, h, inks.deep) : null, dust, comes === undefined ? null : hazes, comes?.come ?? 1, weave.share, looseLeft(f, weave.share), weave.turn);
  }
  drawHoles(pixels, w, h, now, cycle, rails, ask, inks, zoom, lay, ones, rings);
  if (comes !== undefined) goesRound(pixels, w, h, view, comes);
=======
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
  const rings = ones !== null && !still ? ringsAhead(cycle, now, w, h, view, ask, zoom, ground) : null;
  drawHoles(pixels, w, h, now, cycle, rails, ask, inks, zoom, lay, ones, rings);
>>>>>>> origin/main

  // The end: the last of the dust goes, and at POINT B there is nothing.
  if (f > LAST_SWALLOW) {
    const gone = ease((f - LAST_SWALLOW) / (STILL_FROM - LAST_SWALLOW));
    for (let i = 0; i < w * h; i += 1) if (pixels[i] !== 0) pixels[i] = mix(pixels[i], ground, gone);
  }
}

<<<<<<< HEAD
let hazes = new Uint32Array(0);
let noDust = new Uint32Array(0);
/** Of `haze` only what is not lit in `pixels`. (By itself, as is the next: in a large function such a loop stays slow.) */
function onlyHaze(haze: Uint32Array, pixels: Uint32Array, n: number): void {
  for (let i = 0; i < n; i += 1) if (pixels[i] !== 0) haze[i] = 0;
}
let matter = new Uint8Array(0);
/** The threads into every empty cell that keeps clear of what is lit (a cell beside it stays dark, as on the live map), `share` of them, cell by cell; and in the others the loose dust, `loose` of it (or, until its turn, the old haze). */
function layWoven(pixels: Uint32Array, w: number, h: number, side: 1 | -1, woven: Uint32Array | null, dust: Uint32Array, haze: Uint32Array | null, come: number, share: number, loose: number, turn: (x: number, y: number) => number): void {
  turnsOf(w, h, turn);
  if (matter.length !== w * h) matter = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i += 1) matter[i] = pixels[i] === 0 ? 0 : 1;
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const i = row + x;
      if (matter[i] === 1) continue;
      const at = turns[i];
      const thread = woven === null ? 0 : woven[i];
      if (thread !== 0 && at < share && !((x > 0 && matter[i - 1] === 1) || (x < w - 1 && matter[i + 1] === 1) || (y > 0 && matter[i - w] === 1) || (y < h - 1 && matter[i + w] === 1))) pixels[i] = thread;
      else if (at >= 1 - loose) pixels[i] = haze !== null && at >= come ? haze[i] : dust[row + (side === 1 ? x : w - 1 - x)];
    }
  }
}
/** Every empty cell has the old haze until its turn, and from then on the new dust. */
let turns = new Float32Array(0);
let turnsFor = '';
/** When each cell's turn is never changes: once for a window. */
function turnsOf(w: number, h: number, turn: (x: number, y: number) => number): void {
  if (turnsFor === `${w} ${h}`) return;
  turnsFor = `${w} ${h}`;
  turns = new Float32Array(w * h);
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) turns[y * w + x] = turn(x, y);
}
function shareOut(pixels: Uint32Array, w: number, h: number, side: 1 | -1, haze: Uint32Array, dust: Uint32Array, come: number, turn: (x: number, y: number) => number): void {
  turnsOf(w, h, turn);
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      if (pixels[row + x] !== 0) continue;
      const old = haze[row + x];
      const fresh = dust[row + (side === 1 ? x : w - 1 - x)];
      if (old === fresh) pixels[row + x] = old;
      else pixels[row + x] = turns[row + x] >= come ? old : fresh;
    }
  }
}
/** (So many steps a second.) */
const HAZE = { each: 20, of: null as Cycle | null, key: '' };
/**
 * Beside the map, above it and below, the live map went round: there it was seen again, just as it is. Drawn out, its copies there stand elsewhere (`slide`). In the first moments those cells give way too, one by one: until its turn each
 * shows what the map itself has at that place. (Where that is not on the picture, near by, the new one is there at once.)
 */
function goesRound(pixels: Uint32Array, w: number, h: number, { s, ox, oy }: MassView, { come, turn }: NonNullable<MassAsk['comes']>): void {
  const [ws, hs] = [Math.round(W * s), Math.round(H * s)];
  const [x0, y0] = [Math.round(-ox), Math.round(-oy)];
  for (let y = 0; y < h; y += 1) {
    const v = y - y0 - hs * Math.floor((y - y0) / hs) + y0;
    if (v < 0 || v >= h) continue;
    for (let x = 0; x < w; x += 1) {
      // (On the map itself there is nothing to do.)
      if (v === y && x >= x0 && x < x0 + ws) {
        x = x0 + ws - 1;
        continue;
      }
      const u = x - x0 - ws * Math.floor((x - x0) / ws) + x0;
      if (u >= 0 && u < w && turn(x, y) >= come) pixels[y * w + x] = pixels[v * w + u];
    }
  }
}

/** Somebody comes in the middle of the ending: the files that start its helpers are fetched at once, or they would be there some pictures too late to be asked in the first. */
export function fetchHelpers(): void {
  ringsFree();
  dustFree();
}

/** Another universe has begun: nothing of the old one is kept here. */
export function letGoOfOld(): void {
  Object.assign(RINGS, { of: null, f: -1, steps: [], key: '', shown: -1, asked: -1, woken: null });
  Object.assign(HAZE, { of: null, key: '' });
  forgetHole();
  dropFabric();
}

/** The rings of the picture before, by its moment and its look: from what the next one's is told; and the moment they were of (`shown`). */
const RINGS = { of: null as Cycle | null, f: -1, steps: [] as number[], key: '', shown: -1, asked: -1, woken: null as Cycle | null };
=======
/** The rings of the picture before, by its moment and its look: from what the next one's is told; and the moment they were of (`shown`). */
const RINGS = { of: null as Cycle | null, f: -1, goes: 0, key: '', shown: -1 };
>>>>>>> origin/main
/**
 * The rings of this picture as the second helper thread made them while the last one was drawn (`mass-rings-helper.ts`), or null: then they are worked out here. And the next picture's are asked for. Only of the whole map, where every
 * galaxy is as big as the others (near by they have shapes of their own), and while time goes on evenly.
 */
function ringsAhead(cycle: Cycle & HolePlaces, now: Now, w: number, h: number, view: MassView, ask: MassAsk, zoom: number, ground: number): RingsReady | null {
  if (ask.own || ask.holes == null || ask.helped === undefined) return null;
  const { holes, helped } = ask;
  const key = [w, h, view.s, view.ox, view.oy, ground, zoom, helped.cells, helped.apart, HEATED.now.join()].join(' ');
  const goes = RINGS.of === cycle && RINGS.key === key ? now.f - RINGS.f : 0;
  const { shown } = RINGS;
<<<<<<< HEAD
  const asked = goes > 0 ? RINGS.asked : -1;
  const steps = goes > 0 ? [...RINGS.steps.slice(-4), goes] : [];
  Object.assign(RINGS, { of: cycle, f: now.f, steps, key, shown: now.f, asked });
  const far = 60 * 0.6 * now.s;
  const what = (f: number): Parameters<typeof askRings>[2] => {
    const one: number[] = [];
    for (let i = 0; i < cycle.matter.n; i += 1) if (holes.one(i)) one.push(i);
    return {
      u: cycle.u, n: cycle.n, made: helped.made, laws: { mass: { ...MASS }, drawn: { ...DRAWN } }, mark: markOf(cycle), f, w, h, view, zoom, minutes: holes.minutes, ground, cells: helped.cells, apart: helped.apart,
      size: holes.size(0), one: Int32Array.from(one), heats: HEATED.now,
    };
  };
  // (Its first answer takes long: it makes the whole cycle, and finds out who meets whom. So it is asked at once, whatever for: that one is thrown away.)
  if (RINGS.woken !== cycle && ringsFree()) {
    RINGS.woken = cycle;
    askRings(cycle, '', what(Math.max(now.f, WIDTH.turn + 1e-5)));
  }
  if (!(goes > 0) || goes * far > 4) return null;
  // (How far time goes in a picture: the middle of the last five, so that one long picture changes nothing.)
  const step = [...steps].sort((a, b) => a - b)[(steps.length - 1) >> 1];
  // (The next picture's and the one after it, each once: that one has a whole picture's time.)
  for (let k = asked > now.f + step * 0.5 ? 2 : 1; k <= 2 && ringsFree(); k += 1) {
    const next = now.f + step * k;
    if (next >= LAST_SWALLOW || next <= WIDTH.turn || next < asked + step * 0.5) continue;
    RINGS.asked = next;
    askRings(cycle, key, what(next));
  }
  const ready = ringsReady(cycle, key, now.f, BESIDE * step, BESIDE * step, shown);
  if (ready === null) return null;
  RINGS.shown = ringsMoment();
  return Math.abs(RINGS.shown - now.f) <= BAND_BESIDE * step ? ready : Object.assign((id: number) => ready(id), { band: null });
=======
  const step = Math.min(goes, RINGS.goes > 0 ? RINGS.goes : goes);
  Object.assign(RINGS, { of: cycle, f: now.f, goes, key, shown: now.f });
  const far = 60 * 0.6 * now.s;
  if (!(goes > 0) || goes * far > 4) return null;
  const next = now.f + step;
  if (next < LAST_SWALLOW && ringsFree()) {
    const one: number[] = [];
    for (let i = 0; i < cycle.matter.n; i += 1) if (holes.one(i)) one.push(i);
    askRings(cycle, key, {
      u: cycle.u, n: cycle.n, made: helped.made, laws: { mass: { ...MASS }, drawn: { ...DRAWN } }, mark: markOf(cycle), f: next, w, h, view, zoom, minutes: holes.minutes, ground, cells: helped.cells, apart: helped.apart,
      size: holes.size(0), one: Int32Array.from(one), heats: HEATED.now,
    });
  }
  const ready = ringsReady(cycle, key, now.f, NEAR_ENOUGH / far, AHEAD * goes, shown);
  if (ready !== null) RINGS.shown = ringsMoment();
  return ready;
>>>>>>> origin/main
}

type Lay = (x: number, y: number, ink: number, a?: number) => void;

<<<<<<< HEAD

=======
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
/**
 * Once it reddens a galaxy comes loose, and a few stray from their place across the fall, most of them hardly at all: so many cells at the most (in the whole view, nearer by). They are back by the time only a pale dot is left, which is its own place.
 * Without it the band has a ruled edge wherever a hole has long ago emptied its own part of the map beside it.
 */
const STRAYS = { whole: 13, near: 22 };
function straysOf(i: number, s: number, big: boolean): number {
  const v = 2 * luck(i, 43) - 1;
  const v2 = v * v;
  return v * v2 * v2 * (big ? STRAYS.near : STRAYS.whole) * soft((s - BAND_OUT.red + 0.08) / 0.16) * (1 - soft((s - BAND_OUT.was + 0.14) / 0.12));
}
/** The band: each galaxy as far through it as it is, those farthest from the edge first. */
function drawBand(w: number, h: number, now: Now, cycle: Cycle, rails: RailState, ask: MassAsk, inks: Inks, zoom: number, lay: Lay, nx0: number, nw: number): void {
  const per = cycle.matter.n / (H * now.s * now.s);
  const order = byStep();
  const { long: L, red: R, light: D, form: F, was: P } = BAND_OUT;
  const big = zoom > 1.7;
  for (const n of order) {
    const [x, s, i] = [bandX[n], bandS[n], bandI[n]];
    const y = bandY[n] + straysOf(i, s, big);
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
>>>>>>> origin/main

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

<<<<<<< HEAD
/** All of the great dark in one ink, up to its edge in each row (`line`), and the necks between it and the holes near by. */
export function layDark(pixels: Uint32Array, w: number, h: number, side: 1 | -1, darks: readonly Dark[], ink: number): void {
  for (let y = 0; y < h; y += 1) {
    const row = darks.filter((d) => d.near > 0 && Math.abs(y + 0.5 - d.y) < d.r * 2.2 + 8);
    // (As far as the neck can swell: a quarter of its width past the hole's own rim, for each of them.)
    const swells = row.reduce((sum, d) => sum + Math.max(2, d.r * 0.9 * d.near) / 4, 0);
    const to = Math.min(w, Math.ceil(Math.max(line[y], ...row.map((d) => d.x + d.r)) + 1 + swells));
    // (Up to its edge it is all black; beyond, only a hole near by reaches into the picture.)
    const dark = Math.max(0, Math.min(w, Math.floor(line[y] + 0.5)));
    pixels.fill(ink, y * w + (side === 1 ? 0 : w - dark), y * w + (side === 1 ? dark : w));
    if (row.length > 0) for (let x = dark; x < to; x += 1) {
      let all = x + 0.5 - line[y];
      if (all > 0) for (const d of row) all = joined(all, Math.hypot(x + 0.5 - d.x, y + 0.5 - d.y) - d.r, Math.max(2, d.r * 0.9 * d.near));
      if (all <= 0) pixels[y * w + (side === 1 ? x : w - 1 - x)] = ink;
    }
  }
}
=======
>>>>>>> origin/main
/** What the holes do to the light behind them, the holes, what they eat, and the dark: none of it has a line. */
function drawHoles(pixels: Uint32Array, w: number, h: number, now: Now, cycle: Cycle & HolePlaces, rails: RailState, ask: MassAsk, inks: Inks, zoom: number, lay: Lay, ones: Ones | null = null, rings: RingsReady | null = null): void {
  const { darks, marks } = ones ?? darksOf(cycle, now, w, h, rails.holeX, rails.holeY, ask, zoom);
  const there = layLineOf(now, h, darks, marks);
  // What stands AT a hole is hidden by it; only what stands behind is bent. So its place is emptied first, and no ray that comes close by its middle finds anything there.
  const across = (d: Dark): number => (now.side === 1 ? d.x : w - d.x);
  const bends = darks.filter((d) => d.u < 0.5 && d.r >= 1);
  if (ones !== null) {
    for (const one of ones.shown) for (const d of one.discs) clear(d.x, d.y, d.r + 0.7, (i) => (pixels[i] = 0));
    bendRound(pixels, ones.ask, ones.shown);
    layBehinds(pixels, ones.ask, ones.bents);
  } else if (GREAT_DARK.bend > 0) {
    for (const d of bends) round(d, d.r + 0.7, (i) => (pixels[i] = 0));
    bends.sort((a, b) => a.r - b.r);
    for (const d of bends) bendSky(pixels, w, h, across(d), d.y, d.r * GREAT_DARK.bend * (1 - 2 * d.u), Math.max(1, (d.r * GREAT_DARK.bend) / 64));
  }
  // The dark, the holes, and the neck between them: black, and nothing round it.
  if (ones === null) for (const d of darks) if (d.near === 0) round(d, d.r, (i) => (pixels[i] = BLACK));
<<<<<<< HEAD
  if (there) layDark(pixels, w, h, now.side, darks, BLACK);
=======
  if (there) for (let y = 0; y < h; y += 1) {
    const row = darks.filter((d) => d.near > 0 && Math.abs(y + 0.5 - d.y) < d.r * 2.2 + 8);
    // (As far as the neck can swell: a quarter of its width past the hole's own rim, for each of them.)
    const swells = row.reduce((sum, d) => sum + Math.max(2, d.r * 0.9 * d.near) / 4, 0);
    const to = Math.min(w, Math.ceil(Math.max(line[y], ...row.map((d) => d.x + d.r)) + 1 + swells));
    // (Up to its edge it is all black; beyond, only a hole near by reaches into the picture.)
    const dark = Math.max(0, Math.min(w, Math.floor(line[y] + 0.5)));
    pixels.fill(BLACK, y * w + (now.side === 1 ? 0 : w - dark), y * w + (now.side === 1 ? dark : w));
    if (row.length > 0) for (let x = dark; x < to; x += 1) {
      let all = x + 0.5 - line[y];
      if (all > 0) for (const d of row) all = joined(all, Math.hypot(x + 0.5 - d.x, y + 0.5 - d.y) - d.r, Math.max(2, d.r * 0.9 * d.near));
      if (all <= 0) lay(x, y, BLACK);
    }
  }
>>>>>>> origin/main
  if (ones !== null) drawBodies(pixels, cycle, ones.ask, ones.shown, rings);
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
<<<<<<< HEAD
    if (inks.place !== 0) for (let e = 0; e < px * px; e += 1) lay(x + (e % px), y + Math.floor(e / px), inks.place, seen);
=======
    for (let e = 0; e < px * px; e += 1) lay(x + (e % px), y + Math.floor(e / px), inks.place, seen);
>>>>>>> origin/main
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
