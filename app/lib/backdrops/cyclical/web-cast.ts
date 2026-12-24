import type { Palette } from '../engine';
import { KERNEL } from './web-kernel';
import { COOL, FADE, FARTHEST, fadesOf, GLOW, ink, INK, INKS, inksAt, inkTables, lay, LOST, newCanvas, PAINT, rollOf, SHOWN, STEPS, THICK, thickTable, WORTH, type Canvas, type Eye, type Look, type Scale, type Shown } from './web-paint';
import { SIDE } from './web-ripples';

/**
 * THE WEB IN DEPTH, a picture as the page makes it: `web-paint.ts`'s sums done by the kernel (`web-kernel.ts`), with the points lying in the
 * kernel's own memory. Where a browser can't run it, the same sums as written there: slower, the same web.
 */
type Kernel = { size_of: () => number; look: (at: number) => number; lay: (at: number) => number; ink: (at: number) => void };
export type Caster = {
  /** The grains to show from now on (three, or six while one moment goes over into the next). */
  hold: (shown: readonly Shown[]) => void;
  /** The finer runs' points (`web-hairs.ts`), held beside. */
  strands: (shown: readonly Shown[]) => void;
  /** A picture into `pixels`; hands how many grains were looked at. `base`: how much of the web itself is there still; `over`: what is laid on it, each run in a measure of its own. */
  paint: (pixels: Uint32Array, w: number, h: number, turned: number, eye: Eye, look: Look, scale: Scale, palette: Palette, ground: number, minute: number, base?: number, over?: readonly Layer[], stars?: Stars | null) => number;
  kernel: boolean;
};

/** One finer run in a picture: the eye and the look in its own measure, `much` of it there (0 to 1), and how far a still finer one has taken over from it where that one is (`held`). `light`: against the web's own. */
export type Layer = { shown: Shown; eye: Eye; look: Look; much: number; there: number; light: number };
/** Galaxies in the picture: where (cells) and how much light, three each. */
export type Stars = { at: Float32Array; count: number };
/** The inks of a strand by its byte, straight: 0 to 250 cold to hot; 255 a galaxy. */
export const STRAND = { ink: Float32Array.from({ length: 256 }, (_, i) => (i > 250 ? 1 : 0.1 + 0.66 * (i / 250))), glow: Float32Array.from({ length: 256 }, () => 0), all: 1.5, budget: 300_000, hide: 0.02, dot: 1.6 };

/** The sums as `web-paint.ts` has them, for where there is no kernel. */
export function plainCaster(): Caster {
  let shown: readonly Shown[] = [];
  let canvas: Canvas | null = null;
  return {
    kernel: false,
    hold: (its) => void (shown = its),
    // (Without the kernel there are no strands: the web itself stands.)
    strands: () => undefined,
    paint: (pixels, w, h, turned, eye, look, scale, palette, ground, minute) => {
      if (canvas === null || canvas.w !== w || canvas.h !== h) canvas = newCanvas(w, h);
      const drawn = lay(canvas, shown, turned, eye, look, scale);
      ink(canvas, pixels, palette, ground, minute, look.cap);
      return drawn;
    },
  };
}

const PAGE = 65536;
/** Where the kernel's numbers begin: its own few and its stack lie before them. */
const BASE = 65536;
const READING = 11;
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
  const [inked2, glow2] = [room(256 * 4), room(256 * 4)];
  const [worth, inked, glow, thick] = [room(256 * 4), room(256 * 4), room(256 * 4), room(2048 * 4)];
  /** Each reading's lists, in a place of its own that only grows: the moment before, the moment after, and in turn. */
  const places = new Map<object, { at: number; bytes: number }>();
  const spare: { at: number; bytes: number }[] = [];
  let sized = { w: 0, h: 0, net: 0, pixels: 0 };
  let sorted = { keys: 0, order: 0, part: 0, boxes: 0 };
  let shown: readonly Shown[] = [];
  let finer: readonly Shown[] = [];
  const bytesOf = ({ grains: g }: Shown): number => g.count * 6 + g.held.length * 64 + 256;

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
    sized = { w, h, net: room((w + 2) * (h + 2) * 16), pixels: room(w * h * 4) };
  }

  /** One laying of points told to the kernel. `on`: over what lies there already. */
  function tell(list: readonly Shown[], w: number, h: number, turned: number, eye: Eye, look: Look, light: number, finerAt: readonly number[], strand: boolean, on: boolean): void {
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
    const all = strand ? [STRAND.all, STRAND.all, STRAND.all] : PAINT.all;
    real(...finerAt, INKS, turned, (light * PAINT.gain * focal * focal) / 65536, strand ? STRAND.dot : PAINT.dot, strand ? STRAND.hide : PAINT.hide, look.cap, ...all, strand ? STRAND.budget : PAINT.budget, 0);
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
      whole(level, late ? 1 : 0);
    }
    whole(fade, cool, there, worth, strand ? inked2 : inked, strand ? glow2 : glow, thick, sorted.keys, sorted.order, bins, sorted.part, sized.net, roll, table, sized.pixels, on ? 1 : 0);
  }

  function paint(pixels: Uint32Array, w: number, h: number, turned: number, eye: Eye, look: Look, scale: Scale, palette: Palette, ground: number, minute: number, base = 1, over: readonly Layer[] = [], stars: Stars | null = null): number {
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
    const [near, far] = PAINT.finer;
    let drawn = 0;
    // (The web itself gives way as the strands come: its points thin and dim together. Gone, it isn't even looked at.)
    tell(base > 0 ? shown : [], w, h, turned, eye, look, scale.light * base, [near.full, near.gone, far.full, far.gone], false, false);
    its.look(HEAD);
    drawn += its.lay(HEAD);
    for (const layer of over) {
      // (`much` and `there` go in as distances so great that they are the same everywhere: `finerAt`'s own easing gives them back.)
      const as = (v: number): [number, number] => [-(1 - v) * GREAT, -(1 - v) * GREAT + GREAT];
      tell([layer.shown], w, h, 0, layer.eye, layer.look, scale.light * layer.light, [...as(layer.much), ...as(layer.there)], true, true);
      its.look(HEAD);
      drawn += its.lay(HEAD);
    }
    if (stars !== null) {
      // Each adds its light to the one cell it is in, and what stands before it hides its share: so it is seen where it outshines what is about it, and nowhere is one switched on.
      const net = new Float32Array(memory.buffer, sized.net, (w + 2) * (h + 2) * 4);
      for (let i = 0; i < stars.count * 3; i += 3) {
        const o = (((stars.at[i + 1] | 0) + 1) * (w + 2) + (stars.at[i] | 0) + 1) * 4;
        const v = stars.at[i + 2] * Math.max(0, 1 - net[o + 2]);
        net[o] += v;
        net[o + 1] += v;
      }
    }
    its.ink(HEAD);
    pixels.set(new Uint32Array(memory.buffer, sized.pixels, w * h));
    return drawn;
  }
  return { kernel: true, hold, strands, paint };
}
const GREAT = 1e6;
