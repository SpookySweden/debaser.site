import { dye, mix, pixel, type Palette } from '../engine';
import { ease, STILL_FROM } from './cycle';
import { fft2 } from './fft';
import { dustShown } from './rim-look';
import { SEEING } from '../seeing/layers';
import { advance, GH, GW, H, newState, W, type Cycle, type HolePlaces, type RailState } from './rails';

/**
 * THE DARK LAYER (Luke, 2026-12-22: "render an unseen visual layer that is akin to the dark matter web ... and then show its
 * affect in the form of bent starlight and whatever else would make most sense"; of the first pictures: "yes and keep working on
 * it, remember my inspirations regarding the jwst and roman"). One hidden layer under the whole picture, made from the dark
 * matter's own dots (`rails.ts`), and every sign of it read from here, none painted beside it.
 *
 * ITS FIRST SIGN, THE BENT LIGHT: a far sky of very many small galaxies, laid evenly, lies behind everything. Each cell of the
 * screen looks along its own line of sight, is turned aside by the layer's pull as real light is, and shows what is there. So
 * light is only ever moved: a far galaxy behind a thick knot is drawn out into an arc round it, or seen more than once; behind a
 * thread it is stretched along it; in a void it is as it is. An even sky stays even however it is bent, so no thread can glow.
 *
 * It is laid after everything `darkmatter.ts` draws and only in cells nothing has lit, so today's filaments keep every cell they
 * have ("i like dark matters current portrayel", Luke, the same day).
 *
 * Pure but for the buffer given and what is kept for a cycle; seeded, by the cycle's own moment: the same for everyone.
 */

/**
 * What of the layer shows. `bent`: the far galaxies bent round it. OFF since the evening of 2026-12-22 (Luke, on seeing it live: "the dark matter bending light
 * on the map is too messy visually"): on the map what is dark is empty. Kept for being inside the universe, where far light does lie behind everything.
 * (Off, no layer's `tx` and `ty` are made either: whatever comes to read them needs it on.)
 * `clay`: the web as one solid body in the dark ages (`darkweb-draw.ts`). OFF (Luke, 2026-12-22, on seeing its pictures: "i think the clay should be kept as a visual
 * layer that is switched off"): with it off nothing of it is drawn or worked out. A layer switches it on for one picture with `showClay`.
 */
export const SIGNS = { bent: false, clay: false };
/** `strength`: how hard the layer bends. `halo`: how round and wide the pull of each bit of it is, in squares (each is a small round halo, so a knot bends light round one centre). `even`: the longest waves left out (the whole sky leaning one way is nothing you could see). `along`: how far its thickness is run together along the threads for the clay. */
export const LAYER = { strength: 0.95, halo: 0.8, even: 2.4, along: 8 };
/** How many layers a cycle: each made from the dots as they are at its own moment, and gone from one to the next by the clock alone. */
export const NOTCHES = 400;
/** When the web is clay (shares of the cycle): coming up from `from` (4:48 of an hour, as the opening's last colours go) to `full`, holding to `hold` (the first suns, 15:00), gone by `gone` (19:12). Its shape is made only for these. */
export const CLAY = { from: 0.08, full: 0.1, hold: 0.25, gone: 0.32 };
/** A layer is made a slice a picture: into how many its dots' places are cut, and how many it takes in all. */
const PLACES = 16;

const SIZE = GW * GH;
/**
 * `thick`: against even (0: as thick as it would be spread flat). `tx`, `ty`: how far light is turned aside, in the universe's units.
 * `tall`: its thickness for the clay, a logarithm against what lies widely about it, run together along the threads; `top`: the most of it (0: this layer has none).
 */
export type Layer = { notch: number; thick: Float32Array; tx: Float32Array; ty: Float32Array; tall: Float32Array; top: number };
/**
 * `first`: until it has two. `next`: the one being made (since the clock was at `began`), `ready` when it is whole. `lead`: how many notches ahead it is made for: one, or, where the
 * clock runs so fast that several go by meanwhile, as many as the last two took (`took`; faster still, a jump each time, it is made for the moment it is begun). `alone`: the cycle's dark matter by itself, `dots` where it is at a layer's moment.
 */
type Kept = { now: Layer; was: Layer | null; next: Layer; ready: boolean; making: Generator<void, void> | null; first: boolean; began: number; took: number; lead: number; at: number; alone: Cycle & HolePlaces; dots: RailState; re: Float64Array; im: Float64Array };
const KEPT = new WeakMap<object, Kept>();
const newLayer = (): Layer => ({ notch: -1, thick: new Float32Array(SIZE), tx: new Float32Array(SIZE), ty: new Float32Array(SIZE), tall: new Float32Array(0), top: 0 });
function newKept(cycle: Cycle & HolePlaces): Kept {
  const alone = { ...cycle, matter: { ...cycle.matter, n: 0 } };
  return { now: newLayer(), was: null, next: newLayer(), ready: false, making: null, first: true, began: 0, took: 1, lead: 1, at: NaN, alone, dots: newState(alone), re: new Float64Array(SIZE), im: new Float64Array(SIZE) };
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

/** A field softened 1-2-1 each way `passes` times, `far` squares apart (it goes round, both ways). */
function soften(a: Float32Array, tmp: Float32Array, passes: number, far = 1): void {
  for (let pass = 0; pass < passes; pass += 1) {
    for (let y = 0; y < GH; y += 1) {
      const r = y * GW;
      for (let x = 0; x < GW; x += 1) tmp[r + x] = (a[r + ((x - far) & (GW - 1))] + 2 * a[r + x] + a[r + ((x + far) & (GW - 1))]) / 4;
    }
    for (let y = 0; y < GH; y += 1) {
      const u = ((y - far) & (GH - 1)) * GW;
      const r = y * GW;
      const d = ((y + far) & (GH - 1)) * GW;
      for (let x = 0; x < GW; x += 1) a[r + x] = (tmp[u + x] + 2 * tmp[r + x] + tmp[d + x]) / 4;
    }
  }
}

/** Under this thickness (a logarithm, against what lies about) a place is a void. */
const VOID = -0.4;
/** The clay's shape, from a layer's `thick`: smoothed, and run together along the threads, so that a row of beads is one thread and its end thins to nothing. A slice at a time. */
function* shapeLayer(out: Layer): Generator<void, void> {
  if (out.tall.length !== SIZE) out.tall = new Float32Array(SIZE);
  const { thick, tall } = out;
  const [rough, wide, tmp, wayX, wayY] = [0, 1, 2, 3, 4].map(() => new Float32Array(SIZE));
  rough.set(thick);
  soften(rough, tmp, 4);
  for (let i = 0; i < SIZE; i += 1) rough[i] = Math.log(1 + Math.max(-0.92, rough[i]));
  // Against what lies widely about it, in part, so that a thin thread in a void stands out too.
  wide.set(rough);
  yield;
  soften(wide, tmp, 4, 2);
  yield;
  soften(wide, tmp, 4, 2);
  yield;
  for (let i = 0; i < SIZE; i += 1) rough[i] -= 0.5 * wide[i];
  // Which way its threads run, by its slopes about each place (as twice the angle, so that both ways along are one).
  const sum = wide;
  for (let y = 0; y < GH; y += 1) {
    const u = ((y - 1) & (GH - 1)) * GW;
    const r = y * GW;
    const d = ((y + 1) & (GH - 1)) * GW;
    for (let x = 0; x < GW; x += 1) {
      const sx = (rough[r + ((x + 1) & (GW - 1))] - rough[r + ((x - 1) & (GW - 1))]) / 2;
      const sy = (rough[d + x] - rough[u + x]) / 2;
      wayX[r + x] = sx * sx - sy * sy;
      wayY[r + x] = 2 * sx * sy;
      sum[r + x] = sx * sx + sy * sy;
    }
  }
  for (const a of [wayX, wayY, sum]) {
    soften(a, tmp, 4);
    yield;
  }
  // (Half the angle, a quarter turn on: along the thread and not across it, as long as it is sure of it.)
  for (let i = 0; i < SIZE; i += 1) {
    const [co, si] = [wayX[i] / (sum[i] + 1e-4), wayY[i] / (sum[i] + 1e-4)];
    const long = Math.sqrt(co * co + si * si);
    const cosine = long > 1e-6 ? co / long : 1;
    const sure = Math.min(1, long);
    wayX[i] = Math.sqrt(Math.max(0, (1 - cosine) / 2)) * (si < 0 ? sure : -sure);
    wayY[i] = Math.sqrt(Math.max(0, (1 + cosine) / 2)) * sure;
    sum[i] = sure;
  }
  for (let y = 0; y < GH; y += 1) {
    if (y % 16 === 0) yield;
    for (let x = 0; x < GW; x += 1) {
      const i = y * GW + x;
      // (Out in a void there is no thread to run it along, and never any clay.)
      if (rough[i] < VOID) {
        tall[i] = rough[i];
        continue;
      }
      let all = rough[i];
      let weight = 1;
      for (let side = -1; side <= 1; side += 2) {
        // (Its place, kept over 0 so that a whole number is its floor. The way is the nearest square's; the thickness runs between them.)
        let gx = x + GW;
        let gy = y + GH;
        let ux = 0;
        let uy = 0;
        for (let q = 1; q <= LAYER.along; q += 1) {
          const at = (((gy + 0.5) | 0) & (GH - 1)) * GW + (((gx + 0.5) | 0) & (GW - 1));
          const sure = sum[at];
          if (sure < 1e-3) break;
          const turn = (q === 1 ? side : wayX[at] * ux + wayY[at] * uy < 0 ? -1 : 1) / sure;
          ux = wayX[at] * turn;
          uy = wayY[at] * turn;
          gx += ux;
          gy += uy;
          const share = (1 - q / (LAYER.along + 1)) * sure;
          const ix = gx | 0;
          const iy = gy | 0;
          const px = gx - ix;
          const py = gy - iy;
          const x0 = ix & (GW - 1);
          const x1 = (ix + 1) & (GW - 1);
          const y0 = (iy & (GH - 1)) * GW;
          const y1 = ((iy + 1) & (GH - 1)) * GW;
          all += ((rough[y0 + x0] * (1 - px) + rough[y0 + x1] * px) * (1 - py) + (rough[y1 + x0] * (1 - px) + rough[y1 + x1] * px) * py) * share;
          weight += share;
        }
      }
      tall[i] = all / weight;
    }
  }
  yield;
  soften(tall, tmp, 3);
  for (let i = 0; i < SIZE; i += 1) if (tall[i] > out.top) out.top = tall[i];
}

/** One layer, made from where the dark matter's dots are at its own moment (not at the reader's, so it is the same for everyone). */
function* makeLayer({ next: out, alone, dots, re, im }: Kept, notch: number): Generator<void, void> {
  const { thick, tx, ty } = out;
  const { n } = alone.goo;
  out.notch = notch;
  out.top = 0;
  thick.fill(0);
  let left = 0;
  for (let part = 0; part < PLACES; part += 1) {
    // (`advance` moves a share of the dots only where the time has moved on: so each share is told that it has.)
    Object.assign(dots, { f: 0, t: -1 });
    advance(alone, dots, Math.min(notch / NOTCHES, STILL_FROM), { part, parts: PLACES });
    for (let i = part; i < n; i += PLACES) {
      if (dots.gooIn[i] === 1) continue;
      const there = dustShown(alone, i, dots.t);
      left += there;
      // Shared between the four squares about it, so that nothing jumps as a dot crosses a line.
      const px = dots.gooX[i] * (GW / W) - 0.5 + GW;
      const py = dots.gooY[i] * (GH / H) - 0.5 + GH;
      const ix = px | 0;
      const iy = py | 0;
      const ax = px - ix;
      const ay = py - iy;
      const x0 = ix & (GW - 1);
      const x1 = (ix + 1) & (GW - 1);
      const y0 = (iy & (GH - 1)) * GW;
      const y1 = ((iy + 1) & (GH - 1)) * GW;
      thick[y0 + x0] += there * (1 - ax) * (1 - ay);
      thick[y0 + x1] += there * ax * (1 - ay);
      thick[y1 + x0] += there * (1 - ax) * ay;
      thick[y1 + x1] += there * ax * ay;
    }
    yield;
  }
  const even = n / SIZE;
  const mean = left / SIZE;
  for (let i = 0; i < SIZE; i += 1) {
    re[i] = (thick[i] - mean) / even;
    im[i] = 0;
    thick[i] = thick[i] / even - 1;
  }
  yield;
  // (One layer is gone from to the next, and in fast time the next is some way ahead: so a little wider than the clay itself.)
  if (SIGNS.clay && notch >= CLAY.from * NOTCHES - 2 && notch <= CLAY.gone * NOTCHES + LEADS + 1) {
    yield* shapeLayer(out);
    yield;
  }
  // (Nothing of the turned light is drawn: `tx`, `ty` would be two transforms for nobody.)
  if (!SIGNS.bent) return;
  // How light is turned: the slope of the pull's own depth, whose curve is twice the thickness (the thin lens of the textbooks).
  fft2(re, im, GW, GH);
  yield;
  // (Across as the real part and down as the imaginary, both from the one way back.)
  for (let v = 0; v < GH; v += 1) {
    const ky = v === GH / 2 ? 0 : ((v < GH / 2 ? v : v - GH) * 2 * Math.PI) / H;
    for (let u = 0; u < GW; u += 1) {
      const kx = u === GW / 2 ? 0 : ((u < GW / 2 ? u : u - GW) * 2 * Math.PI) / W;
      const i = v * GW + u;
      const k2 = kx * kx + ky * ky;
      if (k2 === 0) {
        re[i] = im[i] = 0;
        continue;
      }
      const k = Math.sqrt(k2);
      const by = (2 * LAYER.strength * Math.exp((-k * LAYER.halo) / GW) * (1 - Math.exp(-((k / (2 * Math.PI) / LAYER.even) ** 2)))) / k2;
      const [a, b] = [re[i], im[i]];
      re[i] = by * (kx * b + ky * a);
      im[i] = by * (ky * b - kx * a);
    }
  }
  yield;
  fft2(re, im, GW, GH, true);
  for (let i = 0; i < SIZE; i += 1) {
    tx[i] = re[i];
    ty[i] = im[i];
  }
}

/** Whether a universe has its layers: until it has, asking for one not `soon` makes them at once, in that picture. */
export const hasLayers = (cycle: Cycle): boolean => KEPT.get(cycle)?.first === false;
/** The most notches ahead a layer is made for. */
const LEADS = 16;
/** The farthest apart two layers one after the other can be (the clock may be 8 past one before it is no longer of this moment): further, they are of two moments. */
export const PAIR = LEADS + 8;
/**
 * The layer at this moment, and how far it has gone over from the one before (`over`, 0 to 1): the one made for the notch behind
 * and the one for the notch ahead, by how far between them the clock is, while the next is made a slice a picture. Only the
 * very first two are made at once; after a jump along the cycle the old one stays until one of its own is whole. `soon`: nobody
 * needs it this instant, so the first are made a slice a picture too, and until it has one of this moment there is none (null).
 */
export function layerOf(cycle: Cycle & HolePlaces, rails: RailState): { now: Layer; was: Layer | null; over: number };
export function layerOf(cycle: Cycle & HolePlaces, rails: RailState, soon: boolean): { now: Layer; was: Layer | null; over: number } | null;
export function layerOf(cycle: Cycle & HolePlaces, rails: RailState, soon = false): { now: Layer; was: Layer | null; over: number } | null {
  let kept = KEPT.get(cycle);
  if (kept === undefined) KEPT.set(cycle, (kept = newKept(cycle)));
  const g = Math.min(rails.f, STILL_FROM) * NOTCHES;
  const behind = Math.floor(g);
  // (Nor are two far apart this moment's, though it lies between them: what is left of very fast time, after a jump back.)
  const lost = (): boolean => kept.now.notch < 0 || behind < (kept.was ?? kept.now).notch - 1 || behind > kept.now.notch + 8 || (kept.was !== null && kept.now.notch - kept.was.notch > PAIR);
  // (One moment drawn twice is the same picture twice; but paused or not, what has no layer of its own yet gets one.)
  if (kept.at !== rails.f || kept.first || lost()) {
    kept.at = rails.f;
    do {
      if (kept.making === null && !kept.ready) {
        kept.making = makeLayer(kept, lost() ? behind : Math.max(kept.now.notch, behind) + kept.lead);
        kept.began = g;
      }
      if (kept.making !== null && kept.making.next().done === true) {
        const took = Math.max(1, Math.min(LEADS, Math.ceil(g - kept.began)));
        Object.assign(kept, { making: null, ready: true, lead: Math.min(took, kept.took), took });
      }
      if (kept.ready && lost()) Object.assign(kept, { now: kept.next, was: null, next: kept.now, ready: false });
      else if (kept.ready && behind >= kept.now.notch) Object.assign(kept, { was: kept.now, now: kept.next, next: kept.was ?? newLayer(), ready: false });
      if (kept.was !== null) kept.first = false;
    } while (kept.first && !soon);
  }
  if (soon && (kept.first || lost())) return null;
  const { now, was } = kept;
  return { now, was, over: was === null ? 1 : Math.max(0, Math.min(1, (g - was.notch) / (now.notch - was.notch))) };
}

/** How thick the web is at a place of the universe, against even (0: as if it were spread flat, 1: twice that, -1: nothing): for whatever weighs what is there. */
export function weightAt(cycle: Cycle & HolePlaces, rails: RailState, x: number, y: number): number {
  const { now, was, over } = layerOf(cycle, rails);
  const [gx, gy] = [x * (GW / W) - 0.5, y * (GH / H) - 0.5];
  const here = readAt(now.thick, gx, gy);
  return was === null ? here : here * over + readAt(was.thick, gx, gy) * (1 - over);
}

/* ---------------------------------------------------------------- the far sky */

/** The far sky, a patch that repeats: `TILE` cells across and half as many down; how many far galaxies a patch, and how it moves against the web. */
const TILE = 1024;
const TALL = 512;
export const FAR = { count: 17000, pace: 0.55, power: 0.4, light: 1.7 };
/** One square of it, in the whole numbers it is stepped along in. */
const ONE = 65536;
const TONES = 6;
/** The far galaxies' dyes, the farthest (the small ones) first: reddened by distance, then paler, the few near ones cream or young blue. */
const DYES: readonly Parameters<typeof dye>[1][] = ['coral', 'salmon', 'sepia-paper', 'tangerine', 'moon-ink', 'vellum', 'vellum', 'light-blue'];
/**
 * FOUR WAYS OF SEEING. HEAT: they come forward, the farther the redder (the light of the far ones is stretched the most). GASES: next to nothing, since all the
 * colours of so many suns together are in no one gas's line, and grey. (The same skies in the same places: only the inks are others.)
 */
const HEAT_DYES: readonly Parameters<typeof dye>[1][] = ['deep-red', 'light-red', 'light-red', 'tangerine', 'coral', 'tangerine', 'vellum', 'moon-ink'];
const SEEN_AS = { gases: 0.45, heat: 1.4 };

export function dealt(a: number, b: number, c: number): number {
  let v = Math.imul(a ^ 0x2f8a5c31, 0x9e3779b1) ^ Math.imul(b + 0x3c6ef372, 0x85ebca6b) ^ Math.imul(c + 0x1b873593, 0xc2b2ae35);
  v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
  v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
  return (v ^ (v >>> 15)) >>> 0;
}

/** Each square: 0 nothing, else 1 + the dye by `TONES` and the tone, and over that (256 times) the far galaxy's luck, by which it comes and goes. */
let sky: Uint16Array | null = null;
function skyOf(): Uint16Array {
  if (sky !== null) return sky;
  const ink = new Uint16Array(TILE * TALL);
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
          if (ink[i] !== 0 && ((ink[i] & 255) - 1) % TONES >= t) continue;
          ink[i] = ((a >>> 24) << 8) | (base + t);
        }
      }
    }
  }
  return (sky = ink);
}

const luma = (p: number): number => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
const BLACK = pixel(0, 0, 0);
let inks: { palette: Palette | null; ground: number; light: number; way: string; far: Int32Array } = { palette: null, ground: -1, light: -1, way: 'off', far: new Int32Array(0) };
function inksOf(palette: Palette, ground: number, light: number): Int32Array {
  const way = SEEING.layer;
  if (inks.palette === palette && inks.ground === ground && inks.light === light && inks.way === way) return inks.far;
  const far = new Int32Array(1 + DYES.length * TONES);
  // Measured against a young galaxy not yet burning, the faintest fresh dot of the web; only the hearts of the few big ones pass it.
  const cap = Math.max(12, luma(mix(BLACK, dye(palette, 'light-blue'), 0.62)) - luma(ground)) * FAR.light * light * (way === 'gases' ? SEEN_AS.gases : way === 'heat' ? SEEN_AS.heat : 1);
  for (let k = 0; k < DYES.length; k += 1) {
    const c = dye(palette, way === 'gases' ? 'moon-ink' : way === 'heat' ? HEAT_DYES[k] : DYES[k]);
    const room = luma(c) - luma(ground);
    for (let t = 0; t < TONES; t += 1) far[1 + k * TONES + t] = mix(ground, c, room <= 0 ? 0.35 : Math.min(0.85, (cap * (0.14 + 0.86 * (t / (TONES - 1)) ** 1.5)) / room));
  }
  inks = { palette, ground, light, way, far };
  return far;
}

/** A view, as `darkmatter.ts`'s `DarkView`. */
export type LayerView = { readonly s: number; readonly z: number; readonly cx: number; readonly cy: number; readonly k?: number; readonly tick?: number };

/** The four shares of a smooth curve through a row of squares (a cubic B-spline). */
export function curve(t: number, out: Float64Array): void {
  const u = 1 - t;
  out[0] = (u * u * u) / 6;
  out[1] = (3 * t * t * t - 6 * t * t + 4) / 6;
  out[2] = (3 * u * u * u - 6 * u * u + 4) / 6;
  out[3] = (t * t * t) / 6;
}

/** When the far sky is alight: none before this universe's own first suns, all of it a little after, and going out as the last of them do. */
const LIT = { from: 0.25, over: 0.08, until: 0.62, out: 0.1 };
export const farLit = (f: number): number => ease((f - LIT.from) / LIT.over) * (1 - ease((f - LIT.until) / LIT.out));

/** The bend is worked out at every fourth cell each way and run straight between; nearer in, where a square of the layer covers many cells, at every eighth along. */
const STEP = 4;
let rowX = new Float32Array(GW + 6);
let rowY = new Float32Array(GW + 6);
/** The bend along the top of a strip of `STEP` rows (0) and along its foot (1). */
const turnX = [new Float32Array(0), new Float32Array(0)];
const turnY = [new Float32Array(0), new Float32Array(0)];

/** The far sky kept between pictures while the view rests: what each cell sees, the lit ones listed band by band (`cells`, `many` in each), and what it was last worked out for. `risen`: how far it has come up since the layer was ready (0 to 1), `tick`: the step it was last drawn in, and with which `layer`; `way`: seen in which of the FOUR WAYS OF SEEING. */
type Seen = { w: number; h: number; s: number; cx: number; cy: number; light: number; palette: Palette | null; ground: number; way: string; band: number; ink: Uint32Array; cells: Int32Array; many: Int32Array; risen: number; tick: number; layer: ReturnType<typeof layerOf> | null };
const SEEN = new WeakMap<object, Seen>();
/** Into how many bands the far sky is cut: at rest one is looked at afresh each picture. */
const BANDS = 10;
/** Under this much light the layer can wait to be made a slice a picture, and the light comes up by `rises` a picture once it is whole. */
const WAITS = { under: 0.3, rises: 0.06 };
const LEAST = 0.02;

/**
 * The far sky, laid where nothing nearer is lit (after everything else behind the black holes, which bend it too). `light`: how
 * much of the light behind the web this depth and this moment show (`darkmatter.ts`, `behindLight`). While the view moves each
 * cell is looked at afresh; at rest a band a picture is, and the rest kept. Returns the cells lit.
 */
export function drawBent(pixels: Uint32Array, w: number, h: number, view: LayerView, cycle: Cycle & HolePlaces, rails: RailState, palette: Palette, groundGiven: number, light: number): number {
  // (A little before it is first alight the layer is begun, so that no picture has to wait for it.)
  if (!SIGNS.bent || rails.f < LIT.from - 0.01 || rails.f > LIT.until + LIT.out) return 0;
  const ground = groundGiven === 0 ? BLACK : groundGiven;
  let seen = SEEN.get(cycle);
  if (seen === undefined) SEEN.set(cycle, (seen = { w: 0, h: 0, s: 0, cx: 0, cy: 0, light: 0, palette: null, ground: -1, way: 'off', band: 0, ink: new Uint32Array(0), cells: new Int32Array(0), many: new Int32Array(BANDS), risen: 1, tick: NaN, layer: null }));
  const aim = light * farLit(rails.f);
  if (aim <= LEAST && rails.f >= LIT.from) return 0;
  // (One step drawn twice is the same picture twice: the same layer, no further up and no band on.)
  const again = view.tick === seen.tick;
  if (!again) {
    const layer = layerOf(cycle, rails, aim < WAITS.under);
    Object.assign(seen, { tick: view.tick, layer, risen: layer === null ? 0 : Math.min(1, seen.risen + WAITS.rises) });
  }
  const { layer } = seen;
  if (layer === null || aim <= LEAST) return 0;
  const shown = aim * seen.risen;
  if (shown <= LEAST) return 0;
  // (As space spreads the view steps a fraction of a cell at a time: that is still at rest. While its light comes up it isn't, or it would come up in bands.)
  const rest = seen.risen >= 1 && Math.abs(seen.light - shown) < 0.05 && Math.abs(seen.s / view.s - 1) < 0.004 && Math.hypot(seen.cx - view.cx, seen.cy - view.cy) * view.s < 0.5;
  const fits = rest && seen.w === w && seen.h === h && seen.palette === palette && seen.ground === ground && seen.way === SEEING.layer;
  if (!rest) {
    // Moving: straight into the picture, only where it is dark.
    Object.assign(seen, { w: 0, s: view.s, cx: view.cx, cy: view.cy, light: shown });
    return lookBent(pixels, w, h, view, layer, palette, ground, shown);
  }
  if (seen.ink.length !== w * h) Object.assign(seen, { ink: new Uint32Array(w * h), cells: new Int32Array(w * h) });
  const { ink, cells, many } = seen;
  const strips = Math.ceil(h / STEP);
  const startOf = (band: number): number => Math.min(h, Math.floor((band * strips) / BANDS) * STEP);
  const only = seen.band;
  for (let band = fits ? only : 0; band < (fits ? only + (again ? 0 : 1) : BANDS); band += 1) {
    const [from, to] = [startOf(band), startOf(band + 1)];
    ink.fill(0, from * w, to * w);
    many[band] = 0;
    if (from === to || lookBent(ink, w, h, view, layer, palette, ground, shown, 1, from, to) === 0) continue;
    for (let i = from * w; i < to * w; i += 1) if (ink[i] !== 0) cells[from * w + many[band]++] = i;
  }
  if (!fits || !again) seen.band = fits ? (only + 1) % BANDS : 0;
  if (seen.band === 0 && !(fits && again)) Object.assign(seen, { w, h, s: view.s, cx: view.cx, cy: view.cy, light: shown, palette, ground, way: SEEING.layer });
  let lit = 0;
  for (let band = 0; band < BANDS; band += 1) {
    const from = startOf(band) * w;
    for (let n = from; n < from + many[band]; n += 1) {
      const i = cells[n];
      if (pixels[i] !== 0) continue;
      pixels[i] = ink[i];
      lit += 1;
    }
  }
  return lit;
}

/** The far sky, each dark cell of rows `rowFrom` (a multiple of `STEP`) to `rowTo` seen along its own bent line of sight. `bends` 0: as it would be with no web (the checks). Returns the cells lit. */
export function lookBent(pixels: Uint32Array, w: number, h: number, view: LayerView, layer: { now: Layer; was: Layer | null; over: number }, palette: Palette, ground: number, light: number, bends = 1, rowFrom = 0, rowTo = h): number {
  const { now, was, over } = layer;
  const sky = skyOf();
  const cells = new Int32Array(pixels.buffer, pixels.byteOffset, pixels.length);
  const far = inksOf(palette, ground, Math.round(light * 20) / 20);
  const k = view.k ?? 1;
  const { s } = view;
  // The higher the view, the farther behind the web the far sky lies, and the more the same web turns its light.
  const hard = s * bends * (1 + 1.1 * (1 - ease(Math.log(view.z / 0.4) / Math.log(5))));
  // How much the far sky has grown with the zoom and slid with the view: it lies far behind, so less than the web in both.
  const grown = view.z ** FAR.power;
  const octave = Math.floor(Math.log2(grown));
  const part = Math.log2(grown) - octave;
  const pan = (s / view.z / k) * FAR.pace;
  // From far off fewer of them, so that the web and its galaxies have dark behind them.
  const cap = Math.min(1, light * 1.6) * 256 * (0.55 + 0.45 * ease(Math.log(view.z / 0.4) / Math.log(3)));
  // Two sets of it: the one spreading out as you come, going (0), and a finer one coming (1). (Their places are whole numbers, in 65,536ths of a square: quicker to step along than fractions, and a patch goes round by leaving out what is over it.)
  const setOf = (set: number): { ox: number; oy: number; cut: number } => {
    const ox = view.cx * pan * 2 ** (octave + set) + (dealt(octave + set + 64, 7, 7) % TILE);
    const oy = view.cy * pan * 2 ** (octave + set) + (dealt(octave + set + 64, 8, 8) % TALL);
    return { ox: (ox - TILE * Math.floor(ox / TILE)) * ONE, oy: (oy - TALL * Math.floor(oy / TALL)) * ONE, cut: Math.ceil(Math.min(256 * (set === 0 ? 1 - part : part), cap)) | 0 };
  };
  const by0 = 2 ** -part * ONE;
  const { ox: ox0, oy: oy0, cut: cut0 } = setOf(0);
  // (The finer one is stepped along in twice as fast: its place is twice the other's, and this much more. Where none of it shows yet, the same one is asked again, which costs nothing.)
  const { ox: ox1, oy: oy1, cut: cut1 } = setOf(1);
  const twice = cut1 > 0 ? 1 : 0;
  const moreX = (twice * (ox1 - 2 * ox0)) | 0;
  const moreY = (twice * (oy1 - 2 * oy0)) | 0;
  const [toX, toY] = [GW / W, GH / H];
  const c = new Float64Array(4);
  const fromX = (view.cx + (0.5 - w / 2) / s) * toX - 0.5;
  const stepX = toX / s;
  const along = stepX * 8 < 1.5 ? 8 : STEP;
  const first = Math.floor(fromX) - 1;
  const last = Math.floor(fromX + stepX * (w + along)) + 2;
  if (rowX.length < last - first + 2) {
    rowX = new Float32Array(last - first + 2);
    rowY = new Float32Array(last - first + 2);
  }
  const knots = Math.ceil(w / along) + 1;
  if (turnX[0].length < knots) for (const side of [0, 1]) [turnX[side], turnY[side]] = [new Float32Array(knots), new Float32Array(knots)];
  const old = was ?? now;
  /** The bend along one row of cells, at every `along`-th of them. */
  const bendRow = (y: number, outX: Float32Array, outY: Float32Array): void => {
    const gy = (view.cy + (y + 0.5 - h / 2) / s) * toY - 0.5;
    const iy = Math.floor(gy);
    curve(gy - iy, c);
    rowX.fill(0);
    rowY.fill(0);
    for (let j = 0; j < 4; j += 1) {
      const row = ((iy - 1 + j) & (GH - 1)) * GW;
      const a = c[j] * over * hard;
      const b = c[j] * (1 - over) * hard;
      for (let q = first; q <= last; q += 1) {
        const i = row + (q & (GW - 1));
        rowX[q - first] += now.tx[i] * a + old.tx[i] * b;
        rowY[q - first] += now.ty[i] * a + old.ty[i] * b;
      }
    }
    for (let n = 0; n < knots; n += 1) {
      const g = fromX + stepX * n * along - first;
      const ix = (g | 0) - 1;
      curve(g - ix - 1, c);
      outX[n] = rowX[ix] * c[0] + rowX[ix + 1] * c[1] + rowX[ix + 2] * c[2] + rowX[ix + 3] * c[3];
      outY[n] = rowY[ix] * c[0] + rowY[ix + 1] * c[1] + rowY[ix + 2] * c[2] + rowY[ix + 3] * c[3];
    }
  };
  let lit = 0;
  let top = 0;
  bendRow(rowFrom, turnX[top], turnY[top]);
  for (let strip = rowFrom; strip < rowTo; strip += STEP) {
    const foot = 1 - top;
    bendRow(strip + STEP, turnX[foot], turnY[foot]);
    const [topX, topY, footX, footY] = [turnX[top], turnY[top], turnX[foot], turnY[foot]];
    top = foot;
    const rows = Math.min(rowTo, strip + STEP) - strip;
    const atY = strip + 0.5 - h / 2;
    // A block of cells at a time, the bend run straight between its corners: where the first cell's line of sight ends up, turned
    // aside by the layer in front, and how much further on for each cell along, for each down, and for each along the further down.
    for (let n = 0; n < knots - 1; n += 1) {
      const from = n * along;
      const many = Math.min(w, from + along) - from;
      const acrossX = topX[n] - topX[n + 1];
      const acrossY = topY[n] - topY[n + 1];
      const x = ((from + 0.5 - w / 2 - topX[n]) * by0 + ox0) | 0;
      const y = ((atY - topY[n]) * by0 + oy0) | 0;
      const alongX = (by0 + (acrossX * by0) / along) | 0;
      const alongY = ((acrossY * by0) / along) | 0;
      const downX = (((topX[n] - footX[n]) * by0) / STEP) | 0;
      const downY = (by0 + ((topY[n] - footY[n]) * by0) / STEP) | 0;
      const turnsX = (((footX[n] - footX[n + 1] - acrossX) * by0) / (along * STEP)) | 0;
      const turnsY = (((footY[n] - footY[n + 1] - acrossY) * by0) / (along * STEP)) | 0;
      for (let j = 0; j < rows; j += 1) {
        let u = (x + j * downX) | 0;
        let v = (y + j * downY) | 0;
        const goU = (alongX + j * turnsX) | 0;
        const goV = (alongY + j * turnsY) | 0;
        const first = (strip + j) * w + from;
        for (let i = first; i < first + many; i += 1, u = (u + goU) | 0, v = (v + goV) | 0) {
          // The finer set first, then the one spreading out. Told apart by their signs and not by asking, which a sky
          // of scattered specks makes slow (on Luke's laptop): `- 1 >> 31` is all ones where there is nothing, and a lit cell's own sign is set.
          const one = sky[(((((v << twice) + moreY) >> 16) & (TALL - 1)) << 10) | ((((u << twice) + moreX) >> 16) & (TILE - 1))];
          const two = sky[(((v >> 16) & (TALL - 1)) << 10) | ((u >> 16) & (TILE - 1))];
          const there = one & 255 & (((one >> 8) - cut1) >> 31);
          const under = two & 255 & (((two >> 8) - cut0) >> 31);
          const had = cells[i];
          const add = far[there | (under & ((there - 1) >> 31))] & ~(had >> 31);
          cells[i] = had | add;
          lit += add >>> 31;
        }
      }
    }
  }
  return lit;
}
