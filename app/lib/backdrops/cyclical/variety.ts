import { allOf, type Steps } from '../shared/slices';
import { KEPLER, orbitOf, seeded, tipped } from '../starfieldplus/universe';
import type { Moon, Orbit, Planet, StarSystem, Vec } from '../starfieldplus/universe';

/**
 * SCALE STRETCH card V1, THE DEAL'S VARIETY (the thinker's SCALE-STRETCH.md sections 19 and 20; Luke, 2026-12-12, Q2: "trues
 * skies, but also consider i do want dynamic and emergent variability, imagine tattoine with two suns, or a planet with 10 moons,
 * these things may also happen only briefly in the simulation as things continue to occur, but i want these things to happen,
 * along with planets very close to colder suns that contian life, also true skies here yeah"): what each galaxy is BORN with.
 * Some suns are pairs (a close pair with worlds round both, a wide pair whose second sun is a brilliant star with worlds of its
 * own, now and then a triple); some giants have ten moons or more; half the cold suns have tight little systems with years days
 * long, and some of those a world in its warm band (one face to its sun: its life is the twilight ring).
 *
 * PORTABLE: pure and seeded, no clock, no browser. One call, in `structure.ts` `buildSteps`, right after `layoutGalaxy` (and
 * so after M3's `sortSystems`, which comes before the layout), on the placed copies (CYCLICAL's terms, 2026-12-12): the same order, the same x/y/z, the same count; a
 * companion sits round its system and never moves it; deterministic from the seed alone; the odd places untouched; a galaxy
 * with no core (`count` 0) gets nothing. A system's whole reach, companions and their worlds with it, stays inside half the way
 * to its nearest neighbour, so the layout's spacing holds. Companion mass is in no heart's pull and no crowd until V2 says so.
 * The input is never written to: what is kept is shared, what changes is a copy.
 *
 * Distances are the universe's units, a sun's radius in them too (the sky's), warmth as `edit-model.ts` works it out (the
 * equilibrium temperature with 30% reflected, from `kelvinOf`). All rates are single numbers here, easy to move.
 */

/** How often a sun is born a pair, per sun dealt (a spiral of 224: about 9 close, 19 wide, 4 triples). */
export const RATE = { close: 1 / 24, wide: 1 / 12, triple: 1 / 60 }; /* REAL C11 */
/**
 * A cold sun: its heat at or under this (about 4,200 K). Of the cold suns born alone, this share have a tight system (about half
 * of all the cold suns: some of them are born pairs).
 */
export const COLD = 0.2;
export const TIGHT = 0.55;
/** Of the tight systems, this share have a world in the warm band. */
export const WARM_SHARE = 0.4;
/** The warm band: a world's worked-out surface, kelvin (Earth's is 255). */
export const WARM = { lo: 205, hi: 275 };
/** Never fewer than these a galaxy (one with a core): close pairs, worlds with ten or more moons, warm worlds. */
export const FLOOR = { close: 2, many: 1, warm: 3 };
/** Ten moons or more is MANY. */
export const MANY = 10;
/** A rocky world is no bigger than this; a big giant is over `BIG`. */
export const ROCKY = 0.36;
export const BIG = 0.6;
/**
 * Moons by size: small worlds 0 to 1, small giants 0 to 3, big giants 2 to 12, as many as the room round each lets (about one
 * big giant in ten is dealt ten or more, about 8 a spiral: those are packed closer, down to MOON_GAP, to fit).
 */
export const MOONS = { small: [0, 1], giant: [0, 3], big: [2, 12], bigBend: 2.6 } as const; /* REAL D12 */
/** A planet round a close pair keeps its nearest pass at least this many times the pair's widest apart (circumbinary rule). */
export const CLEAR_PAIR = 3;
/** Round one sun of a wide pair, a world keeps its farthest within this share of the pair's nearest apart (and so do its partner's). */
export const S_TYPE = 0.3;
/** No orbit's nearest pass nearer a sun than this many of its radii. */
export const SUN_CLEAR = 1.5;
/** Every system stays inside this share of the way to its nearest neighbour, less `ROOM_MARGIN`. */
export const ROOM_SHARE = 0.5;
export const ROOM_MARGIN = 2;
/**
 * New moons sit at most this share of the gap to the neighbouring orbits out, or `MOON_REACH` of the world's radii where that
 * is more (the universe's worlds crowd each other, and its own moons already reach about four radii out; Jupiter's big four go
 * out to 26), never past `HILL_SHARE` of its Hill radius, and at least `MOON_GAP` apart.
 */
export const MOON_ROOM = 0.8;
export const MOON_REACH = 5.5;
export const MOON_GAP = 0.15;
/** A world dealt ten or more packs them closer, down to this (its moons smaller to match, MOON_SIZE_OF_GAP). */
export const PACKED_GAP = 0.1;
/** A packed moon is at most this share of its gap across, so sister moons never touch (the live sky, 2026-12-13: 9 of 278
 * packed moons met a sister or fell in over 5,000 steps when gaps of 0.1 held moons up to 0.1 across). */
export const MOON_SIZE_OF_GAP = 0.3;
/**
 * A new moon keeps inside this share of its world's Hill radius (where the world's pull beats its sun's), taken at the world's
 * nearest pass with the sky's own masses (a world 0.04 + 0.1 of its radius, as the sandbox's; its sun's, or a close pair's two).
 * Prograde moons hold to about half of it. The live sky, 2026-12-13: V1's packed giants had moons out to 2.2 Hill radii, and
 * about one in seven of them fell away to the sun within 5,000 steps of the system taken off its rails.
 */
export const HILL_SHARE = 0.5;
/** A big giant whose Hill room holds ten moons takes ten this often (the wide ones are few: about one a spiral otherwise). */
export const PREFER_MANY = 0.5;
/** The odd places (as `sorts.ts` and `starfieldplus/bodies.ts`): never dealt. */
export const ODD_PLACES: readonly number[] = [0, 3, 7, 14, 29];

/** The sky's units: a distance in solar radii (0.25 AU a unit, 215.03 solar radii an AU), as `edit-model.ts`. */
const SOLAR_RADII_PER_UNIT = 0.25 * 215.03;
/** A sun's surface, kelvin, from its heat (`edit-model.ts`'s `kelvinOf`). */
export const kelvinOf = (heat: number): number => 3200 * 4.4 ** heat;
/** A sun's size from its mass, as the universe makes it. */
export const sunRadiusOf = (mass: number): number => 0.55 + mass * 0.42;
/** A world's worked-out surface, kelvin, `d` units from a sun of `heat` and `radius` (one sun's share; suns add as the fourth power). */
export const warmthAt = (heat: number, radius: number, d: number): number => kelvinOf(heat) * Math.sqrt(radius / (2 * Math.max(radius, d) * SOLAR_RADII_PER_UNIT)) * 0.7 ** 0.25;
/** How far out (units) a world is `kelvin` warm round a sun of `heat` and `radius`. */
export const distanceFor = (heat: number, radius: number, kelvin: number): number => (radius * (kelvinOf(heat) * 0.7 ** 0.25 / kelvin) ** 2) / (2 * SOLAR_RADII_PER_UNIT);

/** How a system was born: alone, a close pair (worlds round both), a wide pair, or a triple (a close pair and a wide third). */
export type Pairing = 'single' | 'close' | 'wide' | 'triple';
/** A planet as the deal hands it on: `locked` one face to its sun (a warm world of a tight system); `dealt` made by the deal. */
export type VariedPlanet = Planet & { locked?: true; warm?: true; dealt?: true };
/**
 * A second (or third) sun. `orbit`: its rail round the system's first sun (a close one round the pair's middle is V2's to work
 * out; the deal keeps the plain relative rail). `apart`: its half long axis. Its own worlds (a wide one's) go round it.
 * `shows`: only on a second sun that comes and goes (`wander-play.ts`): how much of its disc is there, 0 to 1; its light on a world opens from nothing with it.
 */
export type Companion = { role: 'close' | 'wide'; mass: number; radius: number; heat: number; apart: number; orbit: Orbit; planets: VariedPlanet[]; shows?: number };
/** A system as the deal hands it on. Untouched systems are the input's own object. */
export type VariedSystem = StarSystem & { pairing?: Pairing; companions?: Companion[]; tight?: true; planets: VariedPlanet[] };
/** What each place was dealt, for the words and the checks. */
export type Dealt = { pairing: Pairing; tight: boolean; warm: number; many: number };
export type DealOpts = {
  seed: number;
  /** How many of the systems are the galaxy's own and dealt (the layout's `core`); the rest are handed back as they are. */
  count: number;
  /** Places never dealt (default the odd places). */
  fixed?: readonly number[];
};
export type Deal = { systems: VariedSystem[]; dealt: Dealt[] };

type Decision = { pairing: Pairing; tight: boolean; warm: boolean };
type Built = { system: VariedSystem; dealt: Dealt };

const placeStream = (seed: number, place: number, salt: number): (() => number) => seeded(((seed ^ salt) + Math.imul(place + 1, 0x9e3779b1)) >>> 0);
const ROLLS = 0x2c1b3c6d;
const BUILD = 0x297a2d39;
const FLOORS = 0x6a09e667;

const normalOf = (o: Orbit): Vec => ({ x: o.py * o.qz - o.pz * o.qy, y: o.pz * o.qx - o.px * o.qz, z: o.px * o.qy - o.py * o.qx });
const yearOf = (mass: number, a: number): number => KEPLER * Math.sqrt(mass / (a * a * a));
const nearOf = (o: Orbit): number => o.a * (1 - o.e);
const farOf = (o: Orbit): number => o.a * (1 + o.e);
const reachOf = (radius: number, planets: readonly Planet[]): number => planets.reduce((far, p) => Math.max(far, farOf(p)), Math.max(2, radius * 2));
/** A planet on a new half long axis (and stretch), its year for `mass`: a copy, its moons shared. */
const moved = (p: Planet, a: number, e: number, mass: number): VariedPlanet => ({ ...p, a, e, n: yearOf(mass, a) });

/** A system's own plane: its first planet's, else up. */
function planeOf(sys: StarSystem): Vec {
  return sys.planets.length > 0 ? normalOf(sys.planets[0]) : { x: 0, y: 1, z: 0 };
}

/** Half the way to each system's nearest neighbour, less the margin: how far it may reach. */
function* roomsOf(systems: readonly StarSystem[]): Steps<number[]> {
  const rooms: number[] = [];
  for (const [i, s] of systems.entries()) {
    if (i % 20 === 19) yield;
    let nearest = Infinity;
    for (let j = 0; j < systems.length; j += 1) {
      if (j === i) continue;
      const o = systems[j];
      nearest = Math.min(nearest, Math.hypot(o.x - s.x, o.y - s.y, o.z - s.z));
    }
    rooms.push(Number.isFinite(nearest) ? nearest * ROOM_SHARE - ROOM_MARGIN : Infinity);
  }
  return rooms;
}

/** The moons a planet of `radius` is dealt (before room cuts it). */
function moonsWanted(radius: number, u: number): number {
  if (radius <= ROCKY) return Math.floor(u * (MOONS.small[1] + 1));
  if (radius <= BIG) return Math.floor(u * (MOONS.giant[1] + 1));
  return Math.min(MOONS.big[1], MOONS.big[0] + Math.floor((MOONS.big[1] - MOONS.big[0] + 1) * u ** MOONS.bigBend));
}

/** Where a world's pull beats its sun's (at its nearest pass), with the sky's masses (see HILL_SHARE). */
export function hillOf(p: Orbit & { radius: number }, sunMass: number): number {
  return nearOf(p) * Math.cbrt((0.04 + 0.1 * p.radius) / (3 * sunMass));
}

/** How far out from planet `k` of `planets` (round a sun of radius `sunR`) new moons may go: a share of the gap to its neighbours' orbits. */
function moonRoomOf(planets: readonly Planet[], k: number, sunR: number, sunMass: number): number {
  const p = planets[k];
  const inner = k > 0 ? nearOf(p) - farOf(planets[k - 1]) : nearOf(p) - sunR * SUN_CLEAR;
  const outer = k + 1 < planets.length ? nearOf(planets[k + 1]) - farOf(p) : nearOf(p) * 0.5;
  return Math.min(Math.max(MOON_ROOM * Math.min(inner, outer), MOON_REACH * p.radius), HILL_SHARE * hillOf(p, sunMass));
}

/** Whether `MANY` moons fit in `room` round `p`, packed at PACKED_GAP past its own (as `withMoons` lays them). */
const fitsMany = (p: Planet, room: number): boolean => (p.moons.length > 0 ? p.moons[p.moons.length - 1].a : p.radius * 2.2 + 0.05) + Math.max(0, MANY - p.moons.length) * PACKED_GAP <= room;

/**
 * Planet `k`'s moons dealt to `want`: its own kept in order (the farthest let go first), new ones outward from the last, each
 * `gap` further (at least MOON_GAP), never past its room. `force`: the gap shrinks to fit `want` if it can. The planet is a copy.
 */
function withMoons(planets: VariedPlanet[], k: number, sunR: number, sunMass: number, want: number, random: () => number, force = false): VariedPlanet {
  const p = planets[k];
  if (want === p.moons.length) return p;
  if (want < p.moons.length) return { ...p, moons: p.moons.slice(0, want) };
  const room = moonRoomOf(planets, k, sunR, sunMass);
  const first = p.radius * 2.2 + 0.35;
  let a = p.moons.length > 0 ? p.moons[p.moons.length - 1].a : first - 0.3;
  const toAdd = want - p.moons.length;
  let gap = force ? Math.max(PACKED_GAP, Math.min(0.3, (room - a) / toAdd)) : 0;
  const moons: Moon[] = p.moons.slice();
  const normal = normalOf(p);
  for (let m = 0; m < toAdd; m += 1) {
    // Closer together where the room is short (never under MOON_GAP), so a big giant's many moons fit.
    const step = force ? gap : Math.max(MOON_GAP, Math.min(0.22 + random() * 0.1, (room - a) / (toAdd - m)));
    const radius = Math.min(0.04 + random() * 0.06, step * MOON_SIZE_OF_GAP);
    const tone = random();
    const tip = random;
    if (a + step > room) break;
    a += step;
    moons.push({ ...orbitOf(a, 0, tipped(normal, 0.25, tip), p.radius * 4, tip), radius, tone });
    gap = step;
  }
  // Packed and still short of `want`: laid as usual instead (packing is only for a world that takes ten).
  if (force && moons.length < want) return withMoons(planets, k, sunR, sunMass, want, random, false);
  return moons.length === p.moons.length ? p : { ...p, moons };
}

/** A copy of `sys` dealt by `d` with `place`'s own stream, or null when it cannot be (no worlds to go round a pair, no room). */
function build(sys: StarSystem, place: number, d: Decision, room: number, seed: number): Built | null {
  const random = placeStream(seed, place, BUILD);
  const normal = planeOf(sys);
  let planets: VariedPlanet[] = sys.planets.slice();
  let mass = sys.mass;
  const companions: Companion[] = [];
  let warm = -1;

  if (d.tight) {
    if (d.pairing !== 'single') return null;
    // THE TIGHT SYSTEM: the cold sun kept as it is (its mass is the hearts' and the crowds'; GALAXY-MEANING M3's DIM sort, run
    // before the layout, makes the red dwarfs), its worlds (rocky ones kept, new ones dealt) on a short ladder close in, nearly
    // round, no moons.
    const heat = sys.heat;
    const sunR = sys.radius;
    const want = 3 + Math.floor(random() * 4);
    const ratio = 1.25 + random() * 0.2;
    const rocky = planets.filter((p) => p.radius <= ROCKY);
    const kept: VariedPlanet[] = rocky.slice(0, want);
    while (kept.length < want) {
      kept.push({ ...orbitOf(1, 0, tipped(normal, 0.03, random), mass, random), radius: 0.12 + random() * 0.18, tone: random(), ring: false, moons: [], dealt: true });
    }
    const floor = sunR * SUN_CLEAR * 1.05;
    let a0: number;
    // The warmest a world may be: at the floor (a sun so cold its band is inside it has no warm world).
    const warmest = Math.min(WARM.hi, warmthAt(heat, sunR, floor));
    const target = WARM.lo + random() * (warmest - WARM.lo);
    const at = Math.floor(random() * Math.min(3, want));
    const past = 1.05 + random() * 0.1;
    if (d.warm) {
      // The warm world sits where it is `target` warm, `at` rungs up; the ladder hangs from it (and never inside the floor).
      if (warmest < WARM.lo) return null;
      const dWarm = Math.max(floor, distanceFor(heat, sunR, target));
      let rung = at;
      while (rung > 0 && dWarm / ratio ** rung < floor) rung -= 1;
      a0 = dWarm / ratio ** rung;
      warm = rung;
    } else {
      // No world in the band: the ladder starts just past its cold edge (the near side is inside the sun's floor).
      a0 = Math.max(floor, distanceFor(heat, sunR, WARM.lo) * past);
    }
    planets = kept.map((p, k) => {
      const next: VariedPlanet = { ...moved(p, a0 * ratio ** k, Math.min(p.e, 0.04), mass), ring: false, moons: [] };
      if (k === warm) Object.assign(next, { locked: true as const, warm: true as const });
      return next;
    });
    if (reachOf(sunR, planets) > room) return null;
    return { system: { ...sys, planets, reach: reachOf(sunR, planets), tight: true }, dealt: { pairing: 'single', tight: true, warm, many: -1 } };
  }

  if (d.pairing === 'close' || d.pairing === 'triple') {
    // THE CLOSE PAIR: a lighter sun just clear of the first; every world goes round both, its nearest pass CLEAR_PAIR pairs out.
    if (planets.length === 0) return null;
    const m2 = mass * (0.35 + random() * 0.55);
    const r2 = sunRadiusOf(m2);
    const heat2 = Math.max(0, Math.min(sys.heat, sys.heat * Math.sqrt(m2 / mass) + (random() - 0.5) * 0.1));
    const apart = (sys.radius + r2) * (1.3 + random() * 0.9);
    const e = random() * 0.1;
    companions.push({ role: 'close', mass: m2, radius: r2, heat: heat2, apart, orbit: orbitOf(apart, e, tipped(normal, 0.02, random), mass + m2, random), planets: [] });
    mass += m2;
    const need = CLEAR_PAIR * apart * (1 + e);
    const nearest = planets.reduce((near, p) => Math.min(near, nearOf(p)), Infinity);
    const f = Math.max(1, need / nearest);
    planets = planets.map((p) => moved(p, p.a * f, p.e, mass));
    while (planets.length > 1 && reachOf(sys.radius, planets) > room) planets = planets.slice(0, -1);
    if (reachOf(sys.radius, planets) > room) return null;
  }

  if (d.pairing === 'wide' || d.pairing === 'triple') {
    // THE WIDE PAIR: a second sun far out, its own few worlds round it; each sun's worlds keep within S_TYPE of the pair's nearest apart.
    const m3 = sys.mass * (0.3 + random() * 0.7);
    const r3 = sunRadiusOf(m3);
    const heat3 = Math.max(0, Math.min(1, (m3 - 0.6) / 2.6 + (random() - 0.5) * 0.35));
    // A triple's third sun keeps rounder and has no worlds of its own (V4 throws it out later), so it fits beyond the pair's
    // widened worlds.
    const triple = d.pairing === 'triple';
    const e = random() * (triple ? 0.08 : 0.2);
    const ownRoll = random();
    const ownCount = triple ? 0 : 1 + Math.floor(ownRoll * 3);
    const own: VariedPlanet[] = [];
    let a = r3 * SUN_CLEAR * 2 + 0.6 + random();
    for (let k = 0; k < ownCount; k += 1) {
      own.push({ ...orbitOf(a, random() ** 3 * 0.15, tipped(normal, 0.09, random), m3, random), radius: 0.14 + random() * 0.3, tone: random(), ring: false, moons: [], dealt: true });
      a *= 1.35 + random() * 0.2;
    }
    const ownReach = own.reduce((far, p) => Math.max(far, farOf(p)), r3);
    const mainReach = reachOf(sys.radius, planets);
    const need = Math.max(mainReach, ownReach) / (S_TYPE * (1 - e));
    const most = (room - ownReach) / (1 + e);
    // Too little room: the first sun's farthest worlds go until the pair fits (one world at least is kept).
    let apart = need * (1 + random() * 0.4);
    if (apart > most) {
      apart = most;
      while (planets.length > 1 && reachOf(sys.radius, planets) > S_TYPE * apart * (1 - e)) planets = planets.slice(0, -1);
      if (reachOf(sys.radius, planets) > S_TYPE * apart * (1 - e) || ownReach > S_TYPE * apart * (1 - e)) return null;
    }
    companions.push({ role: 'wide', mass: m3, radius: r3, heat: heat3, apart, orbit: orbitOf(apart, e, tipped(normal, 0.15, random), mass + m3, random), planets: own });
  }

  // MOONS BY SIZE: every world dealt its count; the room round it cuts it.
  let many = -1;
  const sunR = sys.radius;
  for (let k = 0; k < planets.length; k += 1) {
    const rolled = moonsWanted(planets[k].radius, random());
    const want = planets[k].radius > BIG && random() < PREFER_MANY && fitsMany(planets[k], moonRoomOf(planets, k, sunR, mass)) ? Math.max(rolled, MANY) : rolled;
    planets[k] = withMoons(planets, k, sunR, mass, want, random, want >= MANY);
    if (planets[k].moons.length >= MANY && many < 0) many = k;
  }
  const reach = Math.max(reachOf(sys.radius, planets), ...companions.map((c) => c.apart * (1 + c.orbit.e) + c.planets.reduce((far, p) => Math.max(far, farOf(p)), c.radius)));
  return {
    system: { ...sys, planets, reach, pairing: d.pairing, ...(companions.length > 0 ? { companions } : {}) },
    dealt: { pairing: d.pairing, tight: false, warm: -1, many },
  };
}

/** The mass a system's own worlds go round: its sun, and a close pair's second. */
const orbitMassOf = (sys: VariedSystem): number => sys.mass + (sys.companions ?? []).reduce((m, c) => m + (c.role === 'close' ? c.mass : 0), 0);

/** Deals the galaxy's variety. A few milliseconds a galaxy. */
export function dealVariety(input: readonly StarSystem[], opts: DealOpts): Deal {
  return allOf(varietySteps(input, opts));
}
/** The same, a few places at a time (NO HITCH). */
export function* varietySteps(input: readonly StarSystem[], opts: DealOpts): Steps<Deal> {
  const count = Math.min(input.length, Math.max(0, Math.floor(opts.count)));
  const fixed = new Set(opts.fixed ?? ODD_PLACES);
  const rooms = yield* roomsOf(input);
  const systems: VariedSystem[] = input.slice() as VariedSystem[];
  const none: Dealt = { pairing: 'single', tight: false, warm: -1, many: -1 };
  const dealt: Dealt[] = input.map(() => ({ ...none }));
  const decisions: (Decision | null)[] = input.map(() => null);

  // THE ROLLS: each place its own stream, so one place's deal never moves another's.
  for (let place = 0; place < count; place += 1) {
    if (fixed.has(place)) continue;
    const random = placeStream(opts.seed, place, ROLLS);
    const [pair, tight, warm] = [random(), random(), random()];
    const pairing: Pairing = pair < RATE.triple ? 'triple' : pair < RATE.triple + RATE.close ? 'close' : pair < RATE.triple + RATE.close + RATE.wide ? 'wide' : 'single';
    const cold = input[place].heat <= COLD;
    decisions[place] = { pairing, tight: pairing === 'single' && cold && tight < TIGHT, warm: warm < WARM_SHARE };
  }
  const put = (place: number, d: Decision): boolean => {
    const made = build(input[place], place, d, rooms[place], opts.seed);
    if (made === null) return false;
    systems[place] = made.system;
    dealt[place] = made.dealt;
    decisions[place] = d;
    return true;
  };
  for (let place = 0; place < count; place += 1) {
    if (place % 8 === 0) yield;
    const d = decisions[place];
    if (d === null) continue;
    // Where the deal cannot be (no worlds to go round a pair, no room): a triple tries a close pair, then born plain (its moons
    // still dealt).
    if (put(place, d)) continue;
    if (d.pairing === 'triple' && put(place, { pairing: 'close', tight: false, warm: false })) continue;
    put(place, { pairing: 'single', tight: false, warm: false });
  }
  if (count === 0) return { systems, dealt };

  yield;
  // THE FLOORS: what must happen, in every galaxy with a core, taken in a seeded order among the places that can.
  const order = Array.from({ length: count }, (_, i) => i).filter((p) => !fixed.has(p));
  const shuffle = seeded((opts.seed ^ FLOORS) >>> 0);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(shuffle() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const closeCount = () => dealt.filter((d) => d.pairing === 'close' || d.pairing === 'triple').length;
  for (const place of order) {
    if (closeCount() >= FLOOR.close) break;
    if (dealt[place].pairing !== 'single' || dealt[place].tight) continue;
    put(place, { pairing: 'close', tight: false, warm: false });
  }
  const warmCount = () => dealt.filter((d) => d.warm >= 0).length;
  for (const place of order) {
    if (warmCount() >= FLOOR.warm) break;
    if (input[place].heat > COLD || dealt[place].pairing !== 'single' || dealt[place].warm >= 0) continue;
    put(place, { pairing: 'single', tight: true, warm: true });
  }
  if (dealt.filter((d) => d.many >= 0).length < FLOOR.many) {
    // The giant with the most room takes ten moons (the gap between them shrunk to fit).
    let best: { place: number; k: number; room: number } | null = null;
    for (const place of order) {
      const sys = systems[place];
      if (dealt[place].tight) continue;
      sys.planets.forEach((p, k) => {
        if (p.radius <= ROCKY) return;
        const room = moonRoomOf(sys.planets, k, sys.radius, orbitMassOf(sys));
        if (best === null || room > best.room) best = { place, k, room };
      });
    }
    if (best !== null) {
      const { place, k } = best as { place: number; k: number };
      const sys = systems[place];
      const planets = sys.planets.slice();
      planets[k] = withMoons(planets, k, sys.radius, orbitMassOf(sys), MANY, placeStream(opts.seed, place, FLOORS), true);
      if (planets[k].moons.length >= MANY) {
        systems[place] = { ...sys, planets };
        dealt[place] = { ...dealt[place], many: k };
      }
    }
  }
  return { systems, dealt };
}
