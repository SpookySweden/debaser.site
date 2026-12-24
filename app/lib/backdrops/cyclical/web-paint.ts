import { dye, type Palette } from '../engine';
import { nearest } from './web-cloth';
import { FOLD, FOLD_MOST, MUCH, PLACES, WARM, wallAt, type Grains } from './web-grains';
import { ease, SIDE } from './web-ripples';

/**
 * THE WEB IN DEPTH, a picture of it: the grains of a moment (`web-grains.ts`) turned, cast, and laid from near to far, each adding its light and hiding a
 * share of what is behind it. Farther is finer, dimmer and cooler, out of the casting itself and two tables. A pure function of the grains and
 * the eye: turned a full round, every cell comes back.
 *
 * A grain wider than a cell is laid on a coarser net (half, a quarter, an eighth ... as many cells), read softly: so a near thread is a body and
 * not a row of squares, and costs no more than a far one. As nearer grains are wider, the coarser nets lie before the finer; the depth is cut
 * in `DEEP` parts so that this stays true where two readings of the web meet.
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
  /** How many times wider than `SOFT` says a near grain may grow before it thins away. */
  soft: number;
  /** How far one sees: light falls to a third in this. `from`: where that begins. */
  haze: number;
  from: number;
  /** How bright the thickest may get (0 to 1): from far, deep in all that lies before it, a knot is no brighter than its like. */
  cap: number;
  /** A piece cut out by the hand: all on this side of a plane is gone (`n` · p > `d`). */
  cut: { n: readonly [number, number, number]; d: number } | null;
};
/** What the pictures of a cycle go by, read once a cycle: how thick the thickest is, and how hot the hottest (`web-moment.ts`). */
export type Scale = { thick: number; hot: number };
/** Each box of the shape: how much of the cloth is drawn at its corner, and how that changes along it (four a box). */
export type Falling = Float32Array;

/** The looks of it. `gain`: light; `hide`: how much of what is behind a full grain hides; `haze`: the hollows' share. `full`, `gone`: distances (map widths) at which the finer reading has taken over, and at which it begins to. */
export const PAINT = {
  /** The shape's own: how steeply and how brightly light rises there, how much more of the thin counts, a knot's gold and from how much of a knot on, the mist. */
  steep: 2, bright: 6, lift: 1, base: 0.08, rise: 0.25, gild: 0.75, knots: 0.45, knotted: 0.8, goldFrom: 0.4, goldOver: 0.4, glow: 0.2, cap: 0.72, mist: 0.06, young: -0.6, dawn: 0.7, room: 1.2,
  gain: 3, hide: 0.9, least: [0.9, 0.7, 0.5], power: [2.3, 2.1, 1.9], hazeGain: 0.006, hazeHide: 0.005, wide: 1.4, tones: 24, roll: 1.15,
  finer: [{ full: 1.2, gone: 2 }, { full: 0.8, gone: 1.3 }] as const,
};
export const DEEP = 3;
export const NETS = 6;
export const STEPS = 1024;

/** Four numbers a cell: its light, its light by its warmth, how much is hidden of what lies behind, and nothing. */
type Net = { w: number; h: number; at: Float32Array; used: boolean };
export type Canvas = { w: number; h: number; nets: Net[][]; light: Float32Array; warm: Float32Array; order: Float64Array };
export function newCanvas(w: number, h: number): Canvas {
  const net = (k: number): Net => {
    const nw = Math.ceil(w / 2 ** k) + 3;
    const nh = Math.ceil(h / 2 ** k) + 3;
    return { w: nw, h: nh, at: new Float32Array(nw * nh * 4), used: false };
  };
  return { w, h, nets: Array.from({ length: DEEP }, () => Array.from({ length: NETS }, (_, k) => net(k))), light: new Float32Array(w * h), warm: new Float32Array(w * h), order: new Float64Array(0) };
}

/** A grain's light, hiding and warmth by its two bytes, for cubes of a size. */
export type Tables = { of: string; light: Float32Array; hide: Float32Array; ink: Float32Array; heat: Float32Array; /** How much of a knot's gold a grain so thick takes. */ gold: Float32Array };
const TABLES = new Map<number, Tables>();
export function tablesOf(level: number, cube: number, scale: Scale, cap: number, open: number, minute: number): Tables {
  const shut = 1 - Math.max(0, Math.min(1, open));
  const mist = PAINT.mist * shut * youngMist(minute);
  const of = `${cap.toFixed(3)} ${open.toFixed(4)} ${mist.toFixed(5)} ${scale.thick} ${scale.hot} ${JSON.stringify(PAINT)}`;
  const had = TABLES.get(cube);
  if (had !== undefined && had.of === of) return had;
  // (The first 256 for grains of their own, the next for haze.)
  const out: Tables = { of, light: new Float32Array(512), hide: new Float32Array(512), ink: new Float32Array(512), heat: new Float32Array(256), gold: new Float32Array(256) };
  const least = PAINT.least[level] + PAINT.room * open - PAINT.lift * shut;
  const power = PAINT.power[level] + (PAINT.steep - PAINT.power[level]) * shut;
  const bright = PAINT.gain + (PAINT.bright - PAINT.gain) * shut;
  for (let i = 0; i < 256; i += 1) {
    const thick = MUCH.from + i / MUCH.steps;
    // (Against cubes of a sixty-fourth: a thread has the same light however fine it is read.)
    const t = Math.max(0, Math.min(cap, (thick + Math.log2(cube * 64) - least) / (scale.thick - PAINT.least[level])));
    const part = Math.pow(t, power);
    out.light[i] = bright * (0.03 * open * open + part);
    out.hide[i] = PAINT.hide * Math.min(1, 0.03 * open * open + (1.3 + 0.5 * open) * part);
    out.ink[i] = open * (0.1 + 0.78 * Math.pow(t, 1.15)) + shut * (PAINT.base + PAINT.rise * Math.pow(t, 1.5));
    out.gold[i] = ease((t - PAINT.goldFrom) / PAINT.goldOver);
    const v = 2 ** thick;
    out.light[256 + i] = (PAINT.hazeGain + mist) * v * cube * 64;
    out.hide[256 + i] = Math.min(0.5, PAINT.hazeHide * v * cube * 64);
    out.ink[256 + i] = 0.02 + 0.03 * Math.min(4, v) * open;
    out.heat[i] = open * 0.2 * Math.max(0, Math.min(1, (WARM.from + i / WARM.steps - (scale.hot - 5)) / 5));
  }
  TABLES.set(cube, out);
  return out;
}
/**
 * THE SHAPE'S OWN LIGHT: a grain goes by how many of its three directions have fallen in (`foldsOf`). `LIFT`: how many steps thicker (or thinner) it counts for it; `GILD`: its share of gold, which is
 * the knots' alone. Both are let go of as one comes nearer (`open`): in the room every grain has the light of what lies there.
 */
export const LIFT = new Int32Array(256);
export const GILD = new Float32Array(256);
export function foldTables(open: number, minute: number): void {
  const shut = 1 - Math.max(0, Math.min(1, open));
  const wall = wallAt(minute);
  for (let i = 0; i < 256; i += 1) {
    const f = Math.max(wall, (i / 255) * FOLD_MOST);
    LIFT[i] = Math.round((1 - open * open) * MUCH.steps * Math.log2(f));
    GILD[i] = shut * PAINT.gild * ease((f - PAINT.knots) / PAINT.knotted);
  }
}
export const FADE = new Float32Array(STEPS + 1);
export const COOL = new Float32Array(STEPS + 1);
export const FARTHEST = 12;
/** Light that has fallen to this share is none. */
export const LOST = 0.05;

/** How much light comes from a distance, and how cool it is, into `FADE` and `COOL`. */
export function fadesOf(look: Look): void {
  for (let i = 0; i <= STEPS; i += 1) {
    const d = (i / STEPS) * FARTHEST;
    FADE[i] = ease((d - look.near) / Math.max(1e-6, look.clear - look.near)) * Math.max(0, (Math.exp(-Math.max(0, d - look.from) / look.haze) - LOST) / (1 - LOST));
    COOL[i] = 0.35 + 0.65 * Math.exp((-0.6 * Math.max(0, d - look.from)) / look.haze);
  }
}

/** How much of a finer reading is shown at a distance. */
export const finerAt = (k: number, d: number): number => 1 - ease((d - PAINT.finer[k].full) / (PAINT.finer[k].gone - PAINT.finer[k].full));

/** One reading as it is to be shown: how fine it is (0, 1, 2), the shape's own falling off for it, and whether it is of the moment after. */
export type Shown = { grains: Grains; level: 0 | 1 | 2; falling: Falling; late: boolean };
/** Each box goes from the moment before to the one after at a time of its own (0 to 1): places move by less than a cell in that time, and no picture costs more. */
export function diceOf(x: number, y: number, z: number, brick: number): number {
  const n = Math.round(SIDE / brick) - 1;
  const [a, b, c] = [x, y, z].map((v) => Math.round(v / brick) & n);
  return (Math.imul(Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791), 0x9e3779b1) >>> 20) / 4096;
}
/** Nothing out there is out of focus: what is so near that its grains would show thins away, and its gold (`gold`, `cold`) goes before its light does. All in shares of half a picture of 16 by 9: a cell of 384 is 0.0052. */
export const SOFT = { from: 0.01, gone: 0.02, gold: 0.009, cold: 0.017, left: 0.45 };
/** The lens as a picture of 16 by 9 has it, whatever the window. */
const evenLens = (lens: number, w: number, h: number): number => (lens * h * 16) / (w * 9);
const wideOf = (cube: number, d: number, lens: number): number => cube / (Math.max(0.02, d) * lens);
const keenOf = (cube: number, d: number, lens: number): number => 1 - ease((wideOf(cube, d, lens) - SOFT.from) / (SOFT.gone - SOFT.from));
export const goldOf = (cube: number, d: number, lens: number): number => 1 - (1 - SOFT.left) * ease((wideOf(cube, d, lens) - SOFT.gold) / (SOFT.cold - SOFT.gold));
export const partOf = (level: number, held: number, d: number, cube: number, lens: number): number => keenOf(cube, d, lens) * (level === 0 ? 1 - held * finerAt(0, d) : level === 1 ? finerAt(0, d) * (1 - held * finerAt(1, d)) : finerAt(0, d) * finerAt(1, d));

/** Lays the web into `canvas.light` and `canvas.warm`. `turned`: how far from the moment before to the one after. (What the page runs is `web-cast.ts`: the same sums, quicker.) */
export function lay(canvas: Canvas, shown: readonly Shown[], turned: number, eye: Eye, look: Look, scale: Scale, minute: number): number {
  const { w, h } = canvas;
  const focal = w / 2 / eye.lens;
  const [r0, r1, r2] = eye.right;
  const [d0, d1, d2] = eye.down;
  const [a0, a1, a2] = eye.ahead;
  const sideX = Math.sqrt(1 + eye.lens * eye.lens);
  const lensY = (eye.lens * h) / w;
  const sideY = Math.sqrt(1 + lensY * lensY);
  const even = evenLens(eye.lens, w, h) * look.soft;
  fadesOf(look);
  foldTables(look.open, minute);
  const tables = shown.map(({ grains, level }) => tablesOf(level, grains.cube, scale, look.cap, look.open, minute));
  // The boxes in sight, near ones first.
  let boxes = 0;
  for (const { grains } of shown) boxes += grains.dense.length;
  if (canvas.order.length < boxes) canvas.order = new Float64Array(boxes);
  const { order } = canvas;
  let n = 0;
  let nearestBox = Infinity;
  let farthestBox = 0;
  shown.forEach(({ grains: g, level, falling: its, late }, k) => {
    const half = g.brick / 2;
    const round = half * Math.sqrt(3);
    const last = Math.min(FARTHEST, look.from - Math.log(LOST) * look.haze + round);
    for (let b = 0; b < g.dense.length; b += 1) {
      if (turned > 0 && turned < 1 && diceOf(g.box[b * 3], g.box[b * 3 + 1], g.box[b * 3 + 2], g.brick) < turned !== late) continue;
      if (look.open <= 0 && its[b * 4] + Math.max(0, its[b * 4 + 1]) + Math.max(0, its[b * 4 + 2]) + Math.max(0, its[b * 4 + 3]) <= 0) continue;
      const x = nearest(g.box[b * 3] + half - look.about[0]) + look.about[0] - eye.at[0];
      const y = nearest(g.box[b * 3 + 1] + half - look.about[1]) + look.about[1] - eye.at[1];
      const z = nearest(g.box[b * 3 + 2] + half - look.about[2]) + look.about[2] - eye.at[2];
      const d = x * a0 + y * a1 + z * a2;
      if (d < look.near - round || d > last) continue;
      const u = Math.abs(x * r0 + y * r1 + z * r2);
      if (u - d * eye.lens > round * sideX) continue;
      const v = Math.abs(x * d0 + y * d1 + z * d2);
      if (v - d * lensY > round * sideY) continue;
      const part = partOf(level, g.held[b], d, g.cube, even);
      if (part <= 0.004) continue;
      nearestBox = Math.min(nearestBox, d);
      farthestBox = Math.max(farthestBox, d);
      // (The distance to a 65,536th of a width, then which box: sorted as one number.)
      order[n++] = Math.round((d + 1) * 65536) * 262144 + k * 65536 + b;
    }
  });
  const list = order.subarray(0, n).sort();
  // Equal shares of the depth on the logarithm.
  const low = Math.log(Math.max(0.05, nearestBox));
  const parts = DEEP / Math.max(1e-6, Math.log(Math.max(0.06, farthestBox) * 1.0001) - low);
  let drawn = 0;
  for (let j = 0; j < n; j += 1) {
    const key = list[j] % 262144;
    const k = Math.floor(key / 65536);
    const b = key % 65536;
    const { grains: g, level, falling: its } = shown[k];
    const half = g.brick / 2;
    const dot = g.brick / PLACES;
    const { at, much, warm, fold } = g;
    const { light, hide, ink, heat, gold } = tables[k];
    const X = nearest(g.box[b * 3] + half - look.about[0]) + look.about[0] - eye.at[0] - half;
    const Y = nearest(g.box[b * 3 + 1] + half - look.about[1]) + look.about[1] - eye.at[1] - half;
    const Z = nearest(g.box[b * 3 + 2] + half - look.about[2]) + look.about[2] - eye.at[2] - half;
    const d = (X + half) * a0 + (Y + half) * a1 + (Z + half) * a2;
    const part = partOf(level, g.held[b], d, g.cube, even);
    const warmth = goldOf(g.cube, d, even);
    const deep = Math.max(0, Math.min(DEEP - 1, Math.floor((Math.log(Math.max(0.05, d)) - low) * parts)));
    // (The corner and the three edges as the eye has them.)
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
    let c0 = -1;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    if (cut !== null) {
      c0 = cut.n[0] * (X + eye.at[0]) + cut.n[1] * (Y + eye.at[1]) + cut.n[2] * (Z + eye.at[2]) - cut.d;
      cx = cut.n[0] * dot;
      cy = cut.n[1] * dot;
      cz = cut.n[2] * dot;
      if (c0 > 0 && c0 + g.brick * Math.min(0, cut.n[0]) + g.brick * Math.min(0, cut.n[1]) + g.brick * Math.min(0, cut.n[2]) > 0) continue;
    }
    const begin = g.first[b];
    const own = begin + g.dense[b];
    const seen = look.open <= 0 ? begin + g.seen[b] : own;
    const end = g.first[b + 1];
    for (let pass = 0; pass < 2; pass += 1) {
      const from = pass === 0 ? begin : own;
      const to = pass === 0 ? seen : end;
      if (from === to) continue;
      const size = pass === 0 ? g.cube : g.haze;
      const table = pass === 0 ? 0 : 256;
      // The net on which a grain is about a cell wide.
      const cells = (size * focal) / Math.max(look.near, d - half);
      const net = Math.max(0, Math.min(NETS - 1, Math.ceil(Math.log2(cells / PAINT.wide))));
      const shrink = 1 / 2 ** net;
      const { w: nw, h: nh, at: L } = canvas.nets[deep][net];
      canvas.nets[deep][net].used = true;
      const down = nw * 4;
      const f = focal * shrink;
      const mu = (w / 2) * shrink + 0.5;
      const mv = (h / 2) * shrink + 0.5;
      const area = size * size * f * f * part;
      for (let i = from; i < to; i += 1) {
        const q = at[i];
        const x = (q & 1023) + 0.5;
        const y = ((q >>> 10) & 1023) + 0.5;
        const z = (q >>> 20) + 0.5;
        if (c0 + cx * x + cy * y + cz * z > 0) continue;
        const z1 = D + (x * a0 + y * a1 + z * a2) * dot;
        if (z1 < 0.02) continue;
        const iz = 1 / z1;
        const u = (U + (x * r0 + y * r1 + z * r2) * dot) * iz * f + mu;
        const v = (V + (x * d0 + y * d1 + z * d2) * dot) * iz * f + mv;
        if (!(u > 0 && v > 0 && u < nw - 1 && v < nh - 1)) continue;
        const e = pass === 0 ? Math.max(0, Math.min(255, much[i] + LIFT[fold[i]])) : much[i] + table;
        const s = (z1 * (STEPS / FARTHEST)) | 0;
        let there = area * iz * iz * FADE[s];
        const m = m0 + mx * x + my * y + mz * z;
        if (m <= 0) continue;
        if (m < 1) there *= m;
        const a = u | 0;
        const c = v | 0;
        const fu = u - a;
        const fv = v - c;
        const o = (c * nw + a) * 4;
        const w3 = fu * fv * there;
        const w2 = fv * there - w3;
        const w1 = fu * there - w3;
        const w0 = there - w1 - w2 - w3;
        const li = light[e];
        const gilt = pass === 0 ? GILD[fold[i]] * gold[e] : 0;
        const hi = hide[e];
        const wi = (ink[e] + heat[warm[i]] + gilt) * COOL[s] * warmth;
        // (A knot has a small glow about it, on the next coarser net: a body, and not one bright cell.)
        if (gilt > 0 && net < NETS - 1) {
          const { w: gw, at: M } = canvas.nets[deep][net + 1];
          canvas.nets[deep][net + 1].used = true;
          const gu = (u - 0.5) / 2 + 0.5;
          const gv = (v - 0.5) / 2 + 0.5;
          const ga = gu | 0;
          const gc = gv | 0;
          for (let k2 = 0; k2 < 4; k2 += 1) {
            const right = k2 & 1;
            const under1 = k2 >> 1;
            const g1 = there * li * gilt * PAINT.glow * (right ? gu - ga : 1 - gu + ga) * (under1 ? gv - gc : 1 - gv + gc);
            M[((gc + under1) * gw + ga + right) * 4] += g1;
            M[((gc + under1) * gw + ga + right) * 4 + 1] += g1 * wi;
          }
        }
        // (`hid`: 1 less what still comes through. No grain hides more than a cell's worth.)
        let l = 1 - L[o + 2];
        let k1 = l * w0;
        L[o] += k1 * li;
        L[o + 1] += k1 * li * wi;
        k1 *= hi;
        L[o + 2] += k1 < l ? k1 : l;
        l = 1 - L[o + 6];
        k1 = l * w1;
        L[o + 4] += k1 * li;
        L[o + 5] += k1 * li * wi;
        k1 *= hi;
        L[o + 6] += k1 < l ? k1 : l;
        const p = o + down;
        l = 1 - L[p + 2];
        k1 = l * w2;
        L[p] += k1 * li;
        L[p + 1] += k1 * li * wi;
        k1 *= hi;
        L[p + 2] += k1 < l ? k1 : l;
        l = 1 - L[p + 6];
        k1 = l * w3;
        L[p + 4] += k1 * li;
        L[p + 5] += k1 * li * wi;
        k1 *= hi;
        L[p + 6] += k1 < l ? k1 : l;
      }
      drawn += to - from;
    }
  }
  together(canvas);
  return drawn;
}

/** The nets laid on one another: in each part of the depth from the coarsest (the nearest) to the finest, each read softly into the next; then the parts, from the far one on. Cleared for the next picture. */
function together(canvas: Canvas): void {
  const { w, h, light, warm } = canvas;
  light.fill(0);
  warm.fill(0);
  for (let deep = DEEP - 1; deep >= 0; deep -= 1) {
    const nets = canvas.nets[deep];
    let k = NETS - 1;
    while (k >= 0 && !nets[k].used) k -= 1;
    if (k < 0) continue;
    for (; k > 0; k -= 1) under(nets[k], nets[k - 1]);
    const { w: nw, at } = nets[0];
    for (let y = 0, i = 0; y < h; y += 1) {
      for (let x = 0, o = ((y + 1) * nw + 1) * 4; x < w; x += 1, i += 1, o += 4) {
        const t = 1 - at[o + 2];
        light[i] = at[o] + light[i] * t;
        warm[i] = at[o + 1] + warm[i] * t;
      }
    }
    at.fill(0);
    nets[0].used = false;
  }
}
/** What lies on a net put before what lies on the next finer one. (A cell of theirs is a quarter or three quarters of the way between two of its own.) */
function under(front: Net, back: Net): void {
  const { w: fw, at: F } = front;
  const { w: bw, h: bh, at: B } = back;
  const bare = !back.used;
  for (let y = 0; y < bh; y += 1) {
    const c = y >> 1;
    const fv = y & 1 ? 0.75 : 0.25;
    for (let x = 0, o = y * bw * 4; x < bw; x += 1, o += 4) {
      const fu = x & 1 ? 0.75 : 0.25;
      const p = (c * fw + (x >> 1)) * 4;
      const q = p + fw * 4;
      const w3 = fu * fv;
      const w2 = fv - w3;
      const w1 = fu - w3;
      const w0 = 1 - w1 - w2 - w3;
      const t = 1 - (F[p + 2] * w0 + F[p + 6] * w1 + F[q + 2] * w2 + F[q + 6] * w3);
      const li = F[p] * w0 + F[p + 4] * w1 + F[q] * w2 + F[q + 4] * w3;
      const wi = F[p + 1] * w0 + F[p + 5] * w1 + F[q + 1] * w2 + F[q + 5] * w3;
      if (bare) {
        B[o] = li;
        B[o + 1] = wi;
        B[o + 2] = 1 - t;
      } else {
        B[o] = li + B[o] * t;
        B[o + 1] = wi + B[o + 1] * t;
        B[o + 2] = 1 - (1 - B[o + 2]) * t;
      }
    }
  }
  F.fill(0);
  front.used = false;
  back.used = true;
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
/** What was laid, in the site's dyes and dots. */
/** Before the web has gathered it is cold and thin: it is seen all the same (more than twice the light at 5:00, its own from 15:00 on). */
/** And the thin cloth itself, dim and even, before threads come out of it (by 10:00). */
export const youngMist = (minute: number): number => 1 + PAINT.young * (1 - ease((minute - 4.5) / 13));
const youngAt = (minute: number): number => 1 + PAINT.dawn * (1 - ease((minute - 4) / 11));
export function ink(canvas: Canvas, pixels: Uint32Array, palette: Palette, ground: number, minute: number): void {
  const table = inksAt(palette, ground, minute);
  const { w, h, light, warm } = canvas;
  const { tones } = PAINT;
  const ROLL = rollOf(minute);
  for (let y = 0, i = 0; y < h; y += 1) {
    const row = (y & 3) * 4;
    for (let x = 0; x < w; x += 1, i += 1) {
      const l = light[i];
      const t = ROLL[l < 7.99 ? (l * 256) | 0 : 2047] + BAYER[row + (x & 3)];
      const c = l > 1e-6 ? (warm[i] / l) * (INKS - 1) : 0;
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
export const SHAPE = { full: 0.6, out: 0.82, uneven: 0.16 };
export function fallingAt(x: number, y: number, z: number, u: number): number {
  const r = Math.sqrt(x * x + y * y + z * z);
  const [a, b, c] = r < 1e-6 ? [0, 0, 0] : [x / r, y / r, z / r];
  // (A few slow waves over the directions.)
  const wave = 0.5 * Math.sin(2.3 * a + 1.7 * b + u) + 0.35 * Math.sin(3.1 * b - 2.2 * c + 2 * u) + 0.3 * Math.sin(2.7 * c + 1.9 * a + 3.3 * u) + 0.22 * Math.sin(4.9 * a - 3.8 * c + 5 * u) + 0.18 * Math.sin(5.3 * b + 4.1 * a + 7 * u);
  const reach = SHAPE.out * (1 + SHAPE.uneven * wave);
  return 1 - ease((r / Math.min(0.94, reach) - SHAPE.full) / (1 - SHAPE.full));
}
/** That, for every box of a reading, about the shape's middle: straight along each box. */
export function fallingOf(g: Grains, middle: readonly [number, number, number], u: number): Falling {
  const out = new Float32Array(g.dense.length * 4);
  for (let b = 0; b < g.dense.length; b += 1) {
    const [x, y, z] = [0, 1, 2].map((q) => nearest(g.box[b * 3 + q] + g.brick / 2 - middle[q]) - g.brick / 2);
    const at = (i: number, j: number, k: number): number => fallingAt(x + i * g.brick, y + j * g.brick, z + k * g.brick, u);
    const v = [at(0, 0, 0), at(1, 0, 0), at(0, 1, 0), at(1, 1, 0), at(0, 0, 1), at(1, 0, 1), at(0, 1, 1), at(1, 1, 1)];
    const mean = v.reduce((s, q) => s + q, 0) / 8;
    const gx = (v[1] + v[3] + v[5] + v[7] - v[0] - v[2] - v[4] - v[6]) / 4;
    const gy = (v[2] + v[3] + v[6] + v[7] - v[0] - v[1] - v[4] - v[5]) / 4;
    const gz = (v[4] + v[5] + v[6] + v[7] - v[0] - v[1] - v[2] - v[3]) / 4;
    out.set([mean - (gx + gy + gz) / 2, gx, gy, gz], b * 4);
  }
  return out;
}

/** An eye that looks at `to` from `away`, turned `turn` about the upright and `tip` over it (radians): it never leans. */
export function eyeAt(to: readonly [number, number, number], away: number, turn: number, tip: number, lens: number): Eye {
  const [ct, st, cp, sp] = [Math.cos(turn), Math.sin(turn), Math.cos(tip), Math.sin(tip)];
  const ahead = [st * cp, sp, ct * cp] as const;
  return { at: [to[0] - ahead[0] * away, to[1] - ahead[1] * away, to[2] - ahead[2] * away], ahead, right: [ct, 0, -st], down: [-st * sp, cp, -ct * sp], lens };
}
