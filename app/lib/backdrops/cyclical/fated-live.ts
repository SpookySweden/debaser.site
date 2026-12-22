import type { AtlasStore } from '../starfieldplus/atlas';
import { addFree, burst, centreOf, DWARF, flash, freeCap, PLANET, SUN, sunRadiusOf, underScreen, WHOLE, type Free, type Sandbox } from '../starfieldplus/powers';
import { placeOnOrbit, project, type Camera, type Moon, type Planet, type StarSystem, type Vec } from '../starfieldplus/universe';
import type { Shed } from './debris';
import { cappedOf, fatedState, sinkShare, spikeMoons, type BodyFate, type FatedEvent, type FatedState } from './fated';
import { fellBetween, newSpikeLive, spikeShed, spikeU, spikeWrite, type SpikeLive } from './spike-play';

/**
 * FATED CRASHES, F3 and F4 (OMEGA-STRUCTURE FATED-CRASHES.md), live in a galaxy: the comets play, and the lasting ones (a moon
 * into a ring, a world into its sun) sink and happen, on the real clock's share of the cycle, never the galaxy's own time.
 * Luke, 2026-12-11: "make it so that they can be stopped and they arent some unstoppable force", and to "Should breaking
 * moons and falling worlds be stoppable too?": "Yes, all of them".
 *
 * - A comet is a real body for its last COMET_S seconds: a loose body (`addFree`) GUIDED along a set path to its target's
 *   present place (so it arrives whatever TIME does); `fatedGuard` and `fatedGuide`, one line each in the galaxy's stepper,
 *   end the guidance for good when anything touches it (a grab, a crash, the WELL, a NOVA's push, its target's system held,
 *   pushed or set loose) and otherwise set it back on its path. Still guided at its moment: the guidance makes the hit.
 * - A sinking body's rail is written each step from `fatedState` (the orbit's size, a moon gone and its planet ringed, a world
 *   gone): pure, so another reader, a reload or the clock dragged back agrees. A press on a sinking body holds it
 *   (`fatedPress`): it follows the hand along its rail, heavily; let go at its old orbit or beyond, it is STOPPED.
 * - What this reader stopped is kept in its own store (`debaser-cyclical`, beside the finds, one key a galaxy and cycle), so
 *   `fatedState` skips it after a reload too. Nothing is shared and nothing goes to the database.
 *
 * PORTABLE apart from the store it is handed: no clock (the caller says the share), no browser. It reads a galaxy's systems,
 * sandbox and time through `FatedSky`, so the check drives it on a sandbox of its own.
 */

/**
 * The galaxy as fate reads it. G1: `frame` moves a point of system `k`'s to where the picture draws it for the camera
 * (`inFrameDrawn`: with the gear on, its system STARS times as far, its worlds at their true distances); `moon` a moon of world `p`'s, from its
 * world's place (both as they are): a moon goes out from its world by the moons' ruler, not the sun's; `geared` says the gear is on.
 */
export type FatedSky = { systems: StarSystem[]; sb: Sandbox; time: () => number; frame?: (p: Vec, k: number) => void; moon?: (world: Vec, moon: Vec, k: number, p: number) => void; geared?: () => boolean; /** Whether system `k`'s sun went out with the galaxy's age (nobody's hand). */ aged?: (k: number) => boolean };
/** Nobody has touched system `k`: its sun as it was, or gone out of old age (who came later finds it out too, and has stopped nothing). */
const untouched = (sky: FatedSky, k: number): boolean => sky.sb.how[k] === WHOLE || (sky.sb.how[k] === DWARF && sky.aged?.(k) === true);

/** A comet is a body for this long before its moment (real seconds). */
export const COMET_S = 40;
/** A reader come near later than this share of its flight no longer meets the comet (it would appear beside its target). */
export const COMET_LATE = 0.75;
/** It comes in from this many of its system's reaches out. */
export const COMET_FROM = 1.5;
/** Its speed at the strike (units a second): fast, slow. */
export const STRIKE = { fast: 30, slow: 8 };
/** The comet as a body: its mass (over CROWD's WRECK_FROM, so a fast hit leaves lumps), size and colour. */
export const COMET = { m: 0.03, r: 0.08, tone: 0.62 };
/** V4c: a spike's comet as the strike meets its moon (always fast). */
const SPIKE_COMET = { m: COMET.m, r: COMET.r, speed: STRIKE.fast };
/** Every body a FATED comet became (EDIT names its card COMET, not ADDED PLANET: the coordinator's fix (a), 2026-12-12). */
export const FATED_COMETS = new WeakSet<Free>();
/** The WELL ends a comet's guidance within this far of it. */
export const WELL_REACH = 60;
/** How much a guided comet's speed may differ from what its path set before something has pushed it (units a second). */
export const PUSHED = 0.5;
/** Its target's system pushed farther than this from where it was when the comet set off (units): the comet flies on, guided no more. */
export const MOVED = 1;
/** The hold (F4): how a held body's orbit follows the hand each picture (a moon, a world: weight), and how far out it may be pulled. */
export const HOLD = { moon: 0.2, world: 0.08, most: 1.15 };
/** How a body let go at its old orbit eases back to it (a share of the way each picture: about a second). */
export const SETTLE = 0.08;

/** How this reader stopped one: caught or pulled back (or EDIT took it while it sank), or it was already theirs before. */
export const STOPPED = { stopped: 0, spared: 1 } as const;

/** A comet in flight: its body, how far out it starts, the speed its path last set, and its target's system's push when it set off. */
type Guided = { event: FatedEvent; body: Free; reach: number; v: [number, number, number]; off: [number, number, number]; ended: boolean; struck: boolean };
type Hold = { key: string; event: FatedEvent; size: number };
/** A body let go short of its old orbit sinks on from there (`from` the share, `size` then); let go at it, it eases to 1. */
type After = { from: number; size: number } | { settle: number };

export type FatedLive = {
  seed: number;
  n: number;
  /** The list as it plays at the CYCLE last stepped at (`cappedOf`, in `lives`), the whole list, and that CYCLE's minutes. */
  events: FatedEvent[];
  all: FatedEvent[];
  cappedFor: number;
  /** From when to when this galaxy has suns, as shares of the cycle: nothing of the list happens outside it (HOME's is dealt over the whole cycle). */
  lives: readonly [number, number];
  /** Each stopped event's id, and how (`STOPPED`). */
  stopped: Map<string, number>;
  store: AtlasStore | null;
  /** The share last stepped at (NaN before the first). */
  s: number;
  minutes: number;
  /** The lasting events whose moment has been met this session, and whether each system was already the reader's when its sinking began. */
  met: Set<string>;
  yours: Map<string, boolean>;
  after: Map<string, After>;
  hold: Hold | null;
  guided: Guided | null;
  /** The comets already played (or passed) this session, and those that struck here (the galaxy's own crash record has them). */
  flown: Set<string>;
  struck: Set<string>;
  /** The rails as made, for the bodies fate touches. */
  rail: Map<Planet | Moon, number>;
  moons: Map<Planet, Moon[]>;
  ring: Map<Planet, boolean>;
  state: FatedState;
  /** V4c: the spikes being played for this reader (their lumps on rails), by event id. */
  spikes: Map<string, SpikeLive>;
};

const indexOf = (e: FatedEvent): number => Number(e.id.split('.')[2]);

/** A galaxy's live fate, with the reader's store of what they stopped (loaded now; `null`: none kept). */
export function newFatedLive(seed: number, n: number, events: FatedEvent[], systems: readonly StarSystem[], store: AtlasStore | null, lives: readonly [number, number] = [0, Infinity]): FatedLive {
  const live: FatedLive = { seed, n, events, all: events, cappedFor: Number.NaN, lives, stopped: new Map(), store, s: Number.NaN, minutes: 60, met: new Set(), yours: new Map(), after: new Map(), hold: null, guided: null, flown: new Set(), struck: new Set(), rail: new Map(), moons: new Map(), ring: new Map(), state: { bodies: new Map(), rings: new Set() }, spikes: new Map() };
  for (const e of events) {
    const planet = systems[e.system]?.planets[e.planet];
    if (e.kind === 'comet' || planet === undefined) continue;
    live.rail.set(planet, planet.a);
    live.moons.set(planet, planet.moons);
    live.ring.set(planet, planet.ring);
    for (const moon of planet.moons) live.rail.set(moon, moon.a);
  }
  store?.load((list) => {
    for (const code of list) {
      const e = events.find((x) => indexOf(x) === code >> 2);
      if (e !== undefined && !live.stopped.has(e.id)) live.stopped.set(e.id, code & 3);
    }
  });
  return live;
}

/** This reader stopped `e` (kept for this galaxy and cycle, after a reload too). */
function stop(live: FatedLive, e: FatedEvent, how: number): void {
  if (live.stopped.has(e.id)) return;
  live.stopped.set(e.id, how);
  live.store?.save([indexOf(e) * 4 + how]);
}

export type StepOpts = {
  /** Whether system `k` is among the crowds in sight (a comet is flown only there). */
  near: (k: number) => boolean;
  /** The pointer (cells), the camera and the screen, for a hold. */
  pointer: { x: number; y: number; down: boolean } | null;
  camera: Camera;
  w: number;
  h: number;
  random: () => number;
  /** V4c: a spike's crash as `shed` made it, at the struck moon, for the galaxy's grains (CROWD's wreckage); absent: none. */
  wreck?: (left: Shed) => void;
};

const at: Vec = { x: 0, y: 0, z: 0 };
const centre: Vec = { x: 0, y: 0, z: 0 };

/**
 * One step of a galaxy's fate at share `s` of a cycle of `minutes` (the cosmos's moment: the real clock, or SANDBOX's). Call
 * before the galaxy's own step: it writes the rails, starts and ends comets' flights, and moves a held body.
 */
export function fatedStep(live: FatedLive, sky: FatedSky, s: number, minutes: number, opts: StepOpts): void {
  const last = live.s;
  live.minutes = minutes;
  if (minutes !== live.cappedFor) [live.events, live.cappedFor] = [cappedOf(live.all, minutes).filter((e) => e.at >= live.lives[0] && e.at < live.lives[1]), minutes];
  live.s = s;
  const { sb, systems } = sky;
  // Dragged back: what had not happened yet is to come again (what was stopped stays stopped).
  if (s < last) {
    for (const e of live.events) if (e.at > s) [live.met, live.flown, live.struck, live.spikes].forEach((set) => set.delete(e.id));
    live.after.clear();
  }
  // The lasting ones: whose they are when their sinking begins, and their moment met.
  for (const e of live.events) {
    if (e.kind === 'comet' || e.kind === 'spike') continue;
    const whole = untouched(sky, e.system);
    const from = e.at - sinkShare(e, minutes);
    if (s >= from && !live.yours.has(e.id)) live.yours.set(e.id, Number.isNaN(last) || last < from ? !whole : false);
    if (s < e.at || live.met.has(e.id)) continue;
    live.met.add(e.id);
    // Met in this session's stepping (not past when the galaxy was come into): stopped if it is not on its sinking rail now.
    if (Number.isNaN(last) || last >= e.at) continue;
    const held = live.hold?.event === e;
    const after = live.after.get(e.id);
    if (held || (after !== undefined && 'settle' in after)) stop(live, e, STOPPED.stopped);
    else if (!whole) stop(live, e, live.yours.get(e.id) === true ? STOPPED.spared : STOPPED.stopped);
    if (held) live.hold = null;
  }
  live.state = fatedState(live.events, s, minutes, new Set(live.stopped.keys()));
  holdStep(live, sky, opts);
  writeRails(live, systems);
  cometStep(live, sky, s, minutes, opts);
  // (After the comets: at its moment the struck moon is still on its rail for the strike, then it is lumps.)
  writeSpikes(live, sky, s, minutes, opts.random);
}

/**
 * V4c: every spike from its moment on, unless this reader stopped it (held its comet off): the struck moon gone, its lumps on
 * their rails and ending as `spikeLumps` says (`spike-play.ts`), from the list alone, whether or not this reader saw the
 * comet. A lump that falls onto the world sparks there when the clock goes over its end.
 */
function writeSpikes(live: FatedLive, sky: FatedSky, s: number, minutes: number, random: () => number): void {
  const t = sky.time();
  for (const e of live.events) {
    if (e.kind !== 'spike' || e.at > s || live.stopped.has(e.id)) continue;
    const system = sky.systems[e.system];
    const planet = system?.planets[e.planet];
    const struck = planet === undefined ? undefined : (live.moons.get(planet) ?? planet.moons)[e.moon];
    if (planet === undefined || struck === undefined) continue;
    const u = spikeU(e, s, minutes);
    let sp = live.spikes.get(e.id);
    if (sp === undefined) live.spikes.set(e.id, (sp = newSpikeLive(e, planet, struck, SPIKE_COMET, t)));
    const last = sp.u;
    spikeWrite(planet, struck, e, sp, u, t);
    sp.u = u;
    if (Number.isNaN(last) || u - last > 0.05 || sky.sb.how[e.system] !== WHOLE) continue;
    for (const i of fellBetween(sp, last, u)) {
      centreOf(sky.sb, system, e.system, centre);
      placeOnOrbit(planet, t, at);
      const [x, y, z] = [centre.x + at.x, centre.y + at.y, centre.z + at.z];
      placeOnOrbit(sp.moons[i], t, at);
      const d = Math.hypot(at.x, at.y, at.z) || 1;
      const ground = { x: x + (at.x / d) * planet.radius, y: y + (at.y / d) * planet.radius, z: z + (at.z / d) * planet.radius };
      burst(sky.sb, ground, { x: 0, y: 0, z: 0 }, 16, 3, sp.rails[i].tone, random);
      flash(sky.sb, ground, planet.radius * 1.5 + 0.5, 0.5);
    }
  }
}

/** Every body fate touches back on its rail as made (before the next cycle's fate takes the galaxy over). */
export function fatedRestore(live: FatedLive): void {
  for (const [body, a] of live.rail) body.a = a;
  for (const [planet, moons] of live.moons) {
    planet.moons = moons;
    planet.ring = live.ring.get(planet) ?? planet.ring;
    planet.gone = undefined;
  }
}

/** Every touched body's rail as fate (and the hand) has it now; the rest as made. */
function writeRails(live: FatedLive, systems: readonly StarSystem[]): void {
  fatedRestore(live);
  for (const b of live.state.bodies.values()) {
    const planet = systems[b.system]?.planets[b.planet];
    if (planet === undefined) continue;
    const size = sizeOf(live, b);
    if (b.moon >= 0) {
      const moon = (live.moons.get(planet) ?? planet.moons)[b.moon];
      if (moon === undefined) continue;
      if (b.gone) planet.moons = planet.moons.filter((m) => m !== moon);
      else moon.a = (live.rail.get(moon) ?? moon.a) * size;
    } else if (b.gone) planet.gone = true;
    else planet.a = (live.rail.get(planet) ?? planet.a) * size;
  }
  for (const key of live.state.rings) {
    const [k, p] = key.split(':').map(Number);
    const planet = systems[k]?.planets[p];
    if (planet !== undefined) planet.ring = true;
  }
}

/** A sinking body's orbit size now: in the hand, let go, or on fate's curve. */
function sizeOf(live: FatedLive, b: BodyFate): number {
  if (b.gone) return b.size;
  if (live.hold?.key === b.key) return live.hold.size;
  const after = live.after.get(b.event.id);
  if (after === undefined) return b.size;
  if ('settle' in after) return after.settle;
  const u = Math.min(1, Math.max(0, (live.s - after.from) / Math.max(1e-12, b.event.at - after.from)));
  return after.size - u * u * (after.size - b.event.floor);
}

/** Whether planet `p` of system `k` has fallen into its sun, for this reader, now. */
export const fallen = (live: FatedLive, k: number, p: number): boolean => live.state.bodies.get(`${k}:${p}`)?.gone === true;

// ---- F4: the hold ----

/** Where a touched body is now, in the galaxy (a moon round its planet's place), and its parent's. */
function placeOf(sky: FatedSky, b: BodyFate, out: Vec, parent: Vec): boolean {
  const system = sky.systems[b.system];
  const planet = system?.planets[b.planet];
  if (planet === undefined) return false;
  centreOf(sky.sb, system, b.system, parent);
  placeOnOrbit(planet, sky.time(), out);
  [out.x, out.y, out.z] = [parent.x + out.x, parent.y + out.y, parent.z + out.z];
  if (b.moon < 0) return true;
  const moon = planet.moons[b.moon];
  if (moon === undefined) return false;
  [parent.x, parent.y, parent.z] = [out.x, out.y, out.z];
  placeOnOrbit(moon, sky.time(), out);
  [out.x, out.y, out.z] = [parent.x + out.x, parent.y + out.y, parent.z + out.z];
  return true;
}

const where = { sx: 0, sy: 0, depth: 0 };
const hand: Vec = { x: 0, y: 0, z: 0 };

/** G1: a body's place and its parent's (from `placeOf`), moved to where the picture draws its system. */
const framed = (sky: FatedSky, b: BodyFate): void => {
  drawnOf(sky, b, centre, at);
  sky.frame?.(centre, b.system);
};
/** A place of body `b`'s (on its rail, or where it is), moved to where it is drawn: `parent` its parent's place as it is. */
const drawnOf = (sky: FatedSky, b: BodyFate, parent: Vec, p: Vec): void => {
  if (b.moon >= 0 && sky.moon !== undefined) sky.moon(parent, p, b.system, b.planet);
  else sky.frame?.(p, b.system);
};

/**
 * A press at (`x`, `y`) on a SINKING body takes hold of it (only those, so nothing else a press does changes): true when it
 * did, and the press goes no further. Tested before the press reaches the sandbox, as EDIT's pick is.
 */
export function fatedPress(live: FatedLive, sky: FatedSky, x: number, y: number, camera: Camera, w: number, h: number): boolean {
  let best: BodyFate | null = null;
  let gap = Infinity;
  for (const b of live.state.bodies.values()) {
    if (b.gone || sky.sb.how[b.system] !== WHOLE || !placeOf(sky, b, at, centre)) continue;
    framed(sky, b);
    project(camera, at.x, at.y, at.z, w, h, where);
    if (where.depth <= 0) continue;
    const system = sky.systems[b.system];
    const r = b.moon >= 0 ? (system.planets[b.planet].moons[b.moon]?.radius ?? 0.05) : system.planets[b.planet].radius;
    const d = Math.hypot(where.sx - x, where.sy - y);
    if (d < Math.max(4, (r * camera.focal) / where.depth + 2) && d < gap) [best, gap] = [b, d];
  }
  if (best === null) return false;
  live.hold = { key: best.key, event: best.event, size: sizeOf(live, best) };
  live.after.delete(best.event.id);
  return true;
}

/**
 * Whether a press at (`x`, `y`) lands on the guided comet as the sandbox last drew it, within the reach a SHIFT press has
 * (`freeUnder`'s). Luke, 2026-12-12, "Yes, plain press": a plain press takes a FATED comet, as it takes a sinking moon or
 * world; every other body still needs SHIFT, and a press on empty sky still pans.
 */
export function fatedCometAt(live: FatedLive, x: number, y: number): boolean {
  const g = live.guided;
  if (g === null || g.ended || !g.body.alive || Number.isNaN(g.body.sx)) return false;
  return Math.hypot(g.body.sx - x, g.body.sy - y) < Math.max(4, g.body.sr + 2);
}

/** The guided comet's key as CRASH MARKS names a loose body (`f<id>`), while event `id` flies on its path; null otherwise. */
export function fatedCometKey(live: FatedLive, id: string): string | null {
  const g = live.guided;
  return g === null || g.ended || !g.body.alive || g.event.id !== id ? null : `f${g.body.id}`;
}

/**
 * "Stay on the comet" (Luke, 2026-12-12): the camera on a FATED comet taken by hand. While the hand holds it the camera holds
 * still (the comet stays under the pointer, and nothing the hand does moves the view); let go, the camera keeps where it was
 * from the comet (so the comet keeps its place on the screen), its speed eased up to the comet's, critically damped (no
 * swing past), never more than FOLLOW_MOST times the comet's own speed (plus FOLLOW_FLOOR units a second).
 */
export type Follow = { id: number; x: number; y: number; z: number; yaw: number; pitch: number; vx: number; vy: number; vz: number; ox: number; oy: number; oz: number; bx: number; by: number; bz: number };
/** Seconds the follow takes to settle on the comet's speed and place. */
export const FOLLOW_SETTLE = 0.2;
export const FOLLOW_MOST = 1.5;
export const FOLLOW_FLOOR = 5;

/** A follow begun on body `b` from the camera's pose. */
export const newFollow = (id: number, pose: { x: number; y: number; z: number; yaw: number; pitch: number }, b: { x: number; y: number; z: number }): Follow =>
  ({ id, x: pose.x, y: pose.y, z: pose.z, yaw: pose.yaw, pitch: pose.pitch, vx: 0, vy: 0, vz: 0, ox: pose.x - b.x, oy: pose.y - b.y, oz: pose.z - b.z, bx: b.x, by: b.y, bz: b.z });

/** One step (`dt` real seconds) of a follow, the comet at `b` and `held` whether the hand has it. The look (yaw, pitch) is never turned. */
export function followStep(f: Follow, b: { x: number; y: number; z: number }, held: boolean, dt: number): void {
  const [ux, uy, uz] = dt > 0 ? [(b.x - f.bx) / dt, (b.y - f.by) / dt, (b.z - f.bz) / dt] : [0, 0, 0];
  [f.bx, f.by, f.bz] = [b.x, b.y, b.z];
  if (held) {
    // Held: the camera stays put, and the place kept from the comet is where the hand has it now.
    [f.vx, f.vy, f.vz] = [0, 0, 0];
    [f.ox, f.oy, f.oz] = [f.x - b.x, f.y - b.y, f.z - b.z];
    return;
  }
  // Critically damped: the speed eased toward the comet's plus the gap closed (rate 2/T, the gap at 1/(2T)); the gap as it
  // will be after this step's move at the comet's speed, so a camera caught up sits on its place, not a step ahead of it.
  const k = Math.min(1, (2 / FOLLOW_SETTLE) * dt);
  const gap = 1 / (2 * FOLLOW_SETTLE);
  f.vx += (ux + (b.x + f.ox - f.x - ux * dt) * gap - f.vx) * k;
  f.vy += (uy + (b.y + f.oy - f.y - uy * dt) * gap - f.vy) * k;
  f.vz += (uz + (b.z + f.oz - f.z - uz * dt) * gap - f.vz) * k;
  const most = FOLLOW_MOST * Math.hypot(ux, uy, uz) + FOLLOW_FLOOR;
  const speed = Math.hypot(f.vx, f.vy, f.vz);
  if (speed > most) [f.vx, f.vy, f.vz] = [(f.vx * most) / speed, (f.vy * most) / speed, (f.vz * most) / speed];
  f.x += f.vx * dt;
  f.y += f.vy * dt;
  f.z += f.vz * dt;
}

/** V4c (`spikeMoonsNow`, for L1's MOON HALO): planet `p` of system `k`'s moons now as the list has them, or null when no spike is being played on it. */
export function spikeMoonsOf(live: FatedLive, planet: Planet, k: number, p: number): number | null {
  for (const [id, sp] of live.spikes) {
    const e = live.events.find((x) => x.id === id);
    if (e === undefined || e.system !== k || e.planet !== p || live.stopped.has(id) || !(sp.u >= 0)) continue;
    return spikeMoons(e, (live.moons.get(planet) ?? planet.moons).length, sp.u);
  }
  return null;
}

/** A place on the screen (cells), null when behind the camera. */
type Seen = { x: number; y: number } | null;
const seenOf = (p: Vec, camera: Camera, w: number, h: number): Seen => {
  project(camera, p.x, p.y, p.z, w, h, where);
  return where.depth <= 0 ? null : { x: where.sx, y: where.sy };
};

/**
 * F5's drive window (as STARFIELDPLUS's `__debaserDriveSeen`): where the guided comet and the sinking bodies are on the screen,
 * which are held and stopped. Only the local drive asks for it; nothing shipped does.
 */
export function fatedSeen(live: FatedLive, sky: FatedSky, camera: Camera, w: number, h: number): Record<string, unknown> {
  const g = live.guided;
  const bodies: Record<string, unknown>[] = []; // typed: the checks compiled without --strict read a bare [] as never[]
  for (const b of live.state.bodies.values()) {
    if (b.gone || !placeOf(sky, b, at, centre)) continue;
    framed(sky, b);
    project(camera, at.x, at.y, at.z, w, h, where);
    const near = where.depth;
    project(camera, centre.x, centre.y, centre.z, w, h, where);
    // A moon's planet: its radius on the screen (cells), and whether the moon is before it.
    const reach = b.moon >= 0 && where.depth > 0 ? (sky.systems[b.system].planets[b.planet].radius * camera.focal) / where.depth : 0;
    bodies.push({ id: b.event.id, key: b.key, kind: b.event.kind, at: seenOf(at, camera, w, h), parent: seenOf(centre, camera, w, h), reach, front: near < where.depth, whole: sky.sb.how[b.system] === WHOLE, size: b.size });
  }
  return {
    // (G1: with the gear on, the comet is where it is drawn: a loose body's place in the frame is the picture's own.)
    comet: g === null || g.ended || !g.body.alive ? null : { id: g.event.id, at: sky.geared?.() === true ? (Number.isNaN(g.body.sx) ? null : { x: g.body.sx, y: g.body.sy }) : seenOf(g.body, camera, w, h), drawn: Number.isNaN(g.body.sx) ? null : { x: g.body.sx, y: g.body.sy, r: g.body.sr } },    bodies,
    held: live.hold === null ? null : live.hold.event.id,
    stopped: [...live.stopped.entries()],
    s: live.s,
    // V4c: each spiked world on the screen, its moons now and how far through its spike (the strip's drive clicks it to follow it).
    spikes: live.events.filter((e) => e.kind === 'spike').map((e) => {
      const planet = sky.systems[e.system]?.planets[e.planet];
      if (planet === undefined) return { id: e.id, at: null, moons: 0, u: Number.NaN };
      centreOf(sky.sb, sky.systems[e.system], e.system, centre);
      placeOnOrbit(planet, sky.time(), at);
      [at.x, at.y, at.z] = [centre.x + at.x, centre.y + at.y, centre.z + at.z];
      sky.frame?.(at, e.system);
      return { id: e.id, at: seenOf(at, camera, w, h), moons: planet.moons.length, u: spikeU(e, live.s, live.minutes), stopped: live.stopped.has(e.id) };
    }),
  };
}

/** While held, the orbit's size follows the hand (the hand's distance from the parent in the orbit's plane over the orbit's own size); let go, it is stopped or sinks on. */
function holdStep(live: FatedLive, sky: FatedSky, opts: StepOpts): void {
  const hold = live.hold;
  if (hold === null) return;
  const b = live.state.bodies.get(hold.key);
  if (b === undefined || b.gone || sky.sb.how[b.system] !== WHOLE) {
    live.hold = null;
    return;
  }
  const pointer = opts.pointer;
  if (pointer === null || !pointer.down) {
    live.hold = null;
    if (hold.size >= 1) live.after.set(b.event.id, { settle: hold.size });
    else live.after.set(b.event.id, { from: live.s, size: hold.size });
    return;
  }
  const planet = sky.systems[b.system].planets[b.planet];
  const orbit = b.moon >= 0 ? (live.moons.get(planet) ?? planet.moons)[b.moon] : planet;
  if (orbit === undefined || !placeOf(sky, b, at, centre)) return;
  // (G1: the parent where the picture has it, so the hand's ray, from the camera as drawn, meets the orbit drawn.)
  // (TRUE BODIES: and the rail's own size as it is drawn, which the hand's reach is measured against.)
  const own = live.rail.get(orbit) ?? orbit.a;
  const onRail = { x: centre.x + orbit.px * own, y: centre.y + orbit.py * own, z: centre.z + orbit.pz * own };
  drawnOf(sky, b, centre, onRail);
  framed(sky, b);
  const drawnOwn = sky.geared?.() !== true ? own : Math.max(1e-9, Math.hypot(onRail.x - centre.x, onRail.y - centre.y, onRail.z - centre.z));
  // The hand's ray against the orbit's plane (through the parent, across p and q).
  const c = opts.camera;
  underScreen(c, opts.w, opts.h, pointer.x, pointer.y, 1, hand);
  const [dx, dy, dz] = [hand.x - c.x, hand.y - c.y, hand.z - c.z];
  const nx = orbit.py * orbit.qz - orbit.pz * orbit.qy;
  const ny = orbit.pz * orbit.qx - orbit.px * orbit.qz;
  const nz = orbit.px * orbit.qy - orbit.py * orbit.qx;
  const facing = dx * nx + dy * ny + dz * nz;
  let reach: number;
  if (Math.abs(facing) > 1e-6) {
    const t = ((centre.x - c.x) * nx + (centre.y - c.y) * ny + (centre.z - c.z) * nz) / facing;
    reach = t > 0 ? Math.hypot(c.x + dx * t - centre.x, c.y + dy * t - centre.y, c.z + dz * t - centre.z) : 0;
  } else reach = 0;
  const want = Math.min(HOLD.most, Math.max(b.event.floor, reach / drawnOwn));
  hold.size += (want - hold.size) * (b.moon >= 0 ? HOLD.moon : HOLD.world);
}

/** The dotted circle a held body's orbit started from: `count` points of it, in the galaxy, or (`drawn`) where the picture draws them (empty when nothing is held). */
export function heldRail(live: FatedLive, sky: FatedSky, count: number, drawn = false): Vec[] {
  const hold = live.hold;
  const b = hold === null ? undefined : live.state.bodies.get(hold.key);
  if (b === undefined || !placeOf(sky, b, at, centre)) return [];
  const planet = sky.systems[b.system].planets[b.planet];
  const orbit = b.moon >= 0 ? (live.moons.get(planet) ?? planet.moons)[b.moon] : planet;
  if (orbit === undefined) return [];
  const own = live.rail.get(orbit) ?? orbit.a;
  const out: Vec[] = [];
  for (let i = 0; i < count; i += 1) {
    const turn = (i / count) * Math.PI * 2;
    const [cs, sn] = [Math.cos(turn) * own, Math.sin(turn) * own];
    const point = { x: centre.x + orbit.px * cs + orbit.qx * sn, y: centre.y + orbit.py * cs + orbit.qy * sn, z: centre.z + orbit.pz * cs + orbit.qz * sn };
    if (drawn) drawnOf(sky, b, centre, point);
    out.push(point);
  }
  return out;
}

/** Whether a body is held (the galaxy's own step then gets no pointer: the hand is on the body, not the camera). */
export const fatedHeld = (live: FatedLive | undefined): boolean => live?.hold !== null && live?.hold !== undefined;

// ---- F3: the comets ----

/** A comet's target's place now (a planet on its rail, or its sun), and how big it is; false when it is not on its rails. */
function targetOf(sky: FatedSky, e: FatedEvent, out: Vec): number {
  const system = sky.systems[e.system];
  if (system === undefined) return -1;
  centreOf(sky.sb, system, e.system, out);
  if (e.planet < 0) return sunRadiusOf(sky.sb, system, e.system);
  const planet = system.planets[e.planet];
  if (planet === undefined || planet.gone === true) return -1;
  placeOnOrbit(planet, sky.time(), at);
  [out.x, out.y, out.z] = [out.x + at.x, out.y + at.y, out.z + at.z];
  // V4c: a spike's comet is aimed at its moon (on its rail as made until the strike).
  const moon = e.kind === 'spike' ? planet.moons[e.moon] : undefined;
  if (moon === undefined) return planet.radius;
  placeOnOrbit(moon, sky.time(), at);
  [out.x, out.y, out.z] = [out.x + at.x, out.y + at.y, out.z + at.z];
  return moon.radius;
}

/** How far into its flight a comet is (0 at its start, 1 at its moment). */
const flightOf = (e: FatedEvent, s: number, minutes: number): number => 1 - (e.at - s) / (COMET_S / (minutes * 60));

const target: Vec = { x: 0, y: 0, z: 0 };

/** Sets a guided comet on its path at the moment `live.s`: eased in to its target's present place, so it arrives whatever TIME does. */
function guide(live: FatedLive, sky: FatedSky, g: Guided): void {
  const r = targetOf(sky, g.event, target);
  if (r < 0) return;
  const u = Math.min(1, Math.max(0, flightOf(g.event, live.s, live.minutes)));
  // (It stays just clear of the surface until its moment, so nothing takes it a picture early: the strike is the guidance's.)
  const out = r + g.body.r * 1.5 + g.reach * (1 - u * u);
  let [fx, fy, fz] = g.event.from;
  if (g.event.planet >= 0) {
    // Into a planet: always from its side away from its sun (the way in turned over, smoothly, when it would come from the
    // sun's side), so the path never runs through the sun as the planet goes round under a fast TIME.
    const sun = centreOf(sky.sb, sky.systems[g.event.system], g.event.system, centre);
    const [rx, ry, rz] = [target.x - sun.x, target.y - sun.y, target.z - sun.z];
    const length = Math.hypot(rx, ry, rz) || 1;
    const c = (fx * rx + fy * ry + fz * rz) / length;
    if (c < 0) [fx, fy, fz] = [fx - (2 * c * rx) / length, fy - (2 * c * ry) / length, fz - (2 * c * rz) / length];
  }
  const speed = (2 * u * g.reach) / COMET_S;
  const b = g.body;
  [b.x, b.y, b.z] = [target.x + fx * out, target.y + fy * out, target.z + fz * out];
  [b.vx, b.vy, b.vz] = [-fx * speed, -fy * speed, -fz * speed];
  g.v = [b.vx, b.vy, b.vz];
}

/** Whether anything has touched a guided comet since its path last set it (then it is a loose rock for good). */
function touched(sky: FatedSky, g: Guided): boolean {
  const { sb } = sky;
  const b = g.body;
  if (!b.alive || !sb.free.includes(b)) return true;
  if (sb.grab !== null && (sb.grab.body === b || (sb.grab.what === 'system' && sb.grab.index === g.event.system))) return true;
  if (sb.well !== null && Math.hypot(sb.well.x - b.x, sb.well.y - b.y, sb.well.z - b.z) < WELL_REACH) return true;
  const k = g.event.system;
  if (!untouched(sky, k) || Math.hypot(sb.off[k * 3] - g.off[0], sb.off[k * 3 + 1] - g.off[1], sb.off[k * 3 + 2] - g.off[2]) > MOVED) return true;
  return Math.hypot(b.vx - g.v[0], b.vy - g.v[1], b.vz - g.v[2]) > PUSHED;
}

/** In the galaxy's stepper, before it moves anything: a comet something touched is guided no more. */
export function fatedGuard(live: FatedLive | undefined, sky: FatedSky): void {
  const g = live?.guided;
  if (g !== null && g !== undefined && !g.ended && !g.struck && touched(sky, g)) g.ended = true;
}

/** In the galaxy's stepper, after it moved everything: a guided comet set back on its path (as a held body is moved by the hand, not by gravity). */
export function fatedGuide(live: FatedLive | undefined, sky: FatedSky): void {
  const g = live?.guided;
  if (live !== undefined && g !== null && g !== undefined && !g.ended && !g.struck && g.body.alive) guide(live, sky, g);
}

function cometStep(live: FatedLive, sky: FatedSky, s: number, minutes: number, opts: StepOpts): void {
  const { sb, systems } = sky;
  const g = live.guided;
  if (g !== null) {
    if (!g.ended && !g.struck && touched(sky, g)) g.ended = true;
    if (s >= g.event.at) {
      if (!g.ended && !g.struck) {
        if (g.event.kind === 'spike') strikeMoon(sky, g, opts);
        else strike(sky, g, opts.random);
        live.struck.add(g.event.id);
      }
      else if (g.ended) stop(live, g.event, STOPPED.stopped);
      live.guided = null;
    }
  }
  if (live.guided !== null) return;
  for (const e of live.events) {
    if ((e.kind !== 'comet' && e.kind !== 'spike') || live.flown.has(e.id) || live.stopped.has(e.id)) continue;
    const u = flightOf(e, s, minutes);
    if (u < 0 || u >= 1) continue;
    // Nobody there yet, its system not on its rails in this sky, or the sandbox full (its room taken by the reader's own
    // bodies): not flown now, but a reader who comes near in the first COMET_LATE of its flight still meets it on its path
    // (F5's drive: rolled in after the red mark, at 30 s, the comet had been missed for good). Later: the shared record stands.
    if (!opts.near(e.system) || sb.how[e.system] !== WHOLE || targetOf(sky, e, target) < 0 || sb.free.length >= freeCap(sb)) {
      if (u >= COMET_LATE) live.flown.add(e.id);
      continue;
    }
    live.flown.add(e.id);
    const body = addFree(sb, PLANET, target, { x: 0, y: 0, z: 0 }, COMET.m, COMET.r, COMET.tone, 0);
    FATED_COMETS.add(body);
    const k = e.system;
    const next: Guided = { event: e, body, reach: COMET_FROM * Math.max(4, systems[k].reach), v: [0, 0, 0], off: [sb.off[k * 3], sb.off[k * 3 + 1], sb.off[k * 3 + 2]], ended: false, struck: false };
    live.guided = next;
    guide(live, sky, next);
    break;
  }
}

/**
 * The strike: still guided at its moment, the guidance makes the hit, so TIME 0 cannot hold it off. Into a sun, it is
 * swallowed as the sandbox's collision swallows a body (a flash; the record). Into a planet on its rails (which the sandbox
 * does not collide with), the crash is played here as the sandbox plays one: a fast hit made
 * by the galaxy's crash hook (CROWD's lumps and grains) on a stand-in for the planet, which is let go after, so the planet
 * on its rail is unchanged.
 */
function strike(sky: FatedSky, g: Guided, random: () => number): void {
  const { sb } = sky;
  const e = g.event;
  const r = targetOf(sky, e, target);
  g.struck = true;
  const body = g.body;
  if (r < 0 || !body.alive) return;
  const speed = e.fast ? STRIKE.fast : STRIKE.slow;
  // (From the side it came in on.)
  const d = Math.hypot(body.x - target.x, body.y - target.y, body.z - target.z) || 1;
  const [fx, fy, fz] = [(body.x - target.x) / d, (body.y - target.y) / d, (body.z - target.z) / d];
  [body.x, body.y, body.z] = [target.x + fx * r, target.y + fy * r, target.z + fz * r];
  [body.vx, body.vy, body.vz] = [-fx * speed, -fy * speed, -fz * speed];
  const since = sb.nextId ?? 1;
  const comet = { kind: PLANET, m: body.m, body, system: -1, planet: -1 };
  if (e.planet < 0) {
    // Into its sun: swallowed as the sandbox's own collision swallows a body (it grows a little, with a flash), played here
    // so no TIME carries it through or past the sun between two pictures.
    const system = sky.systems[e.system];
    sb.grown[e.system] += body.m / Math.max(0.3, system.mass);
    burst(sb, body, { x: 0, y: 0, z: 0 }, 30, 6, body.tone, random);
    flash(sb, body, 3, system.heat);
    body.alive = false;
    sb.onCrash?.({ t: sky.time(), x: body.x, y: body.y, z: body.z, a: { kind: SUN, m: system.mass * sb.grown[e.system], body: null, system: e.system, planet: -1 }, b: comet, fast: e.fast, outcome: 'swallowed', lumps: [] });
    return;
  }
  const planet = sky.systems[e.system].planets[e.planet];
  const stand: Free = { ...body, kind: PLANET, x: target.x, y: target.y, z: target.z, vx: 0, vy: 0, vz: 0, m: 0.04 + 0.1 * planet.radius, r: planet.radius, tone: planet.tone, alive: true, id: undefined, from: { k: e.system, p: e.planet } };
  const who = { kind: PLANET, m: stand.m, body: null, system: e.system, planet: e.planet };
  if (!(e.fast && sb.crash?.(sb, stand, body, true) === true)) {
    burst(sb, body, { x: 0, y: 0, z: 0 }, e.fast ? 70 : 24, e.fast ? 14 : 4, body.tone, random);
    flash(sb, body, e.fast ? planet.radius * 5 + 2 : 3, 0.6);
    body.alive = false;
  }
  sb.onCrash?.({ t: sky.time(), x: body.x, y: body.y, z: body.z, a: who, b: comet, fast: e.fast, outcome: e.fast ? 'shattered' : 'merged', lumps: sb.free.filter((f) => (f.id ?? 0) > since) });
}

/**
 * V4c: a spike's strike. The moon breaks as `shed` breaks it (`spikeShed`, the comet spent in it): the lumps the spike keeps
 * go on their rails (`writeSpikes`, from the list), the rest are thrown clear as loose bodies where there is room, and the
 * crash's grains go to the galaxy's wreckage (CROWD's, through `opts.wreck`).
 */
function strikeMoon(sky: FatedSky, g: Guided, opts: StepOpts): void {
  const { sb } = sky;
  const e = g.event;
  const r = targetOf(sky, e, target);
  g.struck = true;
  const body = g.body;
  if (r < 0 || !body.alive) return;
  const moon = sky.systems[e.system].planets[e.planet].moons[e.moon];
  const since = sb.nextId ?? 1;
  const left = spikeShed(e, moon, SPIKE_COMET, target);
  for (const f of left.fragments.slice(e.lumps ?? 0)) {
    if (sb.free.length >= freeCap(sb)) break;
    addFree(sb, PLANET, f, { x: f.vx ?? 0, y: f.vy ?? 0, z: f.vz ?? 0 }, f.m, f.r ?? 0.03, moon.tone, 0);
  }
  opts.wreck?.(left);
  burst(sb, target, { x: 0, y: 0, z: 0 }, 70, 14, moon.tone, opts.random);
  flash(sb, target, moon.radius * 5 + 2, 0.6);
  body.alive = false;
  const who = { kind: PLANET, m: SPIKE_COMET.m, body: null, system: e.system, planet: e.planet };
  sb.onCrash?.({ t: sky.time(), x: target.x, y: target.y, z: target.z, a: who, b: { kind: PLANET, m: body.m, body, system: -1, planet: -1 }, fast: true, outcome: 'shattered', lumps: sb.free.filter((f) => (f.id ?? 0) > since) });
}

// ---- F2: the marks ----

/** A FATED mark: its event, where it is now (on its target as it moves; a world gone, its sun), real seconds until it (past: negative), and how this reader stopped it (-1: not). */
export type FatedMark = { event: FatedEvent; x: number; y: number; z: number; left: number; stopped: number };

/** How much of a crash each is (X7's weight; a lasting change counts 0.3 more): a comet 0.3 (0.45 fast), a ring 0.6, a fall 0.8. */
export const fatedWeight = (e: FatedEvent): number => (e.kind === 'comet' ? 0.3 + (e.fast ? 0.15 : 0) : e.kind === 'ring' ? 0.6 : 0.8);
/**
 * A coming FATED mark's weight (2026-12-12, drive 28: a slow comet 43 s off, 0.3 in a system crowded 0.39, fell under X7
 * SMART's floor of 0.8 x crowding and had no red mark, while the next one, 4 minutes off in a quieter place, had one; the
 * design's red marks are every one within 10 minutes): above any floor SMART sets (0.8 at most), as the body in hand's is.
 * A past one keeps its table weight and gives way where it is busy.
 */
export const FATED_COMING_WEIGHT = 0.85;
export const fatedMarkWeight = (e: FatedEvent, coming: boolean): number => (coming ? FATED_COMING_WEIGHT : fatedWeight(e));

/** Past marks kept (the latest), and how far ahead a red one shows (minutes of the clock). */
export const MARKS_PAST = 8;
export const MARKS_AHEAD = 10;

/** Over this many seconds of the clock a real second (SANDBOX's x10 and up, or the strip dragged): no red marks, until a second after. */
export const RED_FASTEST = 10;
export type MarksClock = { s: number; real: number; off: number };

/** Whether red marks show now, the clock at share `s` and the real clock at `real` (ms); `clock` is kept between calls. */
export function redOn(clock: MarksClock, s: number, minutes: number, real: number): boolean {
  const seconds = (real - clock.real) / 1000;
  if (s < clock.s || (seconds > 0 && ((s - clock.s) * minutes * 60) / seconds > RED_FASTEST)) clock.off = real + 1000;
  [clock.s, clock.real] = [s, real];
  return real >= clock.off;
}

/**
 * The galaxy's FATED marks at share `s`: purple for the latest 8 behind it (a comet that struck here this session is left to
 * the galaxy's own crash record, which has its lumps), red for those within 10 minutes of the clock that this reader has not
 * stopped (none when `red` is false: the clock going fast or dragged). Pure: dragging the clock back takes a past one away.
 */
export function fatedMarks(live: FatedLive, sky: FatedSky, s: number, minutes: number, red: boolean): FatedMark[] {
  const out: FatedMark[] = [];
  const ahead = MARKS_AHEAD / Math.max(1, minutes);
  const behind = live.events.filter((e) => e.at <= s);
  const chosen = behind.slice(Math.max(0, behind.length - MARKS_PAST)).filter((e) => !live.struck.has(e.id));
  if (red) for (const e of live.events) if (e.at > s && e.at - s <= ahead && !live.stopped.has(e.id)) chosen.push(e);
  for (const e of chosen) {
    const system = sky.systems[e.system];
    if (system === undefined) continue;
    if (targetOf(sky, e, target) < 0) centreOf(sky.sb, system, e.system, target);
    out.push({ event: e, x: target.x, y: target.y, z: target.z, left: (e.at - s) * minutes * 60, stopped: live.stopped.get(e.id) ?? -1 });
  }
  return out;
}
