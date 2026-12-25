import { FINE } from './web-hull';
import { ease, LATTICES } from './web-ripples';
import type { Run } from './web-zoom';
import { D, H, W } from './web-zoom-law';

/**
 * ONE WEB OUT OF TWO: the page's loose points and the woven web are the same matter by the same ripples, but fall by two laws (`web-cloth.ts`, `web-zoom.ts`), and a rope stands some hundredths of a map elsewhere in the
 * one than in the other. So before the woven web takes over THE POWDER GLIDES to where that has the same matter: a smooth field over places in the page's web, the mean way from where that has a piece of the block's cloth to where the block's
 * run has it, slid as the patch is. The same for every point, and nothing where one steers, for there the patch is laid over the page's web already.
 */
export const GLIDE = { /** Squares along the block, and beside it, where it dies away: out there lies another web than the block shown again. As wide as the boxes of the page's points: at the corners of a box it is read, and between them for each point (`field_in` in kernel.c); read for every point by itself it cost half a picture. */ squares: 16, beside: 2, /** Where hardly anything lies, by what lies farther about: so much of that. */ wider: 0.02, /** From what depth on they go, and over how long. */ from: 0.6, over: 0.35, /** So far has a patch come when they are there; and so far beside the block what one looks at may lie for the web to give way. */ goes: 0.65, outside: 0.05, /** The fewest pictures in which the web gives way to the woven one; how deep the layer is that is left of it, before and behind (picture widths, as `THROW` has it), and how much brighter it is then. */ gives: 90, half: 0.17, bright: 2.5 };
const { squares: N, beside: B } = GLIDE;
/** Its places each way, four numbers a place (the fourth is 0), and where the first lies in the block. */
export const GLIDES = { dim: [N + 2 * B + 1, N / 2 + 2 * B + 1, N / 2 + 2 * B + 1] as const, from: [-B / N, -B / N, -D / 2 - B / N] as const };

/** The field of a patch. `off`: the page's web, as far as each piece has gone; `whole`: the block's run; `slide`: how far the patch is slid. */
export function glideOf(whole: Run, off: Int16Array, slide: readonly number[]): Float32Array {
  const l = LATTICES[1];
  const [nx, ny, nz] = l.dim;
  const step = Math.round(whole.d / l.cell);
  const box = [W, H, D];
  const dim = [N, N / 2, N / 2];
  const { q, r, dots, middle } = whole;
  const sum: Float32Array = new Float32Array(dim[0] * dim[1] * dim[2] * 4);
  const [there, way, f, t] = [0, 1, 2, 3].map(() => [0, 0, 0]);
  for (let i = 0, o = 0; i < q.length; i += 3) for (let z = 0; z < r; z += 1) for (let y = 0; y < r; y += 1) for (let x = 0; x < r; x += 1, o += 4) {
    const s = [(q[i] * r + x) * step + (step >> 1), (q[i + 1] * r + y) * step + (step >> 1), (q[i + 2] * r + z) * step + (step >> 1)];
    const j = ((s[2] + nz / 2) * ny + s[1]) * nx + s[0];
    for (let c = 0; c < 3; c += 1) {
      there[c] = s[c] * l.cell + (off[j * 3 + c] * l.cell) / FINE;
      const e = dots[o + c] + middle[c] + slide[c] - there[c];
      way[c] = e - box[c] * Math.round(e / box[c]);
      const u = (there[c] + (c === 2 ? D / 2 : 0)) * N;
      f[c] = Math.floor(u);
      t[c] = u - f[c];
    }
    for (let c = 0; c < 8; c += 1) {
      const part = (c & 1 ? t[0] : 1 - t[0]) * ((c >> 1) & 1 ? t[1] : 1 - t[1]) * (c >> 2 ? t[2] : 1 - t[2]);
      const at = (((f[2] + (c >> 2)) & (dim[2] - 1)) * dim[1] + ((f[1] + ((c >> 1) & 1)) & (dim[1] - 1))) * dim[0] + ((f[0] + (c & 1)) & (dim[0] - 1));
      for (let k = 0; k < 3; k += 1) sum[at * 4 + k] += part * way[k];
      sum[at * 4 + 3] += part;
    }
  }
  /** Run together with its neighbours (a quarter, a half, a quarter), once each way. */
  const softer = (list: Float32Array): Float32Array => {
    let now: Float32Array = list;
    for (const [c, s] of [[0, 1], [1, dim[0]], [2, dim[0] * dim[1]]]) {
      const next = new Float32Array(now.length);
      for (let i = 0; i < now.length / 4; i += 1) {
        const x = Math.floor(i / s) % dim[c];
        const [a, b] = [x === 0 ? i + s * (dim[c] - 1) : i - s, x === dim[c] - 1 ? i - s * (dim[c] - 1) : i + s];
        for (let k = 0; k < 4; k += 1) next[i * 4 + k] = (now[a * 4 + k] + 2 * now[i * 4 + k] + now[b * 4 + k]) / 4;
      }
      now = next;
    }
    return now;
  };
  let far = sum;
  for (let k = 0; k < 6; k += 1) far = softer(far);
  const [mx, my, mz] = GLIDES.dim;
  const out = new Float32Array(mx * my * mz * 4);
  for (let z = 0, o = 0; z < mz; z += 1) for (let y = 0; y < my; y += 1) for (let x = 0; x < mx; x += 1, o += 4) {
    const s = [x - B, y - B, z - B];
    const beside = Math.max(...s.map((v, c) => Math.max(-v, v - dim[c], 0)));
    const at = ((s[2] & (dim[2] - 1)) * dim[1] + (s[1] & (dim[1] - 1))) * dim[0] + (s[0] & (dim[0] - 1));
    const much = sum[at * 4 + 3] + GLIDE.wider * far[at * 4 + 3];
    if (much > 0) for (let k = 0; k < 3; k += 1) out[o + k] = ((sum[at * 4 + k] + GLIDE.wider * far[at * 4 + k]) / much) * ease(1 - beside / B);
  }
  return out;
}
/** How far what lies at a place goes by it. */
export function glidesAt(field: Float32Array, place: readonly number[]): [number, number, number] {
  const out: [number, number, number] = [0, 0, 0];
  const { dim, from } = GLIDES;
  const u = place.map((v, c) => Math.max(0, Math.min(dim[c] - 1.001, (v - from[c]) * N)));
  const f = u.map(Math.floor);
  for (let c = 0; c < 8; c += 1) {
    const part = [0, 1, 2].reduce((much, k) => much * ((c >> k) & 1 ? u[k] - f[k] : 1 - u[k] + f[k]), 1);
    const at = ((f[2] + (c >> 2)) * dim[1] + f[1] + ((c >> 1) & 1)) * dim[0] + f[0] + (c & 1);
    for (let k = 0; k < 3; k += 1) out[k] += part * field[at * 4 + k];
  }
  return out;
}
/** Several, each so much, as one: while a patch takes another's place. `far`: the farthest any point goes. */
export type Glide = { field: Float32Array; much: number; far: number };
const FAR = new WeakMap<Float32Array, number>();
const farOf = (field: Float32Array): number => {
  let far = FAR.get(field);
  if (far === undefined) {
    far = 0;
    for (let i = 0; i < field.length; i += 4) far = Math.max(far, field[i] * field[i] + field[i + 1] * field[i + 1] + field[i + 2] * field[i + 2]);
    FAR.set(field, (far = Math.sqrt(far)));
  }
  return far;
};
export type Glides = readonly { field: Float32Array; much: number }[];
export function glideNow(all: Glides): Glide | undefined {
  if (all.length === 0) return undefined;
  const far = all.reduce((most, { field, much }) => Math.max(most, farOf(field) * much), 0);
  if (all.length === 1) return { ...all[0], far };
  const field = new Float32Array(all[0].field.length);
  for (const one of all) for (let i = 0; i < field.length; i += 1) field[i] += one.field[i] * one.much;
  return { field, much: 1, far };
}
