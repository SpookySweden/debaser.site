import { MOMENTS, momentOf, UNIT, type Points } from './whole-points';
import { EATS, type Ball } from './whole-dark';
import { WHOLE_KERNEL } from './whole-kernel';
import { BAYER, DOUBLINGS, inkOf, inksAt, LEVELS, lightAt, LITS, NEARS, SCALE, shadesAt, STEP, WARM } from './whole-ink';
import type { Chart, Eye } from './whole-view';

/**
 * THE WHOLE (`whole-words.ts`), its picture. Every point of matter lays its light in one cell: the more, the thicker matter lies about it, and the nearer it is. What a cell has gathered is its tone and its ink, by one scale for every view (`whole-ink.ts`):
 * violet where matter is thin, rose and gold in the ropes, white in the knots; warmer where streams have met, colder and dimmer far behind. Nothing is blurred and nothing is drawn that is not matter. Over it, near the map, goes the map's own
 * picture, each of its lit cells a dot on the sheet the map is (`sheetOf`).
 *
 * While something moves a part of the points is laid afresh each picture; where one stands the rest follows, picture by picture, and then nothing is done until the universe has gone on a little.
 */
export const PAINT = {
  /** Points laid while one moves, and how many more a picture where one stands. */
  moving: 700_000, more: 350_000,
  /** How many pictures a finished one stands, where nothing moves, until the next is begun behind it. */
  stands: 75,
  /** The map's own dots, as they run together far off. */
  dots: 1.15,
};
const clamp = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** What one laying gathers, four whole numbers a cell: light, and of it how much was warm, how much lay how far back, and how much stood how near the dark. `at`: where it is in the kernel's room (0: there is none). */
type Gathered = { cells: Uint32Array; laid: number; at: number };
/** THE KERNEL (`scripts/whole-kernel/lay.c`): `layPlain`, four points at a time, and `tonePlain`, four cells. Its room holds the points themselves, which are kept nowhere else then, and two pictures' cells. */
type Kernel = { lay: (ask: number, from: number, to: number) => void; tone: (ask: number) => void; /** Where its ink, its two fields and its picture are. */ ink: number; levels: number; shades: number; bayer: number; run: number; across: number; to: number; memory: WebAssembly.Memory; body: Points; points: number; lights: number; ask: number; cells: [number, number] };
export type Picture = { w: number; h: number; /** What is shown; what is being laid behind it, and the room for that. */ front: Gathered; next: Gathered | null; /** The web on its ground, as colours; what it is of. */ web: Uint32Array; toned: string; of: string; stood: number; body: Points | null; kernel: Kernel | null; other: Gathered | null };
const gathered = (n: number): Gathered => ({ cells: new Uint32Array(n * 4), laid: 0, at: 0 });
export const newPicture = (): Picture => ({ w: 0, h: 0, front: gathered(0), next: null, web: new Uint32Array(0), toned: '', of: '', stood: 0, body: null, kernel: null, other: null });

/** The map's own picture as dots on its sheet: where each lit cell is (map widths from the map's middle), and its colour. `inside`: how far it is from the map's nearest edge (0 and under: it is the map shown again beside itself). */
export type Sheet = { w: number; h: number; pixels: Uint32Array; count: number; x: Float32Array; y: Float32Array; ink: Uint32Array; inside: Float32Array };
export function sheetOf(pixels: Uint32Array, chart: Chart, w: number, h: number, ground: number): Sheet {
  let count = 0;
  for (let i = 0; i < pixels.length; i += 1) if (pixels[i] !== 0 && pixels[i] !== ground) count += 1;
  const out: Sheet = { w, h, pixels, count, x: new Float32Array(count), y: new Float32Array(count), ink: new Uint32Array(count), inside: new Float32Array(count) };
  for (let y = 0, i = 0, o = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
    if (pixels[i] === 0 || pixels[i] === ground) continue;
    out.x[o] = chart.x + (x + 0.5 - w / 2) / chart.per;
    out.y[o] = chart.y + (y + 0.5 - h / 2) / chart.per;
    out.inside[o] = Math.min(0.5 - Math.abs(out.x[o]), 0.25 - Math.abs(out.y[o]));
    out.ink[o++] = pixels[i];
  }
  return out;
}

export type Ask = { body: Points | null; /** The growth of this moment, as the file counts it. */ grown: number; eye: Eye; /** How far before and behind the map's sheet matter shows. */ layer: number; /** How strongly the universe burns now, and how much it has left to burn, 0 to 1. */ lit: number; left: number; /** How much of the web there is, and of the map's own picture; so many times its own light the web is shown with (none said: once). */ light: number; maps: number; gain?: number; sheet: Sheet | null; ground: readonly number[]; still: boolean; /** The dark inside it, once it is born. */ dark?: Ball | null };

const LIGHT = new Float32Array(256);

/** The dark as the eye has it: `x`, `y` beside what one looks at, and its middle in the eye's own three ways. */
function darkSeen({ x: X, y: Y, r, band }: Ball, { at: [atX, atY, atZ], cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far }: Eye) {
  const [x, y, z] = [X - atX, Y - atY, -atZ];
  const Z = z * ct - x * st;
  const [cx, cy, cz] = [x * ct + z * st, y * cp - Z * sp, far + Z * cp + y * sp];
  return { x, y, z, r, band, cx, cy, cz, cc: cx * cx + cy * cy + cz * cz, rr: r * r };
}
/** The points `from` to `to`, each laid in its cell. (Held against the kernel: `Temp/check-omega-whole.cjs`.) */
export function layPlain(cells: Uint32Array, { off: [offX, offY], at, thick, share, hot, count, grow }: Points, from: number, to: number, grown: number, eye: Eye, layer: number, w: number, h: number, dark: Ball | null = null): void {
  const moment = Math.max(-1, momentOf(grow, grown));
  const k = Math.max(0, Math.min(MOMENTS - 2, Math.floor(moment)));
  const f = clamp(moment - k);
  const [a, b] = [k * count * 3, (k + 1) * count * 3];
  const [ta, tb] = [k * count, (k + 1) * count];
  const { cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far } = eye;
  const by = 1 / UNIT;
  const scale = eye.per * far;
  // (The points are counted from the body's own middle.)
  const [atX, atY, atZ] = [eye.at[0] - offX, eye.at[1] - offY, eye.at[2]];
  const open = layer < 1.4;
  const back = (1 - SCALE.back) / 2;
  lightAt(eye.per, LIGHT);
  const seen = dark === null ? null : darkSeen(dark, eye);
  for (let i = from, o = from * 3; i < to; i += 1, o += 3) {
    let z = (at[a + o + 2] + (at[b + o + 2] - at[a + o + 2]) * f) * by;
    let l = share[i] * LIGHT[(thick[ta + i] + (thick[tb + i] - thick[ta + i]) * f) | 0];
    if (open) {
      const deepIn = z < 0 ? -z : z;
      if (deepIn >= layer) continue;
      l *= 1 - deepIn / layer;
    }
    z -= atZ;
    let x = (at[a + o] + (at[b + o] - at[a + o]) * f) * by - atX;
    let y = (at[a + o + 1] + (at[b + o + 1] - at[a + o + 1]) * f) * by - atY;
    let near = 0;
    if (seen !== null) {
      const [u, v, s] = [x - seen.x, y - seen.y, z - seen.z];
      const off = Math.sqrt(u * u + v * v + s * s) - seen.r;
      if (off <= 0) continue;
      // (Drawn in: the nearer the edge, the more of the way to it is gone. Nothing that is outside comes inside by it.)
      if (off < EATS.falls) {
        const t = 1 - off / EATS.falls;
        const keep = 1 - (off * EATS.pull * t * t) / (off + seen.r);
        x = seen.x + u * keep;
        y = seen.y + v * keep;
        z = seen.z + s * keep;
      }
      if (off < seen.band) {
        near = 1 - off / seen.band;
        l *= Math.min(1, (1 - near) * 3) * (1 + EATS.glows * near);
      }
    }
    const Z = z * ct - x * st;
    const d = Z * cp + y * sp;
    const g = scale / (far + d);
    // (What is right before the eye is passed by.)
    if (g <= 0 || far + d < SCALE.passed) continue;
    const X = w / 2 + (x * ct + z * st) * g;
    const Y = h / 2 + (y * cp - Z * sp) * g;
    if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    if (seen !== null) {
      // (What lies behind it is not seen: the line from the eye goes into the dark before it comes there.)
      const [px, py, pz] = [x * ct + z * st, y * cp - Z * sp, far + d];
      const [pp, pc] = [px * px + py * py + pz * pz, px * seen.cx + py * seen.cy + pz * seen.cz];
      if (pc < pp && pc > 0 && seen.cc - (pc * pc) / pp < seen.rr) continue;
    }
    const c = (Y | 0) * w + (X | 0);
    // (As much nearer as it is itself, so much more of its light comes to one.)
    const nearer = far / (far + d);
    const units = Math.min(SCALE.most, Math.floor(l * nearer * nearer * (1 - back * clamp((d + 1) / 2) * 2)));
    cells[c * 4] += units;
    cells[c * 4 + 1] += (units * hot[i]) >>> 8;
    cells[c * 4 + 2] += (units * Math.floor(255 * clamp((d - SCALE.deepFrom) / SCALE.deepOver))) >>> 8;
    cells[c * 4 + 3] += (units * Math.floor(255 * near)) >>> 8;
  }
}

/** How the kernel is asked: the order of `Ask` in lay.c. */
function kernelOf(body: Points, n: number): Kernel | null {
  if (typeof WebAssembly === 'undefined') return null;
  try {
    const { count } = body;
    const round = (bytes: number): number => Math.ceil(bytes / 16) * 16 + 16;
    const [at, bytes, cells] = [round(count * 3 * MOMENTS * 2), round(count * (MOMENTS + 2)), round(n * 16)];
    const memory = new WebAssembly.Memory({ initial: Math.ceil((at + bytes + cells * 2 + n * 12 + 64 + 32768 + 24576) / 65536) });
    const code = Uint8Array.from(atob(WHOLE_KERNEL), (c) => c.charCodeAt(0));
    const its = new WebAssembly.Instance(new WebAssembly.Module(code), { env: { memory } }).exports as unknown as { lay: Kernel['lay']; tone: Kernel['tone']; __heap_base: WebAssembly.Global };
    if (typeof its.tone !== 'function') return null;
    const ask = Math.ceil((its.__heap_base.value as number) / 16) * 16;
    const lights = ask + 144;
    const ink = lights + 1024;
    const levels = ink + Math.ceil((257 * NEARS * 4) / 16) * 16;
    const shades = levels + STEP * DOUBLINGS * 8;
    const bayer = shades + 128;
    const points = bayer + 64;
    new Uint16Array(memory.buffer, levels, LEVELS.length).set(LEVELS);
    new Int32Array(memory.buffer, bayer, 16).set(BAYER);
    const moved: Points = { ...body, at: new Int16Array(memory.buffer, points, count * 3 * MOMENTS), thick: new Uint8Array(memory.buffer, points + at, count * MOMENTS), share: new Uint8Array(memory.buffer, points + at + count * MOMENTS, count), hot: new Uint8Array(memory.buffer, points + at + count * (MOMENTS + 1), count) };
    for (const k of ['at', 'thick', 'share', 'hot'] as const) moved[k].set(body[k]);
    const run = points + at + bytes + cells * 2;
    return { lay: its.lay, tone: its.tone, ink, levels, shades, bayer, run, across: run + n * 4, to: run + n * 8, memory, body: moved, points, lights, ask, cells: [points + at + bytes, points + at + bytes + cells] };
  } catch {
    return null;
  }
}
const NONE = new Float32Array(11);
function lay(p: Picture, into: Gathered, body: Points, to: number, grown: number, eye: Eye, layer: number, w: number, h: number, dark: Ball | null): void {
  const { kernel } = p;
  const from = into.laid;
  into.laid = to;
  if (kernel === null) return layPlain(into.cells, body, from, to, grown, eye, layer, w, h, dark);
  const { memory, ask, points, body: { count } } = kernel;
  const moment = Math.max(-1, momentOf(body.grow, grown));
  const k = Math.max(0, Math.min(MOMENTS - 2, Math.floor(moment)));
  const thick = points + Math.ceil((count * 3 * MOMENTS * 2) / 16) * 16 + 16;
  const ints = new Int32Array(memory.buffer, ask, 11);
  ints.set([points + k * count * 6, points + (k + 1) * count * 6, thick + k * count, thick + (k + 1) * count, thick + MOMENTS * count, thick + (MOMENTS + 1) * count, kernel.lights, into.at, w, h, layer < 1.4 ? 1 : 0]);
  new Float32Array(memory.buffer, ask + 44, 13).set([clamp(moment - k), 1 / UNIT, eye.at[0] - body.off[0], eye.at[1] - body.off[1], eye.at[2], eye.cosTurn, eye.sinTurn, eye.cosTip, eye.sinTip, eye.far, eye.per * eye.far, layer, (1 - SCALE.back) / 2]);
  // (The dark: a radius of 0 is none.)
  const seen = dark === null ? null : darkSeen(dark, eye);
  new Float32Array(memory.buffer, ask + 96, 11).set(seen === null ? NONE : [seen.r, seen.band, seen.x, seen.y, seen.z, seen.cx, seen.cy, seen.cz, EATS.falls, EATS.pull, EATS.glows]);
  lightAt(eye.per, new Float32Array(memory.buffer, kernel.lights, 256));
  // (In fours, and the few at the end by the page's own hand.)
  const fours = from + ((to - from) >> 2) * 4;
  kernel.lay(ask, from, fours);
  if (fours < to) layPlain(into.cells, body, fours, to, grown, eye, layer, w, h, dark);
}

/** The light of each cell run together over 5 squares each way. */
let [run, across] = [new Uint32Array(0), new Uint32Array(0)];
function about(a: Uint32Array, w: number, h: number): Uint32Array {
  if (run.length !== w * h) [run, across] = [new Uint32Array(w * h), new Uint32Array(w * h)];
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
      run[o + x] = row[x];
    }
  }
  return run;
}

/** What was gathered as light and ink, on the ground; `many`: how many points there are for each one laid. (Held against the kernel, as `layPlain` is.) */
export function tonePlain(cells: Uint32Array, to: Uint32Array, w: number, h: number, many: number, light: number, ground: readonly number[], lit = 1, left = 0.6): void {
  const [inks, shades] = [inksAt(lit, left), shadesAt(light)];
  const round = about(cells, w, h);
  const bare = (0xff000000 | (ground[2] << 16) | (ground[1] << 8) | ground[0]) >>> 0;
  for (let y = 0, i = 0; y < h; y += 1) for (let x = 0; x < w; x += 1, i += 1) {
    const units = cells[i * 4];
    to[i] = units === 0 ? bare : inkOf(units, cells[i * 4 + 1], cells[i * 4 + 2], cells[i * 4 + 3], round[i], many, ((y & 3) << 2) | (x & 3), inks, shades, ground);
  }
}
/** How the kernel is asked for it: the order of `Tone` in lay.c. */
function tone(p: Picture, count: number, gain: number, light: number, ground: readonly number[], lit: number, left: number): void {
  const { front, kernel, w, h } = p;
  const many = (gain * count) / Math.max(1, front.laid);
  if (kernel === null) return tonePlain(front.cells, p.web, w, h, many, light, ground, lit, left);
  const { memory, ask, ink, levels, shades, bayer, run, across, to } = kernel;
  new Uint32Array(memory.buffer, ink, 257 * NEARS).set(inksAt(lit, left));
  new Uint32Array(memory.buffer, shades, SCALE.tones + 1).set(shadesAt(light));
  new Int32Array(memory.buffer, ask, 17).set([front.at, ink, levels, shades, bayer, run, across, to, w, h, SCALE.tones, WARM.heat, WARM.cold, ...ground, STEP * DOUBLINGS - 1]);
  new Float32Array(memory.buffer, ask + 68, 2).set([many, many * 0.04]);
  kernel.tone(ask);
}

let over = new Float32Array(0);
/** The picture of this moment from there. */
export function laidOn(p: Picture, pixels: Uint32Array, w: number, h: number, ask: Ask): void {
  const { body, eye, still, light, sheet, maps } = ask;
  const ground = ask.ground.map((v) => Math.floor(v));
  const [lit, left] = [ask.lit, ask.left].map((v) => Math.round(clamp(v) * LITS) / LITS);
  const cells = w * h;
  const dark = ask.dark ?? null;
  if (p.w !== w || p.h !== h || (body !== null && p.body !== body)) {
    // (The points go over into the kernel's room, and are kept there alone.)
    const kernel = body === null ? null : kernelOf(body, cells);
    if (kernel !== null && body !== null) Object.assign(body, kernel.body);
    const [front, other] = [0, 1].map((k): Gathered => (kernel === null ? gathered(body === null ? 0 : cells) : { cells: new Uint32Array(kernel.memory.buffer, kernel.cells[k], cells * 4), laid: 0, at: kernel.cells[k] }));
    Object.assign(p, { w, h, front, other, next: null, web: kernel === null ? new Uint32Array(cells) : new Uint32Array(kernel.memory.buffer, kernel.to, cells), toned: '', of: '', body, kernel, stood: 0 });
  }
  const of = `${eye.at.join()} ${eye.cosTurn} ${eye.cosTip} ${eye.sinTurn} ${eye.sinTip} ${eye.per} ${ask.layer} ${dark === null ? '' : dark.r.toFixed(4)}`;
  const clear = (g: Gathered): void => {
    g.cells.fill(0);
    g.laid = 0;
  };
  if (body !== null && light > 0) {
    const lays = (g: Gathered, many: number): void => lay(p, g, body, Math.min(body.count, g.laid + many), ask.grown, eye, ask.layer, w, h, dark);
    if (of !== p.of || still) {
      clear(p.front);
      lays(p.front, still ? body.count : PAINT.moving);
      Object.assign(p, { of, stood: 0, next: null });
    } else if (p.front.laid < body.count) {
      lays(p.front, PAINT.more);
    } else if ((p.stood += 1) > PAINT.stands) {
      // (The next one is laid behind it, a part a picture, and takes its place whole.)
      if (p.next === null) {
        p.next = p.other as Gathered;
        clear(p.next);
      }
      lays(p.next, PAINT.more);
      if (p.next.laid >= body.count) {
        Object.assign(p, { front: p.next, other: p.front, next: null, stood: 0 });
        p.toned = '';
      }
    }
    const toned = `${of} ${ask.gain ?? 1} ${light} ${lit} ${left} ${ground.join()} ${p.front.laid}`;
    if (toned !== p.toned || still) tone(p, body.count, ask.gain ?? 1, light, ground, lit, left);
    p.toned = toned;
    pixels.set(p.web);
  } else {
    p.of = p.toned = '';
    pixels.fill((0xff000000 | (ground[2] << 16) | (ground[1] << 8) | ground[0]) >>> 0);
  }
  if (sheet === null || maps <= 0) return;
  if (over.length !== cells * 4) over = new Float32Array(cells * 4);
  else over.fill(0);
  spread(sheet, eye, maps, w, h);
  for (let i = 0, o = 0; i < cells; i += 1, o += 4) {
    const there = over[o + 3];
    if (there <= 0) continue;
    // (One dot to a cell covers it, as on the map. More of them are brighter together, but not as much as they are many.)
    const by = there > 1 ? 1 / Math.sqrt(there) : 1;
    const keep = Math.max(0, 1 - there);
    const v = pixels[i];
    pixels[i] = (0xff000000 | (Math.min(255, ((v >>> 16) & 255) * keep + over[o + 2] * by) << 16) | (Math.min(255, ((v >>> 8) & 255) * keep + over[o + 1] * by) << 8) | Math.min(255, (v & 255) * keep + over[o] * by)) >>> 0;
  }
}

/** So far in from the map's edge (map widths) its dots have their full light again. */
const RIM = 0.15;
/** The map's dots from there: smaller and closer as one leaves, each a share of the cell it has come to. */
function spread({ count, x, y, ink, inside }: Sheet, eye: Eye, maps: number, w: number, h: number): void {
  const { cosTurn: ct, sinTurn: st, cosTip: cp, sinTip: sp, far } = eye;
  const scale = eye.per * far;
  // (At the map a dot is its cell.)
  const alone = maps * Math.min(1, maps * PAINT.dots);
  // (Left, the map has no edge to be seen: its dots fade towards it, over `RIM`, and what was shown of it beside itself is gone.)
  const rim = Math.min(1, (1 - maps) * 5);
  for (let i = 0; i < count; i += 1) {
    const near = Math.max(0, Math.min(1, inside[i] / RIM));
    const l = alone * (1 - rim * (1 - near * near * (3 - 2 * near)));
    if (l <= 0) continue;
    const [X0, Y0] = [x[i] - eye.at[0], y[i] - eye.at[1]];
    const Z = -eye.at[2] * ct - X0 * st;
    const d = far + Z * cp + Y0 * sp;
    if (d < 0.05) continue;
    const g = scale / d;
    const X = Math.floor(w / 2 + (X0 * ct - eye.at[2] * st) * g);
    const Y = Math.floor(h / 2 + (Y0 * cp - Z * sp) * g);
    if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
    const o = (Y * w + X) * 4;
    over[o] += (ink[i] & 255) * l;
    over[o + 1] += ((ink[i] >>> 8) & 255) * l;
    over[o + 2] += ((ink[i] >>> 16) & 255) * l;
    over[o + 3] += l;
  }
}
