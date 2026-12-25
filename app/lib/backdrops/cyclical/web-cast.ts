import { dye, type Palette } from '../engine';
import { KERNEL } from './web-kernel';
import { COOL, FADE, FARTHEST, fadesOf, GLOW, ink, INK, INKS, inksAt, inkTables, lay, LOST, newCanvas, PAINT, rollOf, SHOWN, STEPS, THICK, thickTable, WORTH, type Canvas, type Eye, type Look, type Scale, type Shown } from './web-paint';
import { MUCH } from './web-points';
import { ease, SIDE } from './web-ripples';
import { BYTES } from './web-hairs';
import { byDepth, gapOf, LAYER } from './web-still';
import { GLIDE, GLIDES, type Glide } from './web-glide';

/**
 * THE WEB IN DEPTH, a picture as the page makes it: `web-paint.ts`'s sums done by the kernel (`web-kernel.ts`), with the points lying in the
 * kernel's own memory. Where a browser can't run it, the same sums as written there: slower, the same web.
 */
type Kernel = { carried: (px: number, w: number, h: number, rest: number, deep: number, w0: number, h0: number, m: number, much: number, none: number) => void; matter: (at: number, lit: number, p: number, heats: number) => number; woven: (lit: number, pixels: number, w: number, h: number, p: number, scale: number, inks: number, room: number) => void; over: (lit: number, w: number, h: number, rest: number, far: number, w0: number, h0: number, m: number, much: number) => void; glow: (at: number, stars: number, count: number, room: number, focal: number, dim: number, much: number, most: number) => void; size_of: () => number; look: (at: number) => number; lay: (at: number) => number; ink: (at: number) => void };
export type Caster = {
  /** The grains to show from now on (three, or six while one moment goes over into the next). */
  hold: (shown: readonly Shown[]) => void;
  /** The finer runs' points (`web-hairs.ts`), held beside. */
  strands: (shown: readonly Shown[]) => void;
  /** A picture into `pixels`; hands how many grains were looked at. `base`: how much of the web itself is there still; `over`: what is laid on it, each run in a measure of its own. */
  paint: (pixels: Uint32Array, w: number, h: number, turned: number, eye: Eye, look: Look, scale: Scale, palette: Palette, ground: number, minute: number, base?: number, over?: Layers, stars?: Stars | null, /** Lists of the page's own dots whose light joins the web's before the ink is chosen, but for their `own` part. */ joins?: readonly Dots[]) => number;
  kernel: boolean;
  /** Pictures that are inked already (`Rest.ink`), carried along and laid over one another; `none` where there is nothing of them. False: it can't. */
  glide: (pixels: Uint32Array, w: number, h: number, rests: readonly Rest[], none: number, /** Under the map, which has black ground everywhere. True: only one of them, this picture has cost enough already. */ hurry?: boolean) => boolean;
  /** Pictures that have their colours, carried to where one stands; without the kernel there are none. */
  /** It begins again as a new one. */ anew?: () => void; carry?: (rests: readonly Rest[], w: number, h: number) => Float32Array;
  /** THE MAP'S OWN GALAXIES laid over the picture last painted (`out-map.ts`): each in one cell, in its own ink, with as much of its light as it is told. What stands before one takes at most `veils` of it, so none ever goes out. */
  dots: (pixels: Uint32Array, w: number, h: number, list: Dots, veils: number) => void;
};
/** A list of the page's own dots: where (cells), how much of its light, how far off, four each; its ink; and which of the page's it is (below 0: that one, shown again beside itself). */
export type Dots = { at: Float32Array; ink: Uint32Array; who: Int32Array; count: number; /** How much of its light has its own colour (0 to 1); the rest is the web's (`joined`), and there each is worth so much. */ own: Float32Array; worth: number; /** On a cloth that is inked already: none makes its cell darker. */ lifts?: boolean };
/**
 * ONE MATTER, ONE INK: a galaxy one can tell apart has its own colour; a crowd one can't has the web's. So what a dot has beyond its own part goes into the web's sum, light and warmth, BEFORE any ink is chosen, and a full
 * rope climbs from violet to rose to gold as the web's own do. (Finished inks laid over one another, gold and blue and rose, give a yellow grey no matter has.) `much`: a dot's light in the web's measure, where a map is `wide` cells across; in a smaller window it covers less, as the web's own points do, or many in one cell would shine as a patch.
 */
export const JOINS = { much: 1.7, veils: 0.5, wide: 600, inked: 1.6 };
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
/**
 * OVER A CLOTH THAT IS INKED ALREADY: a dot's light that isn't its own any more goes up the web's own ramp from what lies in its cell: violet on nothing, rose on violet, gold on rose; never a new hue.
 */
export function joinedInked(pixels: Uint32Array, w: number, { at, ink, own, count, worth }: Dots, palette: Palette): void {
  const ramp = Float64Array.from(([0.55, 1, 1, 1] as const).flatMap((by, i) => [0, 8, 16].map((c) => ((dye(palette, (['orchid', 'light-red', 'tangerine', 'daffodil'] as const)[i]) >>> c) & 255) * by)));
  for (let i = 0; i < count; i += 1) {
    const rest = at[i * 4 + 2] * (1 - own[i]);
    if (rest <= 0.002) continue;
    const its = ink[i];
    const v = Math.min(0.8, JOINS.inked * worth * rest * (((its & 255) + ((its >>> 8) & 255) + ((its >>> 16) & 255)) / 765));
    const o = (at[i * 4 + 1] | 0) * w + (at[i * 4] | 0);
    const was = pixels[o];
    const r = was & 255;
    const g = (was >>> 8) & 255;
    const b = (was >>> 16) & 255;
    const to = r < 90 ? 0 : r < 175 ? 3 : g < 120 ? 6 : 9;
    pixels[o] = (0xff000000 | (Math.max(b, b + (ramp[to + 2] - b) * v) << 16) | (Math.max(g, g + (ramp[to + 1] - g) * v) << 8) | Math.max(r, r + (ramp[to] - r) * v)) >>> 0;
  }
}
/** How bright an ink is to the eye. */
const greyOf = (its: number): number => 3 * (its & 255) + 6 * ((its >>> 8) & 255) + ((its >>> 16) & 255);
/** `net`: what was laid (four a cell, one cell more on every side): its third number says how much of what lies behind is hidden. */
function dotted(pixels: Uint32Array, net: Float32Array | null, w: number, { at, ink, own, count, lifts }: Dots, veils: number): void {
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
    if (lifts === true) {
      const was = on[c];
      if (greyOf(was) >= greyOf(its)) continue;
    }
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

/** One finer run in a picture: the eye and the look in its own measure, `much` of it there (0 to 1), and how far a still finer one has taken over from it where that one is (`held`). */
export type Layer = { shown: Shown; /** Map widths to one of its own measure. */ measure: number; eye: Eye; look: Look; much: number; there: number; /** Set: its points have a light and an ink of their own (`THREAD`), so many times the web's light. */ light?: number };
/** A picture made of the cloth (`web-still.ts`), carried along: its numbers, how much of it is seen, and by which fifteen numbers it is found again from where one looks now (`over` in kernel.c). `whole`: it hides every point. */
export type Rest = { /** Its colours, a byte each, in place of `lit` (`carry` alone). */ inked?: Uint32Array; /** Made of other leaves than the one before it. */ other?: boolean; lit: Float32Array; far: Float32Array; w: number; h: number; much: number; by: readonly number[]; whole: boolean; /** The same inked, by the helper that made it, and how deep each cell lies (0 to 255). */ ink?: Uint32Array; deep?: Uint8Array; /** Made of the woven sheets (`web-weave.ts`), which have a scale of their own. */ woven?: boolean; /** How thick its thinnest tenth is (doublings). */ least?: number };
/** All of them. `depth`: how deep one looks; `half`: how deep the layer in full light is, in the picture's widths. */
export type Layers = readonly Layer[] & { depth?: number; rests?: readonly Rest[]; /** How far of the web only the layer is left that the woven web is lit in. */ layer?: number; /** The web's own points glide to where the woven web has them (`web-glide.ts`). */ glide?: Glide };
/** Galaxies in the picture: where (cells), how much light, how old they look (0 to 1) and how far off (map widths), five each. */
export type Stars = { at: Float32Array; count: number };
/** THE INKS OF THE FINER RUNS, out of the flat pictures they come from. By depth: from and to on the scale of thickness (doublings; even matter is 0), and how much of its own light the web has beside its galaxies. */
export const STRAND = { thin: [-2, -2, -2.1, -1.6, -1.2, -4.5, -4.5], thick: [4.6, 4.6, 5.2, 7, 5, 6.9, 6.9], glow: [1, 1, 1, 1, 0.75, 0.42, 0.42], /** How much of the hot gas about ropes and knots, and of the light of the page's own galaxies. */ gas: [0.15, 0.15, 0.2, 0.7, 1, 1, 1], stars: [0.5, 0.5, 0.5, 0.5, 0.8, 1, 1], budget: 110_000 };
/** The same for a picture woven of thin sheets: lane C's own scale (`Temp/WEAVE-C/look.py`), read off the flat pictures. */
export const WOVEN = { /** (The first: the whole from outside, where all of its depth lies behind itself: what is thin there is nothing.) */ thin: [-0.6, -2.5, -3, -3.7, -4.4, -5, -5], thick: [1.9, 4.6, 5.7, 8.1, 8.6, 8.1, 8.1], gas: [1, 1, 1, 1, 1, 0.35, 0.35], /** (At the fifth so little of the hot gas: more is a brown veil between its threads.) And how much of its own light it has. */ glow: [1, 1, 1, 1, 0.75, 0.55, 0.55], /** Its beginning lies so far under the thinnest tenth of a picture, but goes no more than so far above its own. */ under: 0.8, most: 4.5 };
/** The inks of such a point by its byte, straight: 0 to 250 cold to hot; 255 a galaxy. */
export const THREAD = { ink: Float32Array.from({ length: 256 }, (_, i) => (i > 250 ? 1 : 0.1 + 0.66 * (i / 250))), glow: Float32Array.from({ length: 256 }, () => 0), all: 1.5, budget: 45_000, hide: 0.02, dot: 1.6 };
const HEATS = Float32Array.from({ length: 256 }, (_, i) => 2 ** (BYTES.heat.from + i / BYTES.heat.steps));

/** The sums as `web-paint.ts` has them, for where there is no kernel. */
export function plainCaster(): Caster {
  let shown: readonly Shown[] = [];
  let canvas: Canvas | null = null;
  return {
    kernel: false,
    glide: () => false,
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
/** The colours of a galaxy by its age: light blue, near white, amber, light red, as in the flat pictures (33 steps, three each). */
let inked: { of: string; at: Float32Array } | null = null;
function starInks(palette: Palette): Float32Array {
  const of = `${palette['light-blue']} ${palette.vellum} ${palette.tangerine} ${palette['light-red']}`;
  if (inked?.of === of) return inked.at;
  const rgb = (name: Parameters<typeof dye>[1]): number[] => [0, 8, 16].map((by) => (dye(palette, name) >>> by) & 255);
  const ramp = (['light-blue', 'vellum', 'tangerine', 'light-red'] as const).map(rgb);
  const at = Float32Array.from({ length: 99 }, (_, i) => {
    const t = (Math.floor(i / 3) / 32) * 3;
    const k = Math.min(2, Math.floor(t));
    return ramp[k][i % 3] + (ramp[k + 1][i % 3] - ramp[k][i % 3]) * (t - k);
  });
  inked = { of, at };
  return at;
}
/** Each galaxy in the one cell it is in, in its own colour, as far as it outshines the web there; what stands before it hides its share. So nowhere is one switched on. `fine`: how far the finer runs have taken over, which it is added to. */
function dewed(pixels: Uint32Array, net: Float32Array | null, w: number, { at, count }: Stars, inks: Float32Array, ground: number, fine: number, much: number): void {
  for (let i = 0; i < count * 5; i += 5) {
    const [x, y] = [at[i] | 0, at[i + 1] | 0];
    const o = ((y + 1) * (w + 2) + x + 1) * 4;
    const v = net === null ? at[i + 2] : at[i + 2] * Math.max(0, 1 - net[o + 2] * (1 - fine));
    const share = net === null ? 1 : v / (v + 0.5 * net[o] + 0.02);
    const tone = 1 - Math.exp(-1.6 * v);
    // (Among the finer runs as in the flat pictures: half burnt, not all burnt out.)
    const k = Math.round(Math.max(0, Math.min(1, at[i + 3] * (1 - 0.35 * fine))) * 32) * 3;
    const was = pixels[y * w + x];
    let to = 255 << 24;
    for (let c = 0; c < 3; c += 1) {
      const by = c * 8;
      const [a, g] = [(was >>> by) & 255, (ground >>> by) & 255];
      // (Never darker for it.)
      const old = Math.max(a, a + (g + (inks[k + c] - g) * tone - a) * share);
      const now = Math.max(a, Math.min(255, a + (inks[k + c] - 0.4 * a) * tone * much));
      to |= Math.round(old + (now - old) * fine) << by;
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
export function newCaster(/** How much of what has changed in the scale of its inks comes with one picture: a helper makes few of them. */ eases = 1): Caster {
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
  const [heats, told, seven, seen, by] = [room(256 * 4), room(64), room(8 * 16), room(7 * 16), room(64)];
  /** The heats a picture goes by: read from it, and gone along with softly, so that the light never pumps. */
  let warmth: number[] | null = null;
  /** So far the scale begins above its own beginning (doublings); below 0: nothing was seen yet. */
  let floor = -1;
  const [worth, inked, glow, thick] = [room(256 * 4), room(256 * 4), room(256 * 4), room(2048 * 4)];
  /** Each reading's lists, in a place of its own that only grows: the moment before, the moment after, and in turn. */
  const places = new Map<object, { at: number; bytes: number }>();
  const spare: { at: number; bytes: number }[] = [];
  /** Where all that a picture needs lies; its finer sums last. */
  let lies = { bytes: 0, at: 0 };
  const spareOf = (w: number, h: number): number => {
    const [w8, h8] = [(w + 7) & ~7, (h + 7) & ~7];
    return (w8 * h8 * 6 + 16 * Math.max(w8, h8) + 1040) * 4;
  };
  let sized = { w: 0, h: 0, net: 0, pixels: 0, lit: 0, fine: 0, room: 0 };
  /** The pictures at rest that lie in the kernel: each is put there once, and its room given to another when it is gone. */
  let resting: { of: Float32Array | Uint32Array | null; at: number; cells: number }[] = [];
  let sorted = { keys: 0, order: 0, part: 0, boxes: 0 };
  const gliding: { at: number; of: Float32Array | null } = { at: 0, of: null };
  let shown: readonly Shown[] = [];
  let finer: readonly Shown[] = [];
  const bytesOf = ({ grains: g }: Shown): number => g.count * (6 + (g.go === undefined ? 0 : 4) + (g.way === undefined ? 0 : 4)) + g.held.length * 64 + 256;

  function hold(next: readonly Shown[]): void {
    shown = next;
    keep([...shown, ...finer]);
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
      const place = i >= 0 ? spare.splice(i, 1)[0] : { bytes: Math.ceil(bytes * 1.3), at: room(Math.ceil(bytes * 1.3)) };
      places.set(g, place);
      let at = place.at;
      const put = (list: Uint32Array | Float32Array | Uint8Array): void => {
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

  /** Where a glide's field lies in the kernel: put there once. */
  function glideAt({ field }: Glide): number {
    if (gliding.at === 0) gliding.at = room(field.byteLength);
    if (gliding.of !== field) new Float32Array(memory.buffer, gliding.at, field.length).set(field);
    gliding.of = field;
    return gliding.at;
  }
  function size(w: number, h: number): void {
    if (sized.w === w && sized.h === h) return;
    // (Another size lies where the last one lay, if there is room for it, and finds it as empty as new.)
    const bytes = [(w + 2) * (h + 2) * 16, w * h * 4, (w + 2) * (h + 2) * 12, w * h * 16, spareOf(w, h)].map((v) => Math.ceil(v / 16) * 16);
    const all = bytes.reduce((sum, v) => sum + v, 0);
    if (all > lies.bytes) lies = { bytes: all, at: room(all) };
    else new Uint8Array(memory.buffer, lies.at, lies.bytes).fill(0);
    const at = bytes.map((_, i) => lies.at + bytes.slice(0, i).reduce((sum, v) => sum + v, 0));
    sized = { w, h, net: at[0], pixels: at[1], lit: at[2], fine: at[3], room: at[4] };
  }

  /** One laying of points told to the kernel. `on`: over what lies there already. */
  function tell(list: readonly Shown[], w: number, h: number, turned: number, eye: Eye, look: Look, light: number, finerAt: readonly number[], /** The web itself; a finer run as matter; or points with an ink of their own, over what lies there already. */ strand: 'web' | 'fine' | 'thread', measure = 1, /** (`LONE`; 0: as warm as it is.) */ lone = 0, glide?: Glide): void {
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
    const all = strand === 'thread' ? [THREAD.all, THREAD.all, THREAD.all] : [...PAINT.all, PAINT.all[1]];
    const most = look.budget ?? (strand === 'web' ? PAINT.budget : strand === 'fine' ? STRAND.budget : THREAD.budget);
    real(...finerAt, INKS, turned, (light * PAINT.gain * focal * focal) / 65536, strand === 'thread' ? THREAD.dot : (look.dot ?? PAINT.dot), strand === 'thread' ? THREAD.hide : PAINT.hide, look.cap, ...all, most, 0, measure);
    whole(w, h, list.length, look.cut === null ? 0 : 1, PAINT.tones, 0);
    for (let k = 0; k < READINGS_MOST; k += 1) {
      if (k >= list.length) {
        at += READING;
        continue;
      }
      const { grains: g, level, late } = list[k];
      let from = (places.get(g) as { at: number }).at;
      for (const one of [g.at, g.much, g.fold, g.box, g.first, g.held, list[k].falling]) {
        whole(from);
        from += Math.ceil(one.byteLength / 16) * 16;
      }
      whole(g.held.length);
      real(g.brick);
      whole(level, late ? 1 : 0, g.go === undefined ? 0 : from);
      real(list[k].runs ?? 0, (g.far ?? 0) * (list[k].runs ?? 0));
      whole(g.way === undefined ? 0 : from + (g.go === undefined ? 0 : Math.ceil(g.go.byteLength / 16) * 16));
    }
    whole(fade, cool, there, worth, strand === 'thread' ? inked2 : inked, strand === 'thread' ? glow2 : glow, thick, sorted.keys, sorted.order, bins, sorted.part, sized.net, roll, table, sized.pixels, strand === 'thread' ? 1 : 0, 6);
    real(lone, LONE.much);
    whole(glide === undefined ? 0 : glideAt(glide), ...GLIDES.dim);
    real(...GLIDES.from, GLIDE.squares, glide?.much ?? 0, glide === undefined ? 0 : glide.far);
  }

  function paint(pixels: Uint32Array, w: number, h: number, turned: number, eye: Eye, look: Look, scale: Scale, palette: Palette, ground: number, minute: number, base = 1, over: Layers = [], stars: Stars | null = null, joins: readonly Dots[] = []): number {
    size(w, h);
    // (Its room is taken before anything looks at the memory, which may grow by it.)
    if (over.glide !== undefined) glideAt(over.glide);
    inkTables();
    thickTable();
    const inks = inksAt(palette, ground, minute);
    const F = new Float32Array(memory.buffer);
    F.set(WORTH, worth / 4);
    F.set(INK, inked / 4);
    F.set(GLOW, glow / 4);
    F.set(THICK, thick / 4);
    F.set(THREAD.ink, inked2 / 4);
    F.set(THREAD.glow, glow2 / 4);
    F.set(rollOf(minute), roll / 4);
    new Uint32Array(memory.buffer).set(inks, table / 4);
    const { full, gone } = PAINT.finer;
    let drawn = 0;
    // (The web itself gives way as the strands come: its points thin and dim together. Gone, it isn't even looked at.)
    tell(base > 0 ? shown : [], w, h, turned, eye, look, scale.light * base * (1 + (GLIDE.bright - 1) * (over.layer ?? 0)), [full, gone, full, gone], 'web', 1, joins.length > 0 ? LONE.warm : 0, over.glide);
    its.look(HEAD);
    drawn += its.lay(HEAD);
    // (Points with an ink of their own, as the web under the map has them, are laid in the web's own sum.)
    const threads = over.filter(({ light }) => light !== undefined);
    const webs = base > 0 || threads.length > 0;
    for (const layer of threads) {
      // (`much` and `there` go in as distances so great that they are the same everywhere: `finerAt`'s own easing gives them back.)
      const as = (v: number): [number, number] => [-(1 - v) * GREAT, -(1 - v) * GREAT + GREAT];
      tell([layer.shown], w, h, 0, layer.eye, layer.look, scale.light * (layer.light ?? 1), [...as(layer.much), ...as(layer.there)], 'thread', layer.measure);
      its.look(HEAD);
      drawn += its.lay(HEAD);
    }
    const fine = threads.length > 0 || (over.length === 0 && (over.rests ?? []).length === 0) ? 0 : 1 - base;
    if (stars !== null && stars.count > 0 && webs && look.gas !== false) {
      // THEY LIGHT THE GAS: only the brightest (they come brightest first, but for their distance), and only what is truly near, in depth too. So a strand is dark until a galaxy stands on it.
      const some = brightest(stars, GAS.stars);
      F.set(some, star / 4);
      its.glow(HEAD, star, some.length / 5, sized.lit, w / 2 / eye.lens, 1 - GAS.dim * look.open * ease((minute - 15) / 7), GAS.much, GAS.most);
    }
    for (const list of joins) joined(new Float32Array(memory.buffer, sized.net, (w + 2) * (h + 2) * 4), w, list);
    if (webs) its.ink(HEAD);
    if (fine > 0) drawn += finely(w, h, over, palette, ground, minute, fine);
    if (stars !== null) dewed(new Uint32Array(memory.buffer, sized.pixels, w * h), webs ? new Float32Array(memory.buffer, sized.net, (w + 2) * (h + 2) * 4) : null, w, stars, starInks(palette), ground, fine, byDepth(STRAND.stars, over.depth ?? 1));
    pixels.set(new Uint32Array(memory.buffer, sized.pixels, w * h));
    return drawn;
  }
  /** The finer runs, so `much` of them over what stands in the pixels: their points laid down as matter, or the picture made at rest, and both in the inks of the flat pictures. */
  function finely(w: number, h: number, over: Layers, palette: Palette, ground: number, minute: number, much: number): number {
    const F = new Float32Array(memory.buffer);
    F.set(HEATS, heats / 4);
    const depth = over.depth ?? 1;
    const rests = over.rests ?? [];
    let drawn = 0;
    F.fill(0, sized.fine / 4, sized.fine / 4 + w * h * 4);
    // (Where a picture made at rest has taken over wholly, no point is looked at; nor beside a woven one: its points would be grain round a window.)
    if (!rests.some((rest) => (rest.whole && rest.much >= 1) || (rest.woven === true && rest.much > 0.5))) for (const { shown: one, measure, eye, look, much: own, there: gone } of over) {
      const as = (v: number): [number, number] => [-(1 - v) * GREAT, -(1 - v) * GREAT + GREAT];
      // (`own` and `gone` go in as distances so great that they are the same everywhere: `finerAt`'s own easing gives them back.)
      tell([one], w, h, 0, eye, look, 1, [...as(own), ...as(gone)], 'fine', measure);
      its.look(HEAD);
      const focal = w / 2 / eye.lens;
      const deep = look.from - look.near;
      const gap = gapOf((deep / 2 / LAYER.half) * measure) / measure;
      const shine = byDepth(LAYER.shine, depth);
      F.set([(ONE * focal * focal) / (0.75 * deep), look.near, 1 / deep, shine > 0 ? ONE / (gap * gap * gap) : 0, shine], told / 4);
      drawn += its.matter(HEAD, sized.fine, told, heats);
    }
    laidOn(rests, w, h);
    const last = new Float32Array(memory.buffer);
    const rgb = (name: Parameters<typeof dye>[1]): number[] => [0, 8, 16].map((q) => (dye(palette, name) >>> q) & 255);
    const mix = (a: number[], b: number[], t: number): number[] => a.map((v, c) => v + (b[c] - v) * t);
    const [blue, violet, rose, amber, gold, pale] = (['royal-blue', 'orchid', 'light-red', 'tangerine', 'daffodil', 'vellum'] as const).map(rgb);
    [mix(blue, violet, 0.4), mix(blue, violet, 0.72), mix(violet, rose, 0.18), mix(violet, rose, 0.7), mix(rose, amber, 0.65), gold, pale].forEach((v, i) => last.set(v, seven / 4 + i * 4));
    [mix(violet, rose, 0.6), amber, rgb('light-blue'), pale, amber, rose, [0, 8, 16].map((q) => (ground >>> q) & 255)].forEach((v, i) => last.set(v, seen / 4 + i * 4));
    // (How much of what is seen is woven: the scale goes over with it.)
    const wove = rests.reduce((was, rest) => was + ((rest.woven === true ? 1 : 0) - was) * rest.much, 0);
    const scaled = (from: readonly number[], to: readonly number[]): number => (wove === 0 ? byDepth(from, depth) : byDepth(from, depth) * (1 - wove) + byDepth(to, depth) * wove);
    // (Where even the hollows are full, inside a great rope, the scale begins there, softly: else what lies behind everything would be a wash.)
    const least = rests.reduce((was, rest) => was + ((rest.least ?? -9) - was) * rest.much, -9);
    const above = Math.max(0, Math.min(WOVEN.most, wove * (least - WOVEN.under - byDepth(WOVEN.thin, depth))));
    floor = floor < 0 ? above : floor + (above - floor) * Math.min(1, 0.05 * eases);
    last.set([scaled(STRAND.thin, WOVEN.thin) + floor, scaled(STRAND.thick, WOVEN.thick), scaled(STRAND.glow, WOVEN.glow), much, ...(warmth ?? [0, 0, 0]), minute], told / 4);
    last[told / 4 + 11] = scaled(STRAND.gas, WOVEN.gas);
    its.woven(sized.fine, sized.pixels, w, h, told, seven, seen, sized.room);
    const read = [...last.subarray(told / 4 + 8, told / 4 + 11)];
    warmth = warmth === null ? read : warmth.map((v, i) => v + (read[i] - v) * Math.min(1, 0.06 * eases));
    return drawn;
  }
  /** Pictures made at rest carried to where one stands, one over the other, into those sums. */
  function laidOn(rests: readonly Rest[], w: number, h: number): void {
    for (const rest of rests) {
      const cells = rest.far.length;
      let its1 = resting.find((it) => it.of === (rest.inked ?? rest.lit));
      if (its1 === undefined) {
        for (const it of resting) if (!rests.some(({ lit, inked }) => (inked ?? lit) === it.of)) it.of = null;
        its1 = resting.find((it) => it.of === null && it.cells >= cells) ?? { of: null, cells, at: room(cells * 20) };
        if (!resting.includes(its1)) resting = [...resting, its1];
        const G = new Float32Array(memory.buffer);
        const { inked } = rest;
        if (inked === undefined) G.set(rest.lit, its1.at / 4);
        else for (let i = 0, o = its1.at / 4; i < cells; i += 1, o += 4) {
          const v = inked[i];
          G[o] = v & 255;
          G[o + 1] = (v >>> 8) & 255;
          G[o + 2] = (v >>> 16) & 255;
          G[o + 3] = 1;
        }
        G.set(rest.far, its1.at / 4 + cells * 4);
        its1.of = inked ?? rest.lit;
      }
      new Float32Array(memory.buffer).set(rest.by, by / 4);
      its.over(sized.fine, w, h, its1.at, its1.at + cells * 16, rest.w, rest.h, by, rest.much);
    }
  }
  /** The same alone, for pictures that have their colours already (`toward-pane.ts`): four numbers a cell, whatever they are; good until the next call. */
  function carry(rests: readonly Rest[], w: number, h: number): Float32Array {
    size(w, h);
    new Float32Array(memory.buffer).fill(0, sized.fine / 4, sized.fine / 4 + w * h * 4);
    laidOn(rests, w, h);
    return new Float32Array(memory.buffer, sized.fine, w * h * 4);
  }
  const dots = (pixels: Uint32Array, w: number, h: number, list: Dots, veils: number): void => dotted(pixels, sized.w === w && sized.h === h && sized.net > 0 ? new Float32Array(memory.buffer, sized.net, (w + 2) * (h + 2) * 4) : null, w, list, veils);
  /** Those in the kernel, each put there once; its room is another's when it is gone. */
  let inkeds: { of: Uint32Array | null; at: number; cells: number }[] = [];
  let carriedLast: Carried | null = null;
  function glide(pixels: Uint32Array, w: number, h: number, given: readonly Rest[], none: number, hurried?: boolean): boolean {
    size(w, h);
    // (Over one that hides all, what is hardly there yet is left out, and what is all but there is there: each costs as much as a whole one.)
    const full = given.some(({ whole, much }) => whole && much >= 1);
    const all = full ? given.filter(({ much }) => much >= HARDLY).map((rest) => (rest.much > 1 - HARDLY && rest.much < 1 ? { ...rest, much: 1 } : rest)) : given;
    // (Never where finer leaves are coming in: the one and the other by turns would flash.)
    const hurry = hurried === true && !all.some(({ other, much }) => other === true && much > 0 && much < 1);
    // (Never more than three. In a hurry one: the newest, if it is more there than not and hides all, else what it comes over; they are of the same cloth, and the next picture has both again.)
    const under = all.reduce((at, rest, i) => (rest.whole && rest.much >= 1 ? i : at), 0);
    const last = all.at(-1);
    // (Of four the lowest is never the one left out, if it is there and hides all: the others don't reach the window's edge, and it would be black there at once.)
    const covers = all[under]?.whole === true && all[under].much >= 1;
    const rests = hurry && last !== undefined && last.whole && last.much >= 0.5 ? [{ ...last, much: 1 }] : hurry && all[under]?.whole === true ? [all[under]] : covers && all.length - under > 3 ? [all[under], ...all.slice(-2)] : all.slice(Math.max(under, all.length - 3));
    // (Nothing has moved by as much as a twentieth of a cell, and nothing has come: the same picture again.)
    const now = { w, h, none, rests: rests.map(({ ink, much, by: b }) => ({ ink, much, by: b })) };
    if (carriedLast !== null && carriedLast.none === none && carriedLast.w === w && carriedLast.h === h && carriedLast.rests.length === rests.length && now.rests.every((one, i) => sameAs(one, (carriedLast as Carried).rests[i], w, h))) {
      pixels.set(new Uint32Array(memory.buffer, sized.pixels, w * h));
      return true;
    }
    carriedLast = now;
    new Uint32Array(memory.buffer, sized.pixels, w * h).fill(none);
    // (Where one that covers the window is black it is black, as about the shape, and what comes over it comes little by little there too: marked so by one bit, and unmarked at the end.)
    const black = (none ^ 0x010000) >>> 0;
    let marked = false;
    for (const [i, { ink, deep, w: w0, h: h0, by: by0, much, whole }] of rests.entries()) {
      if (ink === undefined || deep === undefined) continue;
      const cells = ink.length;
      let its1 = inkeds.find((it) => it.of === ink);
      if (its1 === undefined) {
        for (const it of inkeds) if (!all.some((rest) => rest.ink === it.of)) it.of = null;
        its1 = inkeds.find((it) => it.of === null && it.cells >= cells) ?? { of: null, cells, at: room(cells * 5) };
        if (!inkeds.includes(its1)) inkeds = [...inkeds, its1];
        new Uint32Array(memory.buffer).set(ink, its1.at / 4);
        new Uint8Array(memory.buffer).set(deep, its1.at + cells * 4);
        its1.of = ink;
      }
      new Float32Array(memory.buffer).set(by0, by / 4);
      its.carried(sized.pixels, w, h, its1.at, its1.at + cells * 4, w0, h0, by, much, none);
      if (hurried !== undefined || i > 0 || rests.length < 2 || much < 1) continue;
      const cells1 = new Uint32Array(memory.buffer, sized.pixels, w * h);
      // (Where it covers a part of the window it is so in that part: else all that lies over it would be there at once as soon as one corner of it is in the window.)
      if (whole) {
        for (let q = 0; q < cells1.length; q += 1) if (cells1[q] === none) cells1[q] = black;
      } else blackIn(cells1, w, h, by0, w0, h0, none, black);
      marked = true;
    }
    if (marked) {
      const cells1 = new Uint32Array(memory.buffer, sized.pixels, w * h);
      for (let q = 0; q < cells1.length; q += 1) if (cells1[q] === black) cells1[q] = none;
    }
    pixels.set(new Uint32Array(memory.buffer, sized.pixels, w * h));
    return true;
  }
  /** As it was when it was made. */
  function anew(): void {
    warmth = null;
    floor = -1;
    carriedLast = null;
    for (const it of [...resting, ...inkeds]) it.of = null;
    if (lies.bytes > 0) new Uint8Array(memory.buffer, lies.at, lies.bytes).fill(0);
  }
  return { kernel: true, anew, glide, hold, strands, paint, dots, carry };
}
/** So little of a picture isn't seen. */
const HARDLY = 0.025;
/** The black cells of a picture carried so, where it lies: all in the plane one looks at. (Along a row each of its four edges is passed once, so of a row only two ends are reckoned.) */
function blackIn(cells: Uint32Array, w: number, h: number, by: readonly number[], w0: number, h0: number, none: number, black: number): void {
  const [d0, d1, d2, r0, r1, r2, s0, s1, s2, right, down, ahead, f, size] = by;
  const off = size - ahead;
  const [most, high] = [w0 / 2 - 1, h0 / 2 - 1].map((v) => (v * size) / f);
  // (Inside is where all four are above 0: `a` times the column, `b` times the row, and `c`.)
  const edges = [[r0, r1, r2, right, most], [s0, s1, s2, down, high]].flatMap(([u, v, c, at, far]) => [1, -1].map((way) => [d0, d1, d2].map((d, q) => far * d - way * (at * d + off * [u, v, c][q]))));
  for (let y = 0; y < h; y += 1) {
    let from = 0;
    let to = w;
    for (const [a, b, c] of edges) {
      const at = b * y + c;
      if (a > 0) from = Math.max(from, Math.floor(-at / a) + 1);
      else if (a < 0) to = Math.min(to, Math.ceil(-at / a));
      else if (at <= 0) to = 0;
    }
    for (let q = y * w + from, end = y * w + to; q < end; q += 1) if (cells[q] === none) cells[q] = black;
  }
}
type Carried = { w: number; h: number; none: number; rests: { ink: Uint32Array | undefined; much: number; by: readonly number[] }[] };
/** Whether a picture is carried to the same cells as before, at the window's corners and in its middle. */
function sameAs(a: Carried['rests'][number], b: Carried['rests'][number], w: number, h: number): boolean {
  if (a.ink !== b.ink || a.much !== b.much) return false;
  return [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]].every(([x, y]) => {
    const [p, q] = [a.by, b.by].map((m) => {
      const [d, r, s] = [0, 3, 6].map((i) => m[i] * x + m[i + 1] * y + m[i + 2]);
      const off = m[13] - m[11];
      return [((m[9] + (off * r) / d) * m[12]) / m[13], ((m[10] + (off * s) / d) * m[12]) / m[13]];
    });
    return Math.abs(p[0] - q[0]) < 0.05 && Math.abs(p[1] - q[1]) < 0.05;
  });
}
const GREAT = 1e6;
/** What a point's byte says is written on another scale than the web's own (`WORTH`): so many times as much. */
const ONE = 2 ** (BYTES.much.from - MUCH.from);
