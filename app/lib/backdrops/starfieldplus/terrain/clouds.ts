/**
 * PORTABLE: CLOUDS (TERRAIN T7, R1206-09, SPEC-starfield-terrain.md "Weather over the terrain"): the clouds of a generated world as
 * pure functions of a point on the planet, a height and a clock. No pixels, no `Math.random`, no allocation per call (results go
 * into an `out` object; the scratch is module-level and read straight after it is written).
 *
 * The climate grid (climate.ts: how much cloud, how much storm, optionally the winds) says HOW MUCH of the sky is cloud; seeded,
 * domain-warped noise carried along the wind says WHERE. Cloud is where the noise stands above the level that leaves the grid's
 * share clear, so over any stretch of ground the share of sky in cloud is the grid's and the shapes are the noise's own (never a
 * grid square: the grid is read smoothly). Sampled in 3D on the unit sphere, so no seam at the date line and none at the poles.
 *
 * Wind: the grid's `east` and `north` (angular rates of the climate grid; east toward growing longitude, `atan2(z, x)`; north
 * toward +y), or with none, zonal bands by latitude (easterly trades in the tropics, westerlies in the middle latitudes, easterlies
 * at the poles). A grid unit is `WIND_RATE` radians of arc per second. Clouds are carried by two copies of the noise, each moved
 * along the wind for `DRIFT_PERIOD` seconds and then put back, cross-faded so that one is always at full strength as the other
 * resets (the flow-map method). The period is long (ten minutes): for ten minutes a cloud travels with the wind exactly (the jets
 * shear it into streaks), then the sky dissolves slowly into the other copy, so shear never stretches it out for good.
 *
 * Frame: the planet's own (x, y, z a unit vector). The grid's columns run round from `sunAt` as globe.ts's `cloudAt` reads
 * them; `sunLon` (optional, default 0) is where the sun is over the planet's frame, as globe.ts's `sunLon`.
 */
import { hash32, makeNoise, snoise, type Noise } from './noise';

/** globe.ts's `Weather` plus climate.ts's optional winds (rows north to south, columns round from `sunAt`). */
export type CloudGrid = {
  cloud: Float32Array;
  storm: Float32Array;
  rows: number;
  cols: number;
  sunAt: number;
  east?: Float32Array;
  north?: Float32Array;
  /** Where the sun is over the planet's frame (radians of longitude); 0 if absent. */
  sunLon?: number;
};

/** One world's clouds: its noise state, made once. */
export type CloudField = { shape: Noise; warp: Noise; layer: Noise; veil: Noise; phase: number };

/** What `cloudAt` writes. */
export type CloudOut = { cover: number; storm: number; base: number; top: number };

/** Radians of arc per second for one unit of the grid's wind. */
export const WIND_RATE = 0.002;
/** Seconds one copy of the noise is carried before it is put back. */
export const DRIFT_PERIOD = 600;
/** The strength of the zonal winds when the grid has none (grid units). */
export const ZONAL = 0.25;
/** The usual height of a cloud's base above the ground (radii), and how thick a layer is. */
export const CLOUD_BASE = 0.005;
export const CLOUD_THICK = 0.006;

const TAU = Math.PI * 2;
const HALF_PI = Math.PI / 2;
/** The spread of the shape noise (its root mean square), so a grid share becomes a level of the noise. */
const SIGMA = 0.5;
/** Octave frequencies and weights of the shape noise. */
const FREQ = [3.2, 7, 15, 32, 68];
const AMP = [1, 0.55, 0.3, 0.16, 0.09];
const WARP_FREQ = 1.6;
const WARP_AMOUNT = 0.32;

const smooth = (a: number, b: number, v: number): number => {
  const k = v <= a ? 0 : v >= b ? 1 : (v - a) / (b - a);
  return k * k * (3 - 2 * k);
};
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** The noise state of one world's clouds. */
export function makeClouds(seed: number): CloudField {
  return {
    shape: makeNoise(hash32(seed, 0xc10d, 1)),
    warp: makeNoise(hash32(seed, 0xc10d, 2)),
    layer: makeNoise(hash32(seed, 0xc10d, 3)),
    veil: makeNoise(hash32(seed, 0xc10d, 4)),
    phase: (hash32(seed, 0xc10d, 5) / 4294967296) * DRIFT_PERIOD,
  };
}

/** The grid read at a point: [cloud, storm, east, north]. */
const GRID = new Float64Array(4);
/** Scratch for the evaluations `cloudDensity`, `cloudShadow` and `rainAt` make. */
const SCRATCH: CloudOut = { cover: 0, storm: 0, base: 0, top: 0 };

function bil(a: Float32Array, r0: number, r1: number, c0: number, c1: number, cols: number, u: number, v: number): number {
  return (a[r0 * cols + c0] * (1 - v) + a[r0 * cols + c1] * v) * (1 - u) + (a[r1 * cols + c0] * (1 - v) + a[r1 * cols + c1] * v) * u;
}

/** The mean of a row of a grid layer (what the polar cells fade to, so the pole is one value). */
function rowMean(a: Float32Array, r: number, cols: number): number {
  let s = 0;
  for (let c = 0; c < cols; c += 1) s += a[r * cols + c];
  return s / cols;
}

/** Reads the grid, smoothly (bilinear, round in longitude, fading to the row's mean toward each pole) into GRID. */
function readGrid(g: CloudGrid, lat: number, lon: number): void {
  const rows = g.rows;
  const cols = g.cols;
  let fr = (HALF_PI - lat) * (rows / Math.PI) - 0.5;
  let pole = 0;
  let poleRow = 0;
  if (fr < 0) {
    pole = Math.min(1, -fr * 2);
    fr = 0;
  } else if (fr > rows - 1) {
    pole = Math.min(1, (fr - (rows - 1)) * 2);
    poleRow = rows - 1;
    fr = rows - 1;
  }
  let fc = (lon - (g.sunLon ?? 0) + g.sunAt) * (cols / TAU) - 0.5;
  fc -= Math.floor(fc / cols) * cols;
  if (fc >= cols) fc = 0;
  const r0 = fr | 0;
  const r1 = r0 + 1 < rows ? r0 + 1 : r0;
  const c0 = fc | 0;
  const c1 = c0 + 1 < cols ? c0 + 1 : 0;
  const u = fr - r0;
  const v = fc - c0;
  GRID[0] = bil(g.cloud, r0, r1, c0, c1, cols, u, v);
  GRID[1] = bil(g.storm, r0, r1, c0, c1, cols, u, v);
  GRID[2] = g.east ? bil(g.east, r0, r1, c0, c1, cols, u, v) : -ZONAL * Math.cos(3 * lat);
  GRID[3] = g.north ? bil(g.north, r0, r1, c0, c1, cols, u, v) : 0;
  if (pole > 0) {
    GRID[0] += (rowMean(g.cloud, poleRow, cols) - GRID[0]) * pole;
    GRID[1] += (rowMean(g.storm, poleRow, cols) - GRID[1]) * pole;
    if (g.east) GRID[2] += (rowMean(g.east, poleRow, cols) - GRID[2]) * pole;
    if (g.north) GRID[3] += (rowMean(g.north, poleRow, cols) - GRID[3]) * pole;
  }
}

/** The shape noise (about -1 to 1, spread SIGMA) at a point, warped. */
function shapeAt(f: CloudField, x: number, y: number, z: number): number {
  const wx = snoise(f.warp, x * WARP_FREQ, y * WARP_FREQ, z * WARP_FREQ);
  const wy = snoise(f.warp, x * WARP_FREQ + 17.3, y * WARP_FREQ - 9.1, z * WARP_FREQ + 5.7);
  const wz = snoise(f.warp, x * WARP_FREQ - 11.9, y * WARP_FREQ + 23.4, z * WARP_FREQ - 3.3);
  const px = x + wx * WARP_AMOUNT;
  const py = y + wy * WARP_AMOUNT;
  const pz = z + wz * WARP_AMOUNT;
  let n = 0;
  for (let o = 0; o < FREQ.length; o += 1) n += AMP[o] * snoise(f.shape, px * FREQ[o], py * FREQ[o], pz * FREQ[o]);
  return n / 1.195;
}

/** The share-to-level map: the point of a bell-shaped spread above which a share `c` of it lies (logistic stand-in for the normal). */
const levelOf = (c: number): number => {
  const k = c < 0.003 ? 0.003 : c > 0.997 ? 0.997 : c;
  return Math.log(k / (1 - k)) / 1.702;
};

function evaluate(f: CloudField, g: CloudGrid, x: number, y: number, z: number, t: number, out: CloudOut): void {
  const lat = Math.asin(y < -1 ? -1 : y > 1 ? 1 : y);
  const lon = Math.atan2(z, x);
  readGrid(g, lat, lon);
  const share = GRID[0];
  const stormGrid = GRID[1];
  const east = GRID[2] * WIND_RATE;
  const north = GRID[3] * WIND_RATE;
  // The wind as a drift vector in the planet's frame (arc per second): east is (-z, 0, x) (already weighted by the cosine of the
  // latitude, so it stops at the poles), north (-xy, c2, -yz) with c2 = x2 + z2 (the same weight).
  const c2 = x * x + z * z;
  const dx = east * -z + north * -x * y;
  const dy = north * c2;
  const dz = east * x + north * -z * y;
  // Two copies of the noise, each carried for up to DRIFT_PERIOD seconds, cross-faded.
  const a = (t + f.phase) / DRIFT_PERIOD;
  const pa = a - Math.floor(a);
  const pb = pa + 0.5 >= 1 ? pa - 0.5 : pa + 0.5;
  const wa = 1 - Math.abs(2 * pa - 1);
  const wb = 1 - wa;
  const sa = pa * DRIFT_PERIOD;
  const sb = pb * DRIFT_PERIOD;
  let n = wa * shapeAt(f, x - dx * sa, y - dy * sa, z - dz * sa);
  n += wb * shapeAt(f, x - dx * sb, y - dy * sb, z - dz * sb);
  n /= Math.sqrt(wa * wa + wb * wb);
  const cover = n / SIGMA + levelOf(share);
  out.cover = cover;
  const body = smooth(0, 1.2, cover);
  out.storm = clamp01(stormGrid * 1.25) * body;
  // Heights: the layer's base wanders a little, a storm's is lower and its top much higher.
  const nb = snoise(f.layer, x * 2.1, y * 2.1, z * 2.1);
  const base = CLOUD_BASE * (1 + 0.35 * nb) * (1 - 0.3 * out.storm);
  out.base = base;
  out.top = base + CLOUD_THICK * (0.6 + 0.5 * smooth(0, 2.5, cover)) * (1 + 1.6 * out.storm);
}

/**
 * The cloud at a unit point of the planet's frame at clock `t` (seconds). `cover` is above 0 in cloud, below 0 clear (in units of
 * the noise's spread, so an edge can be dithered over about +-0.3); `storm` 0 to 1; `base` and `top` the layer's heights above the
 * ground in radii.
 */
export function cloudAt(f: CloudField, g: CloudGrid, x: number, y: number, z: number, t: number, out: CloudOut): void {
  evaluate(f, g, x, y, z, t, out);
}

/** The cloud's density, 0 to 1, at height `h` above that point (radii): 0 below the base and above the top, smooth between. */
export function cloudDensity(f: CloudField, g: CloudGrid, x: number, y: number, z: number, h: number, t: number): number {
  evaluate(f, g, x, y, z, t, SCRATCH);
  const cover = SCRATCH.cover;
  if (cover <= 0) return 0;
  const base = SCRATCH.base;
  const top = SCRATCH.top;
  if (h <= base || h >= top) return 0;
  const thick = top - base;
  const edge = smooth(0, 0.9, cover);
  const rise = smooth(base, base + 0.3 * thick, h);
  const fall = 1 - smooth(top - 0.4 * thick, top, h);
  return clamp01(edge * rise * fall * (0.7 + 0.3 * SCRATCH.storm));
}

/**
 * The share of the sunlight that reaches the ground at a unit point through the layer, 0 to 1 (1 = clear). The sun
 * `(lx, ly, lz)` (a unit vector in the planet's frame): the cover is read where the sun's ray crosses the layer, so a shadow
 * lies away from its cloud, on the side the sun is not.
 */
export function cloudShadow(f: CloudField, g: CloudGrid, x: number, y: number, z: number, lx: number, ly: number, lz: number, t: number): number {
  // The layer's height at the point itself is close enough to the one where the ray crosses it.
  evaluate(f, g, x, y, z, t, SCRATCH);
  const mid = 0.5 * (SCRATCH.base + SCRATCH.top);
  const mu = x * lx + y * ly + z * lz;
  const slant = mu < 0.1 ? 0.1 : mu;
  // Along the ray, the height `mid` is reached after about mid / mu: the point there, on the sphere again.
  const d = mid / slant;
  let sx = x + lx * d;
  let sy = y + ly * d;
  let sz = z + lz * d;
  const len = Math.sqrt(sx * sx + sy * sy + sz * sz);
  sx /= len;
  sy /= len;
  sz /= len;
  evaluate(f, g, sx, sy, sz, t, SCRATCH);
  const dens = smooth(-0.1, 1, SCRATCH.cover) * (0.65 + 0.35 * SCRATCH.storm);
  const path = 0.7 / slant;
  return Math.exp(-1.6 * dens * (path > 1.8 ? 1.8 : path));
}

/** The strength of the rain veil at the ground, 0 to 1: nothing but under storms. */
export function rainAt(f: CloudField, g: CloudGrid, x: number, y: number, z: number, t: number): number {
  evaluate(f, g, x, y, z, t, SCRATCH);
  const storm = SCRATCH.storm;
  if (storm <= 0.12) return 0;
  const veil = 0.5 + 0.5 * snoise(f.veil, x * 14, y * 14 + t * 0.01, z * 14);
  return clamp01(smooth(0.12, 0.6, storm) * (0.55 + 0.45 * veil));
}
