/**
 * TRUE SIZES 2, ARRIVING (docs/lanes/true-sizes, 2026-12-24): a world as big against its sun as it truly is. The engine's numbers have a world's radius in units of 12.5 Earths and a
 * sun's in units of one Sun (109.2 Earths: `cyclical/edit-model.ts` UNITS), and drew both alike: every world nine times too big for its sun.
 *
 * Here everything about a world is drawn `worldShare` as big, about its own middle: its disc, its rings, its moons and how far out they go, and how near the camera stands to it and may
 * come. So what is seen AT a world is the picture it always was; what changes is the way there (nine times nearer, `toWorld`) and how small it is from everywhere else. The numbers
 * bodies move by are untouched: only the drawing asks here, as with the true sun's and moons' distances (`stretch.ts`).
 * `TRUE_BODIES.on` is its one switch.
 */
import { NEAR_AS_MADE, setNearPlane, type Camera, type Vec } from './universe';
import { RATIOS } from './stretch';
import type { StarState } from './state';

export const TRUE_BODIES = { on: false };
/** 12.5 Earths over 109.2. */
export const WORLD_TRUE = 12.5 / 109.2;

/** How big a world and all about it is drawn, against how it was: 1 with the switch off, in STARFIELDPLUS, and with the orbits not at their true width. */
export const worldShare = (state: StarState): number => (TRUE_BODIES.on && state.features.omega === true && RATIOS.SUN !== 1 ? WORLD_TRUE : 1);

/** Following a world the camera comes that much nearer to all of it, and so does the nearest thing it can see (`NEAR_PLANE`). Asked before each step and each picture. */
export function setNear(state: StarState): void {
  const share = state.visit !== null && state.visit.planet >= 0 ? worldShare(state) : 1;
  setNearPlane(NEAR_AS_MADE * share);
}

/** How much of the way a flight keeps clear of the sun, of the distance between that sun and the world it goes to. */
const CLEAR = 0.3;
const LOOKS = 40;
const ease = (k: number): number => k * k * (3 - 2 * k);
const path: Vec = { x: 0, y: 0, z: 0 };

/**
 * The way to a world: nearer to it by the same share every moment, from wherever the flight set off, so it grows evenly from a spark to what it is on arrival and nothing leaps; round
 * it meanwhile from the side come from to the side arrived at. Where that way would pass close by the sun it bows aside, little by little, and back.
 * `from` where it set off, `at` the world, `sun` its sun, `f` the way the view looks on arrival, `distance` how far off it ends, `arrive` 0 to 1.
 */
export function toWorld(camera: Camera, from: Vec, at: Vec, sun: Vec, f: Vec, distance: number, arrive: number): void {
  const [ax, ay, az] = [from.x - at.x, from.y - at.y, from.z - at.z];
  const start = Math.max(1e-9, Math.hypot(ax, ay, az));
  const [ux, uy, uz] = [ax / start, ay / start, az / start];
  const cos = Math.max(-1, Math.min(1, -(ux * f.x + uy * f.y + uz * f.z)));
  let [px, py, pz] = [-f.x - ux * cos, -f.y - uy * cos, -f.z - uz * cos];
  let side = Math.hypot(px, py, pz);
  if (side < 1e-6) {
    [px, py, pz] = Math.abs(uy) < 0.9 ? [-uz, 0, ux] : [0, uz, -uy];
    side = Math.hypot(px, py, pz);
  }
  const angle = Math.acos(cos);
  const place = (k: number, out: Vec): void => {
    const far = Math.exp(Math.log(start) * (1 - k) + Math.log(distance) * k);
    const [c, s] = [Math.cos(angle * k) * far, (Math.sin(angle * k) * far) / side];
    [out.x, out.y, out.z] = [at.x + ux * c + px * s, at.y + uy * c + py * s, at.z + uz * c + pz * s];
  };
  const gap = Math.hypot(at.x - sun.x, at.y - sun.y, at.z - sun.z);
  // Where the way comes nearest the sun (after it sets off and before it ends).
  let [near, when] = [Infinity, 0];
  let [mx, my, mz] = [0, 0, 0];
  const look = (k: number): void => {
    place(k, path);
    const [x, y, z] = [path.x - sun.x, path.y - sun.y, path.z - sun.z];
    const off = Math.hypot(x, y, z);
    if (off < near) [near, when, mx, my, mz] = [off, k, x, y, z];
  };
  for (let n = 0; n <= LOOKS; n += 1) look(n / LOOKS);
  // (And closer in on it, between the two looks either side.)
  for (let by = 0.5 / LOOKS, n = 0; n < 12; by /= 2, n += 1) {
    const mid = when;
    look(Math.max(0, mid - by));
    look(Math.min(1, mid + by));
  }
  const k = ease(arrive);
  place(k, path);
  const clear = CLEAR * gap;
  if (near < clear && when > 0 && when < 1) {
    // (Straight through its middle: aside by the way square to the flight that is nearest level.)
    if (near < clear * 1e-3) [mx, my, mz] = [-uz, 0, ux];
    const off = Math.max(1e-9, Math.hypot(mx, my, mz));
    const bow = (clear - near) * (k < when ? ease(k / when) : ease((1 - k) / (1 - when)));
    [path.x, path.y, path.z] = [path.x + (mx / off) * bow, path.y + (my / off) * bow, path.z + (mz / off) * bow];
  }
  [camera.x, camera.y, camera.z] = [path.x, path.y, path.z];
}

/** How many seconds a flight to a world takes at the least: so many a time it comes e times nearer, so that it is never more than a sixth nearer in a picture. */
const SECONDS_EACH = 0.24;
export const flightLeast = (from: number, to: number): number => SECONDS_EACH * Math.log(Math.max(1, from / Math.max(1e-9, to)));
