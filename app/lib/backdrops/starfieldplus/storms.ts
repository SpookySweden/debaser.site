/**
 * STORMS YOU CAN FOLLOW (R1205-20, I:\DEBASER\sessions\ideas\starfield.md; Luke, 2026-12-05, brought forward): the storms of the
 * planet followed, found in its own weather (`climate.ts`: where its storm cells gather), each with a faint dotted ring on the
 * planet and a short name. A click on one (its ring, or its name on the page: `StormTags.tsx`) or FOLLOW rides it: the view
 * swings over it and comes down into the air under it, and keeps over it as it moves. When it dies the hold eases off and the
 * view stays where it is; a drag, the arrows, ESC or the next FOLLOW let go at once, and the wheel only changes the height.
 * ESC (BACK OUT too) lets go and does nothing else: the page gives a ride its ESC before any window (`StormTags.tsx`).
 *
 * Only a storm that has lasted `LASTS` is named. Going back (BACKWARDS) over weather already watched, a storm met again has the
 * name it had (`log`). Nothing random: a name comes from the planet, the moment and the place it was first seen.
 *
 * Inside CYCLICAL OMEGA's systems only (`features.omega`): STARFIELDPLUS is frozen (Luke, 2026-12-06, tag `starfieldplus-1`),
 * so its sky never calls these and its own storms stay empty.
 */
import { mix, pixel, type Box } from '../engine';
import { wheelLetGo } from '../even-wheel';
import { CELLS, LAT, LON, ready, type Climate, type Weather } from './climate';
import { laidOn } from './on-page';
import { hash } from './sky';
import type { Book, Law } from './storm-record';
import type { CameraBasis, TerrainCamera } from './terrain/camera';
import { eyeSky, isEyeBody } from './terrain/eye';
import { planetFrame, turnBody, type Facing } from './turns';
import { placeOnOrbit, type StarSystem, type Vec } from './universe';

/** The gate: off, no storm is watched, ringed or named. */
export const STORMS = { on: true };

/** What a click on a storm's name sends the sky: this, then the name. With no name it lets go of the one ridden, and only that. */
export const STORM_ACTION = 'storm:';

/** The most storms watched on a planet at once, and how far apart two must be (radians). */
const MOST = 3;
const APART = 0.7;
/** A storm is noticed from this much of it (the grid's storm, blurred over a cell each way) and over under this for `GRACE` steps. */
const NOTICED = 0.14;
const DIES = 0.07;
export const GRACE = 10;
/** Steps of the weather (a tenth of a second at TIME 1) one must last before it is ringed and named. */
export const LASTS = 25;
/** How far round its middle a storm's cells are looked for (radians), and the share of the way it is moved to them a step. */
const REACH = 0.35;
const MOVES = 0.2;
/** The least and the most its ring is from its middle (radians). */
const RING = { least: 0.15, most: 0.34 };
/** Seconds for a ring to come in, to go when its storm is over, and to go when the storm was being ridden (so it can be read). */
const COMES = 1.2;
const GOES = 1.5;
const GOES_RIDDEN = 4;
/** A planet smaller than this on the screen (its radius, in cells) has no rings: they would be a knot of dots. */
const LEAST_DISC = 20;
/** The ride: seconds to take hold and to let go, how fast it may turn (radians a second), how fast it comes down (the log of its height a second). */
const HOLD = 1;
const LETS_GO = 1.6;
const TURNS = 0.8;
const DOWN = 1.1;
/** How low it comes: a share of SKYLINE's nearness (down in the air's lights), and over TERRAIN's ground, in radii (under its cloud deck, 0.022 up). */
const LOW_AIR = 0.6;
const LOW_GROUND = 0.013;
/** Keeping up: how far behind it may fall (radians) before it hurries, how fast at most over the low ground (radians a second); and the share of being over it under which it climbs till it has it again, and to what height at most over TERRAIN's ground. */
const BEHIND = 0.1;
const HURRY = 0.4;
const KEEPS = 0.5;
const CLIMBS_TO = 0.25;
/** A name on the page (`.storm-tag`), in screen pixels: a letter's width, its line's height, and the padding round it both ways; and the same of the line under the ridden one's that says how to leave. */
const LETTER = 13.2;
const LINE = 30;
const PAD = 8;
const HINT_LETTER = 10.6;
const HINT_LINE = 24;
/** How to leave a storm, under the name of the one ridden (`StormTags.tsx`). */
export const LEAVE_WORDS = 'ESC OR DRAG TO LEAVE';
const COVERED = 8;

export type Storm = {
  name: string;
  /** Its middle on the weather's grid, as a unit vector. */
  x: number;
  y: number;
  z: number;
  /** How far its ring is from its middle (radians), and its strongest cell (the grid's 0 to 1). */
  size: number;
  top: number;
  /** Steps of the weather it has been watched for, and for how many on end it has been all but gone. */
  seen: number;
  weak: number;
  over: boolean;
  /** Ridden till it was over (a ride let go of by hand is not): its name says so. */
  ridden: boolean;
  /** How much of its ring and its name shows, 0 to 1. */
  light: number;
  /** ONE TIME: what it is for everybody (`storm-record.ts`); none: watched from your own coming, as ever. */
  law?: Law;
};
type Ride = { storm: Storm; /** How firmly it holds, 0 to 1. */ grip: number; /** Its height is the ride's (a roll of the wheel makes it yours). */ down: boolean; /** The height you chose, while it climbs to keep up: it comes back down to that (the orbit's zoom, or over TERRAIN's ground). */ low: { ground: boolean; at: number } | null; /** How nearly over it, 0 to 1. */ over: number };
/**
 * A storm's name as the page writes it: where (in cells), how much of it shows, whether the view is riding it (or was, till it
 * was over) and whether it is over. `held`: the ride has the view now, so ESC is the ride's.
 */
export type StormTag = { name: string; x: number; y: number; light: number; riding: boolean; over: boolean; held: boolean };

export type Storms = {
  /** Whose storms (`system * 16 + planet`; -1: none), and the step of its weather they were last looked at. */
  key: number;
  tick: number;
  list: Storm[];
  /** Where each named storm was, now and then, so one met again going back keeps its name. */
  log: { tick: number; x: number; y: number; z: number; name: string }[];
  ride: Ride | null;
  /** ONE TIME: its past, worked out (`storm-record.ts`). */
  book?: Book | null;
  /** Whether the planet was last drawn by TERRAIN, which lays the weather's grid the other way round from the disc. */
  globe: boolean;
  tags: StormTag[];
  /** Whether the planet has been drawn close since the last step: names from before that are of a planet no longer there. */
  drawn: boolean;
  /** The picture its names' planet was drawn in, and by name the cells each one's ring (or its planet) was left in with their colours: all painted over since, something nearer covers it. */
  picture: Uint32Array | null;
  marked: Map<string, number[]>;
  /** For how many pictures on end each has been covered: its name goes at `COVERED`, so one that only brushes past does not flicker it. */
  under: Map<string, number>;
  /** Screen pixels a cell (`stormMarks` is told), for how much room a name takes. */
  cell: number;
  /** Each ring as last drawn (cells), for a click. */
  rings: { storm: Storm; x: number; y: number; r: number }[];
  /** Whether the page was last told of any. A new sky's starts true: its first word clears any names a sky before it left. */
  told: boolean;
  /** The storm you are in, all round you (`stormAir`). */
  air: Float32Array;
  /** INSIDE A STORM (`inside.ts`): the air's clock as last drawn, the way the wind goes and how far it has blown the cloud (the planet's frame); the flash now, the sky's clock as it struck, and how many there have been. */
  inside: { clock: number; way: [number, number, number]; blown: [number, number, number]; /** The storm the cloud goes with, where it stood, and how far it has carried its cloud over the ground. */ whose: string; stood: [number, number, number]; carried: [number, number, number]; flash: { slot: number; x: number; y: number; z: number; bolt: boolean; power: number }; struck: number; /** How long the flash has lasted, and the sky's clock as it was last asked. */ age: number; real: number; count: number; /** Its storms as shown, by name: gliding from one step of the weather to the next, their middles counted from under the sun. */ shown: Map<string, { x: number; y: number; z: number; size: number; top: number }>; /** The sky far behind the storm (`farSkyShut`): for how many pictures more it is left out, how many till it is looked for again, whether this one has it, the sky's clock as the storm was last looked through, and how much of the sky it left open at most when last looked for. */ far: { shut: number; wait: number; drawn: boolean; at: number; open: number; /** Whether it was left out until this look for it. */ was: boolean }; /** For how many pictures on end none of any storm has been in sight. */ none: number };
};
const makeInside = (): Storms['inside'] => ({ clock: NaN, way: [NaN, NaN, NaN], blown: [0, 0, 0], whose: '', stood: [0, 0, 0], carried: [0, 0, 0], flash: { slot: NaN, x: 0, y: 0, z: 0, bolt: false, power: 0 }, struck: -Infinity, age: Infinity, real: 0, count: 0, shown: new Map(), far: { shut: 0, wait: 0, drawn: true, at: NaN, open: 0, was: false }, none: 0 });

export const makeStorms = (): Storms => ({ key: -1, tick: NaN, list: [], log: [], ride: null, globe: false, tags: [], drawn: false, picture: null, marked: new Map(), under: new Map(), cell: 4, rings: [], book: null, told: true, air: new Float32Array(0), inside: makeInside() });

/* ================================================================== finding them */

// Each cell of the grid as a unit vector (rows from the south pole, as `climate.ts` has them), and its share of the ground.
const AT = new Float32Array(CELLS * 3);
const SHARE = new Float32Array(CELLS);
for (let j = 0; j < LAT; j += 1) {
  const lat = -Math.PI / 2 + ((j + 0.5) * Math.PI) / LAT;
  for (let i = 0; i < LON; i += 1) {
    const lon = ((i + 0.5) * Math.PI * 2) / LON;
    const k = j * LON + i;
    AT[k * 3] = Math.cos(lat) * Math.cos(lon);
    AT[k * 3 + 1] = Math.sin(lat);
    AT[k * 3 + 2] = Math.cos(lat) * Math.sin(lon);
    SHARE[k] = Math.cos(lat);
  }
}
const soft = new Float32Array(CELLS);

/** The grid's storm, each cell shared with those round it: a storm is a place, not a cell that flickers. */
function soften(storm: Float32Array): void {
  for (let j = 0; j < LAT; j += 1) {
    for (let i = 0; i < LON; i += 1) {
      let sum = 0;
      let all = 0;
      for (let dj = j === 0 ? 0 : -1; dj <= (j === LAT - 1 ? 0 : 1); dj += 1) {
        for (let di = -1; di <= 1; di += 1) {
          const weight = (dj === 0 ? 2 : 1) * (di === 0 ? 2 : 1);
          sum += weight * storm[(j + dj) * LON + ((i + di + LON) % LON)];
          all += weight;
        }
      }
      soft[j * LON + i] = sum / all;
    }
  }
}

const cosTo = (k: number, s: { x: number; y: number; z: number }): number => AT[k * 3] * s.x + AT[k * 3 + 1] * s.y + AT[k * 3 + 2] * s.z;

const FIRST = ['KA', 'VO', 'RE', 'MI', 'SU', 'TO', 'NE', 'DA', 'ZI', 'LO', 'HA', 'BE', 'OR', 'AL', 'IN', 'EL'];
const LAST = ['RA', 'LIN', 'VEN', 'DO', 'SKA', 'NU', 'MIR', 'TA', 'GO', 'REL', 'NA', 'SHI', 'BO', 'VAR', 'KEN', 'SA'];

/** A new storm's name: the one it had when it was last watched here, else one of its own. */
function nameFor(storms: Storms, tick: number, k: number): string {
  const taken = (name: string) => storms.list.some((one) => one.name === name);
  let met = '';
  let nearest = Math.cos(0.6);
  for (const was of storms.log) if (Math.abs(was.tick - tick) <= 15 && cosTo(k, was) > nearest && !taken(was.name)) [met, nearest] = [was.name, cosTo(k, was)];
  if (met !== '') return met;
  for (let salt = 0; ; salt += 1) {
    const name = FIRST[Math.floor(hash(storms.key, tick, k * 8 + salt) * FIRST.length)] + LAST[Math.floor(hash(storms.key, k, tick * 8 + salt) * LAST.length)];
    if (!taken(name) || salt > 20) return name;
  }
}

/** One look at the weather: each storm watched moved to where its cells are, those gone let go, new ones noticed. */
export function watch(storms: Storms, grid: Pick<Climate, 'tick' | 'storm'>): void {
  const steps = Number.isNaN(storms.tick) ? 1 : Math.min(GRACE, Math.abs(grid.tick - storms.tick));
  soften(grid.storm);
  for (const s of storms.list) {
    if (s.over) continue;
    let [x, y, z, mass, top, raw, wide] = [0, 0, 0, 0, 0, 0, 0];
    for (let k = 0; k < CELLS; k += 1) {
      if (cosTo(k, s) < Math.cos(REACH)) continue;
      const weight = soft[k] * soft[k] * SHARE[k];
      x += AT[k * 3] * weight;
      y += AT[k * 3 + 1] * weight;
      z += AT[k * 3 + 2] * weight;
      mass += weight;
      top = Math.max(top, soft[k]);
      raw = Math.max(raw, grid.storm[k]);
    }
    s.seen += steps;
    s.weak = top < DIES ? s.weak + steps : 0;
    s.over = s.weak >= GRACE;
    if (s.over || mass <= 0) continue;
    for (let k = 0; k < CELLS; k += 1) if (soft[k] >= top * 0.6 && cosTo(k, s) >= Math.cos(REACH)) wide += SHARE[k];
    const length = Math.hypot(x, y, z) || 1;
    const part = 1 - (1 - MOVES) ** steps;
    [x, y, z] = [s.x + (x / length - s.x) * part, s.y + (y / length - s.y) * part, s.z + (z / length - s.z) * part];
    const l = Math.hypot(x, y, z) || 1;
    [s.x, s.y, s.z] = [x / l, y / l, z / l];
    // Round the cells more than half as strong as its strongest.
    const size = Math.sqrt((wide * (Math.PI / LAT) * ((Math.PI * 2) / LON)) / Math.PI) * 1.1;
    s.size += (Math.min(RING.most, Math.max(RING.least, size)) - s.size) * part;
    s.top += (raw - s.top) * part;
  }
  // Two run together are one: the one ridden, else the one watched longer.
  const ridden = storms.ride?.storm;
  for (const a of storms.list) for (const b of storms.list) if (a !== b && b !== ridden && !a.over && !b.over && (a === ridden || a.seen >= b.seen) && a.x * b.x + a.y * b.y + a.z * b.z > Math.cos(0.3)) b.over = true;
  while (storms.list.filter((s) => !s.over).length < MOST) {
    let best = -1;
    for (let k = 0; k < CELLS; k += 1) if (soft[k] >= NOTICED && (best < 0 || soft[k] > soft[best]) && storms.list.every((s) => cosTo(k, s) < Math.cos(APART))) best = k;
    if (best < 0) break;
    storms.list.push({ name: nameFor(storms, grid.tick, best), x: AT[best * 3], y: AT[best * 3 + 1], z: AT[best * 3 + 2], size: RING.least, top: grid.storm[best], seen: 0, weak: 0, over: false, ridden: false, light: 0 });
  }
  if (grid.tick % 10 === 0) {
    for (const s of storms.list) if (!s.over && s.seen >= LASTS) storms.log.push({ tick: grid.tick, x: s.x, y: s.y, z: s.z, name: s.name });
    if (storms.log.length > 400) storms.log.splice(0, storms.log.length - 400);
  }
}

type Follows = { system: number; planet: number; arrive: number };

/** A step (a sixtieth of a second): the followed planet's storms watched, their rings coming in or going. */
export function stepStorms(storms: Storms, weather: Weather, visit: Follows | null, clock: number, systems: readonly StarSystem[]): void {
  const key = STORMS.on && visit !== null && visit.planet >= 0 ? visit.system * 16 + visit.planet : -1;
  if (key !== storms.key) Object.assign(storms, makeStorms(), { key, told: storms.told, cell: storms.cell });
  storms.drawn = false;
  if (key < 0 || visit === null || visit.arrive < 1) return;
  for (const s of storms.list) {
    if (s.over) s.light = Math.max(0, s.light - 1 / 60 / (s.ridden ? GOES_RIDDEN : GOES));
    else if (s.seen >= LASTS) s.light = Math.min(1, s.light + 1 / 60 / COMES);
  }
  storms.list = storms.list.filter((s) => !s.over || s.light > 0);
  const grid = weather.grids.get(key);
  // (Its air taken away in EDIT, or the weather off: every storm with it.)
  if (grid === undefined) for (const s of storms.list) s.over = true;
  if (!ready(grid, clock, visit.planet) || grid.tick === storms.tick) return;
  // (EYE WORLDS: its storms are where they are drawn, gathered over its living ring: `terrain/eye.ts`.)
  const eyed = isEyeBody(turnBody(systems, visit.system, visit.planet));
  watch(storms, eyed ? { tick: grid.tick, storm: eyeSky({ cloud: grid.cloud, storm: grid.storm, rows: LAT, cols: LON, sunAt: grid.sunAt }).storm } : grid);
  storms.tick = grid.tick;
}

/* ================================================================== where they are */

const on: Vec = { x: 0, y: 0, z: 0 };
/**
 * A spot of the weather's grid (a unit vector) on the planet, in the planet's own frame, where its clouds are drawn: the
 * grid's sun laid over the planet's (`sunX`, `sunZ`: toward it). TERRAIN's globe and the plain disc lay the grid's columns
 * opposite ways round from there (`globe.ts` cloudAt, `closeup.ts` cloudDisc); the ring follows the one that drew the planet.
 */
export function onGround(x: number, y: number, z: number, grid: Pick<Climate, 'sunAt'>, sunX: number, sunZ: number, globe: boolean): Vec {
  const across = Math.hypot(x, z);
  const from = Math.atan2(z, x) - grid.sunAt;
  const lon = Math.atan2(sunZ, sunX) + (globe ? from : -from);
  on.x = across * Math.cos(lon);
  on.y = -y;
  on.z = across * Math.sin(lon);
  return on;
}

/** The universe's own frame as a facing frame (x right, y down, z away). */
const FACE: Facing = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
const M = new Float64Array(9);
const orbit: Vec = { x: 0, y: 0, z: 0 };
/** What the ride reads of the sky: the systems, the world's clock and the orbits' time. */
export type Sky = { systems: readonly StarSystem[]; weather: Weather; clock: number; time: number };

/** Where the ridden storm is in the planet's own frame now (and `M` the planet's frame in the universe's); null: not known. */
function riddenAt(storms: Storms, sky: Sky, globe: boolean): Vec | null {
  const grid = sky.weather.grids.get(storms.key);
  const [system, planet] = [storms.key >> 4, storms.key & 15];
  const rail = sky.systems[system]?.planets[planet];
  if (grid === undefined || rail === undefined || storms.ride === null) return null;
  placeOnOrbit(rail, sky.time, orbit);
  planetFrame(M, 0, sky.systems, system, planet, sky.clock, sky.time, FACE);
  const [sx, sy, sz] = [-orbit.x, orbit.y, -orbit.z];
  const s = storms.ride.storm;
  return onGround(s.x, s.y, s.z, grid, M[0] * sx + M[1] * sy + M[2] * sz, M[6] * sx + M[7] * sy + M[8] * sz, globe);
}

/* ================================================================== riding one */

/** A hand, or another key, takes the view back from the ride. */
function letGo(storms: Storms): void {
  if (storms.ride !== null) storms.ride.storm.ridden = false;
  storms.ride = null;
}

/** The ride's hold this step: easing in, easing off once its storm is over; null when there is none (any more). */
function holdOf(storms: Storms, taken: boolean): Ride | null {
  if (taken) letGo(storms);
  const ride = storms.ride;
  if (ride === null) return null;
  ride.grip = ride.storm.over ? ride.grip - 1 / 60 / LETS_GO : Math.min(1, ride.grip + 1 / 60 / HOLD);
  if (ride.grip <= 0) storms.ride = null;
  return storms.ride;
}

/**
 * The share of an angle `off` still to go that a step turns, `high` radii over the ground (slower the lower: the ground flies
 * past; but one falling behind hurries, so a storm at TIME's fastest does not leave it).
 */
const turnShare = (off: number, grip: number, high: number): number => (off < 1e-6 ? 0 : Math.min(1, (Math.min(off * 2.2, TURNS, 3.2 * high + Math.min(HURRY, Math.max(0, off - BEHIND) * 2.2)) * grip) / 60 / off));
/** How nearly over the storm a view `off` radians from it is: it comes down only as it gets there. */
const overIt = (off: number): number => Math.max(0, 1 - off / 0.5);
/**
 * How its height goes (-1: down at its fastest): down while it is over the storm, and up a little when it is losing it, from
 * where it can turn faster (and, over a gas world, nearer a pole than the low view may look).
 */
const sinks = (over: number): number => (over >= KEEPS ? (KEEPS - over) / (1 - KEEPS) : (0.5 * (KEEPS - over)) / KEEPS);

/** How low the ride comes now: `least` while its height is its own, the height you chose while it is coming back to that; null: it stays as it is. */
const lowest = (ride: Ride, ground: boolean, least: number): number | null => (ride.down ? least : ride.low?.ground === ground ? ride.low.at : null);

/**
 * The orbit's camera riding (a step of the visit): its heading and pitch turned to stand over the storm, its zoom brought down
 * into the air. `skyline`: the zoom that puts it at SKYLINE. `taken`: a hand is turning the view, which ends the ride.
 */
export function rideOrbit(storms: Storms, sky: Sky, visit: { yaw: number; pitch: number; zoom: number; shown: number }, skyline: number, pitchMost: number, taken: boolean): void {
  const ride = holdOf(storms, taken);
  if (ride === null) return;
  const at = riddenAt(storms, sky, storms.globe);
  if (at === null) return;
  // Out of the planet's frame into the universe's (the frame's y is down).
  const [ux, uy, uz] = [M[0] * at.x + M[3] * at.y + M[6] * at.z, -(M[1] * at.x + M[4] * at.y + M[7] * at.z), M[2] * at.x + M[5] * at.y + M[8] * at.z];
  const yaw = Math.atan2(-ux, -uz);
  const pitch = Math.max(-pitchMost, Math.min(pitchMost, Math.asin(Math.max(-1, Math.min(1, -uy)))));
  const across = Math.atan2(Math.sin(yaw - visit.yaw), Math.cos(yaw - visit.yaw));
  const up = pitch - visit.pitch;
  const off = Math.hypot(across * Math.cos(visit.pitch), up);
  const near = visit.shown / Math.max(1e-9, skyline);
  const high = near >= 1 ? 1.1 * near - 1 : 0.1 * near;
  const share = turnShare(off, ride.grip, high);
  visit.yaw += across * share;
  visit.pitch += up * share;
  ride.over = overIt(off);
  const by = (DOWN / 60) * ride.grip * sinks(ride.over);
  if (by > 0) {
    if (visit.zoom >= skyline) return;
    if (!ride.down && ride.low === null) ride.low = { ground: false, at: visit.zoom };
    visit.zoom = Math.min(skyline, visit.zoom * Math.exp(by));
    return;
  }
  const to = lowest(ride, false, skyline * LOW_AIR);
  // (Down to SKYLINE its nearness to the middle goes slower and slower, so its height over the ground comes down evenly.)
  if (to !== null) visit.zoom *= Math.exp(Math.min(0, Math.max(Math.log(to / visit.zoom), by * (near >= 1 ? high / (1 + high) : 1))));
}

/** Turns a vector about a unit axis. */
function turn(v: Float64Array, ax: number, ay: number, az: number, angle: number): void {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  const k = (ax * v[0] + ay * v[1] + az * v[2]) * (1 - c);
  const [x, y, z] = [v[0] * c + (ay * v[2] - az * v[1]) * s + ax * k, v[1] * c + (az * v[0] - ax * v[2]) * s + ay * k, v[2] * c + (ax * v[1] - ay * v[0]) * s + az * k];
  [v[0], v[1], v[2]] = [x, y, z];
}

/** TERRAIN's camera riding, near a rocky world of OMEGA's: the same, over its ground and down under its clouds. True while it rides. */
export function rideGround(storms: Storms, sky: Sky, c: TerrainCamera, taken: boolean): boolean {
  const ride = holdOf(storms, taken);
  if (ride === null) return false;
  const at = riddenAt(storms, sky, true);
  if (at === null) return true;
  const g = c.gAim;
  const [ax, ay, az] = [g[1] * at.z - g[2] * at.y, g[2] * at.x - g[0] * at.z, g[0] * at.y - g[1] * at.x];
  const sin = Math.hypot(ax, ay, az);
  const off = Math.atan2(sin, g[0] * at.x + g[1] * at.y + g[2] * at.z);
  if (sin > 1e-9) {
    const angle = off * turnShare(off, ride.grip, Math.exp(c.lh));
    for (const v of [c.gAim, c.tAim]) turn(v, ax / sin, ay / sin, az / sin, angle);
  }
  // (Never left to drift over the land by itself meanwhile.)
  c.idle = 0;
  ride.over = overIt(off);
  const by = (DOWN / 60) * ride.grip * sinks(ride.over);
  if (by > 0) {
    if (!ride.down && ride.low === null) ride.low = { ground: true, at: Math.exp(c.lhAim) };
    c.lhAim += Math.max(0, Math.min(Math.log(CLIMBS_TO) - c.lhAim, by));
    return true;
  }
  const to = lowest(ride, true, LOW_GROUND);
  if (to !== null) c.lhAim += Math.min(0, Math.max(Math.log(to) - c.lhAim, by));
  return true;
}

/** Sets off for a storm (again, for the one already ridden: down to it from wherever the view is now). */
function rideTo(storms: Storms, storm: Storm): boolean {
  // (EVEN WHEEL: what was still to be rolled is the ride's now, and no roll: else its whole way down was taken for one.)
  wheelLetGo();
  if (storms.ride?.storm === storm) storms.ride.down = true;
  else {
    letGo(storms);
    storms.ride = { storm, grip: 0, down: true, low: null, over: 0 };
    storm.ridden = true;
  }
  return true;
}

const HEIGHTS = new Set(['wheel-in', 'wheel-out', 'zoom-in', 'zoom-out']);
const LETS = new Set(['left', 'right', 'up', 'down', 'follow', 'next', 'nearest', 'big', 'unseen']);

/**
 * A key of the sky's, before it does anything else: a storm's name rides it, FOLLOW rides the strongest one named here (pressed
 * again it goes on round the planets, as ever), the wheel takes over the ride's height, and any other way of moving the view
 * ends it. ESC and BACK OUT (`wide`) end it and no more: the next one climbs, or leaves. True when the key was the storms' alone.
 */
export function stormAct(storms: Storms, action: string, visit: Follows | null): boolean {
  const here = visit !== null && visit.arrive >= 1 && storms.key === visit.system * 16 + visit.planet;
  const named = here ? storms.list.filter((s) => !s.over && s.seen >= LASTS) : [];
  if (action.startsWith(STORM_ACTION)) {
    const asked = named.find((s) => s.name === action.slice(STORM_ACTION.length));
    if (asked !== undefined) rideTo(storms, asked);
    else if (action === STORM_ACTION) letGo(storms);
    return true;
  }
  if (action === 'wide' && storms.ride !== null) {
    letGo(storms);
    return true;
  }
  if (action === 'follow' && storms.ride === null && named.length > 0) return rideTo(storms, named.reduce((best, s) => (s.top > best.top ? s : best)));
  if (HEIGHTS.has(action) && storms.ride !== null) Object.assign(storms.ride, { down: false, low: null });
  if (LETS.has(action)) letGo(storms);
  return false;
}

/** The storm whose ring a click there is in (the nearest); not the one ridden, whose ring is all round you. Null: none. */
function ringAt(storms: Storms, x: number, y: number): Storm | null {
  let best: Storm | null = null;
  let bestGap = Infinity;
  for (const ring of storms.rings) {
    const gap = Math.hypot(ring.x - x, ring.y - y);
    if (!ring.storm.over && ring.storm !== storms.ride?.storm && gap <= ring.r + 2 && gap < bestGap) [best, bestGap] = [ring.storm, gap];
  }
  return best;
}

/** A click on the planet: the storm whose ring it landed in is ridden. False: none there. */
export function stormUnder(storms: Storms, x: number, y: number): boolean {
  const storm = ringAt(storms, x, y);
  return storm !== null && rideTo(storms, storm);
}

/** Whether a press there is for a storm's ring, and so not for the planet's EDIT card (`../cyclical/dive.ts`). */
export const stormRingAt = (storms: Storms | undefined, x: number, y: number): boolean => storms !== undefined && ringAt(storms, x, y) !== null;

/**
 * The weather the air's lights and sounds read (`sky.ts`): riding, the storm is all round you (what is in sight from in there is
 * all inside it), as strong as it is at its strongest, so its lightning flickers about you; else the planet's, untouched.
 */
export function stormAir(storms: Storms, grid: Climate): Climate {
  const ride = storms.ride;
  if (ride === null) return grid;
  if (storms.air.length !== CELLS) storms.air = new Float32Array(CELLS);
  storms.air.fill(ride.storm.top * ride.grip * ride.over);
  return { ...grid, storm: storms.air };
}

/* ================================================================== drawing them */

/** The planet as it was just drawn: its disc (cells), the angle it is seen to, its frame and its light, and how it was drawn. */
export type StormView = {
  cx: number;
  cy: number;
  r: number;
  cap: number;
  frame: ArrayLike<number>;
  lx: number;
  ly: number;
  lz: number;
  globe: boolean;
  /** Through TERRAIN's camera (in the planet's frame) instead of as a disc, with half the screen's height as an angle. */
  camera: CameraBasis | null;
  fovHalf: number;
  /** Where the bare patch of desk is, for the name of the storm you are in. */
  aim: { x: number; y: number; r: number };
  /** Where the windows are: no name is written over one. */
  solids: readonly Box[];
  /** No dotted outline, at any distance: on a gas world one goes down into (`gas/`) a storm is told by its own swirl and tone. Its name stays, and a click where its ring would be. */
  bare?: boolean;
};

export const seen = { x: 0, y: 0 };
/** Where a spot of the ground (a unit vector, the planet's frame) is on the screen; false when it is round the far side. */
export function project(v: StormView, w: number, h: number, qx: number, qy: number, qz: number): boolean {
  const b = v.camera;
  if (b !== null) {
    // Past the horizon, or behind the view.
    if (qx * b.px + qy * b.py + qz * b.pz < 1) return false;
    const [dx, dy, dz] = [qx - b.px, qy - b.py, qz - b.pz];
    const depth = dx * b.fx + dy * b.fy + dz * b.fz;
    if (depth <= 1e-6) return false;
    const scale = h / 2 / Math.tan(v.fovHalf) / depth;
    seen.x = w / 2 + (dx * b.rx + dy * b.ry + dz * b.rz) * scale;
    seen.y = h / 2 + (dx * b.dx + dy * b.dy + dz * b.dz) * scale;
    return true;
  }
  const f = v.frame;
  const [gx, gy, gz] = [f[0] * qx + f[3] * qy + f[6] * qz, f[1] * qx + f[4] * qy + f[7] * qz, f[2] * qx + f[5] * qy + f[8] * qz];
  // As `closeup.ts` makeCap spreads the part in sight over the disc: an even share of the angle for each share of the radius's.
  const angle = Math.acos(Math.max(-1, Math.min(1, -gz)));
  if (angle > v.cap) return false;
  const out = Math.sin(angle / (v.cap / (Math.PI / 2))) / Math.max(1e-9, Math.hypot(gx, gy));
  seen.x = v.cx + gx * out * v.r;
  seen.y = v.cy + gy * out * v.r;
  return true;
}

/** The room a storm's name takes with its foot there, in cells: it stands on `y`, from `x` on (`riding`: about `x`, with how to leave under it). */
function roomOf(cell: number, name: string, x: number, y: number, riding = false, over = false): Box {
  const hint = riding && !over;
  const letters = 'STORM '.length + name.length + (over ? ' IS OVER'.length : 0);
  const wide = (Math.max(letters * LETTER, hint ? LEAVE_WORDS.length * HINT_LETTER : 0) + PAD) / cell;
  const left = riding ? x - wide / 2 : x;
  return { x0: left, y0: y - (LINE + PAD + (hint ? HINT_LINE : 0)) / cell, x1: left + wide, y1: y };
}
/** Whether that room is clear of every window, and of every name written already. */
const clear = (solids: readonly Box[], room: Box): boolean => !solids.some((box) => room.x0 < box.x1 + 1 && room.x1 > box.x0 - 1 && room.y0 < box.y1 + 1 && room.y1 > box.y0 - 1);

/** The rings of the storms of the planet just drawn, and where their names go. */
export function stormRings(storms: Storms, weather: Weather, pixels: Uint32Array, w: number, h: number, white: number, view: StormView): void {
  storms.tags = [];
  storms.rings = [];
  storms.drawn = true;
  storms.picture = pixels;
  storms.marked.clear();
  storms.globe = view.globe;
  const grid = weather.grids.get(storms.key);
  if (grid === undefined || (view.camera === null && view.r < LEAST_DISC)) return;
  const f = view.frame;
  const [sunX, sunZ] = [f[0] * view.lx + f[1] * view.ly + f[2] * view.lz, f[6] * view.lx + f[7] * view.ly + f[8] * view.lz];
  const black = pixel(0, 0, 0);
  // The strongest one round the far side: named at the planet's edge when none is in sight, so there is always one to go to.
  let hid: { s: Storm; x: number; y: number } | null = null;
  // The windows, and each name's own room as it is written: the ridden one's first.
  const rooms = [...view.solids];
  const isRidden = (s: Storm): boolean => storms.ride?.storm === s || (s.over && s.ridden);
  const onScreen = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < w && y < h;
  /** Where a name wanted at `x`, `y` is written: pulled in whole from the screen's edge, and where another name is, a line higher or lower. Null: no room. */
  const put = (s: Storm, x: number, y: number, middle: boolean): { x: number; y: number } | null => {
    const want = roomOf(storms.cell, s.name, x, y, middle, s.over);
    const [wide, high] = [want.x1 - want.x0, want.y1 - want.y0];
    const x0 = Math.max(0, Math.min(w - wide, want.x0));
    const foot = Math.max(high, Math.min(h, y));
    for (const lines of middle ? [0] : [0, -1, 1, -2]) {
      const y1 = foot + lines * (high + 3);
      const room = { x0, y0: y1 - high, x1: x0 + wide, y1 };
      if (x0 + wide > w || room.y0 < 0 || y1 > h || !clear(rooms, room)) continue;
      rooms.push(room);
      return { x: x + x0 - want.x0, y: y1 };
    }
    return null;
  };
  const first = (s: Storm): number => (storms.ride?.storm === s ? 0 : isRidden(s) ? 1 : 2);
  for (const s of [...storms.list].sort((a, b) => first(a) - first(b))) {
    if (s.light <= 0) continue;
    const riding = isRidden(s);
    const { x: qx, y: qy, z: qz } = onGround(s.x, s.y, s.z, grid, sunX, sunZ, view.globe);
    // Two ways along the ground from its middle, square to each other.
    const flat = Math.hypot(qx, qz);
    const [ax, ay, az] = flat < 1e-4 ? [1, 0, 0] : [-qz / flat, 0, qx / flat];
    const [bx, by, bz] = [qy * az - qz * ay, qz * ax - qx * az, qx * ay - qy * ax];
    const [cos, sin] = [Math.cos(s.size), Math.sin(s.size)];
    const spot = (turned: number): boolean => {
      const [c, d] = [Math.cos(turned) * sin, Math.sin(turned) * sin];
      return project(view, w, h, qx * cos + ax * c + bx * d, qy * cos + ay * c + by * d, qz * cos + az * c + bz * d);
    };
    const middle = project(view, w, h, qx, qy, qz);
    const [mx, my] = [seen.x, seen.y];
    let reach = 0;
    if (middle) for (let n = 0; n < 8; n += 1) if (spot((n * Math.PI) / 4)) reach = Math.max(reach, Math.hypot(seen.x - mx, seen.y - my));
    // A dot every few cells (in twelves, so the count hardly ever changes as it grows).
    const dots = Math.min(96, Math.max(12, Math.round((reach * Math.PI * 2) / 4.5 / 12) * 12));
    let [tagX, tagY, best] = [NaN, NaN, -Infinity];
    const marked: number[] = [];
    for (let n = 0; n < dots; n += 1) {
      if (!spot((n * Math.PI * 2) / dots)) continue;
      const [x, y] = [Math.floor(seen.x), Math.floor(seen.y)];
      if (seen.x - seen.y > best) [tagX, tagY, best] = [seen.x, seen.y, seen.x - seen.y];
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      const i = y * w + x;
      // (A light dot with a dark one at its foot: it reads on the night side and on the brightest cloud, dithered or not.)
      // (The brighter what lies there the less it is darkened: on white cloud, where the light ones are lost, it is a dark shade of the cloud and no black speck.)
      // (The dark one on the planet only, never on the sky past its edge: no speck there darker than the page, `on-page.ts`.)
      if (view.bare === true) { marked.push(i, pixels[i]); continue; }
      pixels[i] = laidOn(pixels[i], mix(pixels[i], white, 0.9 * s.light));
      const foot = i + w + 1;
      const onPlanet = view.camera !== null || Math.hypot(x + 1.5 - view.cx, y + 1.5 - view.cy) <= view.r - 1;
      if (x + 1 < w && y + 1 < h && onPlanet && pixels[foot] !== 0) pixels[foot] = mix(pixels[foot], black, (0.9 - (0.27 * Math.max(pixels[foot] & 255, (pixels[foot] >>> 8) & 255, (pixels[foot] >>> 16) & 255)) / 255) * s.light);
      marked.push(i, pixels[i]);
    }
    storms.marked.set(s.name, marked);
    if (middle && !s.over) storms.rings.push({ storm: s, x: mx, y: my, r: reach });
    // Its name by the ring's top right; in it, with the ring wide round you or past the horizon, in the upper part of the desk's bare patch.
    if (riding && (!middle || Number.isNaN(tagX) || reach > view.aim.r * 0.7 || tagX >= w - 2 || tagY <= 2)) [tagX, tagY] = [view.aim.x, view.aim.y - view.aim.r * 0.55];
    else if (!middle || Number.isNaN(tagX)) {
      const [ex, ey] = [f[0] * qx + f[3] * qy + f[6] * qz, f[1] * qx + f[4] * qy + f[7] * qz];
      const edge = view.r / Math.max(1e-6, Math.hypot(ex, ey));
      if (view.camera === null && !s.over && (hid === null || s.top > hid.s.top)) hid = { s, x: view.cx + ex * edge, y: view.cy + ey * edge };
      continue;
    }
    // (With its ring all but out of sight, no name; the ridden one's, where a window is: in the bare patch, and with no room there either, not written.)
    if (!riding && !onScreen(mx, my) && !onScreen(tagX, tagY)) continue;
    const at = put(s, tagX, tagY, riding) ?? (riding ? put(s, view.aim.x, view.aim.y - view.aim.r * 0.55, true) : null);
    if (at !== null) storms.tags.push({ name: s.name, ...at, light: s.light, riding, over: s.over, held: storms.ride?.storm === s });
  }
  if (hid !== null) {
    // (No ring to go by: a dozen cells of its planet.)
    const marked: number[] = [];
    for (let n = 0; n < 12; n += 1) {
      const [x, y] = [Math.floor(view.cx + view.r * 0.6 * Math.cos((n * Math.PI) / 6)), Math.floor(view.cy + view.r * 0.6 * Math.sin((n * Math.PI) / 6))];
      if (x >= 0 && y >= 0 && x < w && y < h) marked.push(y * w + x, pixels[y * w + x]);
    }
    storms.marked.set(hid.s.name, marked);
  }
  const by = hid !== null && storms.tags.length === 0 && onScreen(hid.x, hid.y) ? put(hid.s, hid.x, hid.y, false) : null;
  if (hid !== null && by !== null) storms.tags.push({ name: hid.s.name, ...by, light: hid.s.light * 0.7, riding: false, over: false, held: false });
}

/** Whether a nearer world, or anything else, was drawn over all of a storm's ring since, a while now: its name would stand on that. (A few cells can't tell.) */
function covered(storms: Storms, name: string): boolean {
  const { picture, under } = storms;
  const marked = storms.marked.get(name) ?? [];
  let over = picture !== null && marked.length >= 12;
  for (let n = 0; over && n < marked.length; n += 2) if (picture?.[marked[n]] === marked[n + 1]) over = false;
  under.set(name, over ? (under.get(name) ?? 0) + 1 : 0);
  return (under.get(name) ?? 0) >= COVERED;
}

/**
 * What the page is sent (`Engine.marks`): `base` (OMEGA's crash marks, when it has any to send) with the storms' names; undefined:
 * nothing new. A sky new to the page (`told` starts true) says once that it has none, so a name a sky before it left goes; and
 * `shown` false (OMEGA off its galaxy's rung) says it as the names go out of sight. A ride whose name has no place to be written
 * (its planet too small, or no room among the windows) is sent at no light: ESC is still its. `cell`: screen pixels a cell.
 */
export function stormMarks(storms: Storms | undefined, base?: unknown, mode = 'off', shown = true, memory?: { named: boolean }, cell?: number): unknown {
  if (storms !== undefined && cell !== undefined) storms.cell = cell;
  let tags = shown && storms !== undefined && storms.drawn ? storms.tags.filter((tag) => tag.riding || !covered(storms, tag.name)) : [];
  const ridden = shown ? storms?.ride?.storm : undefined;
  if (ridden !== undefined && !tags.some((tag) => tag.held)) tags = [...tags, { name: ridden.name, x: 0, y: 0, light: 0, riding: true, over: ridden.over, held: true }];
  // No galaxy at all (dropped, or none yet): if names were last sent, say once that there are none; else nothing new.
  if (storms === undefined) {
    if (memory === undefined || !memory.named) return base;
    memory.named = false;
    return { mode, now: 0, rate: 1, marks: [], ...(base as object | undefined), storms: [] };
  }
  if (tags.length === 0 && !storms.told) return base;
  storms.told = tags.length > 0;
  if (memory !== undefined) memory.named = tags.length > 0;
  // `marks: []` stands only when `base` is undefined: marksOmega returns undefined only when it has no crash marks to show
  // (it sends them every step while any is in view, and once, empty, when the last goes), so none can be wiped here.
  return { mode, now: 0, rate: 1, marks: [], ...(base as object | undefined), storms: tags };
}
