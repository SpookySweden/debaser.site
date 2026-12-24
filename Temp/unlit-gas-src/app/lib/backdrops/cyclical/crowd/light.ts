import { G } from '../../starfieldplus/powers';
import type { Orbit } from '../../starfieldplus/universe';
import { farEnd, fitPath, nearEnd, pathState, railState } from './paths';
import { copyGrains, newGrains, PLANET_PULL, type Grains, type Pullers } from './types';

/**
 * PORTABLE: CROWD's LIGHT (OMEGA-STRUCTURE CROWD.md, C4): the grains that have been disturbed, moved by real gravity.
 * A LIGHT grain is pulled by every puller it is handed and pulls nothing, so a thousand of them never change how a body
 * moves; it meets only a sun or a HEAVY body, which eats it and keeps its mass. Pure: no clock, no random number; wakes are
 * taken in order of distance, then system, then row, so the same calls give the same numbers.
 *
 * A frame, as CYCLICAL's hook-up calls it:
 *   1. the pullers' list as they stand, then `wakeNear` (at most WAKE_MOST grains, nearest first);
 *   2. each substep, after the pullers have moved: `stepLight(light, pullers, h, t)` (kick, drift, kick, as `nbody.ts`);
 *   3. once, after the last: `settleLight` (who has calmed down goes back to sleep on the ellipse it is on; who has been
 *      flung clear of every system is lost).
 * And when it happens: `sleepHome` (a system leaves the screen), `setRoom` (the dial), `sunChanged`, `sunGone`, `addGrain`
 * (a crash's), `copyLight` / `restoreLight` (the rewind).
 *
 * Where the numbers asked for more than the design says (OMEGA-CROWD's hand-over has each):
 * - The wake distance `D x cuberoot(m / 3M)` is held to half of `D`. It is right for what is lighter than the sun; a thrown
 *   sun or a hole as heavy as the sun would wake every crowd in the galaxy from any distance without it.
 * - A woken ring grain is pulled by its own planet too (`PLANET_PULL` times its radius, as the rails' moons are), and only
 *   ring grains are: nothing else in the universe feels a planet on its rail, so without it a woken ring would fly off.
 */

/** A grain's rank: on its set path; moving (here); eaten, lost or moved to another system; about to wake (its sun is gone, or it no longer holds it). */
export const ASLEEP = 0;
export const AWAKE = 1;
export const GONE = 2;
export const LOOSE = 3;

/** The most grains that wake in a frame. */
export const WAKE_MOST = 60;
/** A grain sleeps after this many seconds with its sun's pull this many times everything else's. */
export const REST_SECONDS = 2;
export const REST_RATIO = 20;
/** Farther than this from every system's sun, a grain is lost (the suns themselves pull no farther: `live-step.ts`). */
export const LOST_AT = 90;
/** A resting grain's path keeps this many times its sun's radius clear of it. */
export const CLEAR_OF = 1.05;
/** A wake reaches at most this share of the way from what wakes to the sun (before WAKE_MARGIN). */
export const WAKE_SHARE = 0.5;
export const WAKE_MARGIN = 1.5;
/** A sun's mass has to change by this share before its crowd's paths are fitted again. */
export const REFIT_FROM = 1e-3;
/** The most disturbed systems kept (the one disturbed longest ago goes back to its seed). */
export const KEEP_HOMES = 64;
/** A grain looks for another sun, and is tested for being lost, every so many frames. */
const LOOK_EVERY = 16;

/** One system with a crowd: its sun as it is now (kept up by the caller), its planets' rails, its grains and each one's rank. */
export type Home = {
  key: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  m: number;
  r: number;
  planets: readonly (Orbit & { radius: number })[];
  grains: Grains;
  rank: Uint8Array;
  /** The farthest from the sun any of its grains goes. */
  far: number;
  /** When it was last disturbed (a count that goes up), 0 never. */
  stirred: number;
  /** The sun's mass its grains' paths stand for. */
  fitted: number;
  gone: boolean;
  /** How many of its grains are LOOSE. */
  loose: number;
  /** A rewind copy holds these very arrays: they are copied before anything is written. */
  shared: boolean;
};

export type Light = {
  count: number;
  /** The most awake at once. */
  room: number;
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  vx: Float64Array;
  vy: Float64Array;
  vz: Float64Array;
  ax: Float64Array;
  ay: Float64Array;
  az: Float64Array;
  /** Seconds its sun has had the only say. */
  calm: Float64Array;
  /** Its system, its row there, and what it goes round (-1 the sun, else a planet). */
  key: Int32Array;
  row: Int32Array;
  parent: Int16Array;
  homes: Map<number, Home>;
  soft: number;
  frame: number;
  stirs: number;
  /** The mass eaten and the mass lost to the dark, in all. */
  eaten: number;
  lost: number;
};

/** A system as it is on screen this frame: the rows shown, and where each is (`paths.ts`'s `originsOf` and `placeRows`). */
export type Seen = { home: Home; rows: Int32Array; count: number; at: Float64Array; origins: Float64Array };

const F64 = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'ax', 'ay', 'az', 'calm'] as const;

export function newLight(options: { room?: number; soft?: number } = {}): Light {
  const cap = 256;
  const f = (): Float64Array => new Float64Array(cap);
  return {
    count: 0,
    room: options.room ?? 200,
    x: f(),
    y: f(),
    z: f(),
    vx: f(),
    vy: f(),
    vz: f(),
    ax: f(),
    ay: f(),
    az: f(),
    calm: f(),
    key: new Int32Array(cap),
    row: new Int32Array(cap),
    parent: new Int16Array(cap),
    homes: new Map(),
    soft: options.soft ?? 0.05,
    frame: 0,
    stirs: 0,
    eaten: 0,
    lost: 0,
  };
}

function farthest(home: Home): number {
  const g = home.grains;
  let far = 0;
  for (let i = 0; i < g.count; i += 1) {
    if (home.rank[i] === GONE) continue;
    const p = g.parent[i];
    const planet = p >= 0 ? home.planets[p] : undefined;
    far = Math.max(far, farEnd(g, i) + (planet === undefined ? 0 : planet.a * (1 + planet.e)));
  }
  return far;
}

/** Takes a system's crowd in (its grains are written to from now on, when they are disturbed). */
export function addHome(light: Light, key: number, sun: { x: number; y: number; z: number; m: number; r: number }, planets: readonly (Orbit & { radius: number })[], grains: Grains): Home {
  const home: Home = { key, x: sun.x, y: sun.y, z: sun.z, vx: 0, vy: 0, vz: 0, m: sun.m, r: sun.r, planets, grains, rank: new Uint8Array(grains.parent.length), far: 0, stirred: 0, fitted: sun.m, gone: false, loose: 0, shared: false };
  home.far = farthest(home);
  light.homes.set(key, home);
  return home;
}

/**
 * Lets go of the systems nobody needs: those never disturbed and not wanted now, and past KEEP_HOMES disturbed ones the one
 * disturbed longest ago (it goes back to its seed). One with a grain awake stays.
 */
export function tidyHomes(light: Light, wanted: (key: number) => boolean): void {
  const busy = new Set<number>();
  for (let i = 0; i < light.count; i += 1) busy.add(light.key[i]);
  const spare: Home[] = [];
  let disturbed = 0;
  for (const home of light.homes.values()) {
    if (home.stirred > 0) disturbed += 1;
    if (wanted(home.key) || busy.has(home.key)) continue;
    if (home.stirred === 0) light.homes.delete(home.key);
    else spare.push(home);
  }
  spare.sort((a, b) => a.stirred - b.stirred);
  for (const home of spare) {
    if (disturbed <= KEEP_HOMES) return;
    light.homes.delete(home.key);
    disturbed -= 1;
  }
}

/** The home's own arrays to write to (a rewind copy keeps the old ones). */
function own(light: Light, home: Home): Grains {
  light.stirs += 1;
  home.stirred = light.stirs;
  if (home.shared) {
    home.grains = copyGrains(home.grains, home.grains.parent.length);
    home.rank = home.rank.slice();
    home.shared = false;
  }
  return home.grains;
}

function newRow(light: Light, home: Home): number {
  let g = own(light, home);
  if (g.count >= g.parent.length) {
    g = copyGrains(g, g.count + 64 + (g.count >> 1));
    home.grains = g;
    const rank = new Uint8Array(g.parent.length);
    rank.set(home.rank);
    home.rank = rank;
  }
  g.count += 1;
  return g.count - 1;
}

function grow(light: Light, need: number): void {
  if (need <= light.x.length) return;
  const cap = Math.max(need, light.x.length * 2);
  for (const name of F64) {
    const next = new Float64Array(cap);
    next.set(light[name]);
    light[name] = next;
  }
  const key = new Int32Array(cap);
  key.set(light.key);
  light.key = key;
  const row = new Int32Array(cap);
  row.set(light.row);
  light.row = row;
  const parent = new Int16Array(cap);
  parent.set(light.parent);
  light.parent = parent;
}

/** Closes the gap at `i` with the last grain. */
function cut(light: Light, i: number): void {
  const last = light.count - 1;
  if (i < last) {
    for (const name of F64) light[name][i] = light[name][last];
    light.key[i] = light.key[last];
    light.row[i] = light.row[last];
    light.parent[i] = light.parent[last];
  }
  light.count = last;
}

// ---------------------------------------------------------------------------------------------------------------------
// Pulls

/** Each puller's G times its mass, and its reach squared: made once a call. */
let gm = new Float64Array(64);
let reach2 = new Float64Array(64);
function pack(pullers: Pullers): void {
  const n = pullers.count;
  if (gm.length < n) {
    gm = new Float64Array(n * 2);
    reach2 = new Float64Array(n * 2);
  }
  for (let j = 0; j < n; j += 1) {
    gm[j] = G * pullers.m[j];
    reach2[j] = pullers.r[j] * pullers.r[j];
  }
}

/** A planet on its rail, last worked out (a ring's grains come one after another): place and speed in the universe. */
const rail = new Float64Array(6);
let railHome: Home | null = null;
let railPlanet = -1;
let railTime = Number.NaN;
let railX = 0;
let railY = 0;
let railZ = 0;
function planetAt(home: Home, p: number, t: number): void {
  if (railHome === home && railPlanet === p && railTime === t && railX === home.x && railY === home.y && railZ === home.z) return;
  railState(home.planets[p], t, rail);
  rail[0] += home.x;
  rail[1] += home.y;
  rail[2] += home.z;
  rail[3] += home.vx;
  rail[4] += home.vy;
  rail[5] += home.vz;
  railHome = home;
  railPlanet = p;
  railTime = t;
  railX = home.x;
  railY = home.y;
  railZ = home.z;
}

/** The planet a LIGHT grain is still held by, or null (`home`: its system). */
const heldBy = (light: Light, i: number, home: Home | undefined): (Orbit & { radius: number }) | null =>
  light.parent[i] >= 0 && home !== undefined && !home.gone ? (home.planets[light.parent[i]] ?? null) : null;

/** The whole pull on grain `i` into its ax, ay, az (the pullers packed); returns what it touches: a puller's place, -2 its own planet, -1 nothing. */
function pullOn(light: Light, i: number, pullers: Pullers, t: number): number {
  const px = light.x[i];
  const py = light.y[i];
  const pz = light.z[i];
  const e2 = light.soft * light.soft;
  let gx = 0;
  let gy = 0;
  let gz = 0;
  let hit = -1;
  for (let j = 0; j < pullers.count; j += 1) {
    const dx = pullers.x[j] - px;
    const dy = pullers.y[j] - py;
    const dz = pullers.z[j] - pz;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 < reach2[j] && hit < 0) hit = j;
    const r2 = d2 + e2;
    const f = gm[j] / (r2 * Math.sqrt(r2));
    gx += dx * f;
    gy += dy * f;
    gz += dz * f;
  }
  if (light.parent[i] >= 0) {
    const home = light.homes.get(light.key[i]);
    const planet = heldBy(light, i, home);
    if (planet !== null && home !== undefined) {
      planetAt(home, light.parent[i], t);
      const dx = rail[0] - px;
      const dy = rail[1] - py;
      const dz = rail[2] - pz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < planet.radius * planet.radius && hit < 0) hit = -2;
      const r2 = d2 + e2;
      const f = (G * PLANET_PULL * planet.radius) / (r2 * Math.sqrt(r2));
      gx += dx * f;
      gy += dy * f;
      gz += dz * f;
    }
  }
  light.ax[i] = gx;
  light.ay[i] = gy;
  light.az[i] = gz;
  return hit;
}

/**
 * One step of `h` seconds (back with a negative one): kick half, drift, kick half. `pullers` stand where they are at the
 * END of it, `t` is the universe's time there (for the planets' rails). A grain inside a puller's reach is eaten.
 */
export function stepLight(light: Light, pullers: Pullers, h: number, t: number): void {
  pack(pullers);
  const { x, y, z, vx, vy, vz, ax, ay, az, parent } = light;
  const { x: qx, y: qy, z: qz } = pullers;
  const gms = gm;
  const reaches = reach2;
  const np = pullers.count;
  const e2 = light.soft * light.soft;
  const half = h * 0.5;
  // From the last to the first: an eaten one's place is taken by one that has already moved.
  for (let i = light.count - 1; i >= 0; i -= 1) {
    let sx = vx[i] + ax[i] * half;
    let sy = vy[i] + ay[i] * half;
    let sz = vz[i] + az[i] * half;
    const px = x[i] + sx * h;
    const py = y[i] + sy * h;
    const pz = z[i] + sz * h;
    x[i] = px;
    y[i] = py;
    z[i] = pz;
    let gx = 0;
    let gy = 0;
    let gz = 0;
    let hit = -1;
    if (parent[i] < 0) {
      for (let j = 0; j < np; j += 1) {
        const dx = qx[j] - px;
        const dy = qy[j] - py;
        const dz = qz[j] - pz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < reaches[j] && hit < 0) hit = j;
        const r2 = d2 + e2;
        const f = gms[j] / (r2 * Math.sqrt(r2));
        gx += dx * f;
        gy += dy * f;
        gz += dz * f;
      }
      ax[i] = gx;
      ay[i] = gy;
      az[i] = gz;
    } else {
      hit = pullOn(light, i, pullers, t);
      gx = ax[i];
      gy = ay[i];
      gz = az[i];
    }
    if (hit !== -1) {
      eat(light, i, pullers, hit);
      continue;
    }
    sx += gx * half;
    sy += gy * half;
    sz += gz * half;
    vx[i] = sx;
    vy[i] = sy;
    vz[i] = sz;
  }
}

/** Grain `i` eaten by puller `j` (under 0: by its own planet), its mass kept. */
function eat(light: Light, i: number, pullers: Pullers, j: number): void {
  const home = light.homes.get(light.key[i]);
  if (home !== undefined) {
    const row = light.row[i];
    const mass = own(light, home).mass[row];
    home.rank[row] = GONE;
    light.eaten += mass;
    if (j >= 0) pullers.ate[j] += mass;
  }
  cut(light, i);
}

/** Grain `i` lost to the dark. */
function lose(light: Light, i: number): void {
  const home = light.homes.get(light.key[i]);
  if (home !== undefined) {
    light.lost += own(light, home).mass[light.row[i]];
    home.rank[light.row[i]] = GONE;
  }
  cut(light, i);
}

// ---------------------------------------------------------------------------------------------------------------------
// Waking

/** How near something of mass `m` and radius `r`, `far` from a sun (or planet) of mass `sun`, wakes what goes round it. */
export function wakeReach(far: number, sun: number, m: number, r: number): number {
  const share = sun > 0 ? Math.min(WAKE_SHARE, Math.cbrt(m / (3 * sun))) : WAKE_SHARE;
  return WAKE_MARGIN * Math.max(4 * r, far * share);
}

const state = new Float64Array(6);

/** Grain `row` of `home` wakes, where it is and as it goes at `t` (the pullers packed). */
function wakeRow(light: Light, home: Home, row: number, pullers: Pullers, t: number): void {
  const g = own(light, home);
  if (home.rank[row] === LOOSE) home.loose -= 1;
  home.rank[row] = AWAKE;
  pathState(g, row, t, state);
  const i = light.count;
  grow(light, i + 1);
  light.count = i + 1;
  const p = g.parent[row];
  if (p >= 0) {
    planetAt(home, p, t);
    light.x[i] = rail[0] + state[0];
    light.y[i] = rail[1] + state[1];
    light.z[i] = rail[2] + state[2];
    light.vx[i] = rail[3] + state[3];
    light.vy[i] = rail[4] + state[4];
    light.vz[i] = rail[5] + state[5];
  } else {
    light.x[i] = home.x + state[0];
    light.y[i] = home.y + state[1];
    light.z[i] = home.z + state[2];
    light.vx[i] = home.vx + state[3];
    light.vy[i] = home.vy + state[4];
    light.vz[i] = home.vz + state[5];
  }
  light.calm[i] = 0;
  light.key[i] = home.key;
  light.row[i] = row;
  light.parent[i] = p;
  pullOn(light, i, pullers, t);
}

/** The grains about to wake, nearest first. */
const bestD = new Float64Array(WAKE_MOST);
const bestRow = new Int32Array(WAKE_MOST);
const bestHome: Home[] = [];
let best = 0;
function offer(d: number, home: Home, row: number, most: number): void {
  if (best === most && d > bestD[best - 1]) return;
  let at = best;
  while (at > 0) {
    const k = at - 1;
    if (bestD[k] < d || (bestD[k] === d && (bestHome[k].key < home.key || (bestHome[k].key === home.key && bestRow[k] < row)))) break;
    at = k;
  }
  if (at >= most) return;
  if (best < most) best += 1;
  for (let k = best - 1; k > at; k -= 1) {
    bestD[k] = bestD[k - 1];
    bestRow[k] = bestRow[k - 1];
    bestHome[k] = bestHome[k - 1];
  }
  bestD[at] = d;
  bestRow[at] = row;
  bestHome[at] = home;
}

let nearBy = new Int32Array(64);
let nearReach2 = new Float64Array(64);

/**
 * The grains something has come near wake, nearest first: at most WAKE_MOST, and as many as there is room for. `seen`: the
 * systems on screen and where each grain shown in them is at `t`. Returns how many woke.
 */
export function wakeNear(light: Light, seen: readonly Seen[], pullers: Pullers, t: number): number {
  const most = Math.min(WAKE_MOST, light.room - light.count);
  best = 0;
  for (const s of seen) {
    const { home, at, origins } = s;
    if (home.loose > 0) {
      if (most > 0) {
        for (let row = 0; row < home.grains.count; row += 1) {
          if (home.rank[row] !== LOOSE) continue;
          pathState(home.grains, row, t, state);
          offer(state[0] * state[0] + state[1] * state[1] + state[2] * state[2], home, row, most);
        }
      }
      if (home.gone) continue;
    }
    if (most <= 0 || home.gone) continue;
    const places = home.planets.length + 1;
    let near = 0;
    for (let j = 0; j < pullers.count; j += 1) {
      if (pullers.wakes[j] === 0 || pullers.key[j] === home.key) continue;
      const m = pullers.m[j];
      const r = pullers.r[j];
      const sunFar = Math.hypot(pullers.x[j] - home.x, pullers.y[j] - home.y, pullers.z[j] - home.z);
      // The widest this one reaches here: round the sun, or (a planet is never farther off than the crowd's edge) round a planet.
      const widest = WAKE_MARGIN * Math.max(4 * r, (sunFar + home.far) * WAKE_SHARE);
      if (sunFar > widest + home.far) continue;
      if (nearBy.length <= near) {
        const wider = new Int32Array(nearBy.length * 2);
        wider.set(nearBy);
        nearBy = wider;
      }
      if (nearReach2.length < (near + 1) * places) {
        const wider = new Float64Array((near + 1) * places * 2);
        wider.set(nearReach2);
        nearReach2 = wider;
      }
      nearBy[near] = j;
      for (let p = 0; p < places; p += 1) {
        const far = p === 0 ? sunFar : Math.hypot(pullers.x[j] - origins[p * 3], pullers.y[j] - origins[p * 3 + 1], pullers.z[j] - origins[p * 3 + 2]);
        const reach = wakeReach(far, p === 0 ? home.m : PLANET_PULL * home.planets[p - 1].radius, m, r);
        nearReach2[near * places + p] = reach * reach;
      }
      near += 1;
    }
    if (near === 0) continue;
    const { parent } = home.grains;
    for (let k = 0; k < s.count; k += 1) {
      const row = s.rows[k];
      if (home.rank[row] !== ASLEEP) continue;
      const px = at[k * 3];
      const py = at[k * 3 + 1];
      const pz = at[k * 3 + 2];
      let closest = Infinity;
      for (let c = 0; c < near; c += 1) {
        const j = nearBy[c];
        const dx = pullers.x[j] - px;
        const dy = pullers.y[j] - py;
        const dz = pullers.z[j] - pz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < nearReach2[c * places + parent[row] + 1] && d2 < closest) closest = d2;
      }
      if (closest < Infinity) offer(closest, home, row, most);
    }
  }
  if (best > 0) {
    pack(pullers);
    for (let k = 0; k < best; k += 1) wakeRow(light, bestHome[k], bestRow[k], pullers, t);
  }
  // With no room left, what nothing holds any more is gone: it can neither sleep nor wake.
  if (light.count >= light.room) for (const s of seen) if (s.home.loose > 0) dropLoose(light, s.home);
  const woken = best;
  bestHome.length = 0;
  return woken;
}

function dropLoose(light: Light, home: Home): void {
  const g = own(light, home);
  for (let row = 0; row < g.count; row += 1) {
    if (home.rank[row] !== LOOSE) continue;
    home.rank[row] = GONE;
    light.lost += g.mass[row];
  }
  home.loose = 0;
}

/**
 * A new grain, awake (a crash's): false when there is no room for it. It belongs to `home` from now on, and may settle there.
 */
export function addGrain(light: Light, home: Home, g: { x: number; y: number; z: number; vx: number; vy: number; vz: number; mass: number; tone: number; threshold: number; kind: number }, pullers: Pullers, t: number): boolean {
  if (light.count >= light.room) return false;
  const row = newRow(light, home);
  const rows = home.grains;
  rows.parent[row] = -1;
  rows.mass[row] = g.mass;
  rows.tone[row] = g.tone;
  rows.threshold[row] = g.threshold;
  rows.kind[row] = g.kind;
  home.rank[row] = AWAKE;
  const i = light.count;
  grow(light, i + 1);
  light.count = i + 1;
  light.x[i] = g.x;
  light.y[i] = g.y;
  light.z[i] = g.z;
  light.vx[i] = g.vx;
  light.vy[i] = g.vy;
  light.vz[i] = g.vz;
  light.calm[i] = 0;
  light.key[i] = home.key;
  light.row[i] = row;
  light.parent[i] = -1;
  pack(pullers);
  pullOn(light, i, pullers, t);
  return true;
}

// ---------------------------------------------------------------------------------------------------------------------
// Going back to sleep

/** One row to fit a path in, before it is known to be wanted. */
const spare = newGrains(1);

/** The ellipse grain `i` is on round its sun (`parent` -1) or planet, into `spare`: false when it is open. */
function fitGrain(light: Light, i: number, home: Home, parent: number, t: number): boolean {
  if (home.gone) return false;
  if (parent < 0) {
    return fitPath(spare, 0, light.x[i] - home.x, light.y[i] - home.y, light.z[i] - home.z, light.vx[i] - home.vx, light.vy[i] - home.vy, light.vz[i] - home.vz, home.m, t);
  }
  const planet = home.planets[parent];
  if (planet === undefined) return false;
  planetAt(home, parent, t);
  return fitPath(spare, 0, light.x[i] - rail[0], light.y[i] - rail[1], light.z[i] - rail[2], light.vx[i] - rail[3], light.vy[i] - rail[4], light.vz[i] - rail[5], PLANET_PULL * planet.radius, t);
}

/** Grain `i` laid on the ellipse in `spare` (it is not taken out of the list: the caller does that). */
function lay(light: Light, i: number, home: Home, parent: number): void {
  const g = own(light, home);
  const row = light.row[i];
  g.parent[row] = parent;
  g.a[row] = spare.a[0];
  g.e[row] = spare.e[0];
  g.m0[row] = spare.m0[0];
  g.n[row] = spare.n[0];
  g.plane.set(spare.plane, row * 6);
  home.rank[row] = ASLEEP;
  const planet = parent >= 0 ? home.planets[parent] : undefined;
  home.far = Math.max(home.far, farEnd(g, row) + (planet === undefined ? 0 : planet.a * (1 + planet.e)));
}

/** Whether anything that wakes grains is near enough to wake grain `i` again. */
function stirring(light: Light, i: number, home: Home, parent: number, pullers: Pullers): boolean {
  const planet = parent >= 0;
  const ox = planet ? rail[0] : home.x;
  const oy = planet ? rail[1] : home.y;
  const oz = planet ? rail[2] : home.z;
  const mass = planet ? PLANET_PULL * home.planets[parent].radius : home.m;
  for (let j = 0; j < pullers.count; j += 1) {
    if (pullers.wakes[j] === 0 || pullers.key[j] === home.key) continue;
    const far = Math.hypot(pullers.x[j] - ox, pullers.y[j] - oy, pullers.z[j] - oz);
    const d = Math.hypot(pullers.x[j] - light.x[i], pullers.y[j] - light.y[i], pullers.z[j] - light.z[i]);
    if (d < wakeReach(far, mass, pullers.m[j], pullers.r[j])) return true;
  }
  return false;
}

/** Whether (ox, oy, oz), a mass `mass`, pulls grain `i` REST_RATIO times as hard as everything else together. */
function holds(light: Light, i: number, ox: number, oy: number, oz: number, mass: number): boolean {
  const dx = ox - light.x[i];
  const dy = oy - light.y[i];
  const dz = oz - light.z[i];
  const r2 = dx * dx + dy * dy + dz * dz + light.soft * light.soft;
  const f = (G * mass) / (r2 * Math.sqrt(r2));
  const ex = light.ax[i] - dx * f;
  const ey = light.ay[i] - dy * f;
  const ez = light.az[i] - dz * f;
  return f * f * (dx * dx + dy * dy + dz * dz) > REST_RATIO * REST_RATIO * (ex * ex + ey * ey + ez * ez);
}

/** Grain `i` belongs to `to` from now on (another sun pulls it harder than its own). */
function moveHome(light: Light, i: number, from: Home | undefined, to: Home): void {
  const row = newRow(light, to);
  const g = to.grains;
  g.parent[row] = -1;
  if (from !== undefined) {
    const was = light.row[i];
    const old = own(light, from);
    g.mass[row] = old.mass[was];
    g.tone[row] = old.tone[was];
    g.threshold[row] = old.threshold[was];
    g.kind[row] = old.kind[was];
    from.rank[was] = GONE;
  }
  to.rank[row] = AWAKE;
  light.key[i] = to.key;
  light.row[i] = row;
  light.parent[i] = -1;
  light.calm[i] = 0;
}

/**
 * Once a frame, after its steps (`seconds` of them in all, at the universe's time `t`): a grain whose sun has had the only
 * say for REST_SECONDS, on a closed orbit clear of it, goes back to sleep on that orbit; one flung clear of every system is
 * lost; one another sun has taken belongs to it.
 */
export function settleLight(light: Light, pullers: Pullers, seconds: number, t: number): void {
  const passed = Math.abs(seconds);
  light.frame += 1;
  let home: Home | undefined;
  for (let i = light.count - 1; i >= 0; i -= 1) {
    if (home === undefined || home.key !== light.key[i]) home = light.homes.get(light.key[i]);
    let calm = false;
    if (home !== undefined && !home.gone) {
      const planet = heldBy(light, i, home);
      if (planet !== null) {
        planetAt(home, light.parent[i], t);
        calm = holds(light, i, rail[0], rail[1], rail[2], PLANET_PULL * planet.radius);
      }
      if (!calm && holds(light, i, home.x, home.y, home.z, home.m)) {
        calm = true;
        if (planet !== null) {
          // It has left its planet for good: the planet no longer pulls it.
          light.parent[i] = -1;
          light.calm[i] = 0;
        }
      }
    }
    light.calm[i] = calm ? light.calm[i] + passed : 0;
    if (calm && home !== undefined && light.calm[i] >= REST_SECONDS) {
      const parent = light.parent[i];
      const body = parent >= 0 ? home.planets[parent].radius : home.r;
      if (fitGrain(light, i, home, parent, t) && nearEnd(spare, 0) > body * CLEAR_OF && farEnd(spare, 0) < LOST_AT && !stirring(light, i, home, parent, pullers)) {
        lay(light, i, home, parent);
        cut(light, i);
        continue;
      }
    }
    if ((i + light.frame) % LOOK_EVERY !== 0) continue;
    let nearest = Infinity;
    let hardest = 0;
    let to: Home | undefined;
    for (const h of light.homes.values()) {
      if (h.gone) continue;
      const d2 = (h.x - light.x[i]) ** 2 + (h.y - light.y[i]) ** 2 + (h.z - light.z[i]) ** 2;
      if (d2 < nearest) nearest = d2;
      const pull = h.m / Math.max(1e-9, d2);
      if (pull > hardest) {
        hardest = pull;
        to = h;
      }
    }
    if (nearest > LOST_AT * LOST_AT) lose(light, i);
    else if (!calm && to !== undefined && to !== home && light.parent[i] < 0) moveHome(light, i, home, to);
  }
}

/** A system leaves the screen: its grains awake go back to sleep at once, each on the ellipse it is on; one on no closed orbit is lost. */
export function sleepHome(light: Light, key: number, t: number): void {
  const home = light.homes.get(key);
  for (let i = light.count - 1; i >= 0; i -= 1) {
    if (light.key[i] !== key) continue;
    if (home !== undefined && rest(light, i, home, t)) cut(light, i);
    else lose(light, i);
  }
}

/** Grain `i` laid on the closed orbit it is on now, round its planet or else its sun; false when it is on none. */
function rest(light: Light, i: number, home: Home, t: number): boolean {
  let parent = light.parent[i];
  let fits = fitGrain(light, i, home, parent, t);
  if (!fits && parent >= 0) {
    parent = -1;
    fits = fitGrain(light, i, home, parent, t);
  }
  if (fits) lay(light, i, home, parent);
  return fits;
}

/** The dial's room. When it comes down, the calmest go to sleep at once; if that is not enough, the calmest left are lost. */
export function setRoom(light: Light, room: number, t: number): void {
  light.room = Math.max(0, Math.floor(room));
  let over = light.count - light.room;
  if (over <= 0) return;
  const order = Array.from({ length: light.count }, (_, i) => i);
  order.sort((a, b) => light.calm[b] - light.calm[a] || light.key[a] - light.key[b] || light.row[a] - light.row[b]);
  const out = new Uint8Array(light.count); // 1 asleep, 2 lost
  for (const i of order) {
    if (over === 0) break;
    const home = light.homes.get(light.key[i]);
    if (home === undefined || !rest(light, i, home, t)) continue;
    out[i] = 1;
    over -= 1;
  }
  for (const i of order) {
    if (over === 0) break;
    if (out[i] !== 0) continue;
    out[i] = 2;
    over -= 1;
  }
  for (let i = light.count - 1; i >= 0; i -= 1) {
    if (out[i] === 1) cut(light, i);
    else if (out[i] === 2) lose(light, i);
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// A sun that changes

/**
 * A sun's mass has changed (what it ate, EDIT): every sleeping grain's path is fitted again from where it is and how it
 * goes, which is what gravity would do; one the lighter sun no longer holds wakes in its turn. Nothing else does. A
 * change under REFIT_FROM waits until it adds up to more.
 */
export function sunChanged(light: Light, home: Home, mass: number, t: number): void {
  home.m = mass;
  if (home.gone || Math.abs(mass / home.fitted - 1) < REFIT_FROM) return;
  const g = own(light, home);
  for (let row = 0; row < g.count; row += 1) {
    if (home.rank[row] !== ASLEEP || g.parent[row] >= 0) continue;
    pathState(g, row, t, state);
    if (fitPath(g, row, state[0], state[1], state[2], state[3], state[4], state[5], mass, t)) continue;
    home.rank[row] = LOOSE;
    home.loose += 1;
  }
  home.fitted = mass;
  home.far = farthest(home);
}

/** A sun is gone: its whole crowd wakes (in its turn) and flies off straight. */
export function sunGone(light: Light, home: Home): void {
  if (home.gone) return;
  home.gone = true;
  const g = own(light, home);
  for (let row = 0; row < g.count; row += 1) {
    if (home.rank[row] !== ASLEEP) continue;
    home.rank[row] = LOOSE;
    home.loose += 1;
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// The rewind

type HomeCopy = { home: Home; grains: Grains; rank: Uint8Array; far: number; stirred: number; fitted: number; gone: boolean; loose: number };

/** Every number of the crowd at one moment. The systems' own rows are shared with it until one is next written to. */
export type LightCopy = {
  count: number;
  f: Record<(typeof F64)[number], Float64Array>;
  key: Int32Array;
  row: Int32Array;
  parent: Int16Array;
  homes: HomeCopy[];
  frame: number;
  stirs: number;
  eaten: number;
  lost: number;
};

export function copyLight(light: Light): LightCopy {
  const n = light.count;
  const f = {} as LightCopy['f'];
  for (const name of F64) f[name] = light[name].slice(0, n);
  const homes: HomeCopy[] = [];
  for (const home of light.homes.values()) {
    home.shared = true;
    homes.push({ home, grains: home.grains, rank: home.rank, far: home.far, stirred: home.stirred, fitted: home.fitted, gone: home.gone, loose: home.loose });
  }
  return { count: n, f, key: light.key.slice(0, n), row: light.row.slice(0, n), parent: light.parent.slice(0, n), homes, frame: light.frame, stirs: light.stirs, eaten: light.eaten, lost: light.lost };
}

/**
 * Puts the crowd back as the copy was, to the bit (grains since eaten or lost are back; a system taken in since is let go,
 * for its seed to make again). The systems' suns, and the room, are the caller's. The copy can be used again.
 */
export function restoreLight(light: Light, copy: LightCopy): void {
  grow(light, copy.count);
  for (const name of F64) light[name].set(copy.f[name]);
  light.key.set(copy.key);
  light.row.set(copy.row);
  light.parent.set(copy.parent);
  light.count = copy.count;
  light.frame = copy.frame;
  light.stirs = copy.stirs;
  light.eaten = copy.eaten;
  light.lost = copy.lost;
  light.homes.clear();
  for (const c of copy.homes) {
    const { home } = c;
    home.grains = c.grains;
    home.rank = c.rank;
    home.far = c.far;
    home.stirred = c.stirred;
    home.fitted = c.fitted;
    home.gone = c.gone;
    home.loose = c.loose;
    home.shared = true;
    light.homes.set(home.key, home);
  }
  railHome = null;
}

/** The rewind's copies, oldest first: keep one each time `sandbox-rewind.ts`'s `rewindTick` keeps one, so the two go back together. */
export type LightRing = { most: number; copies: LightCopy[] };
export const newLightRing = (most = 120): LightRing => ({ most, copies: [] });

export function keepLight(ring: LightRing, light: Light): void {
  if (ring.copies.length >= ring.most) ring.copies.splice(0, ring.copies.length - ring.most + 1);
  ring.copies.push(copyLight(light));
}

/** Back `seconds` (counted in copies kept, `every` seconds apart, as `rewindBack` counts them); the newer copies go. False when there is none. */
export function rewindLight(ring: LightRing, light: Light, seconds: number, every = 1): boolean {
  const n = ring.copies.length;
  if (n === 0 || Number.isNaN(seconds)) return false;
  const at = n - 1 - Math.min(n - 1, Math.max(0, Math.round(seconds / every)));
  restoreLight(light, ring.copies[at]);
  ring.copies.length = at + 1;
  return true;
}

/** The mass of every grain there still is, asleep or awake. */
export function crowdMass(light: Light): number {
  let m = 0;
  for (const home of light.homes.values()) for (let row = 0; row < home.grains.count; row += 1) if (home.rank[row] !== GONE) m += home.grains.mass[row];
  return m;
}
