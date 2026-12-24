import type { Palette } from '../engine';
import { KERNEL } from './web-kernel';
import { COOL, DEEP, FADE, FARTHEST, fadesOf, foldTables, GILD, ink, INKS, inksAt, lay, LIFT, LOST, NETS, newCanvas, PAINT, rollOf, SOFT, STEPS, tablesOf, type Canvas, type Eye, type Look, type Scale, type Shown } from './web-paint';
import { SIDE } from './web-ripples';

/**
 * THE WEB IN DEPTH, a picture as the page makes it: `web-paint.ts`'s sums done by the kernel (`web-kernel.ts`), with the grains lying in the
 * kernel's own memory. Where a browser can't run it, the same sums as written there: slower, the same web.
 */
type Kernel = { size_of: () => number; look: (at: number) => number; lay: (at: number) => number; ink: (at: number) => void };
export type Caster = {
  /** The grains to show from now on (three, or six while one moment goes over into the next). */
  hold: (shown: readonly Shown[]) => void;
  /** A picture into `pixels`; hands how many grains were looked at. */
  paint: (pixels: Uint32Array, w: number, h: number, turned: number, eye: Eye, look: Look, scale: Scale, palette: Palette, ground: number, minute: number) => number;
  kernel: boolean;
};

/** The sums as `web-paint.ts` has them, for where there is no kernel. */
export function plainCaster(): Caster {
  let shown: readonly Shown[] = [];
  let canvas: Canvas | null = null;
  return {
    kernel: false,
    hold: (its) => void (shown = its),
    paint: (pixels, w, h, turned, eye, look, scale, palette, ground, minute) => {
      if (canvas === null || canvas.w !== w || canvas.h !== h) canvas = newCanvas(w, h);
      const drawn = lay(canvas, shown, turned, eye, look, scale, minute);
      ink(canvas, pixels, palette, ground, minute);
      return drawn;
    },
  };
}

const PAGE = 65536;
/** Where the kernel's numbers begin: its own few and its stack lie before them. */
const BASE = 65536;
const READING = 21;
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
  const bins = room(65538 * 4);
  const roll = room(2048 * 4);
  const table = room(INKS * 64 * 4);
  const lift = room(256 * 4);
  const gild = room(256 * 4);
  const tables = [0, 1, 2].map(() => ({ at: room(512 * 4 * 4), of: '' }));
  /** Each reading's lists, in a place of its own that only grows: the moment before, the moment after, and in turn. */
  const places = new Map<object, { at: number; bytes: number }>();
  const spare: { at: number; bytes: number }[] = [];
  let sized = { w: 0, h: 0, nets: [] as number[], nw: [] as number[], nh: [] as number[], sum: 0, pixels: 0 };
  let sorted = { keys: 0, order: 0, part: 0, boxes: 0 };
  let shown: readonly Shown[] = [];
  const bytesOf = ({ grains: g }: Shown): number => g.count * 7 + g.dense.length * 44 + 256;

  function hold(next: readonly Shown[]): void {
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
      for (const list of [g.at, g.much, g.warm, g.fold, g.box, g.first, g.dense, g.held, one.falling, g.seen]) put(list);
    }
    shown = next;
    const boxes = next.reduce((sum, { grains }) => sum + grains.dense.length, 0);
    if (boxes > sorted.boxes) {
      const many = Math.ceil(boxes * 1.2);
      sorted = { boxes: many, keys: room(many * 8), order: room(many * 4), part: room(many * 4) };
    }
  }

  function size(w: number, h: number): void {
    if (sized.w === w && sized.h === h) return;
    const nw = Array.from({ length: NETS }, (_, k) => Math.ceil(w / 2 ** k) + 3);
    const nh = Array.from({ length: NETS }, (_, k) => Math.ceil(h / 2 ** k) + 3);
    // (A window seldom changes size: its old room is left lying.)
    const nets = Array.from({ length: DEEP }, () => nw.map((v, k) => {
      const at = room(v * nh[k] * 16);
      new Uint8Array(memory.buffer, at, v * nh[k] * 16).fill(0);
      return at;
    })).flat();
    sized = { w, h, nets, nw, nh, sum: room(w * 16), pixels: room(w * h * 4) };
  }

  function paint(pixels: Uint32Array, w: number, h: number, turned: number, eye: Eye, look: Look, scale: Scale, palette: Palette, ground: number, minute: number): number {
    size(w, h);
    fadesOf(look);
    foldTables(look.open, minute);
    const inks = inksAt(palette, ground, minute);
    const F = new Float32Array(memory.buffer);
    const I = new Int32Array(memory.buffer);
    F.set(FADE, fade / 4);
    F.set(COOL, cool / 4);
    I.set(LIFT, lift / 4);
    F.set(GILD, gild / 4);
    F.set(rollOf(minute), roll / 4);
    new Uint32Array(memory.buffer).set(inks, table / 4);
    const lensY = (eye.lens * h) / w;
    const last = Math.min(FARTHEST - 0.5, look.from - Math.log(LOST) * look.haze);
    let at = HEAD / 4;
    const real = (...list: number[]): void => {
      for (const v of list) F[at++] = v;
    };
    const whole = (...list: number[]): void => {
      for (const v of list) I[at++] = v;
    };
    real(...eye.at, ...eye.right, ...eye.down, ...eye.ahead, ...look.about, ...(look.cut === null ? [0, 0, 0, 0] : [...look.cut.n, look.cut.d]));
    real(w / 2 / eye.lens, eye.lens, lensY, Math.sqrt(1 + eye.lens * eye.lens), Math.sqrt(1 + lensY * lensY), look.near, last, look.open, SIDE, PAINT.wide, STEPS / FARTHEST);
    real(PAINT.finer[0].full, PAINT.finer[0].gone, PAINT.finer[1].full, PAINT.finer[1].gone, SOFT.from * look.soft, SOFT.gone * look.soft, SOFT.gold * look.soft, SOFT.cold * look.soft, SOFT.left);
    const bounds = at;
    real(0, 0, 0, 0, INKS, turned);
    whole(w, h, shown.length, look.cut === null ? 0 : 1, PAINT.tones, 0);
    for (let k = 0; k < READINGS_MOST; k += 1) {
      if (k >= shown.length) {
        at += READING;
        continue;
      }
      const { grains: g, level, late } = shown[k];
      let from = (places.get(g) as { at: number }).at;
      for (const list of [g.at, g.much, g.warm, g.fold, g.box, g.first, g.dense, g.held, shown[k].falling, g.seen]) {
        whole(from);
        from += Math.ceil(list.byteLength / 16) * 16;
      }
      const its4 = tablesOf(level, g.cube, scale, look.cap, look.open, minute);
      const slot = tables[level];
      if (slot.of !== its4.of) {
        slot.of = its4.of;
        [its4.light, its4.hide, its4.ink, its4.heat, its4.gold].reduce((o, list) => {
          F.set(list, o);
          return o + list.length;
        }, slot.at / 4);
      }
      whole(slot.at, slot.at + 2048, slot.at + 4096, slot.at + 6144, slot.at + 7168, g.dense.length);
      real(g.cube, g.haze, g.brick);
      whole(level, late ? 1 : 0);
    }
    whole(fade, cool, sorted.keys, sorted.order, bins, sorted.part, ...sized.nets, ...sized.nw, ...sized.nh);
    at += DEEP * NETS;
    whole(sized.sum, roll, table, sized.pixels, lift, gild);
    real(PAINT.glow);
    const n = its.look(HEAD);
    if (n > 0) {
      // Equal shares of the depth on the logarithm.
      const low = Math.max(0.05, F[bounds + 2]);
      const high = Math.max(0.06, F[bounds + 3]) * 1.0001;
      F[bounds] = low * Math.pow(high / low, 1 / DEEP);
      F[bounds + 1] = low * Math.pow(high / low, 2 / DEEP);
    }
    const drawn = its.lay(HEAD);
    its.ink(HEAD);
    pixels.set(new Uint32Array(memory.buffer, sized.pixels, w * h));
    return drawn;
  }
  return { kernel: true, hold, paint };
}
