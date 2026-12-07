import { G } from '../starfieldplus/powers';
import { addBody, SUN, type BodyInit, type World } from './nbody';

/**
 * PORTABLE: THROW (SPEC-starfield-3.md, push 6: THROW A GALAXY; the GRAVITY lane, 2026-12-07). Pure: nothing here draws
 * or uses a random number (`discOf` is a seeded hash: the same seed gives the same disc on every machine); the arguments
 * are only read.
 *
 * - `discOf(seed, count, mass, radius)`: a spinning disc of `count` bodies, the first a heavy core (`CORE_SHARE` of the
 *   mass), the rest light stars in a disc (flat, with a thickness of `THICKNESS` of the radius), centred on the origin,
 *   each on a circular orbit (counter-clockwise seen from +z) round the mass inside it. Total mass `mass`.
 * - `throwGalaxy(w, stars, from, velocity, spin?)`: adds the stars as one moving disc: their centre of mass goes to `from`,
 *   their own net momentum is taken out, `velocity` is added to every star so the total momentum is the stars' mass
 *   times `velocity` (to rounding), and `spin` multiplies the stars' turning about their own axis (1, the default: as
 *   given; 0: no turning, the disc falls in; -1: turns the other way; 2: faster). Returns the new ids in order.
 */

export type Vec3 = readonly [number, number, number];

/** The share of a disc's mass in its core. */
export const CORE_SHARE = 0.85;
/** A star's random radial speed, up to this share of its circular speed (a cold disc under its own pull clumps and flings stars out). */
export const DISPERSION = 0.08;
/** The disc's half-thickness, in radii. */
export const THICKNESS = 0.02;
/** The radius of each star (the core is bigger), in the disc's radii. */
export const STAR_R = 0.0006;
export const CORE_R = 0.005;
/** The inner edge: no star starts nearer the core than this many radii. */
export const INNER = 0.2;

/**
 * The softening to give the world a galaxy of this radius flies in (and to hand `discOf` so its circular speeds match):
 * with a fixed step, stars passing nearer each other than a step's travel get violent kicks, so a galaxy wants its own
 * softening, a fixed share of its size. The default 0.05 is for solar-system sizes and heats a disc of radius 20 until it flies apart (measured: at 0.02 about a tenth of a 150-star disc has left after 20 turns, at 0.04 about 6%, and a smaller step does not help: it is two-body scattering).
 */
export const SOFT_PER_RADIUS = 0.04;
export const softFor = (radius: number): number => SOFT_PER_RADIUS * radius;

/** A seeded hash sequence (mulberry32) in [0, 1). */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A deterministic disc of `count` bodies of total `mass` within `radius`, on circular orbits about +z (round the mass
 * inside each, softened by `options.soft`, under `options.g`). Body 0 is the core, at rest at the origin.
 */
export function discOf(seed: number, count: number, mass: number, radius: number, options: { g?: number; soft?: number } = {}): BodyInit[] {
  const g = options.g ?? G;
  const soft = options.soft ?? 0.05;
  const n = Math.max(1, Math.floor(count));
  const rand = seeded(seed);
  const coreM = n === 1 ? mass : mass * CORE_SHARE;
  const starM = n === 1 ? 0 : (mass - coreM) / (n - 1);
  const polar: { rho: number; phi: number; z: number; eps: number }[] = [];
  // Stars come in opposite pairs (the second across the core from the first), so the disc starts with its centre of mass
  // on the core and no net momentum, and the core is not shaken about by a lopsided first moment.
  for (let k = 1; k < n; k += 1) {
    const mate = k % 2 === 0 ? polar[k - 2] : undefined;
    if (mate) polar.push({ rho: mate.rho, phi: mate.phi + Math.PI, z: -mate.z, eps: mate.eps });
    else polar.push({ rho: radius * (INNER + (1 - INNER) * Math.sqrt(rand())), phi: 2 * Math.PI * rand(), z: (rand() * 2 - 1) * THICKNESS * radius, eps: (rand() * 2 - 1) * DISPERSION });
  }
  // Mass inside each radius: the core, plus one star's worth for each star nearer in (a rank in a sort).
  const order = polar.map((_, i) => i).sort((p, q) => polar[p].rho - polar[q].rho || p - q);
  const inside = new Float64Array(polar.length);
  order.forEach((idx, rank) => {
    inside[idx] = coreM + starM * rank;
  });
  const out: BodyInit[] = [{ kind: SUN, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, m: coreM, r: CORE_R * radius, tag: 0 }];
  polar.forEach((p, i) => {
    const d2 = p.rho * p.rho + p.z * p.z;
    const v = Math.sqrt((g * inside[i] * p.rho * p.rho) / Math.pow(d2 + soft * soft, 1.5));
    out.push({ kind: SUN, x: p.rho * Math.cos(p.phi), y: p.rho * Math.sin(p.phi), z: p.z, vx: v * (-Math.sin(p.phi) + p.eps * Math.cos(p.phi)), vy: v * (Math.cos(p.phi) + p.eps * Math.sin(p.phi)), vz: 0, m: starM, r: STAR_R * radius, tag: 1 });
  });
  return out;
}

/** The disc's angular momentum about its centre of mass (mass-weighted), x, y, z. */
export function spinOf(stars: readonly BodyInit[]): [number, number, number] {
  let m = 0;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  let px = 0;
  let py = 0;
  let pz = 0;
  for (const s of stars) {
    m += s.m;
    cx += s.m * s.x;
    cy += s.m * s.y;
    cz += s.m * s.z;
    px += s.m * (s.vx ?? 0);
    py += s.m * (s.vy ?? 0);
    pz += s.m * (s.vz ?? 0);
  }
  if (!(m > 0)) return [0, 0, 0];
  [cx, cy, cz] = [cx / m, cy / m, cz / m];
  const [ux, uy, uz] = [px / m, py / m, pz / m];
  let lx = 0;
  let ly = 0;
  let lz = 0;
  for (const s of stars) {
    const [x, y, z] = [s.x - cx, s.y - cy, s.z - cz];
    const [vx, vy, vz] = [(s.vx ?? 0) - ux, (s.vy ?? 0) - uy, (s.vz ?? 0) - uz];
    lx += s.m * (y * vz - z * vy);
    ly += s.m * (z * vx - x * vz);
    lz += s.m * (x * vy - y * vx);
  }
  return [lx, ly, lz];
}

/**
 * Adds a second galaxy's `stars` (their places relative to one another; their own velocities kept) as a disc whose
 * centre of mass is at `from` and moves at `velocity`. Returns the ids. `stars` is not changed.
 */
export function throwGalaxy(w: World, stars: readonly BodyInit[], from: Vec3, velocity: Vec3, spin = 1): number[] {
  if (stars.length === 0) return [];
  let m = 0;
  let cx = 0;
  let cy = 0;
  let cz = 0;
  let ux = 0;
  let uy = 0;
  let uz = 0;
  for (const s of stars) {
    m += s.m;
    cx += s.m * s.x;
    cy += s.m * s.y;
    cz += s.m * s.z;
    ux += s.m * (s.vx ?? 0);
    uy += s.m * (s.vy ?? 0);
    uz += s.m * (s.vz ?? 0);
  }
  if (m > 0) [cx, cy, cz, ux, uy, uz] = [cx / m, cy / m, cz / m, ux / m, uy / m, uz / m];
  else [cx, cy, cz] = [stars[0].x, stars[0].y, stars[0].z];
  // The turning axis: the stars' own angular momentum, else +z.
  const L = spinOf(stars);
  const ln = Math.hypot(L[0], L[1], L[2]);
  const ax: [number, number, number] = ln > 0 ? [L[0] / ln, L[1] / ln, L[2] / ln] : [0, 0, 1];
  const ids: number[] = [];
  for (const s of stars) {
    const [x, y, z] = [s.x - cx, s.y - cy, s.z - cz];
    // Own velocity with the galaxy's drift taken out; its turning part (along axis x position) scaled by `spin`.
    let vx = (s.vx ?? 0) - ux;
    let vy = (s.vy ?? 0) - uy;
    let vz = (s.vz ?? 0) - uz;
    let tx = ax[1] * z - ax[2] * y;
    let ty = ax[2] * x - ax[0] * z;
    let tz = ax[0] * y - ax[1] * x;
    const tn = Math.hypot(tx, ty, tz);
    if (tn > 0 && spin !== 1) {
      tx /= tn;
      ty /= tn;
      tz /= tn;
      const along = vx * tx + vy * ty + vz * tz;
      vx += (spin - 1) * along * tx;
      vy += (spin - 1) * along * ty;
      vz += (spin - 1) * along * tz;
    }
    ids.push(addBody(w, { ...s, x: from[0] + x, y: from[1] + y, z: from[2] + z, vx: vx + velocity[0], vy: vy + velocity[1], vz: vz + velocity[2] }));
  }
  return ids;
}
