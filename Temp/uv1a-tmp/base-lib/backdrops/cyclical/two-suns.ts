import { placeOnOrbit } from '../starfieldplus/universe';
import type { StarSystem, Vec } from '../starfieldplus/universe';
import { lightOfSun } from '../starfieldplus/beacons';
import { kelvinOf } from './variety';
import type { VariedSystem } from './variety';

/**
 * SCALE STRETCH card V2, TWO SUNS IN ONE SKY (the thinker's SCALE-STRETCH.md sections 19.3 and 20, card 12; Luke, 2026-12-12:
 * "imagine tattoine with two suns"). Pure numbers for the sky to read, not wired yet (the owning lane's call sites are in
 * Temp/api-lane/REPORT-api1213-twosuns.md): what a world lit by a pair of suns gets.
 *  1. LIGHT from every sun: `lightsAt` gives each sun's own direction, its share of the light and how big it is in the sky;
 *     `litValue` is the lit-side number of a pixel of the world (each sun lights its own side; a dim second sun lights only the
 *     part facing it nearly straight), so two lit sides can show and two shadows fall.
 *  2. BOTH SUNS TRUE-SIZED in the world's sky: `lights[i].angular` is the sun's own angular radius (radians) from where the
 *     world is, from its radius and distance alone, whatever the other sun is. (At SUN 1: the universe's own sun sizes; G2's
 *     ramp comes later and multiplies `radius` here, nothing else.)
 *  3. The pair's far SPARK is one cell for each sun (`sparkCells`): two cells of two colours (heats), never merged into one.
 * A system with no companions is one sun at the origin: one light with share 1 and `rel` 1, `litValue` is the plain
 * `n . l` (nothing taken off it), `sparkCells` is one cell on the sun, so the caller's existing single-sun path stands.
 * Sums by light, as `starfieldplus/warmth.ts` does for the climate (suns add; each at its own distance). Never writes to its
 * input; no clock, no random.
 */

/** One sun of a system: its place from the system's first sun (units), its size (units) and heat (0 cool red to 1 hot blue). */
export type Sun = { x: number; y: number; z: number; radius: number; heat: number; light: number };

/** What one sun is to a place: the unit direction toward it, its distance, its angular radius, its share of the light. */
export type SunLight = {
  dx: number;
  dy: number;
  dz: number;
  dist: number;
  /** Radians: asin(radius / distance), the sun's own, true. */
  angular: number;
  heat: number;
  /** Light there (the sun's light over the square of the distance). */
  irradiance: number;
  /** Its share of all the light there (sums to 1). */
  share: number;
  /** Its light over the brightest sun's there (1 for the brightest). */
  rel: number;
};

/** How much a sun's side-lit part is cut back for being dimmer than the brightest there (0 for the brightest). */
export const DIM_COST = 0.6;
/** Never nearer than this to a sun, units (a world on a sun's centre has no direction; it is taken the way up). */
const MOST_NEAR = 1e-9;

/** Every sun of the system at `time`: the first at the origin, the companions on their own rails round it. */
export function sunsOf(system: StarSystem | VariedSystem, time: number): Sun[] {
  const first: Sun = { x: 0, y: 0, z: 0, radius: system.radius, heat: system.heat, light: lightOfSun(system.radius, kelvinOf(system.heat)) };
  const suns = [first];
  const companions = (system as VariedSystem).companions;
  if (companions === undefined) return suns;
  const at: Vec = { x: 0, y: 0, z: 0 };
  for (const c of companions) {
    placeOnOrbit(c.orbit, time, at);
    suns.push({ x: at.x, y: at.y, z: at.z, radius: c.radius, heat: c.heat, light: lightOfSun(c.radius, kelvinOf(c.heat)) });
  }
  return suns;
}

/** Each sun's light on the place `at` (units from the system's first sun): direction, true size in the sky, share. */
export function lightsAt(suns: readonly Sun[], at: Vec): SunLight[] {
  const out: SunLight[] = [];
  let total = 0;
  let most = 0;
  for (const s of suns) {
    const vx = s.x - at.x;
    const vy = s.y - at.y;
    const vz = s.z - at.z;
    const d = Math.hypot(vx, vy, vz);
    const near = d < MOST_NEAR;
    const irradiance = s.light / Math.max(d * d, MOST_NEAR);
    total += irradiance;
    if (irradiance > most) most = irradiance;
    out.push({
      dx: near ? 0 : vx / d,
      dy: near ? 1 : vy / d,
      dz: near ? 0 : vz / d,
      dist: d,
      angular: near ? Math.PI / 2 : Math.asin(Math.min(1, s.radius / d)),
      heat: s.heat,
      irradiance,
      share: 0,
      rel: 0,
    });
  }
  for (const l of out) {
    l.share = total > 0 ? l.irradiance / total : 1 / out.length;
    l.rel = most > 0 ? l.irradiance / most : 1;
  }
  return out;
}

/** The light all the suns give the place, in the first sun's light at distance 1 (suns add). */
export const totalLight = (lights: readonly SunLight[]): number => lights.reduce((sum, l) => sum + l.irradiance, 0);

/**
 * The lit-side number of a pixel of a world whose surface faces `(nx, ny, nz)` (the camera's frame, as the sun's direction is):
 * each sun's `n . l`, less the cut for being dimmer than the brightest there, the most of them. The caller's thresholds (a lit
 * side over 0.12, the dither under) stay as they are. One sun: its `n . l`, to the bit.
 */
export function litValue(lights: readonly SunLight[], nx: number, ny: number, nz: number): number {
  let best = -Infinity;
  for (let i = 0; i < lights.length; i += 1) {
    const l = lights[i];
    const v = nx * l.dx + ny * l.dy + nz * l.dz - (1 - l.rel) * DIM_COST;
    if (v > best) best = v;
  }
  return best;
}

/** One cell of the far SPARK: its place in cells from the system's first sun's cell, its sun's heat and how bright (0 to 1). */
export type SparkCell = { dx: number; dy: number; heat: number; light: number };

/**
 * The far SPARK of a system: one cell for each sun, in that sun's own heat (so a pair is two cells of two colours). The first
 * sun's cell is the system's own (0, 0). A companion's cell is where its place from the first sun falls on the screen
 * (`right`, `up`: the camera's axes; `cellsPerUnit` the scale), rounded to a whole cell; where that is on a cell already used (a
 * pair too close to tell apart from afar) it steps to the next cell along the way it lies, so two suns are never one cell.
 */
export function sparkCells(suns: readonly Sun[], cellsPerUnit: number, right: Vec, up: Vec): SparkCell[] {
  const cells: SparkCell[] = [];
  const most = suns.reduce((m, s) => Math.max(m, s.light), 0);
  const used = new Set<string>();
  suns.forEach((s, i) => {
    const ex = (s.x * right.x + s.y * right.y + s.z * right.z) * cellsPerUnit;
    const ey = (s.x * up.x + s.y * up.y + s.z * up.z) * cellsPerUnit;
    let dx = i === 0 ? 0 : Math.round(ex);
    let dy = i === 0 ? 0 : Math.round(ey);
    if (i > 0) {
      // The way it lies, for a step: along the longer of its two offsets, a whole cell, or to the right if it is on the first.
      const stepX = Math.abs(ex) >= Math.abs(ey);
      const sign = (stepX ? ex : ey) < 0 ? -1 : 1;
      for (let tries = 0; used.has(`${dx},${dy}`) && tries < 8; tries += 1) {
        if (stepX) dx += sign;
        else dy += sign;
      }
    }
    used.add(`${dx},${dy}`);
    cells.push({ dx, dy, heat: s.heat, light: most > 0 ? 0.4 + 0.6 * (s.light / most) : 1 });
  });
  return cells;
}
