import { mix, pixel, type Palette } from '../engine';
import { layingSheet, newSheet, type LayerView, type Sheet } from '../cyclical/darksheet';
import type { Cycle, RailState } from '../cyclical/rails';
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
const TONES = 24;
/** Coming in, the map thins out as a galaxy's own weight takes over (`weigh.ts`), as the web's own light does. */
const THINS = { from: 12, to: 36 };

type Laid = { sheet: Sheet; w: number; h: number; s: number; cx: number; cy: number; f: number; /** Cells of the screen a cell of it is. */ of: number };
type Kept = { shown: Laid | null; next: Laid; making: Generator<void, void> | null; seen: number };
const KEPT = new WeakMap<object, Kept>();
const newLaid = (): Laid => ({ sheet: newSheet(), w: 0, h: 0, s: 0, cx: 0, cy: 0, f: -1, of: 1 });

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

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** One more slice of it, begun when the view or the web has moved on. */
function lay(kept: Kept, w: number, h: number, view: LayerView, cycle: Cycle, rails: RailState): void {
  const { shown } = kept;
  if (kept.making === null) {
    const same = shown !== null && shown.of === 1 && shown.w === w && shown.h === h && Math.abs(shown.s / view.s - 1) < 1e-3 && Math.hypot(shown.cx - view.cx, shown.cy - view.cy) * view.s < STALE.cells && Math.abs(shown.f - rails.f) < STALE.f;
    if (same) return;
    // (The first is coarse, to have something to show at once.)
    const of = shown === null || shown.w !== w || shown.h !== h ? 3 : 1;
    const [gw, gh, s] = [Math.ceil(w / of), Math.ceil(h / of), view.s / of];
    Object.assign(kept.next, { w, h, s: view.s, cx: view.cx, cy: view.cy, f: rails.f, of });
    kept.making = layingSheet(kept.next.sheet, gw, gh, s, s, view.cx * s - gw / 2, view.cy * s - gh / 2, cycle, rails, false);
  }
  const from = SLICE.now();
  do {
    if (kept.making.next().done === true) {
      kept.making = null;
      const was = kept.shown;
      kept.shown = kept.next;
      kept.next = was ?? newLaid();
      return;
    }
  } while (SLICE.now() - from < SLICE.ms);
}

/** What weighs on the map besides the sheet: a galaxy (`r` cells across its half) or a hole. */
export type Mass = { x: number; y: number; r: number; hole: boolean };

/**
 * The web by its weight. `z`: the zoom; `share`: how much of it there is to show yet (the opening's light still over it: under 1); `masses`: what stands in
 * it, each a small round weight of its own, galaxies as they are and holes the top of the scale.
 */
export function weighWeb(pixels: Uint32Array, w: number, h: number, view: LayerView, z: number, cycle: Cycle, rails: RailState, palette: Palette, groundGiven: number, share: number, each: (put: (x: number, y: number, r: number, hole: boolean) => void) => void): void {
  const ground = groundGiven === 0 ? pixel(0, 0, 0) : groundGiven;
  let kept = KEPT.get(cycle);
  if (kept === undefined) KEPT.set(cycle, (kept = { shown: null, next: newLaid(), making: null, seen: 0 }));
  const tones = weightInks(palette, ground);
  const there = share * (z <= THINS.from ? 1 : Math.max(0, 1 - Math.log(z / THINS.from) / Math.log(THINS.to / THINS.from)));
  if (there > 0.01) {
    lay(kept, w, h, view, cycle, rails);
    const { shown } = kept;
    if (shown !== null) {
      const { sheet } = shown.sheet;
      const gw = Math.ceil(shown.w / shown.of);
      const gh = Math.ceil(shown.h / shown.of);
      // Where a cell of the screen lies on the sheet, now.
      const step = shown.s / view.s / shown.of;
      const x0 = ((view.cx - shown.cx) * shown.s) / shown.of + gw / 2 + (0.5 - w / 2) * step;
      const y0 = ((view.cy - shown.cy) * shown.s) / shown.of + gh / 2 + (0.5 - h / 2) * step;
      const [dx, dy] = [Math.round(view.cx * view.s) & 3, Math.round(view.cy * view.s) & 3];
      const most = TONES - 1;
      const gain = there * TONES;
      for (let y = 0; y < h; y += 1) {
        const v = (y0 + y * step) | 0;
        if (v < 0 || v >= gh) continue;
        const from = v * gw;
        const row = y * w;
        const dither = ((y + dy) & 3) << 2;
        for (let x = 0; x < w; x += 1) {
          const u = (x0 + x * step) | 0;
          if (u < 0 || u >= gw) continue;
          const n = (sheet[from + u] * gain + (BAYER4[dither | ((x + dx) & 3)] + 0.5) / 16 - 0.5) | 0;
          if (n > 0) pixels[row + x] = tones[n > most ? most : n];
        }
      }
    }
  }
  const top = tones[TONES - 1];
  each((x, y, r, hole) => {
    if (r < 1 && !hole) {
      const at = Math.floor(y) * w + Math.floor(x);
      if (x >= 0 && x < w && y >= 0 && y < h) pixels[at] = top;
      return;
    }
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
        const n = Math.floor((1 - Math.sqrt(d2)) * 1.1 * TONES + (BAYER4[((q & 3) << 2) | (p & 3)] + 0.5) / 16 - 0.5);
        if (n > 0) pixels[at] = tones[Math.min(TONES - 1, n)];
      }
    }
  });
}
