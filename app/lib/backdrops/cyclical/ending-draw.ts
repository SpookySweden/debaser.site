import { pixel } from '../engine';
import { centreAt } from './drawing-in';
import { mapSpread } from './drawing-out';
import { reachAt } from './ending';
import { ONE_CENTRE } from './ending-switch';
import type { Bubble } from './hole-look';
import { WIDTH } from './cosmology';
import { discAcross, holeThere } from './rim-look';
import { H, W, type Cycle, type HolePlaces, type RailState } from './rails';

/**
 * THE ONE CENTRE, its dark as it is drawn (the law: `ending.ts`). Black, with no line, no ring and no glow of its own: what shows its edge is what happens to the galaxies there
 * (`rim-look.ts`), as the cosmology has it. As wide as it is heavy. Where another hole comes near, the edge swells towards it, a neck forms, and the two are one: two horizons that
 * meet are one horizon before their middles are.
 *
 * Pure: no clock, no random. Nothing at all where the switch is off.
 */

/** How near a hole has to come before the edge swells to it: so many of its own half widths (and never fewer cells than `least`). */
const NECK = { wide: 2.2, least: 2 };
const BLACK = pixel(0, 0, 0);

/** Half the width of a hole's disc on the map itself, as it is drawn at `f`. */
const ownReach = (cycle: Cycle, rails: RailState, k: number): number => discAcross(rails.holeMass[k]) / mapSpread(cycle.n, rails.f);
/** Whether hole `k` is the centre and its dark is wider by now than the hole it began as: then it is drawn here, and no more as a hole. */
export function inGreatDark(cycle: Cycle & HolePlaces, rails: RailState, k: number): boolean {
  if (!ONE_CENTRE.on) return false;
  const centre = centreAt(cycle, rails.f);
  return centre !== null && centre.hole === k && reachAt(rails.f) > ownReach(cycle, rails, k);
}

/**
 * The bubbles a blazing hole has blown in the web (`bubbleOf`, hole-look.ts) once all falls to the centre: the web they are hollows in drains away, so they are gone within a minute of the hour, and no new one is
 * blown. (They were a third of a picture's time at 49:00, for hardly a cell that one could see.)
 */
export function blown(cycle: Cycle & HolePlaces, bubble: Bubble | null, f: number): Bubble | null {
  if (bubble === null || !ONE_CENTRE.on || centreAt(cycle, f) === null) return bubble;
  const left = 1 - (f - WIDTH.turn) * 60;
  return left > 0 ? { ...bubble, strength: bubble.strength * left } : null;
}

/** What the dark is laid by: where the map lies on the grid (`View`). */
export type DarkView = { s: number; ox: number; oy: number; ws: number; hs: number };
/** A disc that swells the edge: its middle and half its width, in cells. */
type Near = { x: number; y: number; r: number; neck: number };

export function drawGreatDark(pixels: Uint32Array, w: number, h: number, { s, ox, oy, ws, hs }: DarkView, cycle: Cycle & HolePlaces, rails: RailState): void {
  if (!ONE_CENTRE.on) return;
  const centre = centreAt(cycle, rails.f);
  if (centre === null || !inGreatDark(cycle, rails, centre.hole)) return;
  const reach = reachAt(rails.f) * s;
  const near: Near[] = [];
  for (let k = 0; k < cycle.holes.length; k += 1) {
    if (k === centre.hole || !(rails.holeMass[k] > 0)) continue;
    const r = ownReach(cycle, rails, k) * s * holeThere(cycle, rails.f, k);
    if (!(r > 0.3)) continue;
    let [dx, dy] = [(rails.holeX[k] - centre.x) * s, (rails.holeY[k] - centre.y) * s];
    dx -= ws * Math.round(dx / ws);
    dy -= hs * Math.round(dy / hs);
    const neck = Math.max(NECK.least, r * NECK.wide);
    if (Math.hypot(dx, dy) - r - neck < reach) near.push({ x: dx, y: dy, r, neck });
  }
  const most = near.reduce((far, n) => Math.max(far, Math.hypot(n.x, n.y) + n.r + n.neck), reach);
  // Every copy of the centre that reaches into the picture: on a map that closes on itself it lies on every side of whoever is far enough from it.
  const [x0, y0] = [centre.x * s - ox, centre.y * s - oy];
  for (let j = Math.ceil((-most - y0) / hs); y0 + j * hs - most < h; j += 1) for (let i = Math.ceil((-most - x0) / ws); x0 + i * ws - most < w; i += 1) {
    layDark(pixels, w, h, x0 + i * ws, y0 + j * hs, reach, near);
  }
}

function layDark(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, reach: number, near: readonly Near[]): void {
  for (let y = Math.max(0, Math.ceil(cy - reach - 0.5)); y < h && y + 0.5 <= cy + reach; y += 1) {
    const dy = y + 0.5 - cy;
    const half = Math.sqrt(Math.max(0, reach * reach - dy * dy));
    const from = Math.max(0, Math.ceil(cx - half - 0.5));
    const to = Math.min(w, Math.floor(cx + half - 0.5) + 1);
    if (to > from) pixels.fill(BLACK, y * w + from, y * w + to);
  }
  for (const n of near) {
    const out = n.r + n.neck;
    for (let y = Math.max(0, Math.floor(cy + n.y - out)); y < Math.min(h, cy + n.y + out); y += 1) {
      for (let x = Math.max(0, Math.floor(cx + n.x - out)); x < Math.min(w, cx + n.x + out); x += 1) {
        const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
        const a = Math.sqrt(dx * dx + dy * dy) - reach;
        if (a > n.neck) continue;
        const b = Math.sqrt((dx - n.x) ** 2 + (dy - n.y) ** 2) - n.r;
        const u = Math.max(0, 1 - Math.abs(a - b) / n.neck);
        if (Math.min(a, b) - (n.neck / 4) * u * u <= 0) pixels[y * w + x] = BLACK;
      }
    }
  }
}
