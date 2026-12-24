import { BAYER, dealt } from './soup-grid';

/**
 * NO BARS (docs/lanes/no-bars/BRIEF.md; Luke, 2026-12-24: "the borders of the universe as a whole, where it loops"): in WHOLE the
 * universe is there once, and its edge is the edge of sight. Toward it everything grows fainter and redder and thins out dot by
 * dot, till only the page's own ground is left; past it nothing is drawn, so its other side is never seen beside it.
 *
 * How far out a cell is: 0 in the middle, 1 on the seam, the same all round a rounded shape (`round`: 2 an ellipse, more is squarer)
 * that touches the seam at the middle of each side. The light goes evenly from `from` to 1.
 * `closed` (0 to 1): how far that shape has closed in on the way out to WHOLE. At 0 it is the seam's own oblong with no fade at
 * all, which is just the window's edge as the way begins; at 1 it is at rest.
 *
 * Pure: no clock, no random. `survey.ts` lays it, `block.ts` too; `sim.ts` asks `standing` how much of each black hole is there.
 */
export const SIGHT = { from: 0.9, round: 2.6, /** How much of its light, and how much of its own colour, a dot has lost at the very edge. */ faint: 0.6, red: 0.75, /** With less than this left, nothing is there for the hand. */ dark: 0.2 };

export type Chart = { x0: number; y0: number; bw: number; bh: number };

const powerOf = (closed: number): number => SIGHT.round / Math.max(0.02, closed);
const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** How much is left of the light at (x, y) (cells, the chart's own), 1 to 0. */
export function lightAt({ x0, y0, bw, bh }: Chart, x: number, y: number, closed = 1): number {
  const [u, v] = [Math.abs((2 * (x - x0)) / bw - 1), Math.abs((2 * (y - y0)) / bh - 1)];
  if (u >= 1 || v >= 1) return 0;
  const p = powerOf(closed);
  return clamp01((1 - (u ** p + v ** p) ** (1 / p)) / ((1 - SIGHT.from) * Math.max(1e-6, closed)));
}

/**
 * How much of a round thing of radius `r` about (x, y) is there: all of it until its rim comes to the fade, none once its rim is at the
 * seam. So a black hole on the seam goes whole, and is never cut in two halves on two sides.
 */
export function standing(chart: Chart, x: number, y: number, r: number, closed = 1): number {
  const { x0, y0, bw, bh } = chart;
  const [u, v] = [Math.abs((2 * (x - x0)) / bw - 1) + (2 * r) / bw, Math.abs((2 * (y - y0)) / bh - 1) + (2 * r) / bh];
  return lightAt(chart, x0 + (bw * (1 + u)) / 2, y0 + (bh * (1 + v)) / 2, closed);
}

type Kept = { key: string; left: Float32Array };
/** (Two: where a thing stands, and where it would had nothing slid.) */
const KEPT: [Kept, Kept] = [{ key: '', left: new Float32Array(0) }, { key: '', left: new Float32Array(0) }];
/** `lightAt` for every cell of a screen `w` by `h`; kept until something of it changes. `slot`: which of the two it is kept in. */
export function sightOn(w: number, h: number, chart: Chart, closed = 1, slot: 0 | 1 = 0): Float32Array {
  const kept = KEPT[slot];
  const { x0, y0, bw, bh } = chart;
  const key = `${w} ${h} ${x0} ${y0} ${bw} ${bh} ${closed}`;
  if (kept.key === key) return kept.left;
  const left = kept.left.length === w * h ? kept.left : new Float32Array(w * h);
  const p = powerOf(closed);
  const from = 1 - (1 - SIGHT.from) * closed;
  const whole = from ** p;
  const across = Float64Array.from({ length: w }, (_, x) => Math.abs((2 * (x + 0.5 - x0)) / bw - 1) ** p);
  for (let y = 0, i = 0; y < h; y += 1) {
    const down = Math.abs((2 * (y + 0.5 - y0)) / bh - 1) ** p;
    for (let x = 0; x < w; x += 1, i += 1) {
      const sum = across[x] + down;
      left[i] = sum <= whole ? 1 : sum >= 1 ? 0 : clamp01((1 - sum ** (1 / p)) / Math.max(1e-6, 1 - from));
    }
  }
  KEPT[slot] = { key, left };
  return left;
}

/** The house's dither for a cell, and some of the cell's own luck (as the opening's, `darkmatter.ts`): by the dither alone an even field goes column by column, and a column is a straight line. */
export const dotOf = (x: number, y: number): number => 0.62 * BAYER[((y & 3) << 2) | (x & 3)] + 0.38 * dealt(x, y, 0x5e9);
let dots: { w: number; of: Float32Array } = { w: 0, of: new Float32Array(0) };
/** `dotOf` for every cell of a screen; kept until its size changes. */
export function dotsOn(w: number, h: number): Float32Array {
  if (dots.w !== w || dots.of.length !== w * h) dots = { w, of: Float32Array.from({ length: w * h }, (_, i) => dotOf(i % w, Math.floor(i / w))) };
  return dots.of;
}

/**
 * One cell with `left` of its light: gone to the ground (0), or fainter and redder. `red`: what the far light goes to (null: a way of
 * seeing whose colours say something else, only fainter). What is nearly the ground's own colour stays that. (Each by its own luck, a
 * little more or less: an even field has no line of one colour in it.)
 */
export function faded(ink: number, left: number, dot: number, floor: number, red: number | null): number {
  if (left >= 1 || ink === 0) return ink;
  if (left <= dot) return 0;
  const lost = Math.min(1, (1 - left) * (0.4 + 1.2 * ((dot * 61.7) % 1)));
  const [r, g, b] = [ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255];
  const [fr, fg, fb] = [floor & 255, (floor >>> 8) & 255, (floor >>> 16) & 255];
  // (How far it stands off the ground: the ground's own ink does not redden.)
  const off = Math.min(1, Math.max(Math.abs(r - fr), Math.abs(g - fg), Math.abs(b - fb)) / 64);
  const turn = red === null || (r | g | b) === 0 ? 0 : SIGHT.red * lost * off;
  const keep = 1 - SIGHT.faint * lost;
  const one = (own: number, far: number, ground: number): number => Math.round(ground + (own + (far - own) * turn - ground) * keep);
  const to = red ?? 0;
  return ((255 << 24) | (one(b, (to >>> 16) & 255, fb) << 16) | (one(g, (to >>> 8) & 255, fg) << 8) | one(r, to & 255, fr)) >>> 0;
}

const count = new Int32Array(256);
const sums = new Float64Array(768);
/** The light a picture stands in (the opening's glow): the mean of its cells, its brightest eighth (what stands in it) left out. */
export function glowOf(pixels: Uint32Array, floor: number): number {
  count.fill(0);
  sums.fill(0);
  let n = 0;
  for (let i = 0; i < pixels.length; i += 7) {
    const c = pixels[i] === 0 ? floor : pixels[i];
    const [r, g, b] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
    const at = ((r + g + b) / 3) | 0;
    count[at] += 1;
    sums[at * 3] += r;
    sums[at * 3 + 1] += g;
    sums[at * 3 + 2] += b;
    n += 1;
  }
  let [seen, r, g, b] = [0, 0, 0, 0];
  for (let at = 0; at < 256 && seen < n * 0.875; at += 1) {
    seen += count[at];
    r += sums[at * 3];
    g += sums[at * 3 + 1];
    b += sums[at * 3 + 2];
  }
  if (seen === 0) return floor;
  return ((255 << 24) | (Math.round(b / seen) << 16) | (Math.round(g / seen) << 8) | Math.round(r / seen)) >>> 0;
}

/**
 * THE DARK FROM ONE SIDE (`drawing-in.ts` `GREAT`): after the turn a thing is as faint as the fainter of two places, where it stands and where it would
 * stand had nothing slid. The second is the chart itself, moved with what it holds: so one rule reads both. `now`: the chart as it hangs, `slid`: moved.
 */
export type Slid = { chart: Chart; closed: number };
export const fainterStanding = (now: Slid, slid: Slid | null, x: number, y: number, r: number): number =>
  Math.min(standing(now.chart, x, y, r, now.closed), slid === null ? 1 : standing(slid.chart, x, y, r, slid.closed));
let fainter = new Float32Array(0);
/** The same for every cell of a screen. */
export function fainterOn(w: number, h: number, now: Slid, slid: Slid | null): Float32Array {
  const here = sightOn(w, h, now.chart, now.closed);
  if (slid === null) return here;
  const there = sightOn(w, h, slid.chart, slid.closed, 1);
  if (fainter.length !== here.length) fainter = new Float32Array(here.length);
  for (let i = 0; i < here.length; i += 1) fainter[i] = Math.min(here[i], there[i]);
  return fainter;
}
