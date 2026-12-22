import { dye, mix, pixel, type Palette } from '../engine';
import { ease, STILL_FROM } from './cycle';
import { fft2 } from './fft';
import { GH, GW, H, W, type Cycle, type RailState } from './rails';

/**
 * THE DARK LAYER (Luke, 2026-12-22: "render an unseen visual layer that is akin to the dark matter web ... and then show its
 * affect in the form of bent starlight and whatever else would make most sense. the dark matter web itself can be shown at times
 * where its most relevant too"). One hidden layer under the whole picture, made from the dark matter's own dots (`rails.ts`), and
 * every sign of it read from here, none painted beside it.
 *
 * THE BENT LIGHT: a far sky of faint small galaxies, laid evenly, lies behind everything. Each cell of the screen looks along its
 * own line of sight, is turned aside by the layer's pull as real light is (`turnAt`), and shows what is there. So light is only
 * ever moved: a far galaxy behind a thick knot is drawn out into an arc round it, or seen twice; behind a thread it is stretched
 * along it; in a void it is a plain speck. An even sky stays even however it is bent, so no thread can glow.
 *
 * THE WEB SHOWN: at its few moments the layer itself is drawn (`drawWeb`): a dull grey body with a lit side and a shaded side,
 * nothing like light. It comes up at the knots first and runs out along the threads, and goes back the way it came.
 *
 * Pure but for the buffer given and what is kept for a cycle; seeded, by the cycle's own moment: the same for everyone.
 */

/** `strength`: how hard the layer bends (1: a square twice as thick as even bends as a sheet that focuses at half its depth would). `soft`: passes of smoothing. `even`: the longest waves left out (the whole sky leaning one way bends nothing you could see). */
export const LAYER = { strength: 0.45, soft: 2, even: 2.2 };
/** How many layers a cycle: one each this share of it, eased from one to the next. */
const NOTCHES = 400;

const SIZE = GW * GH;
/** `thick`: against even (0: as thick as it would be spread flat). `tx`, `ty`: how far light is turned aside, in the universe's units. */
/** `tall`: the thickness smoothed for drawing, as a logarithm (0: even), and `top`, the most of it. */
export type Layer = { notch: number; top: number; thick: Float32Array; tall: Float32Array; tx: Float32Array; ty: Float32Array };
type Kept = { now: Layer; was: Layer | null };
const KEPT = new WeakMap<object, Kept>();
const newLayer = (): Layer => ({ notch: -1, top: 0, thick: new Float32Array(SIZE), tall: new Float32Array(SIZE), tx: new Float32Array(SIZE), ty: new Float32Array(SIZE) });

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

/** The layer made from where the dark matter's dots are now. */
function makeLayer(out: Layer, notch: number, cycle: Cycle, rails: RailState): void {
  const { thick, tall, tx, ty } = out;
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
  soften(thick, tx, LAYER.soft);
  const even = n / SIZE;
  const mean = left / SIZE;
  const re = new Float64Array(SIZE);
  const im = new Float64Array(SIZE);
  for (let i = 0; i < SIZE; i += 1) {
    re[i] = (thick[i] - mean) / even;
    thick[i] = thick[i] / even - 1;
  }
  tall.set(thick);
  soften(tall, tx, 2);
  for (let i = 0; i < SIZE; i += 1) tall[i] = Math.log(1 + Math.max(-0.9, tall[i]));
  // Against what lies widely about it, in part, so that a thin thread in a void stands out as a knot in a crowd does.
  ty.set(tall);
  soften(ty, tx, 30);
  for (let i = 0; i < SIZE; i += 1) tall[i] -= 0.5 * ty[i];
  out.top = 0;
  for (let i = 0; i < SIZE; i += 1) if (tall[i] > out.top) out.top = tall[i];
  // How light is turned: the slope of the pull's own depth, whose curve is twice the thickness (the thin lens of the textbooks).
  fft2(re, im, GW, GH);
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
      const waves = Math.sqrt(k2) / (2 * Math.PI);
      const by = (2 * LAYER.strength * (1 - Math.exp(-((waves / LAYER.even) ** 2)))) / k2;
      const [a, b] = [re[i], im[i]];
      re[i] = by * kx * b;
      im[i] = -by * kx * a;
      br[i] = by * ky * b;
      bi[i] = -by * ky * a;
    }
  }
  fft2(re, im, GW, GH, true);
  fft2(br, bi, GW, GH, true);
  for (let i = 0; i < SIZE; i += 1) {
    tx[i] = re[i];
    ty[i] = br[i];
  }
}

/** The layer at this moment, and how far it has gone over from the one before (`over`, 0 to 1). */
export function layerOf(cycle: Cycle, rails: RailState): { now: Layer; was: Layer | null; over: number } {
  const at = Math.min(rails.f, STILL_FROM) * NOTCHES;
  const notch = Math.floor(at);
  let kept = KEPT.get(cycle);
  if (kept === undefined) KEPT.set(cycle, (kept = { now: newLayer(), was: null }));
  if (kept.now.notch !== notch) {
    const next = kept.was ?? newLayer();
    kept.was = kept.now.notch >= 0 && Math.abs(notch - kept.now.notch) <= 2 ? kept.now : null;
    kept.now = next;
    makeLayer(next, notch, cycle, rails);
  }
  return { now: kept.now, was: kept.was, over: kept.was === null ? 1 : Math.min(1, at - notch) };
}

/* ---------------------------------------------------------------- the far sky */

/** The far sky, a patch that repeats: `TILE` cells across and half as many down; how many far galaxies a patch, and how it moves against the web. */
const TILE = 1024;
const TALL = 512;
export const FAR = { count: 12000, pace: 0.55, power: 0.4, light: 1.5 };
const TONES = 5;
/** The far galaxies' dyes: old and warm for the most part, some young and pale. None is a strong blue: nothing here is a blue thing. */
const DYES: readonly Parameters<typeof dye>[1][] = ['mint', 'vellum', 'coral', 'moon-ink', 'mint', 'candy', 'light-blue', 'vellum'];

function dealt(a: number, b: number, c: number): number {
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
      const x = ((c + (a & 1023) / 1024) / cols) * TILE;
      const y = ((r + ((a >>> 10) & 1023) / 1024) / rows) * TALL;
      // Mostly specks, a few with a size: a small tilted oval, its middle brighter.
      const u = (b & 1023) / 1024;
      const big = u > 0.8 ? (u - 0.8) / 0.2 : -1;
      const long = big < 0 ? 0.62 : 1.05 + 1.5 * big ** 4;
      const flat = 0.45 + 0.55 * (((b >>> 10) & 255) / 255);
      const way = (((b >>> 18) & 255) / 255) * Math.PI;
      const [cs, sn] = [Math.cos(way), Math.sin(way)];
      const base = 1 + (dealt(c, r, 3) % DYES.length) * TONES;
      const tone = big < 0 ? 0.4 + 1.5 * (((a >>> 20) & 1023) / 1024) ** 2 : 2.2 + 2.8 * (((a >>> 20) & 1023) / 1024);
      const reach = Math.ceil(long + 1);
      for (let dy = -reach; dy <= reach; dy += 1) {
        for (let dx = -reach; dx <= reach; dx += 1) {
          const [gx, gy] = [Math.floor(x) + dx, Math.floor(y) + dy];
          const [ox, oy] = [gx + 0.5 - x, gy + 0.5 - y];
          const along = (ox * cs + oy * sn) / long;
          const across = (oy * cs - ox * sn) / Math.max(0.62, long * flat);
          const off = Math.sqrt(along * along + across * across);
          if (off > 1) continue;
          const i = (gy & (TALL - 1)) * TILE + (gx & (TILE - 1));
          const t = Math.max(0, Math.min(TONES - 1, Math.floor(tone * (1 - 0.45 * off))));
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
  // Never brighter than a share of a young galaxy not yet burning, the faintest fresh dot of the web.
  const cap = Math.max(12, luma(mix(BLACK, dye(palette, 'light-blue'), 0.62)) - luma(ground)) * FAR.light * light;
  for (let k = 0; k < DYES.length; k += 1) {
    const c = dye(palette, DYES[k]);
    const room = luma(c) - luma(ground);
    for (let t = 0; t < TONES; t += 1) far[1 + k * TONES + t] = mix(ground, c, room <= 0 ? 0.35 : Math.min(0.8, (cap * (0.22 + (0.78 * t) / (TONES - 1))) / room));
  }
  inks = { palette, ground, light, far };
  return far;
}

/** A view, as `darkmatter.ts`'s `DarkView`. */
export type LayerView = { readonly s: number; readonly z: number; readonly cx: number; readonly cy: number; readonly k?: number };

let rowX = new Float32Array(GW + 2);
let rowY = new Float32Array(GW + 2);

/** The far sky, each cell seen along its own bent line of sight, laid where nothing nearer is lit. Returns the cells lit. */
export function drawBent(pixels: Uint32Array, w: number, h: number, view: LayerView, cycle: Cycle, rails: RailState, palette: Palette, ground: number, light: number, bends = 1): number {
  const { now, was, over } = layerOf(cycle, rails);
  const { ink, luck } = skyOf();
  const far = inksOf(palette, ground, Math.round(light * 20) / 20);
  const k = view.k ?? 1;
  // The higher the view, the farther behind the web the far sky lies, and the more the same web turns its light.
  bends *= 1 + 1.3 * (1 - ease(Math.log(view.z / 0.4) / Math.log(5)));
  // How much the far sky has grown with the zoom and slid with the view: it lies far behind, so less than the web in both.
  const grown = view.z ** FAR.power;
  const octave = Math.floor(Math.log2(grown));
  const part = Math.log2(grown) - octave;
  const home = view.s / view.z / k;
  const pan = home * FAR.pace;
  const s = view.s;
  const [toX, toY] = [GW / W, GH / H];
  let lit = 0;
  // Two sets of it: the one spreading out as you come, going, and a finer one coming.
  const sets = [0, 1].map((set) => {
    const scale = 2 ** (part - set);
    return { by: 1 / scale, ox: view.cx * pan * 2 ** (octave + set) + dealt(octave + set + 64, 7, 7) % TILE, oy: view.cy * pan * 2 ** (octave + set) + dealt(octave + set + 64, 8, 8) % TALL, share: 256 * (set === 0 ? 1 - part : part) };
  });
  const cap = Math.min(1, light * 1.6) * 256;
  for (let y = 0; y < h; y += 1) {
    const gy = (view.cy + (y + 0.5 - h / 2) / s) * toY - 0.5;
    const iy = Math.floor(gy);
    const ay = gy - iy;
    const up = (iy & (GH - 1)) * GW;
    const down = ((iy + 1) & (GH - 1)) * GW;
    const fromX = (view.cx + (0.5 - w / 2) / s) * toX - 0.5;
    const stepX = toX / s;
    const first = Math.floor(fromX);
    const last = Math.floor(fromX + stepX * w) + 1;
    if (rowX.length < last - first + 2) {
      rowX = new Float32Array(last - first + 2);
      rowY = new Float32Array(last - first + 2);
    }
    for (let q = first; q <= last; q += 1) {
      const c = q & (GW - 1);
      let vx = now.tx[up + c] * (1 - ay) + now.tx[down + c] * ay;
      let vy = now.ty[up + c] * (1 - ay) + now.ty[down + c] * ay;
      if (was !== null && over < 1) {
        vx = vx * over + (was.tx[up + c] * (1 - ay) + was.tx[down + c] * ay) * (1 - over);
        vy = vy * over + (was.ty[up + c] * (1 - ay) + was.ty[down + c] * ay) * (1 - over);
      }
      rowX[q - first] = vx * s * bends;
      rowY[q - first] = vy * s * bends;
    }
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      if (pixels[row + x] !== 0) continue;
      const g = fromX + stepX * x - first;
      const ix = g | 0;
      const ax = g - ix;
      // Where this cell's line of sight ends up: turned aside by the layer in front.
      const bx = x + 0.5 - w / 2 - (rowX[ix] + (rowX[ix + 1] - rowX[ix]) * ax);
      const by = y + 0.5 - h / 2 - (rowY[ix] + (rowY[ix + 1] - rowY[ix]) * ax);
      for (let set = part > 0 ? 1 : 0; set >= 0; set -= 1) {
        const one = sets[set];
        const at = (Math.floor(by * one.by + one.oy) & (TALL - 1)) * TILE + (Math.floor(bx * one.by + one.ox) & (TILE - 1));
        const seen = ink[at];
        if (seen === 0 || luck[at] >= one.share || luck[at] >= cap) continue;
        pixels[row + x] = far[seen];
        lit += 1;
        break;
      }
    }
  }
  return lit;
}

/** How much of the far sky is alight: none before this universe's own first suns, all of it a little after, and going out as the last of them do. (What the holes have had is the caller's.) */
export const farLit = (f: number): number => ease((f - 0.25) / 0.08) * (1 - ease((f - 0.6) / 0.09));

/* ---------------------------------------------------------------- the web itself, at its moments */

/** The moments it shows (shares of the cycle): coming up from `from` to `full`, holding to `hold`, gone by `gone`. */
export type Moment = { id: string; from: number; full: number; hold: number; gone: number };
export const MOMENTS: readonly Moment[] = [
  { id: 'map', from: 0.052, full: 0.076, hold: 0.09, gone: 0.115 },
  { id: 'suns', from: 0.205, full: 0.225, hold: 0.255, gone: 0.285 },
  { id: 'taken', from: 0.645, full: 0.675, hold: 0.74, gone: 0.79 },
];
/** How much of the web is shown at a moment, 0 to 1. */
export function webShown(f: number): number {
  for (const m of MOMENTS) if (f > m.from && f < m.gone) return f < m.full ? ease((f - m.from) / (m.full - m.from)) : f <= m.hold ? 1 : 1 - ease((f - m.hold) / (m.gone - m.hold));
  return 0;
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** How the web is drawn: 'body' (a dull solid thing, lit from the upper left) or 'chart' (lines of equal thickness, as on a map). `least`: how thick it must be to show when all of it does (a logarithm); `step`: a line each this much. */
export const BODY: { look: 'body' | 'chart'; least: number; steep: number; step: number } = { look: 'body', least: 0.42, steep: 4, step: 0.36 };
/** The four shares of a smooth curve through a row of squares (a cubic B-spline), and of its slope. */
const curve = (t: number, out: Float64Array): void => {
  const u = 1 - t;
  out[0] = (u * u * u) / 6;
  out[1] = (3 * t * t * t - 6 * t * t + 4) / 6;
  out[2] = (3 * u * u * u - 6 * u * u + 4) / 6;
  out[3] = (t * t * t) / 6;
  out[4] = (-u * u) / 2;
  out[5] = (3 * t * t - 4 * t) / 2;
  out[6] = (-3 * u * u + 4 * u) / 2;
  out[7] = (t * t) / 2;
};
let levels = new Int8Array(0);
/** The web itself, `show` of it (0 to 1), behind all that is lit: it comes up at the knots and runs out along the threads. */
export function drawWeb(pixels: Uint32Array, w: number, h: number, view: LayerView, cycle: Cycle, rails: RailState, palette: Palette, ground: number, show: number): void {
  if (show <= 0) return;
  const { tall, top } = layerOf(cycle, rails).now;
  const least = top + (BODY.least - top) * Math.sqrt(show);
  const ash = dye(palette, 'ash');
  const chart = BODY.look === 'chart';
  const tones = chart
    ? Uint32Array.of(mix(ground, ash, 0.05), mix(ground, ash, 0.14), mix(ground, dye(palette, 'moon-ink'), 0.5), mix(ground, dye(palette, 'moon-ink'), 0.85))
    : Uint32Array.of(mix(ground, BLACK, 0.85), mix(ground, ash, 0.16), mix(ground, ash, 0.36), mix(ground, ash, 0.56), mix(ground, ash, 0.8), mix(ground, dye(palette, 'moon-ink'), 0.85));
  const [toX, toY] = [GW / W, GH / H];
  const fromX = (view.cx + (0.5 - w / 2) / view.s) * toX - 0.5;
  const stepX = toX / view.s;
  const first = Math.floor(fromX) - 1;
  const last = Math.floor(fromX + stepX * w) + 2;
  const rows = new Float32Array(last - first + 1);
  const falls = new Float32Array(last - first + 1);
  const c = new Float64Array(8);
  if (chart && levels.length !== w * h) levels = new Int8Array(w * h);
  for (let y = 0; y < h; y += 1) {
    const gy = (view.cy + (y + 0.5 - h / 2) / view.s) * toY - 0.5;
    const iy = Math.floor(gy);
    curve(gy - iy, c);
    for (let q = first; q <= last; q += 1) {
      const x = q & (GW - 1);
      let v = 0;
      let d = 0;
      for (let k = 0; k < 4; k += 1) {
        const t = tall[((iy - 1 + k) & (GH - 1)) * GW + x];
        v += t * c[k];
        d += t * c[4 + k];
      }
      rows[q - first] = v;
      falls[q - first] = d;
    }
    for (let x = 0; x < w; x += 1) {
      const g = fromX + stepX * x - first;
      const ix = (g | 0) - 1;
      curve(g - ix - 1, c);
      const here = rows[ix] * c[0] + rows[ix + 1] * c[1] + rows[ix + 2] * c[2] + rows[ix + 3] * c[3];
      const i = y * w + x;
      const on = here < least ? -1 : Math.floor((here - BODY.least) / BODY.step);
      if (chart) {
        levels[i] = on;
        continue;
      }
      if (on < 0 || (pixels[i] !== 0 && pixels[i] !== ground)) continue;
      const dither = (BAYER4[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
      const slope = rows[ix] * c[4] + rows[ix + 1] * c[5] + rows[ix + 2] * c[6] + rows[ix + 3] * c[7];
      const fall = falls[ix] * c[0] + falls[ix + 1] * c[1] + falls[ix + 2] * c[2] + falls[ix + 3] * c[3];
      // A side that rises towards the lower right faces the light.
      const lean = (slope + fall) * BODY.steep;
      const light = 0.5 + 0.5 * (lean / Math.sqrt(1 + lean * lean)) + 0.05 * Math.min(3, here);
      pixels[i] = tones[Math.max(0, Math.min(5, Math.floor(light * 4.6 + dither)))];
    }
  }
  if (!chart) return;
  for (let y = 0, i = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1, i += 1) {
      const on = levels[i];
      if (on < 0 || (pixels[i] !== 0 && pixels[i] !== ground)) continue;
      const line = (x > 0 && levels[i - 1] < on) || (x < w - 1 && levels[i + 1] < on) || (y > 0 && levels[i - w] < on) || (y < h - 1 && levels[i + w] < on);
      pixels[i] = line ? tones[on >= 3 ? 3 : 2] : tones[(x + y) % 4 === 0 && on > 0 ? 1 : 0];
    }
  }
}
