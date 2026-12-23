/**
 * LIVING GROUND (Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures and biology and ecosytems"): the bench's fourteenth look,
 * for stills only, never for `main` as it is. The land here is not made in this file: `Temp/living-ground/` runs the causes (rain, ice, wind, salt, coral,
 * thirst, fire) over one piece of a real world and hands it in as LIVE: heights, what covers them, water and lines. This draws it as PAPER LAND does: level
 * sheets with cut edges. A cover is a thin sheet of its own lying on the land: flat, with an edge, never a heap and never a plant.
 */
import { mix, pixel, shade } from '../../engine';
import { BIOMES } from './biome';
import { P, S, smooth, tone, type Cell, type Look } from './ground-style';
import { shareAt } from './hue';

/** A field of a flat piece at every fineness; or, on a round world, a way of asking for it at a place on the ball, as fine as `wide` (radians). */
type Ask = (q: ArrayLike<number>, wide: number) => number;
type Mips = { N: number; g: Float32Array }[] | Ask;
/** An ink: a kind of ground at a tone, `white` toward white, `with` another kind's ink by a share. */
export type LiveInk = { kind: number; v: number; white?: number; with?: [number, number, number]; dark?: number; own?: boolean };
export type Live = {
  N: number;
  /** Half its width (the tangent of it), its middle, its right and its ahead on the world. */
  half: number;
  c: number[];
  e: number[];
  n: number[];
  h: Mips;
  slope: Mips;
  /** Water: how much of a place is under it, how deep. */
  wet: Mips;
  deep: Mips;
  inks: (LiveInk & { up: number; m: Mips | null })[];
  /** Lines: rivers or cracks, one field for each size of line; `from` the cells' width (in samples) from which only that size and over is drawn. */
  /** A whole round world and not a flat piece: places are places on the ball, lengths are radians. `cover` which ink. */
  round?: { cover: Ask };
  lines: { fields: (Float32Array | Ask)[]; from: number[]; ink: LiveInk; dip: number; least: number; until?: number }[];
  water: { shallow: LiveInk; deep: LiveInk; step: number };
  sheet: number;
  /** The height at which paper is palest. */
  high: number;
  /** How steep the light comes in (its climb, heights a radian over `tall`). */
  rake: number;
  /** How strongly a sheet's lip is marked (0 to 1). */
  rim: number;
  /** Sheets give way to plain sides where they would stand closer than this many cells. */
  apart: number;
  /** Beds of rock, bottom up, shown on cut sides only: [top height, ink]. */
  beds?: { top: number; ink: LiveInk }[];
  /** Loose sand: no sheets, but folds: a lit side, a side in shade, and a clean crest between. */
  sand?: boolean;
  /** Over this height bare peaks stand as folds too. */
  crag?: number;
};
export const LIVE: { now: Live | null; outside: Look | null } = { now: null, outside: null };

const white = pixel(255, 255, 255);
const cool = (c: number, by: number): number => mix(shade(c, 1 - by * 0.62), pixel(34, 30, 92), by * 0.3);

/** Where a place lies in the piece (samples), or not. */
const AT = { x: 0, y: 0 };
const BASE = new Float64Array(3);
const SIDE = new Float64Array(3);
function locate(L: Live, q: ArrayLike<number>): boolean {
  if (L.round !== undefined) {
    BASE.set(q as Float64Array);
    AT.x = 0;
    AT.y = 0;
    return true;
  }
  const d = q[0] * L.c[0] + q[1] * L.c[1] + q[2] * L.c[2];
  if (d < 0.5) return false;
  const u = (q[0] * L.e[0] + q[1] * L.e[1] + q[2] * L.e[2]) / d / L.half;
  const v = (q[0] * L.n[0] + q[1] * L.n[1] + q[2] * L.n[2]) / d / L.half;
  if (u <= -1 || u >= 1 || v <= -1 || v >= 1) return false;
  AT.x = ((u + 1) / 2) * (L.N - 1);
  AT.y = ((v + 1) / 2) * (L.N - 1);
  return true;
}
function one(m: { N: number; g: Float32Array }, N: number, x: number, y: number): number {
  const f = (m.N - 1) / (N - 1);
  const a = Math.min(m.N - 1.001, Math.max(0, x * f));
  const b = Math.min(m.N - 1.001, Math.max(0, y * f));
  const i = a | 0;
  const j = b | 0;
  let u = a - i;
  let v = b - j;
  u = u * 0.5 + u * u * (3 - 2 * u) * 0.5;
  v = v * 0.5 + v * v * (3 - 2 * v) * 0.5;
  const k = j * m.N + i;
  const { g } = m;
  return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + m.N] * (1 - u) + g[k + m.N + 1] * u) * v;
}
/** A field at a place, as fine as `wide` samples. */
function at(m: Mips, N: number, x: number, y: number, wide: number): number {
  if (typeof m === 'function') {
    if (x === 0 && y === 0) return m(BASE, wide);
    const L = LIVE.now as Live;
    let l = 0;
    for (let k = 0; k < 3; k += 1) {
      SIDE[k] = BASE[k] + L.e[k] * x + L.n[k] * y;
      l += SIDE[k] * SIDE[k];
    }
    l = Math.sqrt(l);
    for (let k = 0; k < 3; k += 1) SIDE[k] /= l;
    return m(SIDE, wide);
  }
  const l = Math.min(m.length - 1.001, Math.max(0, Math.log2(Math.max(1, wide))));
  const i = l | 0;
  const f = l - i;
  const a = one(m[i], N, x, y);
  return f < 0.02 ? a : a + (one(m[i + 1], N, x, y) - a) * f;
}

/** How much the slant of the view squeezes a line lying on the ground there: it is widened by that, or it breaks into dots as it runs across. */
let squeeze = 1;
function slant(q: ArrayLike<number>): void {
  const x = P.C[0] - q[0];
  const y = P.C[1] - q[1];
  const z = P.C[2] - q[2];
  const l = Math.hypot(x, y, z);
  squeeze = l < 1e-9 ? 1 : Math.min(3.2, Math.max(1, (0.62 * l) / Math.max(1e-9, x * q[0] + y * q[1] + z * q[2])));
}
/** What `sheetAt` found. */
const G = { top: 0, step: 0, over: 0, n: 0, plain: 0, line: -1, wet: 0, land: 0, slope: 0 };
function sheetAt(L: Live, x: number, y: number, cell: number, fp: number): number {
  // (Where the view lies flat, a cell covers far more ground one way than the other: the land is read as much coarser, and its sheets join as much sooner.)
  const flat = 0.45 + 0.55 * squeeze;
  const wide = cell * 1.5 * flat;
  const h = at(L.h, L.N, x, y, wide);
  const slope = at(L.slope, L.N, x, y, cell * 3);
  // How many cells wide a sheet lies here; where that is too few, sheets close two by two, and where even that is too few the side is plain.
  const k = Math.max(0, Math.log2((L.apart * slope * cell * flat) / L.sheet));
  const plain = L.sand === true ? 1 : Math.max(smooth(1.6, 2.8, k), L.crag === undefined ? 0 : smooth(L.crag - 0.05, L.crag + 0.05, h));
  const o = Math.min(3, k | 0);
  const closing = smooth(0.25, 0.95, Math.min(1, k - o));
  const step = L.sheet * 2 ** o;
  const f = Math.max(0, h) / step;
  const n = Math.floor(f);
  let top = (n % 2 === 1 ? n - closing : n) * step;
  // (The step up is taken in a sliver of a sheet: a wall, and not a slope.)
  const r = f - n;
  if (r > 0.955) top += ((n % 2 === 1 ? 1 + closing : 1 - closing) * step * (r - 0.955)) / 0.045;
  if (plain > 0) top += (Math.max(0, h) - top) * plain;
  G.land = h;
  G.step = step;
  G.over = r;
  G.n = n;
  G.plain = plain;
  G.slope = slope;
  G.line = -1;
  G.wet = 0;
  const cut = Math.min(L.sheet * 0.6, (2.2 * fp) / S.tall);
  if (at(L.wet, L.N, x, y, cell) > 0.5) {
    G.wet = 1;
    top = Math.min(top, n * step) - cut;
  } else {
    for (let m = 0; m < L.lines.length; m += 1) {
      const line = L.lines[m];
      if (line.until !== undefined && cell > line.until) continue;
      let k0 = 0;
      while (k0 + 1 < line.fields.length && cell > line.from[k0 + 1]) k0 += 1;
      const lf = line.fields[k0];
      if ((typeof lf === 'function' ? at(lf, L.N, x, y, cell) : one({ N: L.N, g: lf }, L.N, x, y)) > -Math.max(0, cell * line.least * squeeze)) {
        G.line = m;
        top -= cut * line.dip;
        break;
      }
    }
  }
  G.top = top;
  return top;
}
/** Which ink covers a place: the one that has most of it. */
function coverAt(L: Live, x: number, y: number, cell: number): number {
  if (L.round !== undefined) return at(L.round.cover, 0, x, y, cell);
  let best = 0;
  let most = 0.5;
  for (let m = 1; m < L.inks.length; m += 1) {
    const v = at(L.inks[m].m as Mips, L.N, x, y, cell);
    if (v > most) {
      most = v;
      best = m;
    }
  }
  if (best > 0) return best;
  // (Where none has half: the most of them all, bare ground among them.)
  let sum = 0;
  most = 0;
  for (let m = 1; m < L.inks.length; m += 1) {
    const v = at(L.inks[m].m as Mips, L.N, x, y, cell);
    sum += v;
    if (v > most) {
      most = v;
      best = m;
    }
  }
  return most > 1 - sum ? best : 0;
}

const shape = (q: Float64Array, fp: number): number => {
  const L = LIVE.now;
  if (L === null || !locate(L, q)) {
    const out = (LIVE.outside as Look).shape as (q: Float64Array, fp: number) => number;
    // (The world outside a piece is only its frame: read broad, so that no crumb of it draws the eye.)
    return L === null ? out(q, fp) : out(q, fp * 3);
  }
  const cell = L.round !== undefined ? fp : (fp / (2 * L.half)) * (L.N - 1);
  const { x, y } = AT;
  slant(q);
  let top = sheetAt(L, x, y, cell, fp);
  if (G.wet === 0 && G.line < 0) {
    const c = coverAt(L, x, y, cell);
    const { up } = L.inks[c];
    // (Seen as a thing with an edge once that edge is over a cell tall.)
    if (up > 0) top += up * smooth(0.5, 1.4, (up * S.tall) / fp);
  }
  return top;
};

function inkOf(i: LiveInk, v: number, hue: boolean): number {
  // (`own`: what is the same on every world, whatever its air dyes the rest: salt, snow, brine.)
  const of = (kind: number, t: number): number => tone(hue && i.own !== true ? kind + BIOMES : kind, t);
  let ink = of(i.kind, i.v + v);
  if (i.with !== undefined) ink = mix(ink, of(i.with[0], i.with[1] + v), i.with[2]);
  if (i.white !== undefined && i.white > 0) ink = mix(ink, white, i.white);
  return i.dark === undefined ? ink : shade(ink, i.dark);
}

const W = new Float64Array(3);
const LX = new Float64Array(2);
export const living: Look = {
  name: 'LIVING GROUND',
  law: 'WHAT HAPPENED THERE',
  tall: 1.5,
  low: 0.5,
  long: 1,
  haze: 0.8,
  shape,
  clean: true,
  under: (q, fp) => {
    const L = LIVE.now;
    return L !== null && typeof L.h === 'function' ? L.h(q, fp) : null;
  },
  ink: (c: Cell): number => {
    const L = LIVE.now;
    if (L === null || !locate(L, c.q)) return (LIVE.outside as Look).ink(c);
    const { x, y } = AT;
    const cell = L.round !== undefined ? c.fp : (c.fp / (2 * L.half)) * (L.N - 1);
    const q = c.q;
    if (L.round !== undefined) {
      // (East and ahead at the place itself.)
      const l = Math.sqrt(q[0] * q[0] + q[2] * q[2]) || 1;
      L.e = [q[2] / l, 0, -q[0] / l];
      L.n = [q[1] * L.e[2], q[2] * L.e[0] - q[0] * L.e[2], -q[1] * L.e[0]];
    }
    slant(q);
    // The sun's way along the ground here, in the piece's own right and ahead.
    const flat = Math.sqrt(Math.max(1e-6, 1 - c.mu * c.mu));
    const s1 = (S.sun[0] - c.mu * q[0]) / flat;
    const s2 = (S.sun[1] - c.mu * q[1]) / flat;
    const s3 = (S.sun[2] - c.mu * q[2]) / flat;
    LX[0] = s1 * L.e[0] + s2 * L.e[1] + s3 * L.e[2];
    LX[1] = s1 * L.n[0] + s2 * L.n[1] + s3 * L.n[2];
    // The lie of the land, read wide, so that a wall is lit or dark along its whole length and not cell by cell.
    const w = Math.max(L.round !== undefined ? 0 : 1.5, cell * 3 * Math.min(4, Math.max(1, (c.fpv / c.fp) * 0.45)));
    const gx = (at(L.h, L.N, x + w, y, w) - at(L.h, L.N, x - w, y, w)) / (2 * w);
    const gy = (at(L.h, L.N, x, y + w, w) - at(L.h, L.N, x, y - w, w)) / (2 * w);
    const gl = Math.hypot(gx, gy);
    let face = gl < 1e-9 ? 0 : -(gx * LX[0] + gy * LX[1]) / gl;
    locate(L, q);
    sheetAt(L, x, y, cell, c.fp);
    const { step, n, plain, line, wet, land, slope } = G;
    const hue = S.graded && shareAt(S.hue, Math.max(0, land), c.mu) > 0.5;
    // The edges about it: which way a wall faces is read over eight points round the place, so that it is one light along its whole length.
    const mine = shape(q, c.fp);
    let low = 0;
    let high = 0;
    let wx = 0;
    let wy = 0;
    const R0 = c.fp * 1.7;
    for (let d = 0; d < 8; d += 1) {
      const ca = Math.cos(d * 0.7853981);
      const sa = Math.sin(d * 0.7853981);
      for (let m = 0; m < 3; m += 1) W[m] = q[m] + (L.e[m] * ca + L.n[m] * sa) * R0;
      const v = shape(W, c.fp) - mine;
      if (v < low) low = v;
      if (v > high) high = v;
      wx -= v * ca;
      wy -= v * sa;
    }
    const wl = Math.hypot(wx, wy);
    const wface = wl < 1e-9 ? 0 : (wx * LX[0] + wy * LX[1]) / wl;
    const least = (0.55 * c.fp) / S.tall;
    const steep = Math.hypot(c.g[0], c.g[1], c.g[2]) * S.tall;
    // (On a sheer face the place itself falls now over it, now under: how high the ray met it says which.)
    const base0 = mine + low;
    const roof0 = mine + high;
    // (Only a face turned to the eye can be seen: one turned away is all behind its own lip.)
    let toEye = 0;
    for (let m = 0; m < 3; m += 1) toEye += (P.C[m] - q[m]) * (L.e[m] * wx + L.n[m] * wy);
    const side = toEye > 0 && high - low > least && steep > 0.3 && (c.met < roof0 - 0.18 * (high - low) || high > -low) && c.met < roof0 - 0.3 * least;
    // Shadows: a walk toward the light over the sheets as they are drawn.
    let dark = side && wl > 0 && (wx * LX[0] + wy * LX[1]) / wl < -0.25;
    if (c.mu > 0.02 && !dark) {
      const own = side ? Math.max(c.met, base0) : mine;
      const ox = side && wl > 0 ? (wx / wl) * c.fp * 1.8 : 0;
      const oy = side && wl > 0 ? (wy / wl) * c.fp * 1.8 : 0;
      const climb = L.rake / S.tall;
      let far = c.fp * 1.5;
      for (let m = 0; m < 26; m += 1) {
        W[0] = q[0] + s1 * far + L.e[0] * ox + L.n[0] * oy;
        W[1] = q[1] + s2 * far + L.e[1] * ox + L.n[1] * oy;
        W[2] = q[2] + s3 * far + L.e[2] * ox + L.n[2] * oy;
        const want = own + far * climb + (c.fp * (L.sand === true ? 2.2 : 0.55)) / S.tall;
        if (want > 1.6) break;
        if (shape(W, Math.max(c.fp, far * 0.05)) > want) {
          dark = true;
          break;
        }
        far *= 1.24;
      }
    }
    locate(L, q);
    slant(q);
    sheetAt(L, x, y, cell, c.fp);
    let ink: number;
    // (Met over the water's own level: this is the bank's face and not the water.)
    const bank = (wet > 0 || line >= 0) && toEye > 0 && c.met > mine + 0.12 * high && high > least;
    if (bank) {
      const base = inkOf(L.inks[coverAt(L, x + (wl > 0 ? (-wx / wl) * cell * 2 : 0), y + (wl > 0 ? (-wy / wl) * cell * 2 : 0), cell)], 0, hue);
      ink = wface > 0.25 ? mix(base, white, 0.4) : wface > -0.25 ? base : shade(base, 0.72);
      return dark ? cool(ink, 0.55) : ink;
    }
    if (wet > 0) {
      const d = Math.min(4, Math.floor(at(L.deep, L.N, x, y, cell * 1.5) / L.water.step));
      ink = mix(inkOf(L.water.shallow, 0, false), inkOf(L.water.deep, 0, false), d / 4);
      return dark ? cool(ink, 0.45) : ink;
    }
    if (line >= 0) {
      ink = inkOf(L.lines[line].ink, 0, false);
      return dark ? cool(ink, 0.45) : ink;
    }
    const cover = L.inks[coverAt(L, x, y, cell)];
    const up = Math.min(1, Math.max(0, (n * step) / L.high));
    const pale = (v: number): number => {
      const i = inkOf(cover, v + 1.1 * (up - 0.4), hue);
      return mix(i, white, 0.22 * up * up);
    };
    ink = pale(0);
    if (n % 2 === 1 && plain < 0.5) ink = shade(ink, 0.945);
    // A plain side (too steep for sheets to be told apart): three flat lights, by which way it lies.
    if (plain > 0.5) {
      const tilt = Math.min(1, slope * (L.sand === true ? 150 : 60));
      const l = face * tilt;
      const bed = L.beds?.find((b) => land < b.top);
      const base = bed === undefined ? ink : inkOf(bed.ink, 0, hue);
      ink = l > 0.42 ? mix(base, white, 0.42) : l > 0.02 ? mix(base, white, 0.16) : l > -0.4 ? shade(base, 0.82) : shade(base, 0.6);
      return dark ? cool(ink, 0.5) : ink;
    }
    const edge = 0.35 * Math.min(step, L.sheet) * (plain > 0.2 ? 9 : 1);
    if (side && high - low > least) {
      const bed = L.beds?.find((b) => c.met < b.top);
      const base = bed === undefined ? ink : inkOf(bed.ink, 0, hue);
      // (The light turns with the wall in six steps: no lit wall ends square.)
      const turn = Math.round(smooth(-0.35, 0.75, wface) * 5) / 5;
      ink = turn > 0.3 ? mix(base, white, 0.62 * (turn - 0.2)) : shade(base, 0.72 + turn * 1.1);
    } else if (-low > Math.min(edge, 0.02) && -low > high && L.rim > 0) {
      // The lip of a sheet or a cover: pale toward the light, darker away from it.
      ink = wface > -0.1 ? mix(ink, white, 0.34 * L.rim) : shade(ink, 1 - 0.2 * L.rim);
    }
    return dark ? cool(ink, 0.55) : ink;
  },
};
// (The bench loads the looks by their list alone: this is how it hands a piece in.)
Object.assign(living, { live: LIVE });
