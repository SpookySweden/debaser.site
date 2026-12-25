import type { Halo } from './toward-halo';
import { clothAt } from './toward-halo';
import { EVEN } from './toward-pull';

/**
 * FROM THE ROPE TO ONE GALAXY, a halo drawn: its falling gas laid into the web's own sums (so both wear one ink, chosen once), its thin warm haze, its dwarfs' and torn streams' stars. In light-years from the galaxy.
 */
/** `at`: where the eye is; `focal`: cells to one light-year at distance one. */
export type HaloEye = { at: readonly number[]; right: readonly number[]; down: readonly number[]; ahead: readonly number[]; focal: number; w: number; h: number; /** How far off the galaxy is, and how wide the picture there. */ size: number; wide: number };
const ease = (t: number): number => {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
};
export const DRAWN = { /** What a piece of falling gas weighs in the sums (suns). */ bit: 1.6e7, opens: { at: 2.6e6, by: 2.1 }, /** Its warmth in the web's own measure. */ heat: 2e-7, /** The haze: how much in the middle, how wide its core (light-years), how it falls. */ haze: { much: 0.15, core: 5.5e4, by: 0.9 }, stars: 0.95 };
/** The falling gas into `lit` (four numbers a cell: how much, that times its warmth, two that are the galaxies'). */
export function gasInto(lit: Float32Array, { gas }: Halo, { at, right, down, ahead, focal, w, h, size, wide }: HaloEye): number {
  let drawn = 0;
  // (Even matter weighs 1 in a cell: a cell here is so many cubic light-years of the layer that is lit. Nearer than `opens` a strand is wider than a cell and opens: it is dimmer then.)
  const cell = wide / w;
  const one = (DRAWN.bit / (EVEN * cell * cell * 0.6 * wide)) * Math.min(1, Math.exp(DRAWN.opens.by * Math.log(wide / DRAWN.opens.at)));
  const seen = (x0: number, y0: number, z0: number): [number, number, number] => {
    const [x, y, z] = [x0 - at[0], y0 - at[1], z0 - at[2]];
    const d = x * ahead[0] + y * ahead[1] + z * ahead[2];
    const by = focal / Math.max(d, 0.02 * size);
    return [w / 2 + (x * right[0] + y * right[1] + z * right[2]) * by, h / 2 + (x * down[0] + y * down[1] + z * down[2]) * by, d];
  };
  for (let o = 0; o < gas.length; o += 7) {
    const [u, v, d] = seen(gas[o], gas[o + 1], gas[o + 2]);
    const [u1, v1, d1] = seen(gas[o + 3], gas[o + 4], gas[o + 5]);
    if (Math.min(d, d1) < 0.3 * size || Math.max(u, u1) < 0 || Math.max(v, v1) < 0 || Math.min(u, u1) > w || Math.min(v, v1) > h) continue;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(u1 - u), Math.abs(v1 - v)) * 1.2));
    // (What is quite near thins away, or one would see nothing else.)
    const e = (one * gas[o + 6] * ease((d / size - 0.3) / 0.55) * Math.min(4, (size / d) * (size / d))) / steps;
    for (let s = 0; s < steps; s += 1) {
      const [a, b] = [u + ((u1 - u) * (s + 0.5)) / steps - 0.5, v + ((v1 - v) * (s + 0.5)) / steps - 0.5];
      const [i, j] = [Math.floor(a), Math.floor(b)];
      if (i < 0 || j < 0 || i >= w - 1 || j >= h - 1) continue;
      const [p, q] = [a - i, b - j];
      const c = (j * w + i) * 4;
      const m = [(1 - p) * (1 - q) * e, p * (1 - q) * e, (1 - p) * q * e, p * q * e];
      for (let k = 0; k < 4; k += 1) {
        const to = c + (k & 1) * 4 + (k >> 1) * w * 4;
        lit[to] += m[k];
        lit[to + 1] += m[k] * DRAWN.heat;
      }
    }
    drawn += 1;
  }
  return drawn;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
type Ink = readonly [number, number, number];
const laidOver = (was: number, ink: Ink, by: number): number => {
  let to = 255 << 24;
  for (let c = 0; c < 3; c += 1) {
    const a = (was >>> (c * 8)) & 255;
    to |= Math.max(a, Math.min(255, Math.round(a + (ink[c] - a) * by))) << (c * 8);
  }
  return to >>> 0;
};
/** The thin hot gas about it: warm, wide, without an edge, thinning as a halo's does. `out` to `inner`: its two inks. It is there as far as the cloth is gone, and brighter the more of the picture lies in it. */
export function hazeOver(px: Uint32Array, { w, h, focal, size, wide }: HaloEye, halo: number, outer: Ink, inner: Ink, much: number): void {
  const { core, by, much: most } = DRAWN.haze;
  const comes = ease(Math.log2(3.6e6 / wide) / 2.2) * much * most;
  if (comes <= 0) return;
  const c = core * (halo / 7.2e5);
  for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
    const r = (Math.sqrt((x + 0.5 - w / 2) * (x + 0.5 - w / 2) + (y + 0.5 - h / 2) * (y + 0.5 - h / 2)) / focal) * size;
    const v = comes * Math.exp(-by * Math.log(1 + (r / c) * (r / c))) * (1 - clothAt(r * 0.9));
    const s = Math.floor(v * 24 + BAYER[(y & 3) * 4 + (x & 3)]) / 24;
    if (s <= 0) continue;
    const t = 1 / (1 + (r / c) * 0.8);
    px[i] = laidOver(px[i], [0, 1, 2].map((k) => outer[k] + (inner[k] - outer[k]) * t) as unknown as Ink, s);
  }
}
/** The stars of its dwarfs and torn streams. `inks`: blue, white, amber, rose. Far off a whole dwarf is one mark, as bright as it is near. */
export function starsOver(px: Uint32Array, { stars }: Halo, { at, right, down, ahead, focal, w, h, size, wide }: HaloEye, inks: readonly Ink[]): void {
  const light = new Float32Array(w * h);
  const ink = new Uint8Array(w * h);
  // (A star is worth less the wider the picture: a dwarf's many then fall into one cell and add up to a mark.)
  const loose = 0.75 * Math.min(1, pow2(4.6e5 / wide));
  const close = Math.min(1, pow2(2.4e6 / wide));
  for (let o = 0; o < stars.length; o += 6) {
    const [x, y, z] = [stars[o] - at[0], stars[o + 1] - at[1], stars[o + 2] - at[2]];
    const d = x * ahead[0] + y * ahead[1] + z * ahead[2];
    if (d < 0.1 * size) continue;
    const by = focal / d;
    const [u, v] = [Math.floor(w / 2 + (x * right[0] + y * right[1] + z * right[2]) * by), Math.floor(h / 2 + (x * down[0] + y * down[1] + z * down[2]) * by)];
    if (u < 0 || v < 0 || u >= w || v >= h) continue;
    const i = v * w + u;
    const e = stars[o + 4] * (stars[o + 5] >= 100 && o % 5 !== 0 ? loose : 0.12 + 0.88 * loose) * (stars[o + 5] >= 100 ? 1 : close) * Math.min(1.6, (size / d) * (size / d));
    if (e > light[i] * 0.6) ink[i] = stars[o + 3];
    light[i] += e;
  }
  for (let i = 0; i < light.length; i += 1) if (light[i] > 0.03) px[i] = laidOver(px[i], inks[ink[i]], DRAWN.stars * (1 - Math.exp(-1.5 * light[i])));
}
const pow2 = (v: number): number => v * Math.sqrt(v);
