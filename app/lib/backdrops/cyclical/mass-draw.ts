import { bendSky } from '../starfieldplus/lensing';
import { dye, mix, pixel, type Palette } from '../engine';
import { WIDTH } from './cosmology';
import { ease, STILL_FROM } from './cycle';
import { BY_HOLE, DRAWN, fallen, MASS, massDate, massFar } from './drawing-in';
import { dotsBy, dustBy, type DustAsk } from './mass-dust';
import { toneOf } from './mass-dust-hand';
import { copiesIn, fallsNow, fallsTo, gatherBand, lasts, layBand, layFalls, planBand, rowsOf, stepsNow, THINS, turnFalls } from './mass-band';
import { askDust, dustFree, dustMoment, dustReady } from './mass-dust-helper';
import { markOf } from './mass-rings-hand';
import { askRings, ringsFree, ringsMoment, ringsReady, type RingsReady } from './mass-rings-helper';
import { tiltOfHole } from './hole-look';
import { SEEING } from '../seeing/layers';
import { HEATED, ONE_HOLE } from './one-hole';
import { dropFabric, looseLeft, readWeave, weaveOn, weaving, type Make } from './mass-weave';
import { forgetHole } from './one-hole-fast';
import { heatsOf } from './ring-inks';
import { addBehind, bendRound, drawBodies, fallingAt, isBehind, layBehinds, type HolesAsk } from './one-hole-map';
import { BAND_OUT, GREAT_DARK, COPIES, c01, soft, luck, slide, nowOf, through, onesOf, layLineOf, line, type MassView, type Now, type Dark, type Mark, type Ones } from './mass-holes';
import { H, LAST_SWALLOW, W, type Cycle, type CycleOptions, type HolePlaces, type RailState } from './rails';

export { bandSeen, flareOf } from './mass-band';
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
  helped?: { made: CycleOptions; cells: number; apart: number };
  /** In the first moments (`COMES`): how far the new dust has come (0 to 1), when a cell's turn is (0 to 1), and the live map's own haze laid round what is lit. */
  comes?: { come: number; turn: (x: number, y: number) => number; haze: (into: Uint32Array) => void };
  /** Near by: how much of the dust is the map's own threads (`mass-weave.ts`), how they are made, and when a cell's turn is. */
  weave?: { share: number; make: Make; turn: (x: number, y: number) => number };
  /** Before the turn, for nobody to see. `ask`: only the helpers are asked for the first pictures after it. `galaxies`, `holes`: these are practised, so that the code is warm by then (the dust needs none: a kernel makes it). */
  soon?: 'ask' | 'galaxies' | 'holes' };

/* ---------------------------------------------------------------- the dust */

/** `own`: the layer was made here, and not long ago (not by the helper). `shown`: the moment it is of. */
type Dust = { own: boolean; key: string; f: number; goes: number; shown: number; part: number; parts: number; sum: Float32Array; layer: Uint32Array };
const DUSTS = new WeakMap<Cycle, Dust>();
/** What is asked of the kernel for the dust at `now` (its falls are in `falls`): but for which of the grains. */
function askOf(cycle: Cycle, rails: RailState, now: Now, w: number, h: number, rows: number): Omit<DustAsk, 'part' | 'parts'> {
  return {
    n: cycle.goo.n, rows, right: now.side === 1, w, h, x: rails.gooX, y: rails.gooY, in: rails.gooIn, by: cycle.gooBy, hole: BY_HOLE, falls: fallsNow(),
    num: [now.s, now.at, now.down, now.shell, now.edge, now.wide, H, W, MASS.far - 0.5, COPIES.from, MASS.end, THINS, stepsNow(), COPIES.up, COPIES.down, 0, ...copiesIn(now, w, h, 0, 0)],
  };
}
/** The dust's five tones in every column of the picture: redder near the edge. */
function tonesOf(now: Now, w: number, inks: Inks): Uint32Array {
  const tones = new Uint32Array(w * 5);
  if (inks.tones !== undefined) {
    for (let x = 0; x < w; x += 1) for (let tone = 1; tone <= 4; tone += 1) tones[x * 5 + tone] = inks.tones[tone - 1];
    return tones;
  }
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
/** The rings go round fast: so much of a step may they be beside the picture's moment, either way. (Asked for two pictures ahead: when a picture falls out, the one after it is there, and of just that moment.) */
const BESIDE = 0.2;
/** The band is many galaxies close together, some just in it, some just not yet: beside the picture's moment by no more than this much of a step. (A clock that counts whole milliseconds is off by half as much.) */
const BAND_BESIDE = 0.1;
/**
 * The dust of the map and its copies, counted a cell each, then dots of its blue in four tones: a share of the grains a picture while time creeps, all of them after a jump. Where time goes quicker than that, a helper thread makes the
 * next picture's while this one is drawn (`mass-dust-helper.ts`; `nowAt`: the law at another moment; `alone`: it is not to be asked); what is not ready is made here.
 */
export function dustOf(cycle: Cycle, rails: RailState, now: Now, w: number, h: number, rows: number, inks: Inks, whole: boolean, nowAt: (f: number) => Now, alone = false, askOnly = false): Uint32Array {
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
    }
    if (ready !== null) {
      Object.assign(dust, { own: false, shown: moment, part: 0 });
      return ready;
    }
  }
  if (askOnly) return dust.layer;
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

/** (`place` 0: that light is not seen in this view at all.) */
type Inks = { key: string; layer: typeof SEEING.layer; of: Palette; ground: number; dust: number; deep: number; red: number; dull: number; place: number; heat: Uint32Array;
  /** The dust's four tones as they are to be, the same all over (WEIGHT). */
  tones?: readonly number[] };
let inksKept: Inks | null = null;
/** The run of heat: ember, rust, amber, gold, near white. */
const HEATS: readonly (readonly [number, number, number, number])[] = [[0, 92, 26, 40], [0.3, 196, 74, 34], [0.55, 246, 146, 40], [0.8, 255, 204, 84], [1, 255, 244, 206]];
function inksOf(palette: Palette, ground: number): Inks {
  const { layer } = SEEING;
  if (inksKept !== null && inksKept.of === palette && inksKept.ground === ground && inksKept.layer === layer) return inksKept;
  const heat = new Uint32Array(65);
  for (let n = 0; n <= 64; n += 1) {
    const v = n / 64;
    let k = 0;
    while (k < HEATS.length - 2 && v > HEATS[k + 1][0]) k += 1;
    const [a, b] = [HEATS[k], HEATS[k + 1]];
    heat[n] = mix(pixel(a[1], a[2], a[3]), pixel(b[1], b[2], b[3]), (v - a[0]) / (b[0] - a[0]));
  }
  const ink = (name: Parameters<typeof dye>[1]): number => dye(palette, name);
  if (layer === 'heat' || layer === 'gases') {
    // (FOUR WAYS OF SEEING. The dust as the map's is dyed there, `darkmatter.ts`. In the band light is stretched: in HEAT it cools down its run and is gone before its last pale dots; and no filter of GASES lets that through either.)
    const run = heatsOf(layer, palette);
    const [bright, dark] = layer === 'heat' ? [ink('light-red'), ink('deep-red')] : [ink('daffodil'), ink('sepia-ink')];
    inksKept = { key: `${layer} ${ground} ${bright} ${dark} `, layer, of: palette, ground, heat: run, dust: mix(bright, dark, 0.5), deep: dark, red: run[8], dull: mix(ground, run[0], 0.45), place: 0 };
    return inksKept;
  }
  inksKept = {
    key: `${ground} ${ink('royal-blue')} ${ink('orchid')} `, layer, of: palette, ground, heat,
    dust: mix(ink('royal-blue'), ink('orchid'), 0.25), deep: ink('deep-red'),
    red: pixel(176, 18, 34), dull: pixel(122, 84, 84), place: pixel(190, 208, 255),
  };
  return inksKept;
}

/* ---------------------------------------------------------------- the picture */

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
  else for (let y = 0; y < h; y += 1) for (let x = 0, i = y * w, j = i + w - 1; x < w; x += 1) pixels[j - x] = dust[i + x];
  before?.();

  // ONE BLACK HOLE: the holes as they are now; what falls into them, and what stands behind them, is drawn with them.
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

  // The end: the last of the dust goes, and at POINT B there is nothing.
  if (f > LAST_SWALLOW) {
    const gone = ease((f - LAST_SWALLOW) / (STILL_FROM - LAST_SWALLOW));
    for (let i = 0; i < w * h; i += 1) if (pixels[i] !== 0) pixels[i] = mix(pixels[i], ground, gone);
  }
}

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
}

type Lay = (x: number, y: number, ink: number, a?: number) => void;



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
  if (there) layDark(pixels, w, h, now.side, darks, BLACK);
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
    if (inks.place !== 0) for (let e = 0; e < px * px; e += 1) lay(x + (e % px), y + Math.floor(e / px), inks.place, seen);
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
