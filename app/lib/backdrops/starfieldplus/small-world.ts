/* TRUE SIZES 2 (docs/lanes/true-sizes, 2026-12-24): a world a few cells across, as one comes to it: its day a step toward white, its night dark, and its air alight round it, most toward its sun. Light in dither only: no picture. */
import { mix } from '../engine';
import { laidOn, overPage } from './on-page';

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
/** The day's white: this much of it at the smallest, none as its own ground and bands take over (`CLOSE.planet`, 5 cells). */
const WHITE = { most: 0.55, till: 7 };
/** The glow is whole till this many cells across the radius, and gone by the second: by then its own air shows. */
const GLOW = { full: 9, gone: 20 };
/** How far off the edge it is down to a third (cells), and the steps it falls in. */
const WIDE = 1.5;
const STEPS = 5;

export function smallWorld(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lx: number, ly: number, lz: number, colour: number, night: number, white: number): void {
  const hot = mix(colour, white, WHITE.most * Math.max(0, 1 - r / WHITE.till));
  const [x0, x1, y0, y1] = [Math.max(0, Math.floor(cx - r)), Math.min(w - 1, Math.ceil(cx + r)), Math.max(0, Math.floor(cy - r)), Math.min(h - 1, Math.ceil(cy + r))];
  for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) {
    const [nx, ny] = [(x + 0.5 - cx) / r, (y + 0.5 - cy) / r];
    const d2 = nx * nx + ny * ny;
    if (d2 > 1) continue;
    const up = nx * lx + ny * ly - Math.sqrt(1 - d2) * lz + (BAYER[(x & 3) + ((y & 3) << 2)] - 0.5) * 0.22;
    pixels[y * w + x] = up > 0.45 ? hot : up > 0.05 ? mix(night, colour, 0.8) : night;
  }
}

/** A world's air round its edge, laid before the world itself. */
export function airGlow(pixels: Uint32Array, w: number, h: number, cx: number, cy: number, r: number, lx: number, ly: number, ink: number, black: number): void {
  const left = r < 0.6 ? 0 : Math.min(1, (r - 0.6) / 0.8) * Math.max(0, Math.min(1, (GLOW.gone - r) / (GLOW.gone - GLOW.full)));
  if (left <= 0) return;
  const reach = r + WIDE * 3;
  const across = Math.max(0.35, Math.hypot(lx, ly));
  for (let y = Math.max(0, Math.floor(cy - reach)); y <= Math.min(h - 1, cy + reach); y += 1) for (let x = Math.max(0, Math.floor(cx - reach)); x <= Math.min(w - 1, cx + reach); x += 1) {
    const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
    const d = Math.hypot(dx, dy);
    if (d <= r || d > reach) continue;
    const side = Math.max(0, (dx * lx + dy * ly) / d / across);
    const part = left * (0.4 + 0.6 * side) * Math.exp(-(d - r) / WIDE) * STEPS;
    const step = Math.floor(part) + (part - Math.floor(part) > BAYER[(x & 3) + ((y & 3) << 2)] ? 1 : 0);
    if (step <= 0) continue;
    const i = y * w + x;
    const under = pixels[i];
    pixels[i] = under === 0 ? overPage(black, ink, (step / STEPS) * 0.8) : laidOn(under, mix(under, ink, (step / STEPS) * 0.8));
  }
}
