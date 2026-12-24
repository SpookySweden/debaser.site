/**
 * GROUND STYLES (Luke, 2026-12-23, of the readable ground: "the terrain is geting mroe cohesive, but in the messiness of before your brain could render
 * more detail, to compensate for that loss, take some more referance from pa titans ... or put a thinker session on generating me a bunch of different
 * styles until we find the ideal one"). A bench of finishes to look at side by side, OFF (`STYLE.n` 0: not one cell is touched).
 *
 * This file is the bench: over the picture globe.ts has drawn, it draws the ground again, every cell its own ray, off the very same tiles (heights,
 * rivers, kinds of ground). ground-looks.ts holds the looks: each may shape the heights and gives each cell its ink. It is slow (seconds a picture):
 * for stills and the flicker meter, never for the site as it is. What each would cost built for real is in its DESIGN.md, not here.
 */
import { mix, pixel, shade } from '../../engine';
import { BIOME, BIOMES, isSea } from './biome';
import { hueOf, shareAt, type Hue } from './hue';
import { TONES } from './palette';
import { RELIEF, type World } from './planet';
import { FA, MOST_LEVEL, TILE, bakeSome, faceOf, finest, type Tile, type WorldTiles } from './tiles';

/** Which look the ground is drawn in: 0 none (the ground as globe.ts has it), 1 on by number (ground-looks.ts LOOKS). */
/** `moon`: 0, or the sine of a moon's height that lights the ground in the sun's place (the sky stays the hour's own). */
export const STYLE = { n: 0, moon: 0 };

const STEPS = TILE - 1;

export type StyleView = {
  wt: WorldTiles;
  w: World;
  pal: Uint32Array;
  /** The camera in the planet's frame: where it is, right, down, ahead. */
  cam: Float64Array;
  /** tan of half the field; the middle and half height of the screen, cells. */
  k: number;
  cx: number;
  cy: number;
  r: number;
  sun: readonly [number, number, number];
  clock: number;
  frame: number;
  /** Whether globe.ts drew ground at a cell. */
  ground: (x: number, y: number) => boolean;
};

/** A look: `tall` its relief beside the site's own; `low` how low its light rakes (1 the sun as it is); `shape` its heights over the land's own. */
export type Look = {
  name: string;
  law: string;
  tall?: number;
  low?: number;
  /** How far shadows reach beside the true ones. */
  long?: number;
  shape?: (q: Float64Array, fp: number) => number;
  /** Once a picture, before any cell. */
  begin?: () => void;
  ink: (c: Cell) => number;
  /**
   * The sun as it truly stands: its shadows as long as its height makes them over the drawn heights, none once it is down, and the look lights the ground
   * by the hour itself (no line into night of the bench's).
   */
  trueSun?: boolean;
  /** Moves a point a little along the ground before anything is read there, the same everywhere (so a shore wanders). In place. */
  bend?: (q: Float64Array) => void;
  /** Crumbs smaller than this many cells take the ink round them. */
  tidy?: number;
  /** What the look makes of a place, number by number: to find which rule made a thing (`draw.cjs --tell`). */
  tell?: (q: Float64Array, fp: number) => Record<string, number>;
  /** How much darker the last two cells of a thing are where it hides something farther off: by how much farther that is, whole at half as far again. */
  edged?: number;
  /** How much the far ground goes off into the air (1 as the bench has it). */
  haze?: number;
};

/** All a look may know of a cell. One object, filled again for each. */
export type Cell = {
  x: number;
  y: number;
  i: number;
  /** The ground point (unit) and its place on its face. */
  q: Float64Array;
  face: number;
  a: number;
  b: number;
  /** How far off; a cell's width there (radians), and with the slant of the view in it. */
  t: number;
  fp: number;
  fpv: number;
  /** The land's own height, the look's field before its steps, and its drawn height. */
  h: number;
  pre: number;
  top: number;
  /** The height the ray met it at: on a sheer face, how far up the face. */
  met: number;
  /** The drawn slope (heights a radian, a tangent vector), the field's, the land's own; their sizes. */
  g: Float64Array;
  gp: Float64Array;
  s: Float64Array;
  steep: number;
  /** -1 to 1: how squarely the slope faces the light (level ground 0); 1 in its own shadow or another's. */
  lit: number;
  dark: number;
  /** The sun's height there. */
  mu: number;
  /** Its kind (with the world's own hue in it: + BIOMES), water or not, how deep the sea. */
  kind: number;
  biome: number;
  water: boolean;
  deep: number;
  /** Over (+) or under (-) the land round it, in heights, at about 10 and 40 cells' width. */
  rise: number;
  riseWide: number;
  /** The far air's own ink; whether this is seen from too high up for a sky; how squarely the way we look points at the sun. */
  air: number;
  high: boolean;
  toSun: number;
};

/* ------------------------------------------------------------------ reading the tiles */

const smooth = (e0: number, e1: number, x: number): number => {
  const t = x <= e0 ? 0 : x >= e1 ? 1 : (x - e0) / (e1 - e0);
  return t * t * (3 - 2 * t);
};
export { smooth };

/** The picture being drawn. */
export const S = {
  wt: null as unknown as WorldTiles,
  w: null as unknown as World,
  pal: new Uint32Array(0) as Uint32Array,
  frame: 0,
  sun: new Float64Array(3),
  tall: RELIEF,
  hue: null as unknown as Hue,
  graded: false,
  /** How far out the camera stands, in radii over the ground. */
  out: 0,
};

/** What `readAt` found: height, the land's slope, its kind, how much of it is water. */
export const R = { h: 0, sx: 0, sy: 0, sz: 0, biome: 0, wet: 0 };

function tileFor(face: number, a: number, b: number, level: number): Tile {
  return finest(S.wt, face, a, b, level, S.frame);
}
const KEPT: (Tile | null)[] = new Array(MOST_LEVEL + 2).fill(null);
function tileKept(face: number, a: number, b: number, level: number): Tile {
  const t = KEPT[level];
  if (t !== null && t.face === face && a >= t.a0 && a < t.a0 + t.side && b >= t.b0 && b < t.b0 + t.side) return t;
  const got = tileFor(face, a, b, level);
  if (got.level === level) KEPT[level] = got;
  return got;
}
export function forget(): void {
  KEPT.fill(null);
}

function heightIn(t: Tile, a: number, b: number): number {
  const u = Math.min(STEPS, Math.max(0, ((a - t.a0) / t.side) * STEPS));
  const v = Math.min(STEPS, Math.max(0, ((b - t.b0) / t.side) * STEPS));
  const i = u >= STEPS ? STEPS - 1 : u | 0;
  const j = v >= STEPS ? STEPS - 1 : v | 0;
  // (Smoothed between the samples: no net of straight edges in the slopes.)
  let fu = u - i;
  let fv = v - j;
  fu = fu * fu * (3 - 2 * fu) * 0.5 + fu * 0.5;
  fv = fv * fv * (3 - 2 * fv) * 0.5 + fv * 0.5;
  const k = j * TILE + i;
  const H = t.height;
  return (H[k] * (1 - fu) + H[k + 1] * fu) * (1 - fv) + (H[k + TILE] * (1 - fu) + H[k + TILE + 1] * fu) * fv;
}
/** The tiles' samples stand about this many cells apart (globe.ts reads them at three). */
const APART = 2.2;
/** The tile level (with its part) whose samples do. */
const levelFor = (a: number, b: number, fp: number): number => {
  const lx = 2 / STEPS / (Math.sqrt(1 + a * a + b * b) * fp * APART);
  return lx <= 1 ? 0 : Math.min(MOST_LEVEL - 0.01, Math.log2(lx));
};

/** The land's own height at a place on a face. */
export function heightOn(face: number, a: number, b: number, fp: number): number {
  const l = levelFor(a, b, fp);
  const l0 = l | 0;
  const h = heightIn(tileKept(face, a, b, l0), a, b);
  const m = smooth(0.35, 1, l - l0);
  return m > 0 ? h + (heightIn(tileKept(face, a, b, l0 + 1), a, b) - h) * m : h;
}
export function heightOf(q: Float64Array, fp: number): number {
  faceOf(q[0], q[1], q[2]);
  return heightOn(FA[0], FA[1], FA[2], fp);
}
const WEIGHT = new Float64Array(4);
/** Height, slope and kind at a place on a face (into R). */
export function readOn(face: number, a: number, b: number, fp: number): void {
  const l = levelFor(a, b, fp);
  const l0 = Math.round(l);
  const t = tileKept(face, a, b, l0);
  const u = Math.min(STEPS, Math.max(0, ((a - t.a0) / t.side) * STEPS));
  const v = Math.min(STEPS, Math.max(0, ((b - t.b0) / t.side) * STEPS));
  const i = u >= STEPS ? STEPS - 1 : u | 0;
  const j = v >= STEPS ? STEPS - 1 : v | 0;
  const fu = u - i;
  const fv = v - j;
  const k = j * TILE + i;
  WEIGHT[0] = (1 - fu) * (1 - fv);
  WEIGHT[1] = fu * (1 - fv);
  WEIGHT[2] = (1 - fu) * fv;
  WEIGHT[3] = fu * fv;
  R.h = 0;
  R.sx = 0;
  R.sy = 0;
  R.sz = 0;
  R.wet = 0;
  let most = -1;
  const raw = t.raw.length > 0 ? t.raw : t.slope;
  for (let n = 0; n < 4; n += 1) {
    const o = k + (n & 1) + (n >> 1) * TILE;
    const w = WEIGHT[n];
    R.h += t.height[o] * w;
    R.sx += raw[o * 3] * w;
    R.sy += raw[o * 3 + 1] * w;
    R.sz += raw[o * 3 + 2] * w;
    const b0 = t.biome[o];
    if (isSea(b0)) R.wet += w;
    let sum = 0;
    for (let m = 0; m < 4; m += 1) if (t.biome[k + (m & 1) + (m >> 1) * TILE] === b0) sum += WEIGHT[m];
    if (sum > most) {
      most = sum;
      R.biome = b0;
    }
  }
}

/* ------------------------------------------------------------------ patterns that lie on the ground */

export const hash = (a: number, b: number, c: number): number => {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1440670441);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
};
/** A smooth noise fixed to the world, 0 to 1. */
export function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x);
  const j = Math.floor(y);
  const k = Math.floor(z);
  let u = x - i;
  let v = y - j;
  let w = z - k;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  w = w * w * (3 - 2 * w);
  const at = (a: number, b: number, c: number): number => hash(i + a, (j + b) * 7 + 13, (k + c) * 131 + 5);
  const low = (at(0, 0, 0) * (1 - u) + at(1, 0, 0) * u) * (1 - v) + (at(0, 1, 0) * (1 - u) + at(1, 1, 0) * u) * v;
  const high = (at(0, 0, 1) * (1 - u) + at(1, 0, 1) * u) * (1 - v) + (at(0, 1, 1) * (1 - u) + at(1, 1, 1) * u) * v;
  return low * (1 - w) + high * w;
}
export const noiseAt = (q: Float64Array, f: number, o = 0): number => noise(q[0] * f + o, q[1] * f - o, q[2] * f + o * 0.7);
/** Two octaves of it. */
export const noise2 = (q: Float64Array, f: number, o = 0): number => noiseAt(q, f, o) * 0.68 + noiseAt(q, f * 2.1, o + 9.1) * 0.32;

/** The size (a power of two, on a face) at least `cells` cells wide where a cell is `fp`: [0] its level, [1] how far the next finer one is in. */
export const LOD = new Float64Array(2);
export function lod(fp: number, cells: number): void {
  const k = -Math.log2(cells * fp);
  LOD[0] = Math.floor(k);
  LOD[1] = smooth(0.5, 1, k - LOD[0]);
}

/**
 * CLUMPS: heaps scattered on a face, one a square of side 2^-k at most, each kept where `keeps` (0 to 1, at its own middle) says. Into HEAP: how high
 * the ground stands in the nearest (0 to 1), its own number, and which way its middle lies.
 */
export const HEAP = { up: 0, id: 0, du: 0, dv: 0, r: 1, ci: 0, cj: 0 };
export function heaps(face: number, a: number, b: number, k: number, keeps: (a: number, b: number) => number, grown = 1, salt = 0): void {
  const n = 2 ** k;
  const kk = Math.round(k * 2);
  const u = a * n;
  const v = b * n;
  const i0 = Math.floor(u - 0.5);
  const j0 = Math.floor(v - 0.5);
  HEAP.up = 0;
  for (let j = j0; j < j0 + 2; j += 1) {
    for (let i = i0; i < i0 + 2; i += 1) {
      const id = hash(i + salt * 911, j, face * 31 + kk * 7 + salt);
      const cu = i + 0.25 + 0.5 * hash(j, i, kk + salt * 13 + 77);
      const cv = j + 0.25 + 0.5 * hash(i, j, kk + salt * 17 + 177);
      const du = u - cu;
      const dv = v - cv;
      const r = (0.3 + 0.2 * hash(i, j, 55 + salt)) * grown;
      if (r <= 0.02 || du * du + dv * dv > r * r) continue;
      if (id > keeps(cu / n, cv / n)) continue;
      // (A heap is lopsided: longer one way than the other.)
      const up = Math.sqrt(1 - (du * du + dv * dv) / (r * r));
      if (up > HEAP.up) {
        HEAP.up = up;
        HEAP.id = id * 7919 - Math.floor(id * 7919);
        HEAP.du = du / r;
        HEAP.dv = dv / r;
        HEAP.r = r / n;
        HEAP.ci = i;
        HEAP.cj = j;
      }
    }
  }
}

/** The ground as flat planes over a net of side 2^-k on a face: the height read off three corners. */
const NET_H = new Float64Array(1 << 16);
const NET_K = new Float64Array(1 << 16).fill(-1);
export function clearNet(): void {
  NET_K.fill(-1);
}
function corner(face: number, i: number, j: number, k: number): number {
  const n = 2 ** k;
  const key = ((face * 32 + k) * 65536 + (i + 32768)) * 65536 + (j + 32768);
  const at = (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k * 6 + face, 83492791)) & 65535;
  if (NET_K[at] === key) return NET_H[at];
  // (Each corner a little off its place, so the net itself is never seen.)
  const a = (i + (hash(i, j, 3 + k) - 0.5) * 0.7) / n;
  const b = (j + (hash(j, i, 5 + k) - 0.5) * 0.7) / n;
  const h = heightOn(face, Math.min(0.99999, Math.max(-0.99999, a)), Math.min(0.99999, Math.max(-0.99999, b)), 0.35 / n);
  NET_K[at] = key;
  NET_H[at] = h;
  return h;
}
export const PLANE = { id: 0, edge: 0 };
export function planeOn(face: number, a: number, b: number, k: number): number {
  const n = 2 ** k;
  const u = a * n;
  const v = b * n;
  const i = Math.floor(u);
  const j = Math.floor(v);
  const fu = u - i;
  const fv = v - j;
  // (Which way a square is cut in two is its own.)
  const way = hash(i, j, 91 + k) > 0.5;
  const h10 = corner(face, i + 1, j, k);
  const h01 = corner(face, i, j + 1, k);
  const h00 = corner(face, i, j, k);
  const h11 = corner(face, i + 1, j + 1, k);
  if (way) {
    if (fu + fv < 1) {
      PLANE.id = hash(i, j, 1);
      PLANE.edge = Math.min(fu, fv, 1 - fu - fv);
      return h00 + (h10 - h00) * fu + (h01 - h00) * fv;
    }
    PLANE.id = hash(i, j, 2);
    PLANE.edge = Math.min(1 - fu, 1 - fv, fu + fv - 1);
    return h11 + (h01 - h11) * (1 - fu) + (h10 - h11) * (1 - fv);
  }
  if (fu > fv) {
    PLANE.id = hash(i, j, 3);
    PLANE.edge = Math.min(fv, 1 - fu, fu - fv);
    return h00 + (h10 - h00) * fu + (h11 - h10) * fv;
  }
  PLANE.id = hash(i, j, 4);
  PLANE.edge = Math.min(fu, 1 - fv, fv - fu);
  return h00 + (h01 - h00) * fv + (h11 - h01) * fu;
}

/* ------------------------------------------------------------------ inks */

/** A kind's ink at a tone (0 deep shade, 2 level, 4 lit; between them mixed). */
export function tone(kind: number, v: number): number {
  const t = v < 0 ? 0 : v > TONES - 1 ? TONES - 1 : v;
  const n = t | 0;
  const f = t - n;
  return f < 0.004 ? S.pal[kind * TONES + n] : mix(S.pal[kind * TONES + n], S.pal[kind * TONES + n + 1], f);
}
/** `v` (0 to 1) in `n` flat steps. */
export const steps = (v: number, n: number): number => (v <= 0 ? 0 : v >= 1 ? 1 : Math.min(n - 1, Math.floor(v * n)) / (n - 1));
/** The field's own change over one cell of the picture (for lines as wide everywhere). */
export function across(i: number, buf: Float32Array): number {
  const W = P.W;
  const c = buf[i];
  const one = (a: number, b: number): number => Math.min(Number.isNaN(a) ? 1e9 : Math.abs(a - c), Number.isNaN(b) ? 1e9 : Math.abs(b - c));
  const x = one(buf[i - 1], buf[i + 1]);
  const y = one(buf[i - W], buf[i + W]);
  return Math.hypot(x > 1e8 ? 0 : x, y > 1e8 ? 0 : y);
}

/** The picture's cells: where each lies on the world, its drawn height, its field, how far. */
export const P = { W: 0, H: 0, qx: new Float64Array(0), qy: new Float64Array(0), qz: new Float64Array(0), t: new Float32Array(0), top: new Float32Array(0), met: new Float32Array(0), pre: new Float32Array(0), C: new Float64Array(3) };

let PRE = 0;
export const setPre = (v: number): void => {
  PRE = v;
};
const plain = (q: Float64Array, fp: number): number => {
  const h = heightOf(q, fp);
  PRE = h;
  return h > 0 ? h : 0;
};

const Q = new Float64Array(3);
const Q2 = new Float64Array(3);
const T1 = new Float64Array(3);
const T2 = new Float64Array(3);
const cell: Cell = { x: 0, y: 0, i: 0, q: new Float64Array(3), face: 0, a: 0, b: 0, t: 0, fp: 0, fpv: 0, h: 0, pre: 0, top: 0, met: 0, g: new Float64Array(3), gp: new Float64Array(3), s: new Float64Array(3), steep: 0, lit: 0, dark: 0, mu: 0, kind: 0, biome: 0, water: false, deep: 0, rise: 0, riseWide: 0, air: 0, high: false, toSun: 0 };
/** The tallest ground looked for, in heights. */
const MOST = 1.5;

/** Draws the ground again in a look, over a picture globe.ts has made. Returns what the meter needs: where each cell lies. */
export function restyle(look: Look, v: StyleView, pixels: Uint32Array, W: number, H: number, again = 0): typeof P {
  const before = look.trueSun === true ? pixels.slice() : null;
  S.wt = v.wt;
  S.w = v.w;
  S.pal = v.pal;
  S.frame = v.frame;
  S.sun.set(v.sun);
  if (STYLE.moon > 0) {
    // (Over to the left and a little before us.)
    const l = Math.hypot(v.cam[0], v.cam[1], v.cam[2]);
    const flat = Math.sqrt(1 - STYLE.moon * STYLE.moon);
    for (let n = 0; n < 3; n += 1) S.sun[n] = (v.cam[n] / l) * STYLE.moon + (-v.cam[3 + n] * 0.86 + v.cam[9 + n] * 0.5) * flat;
    const m = Math.hypot(S.sun[0], S.sun[1], S.sun[2]);
    for (let n = 0; n < 3; n += 1) S.sun[n] /= m;
  }
  S.hue = hueOf(v.w);
  S.graded = S.hue.look === 'graded';
  const tall = RELIEF * 5 * (look.tall ?? 1);
  S.tall = tall;
  const shape = look.shape ?? plain;
  if (P.t.length !== W * H) {
    P.qx = new Float64Array(W * H);
    P.qy = new Float64Array(W * H);
    P.qz = new Float64Array(W * H);
    P.t = new Float32Array(W * H);
    P.top = new Float32Array(W * H);
    P.met = new Float32Array(W * H);
    P.pre = new Float32Array(W * H);
  }
  P.W = W;
  P.H = H;
  const C = Float64Array.from(v.cam);
  const pitch = v.k / v.r;
  const D0 = Math.hypot(C[0], C[1], C[2]);
  S.out = D0 - 1;
  // (Stood on the ground as it is drawn here.)
  Q[0] = C[0] / D0;
  Q[1] = C[1] / D0;
  Q[2] = C[2] / D0;
  forget();
  clearNet();
  const near = 1 - smooth(0.05, 0.4, D0 - 1);
  const under = Math.max(0, look.trueSun === true ? shape(Q, Math.max(1.5e-5, (D0 - 1) * 0.03)) : heightOf(Q, Math.max(1e-4, (D0 - 1) * 0.5))) * tall * near;
  for (let i = 0; i < 3; i += 1) C[i] *= (D0 + under) / D0;
  P.C.set(C.subarray(0, 3));
  const cc = C[0] * C[0] + C[1] * C[1] + C[2] * C[2];
  const roof = 1 + MOST * tall;

  /** From up high the land toward the world's rim is squeezed into less than a cell: it is read that much coarser there, or it flickers as it goes by. (Low down it isn't: its hills are seen from the side.) */
  const high = smooth(0.012, 0.045, D0 - 1);
  const squeezed = (cos: number): number => 1 + (Math.min(5, Math.max(1, 0.75 / Math.max(0.1, cos))) - 1) * high;
  const march = (stride: number): number => {
    let hits = 0;
    for (let x = 0; x < W; x += stride) {
      let from = 0;
      for (let y = H - 1; y >= 0; y -= stride) {
        const i = y * W + x;
        const u = ((x + 0.5 - v.cx) / v.r) * v.k;
        const w = ((y + 0.5 - v.cy) / v.r) * v.k;
        let dx = C[9] + u * C[3] + w * C[6];
        let dy = C[10] + u * C[4] + w * C[7];
        let dz = C[11] + u * C[5] + w * C[8];
        const n = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
        dx *= n;
        dy *= n;
        dz *= n;
        P.t[i] = NaN;
        P.pre[i] = NaN;
        const b = C[0] * dx + C[1] * dy + C[2] * dz;
        const disc = b * b - cc + roof * roof;
        if (disc < 0) continue;
        const root = Math.sqrt(disc);
        const out = -b + root;
        if (out <= 0) continue;
        let t = Math.max(-b - root, 1e-6, from * 0.985);
        let was = t;
        let alt = 0;
        let hit = false;
        for (let s = 0; s < 260 && t < out; s += 1) {
          const px = C[0] + dx * t;
          const py = C[1] + dy * t;
          const pz = C[2] + dz * t;
          const l = Math.sqrt(px * px + py * py + pz * pz);
          Q[0] = px / l;
          Q[1] = py / l;
          Q[2] = pz / l;
          alt = l - 1 - shape(Q, t * pitch) * tall;
          if (alt <= 0) {
            hit = true;
            break;
          }
          was = t;
          t += Math.max(alt * 0.55, t * pitch * 1.2);
        }
        if (!hit) continue;
        let lo = was;
        let hi = t;
        for (let s = 0; s < 7 && hi - lo > hi * 1e-6; s += 1) {
          const m = (lo + hi) / 2;
          const px = C[0] + dx * m;
          const py = C[1] + dy * m;
          const pz = C[2] + dz * m;
          const l = Math.sqrt(px * px + py * py + pz * pz);
          Q[0] = px / l;
          Q[1] = py / l;
          Q[2] = pz / l;
          if (l - 1 - shape(Q, m * pitch) * tall <= 0) hi = m;
          else lo = m;
        }
        t = hi;
        from = t;
        const px = C[0] + dx * t;
        const py = C[1] + dy * t;
        const pz = C[2] + dz * t;
        const l = Math.sqrt(px * px + py * py + pz * pz);
        Q[0] = P.qx[i] = px / l;
        Q[1] = P.qy[i] = py / l;
        Q[2] = P.qz[i] = pz / l;
        P.t[i] = t;
        P.met[i] = (l - 1) / tall;
        P.top[i] = shape(Q, t * pitch * squeezed(-(dx * Q[0] + dy * Q[1] + dz * Q[2])));
        P.pre[i] = PRE;
        hits += 1;
      }
    }
    return hits;
  };
  // (Every tile it reads, baked first: this is a bench, not a frame.)
  look.begin?.();
  for (let n = 0; n < 20; n += 1) {
    const had = v.wt.wanted.length;
    march(n < 12 ? 6 : 3);
    if (v.wt.wanted.length === 0 && had === 0) break;
    bakeSome(v.wt, v.clock, 1e9, () => 0, v.frame);
    forget();
    clearNet();
  }
  march(1);

  // The far air's colour: the sky just over the ground, its dots averaged.
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let sn = 0;
  for (let x = 0; x < W; x += 1) {
    let y = 0;
    while (y < H && Number.isNaN(P.t[y * W + x]) && !v.ground(x, y)) y += 1;
    if (y < 12 || y >= H) continue;
    for (let m = 2; m < 10; m += 1) {
      const p = pixels[(y - m) * W + x];
      sr += p & 255;
      sg += (p >>> 8) & 255;
      sb += (p >>> 16) & 255;
      sn += 1;
    }
  }
  const low = D0 < 1.4 && sn > 0;
  const farInk = low ? pixel(Math.round(sr / sn), Math.round(sg / sn), Math.round(sb / sn)) : pixel(0, 0, 0);
  const black = pixel(0, 0, 0);
  const skyline = Math.sqrt(D0 * D0 - 1);
  const thick = v.w.thick;
  const rake = look.low ?? 0.6;
  const long = look.long ?? 1;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const i = y * W + x;
      if (Number.isNaN(P.t[i])) {
        // (Ground of globe.ts's that this look's own lies lower than: sky, four rows up, so its dots still fit.)
        // (From the same row, four cells or more to the side, where there is sky: copied down a column it built towers of dots.)
        if (v.ground(x, y) && y >= 4) {
          let from = -1;
          if (low) {
            // (A piece as long as the gap, whole, from beside it: its dots stay in step and nothing repeats.)
            const gap = (at: number): boolean => at >= 0 && at < W && v.ground(at, y);
            let left = x;
            let right = x;
            while (gap(left - 1)) left -= 1;
            while (gap(right + 1)) right += 1;
            const long = Math.ceil((right - left + 1) / 4) * 4;
            for (const at of [x - long, x + long]) if (from < 0 && at >= 0 && at < W && !v.ground(at, y)) from = y * W + at;
          }
          pixels[i] = low ? pixels[from < 0 ? i - 4 * W : from] : black;
        }
        continue;
      }
      const c = cell;
      c.x = x;
      c.y = y;
      c.i = i;
      c.q[0] = P.qx[i];
      c.q[1] = P.qy[i];
      c.q[2] = P.qz[i];
      c.t = P.t[i];
      const q = c.q;
      c.fp = c.t * pitch;
      if (high > 0) c.fp *= squeezed(((C[0] - q[0]) * q[0] + (C[1] - q[1]) * q[1] + (C[2] - q[2]) * q[2]) / c.t);
      // Two ways along the ground.
      const ax = Math.abs(q[1]) < 0.9 ? 0 : 1;
      const ay = 1 - ax;
      T1[0] = ay * q[2];
      T1[1] = -ax * q[2];
      T1[2] = ax * q[1] - ay * q[0];
      const tl = Math.hypot(T1[0], T1[1], T1[2]);
      T1[0] /= tl;
      T1[1] /= tl;
      T1[2] /= tl;
      T2[0] = q[1] * T1[2] - q[2] * T1[1];
      T2[1] = q[2] * T1[0] - q[0] * T1[2];
      T2[2] = q[0] * T1[1] - q[1] * T1[0];
      const e = c.fp * 1.2;
      const look1 = (k1: number, k2: number): number => {
        Q2[0] = q[0] + (T1[0] * k1 + T2[0] * k2) * e;
        Q2[1] = q[1] + (T1[1] * k1 + T2[1] * k2) * e;
        Q2[2] = q[2] + (T1[2] * k1 + T2[2] * k2) * e;
        return shape(Q2, c.fp);
      };
      const ha = look1(1, 0);
      const pa = PRE;
      const hb = look1(-1, 0);
      const pb = PRE;
      const hc = look1(0, 1);
      const pc = PRE;
      const hd = look1(0, -1);
      const pd = PRE;
      const g1 = (ha - hb) / (2 * e);
      const g2 = (hc - hd) / (2 * e);
      const p1 = (pa - pb) / (2 * e);
      const p2 = (pc - pd) / (2 * e);
      for (let n = 0; n < 3; n += 1) {
        c.g[n] = T1[n] * g1 + T2[n] * g2;
        c.gp[n] = T1[n] * p1 + T2[n] * p2;
      }
      c.pre = P.pre[i];
      c.top = P.top[i];
      c.met = P.met[i];
      faceOf(q[0], q[1], q[2]);
      c.face = FA[0];
      c.a = FA[1];
      c.b = FA[2];
      if (look.bend !== undefined) {
        Q2.set(q);
        look.bend(Q2);
        faceOf(Q2[0], Q2[1], Q2[2]);
        c.face = FA[0];
        c.a = FA[1];
        c.b = FA[2];
      }
      // (A look that asks for tidy ground reads its kinds as broadly from orbit as its heights.)
      readOn(c.face, c.a, c.b, c.fp * (1.15 + (look.tidy === undefined ? 0 : 1.7 * smooth(6e-4, 3e-3, c.fp))));
      c.h = R.h;
      c.s[0] = R.sx;
      c.s[1] = R.sy;
      c.s[2] = R.sz;
      c.steep = Math.hypot(R.sx, R.sy, R.sz);
      c.biome = R.biome;
      c.water = isSea(R.biome);
      c.deep = R.h < 0 ? -R.h : 0;
      c.mu = q[0] * S.sun[0] + q[1] * S.sun[1] + q[2] * S.sun[2];
      c.kind = S.graded && !c.water && shareAt(S.hue, R.h, c.mu) > 0.5 ? R.biome + BIOMES : R.biome;
      c.rise = R.h - heightOn(c.face, c.a, c.b, Math.min(0.08, c.fp * 10));
      c.riseWide = R.h - heightOn(c.face, c.a, c.b, Math.min(0.1, c.fp * 40));
      // How square to the view the ground lies.
      const vx = C[0] / (1 + P.top[i] * tall) - q[0];
      const vy = C[1] / (1 + P.top[i] * tall) - q[1];
      const vz = C[2] / (1 + P.top[i] * tall) - q[2];
      const facing = Math.max(0.04, (vx * q[0] + vy * q[1] + vz * q[2]) / Math.hypot(vx, vy, vz));
      c.fpv = c.fp / facing;
      c.air = farInk;
      c.high = !low;
      c.toSun = -(vx * S.sun[0] + vy * S.sun[1] + vz * S.sun[2]) / Math.hypot(vx, vy, vz);
      // The light: the sun's own way along the ground, from a height of the look's choosing, over slopes made plain.
      const flat = Math.sqrt(Math.max(1e-6, 1 - c.mu * c.mu));
      const s1 = (S.sun[0] - c.mu * q[0]) / flat;
      const s2 = (S.sun[1] - c.mu * q[1]) / flat;
      const s3 = (S.sun[2] - c.mu * q[2]) / flat;
      const ex = RELIEF * (20 + 22 * smooth(1e-4, 3e-3, c.fp));
      const gs = -(c.g[0] * s1 + c.g[1] * s2 + c.g[2] * s3) * ex;
      const gl = Math.hypot(c.g[0], c.g[1], c.g[2]) * ex;
      c.lit = gs / Math.sqrt(1 + gl * gl * 0.9);
      // Shadows: a walk toward the light over the drawn heights.
      c.dark = 0;
      const real = look.trueSun === true;
      const climb = real ? c.mu / flat / tall : (Math.max(0.12, (c.mu / flat) * rake) / tall) / long;
      if (c.mu > (real ? 0.004 : 0.02)) {
        let far = c.fp * (real ? (c.water ? 7 : 2.6) : 1.6);
        // (Water reads the land round it broadly, so its shadows are calm; it stands as high in that reading as the reading has it, or a brook lay in the shade of its own banks at noon.)
        const own = real && c.water ? Math.max(c.met, shape(q, Math.max(c.fp * 4, 1.3e-3))) : c.met;
        for (let n = 0; n < (real ? 54 : 15); n += 1) {
          Q2[0] = q[0] + s1 * far;
          Q2[1] = q[1] + s2 * far;
          Q2[2] = q[2] + s3 * far;
          const want = (real ? own : c.top) + far * climb + c.fp * 0.35 / tall;
          if (want > MOST) break;
          if (shape(Q2, Math.max(real && c.water ? Math.max(c.fp * 4, 1.3e-3) : c.fp, far * (real ? 0.06 : 0.07))) > want) {
            c.dark = 1;
            break;
          }
          far *= real ? 1.155 : 1.42;
        }
      }
      let ink = look.ink(c);
      // The line into night, in flat steps.
      if (c.mu < 0.3 && !real) {
        const day = steps(smooth(-0.12, 0.3, c.mu), 7);
        ink = mix(shade(ink, 0.1), ink, day);
      }
      // The far ground going off into the air.
      if (low && thick > 0) {
        const way = c.t / skyline;
        const part = Math.floor(smooth(0.12, 1.15, way) * 0.62 * (look.haze ?? 1) * 14) / 14;
        if (part > 0) ink = mix(ink, farInk, part);
      }
      pixels[i] = ink;
    }
  }
  // (A shadow is looked for over land the picture itself doesn't show: baked now, and drawn again with it.)
  if (before !== null && v.wt.wanted.length > 0 && again < 2) {
    bakeSome(v.wt, v.clock, 1e9, () => 0, v.frame);
    pixels.set(before);
    return restyle(look, v, pixels, W, H, again + 1);
  }
  if (look.tidy !== undefined) tidy(pixels, W, H, look.tidy);
  if (look.edged !== undefined) edge(pixels, W, H, look.edged);
  return P;
}
/** Where one hill hides another, the last two cells of the nearer one are darker. */
function edge(pixels: Uint32Array, W: number, H: number, by: number): void {
  for (let y = 2; y < H - 2; y += 1) {
    for (let x = 1; x < W - 1; x += 1) {
      const i = y * W + x;
      const t = P.t[i];
      if (Number.isNaN(t)) continue;
      let far = 1;
      // (Flat ground going off to the skyline gets farther row by row too: a jump counts only if it is far more than the step before it.)
      for (const go of [-W, -2 * W, -1, 1]) {
        const jump = P.t[i + go] / t;
        if (jump > far && jump - 1 > 3 * Math.abs(t / P.t[i - go] - 1)) far = jump;
      }
      const part = smooth(1.15, 1.5, far);
      if (part > 0) pixels[i] = shade(pixels[i], 1 - by * part);
    }
  }
}
/** Every piece of one ink smaller than `least` cells takes the ink most of its neighbours have: nothing on the ground is too small to point at. */
const alike = (a: number, b: number): boolean => Math.abs((a & 255) - (b & 255)) + Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) + Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255)) < 14;
function tidy(pixels: Uint32Array, W: number, H: number, least: number): void {
  const seen = new Uint8Array(W * H);
  const piece: number[] = [];
  for (let from = 0; from < W * H; from += 1) {
    if (seen[from] === 1 || Number.isNaN(P.t[from])) continue;
    const ink = pixels[from];
    piece.length = 0;
    piece.push(from);
    seen[from] = 1;
    const round = new Map<number, number>();
    let [left, right, top, foot] = [W, 0, H, 0];
    for (let n = 0; n < piece.length; n += 1) {
      const i = piece[n];
      const x = i % W;
      const y = (i / W) | 0;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > foot) foot = y;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) {
        if (j < 0 || j >= W * H || Number.isNaN(P.t[j])) continue;
        // (The light's own slow turning is no edge.)
        if (!alike(pixels[j], pixels[i])) round.set(pixels[j], (round.get(pixels[j]) ?? 0) + 1);
        else if (seen[j] === 0) {
          seen[j] = 1;
          piece.push(j);
        }
      }
    }
    // (And a dash one cell thin, however long under forty: nothing narrower than two cells.)
    if (piece.length >= least && !(piece.length < 40 && (left === right || top === foot))) continue;
    let best = ink;
    let most = 0;
    // (A scrap of far land with nothing but sky about it goes into the sky.)
    if (round.size === 0) for (const j of [from - W, from - 1, from + 1]) if (j >= 0 && Number.isNaN(P.t[j])) best = pixels[j];
    for (const [other, count] of round) if (count > most) [best, most] = [other, count];
    for (const i of piece) pixels[i] = best;
  }
}
export { BIOME };
