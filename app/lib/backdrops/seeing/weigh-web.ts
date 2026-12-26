import { mix, pixel, type Palette } from '../engine';
import { layingSheet, newSheet, type LayerView, type Sheet } from '../cyclical/darksheet';
import { GH, GW, H, W, type Cycle, type HolePlaces, type RailState } from '../cyclical/rails';
import { BODY as CLAY_BODY, solidAt } from '../cyclical/darkweb-draw';
import { CLAY, curve, layerOf } from '../cyclical/darkweb';
import { along, eyeOf } from './layers';

/**
 * FOUR WAYS OF SEEING, WEIGHT, the web: no light at all, but where the mass is, as the maps made from bent light draw it. The sheet
 * (`../cyclical/darksheet.ts`) is laid a slice a picture, `SLICE` milliseconds of it, and kept: while the next is being laid, and while the view
 * slides, the last one is drawn where it now belongs. So a picture costs the slice and a look a cell, however long a whole sheet takes. A quick
 * coarse one (a cell in nine) comes first when there is none to show.
 */

/** How long a picture may lay the sheet (ms), and the clock it reads (the checks' own). */
export const SLICE = { ms: 2, now: (): number => performance.now() };
/** How far the view may move (cells), or the cycle go on (a share), before the sheet is laid again. */
const STALE = { cells: 0.5, f: 1 / 6000 };
/** The whole universe's sheet: its cells across, and how far the cycle goes on before another is laid. */
const BASE = { across: 420, f: 1 / 60 };
const TONES = 24;
/** Coming in, the map thins out as a galaxy's own weight takes over (`weigh.ts`), as the web's own light does. */
const THINS = { from: 12, to: 36 };

const RISES = 0.25;
type Laid = { sheet: Sheet; /** The sheet in sixteenths of a tone, for the dither. */ at: Uint16Array; w: number; h: number; s: number; cx: number; cy: number; f: number; /** Cells of the screen a cell of it is. */ of: number; /** How far up the solid dark matter is in it (0: none). */ solid: number };
type Kept = { shown: Laid | null; next: Laid; making: Generator<void, void> | null; /** The whole universe's sheet, coarse, going round: shown wherever the view's own has not come to yet (rolling out, or back after a while). */ base: Laid | null; nextBase: Laid; ofBase: boolean; /** The last one laid was the whole universe's: the view's own is next, however fast time goes. */ baseLast: boolean; /** How far the solid dark matter has come up since its shape was made: a step a sheet. */ risen: number };
const KEPT = new WeakMap<object, Kept>();
/**
 * THE SOLID DARK MATTER (`../cyclical/darkweb-draw.ts`; Luke, 2026-12-22: "i think the clay should be kept as a visual layer that is switched off"; WEIGHT is the
 * one place it shows). In the dark ages the dark layer is one solid body: here its shape is taken, not its picture, whose lit and shaded sides are light, and WEIGHT has none.
 * It is part of the map and not laid over it: a quiet even tone from `rim` at its edge to `heart` where it is thickest (`deep` over the edge), and a thread or a knot that weighs more stands on it.
 * It comes and goes as the clay does: up at the knots, out along the threads, and back.
 */
type Solid = NonNullable<ReturnType<typeof layerOf>>;
export const BODY = { rim: 0.15, heart: 0.4, deep: 1.3, least: CLAY_BODY.least };
/** Its shape at this moment, or null: none is wanted, or none is made yet (a slice a picture: about a second). `now`: made in this one picture (motion off). */
function bodyOf(cycle: Cycle & HolePlaces, rails: RailState, now: boolean): Solid | null {
  if (rails.f < CLAY.from - 0.01 || rails.f >= CLAY.gone) return null;
  let layer = layerOf(cycle, rails, true);
  for (let n = 0; now && layer === null && n < 400; n += 1) layer = layerOf(cycle, rails, true);
  return layer !== null && layer.now.top > 0 && solidAt(rails.f) > 0 ? layer : null;
}
function* layBody(sheet: Float32Array, w: number, h: number, sx: number, sy: number, left: number, top: number, layer: Solid, solid: number): Generator<void, void> {
  const { now, over } = layer;
  const was = layer.was !== null && layer.was.top > 0 ? layer.was : now;
  const most = now.top * over + was.top * (1 - over);
  const least = most + (BODY.least - most) * Math.sqrt(solid);
  const c = new Float64Array(4);
  const row = new Float32Array(GW);
  // Each column's four squares and their shares of it, once.
  const squares = new Int32Array(w);
  const shares = new Float32Array(w * 4);
  for (let x = 0; x < w; x += 1) {
    const g = ((left + x + 0.5) / sx) * (GW / W) - 0.5;
    squares[x] = Math.floor(g) - 1;
    curve(g - Math.floor(g), c);
    shares.set(c, x * 4);
  }
  for (let y = 0; y < h; y += 1) {
    if (y % 24 === 23) yield;
    const g = ((top + y + 0.5) / sy) * (GH / H) - 0.5;
    curve(g - Math.floor(g), c);
    row.fill(0);
    for (let j = 0; j < 4; j += 1) {
      const from = ((Math.floor(g) - 1 + j) & (GH - 1)) * GW;
      const [mine, theirs] = [c[j] * over, c[j] * (1 - over)];
      for (let q = 0; q < GW; q += 1) row[q] += now.tall[from + q] * mine + was.tall[from + q] * theirs;
    }
    for (let x = 0, k = 0, i = y * w; x < w; x += 1, k += 4, i += 1) {
      const q = squares[x];
      const up = row[q & (GW - 1)] * shares[k] + row[(q + 1) & (GW - 1)] * shares[k + 1] + row[(q + 2) & (GW - 1)] * shares[k + 2] + row[(q + 3) & (GW - 1)] * shares[k + 3] - least;
      if (up <= 0) continue;
      const tone = BODY.rim + (BODY.heart - BODY.rim) * Math.min(1, up / BODY.deep);
      if (tone > sheet[i]) sheet[i] = tone;
    }
  }
}
/** The sheet laid, and then in sixteenths of a tone: made once, not at every look. */
function* laying(laid: Laid, w: number, h: number, sx: number, sy: number, left: number, top: number, cycle: Cycle & HolePlaces, rails: RailState, whole: boolean, body: Solid | null): Generator<void, void> {
  yield* layingSheet(laid.sheet, w, h, sx, sy, left, top, cycle, rails, whole);
  yield;
  if (body !== null) yield* layBody(laid.sheet.sheet, w, h, sx, sy, left, top, body, solidAt(laid.f) * laid.solid);
  yield;
  const { sheet } = laid.sheet;
  if (laid.at.length !== sheet.length) laid.at = new Uint16Array(sheet.length);
  const { at } = laid;
  for (let i = 0; i < sheet.length; i += 1) at[i] = Math.min(4095, sheet[i] * TONES * 16);
}
const newLaid = (): Laid => ({ sheet: newSheet(), at: new Uint16Array(0), w: 0, h: 0, s: 0, cx: 0, cy: 0, f: -1, of: 1, solid: 0 });

let inks: { palette: Palette | null; ground: number; of: Uint32Array } = { palette: null, ground: -1, of: new Uint32Array(0) };
/** Thin to thick, from the ground up: violet, rose, gold, pale. */
export function weightInks(palette: Palette, ground: number): Uint32Array {
  if (inks.palette === palette && inks.ground === ground) return inks.of;
  const { scale } = eyeOf('weight', palette);
  const of = Uint32Array.from({ length: TONES }, (_, n) => {
    const t = n / (TONES - 1);
    const [r, g, b] = along(scale, t ** 1.15);
    return mix(ground, pixel(Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)), Math.min(1, 0.95 * t ** 0.75));
  });
  inks = { palette, ground, of };
  return of;
}

let columns = new Int32Array(0);
let baseColumns = new Int32Array(0);
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** A place on a thing that goes round, from its start. */
const round = (v: number, span: number): number => { const at = v - span * Math.floor(v / span); return at < span ? at : 0; };
/** The shortest way round a thing that goes round (the universe does, both ways). */
const near = (d: number, span: number): number => d - span * Math.round(d / span);
/** One more slice of it, begun when the view or the web has moved on. True: nothing is left to lay. */
function lay(kept: Kept, w: number, h: number, view: LayerView, cycle: Cycle & HolePlaces, rails: RailState, still: boolean): boolean {
  const { shown } = kept;
  const body = bodyOf(cycle, rails, still);
  // (Its shape comes a while after its hour is jumped to, or WEIGHT is switched to: then it comes up from the knots over a few sheets, not all at once.)
  if (body === null) kept.risen = 0;
  else if (still) kept.risen = 1;
  else if (kept.risen === 0) kept.risen = RISES;
  const solid = kept.risen;
  const whole = body === null ? 0 : 1;
  if (kept.making === null) {
    // (Something to show at once comes first, then the whole universe's, then the view's own, finer.)
    if (shown !== null && !kept.baseLast && (kept.base === null || Math.abs(kept.base.f - rails.f) > BASE.f || kept.base.solid !== whole)) {
      const [gw, gh] = [BASE.across, Math.round((BASE.across * H) / W)];
      Object.assign(kept.nextBase, { w: gw, h: gh, s: gw / W, cx: 0, cy: 0, f: rails.f, of: 1, solid: whole });
      kept.making = laying(kept.nextBase, gw, gh, gw / W, gh / H, 0, 0, cycle, rails, true, body);
      kept.ofBase = true;
    }
  }
  if (kept.making === null) {
    const same = shown !== null && shown.of === 1 && shown.w === w && shown.h === h && Math.abs(shown.s / view.s - 1) < 1e-3 && Math.hypot(near(shown.cx - view.cx, W), near(shown.cy - view.cy, H)) * view.s < STALE.cells && Math.abs(shown.f - rails.f) < STALE.f && shown.solid === solid;
    if (same) return true;
    // (The first is coarse, to have something to show at once.)
    const of = shown === null || shown.w !== w || shown.h !== h ? 3 : 1;
    const [gw, gh, s] = [Math.ceil(w / of), Math.ceil(h / of), view.s / of];
    Object.assign(kept.next, { w, h, s: view.s, cx: view.cx, cy: view.cy, f: rails.f, of, solid });
    kept.making = laying(kept.next, gw, gh, s, s, view.cx * s - gw / 2, view.cy * s - gh / 2, cycle, rails, false, body);
  }
  const from = SLICE.now();
  do {
    if (kept.making.next().done === true) {
      kept.making = null;
      if (kept.ofBase) {
        kept.ofBase = false;
        kept.baseLast = true;
        const old = kept.base;
        kept.base = kept.nextBase;
        kept.nextBase = old ?? newLaid();
        return false;
      }
      kept.baseLast = false;
      if (kept.next.solid > 0) kept.risen = Math.min(1, kept.next.solid + RISES);
      const was = kept.shown;
      kept.shown = kept.next;
      kept.next = was ?? newLaid();
      return false;
    }
  } while (SLICE.now() - from < SLICE.ms);
  return false;
}

/** What weighs on the map besides the sheet: a galaxy (`r` cells across its half) or a hole. */
export type Mass = { x: number; y: number; r: number; hole: boolean };

/**
 * The web by its weight. `z`: the zoom; `share`: how much of it there is to show yet (the opening's light still over it: under 1); `masses`: what stands in
 * it, each a small round weight of its own, galaxies as they are and holes the top of the scale.
 */
export function weighWeb(pixels: Uint32Array, w: number, h: number, view: LayerView, z: number, cycle: Cycle & HolePlaces, rails: RailState, palette: Palette, groundGiven: number, share: number, still: boolean, each: (put: (x: number, y: number, r: number, hole: boolean) => void) => void): void {
  const ground = groundGiven === 0 ? pixel(0, 0, 0) : groundGiven;
  let kept = KEPT.get(cycle);
  if (kept === undefined) KEPT.set(cycle, (kept = { shown: null, next: newLaid(), making: null, base: null, nextBase: newLaid(), ofBase: false, baseLast: false, risen: 0 }));
  const tones = weightInks(palette, ground);
  const there = share * (z <= THINS.from ? 1 : Math.max(0, 1 - Math.log(z / THINS.from) / Math.log(THINS.to / THINS.from)));
  if (there > 0.01) {
    let done = lay(kept, w, h, view, cycle, rails, still);
    // (Motion off: one still picture, so it is laid whole for it, till nothing is left to lay.)
    while (still && !done) done = lay(kept, w, h, view, cycle, rails, still);
    const { shown } = kept;
    if (shown !== null) {
      const { at } = shown;
      const gw = Math.ceil(shown.w / shown.of);
      const gh = Math.ceil(shown.h / shown.of);
      // Where a cell of the screen lies on the sheet, now.
      const step = shown.s / view.s / shown.of;
      const x0 = (near(view.cx - shown.cx, W) * shown.s) / shown.of + gw / 2 + (0.5 - w / 2) * step;
      const y0 = (near(view.cy - shown.cy, H) * shown.s) / shown.of + gh / 2 + (0.5 - h / 2) * step;
      const [dx, dy] = [Math.round(view.cx * view.s) & 3, Math.round(view.cy * view.s) & 3];
      const gain = Math.round(there * 256);
      const { base } = kept;
      const [baseX, baseY] = base === null ? [0, 0] : [base.w / W, base.h / H];
      // Each column's place on the sheet (-1: past its sides) and on the whole universe's, once.
      if (columns.length !== w) [columns, baseColumns] = [new Int32Array(w), new Int32Array(w)];
      let past = false;
      for (let x = 0; x < w; x += 1) {
        const u = Math.floor(x0 + x * step);
        columns[x] = u >= 0 && u < gw ? u : -1;
        if (columns[x] < 0) past = true;
        if (base !== null) baseColumns[x] = Math.floor(round(view.cx + (x + 0.5 - w / 2) / view.s, W) * baseX);
      }
      for (let y = 0; y < h; y += 1) {
        const v = Math.floor(y0 + y * step);
        const off = v < 0 || v >= gh;
        if (off && base === null) continue;
        const from = v * gw;
        const down = base === null || !(off || past) ? 0 : Math.floor(round(view.cy + (y + 0.5 - h / 2) / view.s, H) * baseY) * base.w;
        const row = y * w;
        const dither = ((y + dy) & 3) << 2;
        for (let x = 0; x < w; x += 1) {
          const u = columns[x];
          let thick = 0;
          if (!off && u >= 0) thick = at[from + u];
          else if (base !== null) thick = base.at[down + baseColumns[x]];
          // (Under half a tone no dither brings it up: most of the sky.)
          if (thick < 9) continue;
          const n = (((thick * gain) >> 8) + BAYER4[dither | ((x + dx) & 3)] - 8) >> 4;
          if (n > 0) pixels[row + x] = tones[n >= TONES ? TONES - 1 : n];
        }
      }
    }
  }
  each((x, y, r, hole) => putMass(pixels, w, h, tones, x, y, r, hole));
}
/** A galaxy too small to be round is one cell, this far up the scale: it weighs little beside the web it lies in. As it grows round its middle comes up to the top. */
const SPECK = Math.round(TONES * 0.36);
/** One round weight at (`x`, `y`), `r` cells across its half. It never makes a cell of the map less than it was. */
export function putMass(pixels: Uint32Array, w: number, h: number, tones: Uint32Array, x: number, y: number, r: number, hole: boolean): void {
  const top = tones[TONES - 1];
  if (r < 1 && !hole) {
    if (!(x >= 0 && x < w && y >= 0 && y < h)) return;
    const at = Math.floor(y) * w + Math.floor(x);
    if (weighsLess(tones, pixels[at], SPECK)) pixels[at] = tones[SPECK];
    return;
  }
  const peak = Math.min(1.1, SPECK / TONES + (r - 1) * 0.3);
  // A galaxy is a round weight, thickest at its middle; a hole is all of its own at once.
  const reach = hole ? Math.max(0.8, r) : r * 1.6;
  const [ya, yb, xa, xb] = [Math.max(0, Math.floor(y - reach)), Math.min(h - 1, Math.ceil(y + reach)), Math.max(0, Math.floor(x - reach)), Math.min(w - 1, Math.ceil(x + reach))];
  for (let q = ya; q <= yb; q += 1) {
    for (let p = xa; p <= xb; p += 1) {
      const d2 = ((p + 0.5 - x) ** 2 + (q + 0.5 - y) ** 2) / (reach * reach);
      if (d2 > 1) continue;
      const at = q * w + p;
      if (hole) {
        pixels[at] = top;
        continue;
      }
      const n = Math.floor((1 - Math.sqrt(d2)) * peak * TONES + (BAYER4[((q & 3) << 2) | (p & 3)] + 0.5) / 16 - 0.5);
      if (n > 0 && weighsLess(tones, pixels[at], Math.min(TONES - 1, n))) pixels[at] = tones[Math.min(TONES - 1, n)];
    }
  }
}

/** Whether a cell of the map is under this tone. (Its tones go up in light, so their light tells.) */
const weighsLess = (tones: Uint32Array, had: number, n: number): boolean => (had & 0xffffff) === 0 || lumaOf(had) < lumaOf(tones[n]);
const lumaOf = (c: number): number => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
/**
 * What the map has no sum for, the opening's light and the last pinch, on the map's own scale: as thick as it was bright (all there was is what is there), and
 * none of its colours. A cell of the map itself stays as it is. `keeps`: the share of its cells that stay (it thins out as the map comes over it).
 */
export function weighLight(pixels: Uint32Array, w: number, palette: Palette, groundGiven: number, keeps = 1): void {
  const tones = weightInks(palette, groundGiven === 0 ? pixel(0, 0, 0) : groundGiven);
  if (scaleOf.of !== tones) {
    scaleOf.of = tones;
    for (let l = 0, n = 0; l < 256; l += 1) {
      while (n < TONES - 1 && lumaOf(tones[n]) < l - 0.5) n += 1;
      scaleOf.at[l] = n;
    }
  }
  for (let i = 0; i < pixels.length; i += 1) {
    const c = pixels[i];
    if ((c & 0xffffff) === 0) continue;
    const n = scaleOf.at[Math.round(lumaOf(c))];
    const x = i % w;
    pixels[i] = n === 0 || (BAYER4[((((i - x) / w) & 3) << 2) | (x & 3)] + 0.5) / 16 > keeps ? 0 : tones[n];
  }
}
const scaleOf: { of: Uint32Array | null; at: Uint8Array } = { of: null, at: new Uint8Array(256) };

/**
 * The universe by its weight as it shrinks (the cycle's end), `s` cells a unit, many times over. The holes have had the web by then, so there is no map to
 * lay: only what still stands, in as many universes as there are on the screen (`each`: places in the universe's units).
 */
export function weighSmall(pixels: Uint32Array, w: number, h: number, s: number, cx: number, cy: number, palette: Palette, groundGiven: number, each: (put: (x: number, y: number, r: number, hole: boolean) => void) => void): void {
  const tones = weightInks(palette, groundGiven === 0 ? pixel(0, 0, 0) : groundGiven);
  const [ws, hs] = [W * s, H * s];
  pixels.fill(0);
  each((mx, my, r, hole) => {
    const [left, top] = [(mx - cx) * s + w / 2, (my - cy) * s + h / 2];
    for (let y = top - hs * Math.ceil((top + r) / hs); y - r < h; y += hs) for (let x = left - ws * Math.ceil((left + r) / ws); x - r < w; x += ws) putMass(pixels, w, h, tones, x, y, r, hole);
  });
}
