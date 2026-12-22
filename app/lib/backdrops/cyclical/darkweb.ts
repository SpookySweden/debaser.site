import { dye, mix, pixel, type Palette } from '../engine';
import { ease, STILL_FROM } from './cycle';
import { fft2 } from './fft';
import { GH, GW, H, W, type Cycle, type RailState } from './rails';

/**
 * THE DARK LAYER (Luke, 2026-12-22: "render an unseen visual layer that is akin to the dark matter web ... and then show its
 * affect in the form of bent starlight and whatever else would make most sense"; of the first pictures: "yes and keep working on
 * it, remember my inspirations regarding the jwst and roman"). One hidden layer under the whole picture, made from the dark
 * matter's own dots (`rails.ts`), and every sign of it read from here, none painted beside it.
 *
 * THE BENT LIGHT: a far sky of very many small galaxies, laid evenly, lies behind everything. Each cell of the screen looks along
 * its own line of sight, is turned aside by the layer's pull as real light is, and shows what is there. So light is only ever
 * moved: a far galaxy behind a thick knot is drawn out into an arc round it, or seen more than once; behind a thread it is
 * stretched along it; in a void it is as it is. An even sky stays even however it is bent, so no thread can glow.
 *
 * The web itself is drawn from the same layer by `darkweb-draw.ts`.
 *
 * Pure but for the buffer given and what is kept for a cycle; seeded, by the cycle's own moment: the same for everyone.
 */

/**
 * `strength`: how hard the layer bends. `halo`: how round and wide the pull of each bit of it is, in squares (each is a small
 * round halo, thickest at its middle, so a knot bends light round one centre). `even`: the longest waves left out (the whole sky
 * leaning one way is nothing you could see). `along`: how far its thickness is run together along the threads for drawing.
 */
export const LAYER = { strength: 0.95, halo: 0.8, even: 2.4, along: 8 };
/** How many layers a cycle: one each this share of it, eased from one to the next. */
const NOTCHES = 400;

const SIZE = GW * GH;
/**
 * `thick`: against even (0: as thick as it would be spread flat). `tall`: the same for drawing, run together along the threads,
 * as a logarithm, against what lies widely about it; `top`, the most of it. `tx`, `ty`: how far light is turned aside, in the
 * universe's units. `c2`, `s2`: the way ACROSS the thread, as twice its angle, as long as the thread is sure.
 */
export type Layer = { notch: number; top: number; thick: Float32Array; tall: Float32Array; tx: Float32Array; ty: Float32Array; c2: Float32Array; s2: Float32Array };
type Kept = { now: Layer; was: Layer | null; next: Layer | null; making: Generator<void, void> | null; at: number; from: number };
const KEPT = new WeakMap<object, Kept>();
const newLayer = (): Layer => ({ notch: -1, top: 0, thick: new Float32Array(SIZE), tall: new Float32Array(SIZE), tx: new Float32Array(SIZE), ty: new Float32Array(SIZE), c2: new Float32Array(SIZE), s2: new Float32Array(SIZE) });

function soften(a: Float32Array, tmp: Float32Array, passes: number): void {
  for (let pass = 0; pass < passes; pass += 1) {
    for (let y = 0; y < GH; y += 1) {
      const r = y * GW;
      for (let x = 0; x < GW; x += 1) tmp[r + x] = (a[r + ((x - 1) & (GW - 1))] + 2 * a[r + x] + a[r + ((x + 1) & (GW - 1))]) / 4;
    }
    for (let y = 0; y < GH; y += 1) {
      const u = ((y - 1) & (GH - 1)) * GW;
      const r = y * GW;
      const d = ((y + 1) & (GH - 1)) * GW;
      for (let x = 0; x < GW; x += 1) a[r + x] = (tmp[u + x] + 2 * tmp[r + x] + tmp[d + x]) / 4;
    }
  }
}

/** A field between its squares (`gx`, `gy` in squares). */
export function readAt(a: Float32Array, gx: number, gy: number): number {
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const [ax, ay] = [gx - ix, gy - iy];
  const [x0, x1] = [ix & (GW - 1), (ix + 1) & (GW - 1)];
  const [y0, y1] = [(iy & (GH - 1)) * GW, ((iy + 1) & (GH - 1)) * GW];
  return (a[y0 + x0] * (1 - ax) + a[y0 + x1] * ax) * (1 - ay) + (a[y1 + x0] * (1 - ax) + a[y1 + x1] * ax) * ay;
}

/** The way along the thread at a place in the layer (squares), into `way`; how sure it is of it, 0 to 1. */
export const way = { x: 1, y: 0, sure: 0 };
export function wayAt(layer: Layer, gx: number, gy: number): void {
  const co = readAt(layer.c2, gx, gy);
  const si = readAt(layer.s2, gx, gy);
  way.sure = Math.min(1, Math.sqrt(co * co + si * si));
  const cosine = way.sure > 1e-6 ? co / Math.sqrt(co * co + si * si) : 1;
  way.y = Math.sqrt(Math.max(0, (1 + cosine) / 2));
  way.x = si < 0 ? Math.sqrt(Math.max(0, (1 - cosine) / 2)) : -Math.sqrt(Math.max(0, (1 - cosine) / 2));
}

/** The layer made from where the dark matter's dots are now. */
function* makeLayer(out: Layer, notch: number, cycle: Cycle, rails: RailState): Generator<void, void> {
  const { thick, tall, tx, ty, c2, s2 } = out;
  const n = cycle.goo.n;
  out.notch = notch;
  thick.fill(0);
  let left = 0;
  for (let i = 0; i < n; i += 1) {
    if (rails.gooIn[i] === 1) continue;
    left += 1;
    // Shared between the four squares about it, so that nothing jumps as a dot crosses a line.
    const px = rails.gooX[i] * (GW / W) - 0.5;
    const py = rails.gooY[i] * (GH / H) - 0.5;
    const ix = Math.floor(px);
    const iy = Math.floor(py);
    const [ax, ay] = [px - ix, py - iy];
    const [x0, x1] = [ix & (GW - 1), (ix + 1) & (GW - 1)];
    const [y0, y1] = [(iy & (GH - 1)) * GW, ((iy + 1) & (GH - 1)) * GW];
    thick[y0 + x0] += (1 - ax) * (1 - ay);
    thick[y0 + x1] += ax * (1 - ay);
    thick[y1 + x0] += (1 - ax) * ay;
    thick[y1 + x1] += ax * ay;
  }
  yield;
  const even = n / SIZE;
  const mean = left / SIZE;
  const re = new Float64Array(SIZE);
  const im = new Float64Array(SIZE);
  for (let i = 0; i < SIZE; i += 1) {
    re[i] = (thick[i] - mean) / even;
    thick[i] = thick[i] / even - 1;
  }

  // For drawing: smoothed, and against what lies widely about it, in part, so that a thin thread in a void stands out too.
  const rough = Float32Array.from(thick);
  soften(rough, tx, 4);
  for (let i = 0; i < SIZE; i += 1) rough[i] = Math.log(1 + Math.max(-0.92, rough[i]));
  ty.set(rough);
  yield;
  soften(ty, tx, 15);
  yield;
  soften(ty, tx, 15);
  yield;
  for (let i = 0; i < SIZE; i += 1) rough[i] -= 0.5 * ty[i];
  // Which way its threads run, by its slopes about each place.
  const sum = new Float32Array(SIZE);
  for (let y = 0; y < GH; y += 1) {
    const u = ((y - 1) & (GH - 1)) * GW;
    const r = y * GW;
    const d = ((y + 1) & (GH - 1)) * GW;
    for (let x = 0; x < GW; x += 1) {
      const sx = (rough[r + ((x + 1) & (GW - 1))] - rough[r + ((x - 1) & (GW - 1))]) / 2;
      const sy = (rough[d + x] - rough[u + x]) / 2;
      c2[r + x] = sx * sx - sy * sy;
      s2[r + x] = 2 * sx * sy;
      sum[r + x] = sx * sx + sy * sy;
    }
  }
  soften(c2, tx, 4);
  soften(s2, tx, 4);
  soften(sum, tx, 4);
  for (let i = 0; i < SIZE; i += 1) {
    c2[i] /= sum[i] + 1e-4;
    s2[i] /= sum[i] + 1e-4;
  }
  yield;
  // Run together along them, so that a row of beads is one thread and its end thins to nothing.
  for (let y = 0; y < GH; y += 1) {
    if (y % 8 === 7) yield;
    for (let x = 0; x < GW; x += 1) {
      const i = y * GW + x;
      let all = rough[i];
      let weight = 1;
      for (let side = -1; side <= 1; side += 2) {
        let [gx, gy, ux, uy] = [x, y, 0, 0];
        for (let q = 1; q <= LAYER.along; q += 1) {
          wayAt(out, gx, gy);
          const turn = q === 1 ? side : way.x * ux + way.y * uy < 0 ? -1 : 1;
          ux = way.x * turn;
          uy = way.y * turn;
          gx += ux;
          gy += uy;
          const share = (1 - q / (LAYER.along + 1)) * way.sure;
          all += readAt(rough, gx, gy) * share;
          weight += share;
        }
      }
      tall[i] = all / weight;
    }
  }
  soften(tall, tx, 3);
  out.top = 0;
  for (let i = 0; i < SIZE; i += 1) if (tall[i] > out.top) out.top = tall[i];

  yield;
  // How light is turned: the slope of the pull's own depth, whose curve is twice the thickness (the thin lens of the textbooks).
  fft2(re, im, GW, GH);
  yield;
  const [br, bi] = [new Float64Array(SIZE), new Float64Array(SIZE)];
  for (let v = 0; v < GH; v += 1) {
    const ky = ((v <= GH / 2 ? v : v - GH) * 2 * Math.PI) / H;
    for (let u = 0; u < GW; u += 1) {
      const kx = ((u <= GW / 2 ? u : u - GW) * 2 * Math.PI) / W;
      const i = v * GW + u;
      const k2 = kx * kx + ky * ky;
      if (k2 === 0) {
        re[i] = im[i] = 0;
        continue;
      }
      const k = Math.sqrt(k2);
      const by = (2 * LAYER.strength * Math.exp((-k * LAYER.halo) / GW) * (1 - Math.exp(-((k / (2 * Math.PI) / LAYER.even) ** 2)))) / k2;
      const [a, b] = [re[i], im[i]];
      re[i] = by * kx * b;
      im[i] = -by * kx * a;
      br[i] = by * ky * b;
      bi[i] = -by * ky * a;
    }
  }
  yield;
  fft2(re, im, GW, GH, true);
  yield;
  fft2(br, bi, GW, GH, true);
  for (let i = 0; i < SIZE; i += 1) {
    tx[i] = re[i];
    ty[i] = br[i];
  }
}

/** How long one layer takes to give way to the next (a share of the cycle), once it is made. */
const EASES = 1 / NOTCHES;
/**
 * The layer at this moment, and how far it has gone over from the one before (`over`, 0 to 1). Made a slice a picture, the one
 * before staying until it is whole; all at once the first time, and after a jump along the cycle.
 */
export function layerOf(cycle: Cycle, rails: RailState): { now: Layer; was: Layer | null; over: number } {
  const f = Math.min(rails.f, STILL_FROM);
  const notch = Math.floor(f * NOTCHES);
  let kept = KEPT.get(cycle);
  if (kept === undefined) KEPT.set(cycle, (kept = { now: newLayer(), was: null, next: null, making: null, at: NaN, from: -1 }));
  const jump = kept.now.notch < 0 || Math.abs(notch - kept.now.notch) > 3;
  if (kept.at !== rails.f || jump) {
    kept.at = rails.f;
    const over = kept.was === null || f < kept.from ? 1 : (f - kept.from) / EASES;
    if (kept.making === null && kept.now.notch !== notch && (over >= 1 || jump)) {
      kept.next = kept.was ?? newLayer();
      kept.was = null;
      kept.making = makeLayer(kept.next, notch, cycle, rails);
    }
    while (kept.making !== null) {
      if (kept.making.next().done === true) {
        const had = kept.now;
        kept.now = kept.next as Layer;
        kept.was = jump ? null : had;
        kept.next = null;
        kept.making = null;
        kept.from = f;
      }
      if (!jump) break;
    }
  }
  return { now: kept.now, was: kept.was, over: kept.was === null ? 1 : Math.max(0, Math.min(1, (f - kept.from) / EASES)) };
}

/* ---------------------------------------------------------------- the far sky */

/** The far sky, a patch that repeats: `TILE` cells across and half as many down; how many far galaxies a patch, and how it moves against the web. */
const TILE = 1024;
const TALL = 512;
export const FAR = { count: 17000, pace: 0.55, power: 0.4, light: 1.7 };
const TONES = 6;
/** The far galaxies' dyes, the farthest (the small ones) first: reddened by distance, then paler, the few near ones cream or young blue. */
const DYES: readonly Parameters<typeof dye>[1][] = ['coral', 'salmon', 'sepia-paper', 'tangerine', 'moon-ink', 'vellum', 'vellum', 'light-blue'];

export function dealt(a: number, b: number, c: number): number {
  let v = Math.imul(a ^ 0x2f8a5c31, 0x9e3779b1) ^ Math.imul(b + 0x3c6ef372, 0x85ebca6b) ^ Math.imul(c + 0x1b873593, 0xc2b2ae35);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
  return (v ^ (v >>> 15)) >>> 0;
}

/** Each square: 0 nothing, else 1 + the dye by `TONES` and the tone; and the far galaxy's luck, by which it comes and goes. */
let sky: { ink: Uint8Array; luck: Uint8Array } | null = null;
function skyOf(): { ink: Uint8Array; luck: Uint8Array } {
  if (sky !== null) return sky;
  const ink = new Uint8Array(TILE * TALL);
  const luck = new Uint8Array(TILE * TALL);
  const cols = Math.round(Math.sqrt(FAR.count * 2));
  const rows = Math.round(cols / 2);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const a = dealt(c, r, 1);
      const b = dealt(c, r, 2);
      const d = dealt(c, r, 3);
      const x = ((c + (a & 1023) / 1024) / cols) * TILE;
      const y = ((r + ((a >>> 10) & 1023) / 1024) / rows) * TALL;
      // Very many small faint ones, fewer the bigger, as in a real deep picture: a size by a power of its luck.
      const u = ((b & 1023) + 1) / 1024;
      const long = Math.min(3.4, 0.5 * u ** -0.34);
      const flat = 0.28 + 0.72 * (((b >>> 10) & 255) / 255);
      const lean = (((b >>> 18) & 255) / 255) * Math.PI;
      const [cs, sn] = [Math.cos(lean), Math.sin(lean)];
      const near = Math.min(1, (long - 0.5) / 2);
      const dyeAt = Math.min(DYES.length - 1, Math.floor(near * 4 + ((d & 255) / 255) * 4.4));
      const base = 1 + dyeAt * TONES;
      const heart = 0.5 + 1.5 * ((d >>> 8) & 255) / 255 + 3.2 * near;
      const reach = Math.ceil(long + 1);
      for (let dy = -reach; dy <= reach; dy += 1) {
        for (let dx = -reach; dx <= reach; dx += 1) {
          const [gx, gy] = [Math.floor(x) + dx, Math.floor(y) + dy];
          const [ox, oy] = [gx + 0.5 - x, gy + 0.5 - y];
          const along = (ox * cs + oy * sn) / Math.max(0.6, long);
          const across = (oy * cs - ox * sn) / Math.max(0.6, long * flat);
          const off = Math.sqrt(along * along + across * across);
          if (off > 1) continue;
          const i = (gy & (TALL - 1)) * TILE + (gx & (TILE - 1));
          // A bright heart and a soft edge.
          const t = Math.max(0, Math.min(TONES - 1, Math.floor(long < 0.9 ? heart : heart * (1 - 0.8 * off) + 0.4)));
          if (ink[i] !== 0 && (ink[i] - 1) % TONES >= t) continue;
          ink[i] = base + t;
          luck[i] = a >>> 24;
        }
      }
    }
  }
  return (sky = { ink, luck });
}

const luma = (p: number): number => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
const BLACK = pixel(0, 0, 0);
let inks: { palette: Palette | null; ground: number; light: number; far: Uint32Array } = { palette: null, ground: -1, light: -1, far: new Uint32Array(0) };
function inksOf(palette: Palette, ground: number, light: number): Uint32Array {
  if (inks.palette === palette && inks.ground === ground && inks.light === light) return inks.far;
  const far = new Uint32Array(1 + DYES.length * TONES);
  // Measured against a young galaxy not yet burning, the faintest fresh dot of the web; only the hearts of the few big ones pass it.
  const cap = Math.max(12, luma(mix(BLACK, dye(palette, 'light-blue'), 0.62)) - luma(ground)) * FAR.light * light;
  for (let k = 0; k < DYES.length; k += 1) {
    const c = dye(palette, DYES[k]);
    const room = luma(c) - luma(ground);
    for (let t = 0; t < TONES; t += 1) far[1 + k * TONES + t] = mix(ground, c, room <= 0 ? 0.35 : Math.min(0.85, (cap * (0.14 + 0.86 * (t / (TONES - 1)) ** 1.5)) / room));
  }
  inks = { palette, ground, light, far };
  return far;
}

/** A view, as `darkmatter.ts`'s `DarkView`. */
export type LayerView = { readonly s: number; readonly z: number; readonly cx: number; readonly cy: number; readonly k?: number };

/** The four shares of a smooth curve through a row of squares (a cubic B-spline), and of its slope. */
export function curve(t: number, out: Float64Array): void {
  const u = 1 - t;
  out[0] = (u * u * u) / 6;
  out[1] = (3 * t * t * t - 6 * t * t + 4) / 6;
  out[2] = (3 * u * u * u - 6 * u * u + 4) / 6;
  out[3] = (t * t * t) / 6;
  out[4] = (-u * u) / 2;
  out[5] = (3 * t * t - 4 * t) / 2;
  out[6] = (-3 * u * u + 4 * u) / 2;
  out[7] = (t * t) / 2;
}

/** How much of the far sky is alight: none before this universe's own first suns, all of it a little after, and going out as the last of them do. */
export const farLit = (f: number): number => ease((f - 0.25) / 0.08) * (1 - ease((f - 0.62) / 0.1));

let rowX = new Float32Array(GW + 6);
let rowY = new Float32Array(GW + 6);
/** The bend is worked out at every fourth cell of a row and run straight between. */
const STEP = 4;
let turnX = new Float32Array(0);
let turnY = new Float32Array(0);

/** The far sky kept between pictures: what each cell sees, and what it was last worked out for. */
type Seen = { w: number; h: number; s: number; cx: number; cy: number; palette: Palette | null; ground: number; light: number; band: number; ink: Uint32Array };
const SEEN = new WeakMap<object, Seen>();
/** Into how many bands the far sky is cut: at rest one is looked at afresh each picture. */
const BANDS = 10;
/** The far sky, laid where nothing nearer is lit: looked at whole when the view moves, a band a picture at rest. Returns the cells lit. */
export function drawBent(pixels: Uint32Array, w: number, h: number, view: LayerView, cycle: Cycle, rails: RailState, palette: Palette, ground: number, light: number): number {
  let seen = SEEN.get(cycle);
  if (seen === undefined) SEEN.set(cycle, (seen = { w: 0, h: 0, s: 0, cx: 0, cy: 0, palette: null, ground: -1, light: -1, band: 0, ink: new Uint32Array(0) }));
  // (As space spreads the view steps a fraction of a cell at a time: that is still at rest.)
  const rest = seen.w === w && seen.h === h && seen.palette === palette && seen.ground === ground && Math.abs(seen.s / view.s - 1) < 0.004 && Math.hypot(seen.cx - view.cx, seen.cy - view.cy) * view.s < 0.5;
  if (!rest) {
    if (seen.ink.length !== w * h) seen.ink = new Uint32Array(w * h);
    seen.ink.fill(0);
    lookBent(seen.ink, w, h, view, cycle, rails, palette, ground, light);
    Object.assign(seen, { w, h, s: view.s, cx: view.cx, cy: view.cy, palette, ground, light, band: 0 });
  } else {
    const from = Math.floor((seen.band * h) / BANDS);
    const to = Math.floor(((seen.band + 1) * h) / BANDS);
    seen.ink.fill(0, from * w, to * w);
    lookBent(seen.ink, w, h, view, cycle, rails, palette, ground, light, 1, from, to);
    seen.band = (seen.band + 1) % BANDS;
    if (seen.band === 0) Object.assign(seen, { s: view.s, cx: view.cx, cy: view.cy });
  }
  const { ink } = seen;
  let lit = 0;
  for (let i = 0; i < pixels.length; i += 1) {
    if (ink[i] === 0 || pixels[i] !== 0) continue;
    pixels[i] = ink[i];
    lit += 1;
  }
  return lit;
}

/** The far sky, each cell of rows `rowFrom` to `rowTo` seen along its own bent line of sight. `bends` 0: as it would be with no web (the checks). Returns the cells lit. */
export function lookBent(pixels: Uint32Array, w: number, h: number, view: LayerView, cycle: Cycle, rails: RailState, palette: Palette, ground: number, light: number, bends = 1, rowFrom = 0, rowTo = h): number {
  const { now, was, over } = layerOf(cycle, rails);
  const { ink, luck } = skyOf();
  const far = inksOf(palette, ground, Math.round(light * 20) / 20);
  const k = view.k ?? 1;
  // The higher the view, the farther behind the web the far sky lies, and the more the same web turns its light.
  const hard = bends * (1 + 1.1 * (1 - ease(Math.log(view.z / 0.4) / Math.log(5))));
  // How much the far sky has grown with the zoom and slid with the view: it lies far behind, so less than the web in both.
  const grown = view.z ** FAR.power;
  const octave = Math.floor(Math.log2(grown));
  const part = Math.log2(grown) - octave;
  const pan = (view.s / view.z / k) * FAR.pace;
  const s = view.s;
  const [toX, toY] = [GW / W, GH / H];
  let lit = 0;
  // Two sets of it: the one spreading out as you come, going, and a finer one coming.
  const sets = [0, 1].map((set) => ({
    by: 2 ** (set - part),
    ox: view.cx * pan * 2 ** (octave + set) + (dealt(octave + set + 64, 7, 7) % TILE),
    oy: view.cy * pan * 2 ** (octave + set) + (dealt(octave + set + 64, 8, 8) % TALL),
    share: 256 * (set === 0 ? 1 - part : part),
  }));
  // From far off fewer of them, so that the web and its galaxies have dark behind them.
  const cap = Math.min(1, light * 1.6) * 256 * (0.55 + 0.45 * ease(Math.log(view.z / 0.4) / Math.log(3)));
  const both = part > 0;
  // (A whole number of patches added, so that every place is well over 0.)
  const far0 = 64 * TILE;
  const [by0, by1] = [sets[0].by, sets[1].by];
  const [ox0, ox1] = [sets[0].ox - TILE * Math.floor(sets[0].ox / TILE) + far0, sets[1].ox - TILE * Math.floor(sets[1].ox / TILE) + far0];
  const [oy0, oy1] = [sets[0].oy - TALL * Math.floor(sets[0].oy / TALL) + far0, sets[1].oy - TALL * Math.floor(sets[1].oy / TALL) + far0];
  const [cut0, cut1] = [Math.min(sets[0].share, cap), Math.min(sets[1].share, cap)];
  const c = new Float64Array(8);
  const fromX = (view.cx + (0.5 - w / 2) / s) * toX - 0.5;
  const stepX = toX / s;
  const first = Math.floor(fromX) - 1;
  const last = Math.floor(fromX + stepX * (w + STEP)) + 2;
  if (rowX.length < last - first + 2) {
    rowX = new Float32Array(last - first + 2);
    rowY = new Float32Array(last - first + 2);
  }
  const knots = Math.ceil(w / STEP) + 1;
  if (turnX.length < knots) {
    turnX = new Float32Array(knots);
    turnY = new Float32Array(knots);
  }
  for (let y = rowFrom; y < rowTo; y += 1) {
    const gy = (view.cy + (y + 0.5 - h / 2) / s) * toY - 0.5;
    const iy = Math.floor(gy);
    curve(gy - iy, c);
    const rows = [0, 1, 2, 3].map((j) => ((iy - 1 + j) & (GH - 1)) * GW);
    for (let q = first; q <= last; q += 1) {
      const x = q & (GW - 1);
      let vx = 0;
      let vy = 0;
      for (let j = 0; j < 4; j += 1) {
        const i = rows[j] + x;
        vx += c[j] * (was === null ? now.tx[i] : now.tx[i] * over + was.tx[i] * (1 - over));
        vy += c[j] * (was === null ? now.ty[i] : now.ty[i] * over + was.ty[i] * (1 - over));
      }
      rowX[q - first] = vx * s * hard;
      rowY[q - first] = vy * s * hard;
    }
    for (let n = 0; n < knots; n += 1) {
      const g = fromX + stepX * n * STEP - first;
      const ix = (g | 0) - 1;
      curve(g - ix - 1, c);
      turnX[n] = rowX[ix] * c[0] + rowX[ix + 1] * c[1] + rowX[ix + 2] * c[2] + rowX[ix + 3] * c[3];
      turnY[n] = rowY[ix] * c[0] + rowY[ix + 1] * c[1] + rowY[ix + 2] * c[2] + rowY[ix + 3] * c[3];
    }
    const row = y * w;
    const atY = y + 0.5 - h / 2;
    // Four cells at a time, the bend run straight between.
    for (let n = 0; n < knots - 1; n += 1) {
      let tx = turnX[n];
      let ty = turnY[n];
      const byX = (turnX[n + 1] - tx) / STEP;
      const byY = (turnY[n + 1] - ty) / STEP;
      const end = Math.min(w, (n + 1) * STEP);
      for (let x = n * STEP; x < end; x += 1, tx += byX, ty += byY) {
        if (pixels[row + x] !== 0) continue;
        // Where this cell's line of sight ends up: turned aside by the layer in front.
        const bx = x + 0.5 - w / 2 - tx;
        const by = atY - ty;
        // The finer set first, then the one spreading out. (Far from 0, so that cutting is rounding down.)
        if (both) {
          const at = (((by * by1 + oy1) | 0) & (TALL - 1)) * TILE + (((bx * by1 + ox1) | 0) & (TILE - 1));
          const seen = ink[at];
          if (seen !== 0 && luck[at] < cut1) {
            pixels[row + x] = far[seen];
            lit += 1;
            continue;
          }
        }
        const at = (((by * by0 + oy0) | 0) & (TALL - 1)) * TILE + (((bx * by0 + ox0) | 0) & (TILE - 1));
        const seen = ink[at];
        if (seen === 0 || luck[at] >= cut0) continue;
        pixels[row + x] = far[seen];
        lit += 1;
      }
    }
  }
  return lit;
}

/** How thick the web is at a place of the universe, against even (0: as if it were spread flat, 1: twice that, -1: nothing): for whatever weighs what is there. */
export function weightAt(cycle: Cycle, rails: RailState, x: number, y: number): number {
  const { now, was, over } = layerOf(cycle, rails);
  const [gx, gy] = [x * (GW / W) - 0.5, y * (GH / H) - 0.5];
  const here = readAt(now.thick, gx, gy);
  return was === null ? here : here * over + readAt(was.thick, gx, gy) * (1 - over);
}
