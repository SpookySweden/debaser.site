import { dye, type Palette } from '../engine';
import { nearest } from './web-cloth';
import { FOLD, FOLD_MOST, MUCH, PLACES, RANKS, type Grains } from './web-points';
import { ease, SIDE } from './web-ripples';

/**
 * THE WEB IN DEPTH, a picture of it: the points of a moment (`web-points.ts`) turned, cast, and laid from near to far, EACH INTO ONE CELL, however near it is: no soft net, nothing run together, nothing
 * ever out of focus. Each adds its light and hides a share of what is behind it. Depth is told by three things alone: what is nearer is brighter and what is farther dimmer and bluer; the near hides
 * the far; and they slide past each other as one turns. A pure function of the points and the eye: turned a full round, every cell comes back.
 */

export type Eye = {
  /** Where it stands, and its three ways: right, down, ahead (map widths, unit vectors). */
  at: readonly [number, number, number];
  right: readonly [number, number, number];
  down: readonly [number, number, number];
  ahead: readonly [number, number, number];
  /** Half the picture's width over the distance. */
  lens: number;
};
export type Look = {
  /** The place the box is unrolled about: nothing farther than half the box from it, any way, is drawn. */
  about: readonly [number, number, number];
  /** How far the shape's own falling off is let go of: 0 the whole shape in black, 1 the web to every edge. */
  open: number;
  /** Nothing nearer than this is drawn, and all of it from `clear` on. */
  near: number;
  clear: number;
  /** How far one sees: light falls to a third in this. `from`: where that begins. */
  haze: number;
  from: number;
  /** How bright a cell may get: from far, deep in all that lies before it, a knot is no brighter than its like. */
  cap: number;
  /** A piece cut out by the hand: all on this side of a plane is gone (`n` · p > `d`). */
  cut: { n: readonly [number, number, number]; d: number } | null;
  /** About how many points a picture may have, where not `PAINT.budget`. */
  budget?: number;
  /** false: its galaxies don't light the gas about them (which goes through every cell of the picture three times). */
  gas?: boolean;
  /** The most light one point has, where not `PAINT.dot`. */
  dot?: number;
};
/** What the pictures of a cycle go by, read once a cycle: how much light a point is worth (`web-moment.ts`). */
export type Scale = { light: number };
/** Each box of the shape: how much of the cloth is drawn at its corner, and how that changes along it (four a box). */
export type Falling = Float32Array;

/** The looks of it. `gain`: a point's light for so much matter on so much of the screen, `dot`: the most one point has, `hide`: how much of what lies behind it hides for its light. `thread`, `knot`: its ink by how far its cloth has fallen in (gold is the knots' alone), `thick`: how much warmer where much light meets. `glow`: what a knot's point gives each of the four cells beside it. `full`, `gone`: distances (map widths) at which the finer reading has taken over, and at which it begins to. */
export const PAINT = {
  gain: 2.6, dot: 0.9, hide: 0.3, thread: 0.24, knot: 0.42, knots: 0.75, knotted: 0.7, thick: 0.36, thickFrom: 0.5, thickOver: 4.5, glow: 0.12, all: [3, 0.35], budget: 340_000, tones: 24, roll: 1, cap: 3.5, dawn: 0.7,
  finer: { full: 0.8, gone: 1.3 },
};
export const STEPS = 1024;

/** Four numbers a cell: its light, its light by its warmth, how much is hidden of what lies behind, and nothing. (What is far is dim however much of it there is: a point hides by its matter, and shines by that and its distance.) (One cell more on every side, for what glows over the edge.) */
export type Canvas = { w: number; h: number; at: Float32Array; order: Float64Array };
export const newCanvas = (w: number, h: number): Canvas => ({ w, h, at: new Float32Array((w + 2) * (h + 2) * 4), order: new Float64Array(0) });

/** A point's worth by its byte; and by how far its cloth has fallen in: its ink, and what it glows. */
export const WORTH = Float32Array.from({ length: 256 }, (_, i) => (i === 0 ? 0 : 2 ** (MUCH.from + i / MUCH.steps)));
export const INK = new Float32Array(256);
export const GLOW = new Float32Array(256);
export function inkTables(): void {
  for (let i = 0; i < 256; i += 1) {
    const f = (i / 255) * FOLD_MOST;
    const knot = ease((f - PAINT.knots) / PAINT.knotted);
    INK[i] = 0.08 + (PAINT.thread - 0.08) * ease((f - FOLD.wall) / 0.6) + PAINT.knot * knot;
    GLOW[i] = PAINT.glow * knot;
  }
}
export const FADE = new Float32Array(STEPS + 1);
export const COOL = new Float32Array(STEPS + 1);
/** How much of what is there at a distance is drawn at all: right before the eye nothing is, and so it hides nothing. */
export const SHOWN = new Float32Array(STEPS + 1);
export const FARTHEST = 12;
/** Light that has fallen to this share is none. */
export const LOST = 0.05;

/** How much light comes from a distance, and how cool it is, into `FADE` and `COOL`. */
export function fadesOf(look: Look): void {
  for (let i = 0; i <= STEPS; i += 1) {
    const d = (i / STEPS) * FARTHEST;
    SHOWN[i] = ease((d - look.near) / Math.max(1e-6, look.clear - look.near));
    FADE[i] = SHOWN[i] * Math.max(0, (Math.exp(-Math.max(0, d - look.from) / look.haze) - LOST) / (1 - LOST));
    COOL[i] = 0.35 + 0.65 * Math.exp((-0.6 * Math.max(0, d - look.from)) / look.haze);
  }
}

/** How much of a finer reading is shown at a distance. */
export const finerAt = (d: number): number => 1 - ease((d - PAINT.finer.full) / (PAINT.finer.gone - PAINT.finer.full));

/** One reading as it is to be shown: how fine it is (0, 1), the shape's own falling off for it, and whether it is of the moment after. */
export type Shown = { grains: Grains; level: 0 | 1; falling: Falling; late: boolean; /** How far its points are on their way (`Grains.go`): 0 to 1, and a little past it. */ runs?: number };
/** Each box goes from the moment before to the one after at a time of its own (0 to 1): places move by less than a cell in that time, and no picture costs more. */
export function diceOf(x: number, y: number, z: number, brick: number): number {
  const n = Math.round(SIDE / brick) - 1;
  const [a, b, c] = [x, y, z].map((v) => Math.round(v / brick) & n);
  return (Math.imul(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791), 0x9e3779b1) >>> 20) / 4096;
}
export const partOf = (level: number, held: number, d: number): number => (level === 0 ? 1 - held * finerAt(d) : finerAt(d));

/** How many of a box's points are drawn at a distance: `whole` ranks of them, each standing for `worth` of its own; and of the next rank so much (`next`). All of them nearer than `PAINT.all`; a quarter at twice that; and all thinner by `fewer` (on the logarithm to two), where more are in sight than `PAINT.budget`: so every picture costs about as much, and none is patchy. */
const thinAt = (level: number, d: number, part: number): number => Math.max(0, 2 * Math.log2(Math.max(1e-6, d) / PAINT.all[level])) - Math.log2(part);
/** (`part`: how much of this reading is shown there. A half of it is half as many points, each as bright.) */
export function ranksAt(level: number, d: number, part: number, fewer: number): { whole: number; worth: number; next: number } {
  const e = Math.min(RANKS - 1, thinAt(level, d, part) + fewer);
  if (e <= 0) return { whole: RANKS, worth: 1, next: 0 };
  const k = Math.floor(e);
  const next = 1 - (e - k);
  return { whole: RANKS - 1 - k, worth: 2 ** (k + 1) / (1 + next), next };
}
/** Where the box is unrolled from, half a box off, a piece leaves on one side and comes in on the other: there it has thinned to nothing, so nothing is ever seen to leap. */
const insideOf = (x: number, y: number, z: number): number => ease((SIDE / 2 - Math.max(Math.abs(x), Math.abs(y), Math.abs(z))) / 0.14);
/** Lays the web into `canvas.at`. `turned`: how far from the moment before to the one after. (What the page runs is `web-cast.ts`: the same sums, quicker.) */
export function lay(canvas: Canvas, shown: readonly Shown[], turned: number, eye: Eye, look: Look, scale: Scale): number {
  const { w, h, at: L } = canvas;
  const wide = w + 2;
  const focal = w / 2 / eye.lens;
  const [r0, r1, r2] = eye.right;
  const [d0, d1, d2] = eye.down;
  const [a0, a1, a2] = eye.ahead;
  const sideX = Math.sqrt(1 + eye.lens * eye.lens);
  const lensY = (eye.lens * h) / w;
  const sideY = Math.sqrt(1 + lensY * lensY);
  fadesOf(look);
  inkTables();
  L.fill(0);
  // The boxes in sight, near ones first.
  let boxes = 0;
  for (const { grains } of shown) boxes += grains.held.length;
  if (canvas.order.length < boxes) canvas.order = new Float64Array(boxes);
  const { order } = canvas;
  let n = 0;
  let sum = 0;
  shown.forEach(({ grains: g, level, falling: its, late }, k) => {
    const half = g.brick / 2;
    const round = half * Math.sqrt(3);
    const last = Math.min(FARTHEST, look.from - Math.log(LOST) * look.haze + round);
    for (let b = 0; b < g.held.length; b += 1) {
      // (At 0 all of it is the moment before, at 1 all of it the one after: never both.)
      if (diceOf(g.box[b * 3], g.box[b * 3 + 1], g.box[b * 3 + 2], g.brick) < turned !== late) continue;
      if (look.open <= 0 && its[b * 4] + Math.max(0, its[b * 4 + 1]) + Math.max(0, its[b * 4 + 2]) + Math.max(0, its[b * 4 + 3]) <= 0) continue;
      const x = nearest(g.box[b * 3] + half - look.about[0]) + look.about[0] - eye.at[0];
      const y = nearest(g.box[b * 3 + 1] + half - look.about[1]) + look.about[1] - eye.at[1];
      const z = nearest(g.box[b * 3 + 2] + half - look.about[2]) + look.about[2] - eye.at[2];
      const d = x * a0 + y * a1 + z * a2;
      if (d < look.near - round || d > last) continue;
      if (Math.abs(x * r0 + y * r1 + z * r2) - d * eye.lens > round * sideX) continue;
      if (Math.abs(x * d0 + y * d1 + z * d2) - d * lensY > round * sideY) continue;
      const part = partOf(level, g.held[b], d) * insideOf(x + eye.at[0] - look.about[0], y + eye.at[1] - look.about[1], z + eye.at[2] - look.about[2]);
      if (part <= 0.004) continue;
      sum += (g.first[(b + 1) * RANKS] - g.first[b * RANKS]) * 2 ** -thinAt(level, d, part);
      // (The distance to a 65,536th of a width, then which box: sorted as one number.)
      order[n++] = Math.round((d + 1) * 65536) * 524288 + k * 65536 + b;
    }
  });
  const list = order.subarray(0, n).sort();
  const fewer = Math.max(0, Math.log2(sum / PAINT.budget));
  let drawn = 0;
  for (let j = 0; j < n; j += 1) {
    const key = list[j] % 524288;
    const k = Math.floor(key / 65536);
    const b = key % 65536;
    const { grains: g, level, falling: its } = shown[k];
    const half = g.brick / 2;
    const dot = g.brick / PLACES;
    const { at, much, fold } = g;
    const X = nearest(g.box[b * 3] + half - look.about[0]) + look.about[0] - eye.at[0] - half;
    const Y = nearest(g.box[b * 3 + 1] + half - look.about[1]) + look.about[1] - eye.at[1] - half;
    const Z = nearest(g.box[b * 3 + 2] + half - look.about[2]) + look.about[2] - eye.at[2] - half;
    const d = (X + half) * a0 + (Y + half) * a1 + (Z + half) * a2;
    const part = partOf(level, g.held[b], d) * insideOf(X + half + eye.at[0] - look.about[0], Y + half + eye.at[1] - look.about[1], Z + half + eye.at[2] - look.about[2]);
    const { whole, worth, next } = ranksAt(level, d, part, fewer);
    const begin = g.first[b * RANKS];
    const sure = g.first[b * RANKS + whole];
    const end = next > 0 ? g.first[b * RANKS + whole + 1] : sure;
    // (The corner as the eye has it.)
    const U = X * r0 + Y * r1 + Z * r2;
    const V = X * d0 + Y * d1 + Z * d2;
    const D = X * a0 + Y * a1 + Z * a2;
    let [m0, mx, my, mz] = [1, 0, 0, 0];
    if (look.open < 1) {
      // (The cloth beyond the shape comes slowly at first: against black, a little of it is much light.)
      const come = look.open * look.open;
      const shut = 1 - come;
      m0 = come + shut * its[b * 4];
      mx = (shut * its[b * 4 + 1]) / PLACES;
      my = (shut * its[b * 4 + 2]) / PLACES;
      mz = (shut * its[b * 4 + 3]) / PLACES;
    }
    const { cut } = look;
    let [c0, cx, cy, cz] = [-1, 0, 0, 0];
    if (cut !== null) {
      c0 = cut.n[0] * (X + eye.at[0]) + cut.n[1] * (Y + eye.at[1]) + cut.n[2] * (Z + eye.at[2]) - cut.d;
      [cx, cy, cz] = cut.n.map((v) => v * dot);
    }
    // A point's light is by how much of the screen its matter covers, and how many it stands for; but no point is brighter than `dot`.
    const gain = scale.light * PAINT.gain * (focal * focal) * (1 / 65536) * worth;
    for (let i = begin; i < end; i += 1) {
      const q = at[i];
      const x = (q & 1023) + 0.5;
      const y = ((q >>> 10) & 1023) + 0.5;
      const z = (q >>> 20) + 0.5;
      if (c0 + cx * x + cy * y + cz * z > 0) continue;
      const z1 = D + (x * a0 + y * a1 + z * a2) * dot;
      if (z1 < 0.02) continue;
      const iz = 1 / z1;
      const u = (U + (x * r0 + y * r1 + z * r2) * dot) * iz * focal + w / 2;
      const v = (V + (x * d0 + y * d1 + z * d2) * dot) * iz * focal + h / 2;
      if (!(u >= 0 && v >= 0 && u < w && v < h)) continue;
      const m = m0 + mx * x + my * y + mz * z;
      if (m <= 0) continue;
      const s = (z1 * (STEPS / FARTHEST)) | 0;
      const li = Math.min(PAINT.dot, WORTH[much[i]] * gain * iz * iz) * part * Math.min(1, m) * (i < sure ? 1 : next);
      const o = (((v | 0) + 1) * wide + (u | 0) + 1) * 4;
      const through = 1 - L[o + 2];
      if (through <= 0) continue;
      const wi = INK[fold[i]] * COOL[s];
      const own = through * li * FADE[s];
      L[o + 2] += through * li * PAINT.hide * SHOWN[s];
      L[o] += own;
      L[o + 1] += own * wi;
      // (A knot's point gives the four cells beside it a little: a glow of a cell or two, no more.)
      const glow = GLOW[fold[i]] * own;
      if (glow > 0) for (const beside of [-4, 4, -wide * 4, wide * 4]) {
        L[o + beside] += glow;
        L[o + beside + 1] += glow * wi;
      }
    }
    drawn += end - begin;
  }
  return drawn;
}

type Ink = readonly [number, number, number];
export const INKS = 64;
const BAYER = Float32Array.from([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], (v) => (v + 0.5) / 16);
const mixed = (a: Ink, b: Ink, t: number): Ink => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
let kept: { of: string; table: Uint32Array } | null = null;
/** The dyes, by how warm and how bright: before any sun burns cold and dim, at their fullest about 27:00, then redder as what is left runs out. */
export function inksAt(palette: Palette, ground: number, minute: number): Uint32Array {
  const lit = ease((minute - 14) / 10);
  const old = ease((minute - 29) / 13);
  const of = `${lit.toFixed(3)} ${old.toFixed(3)} ${ground} ${palette.orchid} ${palette.daffodil} ${palette['moon-ink']}`;
  if (kept !== null && kept.of === of) return kept.table;
  const ink = (name: Parameters<typeof dye>[1]): Ink => {
    const v = dye(palette, name);
    return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255];
  };
  const [deep, violet, rose, gold, amber, pale, red] = [ink('royal-blue'), ink('orchid'), ink('light-red'), ink('daffodil'), ink('tangerine'), ink('vellum'), ink('deep-red')];
  const ramp = [mixed(deep, violet, 0.42), mixed(deep, violet, 0.75), mixed(violet, rose, 0.35), mixed(rose, amber, 0.4), mixed(amber, gold, 0.65), mixed(gold, pale, 0.35), pale];
  const back: Ink = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
  const { tones } = PAINT;
  const table = new Uint32Array(INKS * (tones + 2));
  for (let i = 0; i < INKS; i += 1) {
    const at = (i / (INKS - 1)) * (ramp.length - 1);
    const j = Math.min(ramp.length - 2, Math.floor(at));
    let c = mixed(ramp[j], ramp[j + 1], at - j);
    const t = i / (INKS - 1);
    c = mixed(c, mixed(deep, violet, 0.5 + 0.4 * t), 0.8 * (1 - lit));
    c = mixed(c, mixed(rose, red, 0.35), 0.62 * old * ease((t - 0.25) / 0.5));
    for (let q = 0; q < tones + 2; q += 1) {
      const [r, g, b] = mixed(back, c, Math.min(1, q / tones)).map((v) => Math.max(0, Math.min(255, Math.round(v))));
      table[i * (tones + 2) + q] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
    }
  }
  kept = { of, table };
  return table;
}
/** What was laid, in the site's dyes and dots. (Before the web has gathered it is cold and thin: it is seen all the same.) */
const youngAt = (minute: number): number => 1 + PAINT.dawn * (1 - ease((minute - 4) / 11));
/** How much warmer a cell is where much light meets, by its light (256 steps to one). */
export const THICK = new Float32Array(2048);
export function thickTable(): void {
  for (let i = 0; i < 2048; i += 1) THICK[i] = PAINT.thick * ease((i / 256 - PAINT.thickFrom) / PAINT.thickOver);
}
export function ink(canvas: Canvas, pixels: Uint32Array, palette: Palette, ground: number, minute: number, cap: number): void {
  const table = inksAt(palette, ground, minute);
  const { w, h, at: L } = canvas;
  const { tones } = PAINT;
  const ROLL = rollOf(minute);
  thickTable();
  for (let y = 0, i = 0; y < h; y += 1) {
    const row = (y & 3) * 4;
    for (let x = 0; x < w; x += 1, i += 1) {
      const o = ((y + 1) * (w + 2) + x + 1) * 4;
      const all = L[o];
      const l = Math.min(cap, all);
      const j = l < 7.99 ? (l * 256) | 0 : 2047;
      const t = ROLL[j] + BAYER[row + (x & 3)];
      const c = all > 1e-6 ? (L[o + 1] / all + THICK[j]) * (INKS - 1) : 0;
      pixels[i] = table[(c < INKS - 1 ? c | 0 : INKS - 1) * (tones + 2) + (t | 0)];
    }
  }
}
let rolled: { of: string; table: Float32Array } | null = null;
export function rollOf(minute: number): Float32Array {
  const roll = PAINT.roll * youngAt(minute);
  const of = `${PAINT.tones} ${roll.toFixed(3)}`;
  if (rolled === null || rolled.of !== of) rolled = { of, table: Float32Array.from({ length: 2048 }, (_, i) => (1 - Math.exp((-roll * i) / 256)) * PAINT.tones) };
  return rolled.table;
}

/** The shape: how much of the cloth is drawn falls off softly with distance from its middle, by an uneven measure: no rim, no line, sharp nowhere, on no side. */
export const SHAPE = { full: 0.6, out: 0.76, uneven: 0.08 };
export function fallingAt(x: number, y: number, z: number, u: number): number {
  const r = Math.sqrt(x * x + y * y + z * z);
  const [a, b, c] = r < 1e-6 ? [0, 0, 0] : [x / r, y / r, z / r];
  // (A few slow waves over the directions.)
  const wave = 0.5 * Math.sin(2.3 * a + 1.7 * b + u) + 0.35 * Math.sin(3.1 * b - 2.2 * c + 2 * u) + 0.3 * Math.sin(2.7 * c + 1.9 * a + 3.3 * u) + 0.22 * Math.sin(4.9 * a - 3.8 * c + 5 * u) + 0.18 * Math.sin(5.3 * b + 4.1 * a + 7 * u);
  const reach = SHAPE.out * (1 + SHAPE.uneven * wave);
  return 1 - ease((r / Math.min(0.86, reach) - SHAPE.full) / (1 - SHAPE.full));
}
/** That, for every box of a reading, about the shape's middle: straight along each box. */
export function fallingOf(g: Grains, middle: readonly [number, number, number], u: number): Falling {
  const out = new Float32Array(g.held.length * 4);
  for (let b = 0; b < g.held.length; b += 1) {
    const [x, y, z] = [0, 1, 2].map((q) => nearest(g.box[b * 3 + q] + g.brick / 2 - middle[q]) - g.brick / 2);
    const at = (i: number, j: number, k: number): number => fallingAt(x + i * g.brick, y + j * g.brick, z + k * g.brick, u);
    const v = [at(0, 0, 0), at(1, 0, 0), at(0, 1, 0), at(1, 1, 0), at(0, 0, 1), at(1, 0, 1), at(0, 1, 1), at(1, 1, 1)];
    const mean = v.reduce((s, q) => s + q, 0) / 8;
    const gx = (v[1] + v[3] + v[5] + v[7] - v[0] - v[2] - v[4] - v[6]) / 4;
    const gy = (v[2] + v[3] + v[6] + v[7] - v[0] - v[1] - v[4] - v[5]) / 4;
    const gz = (v[4] + v[5] + v[6] + v[7] - v[0] - v[1] - v[2] - v[3]) / 4;
    // (Where the shape has ended a straight line would still leave a little: that much less of all of it, so that nothing hangs loose outside.)
    const low = mean - (gx + gy + gz) / 2;
    const over = Math.max(0, ...v.map((there, q) => (there > 0 ? 0 : low + gx * (q & 1) + gy * ((q >> 1) & 1) + gz * (q >> 2))));
    out.set([low - over, gx, gy, gz], b * 4);
  }
  return out;
}

/** A cycle's own waves over the shape's end. */
export const waveOf = (n: number): number => (n * 2.39996) % 6.28318;
/** How much of the shape there is at each of a list of places (four numbers each). */
export const fallsOf = (at: Float32Array, m: readonly [number, number, number], wave: number): Float32Array => Float32Array.from({ length: at.length / 4 }, (_, i) => fallingAt(nearest(at[i * 4] - m[0]), nearest(at[i * 4 + 1] - m[1]), nearest(at[i * 4 + 2] - m[2]), wave));

/** An eye that looks at `to` from `away`, turned `turn` about the upright and `tip` over it (radians): it never leans. */
export function eyeAt(to: readonly [number, number, number], away: number, turn: number, tip: number, lens: number): Eye {
  const [ct, st, cp, sp] = [Math.cos(turn), Math.sin(turn), Math.cos(tip), Math.sin(tip)];
  const ahead = [st * cp, sp, ct * cp] as const;
  return { at: [to[0] - ahead[0] * away, to[1] - ahead[1] * away, to[2] - ahead[2] * away], ahead, right: [ct, 0, -st], down: [-st * sp, cp, -ct * sp], lens };
}
