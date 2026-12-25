import type { Halo } from './toward-halo';
import { clothAt } from './toward-halo';
import type { Haze } from './toward-haze';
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
export const DRAWN = { /** From this width in (light-years) the threads thin out behind one, down to an eighth: the galaxy stands before one alone. */ behind: 7e5, /** How thick a strand of falling gas is, each way (light-years), and how many cells of that are drawn at most. */ thick: 700, most: 2.4, /** What lies thicker than even is shown by the root of it: a strand here is one, where the web's are the crests of many leaves whose light goes over all of them. */ shows: 0.55, /** Its warmth in the web's own measure. */ heat: 5e-6, /** The haze: how much in the middle, how wide its core (light-years), how it falls. */ haze: { much: 0.06, core: 5.5e4, by: 0.9, web: 0.14, from: 2.2, to: 10 }, stars: 0.95 };
/** THE INK'S RISE: what lies thinner than a third of the even isn't seen, and light rises steeper than on the woven web's own scale, so that black stays black between its threads. (The bench's: from 2^-1.5, by the power 2.1 where the scale has 1.5.) */
export const RISES = { from: -1.2, by: 1.4, /** From farther off than this (light-years) the web's own ink, more and more: its threads are thin there and would go out. */ far: [2.4e6, 1.1e7] as readonly number[], scale: [-5, 8.1] as readonly number[] };
const RISE = Float32Array.from({ length: 2048 }, (_, i) => {
  const at = i / 64 - 8;
  const [low, high] = RISES.scale;
  const t = (at - RISES.from) / (high - RISES.from);
  return t <= 0 ? 0 : Math.pow(2, low + (high - low) * (t >= 1 ? t : Math.pow(t, RISES.by)) - at);
});
/** `lit` (four numbers a cell) as it goes to the ink. */
export function risen(lit: Float32Array, wide: number): void {
  const own = 0.8 * ease(Math.log(wide / RISES.far[0]) / Math.log(RISES.far[1] / RISES.far[0]));
  for (let o = 0; o < lit.length; o += 4) {
    if (lit[o] <= 0) continue;
    const by = RISE[Math.max(0, Math.min(2047, Math.floor((Math.log2(lit[o]) + 8) * 64)))] * (1 - own) + own;
    lit[o] *= by;
    lit[o + 1] *= by;
  }
}
/** The falling gas into `lit` (four numbers a cell: how much, that times its warmth, two that are the galaxies'). */
export function gasInto(all: Float32Array, { gas }: Halo, { at, right, down, ahead, focal, w, h, size, wide }: HaloEye): number {
  let drawn = 0;
  const lit = new Float32Array(w * h);
  // (Even matter weighs 1 in a cell: a cell here is so many cubic light-years of the layer that is lit.)
  const cell = wide / w;
  const one = (1 / (EVEN * cell * cell * 0.6 * wide)) * (0.12 + 0.88 * ease((wide / DRAWN.behind - 0.25) / 0.75));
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
      const c = j * w + i;
      lit[c] += (1 - p) * (1 - q) * e;
      lit[c + 1] += p * (1 - q) * e;
      lit[c + w] += (1 - p) * q * e;
      lit[c + w + 1] += p * q * e;
    }
    drawn += 1;
  }
  // (Each as thick as it is: thinner than a cell a line, nearer a soft strand.)
  const soft = Math.min(DRAWN.most, DRAWN.thick / cell);
  const room = new Float32Array(Math.max(w, h));
  if (soft > 0.4) for (let pass = 0; pass < 2; pass += 1) for (const [n, m, step, row] of [[w, h, 1, w], [h, w, w, 1]]) {
    const whole = Math.floor(soft);
    const part = soft - whole;
    const by = 1 / (1 + 2 * soft);
    for (let j = 0; j < m; j += 1) {
      const from = j * row;
      let sum = 0;
      for (let i = 0; i < n; i += 1) room[i] = lit[from + i * step];
      for (let i = 0; i <= whole && i < n; i += 1) sum += room[i];
      for (let i = 0; i < n; i += 1) {
        lit[from + i * step] = (sum + part * ((room[i - whole - 1] ?? 0) + (room[i + whole + 1] ?? 0))) * by;
        sum += (i + whole + 1 < n ? room[i + whole + 1] : 0) - (i - whole >= 0 ? room[i - whole] : 0);
      }
    }
  }
  for (let i = 0; i < lit.length; i += 1) if (lit[i] > 0) {
    const v = DRAWN.shows * Math.sqrt(lit[i]) * Math.min(1, Math.sqrt(lit[i]));
    all[i * 4] += v;
    all[i * 4 + 1] += v * DRAWN.heat;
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
/** THE HAZE, a quarter as fine as the picture (nothing in it has an edge): the web's own hot matter (`toward-haze.ts`, map widths; `ly` a map), as thick as it lies in a cell (even matter in the lit layer is 1). */
export function hazeSeen({ at: list, wide: cell }: Haze, { at, right, down, ahead, focal, w, h, size, wide }: HaloEye, ly: number, edge: number): { lit: Float32Array; w: number; h: number } {
  const [w4, h4] = [Math.ceil(w / 4) + 1, Math.ceil(h / 4) + 1];
  let lit = new Float32Array(w4 * h4);
  const one = 1 / ((wide / w) * (wide / w) * 0.6 * wide) / 16;
  for (let o = 0; o < list.length; o += 4) {
    const [px, py, pz] = [list[o] * ly, list[o + 1] * ly, list[o + 2] * ly];
    const left = clothAt(Math.sqrt(px * px + py * py + pz * pz), edge);
    if (left <= 0) continue;
    const [x, y, z] = [px - at[0], py - at[1], pz - at[2]];
    const d = x * ahead[0] + y * ahead[1] + z * ahead[2];
    // (As deep as the cloth is lit.)
    const deep = Math.min(ease((d / size - 0.12) / 0.4), Math.max(0, Math.min(1, 2 - Math.abs(d - size) / (0.42 * wide + 0.12e6))));
    if (deep <= 0) continue;
    const by = focal / d / 4;
    const [u, v] = [w / 8 + (x * right[0] + y * right[1] + z * right[2]) * by, h / 8 + (x * down[0] + y * down[1] + z * down[2]) * by];
    const r = Math.max(1, cell * ly * by * 0.9);
    const many = Math.min(12, Math.ceil(r));
    if (u < -many || v < -many || u > w4 + many || v > h4 + many) continue;
    const e = (one * list[o + 3] * ly * ly * ly * left * deep * Math.min(4, (size / d) * (size / d))) / (1.6 * r * r);
    for (let j = Math.max(0, Math.floor(v - many)); j <= Math.min(h4 - 1, v + many); j += 1) for (let i = Math.max(0, Math.floor(u - many)); i <= Math.min(w4 - 1, u + many); i += 1) {
      const q = ((i + 0.5 - u) * (i + 0.5 - u) + (j + 0.5 - v) * (j + 0.5 - v)) / (r * r);
      if (q < 1) lit[j * w4 + i] += e * (1 - q) * 1.02;
    }
  }
  // (Run together over its neighbours, twice.)
  for (let pass = 0; pass < 2; pass += 1) for (const step of [1, w4]) {
    const to = new Float32Array(lit.length);
    for (let i = 0; i < lit.length; i += 1) {
      const n = step === 1 ? i % w4 : Math.floor(i / w4);
      const last = step === 1 ? w4 - 1 : h4 - 1;
      to[i] = 0.5 * lit[i] + 0.25 * (n > 0 ? lit[i - step] : lit[i]) + 0.25 * (n < last ? lit[i + step] : lit[i]);
    }
    lit = to;
  }
  return { lit, w: w4, h: h4 };
}
/** Both hazes laid on: the web's, and the galaxy's own thin hot gas, warm, wide, thinning as a halo's does. `outer`, `inner`: its inks. */
export function hazeOver(px: Uint32Array, { at, right, down, w, h, focal, size, wide }: HaloEye, halo: number, outer: Ink, inner: Ink, much: number, webs: readonly { /** How much of it. */ much: number; lit: Float32Array; w: number; h: number; /** Made from farther off or nearer: so many times wider a picture, about so many cells (`from`, twice the galaxy's place in it). */ grows: number; from: readonly [number, number] }[]): void {
  const { core, by, much: most, from, to, web: shows } = DRAWN.haze;
  const comes = ease(Math.log2(3.6e6 / wide) / 2.2) * much * most;
  const c = core * (halo / 7.2e5);
  // (Where the galaxy is on the screen.)
  const [cx, cy] = [w / 2 - ((at[0] * right[0] + at[1] * right[1]) * focal) / size, h / 2 - ((at[0] * down[0] + at[1] * down[1]) * focal) / size];
  // (Nothing in it has an edge: worked out on every fourth cell, and evenly between. Two numbers: how much, and that times how warm.)
  const [w4, h4] = [(w >> 2) + 2, (h >> 2) + 2];
  if (SMOKE.at.length < w4 * h4 * 2) SMOKE.at = new Float32Array(w4 * h4 * 2);
  const net = SMOKE.at;
  for (let j = 0, o = 0; j < h4; j += 1) for (let i = 0; i < w4; i += 1, o += 2) {
    const [x, y] = [i * 4 + 0.5 - cx, j * 4 + 0.5 - cy];
    let v = 0;
    let t = 0.15;
    if (comes > 0) {
      const r = (Math.sqrt(x * x + y * y) / focal) * size;
      v = comes * Math.exp(-by * Math.log(1 + (r / c) * (r / c)));
      t = 1 / (1 + (r / c) * 0.8);
    }
    if (webs.length > 0) {
     let g = 0;
     for (const web of webs) {
      const { grows, from: from1 } = web;
      const a = Math.max(0, Math.min(web.w - 1.001, (from1[0] / 2 + (x * right[0] + y * down[0]) / grows) / 4));
      const b = Math.max(0, Math.min(web.h - 1.001, (from1[1] / 2 + (x * right[1] + y * down[1]) / grows) / 4));
      const [k, l] = [a | 0, b | 0];
      const q = l * web.w + k;
      const [p, r] = [a - k, b - l];
      const m = (web.lit[q] * (1 - p) + web.lit[q + 1] * p) * (1 - r) + (web.lit[q + web.w] * (1 - p) + web.lit[q + web.w + 1] * p) * r;
      g += m > 1e-3 ? web.much * shows * Math.pow(Math.max(0, Math.min(1, (Math.log2(m) - from) / (to - from))), 1.7) : 0;
     }
      t = (t * v + 0.3 * g) / Math.max(1e-6, v + g);
      v = 1 - (1 - v) * (1 - g);
    }
    net[o] = v;
    net[o + 1] = v * t;
  }
  const [a0, a1, a2] = outer;
  const [b0, b1, b2] = [inner[0] - a0, inner[1] - a1, inner[2] - a2];
  for (let y = 0, i = 0; y < h; y += 1) {
    const f = (y & 3) / 4;
    const row = (y >> 2) * w4 * 2;
    const under = row + w4 * 2;
    const bayer = (y & 3) * 4;
    for (let x = 0; x < w; x += 1, i += 1) {
      const o = (x >> 2) * 2;
      const e = (x & 3) / 4;
      const v = (net[row + o] * (1 - e) + net[row + o + 2] * e) * (1 - f) + (net[under + o] * (1 - e) + net[under + o + 2] * e) * f;
      const s = ((v * 32 + BAYER[bayer + (x & 3)]) | 0) / 32;
      if (s <= 0) continue;
      const t = ((net[row + o + 1] * (1 - e) + net[row + o + 3] * e) * (1 - f) + (net[under + o + 1] * (1 - e) + net[under + o + 3] * e) * f) / v;
      const was = px[i];
      const [r0, g0, l0] = [was & 255, (was >>> 8) & 255, (was >>> 16) & 255];
      const [r1, g1, l1] = [r0 + (a0 + b0 * t - r0) * s, g0 + (a1 + b1 * t - g0) * s, l0 + (a2 + b2 * t - l0) * s];
      px[i] = (0xff000000 | ((l1 > l0 ? l1 : l0) << 16) | ((g1 > g0 ? g1 : g0) << 8) | (r1 > r0 ? r1 : r0)) >>> 0;
    }
  }
}
const SMOKE = { at: new Float32Array(0), light: new Float32Array(0), ink: new Uint8Array(0) };
/** The stars of its dwarfs and torn streams. `inks`: blue, white, amber, rose. Far off a whole dwarf is one mark, as bright as it is near. */
export function starsOver(px: Uint32Array, { stars }: Pick<Halo, 'stars'>, { at, right, down, ahead, focal, w, h, size, wide }: HaloEye, inks: readonly Ink[], share = 1, ground = 0): void {
  if (SMOKE.light.length !== w * h) Object.assign(SMOKE, { light: new Float32Array(w * h), ink: new Uint8Array(w * h) });
  const { light, ink } = SMOKE;
  light.fill(0);
  // (From where the galaxy is a mark they would lie round it as a ring, brighter than it: there they are gone.)
  const arcs = ease(Math.log2(3.4e6 / wide) / 1.3);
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
    const e = stars[o + 4] * (stars[o + 5] >= 100 && o % 5 !== 0 ? loose : 0.12 + 0.88 * loose) * (stars[o + 5] >= 100 ? arcs : close) * Math.min(1.6, (size / d) * (size / d));
    if (e > light[i] * 0.6) ink[i] = stars[o + 3];
    light[i] += e;
  }
  for (let i = 0; i < light.length; i += 1) if (light[i] > 0.03) px[i] = laidOver(px[i] || ground, inks[ink[i]], share * DRAWN.stars * (1 - Math.exp(-1.5 * light[i])));
}
const pow2 = (v: number): number => v * Math.sqrt(v);
