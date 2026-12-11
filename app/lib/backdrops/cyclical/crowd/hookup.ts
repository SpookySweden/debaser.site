import { dye, mix, wheel, type Palette } from '../../engine';
import type { Values } from '../../knobs';
import { addFree, burst, flash, GONE, HOLE, massOf, PLANET, pullOf, SUN, sunRadiusOf, WHOLE, type Crash, type Free } from '../../starfieldplus/powers';
import { simTime, type StarState } from '../../starfieldplus/sim';
import { NEAR_PLANE, project, type Projected, type StarSystem } from '../../starfieldplus/universe';
import { DEBRIS_COUNT, shed } from '../debris';
import type { Heart } from '../live-step';
import { addGrain, addHome, ASLEEP, keepLight, LOST_AT, newLight, newLightRing, rewindLight, setRoom, settleLight, sleepHome, stepLight, sunChanged, sunGone, tidyHomes, wakeNear, type Home, type Light, type LightRing, type Seen } from './light';
import { originsOf, placeRows } from './paths';
import { COMET, makeCrowd } from './seed';
import { addPuller, newPullers, WRECK, type Pullers } from './types';
import { alphaOf, CELLS_FROM, CELLS_FULL, newRoom, newSystem, sortThresholds, stepWave, targetLevel, type WaveRoom, type WaveSystem } from './wave';
import { GRAINS_PER_LUMP, wreckage } from './wreckage';

/**
 * CROWD's hook-up (OMEGA-STRUCTURE CROWD.md, C8; Luke, 2026-12-11: "I'm sure we can accommodate for a fuller universe
 * considering this"): every system of an OMEGA galaxy near enough to see has a crowd of its own (belts, clumps, rings, comets:
 * `seed.ts`), made when it comes into view and drawn as dots, each on its own set orbit (`paths.ts`), swelling in and out with
 * the system's size on the screen (`wave.ts`). What you throw through it wakes the grains it passes (`light.ts`): they fly
 * under real gravity, then settle on the orbit they are left on. Only a galaxy you have touched steps anything.
 *
 * `dive.ts` calls it: `crowdBefore` (what stands near wakes grains), the galaxy's own step (whose stepper calls `crowdSub`
 * after each of its substeps), `crowdAfter` (settle, then this frame's dots), `drawCrowd` (over the picture),
 * `crowdKeep` / `crowdBack` (the rewind). One crowd a galaxy (`CROWD_OF`).
 *
 * A fast crash of two bodies leaves wreckage (`crowdCrash`, the galaxy's `sb.crash`): lumps, and grains awake from the start.
 *
 * Stubbed until STARFIELD's C6 lands: the dots go over the finished picture, hidden behind suns, planets, what you added and
 * the heart by those balls' own shape (C6 will draw them in among the bodies).
 */

/** A system is let go of once its crowd has been out of sight this long (seconds). */
const LINGER = 2;
/** A system pushed at least this far from its place wakes the crowds it passes. */
const PUSHED = 1;
/** Down by a planet the dots fade: whole this many of its drawn radii off, none by the second number (the air, the ground). */
const NEAR_FROM = 2.2;
const NEAR_TO = 1.4;
/** How strongly a grain shows (the share of its colour laid over what is behind it), and one that is moving or a comet. */
const STRENGTH = 0.8;
const STRENGTH_LIGHT = 1;
/** How far the colours of one system's grains spread (in turns of the wheel), so a belt reads as one thing among the stars. */
const SPREAD = 0.14;
/** A system visited (framed some 57 cells out from its sun) is full: the wave's cells count for this many times as much. */
const FULLER = 1.6;
/** The most balls that hide dots. */
const MOST_BALLS = 48;
/** A body lighter than this leaves no wreckage (a lump struck again only sparks, or one crash would go on for ever). */
const WRECK_FROM = 0.02;
/** A step this long (motion off) makes the whole picture at once. */
const WHOLE_STEP = 1;

type DyeName = Parameters<typeof dye>[1];
const SETS: Readonly<Record<string, readonly DyeName[]>> = {
  sky: ['ash', 'vellum', 'ash', 'salmon', 'light-blue'],
  white: ['white'],
  dyes: ['white', 'daffodil', 'light-blue', 'brilliant-pink', 'mint'],
  warm: ['vellum', 'daffodil', 'tangerine', 'salmon'],
};

const num = (values: Values, key: string, or: number): number => (typeof values[key] === 'number' ? (values[key] as number) : or);

/** One system whose crowd is (or was a moment ago) in view. */
type Near = { k: number; seen: Seen; wave: WaveSystem; thresholds: number; away: number };

export type CrowdSky = {
  seed: number;
  light: Light;
  ring: LightRing;
  near: Map<number, Near>;
  wave: WaveRoom;
  pullers: Pullers;
  /** What each puller is: a system (its number), a body, or neither (-1: the heart, the well). */
  owners: (number | Free)[];
  /** A system taken off its rails (EDIT) keeps its crowd round its sun's own body. */
  tied: Map<number, Free>;
  /** The grains shown now in their places (the awake ones are `light.count` more). */
  shown: number;
  /** Whether this step moves grains, which substep it is at, and the seconds they have moved. */
  live: boolean;
  sub: number;
  seconds: number;
  /** Whether the CROWD knob asks for any crowd at all, as of the last step. */
  on: boolean;
  /** Whether the galaxy had been touched at the last step. */
  touched: boolean;
  waves: WaveSystem[];
  list: Seen[];
};

export const newCrowd = (seed: number): CrowdSky => ({
  seed,
  light: newLight({ room: 200 }),
  ring: newLightRing(120),
  near: new Map(),
  wave: newRoom(),
  pullers: newPullers(),
  owners: [],
  tied: new Map(),
  shown: 0,
  live: false,
  sub: 0,
  seconds: 0,
  on: false,
  touched: false,
  waves: [],
  list: [],
});

/** Each galaxy's crowd. */
export const CROWD_OF = new WeakMap<object, CrowdSky>();

// ---------------------------------------------------------------------------------------------------------------------
// Making and keeping the systems in view

function gapOf(systems: readonly StarSystem[], k: number): number {
  const a = systems[k];
  let best = Infinity;
  for (let j = 0; j < systems.length; j += 1) if (j !== k) best = Math.min(best, Math.hypot(systems[j].x - a.x, systems[j].y - a.y, systems[j].z - a.z));
  return Number.isFinite(best) ? best : 0;
}

const isFree = (galaxy: StarState, f: Free | undefined): f is Free => f !== undefined && f.alive && galaxy.sb.free.includes(f);

/** System `k`'s home: the one kept, or made from the seed round its sun as it is now; null when its sun is gone. */
function homeOf(c: CrowdSky, galaxy: StarState, k: number): Home | null {
  const kept = c.light.homes.get(k);
  if (kept !== undefined) return kept;
  const sb = galaxy.sb;
  if (sb.how[k] === GONE) return null;
  const system = galaxy.systems[k];
  const m = massOf(sb, system, k);
  const sun = { x: system.x + sb.off[k * 3], y: system.y + sb.off[k * 3 + 1], z: system.z + sb.off[k * 3 + 2], m, r: sunRadiusOf(sb, system, k) };
  return addHome(c.light, k, sun, system.planets, makeCrowd(c.seed, k, m === system.mass ? system : { ...system, mass: m }, { gap: gapOf(galaxy.systems, k) }));
}

function enter(c: CrowdSky, galaxy: StarState, k: number): Near | null {
  const home = homeOf(c, galaxy, k);
  if (home === null) return null;
  const { grains } = home;
  const near: Near = { k, seen: { home, rows: new Int32Array(0), count: 0, at: new Float64Array(0), origins: new Float64Array(0) }, wave: newSystem(sortThresholds(grains.threshold.subarray(0, grains.count))), thresholds: grains.count, away: 0 };
  c.near.set(k, near);
  return near;
}

/** Every home's sun brought to where it is now; one that has changed or gone tells its crowd. */
function keepSuns(c: CrowdSky, galaxy: StarState, t: number): void {
  const sb = galaxy.sb;
  for (const home of c.light.homes.values()) {
    const k = home.key;
    const system = galaxy.systems[k];
    const tie = c.tied.get(k);
    let m: number;
    if (isFree(galaxy, tie)) {
      home.x = tie.x;
      home.y = tie.y;
      home.z = tie.z;
      home.vx = tie.vx;
      home.vy = tie.vy;
      home.vz = tie.vz;
      home.r = tie.r;
      m = tie.m;
    } else if (sb.how[k] === GONE) {
      sunGone(c.light, home);
      continue;
    } else {
      home.x = system.x + sb.off[k * 3];
      home.y = system.y + sb.off[k * 3 + 1];
      home.z = system.z + sb.off[k * 3 + 2];
      home.vx = sb.vel[k * 3];
      home.vy = sb.vel[k * 3 + 1];
      home.vz = sb.vel[k * 3 + 2];
      home.r = sunRadiusOf(sb, system, k);
      m = massOf(sb, system, k);
    }
    if (m !== home.m && m > 0) sunChanged(c.light, home, m, t);
  }
}

/** Each system in view given its home (the kept one, or made again); one with none is let go. */
function rehome(c: CrowdSky, galaxy: StarState): void {
  for (const near of c.near.values()) {
    const home = homeOf(c, galaxy, near.k);
    if (home === null) {
      c.near.delete(near.k);
      continue;
    }
    near.seen.home = home;
    near.seen.count = 0;
    near.thresholds = -1;
  }
}

/** The crowd as the seed has it again, what is in view staying in view ([ CLEAR ]). */
function startAgain(c: CrowdSky, galaxy: StarState): void {
  c.light.count = 0;
  c.light.homes.clear();
  c.tied.clear();
  rehome(c, galaxy);
}

/** EDIT's card: a system it takes off its rails keeps its crowd, round the body its sun became. */
export function crowdTie(c: CrowdSky, galaxy: StarState, edit: { k: number; taken: boolean; bound: ReadonlyMap<string, Free> }): void {
  if (edit.k < 0) return;
  const sun = edit.taken ? edit.bound.get(`s${edit.k}`) : undefined;
  if (isFree(galaxy, sun)) c.tied.set(edit.k, sun);
  else if (!edit.taken) c.tied.delete(edit.k);
}

// ---------------------------------------------------------------------------------------------------------------------
// The step

/** The pullers as they stand: the suns near what is in view, the heart, what you added, the well. */
function fillPullers(c: CrowdSky, galaxy: StarState, values: Values, hearts: readonly Heart[]): void {
  const { sb, systems } = galaxy;
  const p = c.pullers;
  const owners = c.owners;
  p.count = 0;
  owners.length = 0;
  const strength = pullOf(num(values, 'pull', 50));
  const count = Math.min(systems.length, Math.round(num(values, 'systems', systems.length)));
  const within = (x: number, y: number, z: number, reach: number): boolean => {
    for (const { seen } of c.near.values()) {
      const far = reach + seen.home.far;
      const dx = x - seen.home.x;
      const dy = y - seen.home.y;
      const dz = z - seen.home.z;
      if (dx * dx + dy * dy + dz * dz < far * far) return true;
    }
    return false;
  };
  for (let k = 0; k < count; k += 1) {
    if (sb.how[k] === GONE) continue;
    const x = systems[k].x + sb.off[k * 3];
    const y = systems[k].y + sb.off[k * 3 + 1];
    const z = systems[k].z + sb.off[k * 3 + 2];
    if (!within(x, y, z, LOST_AT)) continue;
    const pushed = Math.hypot(sb.off[k * 3], sb.off[k * 3 + 1], sb.off[k * 3 + 2]) > PUSHED;
    addPuller(p, x, y, z, massOf(sb, systems[k], k), sunRadiusOf(sb, systems[k], k), k, pushed);
    owners.push(k);
  }
  for (const heart of hearts) {
    if (!within(heart.x, heart.y, heart.z, heart.r * 6)) continue;
    addPuller(p, heart.x, heart.y, heart.z, heart.m, heart.r);
    owners.push(-1);
  }
  for (const b of sb.free) {
    if (!b.alive) continue;
    let key = -1;
    for (const [k, tie] of c.tied) if (tie === b) key = k;
    const hole = b.kind === HOLE;
    addPuller(p, b.x, b.y, b.z, hole ? b.m * strength : b.m, hole ? b.r * 2.2 : b.r, key, true);
    owners.push(b);
  }
  if (sb.well !== null) {
    addPuller(p, sb.well.x, sb.well.y, sb.well.z, 45 * strength, 0, -1, true);
    owners.push(-1);
  }
}

/** The pullers where they are now; one that has died since pulls and eats nothing. */
function movePullers(c: CrowdSky, galaxy: StarState): void {
  const { sb, systems } = galaxy;
  const p = c.pullers;
  for (let j = 0; j < p.count; j += 1) {
    const owner = c.owners[j];
    if (typeof owner === 'number') {
      if (owner < 0) continue;
      p.x[j] = systems[owner].x + sb.off[owner * 3];
      p.y[j] = systems[owner].y + sb.off[owner * 3 + 1];
      p.z[j] = systems[owner].z + sb.off[owner * 3 + 2];
      if (sb.how[owner] === GONE) p.m[j] = p.r[j] = 0;
    } else {
      p.x[j] = owner.x;
      p.y[j] = owner.y;
      p.z[j] = owner.z;
      if (!owner.alive) p.m[j] = p.r[j] = 0;
    }
  }
}

/** Before the galaxy's step: what stands near wakes grains. Nothing until something has been touched. */
export function crowdBefore(c: CrowdSky, galaxy: StarState, values: Values, hearts: readonly Heart[]): void {
  c.live = false;
  c.sub = 0;
  c.seconds = 0;
  c.on = num(values, 'crowd', 0) > 0;
  if (!galaxy.sb.touched) {
    if (c.touched) startAgain(c, galaxy);
    c.touched = false;
    return;
  }
  c.touched = true;
  if (galaxy.rushing) return;
  c.live = true;
  const t = simTime(galaxy);
  keepSuns(c, galaxy, t);
  fillPullers(c, galaxy, values, hearts);
  wakeNear(c.light, c.list, c.pullers, t);
}

/** After one of the galaxy's two substeps (its stepper calls this): the awake grains follow. */
export function crowdSub(c: CrowdSky, galaxy: StarState, h: number): void {
  if (!c.live) return;
  const left = Math.max(0, 1 - c.sub);
  c.sub += 1;
  c.seconds += Math.abs(h);
  if (c.light.count === 0) return;
  movePullers(c, galaxy);
  const t = simTime(galaxy) - h * left;
  keepSuns(c, galaxy, t);
  stepLight(c.light, c.pullers, h, t);
}

/**
 * What a fast crash of two bodies leaves (Luke's "thousands of actual simulated bodies": CROWD.md, "Crashes"): the heavier
 * goes on, less what it lost; the lighter's shattered share is twelve lumps that pull, and as many grains again as there is
 * room for. A slow one, a lump's, one with no room for its lumps, or CROWD at 0: STARFIELDPLUS's own rule.
 */
export function crowdCrash(c: CrowdSky, galaxy: StarState): Crash {
  return (sb, big, small, fast) => {
    if (!fast || !c.on || small.m < WRECK_FROM || sb.free.length + DEBRIS_COUNT > sb.mostFree) return false;
    const left = shed({ a: big, b: small });
    if (!left.fast) return false;
    let home: Home | null = null;
    let nearest = LOST_AT;
    for (const { seen } of c.near.values()) {
      const gap = Math.hypot(seen.home.x - big.x, seen.home.y - big.y, seen.home.z - big.z);
      if (!seen.home.gone && gap < nearest) [home, nearest] = [seen.home, gap];
    }
    const perLump = home === null ? 0 : Math.min(GRAINS_PER_LUMP, Math.floor((c.light.room - c.light.count) / DEBRIS_COUNT));
    const wreck = wreckage(left, perLump > 0 ? { perLump } : { share: 0 });
    // Its sparks: their own run of numbers, so the same crash is the same crash.
    let run = (sb.sparkNext * 7919 + 1) >>> 0;
    const random = (): number => (run = (Math.imul(run, 1664525) + 1013904223) >>> 0) / 4294967296;
    burst(sb, small, { x: small.vx, y: small.vy, z: small.vz }, 70, 14, small.tone, random);
    flash(sb, small, small.r * 5 + 2, small.heat);
    small.alive = false;
    const { remnant } = wreck;
    [big.x, big.y, big.z, big.m] = [remnant.x, remnant.y, remnant.z, remnant.m];
    [big.vx, big.vy, big.vz, big.r] = [remnant.vx ?? 0, remnant.vy ?? 0, remnant.vz ?? 0, remnant.r ?? big.r];
    for (const lump of wreck.lumps) addFree(sb, PLANET, lump, { x: lump.vx ?? 0, y: lump.vy ?? 0, z: lump.vz ?? 0 }, lump.m, lump.r ?? 0.05, small.tone, 0);
    if (home === null || perLump === 0) return true;
    movePullers(c, galaxy);
    const t = simTime(galaxy);
    const g = wreck.grains;
    for (let i = 0; i < g.count; i += 1) {
      addGrain(c.light, home, { x: g.x[i], y: g.y[i], z: g.z[i], vx: g.vx[i], vy: g.vy[i], vz: g.vz[i], mass: g.mass[i], tone: g.tone[i], threshold: g.tone[i] * 0.5, kind: WRECK }, c.pullers, t);
    }
    return true;
  };
}

/** After the galaxy's step: the grains that have settled sleep, what was eaten is whose it is, and this frame's dots are placed. */
export function crowdAfter(c: CrowdSky, galaxy: StarState, values: Values, room: { dots: number; light: number }, dt: number): void {
  const t = simTime(galaxy);
  if (c.live) {
    c.live = false;
    movePullers(c, galaxy);
    if (c.light.count > 0) settleLight(c.light, c.pullers, c.seconds, t);
    const p = c.pullers;
    for (let j = 0; j < p.count; j += 1) {
      const ate = p.ate[j];
      if (ate === 0) continue;
      p.ate[j] = 0;
      const owner = c.owners[j];
      if (typeof owner !== 'number') owner.m += ate;
      else if (owner >= 0) galaxy.sb.grown[owner] += ate / Math.max(0.3, galaxy.systems[owner].mass);
    }
  }
  if (c.light.room !== room.light) setRoom(c.light, room.light, t);
  keepSuns(c, galaxy, t);
  look(c, galaxy, values, room.dots, dt, t);
}

const where: Projected = { sx: 0, sy: 0, depth: 0 };

/** How many cells across from its sun system `k` reaches on the screen; 0 when none of it is on it. */
function cellsOf(galaxy: StarState, k: number, x: number, y: number, z: number): number {
  const { camera, w, h } = galaxy;
  const { reach } = galaxy.systems[k];
  const far = Math.hypot(x - camera.x, y - camera.y, z - camera.z);
  const cells = (reach * camera.focal) / Math.max(1e-3, far);
  if (cells < CELLS_FROM || far <= reach * 1.5) return cells;
  project(camera, x, y, z, w, h, where);
  return where.depth < NEAR_PLANE || where.sx < -cells || where.sx > w + cells || where.sy < -cells || where.sy > h + cells ? 0 : cells;
}

/** The systems in view found, their levels moved on, and every grain asleep and shown put in its place at `t`. */
function look(c: CrowdSky, galaxy: StarState, values: Values, dots: number, dt: number, t: number): void {
  const { sb, systems } = galaxy;
  const share = galaxy.rushing ? 0 : num(values, 'crowd', 0) / 100;
  const count = Math.min(systems.length, Math.round(num(values, 'systems', systems.length)));
  /** `cells` as the wave is told it: the CROWD knob's share of a full system's level (three quarters at 60). */
  const told = (cells: number): number => CELLS_FROM + (CELLS_FULL - CELLS_FROM) * targetLevel(cells * FULLER) * Math.sqrt(share);
  for (const near of c.near.values()) near.wave.cells = 0;
  let best = -1;
  let bestCells = CELLS_FROM;
  for (let k = 0; share > 0 && k < count; k += 1) {
    const near = c.near.get(k);
    if (near !== undefined) near.wave.cells = told(cellsOf(galaxy, k, near.seen.home.x, near.seen.home.y, near.seen.home.z));
    else if (sb.how[k] !== GONE) {
      const cells = cellsOf(galaxy, k, systems[k].x + sb.off[k * 3], systems[k].y + sb.off[k * 3 + 1], systems[k].z + sb.off[k * 3 + 2]);
      if (cells <= CELLS_FROM) continue;
      if (dt >= WHOLE_STEP) {
        const made = enter(c, galaxy, k);
        if (made !== null) made.wave.cells = told(cells);
      } else if (cells > bestCells) [best, bestCells] = [k, cells];
    }
  }
  // One system's crowd made a step, the biggest first.
  if (best >= 0) {
    const made = enter(c, galaxy, best);
    if (made !== null) made.wave.cells = told(bestCells);
  }
  c.waves.length = 0;
  for (const near of c.near.values()) {
    const { grains } = near.seen.home;
    if (near.thresholds !== grains.count) {
      near.wave.sorted = sortThresholds(grains.threshold.subarray(0, grains.count));
      near.thresholds = grains.count;
    }
    c.waves.push(near.wave);
  }
  stepWave(c.wave, c.waves, dt, dots);
  const planets = Math.round(num(values, 'planets', 7));
  c.shown = 0;
  c.list.length = 0;
  let left = false;
  for (const near of c.near.values()) {
    near.seen.count = 0;
    if (near.wave.level <= 0) {
      near.away += Math.min(dt, 1 / 30);
      if (near.away > LINGER) {
        sleepHome(c.light, near.k, t);
        c.near.delete(near.k);
        left = true;
        continue;
      }
    } else {
      near.away = 0;
      place(near, planets, sb.how[near.k] === WHOLE, t);
      c.shown += near.seen.count;
    }
    c.list.push(near.seen);
  }
  if (left) tidyHomes(c.light, (key) => c.near.has(key));
}

/** One system's grains asleep and shown, in their places at `t` (none round a planet that is not there: PLANETS, a dead sun, EDIT). */
function place(near: Near, planets: number, whole: boolean, t: number): void {
  const { seen, wave } = near;
  const { home } = seen;
  const { grains, rank } = home;
  if (seen.rows.length < grains.parent.length) {
    seen.rows = new Int32Array(grains.parent.length);
    seen.at = new Float64Array(grains.parent.length * 3);
  }
  const { rows } = seen;
  const { threshold, parent } = grains;
  const level = wave.shownLevel;
  let n = 0;
  for (let row = 0; row < grains.count; row += 1) {
    if (threshold[row] >= level || rank[row] !== ASLEEP) continue;
    if (parent[row] >= 0 && (!whole || parent[row] >= planets)) continue;
    rows[n] = row;
    n += 1;
  }
  seen.count = n;
  seen.origins = originsOf(home.x, home.y, home.z, home.planets, t, seen.origins);
  placeRows(grains, rows, n, t, seen.origins, seen.at);
}

// ---------------------------------------------------------------------------------------------------------------------
// The rewind

/** The crowd kept for the rewind, whenever the sandbox is. */
export const crowdKeep = (c: CrowdSky): void => keepLight(c.ring, c.light);

/** The crowd put back `seconds` ago with the sandbox (already back). */
export function crowdBack(c: CrowdSky, galaxy: StarState, seconds: number): void {
  if (!rewindLight(c.ring, c.light, seconds)) return;
  c.touched = galaxy.sb.touched;
  // The bodies are copies of what they were: a taken system's sun is the sun now nearest where its crowd is.
  for (const [k, was] of c.tied) {
    let best: Free | null = null;
    let gap = 25;
    for (const b of galaxy.sb.free) {
      const d = Math.hypot(b.x - was.x, b.y - was.y, b.z - was.z);
      if (b.kind === SUN && d < gap) [best, gap] = [b, d];
    }
    if (best === null) c.tied.delete(k);
    else c.tied.set(k, best);
  }
  rehome(c, galaxy);
  keepSuns(c, galaxy, simTime(galaxy));
}

// ---------------------------------------------------------------------------------------------------------------------
// The picture

/** What hides dots: balls on the screen (x, y and r in cells, depth, r in units). */
const balls = new Float64Array(MOST_BALLS * 5);
let ballCount = 0;
function ball(galaxy: StarState, x: number, y: number, z: number, r: number): void {
  if (ballCount >= MOST_BALLS) return;
  const { camera } = galaxy;
  project(camera, x, y, z, galaxy.w, galaxy.h, where);
  if (where.depth < NEAR_PLANE) return;
  // Near to, a ball is wider than its depth says.
  const away = Math.hypot(x - camera.x, y - camera.y, z - camera.z) / r;
  if (away <= 1) return;
  const cells = away < 4 ? camera.focal / Math.sqrt(away * away - 1) : (r * camera.focal) / where.depth;
  if (cells < 1) return;
  const i = ballCount * 5;
  balls[i] = where.sx;
  balls[i + 1] = where.sy;
  balls[i + 2] = cells;
  balls[i + 3] = where.depth;
  balls[i + 4] = r;
  ballCount += 1;
}

function hidden(x: number, y: number, depth: number): boolean {
  for (let n = 0; n < ballCount; n += 1) {
    const i = n * 5;
    const dx = (x - balls[i]) / balls[i + 2];
    const dy = (y - balls[i + 1]) / balls[i + 2];
    const d2 = dx * dx + dy * dy;
    if (d2 < 1 && depth > balls[i + 3] - balls[i + 4] * Math.sqrt(1 - d2)) return true;
  }
  return false;
}

let orbitAt: Float64Array = new Float64Array(6);

/** How much of the crowd shows from where the camera is (none down in a planet's air). */
function clearOf(galaxy: StarState, values: Values, t: number): number {
  const { visit, sb, camera } = galaxy;
  if (visit === null || visit.planet < 0) return 1;
  if (visit.terrain !== undefined && visit.terrain !== null) return 0;
  const k = visit.system;
  const system = galaxy.systems[k];
  const planet = system?.planets[visit.planet];
  if (planet === undefined) return 1;
  orbitAt = originsOf(system.x + sb.off[k * 3], system.y + sb.off[k * 3 + 1], system.z + sb.off[k * 3 + 2], [planet], t, orbitAt);
  const away = Math.hypot(orbitAt[3] - camera.x, orbitAt[4] - camera.y, orbitAt[5] - camera.z) / (planet.radius * (0.5 + 0.5 * num(values, 'size', 1)));
  return Math.min(1, Math.max(0, (away - NEAR_TO) / (NEAR_FROM - NEAR_TO)));
}

/** The dots, over the galaxy's finished picture. */
export function drawCrowd(c: CrowdSky, galaxy: StarState, values: Values, hearts: readonly Heart[], pixels: Uint32Array, palette: Palette): void {
  if (c.near.size === 0 || galaxy.rushing) return;
  const { camera, w, h, sb } = galaxy;
  const part = clearOf(galaxy, values, simTime(galaxy));
  if (part <= 0) return;
  const chosen = typeof values.colours === 'string' ? values.colours : 'sky';
  const set = (SETS[chosen] ?? SETS.white).map((name) => dye(palette, name));
  const colour = (tone: number): number => (chosen === 'rainbow' ? wheel(tone) : set[Math.floor(tone * set.length) % set.length]);
  const size = 0.5 + 0.5 * num(values, 'size', 1);
  const most = Math.round(num(values, 'planets', 7));
  ballCount = 0;
  for (const { k, seen } of c.near.values()) {
    const { home, origins } = seen;
    if (!home.gone) ball(galaxy, home.x, home.y, home.z, home.r * size);
    if (sb.how[k] !== WHOLE || origins.length === 0) continue;
    for (let p = 0; p < home.planets.length && p < most; p += 1) ball(galaxy, origins[p * 3 + 3], origins[p * 3 + 4], origins[p * 3 + 5], home.planets[p].radius * size);
  }
  for (const heart of hearts) ball(galaxy, heart.x, heart.y, heart.z, heart.r);
  for (const b of sb.free) if (b.alive && b.sr >= 1) ball(galaxy, b.x, b.y, b.z, b.r * size);
  const dot = (x: number, y: number, z: number, tone: number, strength: number): void => {
    project(camera, x, y, z, w, h, where);
    if (where.depth < NEAR_PLANE) return;
    const sx = Math.floor(where.sx);
    const sy = Math.floor(where.sy);
    if (sx < 0 || sx >= w || sy < 0 || sy >= h || hidden(where.sx, where.sy, where.depth)) return;
    const i = sy * w + sx;
    pixels[i] = mix(pixels[i], colour(tone), strength * part);
  };
  /** A grain's place along the colours: its system's own, or its planet's for a ring's (SKY's dust keeps its own mix). */
  const toneOf = (k: number, home: Home, row: number): number => {
    const { grains } = home;
    const own = grains.tone[row];
    if (chosen === 'sky') return own;
    const planet = grains.parent[row] >= 0 ? home.planets[grains.parent[row]] : undefined;
    const base = planet !== undefined && 'tone' in planet ? (planet.tone as number) : k * 0.618 + 0.1;
    const at = base + (own - 0.5) * SPREAD + 1;
    return at - Math.floor(at);
  };
  for (const { k, seen, wave } of c.near.values()) {
    const { grains } = seen.home;
    for (let j = 0; j < seen.count; j += 1) {
      const row = seen.rows[j];
      const strength = (grains.kind[row] === COMET ? STRENGTH_LIGHT : STRENGTH) * alphaOf(wave.shownLevel, grains.threshold[row]);
      dot(seen.at[j * 3], seen.at[j * 3 + 1], seen.at[j * 3 + 2], toneOf(k, seen.home, row), strength);
    }
  }
  const { light } = c;
  for (let i = 0; i < light.count; i += 1) {
    const near = c.near.get(light.key[i]);
    const home = light.homes.get(light.key[i]);
    if (near === undefined || home === undefined || near.wave.shownLevel <= 0) continue;
    dot(light.x[i], light.y[i], light.z[i], toneOf(light.key[i], home, light.row[i]), STRENGTH_LIGHT);
  }
}
