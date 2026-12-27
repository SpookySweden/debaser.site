import { dye, type Palette } from '../engine';
import { KERNEL } from './web-kernel';
import { COOL, FADE, FARTHEST, fadesOf, GLOW, ink, INK, INKS, inksAt, inkTables, lay, LOST, newCanvas, PAINT, rollOf, SHOWN, STEPS, THICK, thickTable, WORTH, type Canvas, type Eye, type Look, type Scale, type Shown } from './web-paint';
import { ease, SIDE } from './web-ripples';

/**
 * THE WEB IN DEPTH, a picture as the page makes it: `web-paint.ts`'s sums done by the kernel (`web-kernel.ts`), with the points lying in the
 * kernel's own memory. Where a browser can't run it, the same sums as written there: slower, the same web.
 */
type Kernel = { glow: (at: number, stars: number, count: number, room: number, focal: number, dim: number, much: number, most: number) => void; size_of: () => number; look: (at: number) => number; lay: (at: number) => number; ink: (at: number) => void };
export type Caster = {
  /** The grains to show from now on (three, or six while one moment goes over into the next). `lets`: their points are nobody else's, so what lies in the kernel's memory is let go here: a moment of the web is 15 MB, and was held twice. */
  hold: (shown: readonly Shown[], lets?: boolean) => void;
  /** The finer runs' points (`web-hairs.ts`), held beside. */
  strands: (shown: readonly Shown[]) => void;
  /** A picture into `pixels`; hands how many grains were looked at. `base`: how much of the web itself is there still; `over`: what is laid on it, each run in a measure of its own. */
  paint: (pixels: Uint32Array, w: number, h: number, turned: number, eye: Eye, look: Look, scale: Scale, palette: Palette, ground: number, minute: number, base?: number, over?: readonly Layer[], stars?: Stars | null, /** Lists of the page's own dots whose light joins the web's before the ink is chosen, but for their `own` part. */ joins?: readonly Dots[]) => number;
  kernel: boolean;
  /** THE MAP'S OWN GALAXIES laid over the picture last painted (`out-map.ts`): each in one cell, in its own ink, with as much of its light as it is told. What stands before one takes at most `veils` of it, so none ever goes out. */
  dots: (pixels: Uint32Array, w: number, h: number, list: Dots, veils: number) => void;
};
/** A list of the page's own dots: where (cells), how much of its light, how far off, four each; its ink; and which of the page's it is (below 0: that one, shown again beside itself). */
export type Dots = { at: Float32Array; ink: Uint32Array; who: Int32Array; count: number; /** How much of its light has its own colour (0 to 1); the rest is the web's (`joined`), and there each is worth so much. */ own: Float32Array; worth: number };
/**
 * ONE MATTER, ONE INK: a galaxy one can tell apart has its own colour; a crowd one can't has the web's. So what a dot has beyond its own part goes into the web's sum, light and warmth, BEFORE any ink is chosen, and a full
 * rope climbs from violet to rose to gold as the web's own do. (Finished inks laid over one another, gold and blue and rose, give a yellow grey no matter has.) `much`: a dot's light in the web's measure, where a map is `wide` cells across; in a smaller window it covers less, as the web's own points do, or many in one cell would shine as a patch.
 */
export const JOINS = { much: 1.7, veils: 0.5, wide: 600 };
function joined(net: Float32Array, w: number, { at, ink, own, count, worth }: Dots): void {
  const much = JOINS.much * worth;
  for (let i = 0; i < count; i += 1) {
    const rest = at[i * 4 + 2] * (1 - own[i]);
    if (rest <= 0.002) continue;
    const o = (((at[i * 4 + 1] | 0) + 1) * (w + 2) + (at[i * 4] | 0) + 1) * 4;
    const its = ink[i];
    const bright = ((its & 255) + ((its >>> 8) & 255) + ((its >>> 16) & 255)) / 765;
    const v = much * rest * bright * (1 - JOINS.veils * Math.min(1, net[o + 2]));
    net[o] += v;
    net[o + 1] += v * PAINT.thread;
  }
}
/**
 * GOLD IS THE KNOTS', and a knot is a crowd: points of one that stand alone or in a loose handful, as they do near the eye, have the ink of a thread. So a cell is as warm as there is light about it: no warmer than `warm` with none, as warm as it
 * will with `much` times its own in the eight beside it.
 */
export const LONE = { warm: 0.26, much: 5.5 };
/** (The kernel does it as it inks: `ink` in `scripts/web-kernel/kernel.c`.) */
function cooled(net: Float32Array, w: number, h: number): void {
  const row = (w + 2) * 4;
  for (let y = 1; y <= h; y += 1) for (let o = y * row + 4, end = o + w * 4; o < end; o += 4) {
    const l = net[o];
    if (l === 0) continue;
    const warm = net[o + 1];
    if (warm <= LONE.warm * l) continue;
    const near = net[o - 4] + net[o + 4] + net[o - row - 4] + net[o - row] + net[o - row + 4] + net[o + row - 4] + net[o + row] + net[o + row + 4];
    if (near >= LONE.much * l) continue;
    const most = l * (LONE.warm + ((1 - LONE.warm) * near) / (LONE.much * l));
    if (warm > most) net[o + 1] = most;
  }
}
/** `net`: what was laid (four a cell, one cell more on every side): its third number says how much of what lies behind is hidden. */
function dotted(pixels: Uint32Array, net: Float32Array | null, w: number, { at, ink, own, count }: Dots, veils: number): void {
  const veiled = net !== null && veils > 0;
  // (As numbers with a sign: those a browser reckons with quickly.)
  const on = new Int32Array(pixels.buffer, pixels.byteOffset, pixels.length);
  const inks = new Int32Array(ink.buffer, ink.byteOffset, ink.length);
  for (let i = 0, o = 0; i < count; i += 1, o += 4) {
    const x = at[o] | 0;
    const y = at[o + 1] | 0;
    const c = y * w + x;
    let much = at[o + 2] * own[i];
    if (much <= 0.002) continue;
    if (veiled) {
      const veil = (net as Float32Array)[((y + 1) * (w + 2) + x + 1) * 4 + 2];
      much *= 1 - veils * (veil < 1 ? veil : 1);
    }
    const its = inks[i];
    if (much >= 1) {
      on[c] = its;
      continue;
    }
    // (In 256ths, two colours at a time.)
    const s = (much * 256 + 0.5) | 0;
    const g = 256 - s;
    const was = on[c];
    on[c] = 0xff000000 | ((((its & 0xff00ff) * s + (was & 0xff00ff) * g + 0x800080) >>> 8) & 0xff00ff) | ((((its & 0xff00) * s + (was & 0xff00) * g + 0x8000) >>> 8) & 0xff00);
  }
}

/** One finer run in a picture: the eye and the look in its own measure, `much` of it there (0 to 1), and how far a still finer one has taken over from it where that one is (`held`). `light`: against the web's own. */
export type Layer = { shown: Shown; /** Map widths to one of its own measure. */ measure: number; eye: Eye; look: Look; much: number; there: number; light: number };
/** Galaxies in the picture: where (cells), how much light, how old they look (0 to 1) and how far off (map widths), five each. */
export type Stars = { at: Float32Array; count: number };
/** The inks of a strand by its byte, straight: 0 to 250 cold to hot; 255 a galaxy. */
export const STRAND = { ink: Float32Array.from({ length: 256 }, (_, i) => (i > 250 ? 1 : 0.1 + 0.66 * (i / 250))), glow: Float32Array.from({ length: 256 }, () => 0), all: 1.5, budget: 45_000, hide: 0.02, dot: 1.6 };

/** The sums as `web-paint.ts` has them, for where there is no kernel. */
export function plainCaster(): Caster {
  let shown: readonly Shown[] = [];
  let canvas: Canvas | null = null;
  return {
    kernel: false,
    hold: (its) => void (shown = its),
    // (Without the kernel there are no strands: the web itself stands.)
    strands: () => undefined,
    dots: (pixels, w, h, list, veils) => dotted(pixels, canvas !== null && canvas.w === w && canvas.h === h ? canvas.at : null, w, list, veils),
    paint: (pixels, w, h, turned, eye, look, scale, palette, ground, minute, _base, _over, _stars, joins = []) => {
      if (canvas === null || canvas.w !== w || canvas.h !== h) canvas = newCanvas(w, h);
      const drawn = lay(canvas, shown, turned, eye, look, scale);
      for (const list of joins) joined(canvas.at, w, list);
      if (joins.length > 0) cooled(canvas.at, w, h);
      ink(canvas, pixels, palette, ground, minute, look.cap);
      return drawn;
    },
  };
}

/** The gas about a galaxy: how many light it, how strongly, the most a cell gets from all of them, and how much dimmer it is by itself then. */
export const GAS = { stars: 250, much: 2.4, most: 0.45, dim: 0.33 };
const CHOSEN = new Float32Array(5 * GAS.stars);
/** The `most` brightest of them. */
function brightest({ at, count }: Stars, most: number): Float32Array {
  // (By sixty-fourths of the most light there is: no sorting of thousands for a picture.)
  const many = new Uint32Array(256);
  const step = (l: number): number => Math.min(255, (l * 100) | 0);
  for (let i = 0; i < count; i += 1) many[step(at[i * 5 + 2])] += 1;
  let least = 255;
  for (let sum = many[255]; least > 1 && sum + many[least - 1] <= most; least -= 1) sum += many[least - 1];
  let n = 0;
  for (let i = 0; i < count && n < most; i += 1) if (step(at[i * 5 + 2]) >= least) CHOSEN.set(at.subarray(i * 5, i * 5 + 5), 5 * n++);
  return CHOSEN.subarray(0, n * 5);
}
/** The colours of a galaxy by its age: light blue, near white, gold, light red (33 steps, three each). */
let inked: { of: string; at: Float32Array } | null = null;
function starInks(palette: Palette): Float32Array {
  const of = `${palette['royal-blue']} ${palette.vellum} ${palette.daffodil} ${palette['light-red']}`;
  if (inked?.of === of) return inked.at;
  const rgb = (name: Parameters<typeof dye>[1]): number[] => [0, 8, 16].map((by) => (dye(palette, name) >>> by) & 255);
  const [blue, pale, gold, red] = [rgb('royal-blue'), rgb('vellum'), rgb('daffodil'), rgb('light-red')];
  const light = blue.map((v, c) => v + (pale[c] - v) * 0.45);
  const ramp = [light, pale, gold, red];
  const at = Float32Array.from({ length: 99 }, (_, i) => {
    const t = (Math.floor(i / 3) / 32) * 3;
    const k = Math.min(2, Math.floor(t));
    return ramp[k][i % 3] + (ramp[k + 1][i % 3] - ramp[k][i % 3]) * (t - k);
  });
  inked = { of, at };
  return at;
}
/** Each galaxy in the one cell it is in, in its own colour, as far as it outshines the web there; what stands before it hides its share. So nowhere is one switched on. */
function dewed(pixels: Uint32Array, net: Float32Array, w: number, h: number, { at, count }: Stars, inks: Float32Array, ground: number): void {
  void h;
  for (let i = 0; i < count * 5; i += 5) {
    const [x, y] = [at[i] | 0, at[i + 1] | 0];
    const o = ((y + 1) * (w + 2) + x + 1) * 4;
    const v = at[i + 2] * Math.max(0, 1 - net[o + 2]);
    const share = v / (v + 0.5 * net[o] + 0.02);
    const tone = 1 - Math.exp(-1.6 * v);
    const k = Math.round(Math.max(0, Math.min(1, at[i + 3])) * 32) * 3;
    const was = pixels[y * w + x];
    let to = 255 << 24;
    for (let c = 0; c < 3; c += 1) {
      const by = c * 8;
      const [a, g] = [(was >>> by) & 255, (ground >>> by) & 255];
      // (Never darker for it.)
      to |= Math.round(Math.max(a, a + (g + (inks[k + c] - g) * tone - a) * share)) << by;
    }
    pixels[y * w + x] = to >>> 0;
  }
}

const PAGE = 65536;
/** Where the kernel's numbers begin: its own few and its stack lie before them. */
const BASE = 65536;
const READING = 15;
/** How many readings the kernel has room for: three of a moment, three of the next, and two to come (the block's galaxies, a list of their own in their own inks, among the threads and hidden by them as any grain is: nothing fills these yet). */
const READINGS_MOST = 8;
export function newCaster(): Caster {
  let its: Kernel;
  let memory: WebAssembly.Memory;
  try {
    const code = Uint8Array.from(atob(KERNEL), (c) => c.charCodeAt(0));
    memory = new WebAssembly.Memory({ initial: 256 });
    its = new WebAssembly.Instance(new WebAssembly.Module(code), { env: { memory } }).exports as unknown as Kernel;
  } catch {
    return plainCaster();
  }
  let top = BASE;
  /** Room for so many bytes, at a sixteenth. */
  const room = (bytes: number): number => {
    const at = top;
    top += Math.ceil(bytes / 16) * 16;
    const short = top - memory.buffer.byteLength;
    if (short > 0) memory.grow(Math.ceil(short / PAGE));
    return at;
  };
  const HEAD = room(its.size_of());
  const fade = room((STEPS + 2) * 4);
  const cool = room((STEPS + 2) * 4);
  const there = room((STEPS + 2) * 4);
  const bins = room(65538 * 4);
  const roll = room(2048 * 4);
  const table = room(INKS * 64 * 4);
  const star = room(GAS.stars * 20);
  const [inked2, glow2] = [room(256 * 4), room(256 * 4)];
  const [worth, inked, glow, thick] = [room(256 * 4), room(256 * 4), room(256 * 4), room(2048 * 4)];
  /** Each reading's lists, in a place of its own that only grows: the moment before, the moment after, and in turn. */
  const places = new Map<object, { at: number; bytes: number; /** Where each list begins: at, much, fold, box, first, held, falling, go, way. */ lists: number[] }>();
  const spare: { at: number; bytes: number }[] = [];
  let sized = { w: 0, h: 0, net: 0, pixels: 0, lit: 0 };
  let sorted = { keys: 0, order: 0, part: 0, boxes: 0 };
  let shown: readonly Shown[] = [];
  let finer: readonly Shown[] = [];
  const bytesOf = ({ grains: g }: Shown): number => g.count * (6 + (g.go === undefined ? 0 : 4) + (g.way === undefined ? 0 : 4)) + g.held.length * 64 + 256;

  function hold(next: readonly Shown[], lets = false): void {
    shown = next;
    keep([...shown, ...finer]);
    if (lets) for (const { grains } of next) Object.assign(grains, { at: NO_POINTS, much: NO_BYTES, fold: NO_BYTES });
  }
  function strands(next: readonly Shown[]): void {
    finer = next;
    keep([...shown, ...finer]);
  }
  function keep(next: readonly Shown[]): void {
    const wanted = new Set<object>(next.map(({ grains }) => grains));
    for (const [grains, place] of places) if (!wanted.has(grains)) {
      places.delete(grains);
      spare.push(place);
    }
    for (const one of next) {
      const g = one.grains;
      if (places.has(g)) continue;
      const bytes = bytesOf(one);
      const i = spare.findIndex((place) => place.bytes >= bytes);
      const place = { ...(i >= 0 ? spare.splice(i, 1)[0] : { bytes: Math.ceil(bytes * 1.3), at: room(Math.ceil(bytes * 1.3)) }), lists: [] as number[] };
      places.set(g, place);
      let at = place.at;
      const put = (list: Uint32Array | Float32Array | Uint8Array): void => {
        place.lists.push(at);
        new Uint8Array(memory.buffer, at, list.byteLength).set(new Uint8Array(list.buffer, list.byteOffset, list.byteLength));
        at += Math.ceil(list.byteLength / 16) * 16;
      };
      for (const list of [g.at, g.much, g.fold, g.box, g.first, g.held, one.falling]) put(list);
      if (g.go !== undefined) put(g.go);
      if (g.way !== undefined) put(g.way);
    }
    const boxes = next.reduce((sum, { grains }) => sum + grains.held.length, 0);
    if (boxes > sorted.boxes) {
      const many = Math.ceil(boxes * 1.2);
      sorted = { boxes: many, keys: room(many * 8), order: room(many * 4), part: room(many * 4) };
    }
  }

  function size(w: number, h: number): void {
    if (sized.w === w && sized.h === h) return;
    // (A window seldom changes size: its old room is left lying.)
    sized = { w, h, net: room((w + 2) * (h + 2) * 16), pixels: room(w * h * 4), lit: room((w + 2) * (h + 2) * 12) };
  }

  /** One laying of points told to the kernel. `on`: over what lies there already. */
  function tell(list: readonly Shown[], w: number, h: number, turned: number, eye: Eye, look: Look, light: number, finerAt: readonly number[], strand: boolean, on: boolean, measure = 1, lone = 0): void {
    fadesOf(look);
    const F = new Float32Array(memory.buffer);
    const I = new Int32Array(memory.buffer);
    F.set(FADE, fade / 4);
    F.set(COOL, cool / 4);
    F.set(SHOWN, there / 4);
    const lensY = (eye.lens * h) / w;
    const last = Math.min(FARTHEST - 0.5, look.from - Math.log(LOST) * look.haze);
    let at = HEAD / 4;
    const real = (...its1: number[]): void => {
      for (const v of its1) F[at++] = v;
    };
    const whole = (...its1: number[]): void => {
      for (const v of its1) I[at++] = v;
    };
    real(...eye.at, ...eye.right, ...eye.down, ...eye.ahead, ...look.about, ...(look.cut === null ? [0, 0, 0, 0] : [...look.cut.n, look.cut.d]));
    real(w / 2 / eye.lens, eye.lens, lensY, Math.sqrt(1 + eye.lens * eye.lens), Math.sqrt(1 + lensY * lensY), look.near, last, look.open, SIDE, STEPS / FARTHEST);
    const focal = w / 2 / eye.lens;
    const all = strand ? [STRAND.all, STRAND.all, STRAND.all] : [...PAINT.all, PAINT.all[1]];
    real(...finerAt, INKS, turned, (light * PAINT.gain * focal * focal) / 65536, strand ? STRAND.dot : (look.dot ?? PAINT.dot), strand ? STRAND.hide : PAINT.hide, look.cap, ...all, strand ? STRAND.budget : (look.budget ?? PAINT.budget), 0, measure);
    whole(w, h, list.length, look.cut === null ? 0 : 1, PAINT.tones, 0);
    for (let k = 0; k < READINGS_MOST; k += 1) {
      if (k >= list.length) {
        at += READING;
        continue;
      }
      const { grains: g, level, late } = list[k];
      const { lists } = places.get(g) as { lists: number[] };
      whole(...lists.slice(0, 7));
      whole(g.held.length);
      real(g.brick);
      whole(level, late ? 1 : 0, g.go === undefined ? 0 : lists[7]);
      real(list[k].runs ?? 0, (g.far ?? 0) * (list[k].runs ?? 0));
      whole(g.way === undefined ? 0 : lists[g.go === undefined ? 7 : 8]);
    }
    whole(fade, cool, there, worth, strand ? inked2 : inked, strand ? glow2 : glow, thick, sorted.keys, sorted.order, bins, sorted.part, sized.net, roll, table, sized.pixels, on ? 1 : 0, 6);
    real(lone, LONE.much);
  }

  function paint(pixels: Uint32Array, w: number, h: number, turned: number, eye: Eye, look: Look, scale: Scale, palette: Palette, ground: number, minute: number, base = 1, over: readonly Layer[] = [], stars: Stars | null = null, joins: readonly Dots[] = []): number {
    size(w, h);
    inkTables();
    thickTable();
    const inks = inksAt(palette, ground, minute);
    const F = new Float32Array(memory.buffer);
    F.set(WORTH, worth / 4);
    F.set(INK, inked / 4);
    F.set(GLOW, glow / 4);
    F.set(STRAND.ink, inked2 / 4);
    F.set(STRAND.glow, glow2 / 4);
    F.set(THICK, thick / 4);
    F.set(rollOf(minute), roll / 4);
    new Uint32Array(memory.buffer).set(inks, table / 4);
    const { full, gone } = PAINT.finer;
    let drawn = 0;
    // (The web itself gives way as the strands come: its points thin and dim together. Gone, it isn't even looked at.)
    tell(base > 0 ? shown : [], w, h, turned, eye, look, scale.light * base, [full, gone, full, gone], false, false, 1, joins.length > 0 ? LONE.warm : 0);
    its.look(HEAD);
    drawn += its.lay(HEAD);
    for (const layer of over) {
      // (`much` and `there` go in as distances so great that they are the same everywhere: `finerAt`'s own easing gives them back.)
      const as = (v: number): [number, number] => [-(1 - v) * GREAT, -(1 - v) * GREAT + GREAT];
      tell([layer.shown], w, h, 0, layer.eye, layer.look, scale.light * layer.light, [...as(layer.much), ...as(layer.there)], true, true, layer.measure);
      its.look(HEAD);
      drawn += its.lay(HEAD);
    }
    if (stars !== null && stars.count > 0 && look.gas !== false) {
      // THEY LIGHT THE GAS: only the brightest (they come brightest first, but for their distance), and only what is truly near, in depth too. So a strand is dark until a galaxy stands on it.
      const some = brightest(stars, GAS.stars);
      F.set(some, star / 4);
      its.glow(HEAD, star, some.length / 5, sized.lit, w / 2 / eye.lens, 1 - GAS.dim * look.open * ease((minute - 15) / 7), GAS.much, GAS.most);
    }
    for (const list of joins) joined(new Float32Array(memory.buffer, sized.net, (w + 2) * (h + 2) * 4), w, list);
    its.ink(HEAD);
    if (stars !== null) dewed(new Uint32Array(memory.buffer, sized.pixels, w * h), new Float32Array(memory.buffer, sized.net, (w + 2) * (h + 2) * 4), w, h, stars, starInks(palette), ground);
    pixels.set(new Uint32Array(memory.buffer, sized.pixels, w * h));
    return drawn;
  }
  const dots = (pixels: Uint32Array, w: number, h: number, list: Dots, veils: number): void => dotted(pixels, sized.w === w && sized.h === h && sized.net > 0 ? new Float32Array(memory.buffer, sized.net, (w + 2) * (h + 2) * 4) : null, w, list, veils);
  return { kernel: true, hold, strands, paint, dots };
}
const GREAT = 1e6;
const [NO_POINTS, NO_BYTES] = [new Uint32Array(0), new Uint8Array(0)];
