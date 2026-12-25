/**
 * NEBULAE, ROUND YOU: the gas right about you is not kept as a picture, it is looked at anew in each. A third to a half of what is seen from within a cloud lies nearer than a quarter of it, and a kept picture of that is wrong after a hand's breadth (measured: `Temp/nebula-near/shells.cjs`).
 *
 * - THE AIR of a cloud (`airing`, the helper, once for each age): all of it as a block of knots, each with the light its gas gives off or throws back there, in three colours, and its dust. It holds from wherever you look.
 * - A kept sky (`kept.ts`) that is OPEN leaves out a BALL of gas round the place it was looked at from (`march.ts` `BALL_ROUND`), and `layAir` fills just that ball from the air as you see it from where you ARE: a line for every 8 x 8 cells, a few steps through the ball, laid soft between the lines and
 *   scattered by dots. So no gas is ever missing or there twice, and near gas goes by as you move.
 * - GRAINS AND WISPS (`grainsIn`) have places of their own in the cloud, are there only where there is gas, and have its light.
 *
 * PURE: no clock, no browser, no chance; what decides a shape or a colour here hangs on sums and roots alone.
 */
import { newSeen, see, type Eye } from '../../seeing/layers';
import { nothing } from '../../seeing/matter';
import { look, NEARER, newTold, thinly, BALL_ROUND } from './march';
import type { Volume } from './volume';

/** Knots a side of an air, and what each has: red, green, blue, dust, and how much of its light is thrown on the way it was going. */
export const KNOTS = 96;
const HAS = 5;
export type Air = { readonly n: number; readonly cells: Uint16Array; /** What a whole number of each stands for. */ readonly by: Float32Array; readonly lamps: readonly { readonly x: number; readonly y: number; readonly z: number; readonly power: number }[] };
const WHOLE = 65535;
/** The most dust a knot has (so much that a step or two of it is a wall). */
const MOST = 120;

/** Makes a cloud's air, a row of knots at a time. */
export function* airing(v: Volume, on: readonly boolean[], eye: Eye, n = KNOTS): Generator<void, Pick<Air, 'cells' | 'by'>, void> {
  const raw = new Float32Array(n ** 3 * HAS);
  const most = new Float32Array(HAS);
  const [told, seen, part] = [newTold(), newSeen(), nothing()];
  const step = 2 / (n - 1);
  const how = { near: 1, inside: 1, pixel: step, cell: step, to: step, whole: true as const };
  for (let k = 0; k < n; k += 1) {
    for (let j = 0; j < n; j += 1) {
      for (let i = 0; i < n; i += 1) {
        const [x, y, z] = [i * step - 1, j * step - 1, k * step - 1];
        if (x * x + y * y + z * z > 0.94) continue;
        look(v, on, x - step / 2, y, z, 1, 0, 0, 0.5, told, 1, how);
        if (told.n === 0) continue;
        let [r, g, b, own, all, left] = [0, 0, 0, 0, 0, 1];
        for (let q = told.n - 1; q >= 0; q -= 1) {
          see(told.slab[q], eye, seen);
          r = r * seen.passR + seen.r;
          g = g * seen.passG + seen.g;
          b = b * seen.passB + seen.b;
          left *= seen.passG;
          all += seen.r + seen.g + seen.b;
          Object.assign(part, told.slab[q], { glow: 0 });
          see(part, eye, seen);
          own += seen.r + seen.g + seen.b;
        }
        const o = ((k * n + j) * n + i) * HAS;
        // (As the walk takes it back: `left` is one over 1 + e + e2 / 2, and what a step gives is dimmed by its own dust. No more dust than `MOST`, and then as much less light: how bright a wall is stays the same.)
        const e = Math.sqrt(2 / Math.max(1e-6, left) - 1) - 1;
        const less = Math.min(1, (MOST * step) / Math.max(1e-9, e));
        const by = less / (step * (e > 1e-3 ? (1 - left) / e : 1));
        raw[o] = r * by;
        raw[o + 1] = g * by;
        raw[o + 2] = b * by;
        raw[o + 3] = (e * less) / step;
        raw[o + 4] = all > 0 && thinly[0] > 0 ? (own / all) * (thinly[1] / thinly[0]) : 0;
        for (let c = 0; c < HAS; c += 1) if (raw[o + c] > most[c]) most[c] = raw[o + c];
      }
      yield;
    }
  }
  const cells = new Uint16Array(raw.length);
  const by = most.map((q) => q / WHOLE);
  for (let o = 0; o < raw.length; o += 1) if (raw[o] > 0) cells[o] = Math.round(raw[o] / by[o % HAS]);
  return { cells, by };
}

/* ------------------------------------------------------------------ the page's side */

/** The camera in the cloud's own places. */
type From = { x: number; y: number; z: number; fx: number; fy: number; fz: number; rx: number; ry: number; rz: number; ux: number; uy: number; uz: number; focal: number };
/** Cells from one line to the next, and steps along each. */
const APART = 8;
const STEPS = 14;
const TURNS = 4;
const throws = new Float64Array(TURNS + 1);
/** What each line came to: red, green, blue, and how much is let through. */
let lines = new Float32Array(0);
let across = 0;
/** How light becomes a share of a full ink here, and back: for one eye. */
type Tones = { readonly key: string; readonly to: Float32Array; readonly from: Float32Array };
const MANY = 4096;
const FULL = 12;
let tones: Tones | null = null;
/** `shows`: `kept.ts`'s own, so much light as a share of a full ink. */
export function tonesOf(key: string, shows: (light: number) => number): Tones {
  if (tones !== null && tones.key === key) return tones;
  const to = Float32Array.from({ length: MANY + 1 }, (_, n) => shows((n / MANY) * FULL));
  const from = new Float32Array(256);
  for (let q = 0, n = 0; q < 256; q += 1) {
    while (n < MANY && to[n] < q / 255) n += 1;
    // (What is on the screen came from this much light, as a share of 255 of it.)
    from[q] = q === 0 ? 0 : ((n / MANY) * FULL) / q;
  }
  return (tones = { key, to, from });
}

/** Walks through the ball round (bx, by, bz) along a line for every `APART` cells: what it gives and lets through, seen from the camera. `other`: the next age's air, `part` of the lines already its. */
function walk(air: Air, other: Air | null, part: number, much: number, close: number, w: number, h: number, c: From, bx: number, by: number, bz: number): void {
  across = Math.ceil(w / APART) + 1;
  const down = Math.ceil(h / APART) + 1;
  if (lines.length < (across * (down + 1) + 2) * 4) lines = new Float32Array((across * (down + 1) + 2) * 4);
  const { n } = air;
  const [row, page, last, wide] = [n * HAS, n * n * HAS, n - 1.001, (n - 1) / 2];
  const near2 = close * close;
  const r2 = BALL_ROUND.to * BALL_ROUND.to;
  const [ox, oy, oz] = [c.x - bx, c.y - by, c.z - bz];
  const inner = ox * ox + oy * oy + oz * oz - r2;
  const g = NEARER.forward;
  const span = 1 / (BALL_ROUND.to - BALL_ROUND.from);
  for (let j = 0, o = 0; j < down; j += 1) {
    for (let i = 0; i < across; i += 1, o += 4) {
      const a = (i * APART - w / 2) / c.focal;
      const b = (h / 2 - j * APART) / c.focal;
      const q = 1 / Math.sqrt(1 + a * a + b * b);
      const dx = (c.fx + c.rx * a + c.ux * b) * q;
      const dy = (c.fy + c.ry * a + c.uy * b) * q;
      const dz = (c.fz + c.rz * a + c.uz * b) * q;
      lines[o] = lines[o + 1] = lines[o + 2] = 0;
      lines[o + 3] = 1;
      const mid = -(ox * dx + oy * dy + oz * dz);
      const root = mid * mid - inner;
      if (root <= 0) continue;
      const half = Math.sqrt(root);
      const first = mid - half > 0 ? mid - half : 0;
      const long = mid + half - first;
      if (long <= 0) continue;
      const mine = other !== null && ((i * 7 + j * 11) & 15) < part * 16 ? other : air;
      const { cells, by: unit, lamps } = mine;
      const u0 = unit[0];
      const u1 = unit[1];
      const u2 = unit[2];
      const u3 = unit[3];
      const u4 = unit[4];
      // (How strongly the haze throws on toward the eye along this line: worked out at `TURNS` places of it, and evenly between.)
      for (let turn = 0; turn < TURNS; turn += 1) {
        const s = first + (long * (turn + 0.35)) / TURNS;
        const x = c.x + dx * s;
        const y = c.y + dy * s;
        const z = c.z + dz * s;
        let sum = 0;
        let weight = 1e-9;
        for (let k = 0; k < lamps.length; k += 1) {
          const l = lamps[k];
          const p = l.x - x;
          const r = l.y - y;
          const t = l.z - z;
          const far = p * p + r * r + t * t + 1e-6;
          const own = l.power / (far + 0.06);
          const under = 1 + g * g - (2 * g * (p * dx + r * dy + t * dz)) / Math.sqrt(far);
          sum += (own * (1 - g * g)) / (under * Math.sqrt(under));
          weight += own;
        }
        throws[turn] = sum / weight;
      }
      throws[TURNS] = throws[TURNS - 1];
      let red = 0;
      let green = 0;
      let blue = 0;
      let pass = 1;
      let was = 0;
      for (let k = 1; k <= STEPS; k += 1) {
        // (Short steps before the eye, longer ones farther on.)
        const share = k / STEPS;
        const to = share * (0.4 + 0.6 * share);
        const s = first + long * (was + to) * 0.5;
        const ds = long * (to - was);
        let along = (was + to) * 0.5 * TURNS - 0.35;
        along = along < 0 ? 0 : along;
        const t0 = throws[along | 0];
        const t1 = throws[(along | 0) + 1];
        along -= along | 0;
        was = to;
        const px = c.x + dx * s;
        const py = c.y + dy * s;
        const pz = c.z + dz * s;
        const from = Math.sqrt((px - bx) * (px - bx) + (py - by) * (py - by) + (pz - bz) * (pz - bz));
        let edge = (BALL_ROUND.to - from) * span;
        edge = edge <= 0 ? 0 : edge >= 1 ? 1 : edge * edge * (3 - 2 * edge);
        if (edge <= 0) continue;
        let x = (px + 1) * wide;
        let y = (py + 1) * wide;
        let z = (pz + 1) * wide;
        if (x < 0 || y < 0 || z < 0 || x > last || y > last || z > last) continue;
        const ix = x | 0;
        const iy = y | 0;
        const iz = z | 0;
        x -= ix;
        y -= iy;
        z -= iz;
        const p = iz * page + iy * row + ix * HAS;
        const w1 = (1 - x) * (1 - y);
        const w2 = x * (1 - y);
        const w3 = (1 - x) * y;
        const w4 = x * y;
        const v = 1 - z;
        const p2 = p + page;
        const stops = ((cells[p + 3] * w1 + cells[p + 8] * w2 + cells[p + row + 3] * w3 + cells[p + row + 8] * w4) * v + (cells[p2 + 3] * w1 + cells[p2 + 8] * w2 + cells[p2 + row + 3] * w3 + cells[p2 + row + 8] * w4) * z) * u3;
        const counts = ((s * s) / (s * s + near2)) * ds * edge * much;
        const thrown = ((cells[p + 4] * w1 + cells[p + 9] * w2 + cells[p + row + 4] * w3 + cells[p + row + 9] * w4) * v + (cells[p2 + 4] * w1 + cells[p2 + 9] * w2 + cells[p2 + row + 4] * w3 + cells[p2 + row + 9] * w4) * z) * u4;
        const e = stops * counts;
        const lets = 1 / (1 + e + e * e * 0.5);
        // (What a step gives is dimmed by its own dust: of a wall only its skin is seen.)
        const by_ = pass * counts * (1 + thrown * (t0 + (t1 - t0) * along - 1)) * (e > 1e-3 ? (1 - lets) / e : 1);
        red += ((cells[p] * w1 + cells[p + 5] * w2 + cells[p + row] * w3 + cells[p + row + 5] * w4) * v + (cells[p2] * w1 + cells[p2 + 5] * w2 + cells[p2 + row] * w3 + cells[p2 + row + 5] * w4) * z) * u0 * by_;
        green += ((cells[p + 1] * w1 + cells[p + 6] * w2 + cells[p + row + 1] * w3 + cells[p + row + 6] * w4) * v + (cells[p2 + 1] * w1 + cells[p2 + 6] * w2 + cells[p2 + row + 1] * w3 + cells[p2 + row + 6] * w4) * z) * u1 * by_;
        blue += ((cells[p + 2] * w1 + cells[p + 7] * w2 + cells[p + row + 2] * w3 + cells[p + row + 7] * w4) * v + (cells[p2 + 2] * w1 + cells[p2 + 7] * w2 + cells[p2 + row + 2] * w3 + cells[p2 + row + 7] * w4) * z) * u2 * by_;
        pass *= lets;
        if (pass < 0.01) break;
      }
      lines[o] = red;
      lines[o + 1] = green;
      lines[o + 2] = blue;
      lines[o + 3] = pass;
    }
  }
}

/** An open sky's ball: whose air, round where (the cloud's own places), how much of it (`march.ts` `insideAt` there), and the next age's. */
export type Ball = { readonly air: Air; readonly other: Air | null; readonly part: number; readonly x: number; readonly y: number; readonly z: number; readonly much: number };
export type AirLaid = { readonly tones: Tones; readonly ground: number; readonly light: number; readonly hides: number; /** Which cells (their own of `scatter`, 0 to 256). */ readonly least: number; readonly most: number; readonly big: 0 | 1; readonly levels: number; /** 64 by 64 numbers from 0 to 255, no two alike side by side (`kept.ts` `WHICH`). */ readonly scatter: Uint8Array; readonly veil: number; readonly reds: number };
/**
 * The ball's gas over a kept sky, both still light and no ink (`stack`: three times eight bits and what is hidden behind it, as `kept.ts` stacks its depths), made into the page's tones on `sheet`, on every `every`th row from `first` on. `ball` null: the sky alone.
 */
export function layAir(sheet: Int32Array, stack: Int32Array, w: number, h: number, c: From, ball: Ball | null, first: number, every: number, how: AirLaid): void {
  const { ground, big, light, levels, scatter, veil, reds, least, most: end_ } = how;
  if (ball !== null) walk(ball.air, ball.other, ball.part, ball.much, closeAt(ball.much), w, h, c, ball.x, ball.y, ball.z);
  const airy = ball !== null;
  const { to, from } = how.tones;
  const pageR = ground & 255;
  const pageG = (ground >>> 8) & 255;
  const pageB = (ground >>> 16) & 255;
  const wide = across * 4;
  const unit = MANY / FULL;
  const one = 1 / APART;
  const far = lines;
  const hides = how.hides;
  const both = veil | reds;
  for (let j = first; j < h; j += every) {
    const y = (j / APART) | 0;
    const f = (j - y * APART) * one;
    const noise = ((j >> big) & 63) << 6;
    let at = j * w;
    for (let i0 = 0, k = y * wide; i0 < w; i0 += APART, k += 4) {
      let r = 0;
      let g = 0;
      let b = 0;
      let p = 1;
      let dr = 0;
      let dg = 0;
      let db = 0;
      let dp = 0;
      if (airy) {
        const m = k + wide;
        r = far[k] + (far[m] - far[k]) * f;
        g = far[k + 1] + (far[m + 1] - far[k + 1]) * f;
        b = far[k + 2] + (far[m + 2] - far[k + 2]) * f;
        p = far[k + 3] + (far[m + 3] - far[k + 3]) * f;
        dr = (far[k + 4] + (far[m + 4] - far[k + 4]) * f - r) * one;
        dg = (far[k + 5] + (far[m + 5] - far[k + 5]) * f - g) * one;
        db = (far[k + 6] + (far[m + 6] - far[k + 6]) * f - b) * one;
        dp = (far[k + 7] + (far[m + 7] - far[k + 7]) * f - p) * one;
      }
      const end = i0 + APART < w ? i0 + APART : w;
      for (let i = i0; i < end; i += 1, at += 1, r += dr, g += dg, b += db, p += dp) {
        const luck = scatter[noise + ((i >> big) & 63)];
        if (luck < least || luck >= end_) continue;
        const kept = stack[at];
        let x = r;
        let y2 = g;
        let z = b;
        const q0 = kept & 255;
        const q1 = (kept >>> 8) & 255;
        const q2 = (kept >>> 16) & 255;
        const top = q0 > q1 ? (q0 > q2 ? q0 : q2) : q1 > q2 ? q1 : q2;
        if (top > 0) {
          // (Dust takes the blue out of what comes through it, and leaves the red.)
          const back = from[top] * p;
          const gone = 0.3 * (1 - p);
          x += q0 * back * (1 + gone);
          y2 += q1 * back;
          z += q2 * back * (1 - gone);
        }
        const most = x > y2 ? (x > z ? x : z) : y2 > z ? y2 : z;
        const n = (most * unit) | 0;
        const level = most <= 0 ? 0 : (to[n > MANY ? MANY : n] * levels + luck / 256) | 0;
        const left = p * (1 - (kept >>> 24) / 255);
        const stops = (1 - left) * hides * 255;
        const marks = (luck < stops ? veil : 0) | (luck < 2 * stops ? reds : 0);
        const was = sheet[at];
        if (level <= 0 && stops < 2) continue;
        let a0 = pageR;
        let a1 = pageG;
        let a2 = pageB;
        if (level > 0) {
          const share = (level < levels ? level : levels) / levels;
          const by = (255 * share) / most;
          const rest = 1 - share;
          const e0 = pageR * rest + x * by - pageR;
          const e1 = pageG * rest + y2 * by - pageG;
          const e2 = pageB * rest + z * by - pageB;
          a0 += e0 > 0 ? e0 * light : 0;
          a1 += e1 > 0 ? e1 * light : 0;
          a2 += e2 > 0 ? e2 * light : 0;
        }
        if ((was & 0xffffff) !== 0) {
          // (Another cloud behind it.)
          const keeps = 1 - stops / 255;
          a0 += ((was & 255) - pageR) * keeps;
          a1 += (((was >>> 8) & 255) - pageG) * keeps;
          a2 += (((was >>> 16) & 255) - pageB) * keeps;
          a0 = a0 < 0 ? 0 : a0 > 255 ? 255 : a0;
          a1 = a1 < 0 ? 0 : a1 > 255 ? 255 : a1;
          a2 = a2 < 0 ? 0 : a2 > 255 ? 255 : a2;
        } else if (level <= 0) {
          sheet[at] = (was & both) | marks;
          continue;
        }
        sheet[at] = (a0 | 0) | ((a1 | 0) << 8) | ((a2 | 0) << 16) | (was & both) | marks;
      }
    }
  }
}
/** From where on near gas counts for one so deep in it (`march.ts` `NEAR` far out, `NEARER.close` all the way in). */
const closeAt = (much: number): number => 0.62 + (NEARER.close - 0.62) * much;
/** How much of what is behind the ball last walked through comes through it at a place of the screen (1: all). */
export function throughAir(w: number, h: number, sx: number, sy: number): number {
  if (lines.length === 0 || sx < 0 || sy < 0 || sx >= w || sy >= h) return 1;
  return lines[(Math.round(sy / APART) * across + Math.round(sx / APART)) * 4 + 3];
}

/* ------------------------------------------------------------------ grains and wisps */

const hash = (a: number, b: number, c: number, k: number): number => {
  let q = (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647) + Math.imul(k, 1274126177)) | 0;
  q = Math.imul(q ^ (q >>> 13), 1274126177);
  return ((q ^ (q >>> 16)) >>> 0) / 4294967296;
};
/** The cloud is parted in cubes so wide (its own sizes), and in `share` of them hangs one; seen up to so many cubes off; of all, so many are wisps, of no more than so many dots each. */
const GRAINS = { wide: 0.03, share: 0.4, far: 12, wisps: 0.4, dots: 130 };
const smooth = (a: number, b: number, x: number): number => {
  const t = x <= a ? 0 : x >= b ? 1 : (x - a) / (b - a);
  return t * t * (3 - 2 * t);
};
/** The grains and wisps near one who stands in a cloud, drawn into the picture itself: light added to what is there. Each fades in and out as it comes and goes. `much`: how far inside; `light`: how bright the cloud is laid. */
export function grainsIn(pixels: Uint32Array, w: number, h: number, c: From, air: Air, much: number, light: number, ground: number): number {
  const { n, cells, by } = air;
  const { wide, share, far, wisps } = GRAINS;
  const [ci, cj, ck] = [Math.floor(c.x / wide), Math.floor(c.y / wide), Math.floor(c.z / wide)];
  const reach = wide * far;
  let count = 0;
  const add = (x: number, y: number, r: number, g: number, b: number): void => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const at = y * w + x;
    const was = (pixels[at] & 0xffffff) === 0 ? ground : pixels[at];
    const [p, q, s] = [(was & 255) + r, ((was >>> 8) & 255) + g, ((was >>> 16) & 255) + b];
    pixels[at] = (0xff000000 | (p > 255 ? 255 : p) | ((q > 255 ? 255 : q) << 8) | ((s > 255 ? 255 : s) << 16)) >>> 0;
  };
  const [half, up] = [w / 2 / c.focal, h / 2 / c.focal];
  for (let k = -far; k <= far; k += 1) for (let j = -far; j <= far; j += 1) for (let i = -far; i <= far; i += 1) {
    // (Its cube is behind you, or beside the screen: next.)
    const [qx, qy, qz] = [(ci + i + 0.5) * wide - c.x, (cj + j + 0.5) * wide - c.y, (ck + k + 0.5) * wide - c.z];
    const ahead = qx * c.fx + qy * c.fy + qz * c.fz;
    if (ahead < -0.02 || Math.abs(qx * c.rx + qy * c.ry + qz * c.rz) > (ahead + 0.03) * half + 0.05 || Math.abs(qx * c.ux + qy * c.uy + qz * c.uz) > (ahead + 0.03) * up + 0.05) continue;
    const [a, b, d] = [ci + i, cj + j, ck + k];
    if (hash(a, b, d, 1) > share) continue;
    const [x, y, z] = [(a + hash(a, b, d, 2)) * wide, (b + hash(a, b, d, 3)) * wide, (d + hash(a, b, d, 4)) * wide];
    const [px, py, pz] = [x - c.x, y - c.y, z - c.z];
    const deep = px * c.fx + py * c.fy + pz * c.fz;
    const off = Math.sqrt(px * px + py * py + pz * pz);
    if (deep < 0.006 || off > reach) continue;
    const [gx, gy, gz] = [Math.round(((x + 1) * (n - 1)) / 2), Math.round(((y + 1) * (n - 1)) / 2), Math.round(((z + 1) * (n - 1)) / 2)];
    if (gx < 0 || gy < 0 || gz < 0 || gx >= n || gy >= n || gz >= n) continue;
    const o = ((gz * n + gy) * n + gx) * HAS;
    const [r, g, bl] = [cells[o] * by[0], cells[o + 1] * by[1], cells[o + 2] * by[2]];
    const most = Math.max(r, g, bl) * 0.0035;
    if (most < 0.0006) continue;
    // (Each comes in by itself as it draws near, and is dimmed by the dust before it.)
    const own = hash(a, b, d, 6);
    const shown = much * smooth(0.006, 0.03, deep) * (1 - smooth(reach * (0.45 + 0.35 * own), reach, off)) / (1 + cells[o + 3] * by[3] * off * 0.6);
    const bright = ((26 + 130 * Math.min(1, Math.sqrt(most) * 3.2)) * shown * light) / Math.max(r, g, bl);
    if (bright * Math.max(r, g, bl) < 5) continue;
    count += 1;
    const [sx, sy] = [w / 2 + ((px * c.rx + py * c.ry + pz * c.rz) / deep) * c.focal, h / 2 - ((px * c.ux + py * c.uy + pz * c.uz) / deep) * c.focal];
    if (hash(a, b, d, 5) >= wisps) {
      const two = off < 0.05 ? 2 : 1;
      for (let q = 0; q < two; q += 1) for (let s = 0; s < two; s += 1) add(Math.round(sx) + q, Math.round(sy) + s, (r * bright) | 0, (g * bright) | 0, (bl * bright) | 0);
      continue;
    }
    // (A wisp: a streamer of thin gas, dense along its middle and thinning to nothing on every side: dots, no line.)
    let [vx, vy, vz] = [hash(a, b, d, 7) - 0.5, hash(a, b, d, 8) - 0.5, hash(a, b, d, 9) - 0.5];
    const unit = 1 / Math.sqrt(vx * vx + vy * vy + vz * vz + 1e-9);
    [vx, vy, vz] = [vx * unit, vy * unit, vz * unit];
    const flat = 1 / Math.sqrt(vx * vx + vy * vy + 0.09);
    const [mx, my, mz] = [vy * flat, -vx * flat, 0.3 * flat];
    const [long, broad, bow] = [0.03 + 0.05 * hash(a, b, d, 10), 0.0022 + 0.004 * hash(a, b, d, 14), hash(a, b, d, 11) - 0.5];
    const steps = Math.min(GRAINS.dots, Math.max(6, Math.round((long / deep) * c.focal * (broad / deep) * c.focal * 0.16)));
    const dim = bright * 0.42;
    for (let q = 0; q < steps; q += 1) {
      const e = hash(a + q, b, d, 15) - 0.5;
      if (hash(a + q, b, d, 12) > (1 - 4 * e * e) * 0.95) continue;
      const [r1, r2] = [(hash(a, b + q, d, 16) + hash(a, b, d + q, 17) - 1) * broad * 1.6 + (e * e - 0.08) * 1.6 * bow * long, (hash(a + q, b, d + q, 19) + hash(a, b + q, d + q, 20) - 1) * broad * 1.6];
      const [ex, ey, ez] = [px + vx * e * long + mx * r1 + (my * vz - mz * vy) * r2, py + vy * e * long + my * r1 + (mz * vx - mx * vz) * r2, pz + vz * e * long + mz * r1 + (mx * vy - my * vx) * r2];
      const depth = ex * c.fx + ey * c.fy + ez * c.fz;
      if (depth < 0.004) continue;
      add(Math.round(w / 2 + ((ex * c.rx + ey * c.ry + ez * c.rz) / depth) * c.focal), Math.round(h / 2 - ((ex * c.ux + ey * c.uy + ez * c.uz) / depth) * c.focal), (r * dim) | 0, (g * dim) | 0, (bl * dim) | 0);
    }
  }
  return count;
}
