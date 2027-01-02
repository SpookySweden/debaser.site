/* OMEGA, A SYSTEM OFF ITS RAILS, DRAWN AS ITSELF: its worlds keep their ground, air, clouds, rings and moons, and it can still be visited. (Which file for what: docs/omega-files.md.) */
/**
 * BODY EDITOR B6, feedback A (Luke, 2026-12-12: "when editing the mass of an object you loose track of it"; 2026-12-22: a world
 * edited ten times was a smooth ball under the word GALAXY). An edit that no rail fits sets its system loose (`edit-live.ts`'s
 * `take`): GONE to everything that moves or meets it, its sun, worlds and moons free bodies under real gravity. The picture
 * drew those as thrown balls and the visit ended.
 *
 * Now each such body carries its `part` (which body of which system it is), and after every step the system's own numbers are
 * written from them (`settleLoose`): its sun's place, size and heat, each world's and moon's place (`Orbit.loose`), size and the
 * ellipse it is on at this moment. So the very code that draws, visits, lights and lands on a system on its rails goes on doing
 * so, and nothing else in the picture has to know. `gone(sb, k)` is what the picture asks instead of `how === GONE`; whoever
 * moves things still asks `how`.
 *
 * It holds while its sun burns: a sun made a hole, gone dark or swallowed leaves the bodies to be drawn as free ones, as before.
 * A world that has lit or fallen in is drawn as the free body it is, and one swallowed is not drawn. The numbers it writes over are
 * kept, and put back the moment the system is no longer loose (RESET, a rewind, CLEAR). Nobody's bodies carry a `part` in
 * STARFIELDPLUS's own sky, so nothing here runs there.
 */
import { type Look, keepMade, looksNow, setLook } from './edits';
import { type Free, G, GONE, PLANET, SUN, type Sandbox, centreOf } from './powers';
import { type StarState, orbitTime } from './state';
import type { Moon, Orbit, Planet, StarSystem, Vec } from './universe';
import { bodiesOf } from './layers';

type Rail = Omit<Orbit, 'loose' | 'lost'>;
const railOf = (o: Orbit): Rail => ({ a: o.a, e: o.e, px: o.px, py: o.py, pz: o.pz, qx: o.qx, qy: o.qy, qz: o.qz, m0: o.m0, n: o.n });
/** `m`: its number among its world's moons in the body list. A data-only moon (a ringed giant's: only its ring is drawn) has no size here. */
type KeptMoon = { moon: Moon | Orbit; m: number; rail: Rail; radius?: number };
type KeptWorld = { planet: Planet; rail: Rail; radius: number; moons: KeptMoon[] };
/** A loose system as it was on its rails, how far out its worlds are and its bodies now. */
export type LooseSystem = { radius: number; heat: number; mass: number; far: number; worlds: KeptWorld[]; parts: Map<string, Free> };
const key = (p: number, m: number): string => `${p}:${m}`;

/** Whether system `k` is not there to be drawn or visited: gone, and not a loose one drawn as itself. */
export const gone = (sb: Sandbox, k: number): boolean => sb.how[k] === GONE && sb.loose?.has(k) !== true;

/** The free body that is world `p` (-1: the sun) or its moon `m` of loose system `k`, if that is drawn as itself. */
export const looseBody = (sb: Sandbox, k: number, p: number, m = -1): Free | undefined => sb.loose?.get(k)?.parts.get(key(p, m));

/** How far out system `k` goes: `reach`, or as far as a world of it off its rails has gone. */
export const farthest = (sb: Sandbox, k: number, reach: number): number => Math.max(reach, sb.loose?.get(k)?.far ?? 0);

/** Whether what a visit is on (`planet`, -1 the sun) can still be visited: false once a loose world has lit, fallen in or been swallowed. */
export const canVisit = (sb: Sandbox, k: number, planet: number): boolean => !gone(sb, k) && (sb.how[k] !== GONE || planet < 0 || looseBody(sb, k, planet)?.kind === PLANET);

/** Whether free body `f` is drawn by its system, not as a free body. */
export const drawnByItsSystem = (sb: Sandbox, f: Free): boolean => {
  if (f.part === undefined || sb.loose?.has(f.part.k) !== true) return false;
  // (Its first sun is; a second sun and an added moon have no place in the system's own list.)
  if (f.part.p < 0) return f.part.m < 0;
  if (f.kind !== PLANET) return false;
  return f.part.m < ADDED;
};
/** Moons an edit added are numbered from here: past any the universe makes. */
export const ADDED = 1000;

/**
 * THE one count of moons (feedback C): how many go round world `p` of system `k`: the ones drawn and the data-only ones (a ringed
 * giant's), and off its rails the ones still with it. The card and the label under the pointer both read this many.
 */
export function moonsRound(state: StarState, k: number, p: number): number {
  const parts = state.sb.loose?.get(k)?.parts;
  if (parts !== undefined) {
    let n = 0;
    for (const f of parts.values()) if (f.part !== undefined && f.part.p === p && f.part.m >= 0) n += 1;
    return n;
  }
  const drawn = state.systems[k]?.planets[p]?.moons.length ?? 0;
  let more = 0;
  for (const body of bodiesOf(state.systems)[k]?.bodies ?? []) if (body.planet === p && body.moon >= 0 && !body.drawn && !body.madeByLife) more += 1;
  return drawn + more;
}

/**
 * The mass a world holds its own moons with (its size times four, at the weight it has), from what it weighs in the sky: R4's
 * planet weight (0.04 + 0.1 r) is far less, so that a world never outweighs its sun.
 */
export const holdingMass = (f: Pick<Free, 'm' | 'r'>): number => (f.m * 4 * f.r) / (0.04 + 0.1 * f.r);

/** The ellipse a body at `r` moving at `v` round a pull `mu` is on now, written on `to` (left as it was when it is leaving for good). */
function writeRail(to: Orbit, r: Vec, v: Vec, mu: number, time: number): void {
  const dist = Math.hypot(r.x, r.y, r.z);
  const vv = v.x * v.x + v.y * v.y + v.z * v.z;
  const energy = vv / 2 - mu / dist;
  if (!(dist > 0) || !(energy < 0)) return;
  const [hx, hy, hz] = [r.y * v.z - r.z * v.y, r.z * v.x - r.x * v.z, r.x * v.y - r.y * v.x];
  const h = Math.hypot(hx, hy, hz);
  if (!(h > 0)) return;
  const [ex, ey, ez] = [(v.y * hz - v.z * hy) / mu - r.x / dist, (v.z * hx - v.x * hz) / mu - r.y / dist, (v.x * hy - v.y * hx) / mu - r.z / dist];
  const e = Math.hypot(ex, ey, ez);
  if (!(e < 0.99)) return;
  // (A round one has no nearest point to speak of: from where it is.)
  const [px, py, pz] = e > 1e-9 ? [ex / e, ey / e, ez / e] : [r.x / dist, r.y / dist, r.z / dist];
  const [qx, qy, qz] = [(hy * pz - hz * py) / h, (hz * px - hx * pz) / h, (hx * py - hy * px) / h];
  const a = -mu / (2 * energy);
  const [c, s] = [(px * r.x + py * r.y + pz * r.z) / dist, (qx * r.x + qy * r.y + qz * r.z) / dist];
  const big = Math.atan2(Math.sqrt(1 - e * e) * s, e + c);
  const n = Math.sqrt(mu / a ** 3);
  to.a = a;
  to.e = e;
  to.px = px;
  to.py = py;
  to.pz = pz;
  to.qx = qx;
  to.qy = qy;
  to.qz = qz;
  to.m0 = big - e * Math.sin(big) - n * time;
  to.n = n;
}

/** System `k` as it is on its rails, kept before anything of it is written over. */
function keep(state: StarState, k: number): LooseSystem {
  const system = state.systems[k];
  const list = bodiesOf(state.systems)[k]?.bodies ?? [];
  keepMade(state.systems, k);
  return {
    radius: system.radius,
    heat: system.heat,
    mass: system.mass,
    far: 0,
    worlds: system.planets.map((planet, p) => ({
      planet,
      rail: railOf(planet),
      radius: planet.radius,
      moons: [
        ...planet.moons.map((moon, m) => ({ moon, m, rail: railOf(moon), radius: moon.radius })),
        ...list.flatMap((b) => (b.planet === p && !b.drawn && b.orbit !== undefined ? [{ moon: b.orbit, m: b.moon, rail: railOf(b.orbit) }] : [])),
      ],
    })),
    parts: new Map(),
  };
}

/** Body `to` back on `rail` at its own size, no longer loose. */
function back(to: Orbit | Moon | Planet, rail: Rail, radius?: number): void {
  Object.assign(to, rail);
  if ('radius' in to && radius !== undefined) to.radius = radius;
  delete to.loose;
  delete to.lost;
}

/** Loose system `k` no longer drawn from its bodies: its own numbers as they were. `place`: its sun back too (RESET; a rewind and CLEAR put that back themselves). */
export function dropLoose(state: StarState, k: number, place = false): void {
  if (place) {
    const first = looked.get(state.sb)?.get(k);
    if (first !== undefined) state.sb.off.set(first.off, k * 3);
    dropLooks(state, k);
  }
  const was = state.sb.loose?.get(k);
  if (was === undefined) return;
  const system = state.systems[k];
  [system.radius, system.heat, system.mass] = [was.radius, was.heat, was.mass];
  for (const w of was.worlds) {
    back(w.planet, w.rail, w.radius);
    for (const m of w.moons) back(m.moon, m.rail, m.radius);
  }
  state.sb.loose?.delete(k);
}

type Before = { off: Float32Array; back: () => void; set: Map<number, Look | undefined> };
/** Per universe, each system set loose: where its sun was pushed to (`off`) and how its worlds looked on their rails (`back`), and the look each has had set since, as last written. Kept while it is GONE, whatever becomes of its sun. */
const looked = new WeakMap<Sandbox, Map<number, Before>>();

/** The looks set off the rails written on system `k`'s worlds, when they are not the ones written last (an edit, a rewind). */
function settleLooks(state: StarState, k: number, parts: Map<string, Free>): void {
  const all = looked.get(state.sb) ?? new Map<number, Before>();
  looked.set(state.sb, all);
  let one = all.get(k);
  if (one === undefined) all.set(k, (one = { off: state.sb.off.slice(k * 3, k * 3 + 3), back: looksNow(state.systems, k), set: new Map() }));
  const { set } = one;
  const worlds = state.systems[k].planets.map((_, p) => parts.get(key(p, -1))?.look);
  if (worlds.every((look, p) => set.get(p) === look)) return;
  one.back();
  worlds.forEach((look, p) => {
    set.set(p, look);
    if (look !== undefined) setLook(state.systems, k, `s${k}p${p}`, look);
  });
}

/** The looks of a system on its rails again (or put there now, `k`): as they were before it was set loose. */
function dropLooks(state: StarState, k = -1): void {
  const all = looked.get(state.sb);
  if (all === undefined) return;
  for (const [j, one] of all) {
    if (j !== k && state.sb.how[j] === GONE) continue;
    one.back();
    all.delete(j);
  }
}

const sunAt: Vec = { x: 0, y: 0, z: 0 };
const found = new Map<number, Map<string, Free>>();

/** Per universe: the galaxy whose loose bodies its systems are written from. One galaxy opened afresh (a dive again, a scene loaded) shares its systems with the last. */
const written = new WeakMap<readonly StarSystem[], StarState>();
/** Galaxy `state`'s systems its own: what another galaxy's loose bodies had written on them put back (it writes them again when it is stepped again). */
export function ownSystems(state: StarState): void {
  const other = written.get(state.systems);
  if (other === state) return;
  written.set(state.systems, state);
  if (other === undefined) return;
  for (const k of [...(other.sb.loose?.keys() ?? [])]) dropLoose(other, k);
  for (const one of looked.get(other.sb)?.values() ?? []) {
    one.back();
    one.set.clear();
  }
}

/** What `read` finds with every system on its rails, as each was the moment before it was set loose (BODY EDITOR B10: what a scene saves of them, and puts back): then they are written from their bodies again. */
export function onTheirRails<T>(state: StarState, read: () => T): T {
  ownSystems(state);
  for (const k of [...(state.sb.loose?.keys() ?? [])]) dropLoose(state, k);
  for (const one of looked.get(state.sb)?.values() ?? []) {
    one.back();
    one.set.clear();
  }
  const found = read();
  settleLoose(state);
  return found;
}

/** Every system off its rails written from where its bodies are now: after each step, and as soon as one is set loose. */
export function settleLoose(state: StarState): void {
  ownSystems(state);
  const { sb, systems } = state;
  found.clear();
  for (const f of sb.free) {
    if (f.part === undefined || !f.alive || sb.how[f.part.k] !== GONE || systems[f.part.k] === undefined) continue;
    let parts = found.get(f.part.k);
    if (parts === undefined) found.set(f.part.k, (parts = new Map()));
    parts.set(key(f.part.p, f.part.m), f);
  }
  for (const [k, parts] of found) if (parts.get(key(-1, -1))?.kind !== SUN) found.delete(k);
  if (sb.loose !== undefined) for (const k of [...sb.loose.keys()]) if (!found.has(k)) dropLoose(state, k);
  dropLooks(state);
  if (found.size === 0) return;
  sb.loose ??= new Map();
  for (const [k, parts] of found) {
    let one = sb.loose.get(k);
    if (one === undefined) sb.loose.set(k, (one = keep(state, k)));
    one.parts = parts;
    settleLooks(state, k, parts);
    writeSystem(sb, systems[k], k, one, orbitTime(state, k));
  }
}

function writeSystem(sb: Sandbox, system: StarSystem, k: number, one: LooseSystem, time: number): void {
  const sun = one.parts.get(key(-1, -1)) as Free;
  sb.off[k * 3] = sun.x - system.x;
  sb.off[k * 3 + 1] = sun.y - system.y;
  sb.off[k * 3 + 2] = sun.z - system.z;
  // (`sunRadiusOf` and `massOf` multiply what it had swallowed back in.)
  system.radius = sun.r / Math.cbrt(sb.grown[k]);
  system.mass = sun.m / sb.grown[k];
  system.heat = sun.heat;
  centreOf(sb, system, k, sunAt);
  one.far = 0;
  one.worlds.forEach((w, p) => {
    const f = one.parts.get(key(p, -1));
    // (Lit or fallen in: a free body draws it. Swallowed: nothing does.)
    if (f === undefined || f.kind !== PLANET) {
      back(w.planet, w.rail, w.radius);
      w.planet.lost = true;
      return;
    }
    delete w.planet.lost;
    place(w.planet, w.rail.a, f, sun, G * sun.m, time);
    // (One that goes round another world goes round the sun with that one: its line there is that one's. Its own way, from the sun, is a wave that is on a new ellipse at every moment.)
    const host = f.rail === undefined || f.railOf === sun.id ? undefined : [...one.parts.values()].find((g) => g.id === f.railOf);
    if (host !== undefined) writeRail(w.planet, { x: host.x - sun.x, y: host.y - sun.y, z: host.z - sun.z }, { x: host.vx - sun.vx, y: host.vy - sun.vy, z: host.vz - sun.vz }, G * sun.m, time);
    one.far = Math.max(one.far, Math.hypot(f.x - sun.x, f.y - sun.y, f.z - sun.z) * 1.05);
    const holds = G * holdingMass(f);
    w.moons.forEach((kept) => {
      const g = one.parts.get(key(p, kept.m));
      if (g === undefined || g.kind !== PLANET) {
        back(kept.moon, kept.rail, kept.radius);
        kept.moon.lost = true;
        return;
      }
      delete kept.moon.lost;
      place(kept.moon, kept.rail.a, g, f, holds, time);
    });
  });
}

/** `to` where free body `f` is, seen from `round`, at its size, on the ellipse that makes. */
function place(to: Orbit | Moon | Planet, a: number, f: Free, round: Free, mu: number, time: number): void {
  const r = { x: f.x - round.x, y: f.y - round.y, z: f.z - round.z, a };
  to.loose = r;
  if ('radius' in to) to.radius = f.r;
  writeRail(to, r, { x: f.vx - round.vx, y: f.vy - round.vy, z: f.vz - round.vz }, mu, time);
}
