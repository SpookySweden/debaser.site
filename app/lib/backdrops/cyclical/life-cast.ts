import { dye, type Palette } from '../engine';
import { LIFE_CAST_KERNEL } from './life-cast-kernel';
import type { RoundPoints } from './life-cloth';
import { FALL, fallenAt, type Fallen } from './life-dark';
import { lightAt, seenAt, unevenAt } from './life-look';
import { ROUND } from './life-ripples';
import { FOLD_MOST, MUCH } from './web-points';
import { eyeAt, GLOW, INK, INKS, inksAt, inkTables, PAINT, rollOf, THICK, thickTable, waveOf, WORTH } from './web-paint';
import { ease } from './web-ripples';

/**
 * THE LIFE OF THE SHAPE, its picture as the page makes it: the kernel (`scripts/life-kernel/cast.c`) told what one minute looks like. All that goes by how far round from the centre a place began (where it has fallen to, how
 * bright, how gold, how red) is reckoned here once a picture, as a table; so the dark comes and pulls at every picture, however slowly the cloth is made.
 *
 * THE DRAWING IS A MAP ROUND A PLACE: every other place in its own direction and at its own distance from it. That place is the centre (`slide` 0), or has moved round toward the last place (`slide` pi), on the side one came in by.
 */
export const CAST = { gain: 15, dot: 1.1, hide: 0.3, haze: 3, /** Thin cloth's light, a knot's: shares of a thread's. */ mist: 0.03, lift: 1.4, /** And before the web has gathered, when thin cloth is nearly all there is (till 13:00, less and less). */ young: 0.3, /** How far what the drawing stretches keeps its light. */ spread: 0.5, most: 8, gold: 0.85, red: 0.9, /** Points a picture at most, in a window of 600 by 323; a smaller one has fewer, by the root of its cells. */ budget: 215_000, far: 3.5, lens: 0.42 };
/** A moment ready to be drawn: its points (sixteen bytes each), lying in boxes by rank. */
export type Boxed = { minute: number; count: number; points: Uint8Array; first: Uint32Array; mid: Float32Array };
export const BOXES = { shells: 56, sides: 5 };
const EACH = 16;
const STEPS = 2048;

type Kernel = {
  size_of: () => number;
  veil: (at: number) => void;
  look: (at: number) => number;
  lay: (at: number) => number;
  ink: (at: number, warmer: number) => void;
  boxed: (from: number, n: number, shells: number, sides: number, first: number, mid: number, to: number, much0: number, steps: number, uneven: number, un: number) => void;
  __heap_base: WebAssembly.Global;
};
function made(): { its: Kernel; memory: WebAssembly.Memory; from: number } {
  const memory = new WebAssembly.Memory({ initial: 32 });
  const its = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(LIFE_CAST_KERNEL), (c) => c.charCodeAt(0))), { env: { memory } }).exports as unknown as Kernel;
  return { its, memory, from: Math.ceil((its.__heap_base.value as number) / 16) * 16 };
}
const roomIn = (memory: WebAssembly.Memory, end: number): void => {
  const short = end - memory.buffer.byteLength;
  if (short > 0) memory.grow(Math.ceil(short / 65536));
};
const up = (v: number): number => Math.ceil(v / 16) * 16;

let boxer: ReturnType<typeof made> | null = null;
/** The helper's side: points laid in their boxes. `n`: the cycle (its shape's own unevenness). */
export function boxedOf(p: RoundPoints, n: number): Boxed {
  boxer ??= made();
  const { its, memory, from } = boxer;
  const boxes = BOXES.shells * 6 * BOXES.sides * BOXES.sides;
  const un = 33;
  const uneven = from;
  const first = up(uneven + un ** 3 * 4);
  const mid = up(first + boxes * 32);
  const list = up(mid + boxes * 32);
  const to = up(list + p.count * 28);
  roomIn(memory, to + p.count * EACH);
  const wave = waveOf(n);
  const at = (i: number): number => (2 * i) / (un - 1) - 1;
  new Float32Array(memory.buffer, uneven, un ** 3).set(Float32Array.from({ length: un ** 3 }, (_, i) => {
    const v = [at(i % un), at(Math.floor(i / un) % un), at(Math.floor(i / un / un))];
    const l = Math.max(1e-6, Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]));
    return unevenAt(v[0] / l, v[1] / l, v[2] / l, wave);
  }));
  const F = new Float32Array(memory.buffer, list, p.count * 7);
  for (let i = 0, j = 0; i < p.count; i += 1, j += 7) {
    F[j] = p.at[i * 4];
    F[j + 1] = p.at[i * 4 + 1];
    F[j + 2] = p.at[i * 4 + 2];
    F[j + 3] = p.at[i * 4 + 3];
    F[j + 4] = p.much[i];
    F[j + 5] = p.size[i];
    F[j + 6] = p.fold[i] + 256 * p.rank[i];
  }
  its.boxed(list, p.count, BOXES.shells, BOXES.sides, first, mid, to, MUCH.from, MUCH.steps, uneven, un);
  return { minute: p.minute, count: p.count, points: new Uint8Array(memory.buffer, to, p.count * EACH).slice(), first: new Uint32Array(memory.buffer, first, boxes * 8).slice(), mid: new Float32Array(memory.buffer, mid, boxes * 8).slice() };
}

export type LifeView = { minute: number; turn: number; tip: number; /** How far the eye stands from the drawing's middle, and half the picture's width over the distance; none: as from outside. */ from?: number; lens?: number; /** How far round the drawing's middle has moved toward the last place, on the side `way`. */ slide?: number; way?: readonly [number, number, number]; /** Map widths to a radian of the drawing; none: as large as the minute has it. */ per?: number; light?: number; budget?: number; /** Of the points a picture may have: so many. */ share?: number; haze?: number; mist?: number; /** From the moment before to the one after. */ turned?: number; /** The dark at another minute than the look. */ fallen?: Fallen; /** The eye beside where it would stand (map widths), and how near it things are drawn. */ aside?: readonly [number, number, number]; near?: number; /** From here on all of what is there is drawn; and how far one sees: from where its light falls, and to a third in how much. */ clear?: number; from1?: number; third?: number; /** The drawing's middle moved: how far round it one sees (radians); none: to the end. */ round?: readonly [number, number]; /** 1: about its middle the drawing keeps angles, as the map's own block lies; 0: every place at its own distance. */ flat?: number; /** The page's own dots, laid into the sum of light before the ink is chosen. */ joins?: (net: Float32Array, veil: Float32Array) => void };
/** How far from the drawing's middle a place `r` round from it is drawn (radians): as the map's block has it where `flat` is 1. */
export const drawnAt = (r: number, flat: number): number => r + flat * ((r < 0.8 ? 2 * Math.tan(r / 2) : 0.845587 + (r - 0.8) * 1.178749) - r);
const openAt = (i: number, flat: number): number => {
  const r = 2 * Math.acos(i / 1023);
  return i === 0 ? 1600 : r < 1e-4 ? 1 : drawnAt(r, flat) / Math.sin(r);
};
export type LifeCaster = { /** Whether that one lies ready. */ has: (moment: Boxed) => boolean; hold: (slot: 0 | 1, moment: Boxed | null) => void; paint: (pixels: Uint32Array, w: number, h: number, view: LifeView, palette: Palette, ground: number) => { drawn: number; boxes: number } };
export function newLifeCaster(): LifeCaster {
  const { its, memory, from } = made();
  const HEAD = from;
  const rows = up(HEAD + its.size_of());
  const opens = rows + (STEPS + 2) * 32;
  const small = opens + 1024 * 4;
  const [worth, inked, glow, mist, cool, thick, roll] = [0, 256, 512, 768, 1024, 1536, 3584].map((v) => small + v * 4);
  const table = small + 5632 * 4;
  const boxes = BOXES.shells * 6 * BOXES.sides * BOXES.sides * 2;
  const keys = up(table + INKS * (PAINT.tones + 2) * 4);
  const order = up(keys + boxes * 8);
  const parts = up(order + (boxes + 4200) * 4);
  const shares = up(parts + boxes * 8);
  // Two places for cloths, one to be drawn and the one it goes over into: a cloth is copied once, when it comes, and stays where it lies whichever of the two it is (`hold`). The screen's own lists lie after them.
  const lying = up(shares + boxes * 4);
  const regions: { room: number; its: Boxed | null }[] = [{ room: 0, its: null }, { room: 0, its: null }];
  const beginOf = (r: number): number => (r === 0 ? lying : lying + regions[0].room);
  const slots: [Boxed | null, Boxed | null] = [null, null];
  const cells = (w: number, h: number): { net: number; net2: number; veil: number; pixels: number; end: number } => {
    const n = (w + 2) * (h + 2);
    const screen = lying + regions[0].room + regions[1].room;
    const net2 = up(screen + n * 16);
    const veil = up(net2 + n * 8);
    const pixels = up(veil + (w * h + 4) * 4);
    return { net: screen, net2, veil, pixels, end: up(pixels + w * h * 4) };
  };
  const sizeOf = (m: Boxed): number => up(up(m.first.byteLength + m.mid.byteLength) + m.points.byteLength + 16);
  const lay = (r: number): void => {
    const { its: m } = regions[r];
    if (m === null) return;
    const at = beginOf(r);
    roomIn(memory, at + sizeOf(m));
    new Uint32Array(memory.buffer, at, m.first.length).set(m.first);
    new Float32Array(memory.buffer, at + m.first.byteLength, m.mid.length).set(m.mid);
    new Uint8Array(memory.buffer, up(at + m.first.byteLength + m.mid.byteLength), m.points.length).set(m.points);
  };
  const regionOf = (m: Boxed): number => beginOf(regions[0].its === m ? 0 : 1);
  new Float32Array(memory.buffer.byteLength >= small ? memory.buffer : (roomIn(memory, lying + 64), memory.buffer), opens, 1024).set(Float32Array.from({ length: 1024 }, (_, i) => {
    return openAt(i, 0);
  }));
  let flatNow = 0;
  return {
    has: (moment) => regions.some((r) => r.its === moment),
    hold: (slot, moment) => {
      slots[slot] = moment;
      if (moment === null || regions.some((r) => r.its === moment)) return;
      // (Into the place of the one nobody shows any more.)
      const r = regions[0].its === null || !slots.includes(regions[0].its) ? 0 : 1;
      const need = sizeOf(moment);
      regions[r].its = moment;
      if (need > regions[r].room) {
        // (A little more than it needs: the next is about as large. The other moves up if this one lies before it.)
        regions[r].room = up(need * 1.15);
        if (r === 0) lay(1);
      }
      lay(r);
    },
    paint: (pixels, w, h, view, palette, ground) => {
      roomIn(memory, cells(w, h).end);
      const { minute, slide = 0 } = view;
      const its2 = cells(w, h);
      const F = new Float32Array(memory.buffer);
      const seen = seenAt(minute);
      const fallen = view.fallen ?? fallenAt(minute);
      const { edge, band, to } = fallen;
      const moved = slide > 0;
      const lens = view.lens ?? CAST.lens;
      const lensH = lens * Math.max(0.62, (w * 9) / (h * 16));
      const focal = w / 2 / lensH;
      const k = view.per ?? (seen.size * CAST.lens * (9 / 16) * CAST.far) / seen.round;
      const far = view.from ?? CAST.far;
      const eye = eyeAt([0, 0, 0], far, view.turn, view.tip, lensH);
      const spread = moved ? 0 : 2 * CAST.spread * ease((minute - 40) / 8);
      if ((view.flat ?? 0) !== flatNow) {
        flatNow = view.flat ?? 0;
        for (let i = 0; i < 1024; i += 1) F[opens / 4 + i] = openAt(i, flatNow);
      }
      // The tables that go by how far round a place began.
      for (let i = 0, o = rows / 4; i <= STEPS + 1; i += 1, o += 8) {
        const g = to[Math.min(FALL.n, i)];
        const gap = edge > 0 ? (g - edge) / band : 9;
        const open = g / Math.max(1e-3, Math.sin(Math.min(Math.PI - 1e-3, Math.max(0, g))));
        F[o] = g;
        F[o + 1] = (gap >= 1 ? 1 : ease(gap / 0.3)) * (spread === 0 ? 1 : Math.pow(open / (1 + open / CAST.most), spread));
        F[o + 2] = gap >= 1 ? 0 : CAST.gold * ease((1 - gap) / 0.5);
        F[o + 3] = gap >= 0.55 ? 0 : CAST.red * ease((0.55 - gap) / 0.4);
        F[o + 4] = Math.sin(Math.max(0, g));
        F[o + 5] = Math.cos(Math.max(0, g));
      }
      inkTables();
      thickTable();
      F.set(WORTH, worth / 4);
      F.set(INK, inked / 4);
      F.set(GLOW, glow / 4);
      const young = 1 - ease((minute - 6) / 7);
      const thin = view.mist ?? CAST.mist;
      for (let i = 0; i < 256; i += 1) {
        const f = (i / 255) * FOLD_MOST;
        F[mist / 4 + i] = (thin + (1 - thin) * Math.max(ease((f - 0.15) / 0.75), young * CAST.young)) * (1 + (CAST.lift - 1) * ease((f - 0.9) / 1.2));
        const deep = i / 64;
        const haze = view.haze ?? CAST.haze;
        F[cool / 4 + i * 2] = Math.exp(-deep * haze * 0.75);
        F[cool / 4 + i * 2 + 1] = 0.35 + 0.65 * Math.exp(-0.6 * deep * haze);
      }
      F.set(THICK, thick / 4);
      F.set(rollOf(minute), roll / 4);
      new Uint32Array(memory.buffer, table, INKS * (PAINT.tones + 2)).set(inksAt(palette, ground, minute));
      const inks = (['tangerine', 'daffodil', 'deep-red', 'light-red'] as const).map((name) => {
        const v = dye(palette, name);
        return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255];
      });
      const mix = (a: number[], b: number[], t: number): number[] => a.map((v, q) => v + (b[q] - v) * t);
      // The kernel's few numbers, in the order it has them.
      const view32 = new DataView(memory.buffer);
      let o = HEAD;
      const whole = (...v: number[]): void => v.forEach((x) => {
        view32.setInt32(o, x, true);
        o += 4;
      });
      const real = (...v: number[]): void => v.forEach((x) => {
        view32.setFloat32(o, x, true);
        o += 4;
      });
      const count = slots.filter((m) => m !== null).length;
      whole(w, h, count);
      let given = 0;
      slots.forEach((m, s) => {
        if (m === null) return;
        const at = regionOf(m);
        whole(up(at + m.first.byteLength + m.mid.byteLength), at, at + m.first.byteLength, m.first.length / 8, count === 1 ? 0 : s);
        given += 1;
      });
      for (; given < 2; given += 1) whole(0, 0, 0, 0, 0);
      const about = moved ? Math.PI - edge : seen.round;
      const way = view.way ?? [0, 0, -1];
      real(view.turned ?? 0, ...eye.at.map((v, q) => v + (view.aside?.[q] ?? 0)), ...eye.right, ...eye.down, ...eye.ahead, focal, lensH, (lensH * h) / w, view.near ?? 0.02);
      real(k, Math.cos(slide), Math.sin(slide), ...way);
      whole(moved ? 1 : 0);
      real(edge, moved ? (edge > 0 ? Math.cos(edge) : 2) : seen.full, moved ? 9 : seen.out);
      real(CAST.gain * (view.light ?? 1) * (moved ? 1 : lightAt(minute)) * focal * focal * (1 / 65536) * (k / ROUND.radius) ** 2, CAST.dot, CAST.hide, view.third === undefined ? about * k : view.third * 0.75 * (view.haze ?? CAST.haze), view.from1 ?? far - about * k * 0.75, (view.budget ?? CAST.budget * Math.sqrt((w * h) / 193_800)) * (view.share ?? 1), spread, CAST.most);
      whole(rows, opens, worth, inked, glow, cool, mist, roll, table, INKS, PAINT.tones);
      real(PAINT.cap);
      view32.setUint32(o, ground, true);
      o += 4;
      real(...mix(inks[0], inks[1], 0.55), ...mix(inks[2], inks[3], 0.25), ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255);
      real(...(view.round ?? [0, 0]), view.clear ?? 2 * (view.near ?? 0.02));
      whole(its2.net, its2.net2, its2.veil, its2.pixels, keys, order, parts, shares, 0, edge > 0 ? 1 : 0);
      its.veil(HEAD);
      const n = its.look(HEAD);
      const drawn = its.lay(HEAD);
      view.joins?.(new Float32Array(memory.buffer, its2.net, (w + 2) * (h + 2) * 4), new Float32Array(memory.buffer, its2.veil, w * h));
      its.ink(HEAD, thick);
      pixels.set(new Uint32Array(memory.buffer, its2.pixels, w * h));
      return { drawn, boxes: n };
    },
  };
}
