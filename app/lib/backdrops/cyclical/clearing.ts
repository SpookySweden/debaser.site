import { dye, mix, type Palette } from '../engine';
import { ease } from './cycle';
import { fft2 } from './fft';
import { along, BAYER, clamp01, dealt, doubled, HALF, halfIm, halfRe, HH, HW, lawA, longOf, patches, quarter, quarterK2, SH, SIZE, SW, TAU, wrap } from './soup-grid';

/**
 * The end of CYCLICAL OMEGA's hot soup (`soup.ts`): THE CLEARING, 4:39 to 4:58 of the default hour. A glowing fog in which light
 * could go nowhere turned to clear gas, and the light it held flew free in every direction (Luke, 2026-12-23: "the clearing part
 * needs work at 4:50").
 *
 * Each place has one moment at which it clears (`when`, 0 to 1, as many places in each moment): the empty places first, by luck, the
 * thickest threads last. The threads are the web's own of the moment the soup is over (`thread`), so the last of the fog lies on the
 * very threads that are seen next. All else is read from it: the fog, the bright lip where it is turning, the light that leaves.
 */
export const CLEARING = {
  way: 1 as 1 | 2 | 3,
  /** How far light goes while it clears, in squares. */
  flies: 105,
  /** How many moments its leaving is told in. */
  parts: 12,
  /** Ways 2 and 3: how many dots of light; way 2: how many set out together, from one place. */
  dots: 6400,
  together: 40,
};
export type Clearing = {
  /** When each square clears, and squares a unit of that (how far off the edge is, from how long ago it passed). */
  when: Float32Array;
  apart: Float32Array;
  /** What sound left: more matter on its circles. */
  rings: Float32Array;
  /** The places that clear in each part, as waves: where light sets out from then. */
  leaves: { re: Float64Array; im: Float64Array }[];
  /** Way 3's: where and when each sets out. */
  motes: { x: Float32Array; y: Float32Array; at: Float32Array; way: Float32Array };
  at: number;
  edge: Float32Array;
  light: Float32Array;
};

const unit = (a: Float32Array): Float32Array => {
  let [sum, two] = [0, 0];
  for (const v of a) sum += v;
  const mean = sum / a.length;
  for (const v of a) two += (v - mean) ** 2;
  const by = 1 / Math.sqrt(two / a.length + 1e-12);
  return a.map((v) => (v - mean) * by);
};
/** Smoothed by `s` squares, going round. */
function smooth(from: Float32Array, s: number): Float32Array {
  const [re, im] = [Float64Array.from(from), new Float64Array(SIZE)];
  fft2(re, im, SW, SH);
  for (let y = 0; y < SH; y += 1) for (let x = 0; x < SW; x += 1) {
    const k2 = ((TAU * Math.min(x, SW - x)) / SW) ** 2 + ((TAU * Math.min(y, SH - y)) / SH) ** 2;
    const keep = Math.exp((-k2 * s * s) / 2);
    re[y * SW + x] *= keep;
    im[y * SW + x] *= keep;
  }
  fft2(re, im, SW, SH, true);
  return Float32Array.from(re);
}

/** Made with the cycle's soup, a part at a time. */
export function* makeClearing(n: number, thread: Float32Array, rings: Float32Array): Generator<void, Clearing> {
  const near = unit(smooth(thread, 1.1));
  yield;
  const far = unit(smooth(thread, 5));
  yield;
  const ring = unit(rings);
  const [big, small] = [patches(9, 5, n * 7 + 5), patches(22, 11, n * 7 + 6)];
  const late = new Float32Array(SIZE);
  for (let y = 0; y < SH; y += 1) for (let x = 0; x < SW; x += 1) {
    const i = y * SW + x;
    // (Luck says where it opens first; near the threads only how thick they are.)
    const thin = 1 - ease(clamp01((near[i] + 0.1) / 1.3));
    late[i] = 1.25 * near[i] + 0.3 * far[i] + thin * (0.35 * ring[i] + 2.4 * (big(x, y) - 0.5) + 1.7 * (small(x, y) - 0.5));
  }
  const even = smooth(late, 0.8);
  yield;
  const order = Array.from({ length: SIZE }, (_, i) => i).sort((a, b) => even[a] - even[b]);
  const rank = new Float32Array(SIZE);
  order.forEach((i, k) => (rank[i] = k / (SIZE - 1)));
  const when = smooth(rank, 0.8);
  yield;
  const apart = new Float32Array(SIZE);
  for (let y = 0; y < SH; y += 1) for (let x = 0; x < SW; x += 1) {
    const [a, b] = [y * SW + ((x + 1) & (SW - 1)), y * SW + ((x - 1) & (SW - 1))];
    const [c, d] = [((y + 1) & (SH - 1)) * SW + x, ((y - 1) & (SH - 1)) * SW + x];
    apart[y * SW + x] = 1 / Math.max(0.022, Math.hypot(when[a] - when[b], when[c] - when[d]) / 2);
  }
  const leaves: Clearing['leaves'] = [];
  for (let part = 0; part < CLEARING.parts; part += 1) {
    const [re, im] = [new Float64Array(SIZE), new Float64Array(SIZE)];
    for (let i = 0; i < SIZE; i += 1) re[i] = Math.max(0, 1 - Math.abs(when[i] * CLEARING.parts - part - 0.5));
    fft2(re, im, SW, SH);
    re[0] = 0;
    leaves.push({ re: longOf(re), im: longOf(im) });
    yield;
  }
  const many = CLEARING.dots;
  const motes = { x: new Float32Array(many), y: new Float32Array(many), at: new Float32Array(many), way: new Float32Array(many) };
  for (let k = 0; k < many; k += 1) {
    const from = CLEARING.way === 2 ? Math.floor(k / CLEARING.together) : k;
    motes.x[k] = dealt(from, n, 21) * SW;
    motes.y[k] = dealt(from, n, 22) * SH;
    motes.at[k] = when[Math.floor(motes.y[k]) * SW + Math.floor(motes.x[k])];
    motes.way[k] = CLEARING.way === 2 ? ((k % CLEARING.together) / CLEARING.together + dealt(from, n, 23)) * TAU : dealt(k, n, 23) * TAU;
  }
  return { when, apart, rings: ring, leaves, motes, at: NaN, edge: new Float32Array(SIZE), light: new Float32Array(SIZE) };
}

/** A ring's waves: J0, by steps of a sixteenth. */
const J0 = Float32Array.from({ length: 6400 }, (_, k) => {
  let sum = 0;
  for (let j = 0; j < 128; j += 1) sum += Math.cos((k / 16) * Math.sin((Math.PI * (j + 0.5)) / 128));
  return sum / 128;
});

/** How far through the clearing it is at share `f`, as `when` counts (under 0: none yet; over 1: all). */
const reached = (went: number): number => -0.04 + 1.12 * (0.55 * went + 0.45 * went * went * (3 - 2 * went));
/** `went` at which `reached` comes to `p`. */
function wentAt(p: number): number {
  let [a, b] = [0, 1];
  for (let k = 0; k < 14; k += 1) {
    const m = (a + b) / 2;
    if (reached(m) < p) a = m;
    else b = m;
  }
  return a;
}
const LEFT = Array.from({ length: CLEARING.parts }, (_, k) => wentAt((k + 0.5) / CLEARING.parts));

function work(c: Clearing, f: number, went: number): void {
  if (c.at === f) return;
  c.at = f;
  const p = reached(went);
  const { edge, when, apart, light } = c;
  for (let i = 0; i < SIZE; i += 1) {
    const e = (p - when[i]) * apart[i];
    edge[i] = e < -12 ? -12 : e > 12 ? 12 : e;
  }
  if (CLEARING.way === 1) {
    // Each part's light, a ring as wide as it has flown, all in one picture of waves.
    halfRe.fill(0);
    halfIm.fill(0);
    c.leaves.forEach(({ re, im }, k) => {
      const since = went - LEFT[k];
      if (since <= 0) return;
      const r = CLEARING.flies * since;
      const loud = Math.min(1, since / 0.03) * (1 - since) ** 2;
      const wide = 1.2 + 1.6 * since;
      for (let q = 0; q < quarterK2.length; q += 1) {
        const at = Math.sqrt(quarterK2[q]) * r * 16;
        lawA[q] = loud * J0[Math.min(J0.length - 1, at | 0)] * Math.exp((-quarterK2[q] * wide * wide) / 2);
      }
      for (let i = 0; i < HALF; i += 1) {
        halfRe[i] += re[i] * lawA[quarter[i]];
        halfIm[i] += im[i] * lawA[quarter[i]];
      }
    });
    fft2(halfRe, halfIm, HW, HH, true);
    doubled(halfRe, 1, light);
    for (let i = 0; i < SIZE; i += 1) light[i] = ease(clamp01((light[i] - 0.025) * 2)) * 0.74;
  } else light.fill(0);
}

const FOGS = 20;
const LIPS = 8;
const GLOWS = 14;
const fogs = new Uint32Array(FOGS * LIPS);
const glows = new Uint32Array(GLOWS);
const rows = [0, 1, 2, 3].map(() => new Float32Array(SW));

/** Every cell of it: `tones`, how thick the soup is in each square; `hot`, `cool`: its inks. What it leaves at 0 is as empty as on any day. */
export function drawClearing(pixels: Uint32Array, w: number, h: number, view: { readonly s: number; readonly cx: number; readonly cy: number }, c: Clearing, tones: Float32Array, f: number, span: readonly [number, number], hot: number, cool: number, palette: Palette, ground: number): void {
  const went = along(f, span);
  work(c, f, went);
  const pale = mix(dye(palette, 'daffodil'), dye(palette, 'vellum'), 0.62);
  for (let k = 0; k < FOGS; k += 1) for (let l = 0; l < LIPS; l += 1) fogs[k * LIPS + l] = mix(mix(cool, hot, k / (FOGS - 1)), pale, (l / (LIPS - 1)) * 0.9);
  const [ember, gold] = [mix(dye(palette, 'deep-red'), dye(palette, 'tangerine'), 0.35), mix(dye(palette, 'tangerine'), dye(palette, 'daffodil'), 0.6)];
  for (let k = 0; k < GLOWS; k += 1) {
    const v = k / (GLOWS - 1);
    glows[k] = v < 0.45 ? mix(ground, ember, (v / 0.45) * 0.62) : v < 0.75 ? mix(mix(ground, ember, 0.62), gold, (v - 0.45) / 0.3) : mix(gold, pale, (v - 0.75) / 0.25);
  }
  const web = ease(clamp01((went - 0.3) / 0.7));
  const last = 1 - ease(clamp01((went - 0.8) / 0.2));
  const fields = [c.edge, tones, c.light, c.rings];
  const [edges, thick, lights, rings] = rows;
  for (let y = 0; y < h; y += 1) {
    const v = (view.cy + (y + 0.5 - h / 2) / view.s) * 2;
    const gy = (v - Math.floor(v)) * SH - 0.5;
    const y0 = Math.floor(gy);
    const ty = gy - y0;
    const [ra, rb] = [((y0 + SH) & (SH - 1)) * SW, ((y0 + 1) & (SH - 1)) * SW];
    for (let k = 0; k < fields.length; k += 1) for (let x = 0; x < SW; x += 1) rows[k][x] = fields[k][ra + x] + (fields[k][rb + x] - fields[k][ra + x]) * ty;
    const by = (y & 3) << 2;
    for (let x = 0; x < w; x += 1) {
      const u = view.cx + (x + 0.5 - w / 2) / view.s;
      const gx = (u - Math.floor(u)) * SW - 0.5;
      const x0 = Math.floor(gx);
      const t = gx - x0;
      const a = (x0 + SW) & (SW - 1);
      const b = (x0 + 1) & (SW - 1);
      const dots = BAYER[by | (x & 3)];
      const e = edges[a] + (edges[b] - edges[a]) * t;
      const i = y * w + x;
      if (e < (dots - 0.5) * 2.2) {
        const tone = thick[a] + (thick[b] - thick[a]) * t;
        const lip = e > -4.5 ? (1 + Math.min(0, e) / 4.5) ** 2 : 0;
        pixels[i] = fogs[Math.max(0, Math.min(FOGS - 1, (tone * (FOGS - 1) + dots) | 0)) * LIPS + Math.min(LIPS - 1, (lip * (LIPS - 1) + dots) | 0)];
        continue;
      }
      // Clear: the light on its way through it, the last of the skin, and the web coming out of the dark.
      const ring = Math.max(0, rings[a] + (rings[b] - rings[a]) * t);
      const glow = Math.max(0.85 / (1 + e * e * 0.35) - 0.06, (lights[a] + (lights[b] - lights[a]) * t) * clamp01(e / 0.8)) + 0.05 * ring;
      const g = Math.min(GLOWS - 1, (glow * last * (GLOWS - 1) + dots * 0.999) | 0);
      const was = pixels[i];
      const seen = web * clamp01(e / 3);
      if (was !== 0) pixels[i] = g > 0 ? mix(glows[g], was, seen * 0.5) : mix(ground, was, seen);
      else if (g > 0) pixels[i] = glows[g];
    }
  }
  if (CLEARING.way > 1) flights(pixels, w, h, view, c, went, last);
}

/** Ways 2 and 3: dots of light, each setting out as its place clears and going on straight, seen where it is clear. */
function flights(pixels: Uint32Array, w: number, h: number, view: { readonly s: number; readonly cx: number; readonly cy: number }, c: Clearing, went: number, last: number): void {
  const { x, y, at, way } = c.motes;
  const p = reached(went);
  const [ws, hs] = [view.s, view.s / 2];
  for (let k = 0; k < x.length; k += 1) {
    if (at[k] >= p) continue;
    const since = went - wentAt(at[k]);
    const far = since * CLEARING.flies;
    const loud = (1 - since * 1.4) * last;
    if (loud <= 0.08) continue;
    const [dx, dy] = [Math.cos(way[k]), Math.sin(way[k])];
    for (let tail = 0; tail < 4; tail += 1) {
      const [gx, gy] = [x[k] + dx * (far - tail * 0.45), y[k] + dy * (far - tail * 0.45)];
      if (tail * 0.45 > far) break;
      if (c.edge[(Math.floor(gy) & (SH - 1)) * SW + (Math.floor(gx) & (SW - 1))] < 1) continue;
      const sx = Math.floor(wrap(gx / SW - view.cx, 1) * ws + w / 2);
      const sy = Math.floor(wrap((gy / SH) * 0.5 - view.cy, 0.5) * 2 * hs + h / 2);
      if (sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
      pixels[sy * w + sx] = glows[Math.max(1, Math.floor(loud * (1 - tail * 0.24) * (GLOWS - 1)))];
    }
  }
}
