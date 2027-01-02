import { MOMENTS, momentOf, STREW, thickOf, UNIT, type Points } from './whole-points';
import { WHOLE_KERNEL } from './whole-kernel';
import type { Chart, Eye } from './whole-view';

/**
 * THE WHOLE (`whole-words.ts`), its picture. Every point of matter lays its light in one cell: the more, the thicker matter lies about it, and the nearer it is. What a cell has gathered is its tone and its ink, by one scale for every view:
 * violet where matter is thin, rose and gold in the ropes, white in the knots; warmer where streams have met, colder and dimmer far behind. Nothing is blurred and nothing is drawn that is not matter. Over it, near the map, goes the map's own
 * picture, each of its lit cells a dot on the sheet the map is (`sheetOf`).
 *
 * While something moves a part of the points is laid afresh each picture; where one stands the rest follows, picture by picture, and then nothing is done until the universe has gone on a little.
 */
export const PAINT = {
  /** Points laid while one moves, and how many more a picture where one stands. */
  moving: 620_000, more: 420_000,
  /** How many pictures a finished one stands, where nothing moves, until the next is begun behind it. */
  stands: 75,
  /** How steeply light goes by how thick matter lies about a point, and no thicker than this counts. */
  power: 0.55, cap: 60,
  /** What lies at the body's back keeps this much of its light; and its ink is so much colder. */
  back: 0.4, cold: 0.2,
  /** The scale: the doublings of light from a cell with nothing to one at its brightest. */
  thin: -1.6, top: 7.4, curve: 1.5, floor: 0.05, warm: 0.22, hairs: 0.34, tones: 20,
  /** So many cells to a map width where all of it stands in a window of his size: light is counted against this, so it is the same in every window and at every distance. */
  per: 157,
  /** The map's own dots, as they run together far off. */
  dots: 1.15,
};
const INKS = [[88, 65, 168], [136, 69, 169], [191, 76, 161], [232, 86, 136], [255, 128, 110], [255, 240, 0], [250, 248, 242]] as const;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** The scale as a table: 256 steps of ink. */
const INK = new Float32Array(257 * 3);
for (let i = 0; i <= 256; i += 1) {
  const v = (i / 256) * 6;
  const k = Math.min(5, Math.floor(v));
  for (let c = 0; c < 3; c += 1) INK[i * 3 + c] = INKS[k][c] + (INKS[k + 1][c] - INKS[k][c]) * (v - k);
}
/** A logarithm to two good to a hundredth, read from how the number is kept. */
const F = new Float32Array(1);
const I = new Int32Array(F.buffer);
const LOG = Float32Array.from({ length: 2048 }, (_, i) => Math.log2(1 + (i + 0.5) / 2048));
const log2 = (v: number): number => {
  F[0] = v;
  return (I[0] >> 23) - 127 + LOG[(I[0] >> 12) & 2047];
};

/** What one laying gathers, four numbers a cell: light, and of it how much was warm, and how much lay how far back. `at`: where it is in the kernel's room (0: there is none). */
type Gathered = { cells: Float32Array; laid: number; at: number };
/** THE KERNEL (`scripts/whole-kernel/lay.c`): `layPlain`, four points at a time. Its room holds the points themselves, which are kept nowhere else then, and two pictures' cells. */
type Kernel = { lay: (ask: number, from: number, to: number) => void; memory: WebAssembly.Memory; body: Points; points: number; lights: number; ask: number; cells: [number, number] };
export type Picture = { w: number; h: number; /** What is shown; what is being laid behind it, and the room for that. */ front: Gathered; next: Gathered | null; web: Float32Array; of: string; stood: number; body: Points | null; kernel: Kernel | null; other: Gathered | null };
const gathered = (n: number): Gathered => ({ cells: new Float32Array(n * 4), laid: 0, at: 0 });
export const newPicture = (): Picture => ({ w: 0, h: 0, front: gathered(0), next: null, web: new Float32Array(0), of: '', stood: 0, body: null, kernel: null, other: null });

/** The map's own picture as dots on its sheet: where each lit cell is (map widths from the map's middle), and its colour. `beside`: it is the map shown again beside itself. */
export type Sheet = { w: number; h: number; pixels: Uint32Array; count: number; x: Float32Array; y: Float32Array; ink: Uint32Array; beside: Uint8Array };
export function sheetOf(pixels: Uint32Array, chart: Chart, w: number, h: number, ground: number): Sheet {
  let count = 0;
  for (let i = 0; i < pixels.length; i += 1) if (pixels[i] !== 0 && pixels[i] !== ground) count += 1;
  const out: Sheet = { w, h, pixels, count, x: new Float32Array(count), y: new Float32Array(count), ink: new Uint32Array(count), beside: new Uint8Array(count) };
  for (let y = 0, i = 0, o = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
    if (pixels[i] === 0 || pixels[i] === ground) continue;
    out.x[o] = chart.x + (x + 0.5 - w / 2) / chart.per;
    out.y[o] = chart.y + (y + 0.5 - h / 2) / chart.per;
    out.beside[o] = Math.abs(out.x[o]) > 0.5 || Math.abs(out.y[o]) > 0.25 ? 1 : 0;
    out.ink[o++] = pixels[i];
  }
  return out;
}

export type Ask = { body: Points | null; /** The growth of this moment, as the file counts it. */ grown: number; eye: Eye; /** How far before and behind the map's sheet matter shows. */ layer: number; /** How much of the web there is, and of the map's own picture. */ light: number; maps: number; sheet: Sheet | null; ground: readonly number[]; still: boolean };

const LIGHT = new Float32Array(256);
/** (Asked again only by a bench that tries another scale.) */
export const lights = (): void => {
  for (let b = 0; b < 256; b += 1) LIGHT[b] = Math.min(PAINT.cap, thickOf(b)) ** PAINT.power * (STREW.full / 255);
};
lights();

/** The points `from` to `to`, each laid in its cell. (Held against the kernel: `Temp/check-omega-whole.cjs`.) */
export function layPlain(cells: Float32Array, { at, thick, share, hot, count, grow }: Points, from: number, to: number, grown: number, eye: Eye, layer: number, w: number, h: number): void {
  const moment = Math.max(-1, momentOf(grow, grown));
  const k = Math.max(0, Math.min(MOMENTS - 2, Math.floor(moment)));
  const f = clamp(moment - k);
  const [a, b] = [k * count * 3, (k + 1) * count * 3];
  const [ta, tb] = [k * count, (k + 1) * count];
  const { cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far } = eye;
  const by = 1 / UNIT;
  const scale = eye.per * far;
  const [atX, atY] = eye.at;
  const open = layer < 1.4;
  const back = (1 - PAINT.back) / 2;
  for (let i = from, o = from * 3; i < to; i += 1, o += 3) {
    const z = (at[a + o + 2] + (at[b + o + 2] - at[a + o + 2]) * f) * by;
    let l = share[i] * LIGHT[(thick[ta + i] + (thick[tb + i] - thick[ta + i]) * f) | 0];
    if (open) {
      const off = z < 0 ? -z : z;
      if (off >= layer) continue;
      l *= 1 - off / layer;
    }
    const x = (at[a + o] + (at[b + o] - at[a + o]) * f) * by - atX;
    const y = (at[a + o + 1] + (at[b + o + 1] - at[a + o + 1]) * f) * by - atY;
    const Z = z * ct - x * st;
    const d = Z * cp + y * sp;
    const g = scale / (far + d);
    // (What is right before the eye is passed by.)
    if (g <= 0 || far + d < 0.12) continue;
    const X = w / 2 + (x * ct + z * st) * g;
    const Y = h / 2 + (y * cp - Z * sp) * g;
    if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    const c = (Y | 0) * w + (X | 0);
    l *= 1 - back * clamp((d + 1) / 2) * 2;
    cells[c * 4] += l;
    cells[c * 4 + 1] += l * hot[i];
    cells[c * 4 + 2] += l * d;
  }
}

/** How the kernel is asked: the order of `Ask` in lay.c. */
function kernelOf(body: Points, n: number): Kernel | null {
  if (typeof WebAssembly === 'undefined') return null;
  try {
    const { count } = body;
    const round = (bytes: number): number => Math.ceil(bytes / 16) * 16 + 16;
    const [at, bytes, cells] = [round(count * 3 * MOMENTS * 2), round(count * (MOMENTS + 2)), round(n * 16)];
    const memory = new WebAssembly.Memory({ initial: Math.ceil((at + bytes + cells * 2 + 32768 + 4096) / 65536) });
    const code = Uint8Array.from(atob(WHOLE_KERNEL), (c) => c.charCodeAt(0));
    const its = new WebAssembly.Instance(new WebAssembly.Module(code), { env: { memory } }).exports as unknown as { lay: Kernel['lay']; __heap_base: WebAssembly.Global };
    const ask = Math.ceil((its.__heap_base.value as number) / 16) * 16;
    const lights = ask + 128;
    const points = lights + 1024;
    const moved: Points = { ...body, at: new Int16Array(memory.buffer, points, count * 3 * MOMENTS), thick: new Uint8Array(memory.buffer, points + at, count * MOMENTS), share: new Uint8Array(memory.buffer, points + at + count * MOMENTS, count), hot: new Uint8Array(memory.buffer, points + at + count * (MOMENTS + 1), count) };
    for (const k of ['at', 'thick', 'share', 'hot'] as const) moved[k].set(body[k]);
    return { lay: its.lay, memory, body: moved, points, lights, ask, cells: [points + at + bytes, points + at + bytes + cells] };
  } catch {
    return null;
  }
}
function lay(p: Picture, into: Gathered, body: Points, to: number, grown: number, eye: Eye, layer: number, w: number, h: number): void {
  const { kernel } = p;
  const from = into.laid;
  into.laid = to;
  if (kernel === null) return layPlain(into.cells, body, from, to, grown, eye, layer, w, h);
  const { memory, ask, points, body: { count } } = kernel;
  const moment = Math.max(-1, momentOf(body.grow, grown));
  const k = Math.max(0, Math.min(MOMENTS - 2, Math.floor(moment)));
  const thick = points + Math.ceil((count * 3 * MOMENTS * 2) / 16) * 16 + 16;
  const ints = new Int32Array(memory.buffer, ask, 11);
  ints.set([points + k * count * 6, points + (k + 1) * count * 6, thick + k * count, thick + (k + 1) * count, thick + MOMENTS * count, thick + (MOMENTS + 1) * count, kernel.lights, into.at, w, h, layer < 1.4 ? 1 : 0]);
  new Float32Array(memory.buffer, ask + 44, 12).set([clamp(moment - k), 1 / UNIT, eye.at[0], eye.at[1], eye.cosTurn, eye.sinTurn, eye.cosTip, eye.sinTip, eye.far, eye.per * eye.far, layer, (1 - PAINT.back) / 2]);
  new Float32Array(memory.buffer, kernel.lights, 256).set(LIGHT);
  // (In fours, and the few at the end by the page's own hand.)
  const fours = from + ((to - from) >> 2) * 4;
  kernel.lay(ask, from, fours);
  if (fours < to) layPlain(into.cells, body, fours, to, grown, eye, layer, w, h);
}

/** The light of each cell run together over 5 squares each way. */
let [run, across] = [new Float32Array(0), new Float32Array(0)];
function about(a: Float32Array, w: number, h: number): Float32Array {
  if (run.length !== w * h) [run, across] = [new Float32Array(w * h), new Float32Array(w * h)];
  for (let y = 0; y < h; y += 1) {
    const o = y * w;
    let sum = a[o * 4] + a[(o + 1) * 4];
    for (let x = 0; x < w; x += 1) {
      if (x + 2 < w) sum += a[(o + x + 2) * 4];
      if (x > 2) sum -= a[(o + x - 3) * 4];
      across[o + x] = sum;
    }
  }
  for (let x = 0; x < w; x += 1) run[x] = across[x] + across[w + x];
  const row = run.slice(0, w);
  for (let y = 0; y < h; y += 1) {
    const o = y * w;
    for (let x = 0; x < w; x += 1) {
      if (y + 2 < h) row[x] += across[o + 2 * w + x];
      if (y > 2) row[x] -= across[o - 3 * w + x];
      run[o + x] = row[x] / 25;
    }
  }
  return run;
}

/** What was gathered as light: three numbers a cell, 0 to 255, to be laid on the ground. */
function tone(p: Picture, { cells, laid }: Gathered, count: number, per: number): void {
  const { w, h, web } = p;
  const by = (count / Math.max(1, laid)) * (per / PAINT.per) ** 2;
  const { thin, top, curve, floor, hairs, cold, tones } = PAINT;
  const round = about(cells, w, h);
  for (let i = 0, o = 0; i < w * h; i += 1, o += 3) {
    const l = cells[i * 4];
    if (l <= 0) {
      web[o] = web[o + 1] = web[o + 2] = 0;
      continue;
    }
    const lg = log2(l * by + 0.02);
    const t = clamp((lg - thin) / (top - thin));
    const fine = clamp((lg - log2(round[i] * by + 0.02)) / 3.2);
    const t16 = t * Math.sqrt(t) * (1 + 0.1 * (t - 1));
    const part = Math.min(1, floor * clamp(t * 12) + 1.02 * t16 + hairs * fine * (1 - t));
    const heat = clamp(cells[i * 4 + 1] / l / 240);
    const ink = Math.round(256 * clamp(PAINT.warm * heat + 0.9 * (curve === 1.5 ? t * Math.sqrt(t) : t ** curve) - cold * clamp((cells[i * 4 + 2] / l + 0.3) / 1.2))) * 3;
    const b = BAYER[(((i / w) & 3) << 2) | (i % w & 3)];
    const step = Math.min(1, Math.floor(part * tones + b) / tones);
    web[o] = INK[ink] * step;
    web[o + 1] = INK[ink + 1] * step;
    web[o + 2] = INK[ink + 2] * step;
  }
}

let over = new Float32Array(0);
/** The picture of this moment from there. */
export function laidOn(p: Picture, pixels: Uint32Array, w: number, h: number, ask: Ask): void {
  const { body, eye, still, light, sheet, maps, ground } = ask;
  const cells = w * h;
  if (p.w !== w || p.h !== h || (body !== null && p.body !== body)) {
    // (The points go over into the kernel's room, and are kept there alone.)
    const kernel = body === null ? null : kernelOf(body, cells);
    if (kernel !== null && body !== null) Object.assign(body, kernel.body);
    const [front, other] = [0, 1].map((k): Gathered => (kernel === null ? gathered(body === null ? 0 : cells) : { cells: new Float32Array(kernel.memory.buffer, kernel.cells[k], cells * 4), laid: 0, at: kernel.cells[k] }));
    Object.assign(p, { w, h, front, other, next: null, web: new Float32Array(cells * 3), of: '', body, kernel, stood: 0 });
  }
  const of = `${eye.at.join()} ${eye.cosTurn} ${eye.cosTip} ${eye.sinTurn} ${eye.sinTip} ${eye.per} ${ask.layer}`;
  const clear = (g: Gathered): void => {
    g.cells.fill(0);
    g.laid = 0;
  };
  if (body !== null && light > 0) {
    const lays = (g: Gathered, many: number): void => lay(p, g, body, Math.min(body.count, g.laid + many), ask.grown, eye, ask.layer, w, h);
    if (of !== p.of || still) {
      clear(p.front);
      lays(p.front, still ? body.count : PAINT.moving);
      tone(p, p.front, body.count, eye.per);
      Object.assign(p, { of, stood: 0, next: null });
    } else if (p.front.laid < body.count) {
      lays(p.front, PAINT.more);
      tone(p, p.front, body.count, eye.per);
    } else if ((p.stood += 1) > PAINT.stands) {
      // (The next one is laid behind it, a part a picture, and takes its place whole.)
      if (p.next === null) {
        p.next = p.other as Gathered;
        clear(p.next);
      }
      lays(p.next, PAINT.more);
      if (p.next.laid >= body.count) {
        Object.assign(p, { front: p.next, other: p.front, next: null, stood: 0 });
        tone(p, p.front, body.count, eye.per);
      }
    }
  } else p.of = '';
  const shows = body !== null && light > 0;
  const { web } = p;
  const dots = sheet !== null && maps > 0;
  if (dots) {
    if (over.length !== cells * 3) over = new Float32Array(cells * 3);
    else over.fill(0);
    spread(sheet, eye, maps, w, h);
  }
  const [r, g, b] = ground;
  for (let i = 0, o = 0; i < cells; i += 1, o += 3) {
    let [R, G, B] = [r, g, b];
    if (shows && web[o] > 0) {
      const most = clamp((Math.max(web[o], web[o + 1], web[o + 2]) / 255) * light);
      R = R * (1 - most) + web[o] * light;
      G = G * (1 - most) + web[o + 1] * light;
      B = B * (1 - most) + web[o + 2] * light;
    }
    if (dots && (over[o] > 0 || over[o + 1] > 0 || over[o + 2] > 0)) {
      const most = clamp(Math.max(over[o], over[o + 1], over[o + 2]) / 255);
      R = R * (1 - most) + over[o];
      G = G * (1 - most) + over[o + 1];
      B = B * (1 - most) + over[o + 2];
    }
    pixels[i] = 0xff000000 | (Math.min(255, B) << 16) | (Math.min(255, G) << 8) | Math.min(255, R);
  }
}

/** The map's dots from there: smaller and closer as one leaves, each a share of the cell it has come to. */
function spread({ count, x, y, ink, beside }: Sheet, eye: Eye, maps: number, w: number, h: number): void {
  const { cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far } = eye;
  const scale = eye.per * far;
  // (At the map a dot is its cell. Farther off several share one, and of their light as much more than an even mixing stays as `dots` says.)
  const alone = maps * Math.min(1, maps * PAINT.dots);
  const again = Math.max(0, 1 - (1 - maps) * 5);
  for (let i = 0; i < count; i += 1) {
    const l = beside[i] === 1 ? alone * again : alone;
    if (l <= 0) continue;
    const [X0, Y0] = [x[i] - eye.at[0], y[i] - eye.at[1]];
    const Z = -X0 * st;
    const d = far + Z * cp + Y0 * sp;
    if (d < 0.05) continue;
    const g = scale / d;
    const X = Math.floor(w / 2 + X0 * ct * g);
    const Y = Math.floor(h / 2 + (Y0 * cp - Z * sp) * g);
    if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    const o = (Y * w + X) * 3;
    over[o] += (ink[i] & 255) * l;
    over[o + 1] += ((ink[i] >>> 8) & 255) * l;
    over[o + 2] += ((ink[i] >>> 16) & 255) * l;
  }
}
