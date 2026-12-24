/**
 * TERRAIN T4b (R1206-09, SPEC-starfield-terrain.md T4; coordinator-1206: the dunes built here, cloud lane A written off):
 * sand seas on the dry, hot lowlands of a world, as relief the ground's own light and shadow pick out.
 *
 * Where: `sandOf`, a smooth share 0 to 1 from the climate (dry and hot; a desert world's sand reaches wetter and cooler
 * ground than an Earth-like world's), low ground, gentle slopes and clear of the shore. Smooth, so a sand sea fades out
 * into its gravel plains with no step in the ground, and read from the biome's own slope (fixed from orbit to the ground)
 * so the same place has the same sand at every tile level.
 *
 * What: transverse dunes, the crests running north to south across the zonal winds. Each layer is a wave round the
 * planet's axis (a whole number of waves round the world, so no seam), bent by slow noise so the crests wander and fork,
 * with an asymmetric profile: a long, gentle windward slope and a short, steep slip face, so a low sun lights one face
 * and leaves a narrow shadow behind each crest (the stripes of a sand sea seen from the air). A slow noise breaks each
 * layer into fields and bare flats between. Two scales: draa, the great ridges, and dunes a fifth the size on them,
 * their crests a little oblique. Each fades in as the camera comes close enough to show it (planet.ts's fadeOf rule),
 * so nothing pops and from orbit the deserts are as before.
 *
 * Pure and seeded (the world's own noises, read at offsets of their own); the slope is the exact derivative of the
 * height for a given sand share (the share's own slow change is held still).
 */
import { CLIMATE } from './biome';
import { EYE } from './eye';
import { GRAD, snoise } from './noise';
import type { World } from './planet';

/** What the last `dunesAt` found: 0 the dunes' height (planet.ts's height units), 1-3 their slope along the sphere (height per radian). */
export const DUNE = new Float64Array(4);

/** The great ridges (draa): DRAA_F waves round the world (~27 km apart on an Earth-sized world), up to DRAA_TALL high (~760 m). */
export const DRAA_F = 1500;
export const DRAA_TALL = 0.1;
/** The dunes on them: five times finer, DUNE_TALL high (~150 m). */
export const DUNE_F = 7500;
export const DUNE_TALL = 0.02;
/** A layer shows once its crests span DUNE_CLEAR footprints (dunes at one footprint read as noise, not ridges). */
export const DUNE_CLEAR = 4;
/** Share of each wave that is the windward slope; the rest is the steep slip face. */
export const DUNE_STOSS = 0.75;
/** How far the slow bend moves a crest, in waves, and how many waves one bend spans. */
export const DUNE_WARP = 1;
export const DUNE_BEND = 10;

const TAU = Math.PI * 2;
const smooth = (edge0: number, edge1: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};
/** As planet.ts's: an octave of frequency f with footprint fp, 1 while it can be shown, to 0 over the next doubling. */
const fadeOf = (f: number, fp: number): number => {
  const k = f * fp;
  return k <= 1 ? 1 : k >= 2 ? 0 : 2 - k;
};

/**
 * The sand share at a point of height `h` and the biome's slope `biomeSlope` (radii per radian), from the climate the
 * last `climateAt` (biomeAt) left in CLIMATE for this same point: call it straight after `biomeAt`.
 */
export function sandOf(w: World, h: number, biomeSlope: number): number {
  const eye = w.kind === 'eye';
  if (!eye && w.kind !== 'desert' && w.kind !== 'temperate' && w.kind !== 'ocean' && w.kind !== 'ice') return 0;
  if (w.hasSea && h < 0) return 0;
  const t = CLIMATE[0];
  const wet = CLIMATE[1];
  const desert = w.kind === 'desert';
  const dry = desert ? smooth(0.3, 0.16, wet) : smooth(0.16, 0.07, wet);
  const hot = desert ? smooth(2, 10, t) : smooth(17, 23, t);
  const low = smooth(0.4, 0.12, h);
  const flat = smooth(0.32, 0.12, biomeSlope);
  const shore = w.hasSea ? smooth(0, 0.004, h) : 1;
  // (EYE WORLDS: no sand on the burnt rock under the sun, nor on the white pans.)
  if (eye) return dry * hot * low * flat * smooth(EYE.burnt + 1, EYE.burnt - 4, t) * smooth(EYE.pan, EYE.pan * 2, h);
  return dry * hot * low * flat * shore;
}

/** The profile of one wave at s (0 to 1): up the windward slope to the crest at DUNE_STOSS, then down the slip face. */
function profile(s: number): number {
  return s < DUNE_STOSS ? 0.5 - 0.5 * Math.cos((Math.PI * s) / DUNE_STOSS) : 0.5 + 0.5 * Math.cos((Math.PI * (s - DUNE_STOSS)) / (1 - DUNE_STOSS));
}
/** Its derivative in s. */
function profileD(s: number): number {
  return s < DUNE_STOSS
    ? ((0.5 * Math.PI) / DUNE_STOSS) * Math.sin((Math.PI * s) / DUNE_STOSS)
    : ((-0.5 * Math.PI) / (1 - DUNE_STOSS)) * Math.sin((Math.PI * (s - DUNE_STOSS)) / (1 - DUNE_STOSS));
}

/**
 * One layer: F waves round the axis, the crests turned by `oblique` (waves per radian of latitude per wave of
 * longitude), `tall` high, its noises read at offset `off`, scaled by k, added into the sums.
 */
function layer(w: World, x: number, y: number, z: number, F: number, oblique: number, tall: number, off: number, k: number, sum: Float64Array): void {
  const rr = x * x + z * z;
  if (rr < 1e-12) return;
  const lon = Math.atan2(z, x);
  const cy = Math.min(1, Math.max(-1, y));
  const lat = Math.asin(cy);
  const cosLat = Math.sqrt(rr);
  // The slow bend, in radians of phase, with its gradient.
  const fb = F / DUNE_BEND;
  const bend = snoise(w.warpNoise, x * fb + off, y * fb - off, z * fb + off * 0.7, true);
  const bx = GRAD[0] * fb;
  const by = GRAD[1] * fb;
  const bz = GRAD[2] * fb;
  // Fields and flats: a slow mask, with its gradient.
  const fm = F / (DUNE_BEND * 2.3);
  const mn = snoise(w.ridgeNoise, x * fm - off * 1.3, y * fm + off * 0.4, z * fm + off, true);
  const mt = Math.min(1, Math.max(0, (mn + 0.45) / 0.9));
  const mask = mt * mt * (3 - 2 * mt);
  const dmdn = mt > 0 && mt < 1 ? (6 * mt * (1 - mt)) / 0.9 : 0;
  const mx = dmdn * GRAD[0] * fm;
  const my = dmdn * GRAD[1] * fm;
  const mz = dmdn * GRAD[2] * fm;
  const phase = F * (lon + oblique * lat) + TAU * DUNE_WARP * bend;
  const u = phase / TAU;
  const s = u - Math.floor(u);
  const p = profile(s);
  const dp = profileD(s) / TAU; // per radian of phase
  sum[0] += tall * k * mask * p;
  // d phase / dP: through lon = atan2(z, x) and lat = asin(y), plus the bend.
  const dLat = cosLat > 1e-9 ? 1 / cosLat : 0;
  const px = F * (-z / rr) + TAU * DUNE_WARP * bx;
  const py = F * oblique * dLat + TAU * DUNE_WARP * by;
  const pz = F * (x / rr) + TAU * DUNE_WARP * bz;
  const a = tall * k;
  sum[1] += a * (mask * dp * px + p * mx);
  sum[2] += a * (mask * dp * py + p * my);
  sum[3] += a * (mask * dp * pz + p * mz);
}

/** The dunes at a point of the unit sphere seen with footprint `fp`, `sand` its share (sandOf): into DUNE. */
export function dunesAt(w: World, x: number, y: number, z: number, fp: number, sand: number): void {
  DUNE[0] = 0;
  DUNE[1] = 0;
  DUNE[2] = 0;
  DUNE[3] = 0;
  if (sand <= 0) return;
  // A wave of F round the world at latitude lat is TAU cos(lat) / F across; crests a third of that wide.
  const cosLat = Math.sqrt(Math.max(1e-6, x * x + z * z));
  // Toward a pole the waves crowd together (their spacing shrinks with cos(lat)) while their height would not: the sand
  // seas fade out from 60 to 75 degrees of latitude, before the ridges turn to spikes (credit review of 241a19e).
  const polar = smooth(0.25, 0.5, cosLat);
  const kDraa = fadeOf(((DRAA_F * 3) / (TAU * cosLat)) * DUNE_CLEAR, fp) * sand * polar;
  const kDune = fadeOf(((DUNE_F * 3) / (TAU * cosLat)) * DUNE_CLEAR, fp) * sand * polar;
  if (kDraa > 0) layer(w, x, y, z, DRAA_F, 0, DRAA_TALL, 317.3, kDraa, DUNE);
  if (kDune > 0) layer(w, x, y, z, DUNE_F, 0.3, DUNE_TALL, -911.7, kDune, DUNE);
  // Along the sphere only.
  const out = DUNE[1] * x + DUNE[2] * y + DUNE[3] * z;
  DUNE[1] -= out * x;
  DUNE[2] -= out * y;
  DUNE[3] -= out * z;
}

/** What the last `ridgeAt` found: how far along its wave a place lies (0 to 1, the crest at DUNE_STOSS), and how much of a dune field there is (0 to 1). */
export const RIDGE = new Float64Array(2);
/** Ridges round the world as THE NEW GROUND lights them (0.0052 radii apart: NEAR.md, 9), and how many of them one bend spans. */
const FOLD_F = 1208;
const FOLD_BEND = 34;
/**
 * THE NEW GROUND (ground-net.ts): where a place lies on the ridges its light tells. Long and even, across the zonal winds like the draa; but bent slowly: the draa's own bend is so quick that its crests fold back on
 * themselves, which nobody saw while they were a few heights in the shading, and which lit as folds came out as curls and rings.
 */
export function ridgeAt(w: World, x: number, y: number, z: number): void {
  const fb = FOLD_F / FOLD_BEND, fm = FOLD_F / 60;
  const bend = snoise(w.warpNoise, x * fb + 317.3, y * fb - 317.3, z * fb + 222.1, false);
  const mt = Math.min(1, Math.max(0, (snoise(w.ridgeNoise, x * fm - 412.5, y * fm + 126.9, z * fm + 317.3, false) + 0.5) / 0.6));
  const u = (FOLD_F * Math.atan2(z, x)) / TAU + 1.4 * bend;
  RIDGE[0] = u - Math.floor(u);
  RIDGE[1] = mt * mt * (3 - 2 * mt) * smooth(0.25, 0.5, Math.sqrt(x * x + z * z));
}
