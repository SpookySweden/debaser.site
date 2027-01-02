import type { Body, Sun, SystemBodies } from '../starfieldplus/bodies';
import { lookMass, lookType } from '../starfieldplus/edits';
import { HELD } from '../starfieldplus/terrain/eye';
import { G, HOLE, PLANET, SUN } from '../starfieldplus/powers';
import { KEPLER, placeOnOrbit, type Orbit, type StarSystem, type Vec } from '../starfieldplus/universe';
import { mixedWords } from '../starfieldplus/terrain/climate-first';
import { firstFacts, type WorldKind } from '../starfieldplus/terrain/planet';
import { DAY_SCALE, ONE_TIME } from '../starfieldplus/world-pace';
import { addBody, newWorld, substep, type World } from './nbody';

/**
 * PORTABLE: EDIT
 *
 * CYCLICAL OMEGA's INSPECT and EDIT (SPEC-starfield-3.md, push 5, widened by Luke's D6 "EDIT EVERYTHING"; the cloud lane,
 * 2026-12-06): what the card says about any body of the system in view, and what an edit does to it. Pure numbers: no
 * React, no browser, no drawing, so the checks run the very code the card does.
 *
 * - **The state** is one system: its suns, planets and moons exactly as STARFIELDPLUS's `bodies.ts` and its rails
 *   (`universe.ts`, Kepler) make them, plus anything added. Every body's place and speed are worked out from the time while
 *   it is ON RAILS; once edited it is LOOSE and keeps its own place and speed.
 * - **The rows** (`rowsOf`) are every property the simulation uses, each in a real unit (`UNITS`), with a one-line tip and
 *   its min, max and step: mass, size, density (worked out), temperature and brightness for suns, spin and axis, speed and
 *   direction, the orbit (distance, stretch, tilt, and the year worked out), composition and type, air and rings, moons.
 * - **An edit** (`applyEdit`) sets the body loose with the new value, so gravity takes it from there: a heavier sun pulls
 *   harder (its planets and moons leave their rails too, since their rails were made for the old mass), a faster planet
 *   takes a wider orbit, a body made a black hole swallows what comes within its reach.
 * - **`stepState`** moves the loose bodies by real gravity (`nbody.ts`'s leapfrog on a fixed step, merges and all) while
 *   the bodies still on rails stay exactly on them.
 * - **`reset`** puts every body back on its rails exactly, as the state was made.
 *
 * How bodies pull (the rails' own rule, so a body set loose with nothing changed keeps the very orbit it had): each body
 * feels what it goes round and everything that goes round nothing (the suns, black holes and added bodies), and every black
 * hole; a sun is not tugged by its own planets. A planet holds its moons with its size times four as its mass, the mass the
 * universe makes moon rails with (`universe.ts`, `orbitOf(..., radius * 4, ...)`).
 */

// ---------------------------------------------------------------------------------------------------------------------
// Units

/**
 * The real units the card shows, as factors on the universe's own numbers (`bodies.ts`, `universe.ts`). One table, so every
 * number on the card is a universe number times one of these. The time scale follows from the distance scale and Kepler: the
 * rails run a planet's year as `2 pi / (KEPLER sqrt(M / a^3))` seconds, and a real year is `a_AU^1.5 / sqrt(M_suns)`.
 */
const AU = 0.25;
export const UNITS = {
  /** A universe distance in astronomical units (Earth to the Sun): the nearest planets sit about 1 AU out. */
  auPerUnit: AU,
  /** A planet's or moon's size in Earths: the gas line (0.36) is 4.5 Earths, the biggest (0.89) Jupiter's 11. */
  earthsPerRadius: 12.5, /* REAL D3 D5 E9 */
  /** A sun's or black hole's size in the Sun's: a sun of mass 1 is 0.97 of the Sun's. */
  sunRadiiPerRadius: 1,
  /** A sun's or black hole's mass in Suns: the universe's mass unit is the Sun's. */
  sunsPerMass: 1,
  /** A planet's or moon's mass in Earths, on the simulation's own scale (its pull on its moons). */
  earthsPerMass: 100, /* REAL D4 */
  /** Years per second of simulation time at TIME 1 (from Kepler with the distance scale): about 11.3 seconds a year. */
  yearsPerSecond: (AU ** 1.5 * KEPLER) / (2 * Math.PI), /* REAL D7 */
  /** Kilometres a second per universe distance a second (1 AU a year is 4.74 km/s). */
  kmsPerSpeed: (AU / ((AU ** 1.5 * KEPLER) / (2 * Math.PI))) * 4.740_47,
} as const;

/** A sun's surface temperature in kelvin from the sky's heat (0 cool red, 1 hot blue): 3,200 K to 14,080 K. */
export const kelvinOf = (heat: number): number => Math.round(3200 * 4.4 ** heat * 1e6) / 1e6; // rounded so the hottest is 14080, not a hair over /* REAL D15 */
export const heatOfKelvin = (kelvin: number): number => Math.log(kelvin / 3200) / Math.log(4.4);
/** The Sun's surface, for brightness. */
const SUN_KELVIN = 5772;
/** Solar radii in one astronomical unit (for a planet's worked-out temperature). */
const SUN_RADII_PER_AU = 215.03;

/** Star classes by surface temperature (the hottest first). */
export const STAR_CLASSES = [
  { value: 'B', from: 10_000, mid: 12_000 },
  { value: 'A', from: 7_500, mid: 8_500 },
  { value: 'F', from: 6_000, mid: 6_700 },
  { value: 'G', from: 5_200, mid: 5_700 },
  { value: 'K', from: 3_700, mid: 4_400 },
  { value: 'M', from: 0, mid: 3_400 },
] as const;
export const classOfKelvin = (kelvin: number): string => STAR_CLASSES.find((c) => kelvin >= c.from)?.value ?? 'M';

/** A planet holds its moons with this many times its size as its mass (`universe.ts` makes moon rails so). */
export const MASS_PER_RADIUS = 4;
/** A black hole's reach when it swallows, times its size (`nbody.ts`'s default). */
export const HOLE_REACH = 2.2;
/** A black hole's size from its mass: STARFIELDPLUS's own hole (mass 25, size 1.2), by the cube root. */
export const holeRadiusOf = (mass: number): number => Math.max(0.2, Math.min(6, 1.2 * Math.cbrt(mass / 25))); /* REAL D14 */
/** A sun gone white dwarf keeps this share of its mass and this share of its size (`powers.ts`, `massOf`, `sunRadiusOf`). */
const DWARF_MASS = 0.6;
const DWARF_SIZE = 0.3;
/** A dwarf's heat: white. */
const DWARF_HEAT = 0.85;
/** A body colder than this (kelvin, worked out) is ice, not rock. */
const ICE_BELOW = 150;
/** The fixed step loose bodies are moved by (`nbody.ts`'s default). */
export const STEP = 1 / 60;

// ---------------------------------------------------------------------------------------------------------------------
// The state

export type Role = 'sun' | 'planet' | 'moon' | 'added';
export type BodyType = 'star' | 'dwarf' | 'hole' | 'rock' | 'ice' | 'gas' | 'metal' | 'anomaly';

export type EditBody = {
  /** `bodies.ts`'s id (`s17`, `s17b`, `s17p2`, `s17p2m0`); an added body `a1`, `a2` ...; an added moon `s17p2+1`. */
  id: string;
  name: string;
  role: Role;
  type: BodyType;
  /** What it goes round (null: it goes round nothing, a sun, an added sun or black hole). */
  parent: string | null;
  /** Mass and size in the universe's own units. */
  m: number;
  r: number;
  /** Suns: the sky's heat (0 cool red, 1 hot blue). Others: 0. */
  heat: number;
  /** Radians a second at TIME 1, and the axis's lean in radians (`bodies.ts`). */
  spin: number;
  axis: number;
  /** Air as a share of its size, and rings (`bodies.ts`). */
  air: number;
  rings: boolean;
  /** Rocky, and one face still always to its sun: with air, an EYE world (`terrain/eye.ts`). Gone for good once SPIN or AXIS is touched, till `[ RESET ]`. */
  eye?: true;
  /** A planet: what its ground is made from beside its kind and air (`terrain/planet.ts`), as the sky has it: how far out it is, its first sun's heat, one face kept to it. */
  soil?: { starDistance: number; heat: number; locked: boolean };
  /** Its rail (`universe.ts`), or null when loose or going round nothing. */
  orbit: Orbit | null;
  /** The mass its rail was made for (its parent's); a rail no longer fits once the parent's mass changes. */
  held: number;
  loose: boolean;
  /** Where it is now and how it moves, in the system's frame (its first sun at the middle). */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** An added body's or moon's type, mass and size when it was added (a body on the rails reads its rail), for `earthsPerMassOf`. */
  made?: { type: BodyType; m: number; r: number };
};

export type EditState = {
  system: number;
  name: string;
  /** Simulation seconds (the rails' `t`). */
  time: number;
  bodies: readonly EditBody[];
  /** Every body as made, on its rails: what `reset` puts back. Never changed. */
  rails: readonly EditBody[];
  /** Bodies added so far (for their ids). */
  added: number;
  /**
   * BODY EDITOR B5: what outlives one reading of the sky. The sky reads a system afresh before each edit on its rails, so
   * `rails` then holds what the last edit left; the book holds the system as the universe made it, from its first reading.
   */
  book?: Book;
  /** The sky's sun against the made one, as factors on mass and size (a white dwarf of age, a sun that swallowed). */
  grow?: { m: number; r: number };
};

/** Which of MASS, SIZE and DENSITY stays as it is while the other two move together (BODY EDITOR B5, B6; DENSITY to begin with). */
export type Held = 'mass' | 'radius' | 'density';
/**
 * BODY EDITOR B6, by body: `held`, the `[ HOLD ]` pressed; `own`, suns whose SIZE or SURFACE was set by hand (they follow their
 * MASS no more); `forced`, kinds set by the TYPE keys; `hand`, the rows set by hand since it was as made (`[ AS MADE ]` takes a row out: with none left the body is as made, whatever followed them); `heat`, how far a sun's heat stands from the rule's for its mass; `fell`, what a body was, and its size, when it fell in by itself; `lit`, gas worlds that burn by themselves.
 */
type HandRow = Held | 'kelvin' | 'type';
export type Book = { made: readonly EditBody[]; held: Map<string, Held>; own: Set<string>; forced: Set<string>; hand: Map<string, Set<HandRow>>; heat: Map<string, number>; fell: Map<string, { type: BodyType; r: number }>; lit: Set<string> };
const newBook = (made: readonly EditBody[]): Book => ({ made, held: new Map(), own: new Set(), forced: new Set(), hand: new Map(), heat: new Map(), fell: new Map(), lit: new Set() });

const books = new WeakMap<readonly StarSystem[], Map<number, Book>>();
/** The names of bodies that have had a card, so the card can say GONE when one is swallowed. */
const carded = new WeakMap<Book, Map<string, string>>();

/** System `k`'s book, started from its first reading `bodies` (their rails copied: the sky re-fits a rail in place). */
function bookOf(systems: readonly StarSystem[], k: number, bodies: () => readonly EditBody[]): Book {
  let mine = books.get(systems);
  if (mine === undefined) books.set(systems, (mine = new Map()));
  let book = mine.get(k);
  if (book === undefined) {
    const made = bodies().map((b) => Object.freeze({ ...b, orbit: b.orbit === null ? null : Object.freeze({ ...b.orbit }) }));
    mine.set(k, (book = newBook(Object.freeze(made))));
  }
  return book;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const LETTERS = 'ABCDEFGHIJKLMNOP';

const typeOfBody = (b: Body): BodyType => {
  // (BODY EDITOR B1: a TYPE set on its rails, as the card's word.)
  const set = lookType(b);
  if (set !== undefined) return set as BodyType;
  if (b.kind === 'gas') return 'gas';
  if (b.kind === 'metal') return 'metal';
  if (b.kind === 'anomaly') return 'anomaly';
  return 'rock';
};

/** A world's mass on the card: as an edit on its rails set it (BODY EDITOR B2), else the mass a world of its size holds its moons with. */
const worldMass = (b: Body): number => lookMass(b) ?? b.radius * MASS_PER_RADIUS;

/** The rail of a body as the sky has it:a planet's is the universe's, a drawn moon's the universe's moon, a data-only moon its own. */
function railOf(sys: StarSystem, b: Body): Orbit | null {
  const planet = sys.planets[b.planet];
  if (planet === undefined) return null;
  if (b.moon < 0) return planet;
  return b.orbit ?? planet.moons[b.moon] ?? null;
}

/**
 * The system `k` as the edit card sees it, at simulation time `time`: `systems` from `makeUniverse`, `all` from `makeBodies`
 * on the same systems. Every body on its rails.
 */
/**
 * `grow` (BODY EDITOR F4): the sky's sun against the system's own, as factors on mass and size (a sun that swallowed is
 * heavier, `powers.ts`'s `massOf` and `sunRadiusOf`); none: the system as made.
 */
export function makeEditState(systems: readonly StarSystem[], all: readonly SystemBodies[], k: number, time = 0, grow?: { m: number; r: number }): EditState {
  const sys = systems[k];
  const data = all[k];
  if (sys === undefined || data === undefined) throw new Error(`no system ${k}`);
  const rails: EditBody[] = [];
  const blank = { heat: 0, spin: 0, axis: 0, air: 0, rings: false, orbit: null, held: 0, loose: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  data.suns.forEach((sun: Sun, j: number) => {
    rails.push({ ...blank, id: sun.id, name: j === 0 ? data.name : `${data.name} B`, role: 'sun', type: 'star', parent: null, m: sun.mass * (grow?.m ?? 1), r: sun.radius * (grow?.r ?? 1), heat: sun.heat, x: j === 0 ? 0 : data.separation });
  });
  for (const b of data.bodies) {
    if (b.madeByLife) continue;
    const orbit = railOf(sys, b);
    if (orbit === null) continue;
    const planetName = `${data.name} ${ROMAN[b.planet] ?? b.planet + 1}`;
    rails.push({
      ...blank,
      id: b.id,
      name: b.moon < 0 ? planetName : `${planetName}-${LETTERS[b.moon] ?? b.moon + 1}`,
      role: b.moon < 0 ? 'planet' : 'moon',
      type: typeOfBody(b),
      parent: b.parent,
      m: worldMass(b),
      r: b.radius,
      spin: b.spin,
      axis: b.axis,
      air: b.air,
      rings: b.rings,
      ...(b.kind === 'rocky' && b.locked === true ? { eye: true as const } : {}),
      ...(b.moon < 0 ? { soil: { starDistance: b.starDistance, heat: data.suns[0]?.heat ?? sys.heat, locked: b.locked === true || HELD.has(b) } } : {}),
      orbit,
      held: b.moon < 0 ? sys.mass : worldMass(data.bodies.find((one) => one.planet === b.planet && one.moon < 0) ?? b),
    });
  }
  // Rock or ice, the same whatever the moment. A planet by its ground (BODY EDITOR B6 KINDS: `groundOf`), which goes by the light
  // that reaches it; the card went by cold alone, so 196 of 1,125 said ICE over seas, green land, sand or bare rock, and 28 ROCKY over ice. A moon, which has no
  // ground to land on, by how warm it is at its orbit's distance from its suns.
  const suns = rails.filter((b) => b.role === 'sun');
  for (const b of rails) {
    if (b.type !== 'rock' || data.bodies.some((one) => one.id === b.id && lookType(one) !== undefined)) continue;
    if (b.role === 'planet') {
      if (groundOf(b) === 'ice') b.type = 'ice';
      continue;
    }
    const out = (b.role === 'moon' ? rails.find((p) => p.id === b.parent)?.orbit?.a : b.orbit?.a) ?? 0;
    if (warmthAt(suns, out) < ICE_BELOW) b.type = 'ice';
  }
  // (The book's suns are the made ones, without what a swallowing sun has grown since.)
  const book = bookOf(systems, k, () => rails.map((b) => (b.role === 'sun' ? { ...b, m: b.m / (grow?.m ?? 1), r: b.r / (grow?.r ?? 1) } : b)));
  // BODY EDITOR B5: a world weighs what the universe made it, or what an edit set: its mass was read from its size as it is
  // now, so SIZE x2 doubled its MASS at the next reading.
  const weighed = new Set(data.bodies.filter((b) => lookMass(b) !== undefined).map((b) => b.id));
  for (const b of rails) if (b.role !== 'sun' && !weighed.has(b.id)) b.m = book.made.find((one) => one.id === b.id)?.m ?? b.m;
  // BODY EDITOR B6: rock or ice as it was made: a sun's heat goes with its MASS now, and a hotter sun made its ice worlds read ROCK.
  for (const b of rails) {
    const made = book.made.find((one) => one.id === b.id)?.type;
    if ((b.type === 'rock' || b.type === 'ice') && (made === 'rock' || made === 'ice') && !data.bodies.some((one) => one.id === b.id && lookType(one) !== undefined)) b.type = made;
  }
  for (const b of rails) if (b.role === 'moon') b.held = rails.find((p) => p.id === b.parent)?.m ?? b.held;
  const frozen = Object.freeze(rails.map((b) => Object.freeze({ ...b })));
  return { system: k, name: data.name, time, rails: frozen, added: 0, bodies: placeAll(frozen.map((b) => ({ ...b })), time), book, ...(grow ? { grow } : {}) };
}

/** RESET: every body back on its rails exactly as made (added bodies gone, removed ones back), at the same moment. */
export function reset(state: EditState): EditState {
  // (A moon an edit added is gone for good now: its card shuts rather than reading GONE.)
  if (state.book !== undefined) {
    carded.delete(state.book);
    // BODY EDITOR B6: the holds go back too (DENSITY held, a sun following its MASS).
    for (const kept of [state.book.held, state.book.own, state.book.forced, state.book.hand, state.book.heat, state.book.fell, state.book.lit]) kept.clear();
  }
  return { system: state.system, name: state.name, time: state.time, rails: state.rails, added: 0, bodies: placeAll(state.rails.map((b) => ({ ...b })), state.time), ...(state.book ? { book: state.book } : {}), ...(state.grow ? { grow: state.grow } : {}) };
}

/** BODY EDITOR B8: what was set by hand, held and forced so far, and the way to put that back (`[ UNDO ]`). */
export function bookNow({ book }: EditState): () => void {
  if (book === undefined) return () => undefined;
  const { held, own, forced, hand, heat, fell, lit } = book;
  const was = { held: [...held], own: [...own], forced: [...forced], hand: [...hand].map(([id, rows]) => [id, [...rows]] as const), heat: [...heat], fell: [...fell], lit: [...lit] };
  return () => {
    for (const kept of [held, own, forced, hand, heat, fell, lit]) kept.clear();
    for (const [id, one] of was.held) held.set(id, one);
    for (const id of was.own) own.add(id);
    for (const id of was.forced) forced.add(id);
    for (const [id, rows] of was.hand) hand.set(id, new Set(rows));
    for (const [id, one] of was.heat) heat.set(id, one);
    for (const [id, one] of was.fell) fell.set(id, one);
    for (const id of was.lit) lit.add(id);
  };
}

/** BODY EDITOR B10: the book of system `k` as plain data, for a saved scene: what was held, set by hand and forced. */
export type KeptBook = { k: number; held: [string, Held][]; own: string[]; forced: string[]; hand: string[][]; heat: [string, number][]; fell: [string, BodyType, number][]; lit: string[] };
/** Every book of `systems` with anything in it. */
export function booksOut(systems: readonly StarSystem[]): KeptBook[] {
  const out: KeptBook[] = [];
  for (const [k, { held, own, forced, hand, heat, fell, lit }] of books.get(systems) ?? []) {
    const one: KeptBook = { k, held: [...held], own: [...own], forced: [...forced], hand: [...hand].filter(([, rows]) => rows.size > 0).map(([id, rows]) => [id, ...rows]), heat: [...heat], fell: [...fell].map(([id, { type, r }]) => [id, type, r]), lit: [...lit] };
    if (Object.values(one).some((list) => Array.isArray(list) && list.length > 0)) out.push(one);
  }
  return out;
}
/** Every book of `systems` empty again: nothing held, nothing set by hand. */
export function clearBooks(systems: readonly StarSystem[]): void {
  for (const { held, own, forced, hand, heat, fell, lit } of books.get(systems)?.values() ?? []) for (const kept of [held, own, forced, hand, heat, fell, lit]) kept.clear();
}
/** System `k` read as the universe made it, now that it is so: what its card marks and `[ RESET ]` go by, whatever is put on it after. */
export function readMade(systems: readonly StarSystem[], all: readonly SystemBodies[], k: number): void {
  if (systems[k] !== undefined && all[k] !== undefined) makeEditState(systems, all, k);
}
const HELDS: readonly string[] = ['mass', 'radius', 'density'] satisfies Held[];
const HANDS: readonly string[] = [...HELDS, 'kelvin', 'type'];
const TYPES: readonly string[] = ['star', 'dwarf', 'hole', 'rock', 'ice', 'gas', 'metal', 'anomaly'] satisfies BodyType[];
/** One of `booksOut`'s put in the book of its system (read already: `readMade`); what is none is left out. */
export function bookIn(systems: readonly StarSystem[], raw: unknown): void {
  if (typeof raw !== 'object' || raw === null) return;
  const from = raw as Record<string, unknown>;
  const book = typeof from.k === 'number' ? books.get(systems)?.get(from.k) : undefined;
  if (book === undefined) return;
  const listOf = (key: string): unknown[] => (Array.isArray(from[key]) ? (from[key] as unknown[]) : []);
  const rows = (key: string): unknown[][] => listOf(key).filter((row): row is unknown[] => Array.isArray(row) && typeof row[0] === 'string');
  const words = (key: string): string[] => listOf(key).filter((id): id is string => typeof id === 'string');
  for (const [id, one] of rows('held')) if (HELDS.includes(one as string)) book.held.set(id as string, one as Held);
  for (const id of words('own')) book.own.add(id);
  for (const id of words('forced')) book.forced.add(id);
  for (const [id, ...set] of rows('hand')) book.hand.set(id as string, new Set(set.filter((row): row is HandRow => HANDS.includes(row as string))));
  for (const [id, one] of rows('heat')) if (typeof one === 'number' && Number.isFinite(one)) book.heat.set(id as string, one);
  for (const [id, type, r] of rows('fell')) if (TYPES.includes(type as string) && typeof r === 'number' && r > 0) book.fell.set(id as string, { type: type as BodyType, r });
  for (const id of words('lit')) book.lit.add(id);
}

/** Whether anything differs from the rails (an edited, added or removed body). */
export const edited = (state: EditState): boolean => state.bodies.length !== state.rails.length || state.bodies.some((b) => b.loose);

// ---------------------------------------------------------------------------------------------------------------------
// The rails

/** A rail's place and speed at a time, relative to what it goes round (the place exactly as `placeOnOrbit` has it). */
export function railMotion(orbit: Orbit, time: number, out: { x: number; y: number; z: number; vx: number; vy: number; vz: number }): void {
  const at: Vec = { x: 0, y: 0, z: 0 };
  placeOnOrbit(orbit, time, at);
  const turn = Math.PI * 2;
  const mean = (((orbit.m0 + orbit.n * time) % turn) + turn * 1.5) % turn - Math.PI;
  const big = eccentricAnomaly(mean, orbit.e);
  const cosE = Math.cos(big);
  const sinE = Math.sin(big);
  const rate = (orbit.a * orbit.n) / (1 - orbit.e * cosE);
  const ex = -rate * sinE;
  const ey = rate * Math.sqrt(1 - orbit.e * orbit.e) * cosE;
  out.x = at.x;
  out.y = at.y;
  out.z = at.z;
  out.vx = orbit.px * ex + orbit.qx * ey;
  out.vy = orbit.py * ex + orbit.qy * ey;
  out.vz = orbit.pz * ex + orbit.qz * ey;
}

/** Kepler's equation, E - e sin E = M, as `placeOnOrbit` solves it. */
function eccentricAnomaly(mean: number, e: number): number {
  if (e === 0) return mean;
  let big = e > 0.8 ? (mean < 0 ? -Math.PI : Math.PI) * 0.75 + mean * 0.25 : mean;
  for (let pass = 0; pass < 16; pass += 1) {
    const change = (big - e * Math.sin(big) - mean) / (1 - e * Math.cos(big));
    big -= change;
    if (Math.abs(change) < 1e-12) break;
  }
  return big;
}

const scratch = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };

/** Every body on rails put where its rail has it at `time`, round where its parent is now (parents come before children). */
function placeAll(bodies: EditBody[], time: number): EditBody[] {
  const byId = new Map<string, EditBody>();
  for (const b of bodies) {
    byId.set(b.id, b);
    if (b.loose || b.orbit === null) continue;
    const parent = b.parent === null ? undefined : byId.get(b.parent);
    if (parent === undefined) continue;
    railMotion(b.orbit, time, scratch);
    b.x = parent.x + scratch.x;
    b.y = parent.y + scratch.y;
    b.z = parent.z + scratch.z;
    b.vx = parent.vx + scratch.vx;
    b.vy = parent.vy + scratch.vy;
    b.vz = parent.vz + scratch.vz;
  }
  return bodies;
}

// ---------------------------------------------------------------------------------------------------------------------
// Orbits worked out (for the card, and for an edit to the orbit)

/** An orbit: its size and stretch, its plane (`p` toward the nearest point, `q` across), where on it now, and the pull it feels. */
export type Elements = { a: number; e: number; p: Vec; q: Vec; mean: number; mu: number };

const find = (state: EditState, id: string | null): EditBody | undefined => (id === null ? undefined : state.bodies.find((b) => b.id === id));
const sub = (a: Vec, b: Vec): Vec => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a: Vec, b: Vec): number => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a: Vec, b: Vec): Vec => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const scale = (a: Vec, k: number): Vec => ({ x: a.x * k, y: a.y * k, z: a.z * k });
const add = (a: Vec, b: Vec): Vec => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const length = (a: Vec): number => Math.hypot(a.x, a.y, a.z);
const unit = (a: Vec): Vec => scale(a, 1 / (length(a) || 1));
const velocityOf = (b: EditBody): Vec => ({ x: b.vx, y: b.vy, z: b.vz });

/** The system as the universe made it (BODY EDITOR B5: the book's; with none, this state's own rails). */
const madeList = (state: EditState): readonly EditBody[] => (state.book !== undefined && state.book.made.length > 0 ? state.book.made : state.rails);

/**
 * Body `b` as made, to compare and to put back: a sun as the sky grows or shrinks it (a white dwarf of age is lighter and
 * smaller by itself: that is no edit). An added body: as added. None: undefined.
 */
function madeOf(state: EditState, b: EditBody): EditBody | undefined {
  const one = madeList(state).find((r) => r.id === b.id);
  if (one === undefined) return b.made ? { ...b, ...b.made } : undefined;
  return one.role === 'sun' && state.grow ? { ...one, m: one.m * state.grow.m, r: one.r * state.grow.r } : one;
}

/** The plane an orbit's tilt is measured from: a planet's, its system's first planet's rail; a moon's, its planet's rail. */
function referenceNormal(state: EditState, b: EditBody): Vec {
  const made = madeList(state);
  const parentRail = made.find((r) => r.id === b.parent);
  const ref = b.role === 'moon' && parentRail?.orbit ? parentRail.orbit : made.find((r) => r.role === 'planet')?.orbit;
  if (!ref) return { x: 0, y: 1, z: 0 };
  return unit(cross({ x: ref.px, y: ref.py, z: ref.pz }, { x: ref.qx, y: ref.qy, z: ref.qz }));
}

/** A body's orbit round its parent now: its rail's while on rails, else worked out from its place and speed (two bodies). */
export function elementsOf(state: EditState, b: EditBody): Elements | null {
  const parent = find(state, b.parent);
  if (parent === undefined) return null;
  const mu = G * parent.m;
  if (!b.loose && b.orbit !== null) {
    const o = b.orbit;
    const turn = Math.PI * 2;
    const mean = (((o.m0 + o.n * state.time) % turn) + turn * 1.5) % turn - Math.PI;
    return { a: o.a, e: o.e, p: { x: o.px, y: o.py, z: o.pz }, q: { x: o.qx, y: o.qy, z: o.qz }, mean, mu: (o.n * o.n * o.a ** 3) };
  }
  return elementsFrom(b, parent, mu, () => referenceNormal(state, b));
}

/** The orbit body `b` makes round `parent` from its place and speed against it now, under a pull of `mu` (two bodies). */
function elementsFrom(b: EditBody, parent: EditBody, mu: number, upright: () => Vec): Elements | null {
  const r = sub(b, parent);
  const v = sub(velocityOf(b), velocityOf(parent));
  const dist = length(r);
  if (dist === 0) return null;
  const h = cross(r, v);
  const eVec = sub(scale(cross(v, h), 1 / mu), scale(r, 1 / dist));
  const e = length(eVec);
  const energy = dot(v, v) / 2 - mu / dist;
  const a = energy < 0 ? -mu / (2 * energy) : Infinity;
  const hn = length(h) === 0 ? upright() : unit(h);
  const p = e > 1e-9 ? scale(eVec, 1 / e) : scale(r, 1 / dist);
  const q = cross(hn, p);
  let mean = 0;
  if (e < 1 && a < Infinity) {
    const cosNu = dot(p, r) / dist;
    const sinNu = dot(q, r) / dist;
    const big = Math.atan2(Math.sqrt(1 - e * e) * sinNu, e + cosNu);
    mean = big - e * Math.sin(big);
  }
  return { a, e, p, q, mean, mu };
}

/**
 * BODY EDITOR B2 (OMEGA-STRUCTURE's BODY-EDITOR.md, "RAIL RE-FIT"; Luke's answer 1, "Real, shown first"): the rail body `b`
 * makes, from its place and speed now, round `parent` weighing `mass`, at simulation time `time`: the ellipse it would fly in
 * gravity, so at `time` it is exactly where it was and moving exactly as it was. Null when it cannot keep one: its path is open
 * (it is leaving for good), or its nearest pass would touch what it goes round.
 */
export function refit(b: EditBody, parent: EditBody, mass: number, time: number): Orbit | null {
  const el = elementsFrom(b, parent, G * mass, () => ({ x: 0, y: 1, z: 0 }));
  if (el === null || !(el.a < Infinity) || !(el.e < 1) || el.a * (1 - el.e) <= parent.r + b.r) return null;
  const n = Math.sqrt(el.mu / el.a ** 3);
  return { a: el.a, e: el.e, px: el.p.x, py: el.p.y, pz: el.p.z, qx: el.q.x, qy: el.q.y, qz: el.q.z, m0: el.mean - n * time, n };
}

/** Place and speed (relative to the parent) on an orbit given by its elements. */
function motionOfElements(el: Elements): { r: Vec; v: Vec } {
  const n = Math.sqrt(el.mu / el.a ** 3);
  const big = eccentricAnomaly(el.mean, el.e);
  const cosE = Math.cos(big);
  const sinE = Math.sin(big);
  const root = Math.sqrt(1 - el.e * el.e);
  const x = el.a * (cosE - el.e);
  const y = el.a * root * sinE;
  const rate = (el.a * n) / (1 - el.e * cosE);
  return { r: add(scale(el.p, x), scale(el.q, y)), v: add(scale(el.p, -rate * sinE), scale(el.q, rate * root * cosE)) };
}

/** The year (simulation seconds round its parent; Infinity when it is leaving for good). */
export function yearOf(state: EditState, b: EditBody): number {
  const el = elementsOf(state, b);
  if (el === null || !(el.a < Infinity) || el.e >= 1) return Infinity;
  return 2 * Math.PI * Math.sqrt(el.a ** 3 / el.mu);
}

/** The tilt (radians) of a body's orbit from its reference plane. */
function tiltOf(state: EditState, b: EditBody, el: Elements): number {
  const n = unit(cross(el.p, el.q));
  return Math.acos(Math.max(-1, Math.min(1, dot(n, referenceNormal(state, b)))));
}

/**
 * How warm a body is, kelvin, `out` universe units from every burning sun in `suns` (each as far as `out`, or as far as it
 * really is with `at`): the equilibrium temperature with 30% of the light reflected, T_sun sqrt(R / 2d) 0.7^(1/4), the suns'
 * light added up.
 */
function warmthAt(suns: readonly EditBody[], out: number, at?: Vec): number {
  let sum = 0;
  for (const s of suns) {
    if (s.type !== 'star' && s.type !== 'dwarf') continue;
    const far = at === undefined ? out : length(sub(at, s));
    const d = Math.max(s.r, far) * UNITS.auPerUnit * SUN_RADII_PER_AU;
    sum += (kelvinOf(s.heat) * Math.sqrt((s.r * UNITS.sunRadiiPerRadius) / (2 * d)) * 0.7 ** 0.25) ** 4;
  }
  return sum ** 0.25;
}

/** How warm a body is now, kelvin: a sun its own surface, anything else from its suns' light where it is. */
function warmthOf(state: EditState, b: EditBody): number {
  if (b.type === 'star' || b.type === 'dwarf') return kelvinOf(b.heat);
  if (b.type === 'hole') return 0;
  return warmthAt(state.bodies.filter((s) => s !== b), 0, b);
}

// ---------------------------------------------------------------------------------------------------------------------
// The rows

export type RowKey =
  | 'mass'
  | 'radius'
  | 'density'
  | 'kelvin'
  | 'brightness'
  | 'class'
  | 'warmth'
  | 'spin'
  | 'axis'
  | 'speed'
  | 'heading'
  | 'climb'
  | 'distance'
  | 'stretch'
  | 'tilt'
  | 'year'
  | 'type'
  | 'air'
  | 'rings'
  | 'moons'
  | 'reach'
  | 'day'
  | 'round'
  /** BODY EDITOR B9: `[ LET LOOSE ]`; `[ BLOW UP ]` and `[ REMOVE ]`. */
  | 'rails'
  | 'end'
  /** BODY EDITOR B9: what it goes round: its sun, or a heavier world. */
  | 'circles'
  | 'gravity'
  | 'escape'
  /** Not a row: the `[ HOLD ]` key's word (BODY EDITOR B5). */
  | 'hold';

/**
 * How a row is set: a slider, one of a few words, on or off, a count with add and remove, worked out (read only), or one key
 * that does one thing (BODY EDITOR B9's `[ ROUND ORBIT ]`: its word is its one option's).
 */
export type RowKind = 'range' | 'choice' | 'switch' | 'count' | 'worked' | 'key';

export type Row = {
  key: RowKey;
  label: string;
  tip: string;
  unit: string;
  kind: RowKind;
  /** In the shown unit (a choice: its index in `options`; a switch: 0 or 1). */
  value: number;
  /** As the card prints it. */
  text: string;
  min: number;
  max: number;
  step: number;
  options?: readonly { value: string; label: string }[];
  /**
   * BODY EDITOR F2: a range over many powers of ten (MASS, SIZE), slid by its logarithm and nudged by a tenth of itself
   * (`edit-slider.ts`), so the slider moves smoothly from tiny to huge and one key press is a visible nudge.
   */
  log?: boolean;
  /** BODY EDITOR B5: the card's tab it sits on. */
  group: Group;
  /** The units its number can be read in, its own first (`shown = value * per + plus`). */
  units?: readonly Unit[];
  /** It moves when this other row is edited, and only then. */
  follows?: RowKey;
  /** Given on a row that can be held: whether it is (BODY EDITOR B6: a held row can't be set until another is held). */
  held?: boolean;
  /** BODY EDITOR B6: it can't be set now, and why. */
  locked?: string;
  /** Not as the universe made it. */
  changed?: boolean;
  /** `[ AS MADE ]` can put it back (`applyEdit` with `AS_MADE`). */
  asMade?: boolean;
};

export type Group = 'body' | 'motion' | 'surface';
/** A unit a row's number can be shown and typed in: `shown = value * per + plus`, from the row's own unit. */
export type Unit = { word: string; per: number; plus?: number; what: string };
/** The value `[ AS MADE ]` sends. */
export const AS_MADE = 'made';

/** `link`: which of MASS, SIZE and DENSITY move together now (BODY EDITOR B6). `gone`: the card's body was swallowed or merged; no rows. `lone`: it belonged to no system, so RESET has nothing to bring back. */
export type Card = { id: string; name: string; line: string; loose: boolean; rows: Row[]; gone?: boolean; lone?: boolean; link?: string; /** Why a sun is as it is, from its record (`why.ts`); shown at `?why=1`. */ why?: string };

const GROUP_OF: Partial<Record<RowKey, Group>> = {
  speed: 'motion', heading: 'motion', climb: 'motion', distance: 'motion', stretch: 'motion', tilt: 'motion', year: 'motion', round: 'motion', circles: 'motion', spin: 'motion', day: 'motion', axis: 'motion',
  air: 'surface', rings: 'surface', moons: 'surface', warmth: 'surface',
};

/** In Earth masses and Earth radii: the Sun, Jupiter, the Moon. */
const MASS_IN_EARTHS = { SUNS: 332_946, JUPITERS: 317.83, EARTHS: 1, MOONS: 0.0123 } as const;
const SIZE_IN_EARTHS = { "SUN'S": 109.2, JUPITERS: 10.97, EARTHS: 1, MOONS: 0.2727, KM: 1 / 6371 } as const;
const units = (list: readonly (readonly [word: string, per: number, what: string, plus?: number])[]): readonly Unit[] => list.map(([word, per, what, plus]) => ({ word, per, what, ...(plus === undefined ? {} : { plus }) }));
const MASS_WHAT: Record<keyof typeof MASS_IN_EARTHS, string> = { SUNS: 'ONE SUN WEIGHS 332,946 EARTHS', JUPITERS: 'ONE JUPITER WEIGHS 318 EARTHS', EARTHS: 'ONE EARTH', MOONS: 'OUR MOON WEIGHS AN 81ST OF THE EARTH' };
const SIZE_WHAT: Record<keyof typeof SIZE_IN_EARTHS, string> = { "SUN'S": "THE SUN'S SIZE: 109 EARTHS ACROSS", JUPITERS: "JUPITER'S SIZE: 11 EARTHS ACROSS", EARTHS: "THE EARTH'S SIZE", MOONS: "OUR MOON'S SIZE: A QUARTER OF THE EARTH", KM: 'KILOMETRES FROM ITS MIDDLE TO ITS EDGE' };
/** A scale of named bodies, the row's own unit `own` first, then the rest in the order they step. */
function named<K extends string>(table: Record<K, number>, what: Record<K, string>, own: K): readonly Unit[] {
  const words = Object.keys(table) as K[];
  const from = words.indexOf(own);
  return units([...words.slice(from), ...words.slice(0, from)].map((word) => [word, table[own] / table[word], what[word]] as const));
}
const LENGTH_UNITS = units([['AU', 1, 'ONE AU IS THE EARTH\'S DISTANCE FROM THE SUN'], ['MILLION KM', 149.597_870_7, 'MILLIONS OF KILOMETRES'], ["SUN'S", 215.03, "THE SUN'S OWN SIZE, FROM ITS MIDDLE TO ITS EDGE"]]);
const SPEED_UNITS = units([['KM/S', 1, 'KILOMETRES A SECOND'], ['MILES/S', 0.621_371, 'MILES A SECOND'], ['AU/YEAR', 1 / 4.740_47, 'THE EARTH\'S DISTANCE FROM THE SUN, A YEAR']]);
const HEAT_UNITS = units([['K', 1, 'KELVIN: DEGREES ABOVE THE COLDEST THERE IS'], ['°C', 1, 'CELSIUS: WATER FREEZES AT 0', -273.15]]);
/** ONE TIME: a turning is counted by the world's own hours (one second of `TURNS/MIN`'s minute stands for `DAY_SCALE` seconds of them), not as you watch. */
const SPIN_A_DAY = units([['TURNS/DAY', 86_400 / (60 * DAY_SCALE), 'TURNS IN 24 HOURS']]);
const UNITS_OF: Partial<Record<RowKey, readonly Unit[]>> = {
  density: units([['G/CM3', 1, 'GRAMS A CUBIC CENTIMETRE: WATER IS 1'], ['EARTHS', 1 / 5.51, 'TIMES THE EARTH\'S DENSITY']]),
  gravity: units([['G', 1, "TIMES THE EARTH'S PULL AT ITS SURFACE"], ['M/S2', 9.81, 'METRES A SECOND, EVERY SECOND']]),
  escape: SPEED_UNITS,
  reach: LENGTH_UNITS,
  distance: LENGTH_UNITS,
  speed: SPEED_UNITS,
  kelvin: HEAT_UNITS,
  warmth: HEAT_UNITS,
  year: units([['YEARS', 1, 'EARTH YEARS'], ['DAYS', 365.25, 'EARTH DAYS']]),
  day: units([['DAYS', 1, 'EARTH DAYS'], ['HOURS', 24, 'HOURS']]),
  spin: units([['TURNS/MIN', 1, 'TURNS A MINUTE AS YOU WATCH']]),
};

const isSun = (b: EditBody): boolean => b.type === 'star' || b.type === 'dwarf';
const isHole = (b: EditBody): boolean => b.type === 'hole';
/** Whether a body is a star, a dwarf or a black hole now: its mass and size are then on a sun's scale. */
const heavy = (b: EditBody): boolean => isSun(b) || isHole(b);
/**
 * BODY EDITOR B6: whether a body was MADE a sun or a hole. Its card then reads in SUNS, else in EARTHS, whatever it is now: a
 * number sent while a drag takes it from one kind to another means the same on both sides of the line.
 */
const sunMade = (b: EditBody): boolean => b.role === 'sun' || (b.made !== undefined && (b.made.type === 'star' || b.made.type === 'dwarf' || b.made.type === 'hole'));
/** Whether its mass is in Suns (`m`) and its size in the Sun's (`r`): a world's are on scales of their own (`earthsPerMassOf`). */
export const plainScale = (b: EditBody): boolean => heavy(b) || sunMade(b);

const SUN_TYPES = [
  { value: 'star', label: 'STAR' },
  { value: 'dwarf', label: 'DWARF' },
  { value: 'gas', label: 'GAS' },
  { value: 'hole', label: 'HOLE' },
] as const;
const WORLD_TYPES = [
  { value: 'rock', label: 'ROCK' },
  { value: 'ice', label: 'ICE' },
  { value: 'gas', label: 'GAS' },
  { value: 'metal', label: 'METAL' },
  { value: 'anomaly', label: 'ANOMALY' },
  { value: 'star', label: 'STAR' },
  { value: 'hole', label: 'HOLE' },
] as const;
const CLASS_OPTIONS = STAR_CLASSES.map((c) => ({ value: c.value, label: c.value }));
/** BODY EDITOR B9: the ORBIT row's one key, and the stretch under which its orbit reads ROUND. */
const ROUND_KEY = [{ value: 'round', label: 'ROUND ORBIT' }, { value: 'stop', label: 'STOP' }] as const;
const RAILS_KEY = [{ value: 'loose', label: 'LET LOOSE' }] as const;
const END_WORLD = [{ value: 'nova', label: 'BLOW UP' }, { value: 'remove', label: 'REMOVE' }] as const;
const END_SUN = [{ value: 'nova', label: 'BLOW UP' }] as const;
/** How fast a sun that blows up throws its worlds out (`powers.ts`'s own nova: 7). */
export const NOVA_KICK = 7;
const ROUND_UNDER = 0.005;
const SWITCH = [
  { value: 'off', label: 'OFF' },
  { value: 'on', label: 'ON' },
] as const;

/** Most moons a planet may have on the card. */
export const MOST_MOONS = 12;

/** A number as the card prints it: about three figures, thousands grouped. */
export function figure(value: number): string {
  if (!Number.isFinite(value)) return '—';
  const size = Math.abs(value);
  if (size >= 1e6) return value.toExponential(2);
  const places = size >= 100 ? 0 : size >= 10 ? 1 : size >= 1 ? 2 : size >= 0.01 ? 3 : 4;
  const text = value.toFixed(places);
  const [whole, part] = text.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return part === undefined ? grouped : `${grouped}.${part}`;
}

const range = (key: RowKey, label: string, tip: string, unit: string, value: number, min: number, max: number, step: number, log = false): Row => ({
  key,
  label,
  tip,
  unit,
  kind: 'range',
  value,
  text: figure(value),
  min,
  max,
  step,
  group: GROUP_OF[key] ?? 'body',
  ...(log ? { log: true } : {}),
});
const worked = (key: RowKey, label: string, tip: string, unit: string, value: number): Row => ({ key, label, tip, unit, kind: 'worked', value, text: figure(value), min: -Infinity, max: Infinity, step: 0, group: GROUP_OF[key] ?? 'body' });
const choice = (key: RowKey, label: string, tip: string, options: readonly { value: string; label: string }[], at: string): Row => {
  const index = Math.max(0, options.findIndex((o) => o.value === at));
  return { key, label, tip, unit: '', kind: 'choice', value: index, text: options[index].label, min: 0, max: options.length - 1, step: 1, options, group: GROUP_OF[key] ?? 'body' };
};

/** The local frame for a body's speed: outward from its parent, forward round it, and up from its reference plane. */
function frameOf(state: EditState, b: EditBody, parent: EditBody): { out: Vec; fwd: Vec; up: Vec } {
  const out = unit(sub(b, parent));
  const n = referenceNormal(state, b);
  let fwd = cross(n, out);
  if (length(fwd) < 1e-9) fwd = cross({ x: 1, y: 0, z: 0 }, out);
  fwd = unit(fwd);
  return { out, fwd, up: cross(out, fwd) };
}

/** Speed (universe units a second), heading and climb (radians) relative to the parent. */
function aimOf(state: EditState, b: EditBody): { speed: number; heading: number; climb: number } | null {
  const parent = find(state, b.parent);
  if (parent === undefined) return null;
  const v = sub(velocityOf(b), velocityOf(parent));
  const speed = length(v);
  if (speed === 0) return { speed, heading: 0, climb: 0 };
  const { out, fwd, up } = frameOf(state, b, parent);
  return { speed, heading: Math.atan2(dot(v, out), dot(v, fwd)), climb: Math.asin(Math.max(-1, Math.min(1, dot(v, up) / speed))) };
}

const DEG = 180 / Math.PI;

/**
 * A world's density as made, in grams a cubic centimetre, by what it is made of (2026-12-12, Luke on PHO-23 I's card: ICE read
 * 9.93, metal's): rock the Earth's, ice Ganymede's and Callisto's, gas Jupiter's, metal iron's.
 */
const DENSITY_OF: Readonly<Record<string, number>> = { rock: 5.51, ice: 1.9, gas: 1.33, metal: 7.9, anomaly: 3 };
const EARTH_DENSITY = 5.51;

/**
 * Earths per mass unit for world `b`. The simulation gives a world a mass in step with its size (`MASS_PER_RADIUS`, the pull
 * its moons' rails are made with), so one scale for all read big worlds light and small ones dense whatever they are made of.
 * Each world's own scale makes it, as made, as dense as its material (`DENSITY_OF`); a mass or size edit then moves its density
 * as before. Fixed by its rail (an added body: as added); a TYPE edit keeps the mass and moves the size so the density is the
 * new material's.
 */
function earthsPerMassOf(state: EditState, b: EditBody): number {
  const made = madeList(state).find((one) => one.id === b.id) ?? b.made ?? b;
  if (!(made.m > 0) || !(made.r > 0)) return UNITS.earthsPerMass;
  const density = DENSITY_OF[made.type] ?? EARTH_DENSITY;
  return ((density / EARTH_DENSITY) * (made.r * UNITS.earthsPerRadius) ** 3) / made.m;
}

// ---------------------------------------------------------------------------------------------------------------------
// BODY EDITOR B6: mass, size and density belong together, and a body's kind comes out of them

const EARTHS_PER_SUN = MASS_IN_EARTHS.SUNS;
const EARTHS_ACROSS_SUN = SIZE_IN_EARTHS["SUN'S"];
/** The Sun's density, grams a cubic centimetre. */
const SUN_DENSITY = 1.41;

/** Body `b`'s mass, size and density as its card shows them: Suns for a body made a sun, Earths for one made a world. */
type Shown = { m: number; r: number; d: number };
function shownOf(state: EditState, b: EditBody): Shown {
  const sun = sunMade(b);
  const m = sun ? b.m : b.m * (heavy(b) ? EARTHS_PER_SUN : earthsPerMassOf(state, b));
  const r = sun ? b.r : b.r * (heavy(b) ? EARTHS_ACROSS_SUN : UNITS.earthsPerRadius);
  return { m, r, d: ((sun ? SUN_DENSITY : EARTH_DENSITY) * m) / r ** 3 };
}
/**
 * ...and the other way: `b` given the mass and size its card shows, on the scale its kind now has. One that comes to what it was
 * but for the rounding of there and back is left to the last bit (a mass that did not change re-fits no rail).
 */
function setShown(state: EditState, b: EditBody, m: number, r: number): void {
  const sun = sunMade(b);
  const mass = sun ? m : m / (heavy(b) ? EARTHS_PER_SUN : earthsPerMassOf(state, b));
  const size = sun ? r : r / (heavy(b) ? EARTHS_ACROSS_SUN : UNITS.earthsPerRadius);
  if (Math.abs(mass - b.m) > 1e-13 * b.m) b.m = mass;
  if (Math.abs(size - b.r) > 1e-13 * b.r) b.r = size;
}
const sunsOf = (state: EditState, b: EditBody): number => shownOf(state, b).m / (sunMade(b) ? 1 : EARTHS_PER_SUN);

/** The masses the universe makes its suns with (`starfieldplus/universe.ts`). */
const RULE = { least: 0.6, most: 3.2 } as const;
/**
 * The universe's own size for a sun of `suns` (0.55 + 0.42 x mass). Under and over the suns it makes, a sun keeps its density
 * instead (the cube root): the rule's line would stop shrinking at 0.55, and take a sun of 1,000 past its whole system.
 */
function ruleSize(suns: number): number {
  const m = Math.min(RULE.most, Math.max(RULE.least, suns));
  return (0.55 + 0.42 * m) * Math.cbrt(suns / m);
}
/** The universe's own heat for a sun of `suns`, before it is held to 0 to 1. */
const ruleHeat = (suns: number): number => (suns - RULE.least) / (RULE.most - RULE.least);
const heatHeld = (heat: number): number => Math.min(1, Math.max(0, heat));

/** Nobody has held a row of `id`, nor set its SIZE or SURFACE. */
const untouched = (state: EditState, id: string): boolean => state.book !== undefined && !state.book.held.has(id) && !state.book.own.has(id);
/** A star that follows its MASS by the universe's own rule: its SIZE, DENSITY and SURFACE all move with it. */
const ruled = (state: EditState, b: EditBody): boolean => b.type === 'star' && untouched(state, b.id);

/**
 * How far a sun's heat stands from the rule's (a sun as made has a little chance in it), kept so that a heat gone past 0 or 1
 * comes back as it was. Worked out afresh when the sky has changed the sun since. A world that lit has no chance in it: 0.
 */
function heatOff(state: EditState, b: EditBody): number {
  const by = ruleHeat(sunsOf(state, b));
  const kept = state.book?.heat.get(b.id);
  if (kept !== undefined && Math.abs(heatHeld(kept + by) - b.heat) < 1e-9) return kept;
  const off = b.heat <= 0 && by < 0 ? 0 : b.heat - by;
  state.book?.heat.set(b.id, off);
  return off;
}

/** From here up a gas world burns: a star. Under it a star goes dark: a gas world. In Suns. */
export const LIGHTS_AT = 0.08;
/**
 * The top of the DENSITY row, grams a cubic centimetre: a world or a star packed to it falls in and is a black hole. The
 * heaviest-packed white dwarf the card can make of a sun as the universe made it is 36, so none gets there by itself.
 */
export const COLLAPSES_AT = 1000;
const LEAST_DENSITY = 0.0001;

/** The least and most MASS and SIZE of body `b`'s rows, in the card's units, whatever is held. */
function endsOf(b: EditBody): { m: [number, number]; r: [number, number] } {
  if (sunMade(b)) return { m: [0.05, 1000], r: [0.04, 20] };
  // (A world's SIZE goes to 60 so that a gas world, its density held, gets past 0.08 suns: 48 EARTHS across there.)
  return heavy(b) ? { m: [0.05, 1000 * EARTHS_PER_SUN], r: [0.05, 20 * EARTHS_ACROSS_SUN] } : { m: [0.05, EARTHS_PER_SUN], r: [0.05, 60] };
}

/**
 * The ends of row `key`: its own, and no further than the row that follows it can go, so what is held never has to give. A row
 * past its end already (a body as the sky has it) is not pulled in.
 */
function reachOfRow(state: EditState, b: EditBody, key: Held): [number, number] {
  const now = shownOf(state, b);
  const ends = endsOf(b);
  const own = { mass: ends.m, radius: ends.r, density: [LEAST_DENSITY, COLLAPSES_AT] as [number, number] }[key];
  const at = { mass: now.m, radius: now.r, density: now.d }[key];
  let [low, high] = own;
  const within = (from: number, to: number): void => {
    low = Math.max(low, from);
    high = Math.min(high, to);
  };
  const held = isHole(b) || (key === 'mass' && ruled(state, b)) ? null : (heldOf(state, b.id) ?? 'density');
  if (key === 'mass' && held === 'density') within(now.m * (ends.r[0] / now.r) ** 3, now.m * (ends.r[1] / now.r) ** 3);
  // (Over the top of DENSITY it collapses, so that end stops nothing.)
  if (key === 'mass' && held === 'radius') within((now.m * LEAST_DENSITY) / now.d, Infinity);
  if (key === 'radius' && held === 'density') within(now.r * Math.cbrt(ends.m[0] / now.m), now.r * Math.cbrt(ends.m[1] / now.m));
  if (key === 'radius' && held === 'mass') within(0, now.r * Math.cbrt(now.d / LEAST_DENSITY));
  if (key === 'density' && held === 'radius') within((now.d * ends.m[0]) / now.m, (now.d * ends.m[1]) / now.m);
  if (key === 'density' && held === 'mass') within(now.d * (now.r / ends.r[1]) ** 3, now.d * (now.r / ends.r[0]) ** 3);
  return [Math.min(low, at), Math.max(high, at)];
}

/** Body `b` made a `to` without gaining or losing mass or (but for a hole) size, on the scale of its new kind. */
function become(state: EditState, b: EditBody, to: BodyType): void {
  const now = shownOf(state, b);
  b.type = to;
  setShown(state, b, now.m, now.r);
  if (to === 'hole') b.r = holeRadiusOf(b.m);
}

/** The kind that comes out of body `b`'s mass and density by itself: a hole and a white dwarf stay what they are. */
function kindFrom(state: EditState, b: EditBody): BodyType {
  if (isHole(b)) return b.type;
  if (shownOf(state, b).d >= COLLAPSES_AT * (1 - 1e-9)) return 'hole';
  const burns = sunsOf(state, b) >= LIGHTS_AT * (1 - 1e-12);
  if (b.type === 'gas' && burns) return 'star';
  if (b.type === 'star' && !burns) {
    // (Rock, ice and metal take no part: one made a STAR by hand is what it was made of again, never a gas giant.)
    const made = madeList(state).find((one) => one.id === b.id) ?? b.made;
    return made === undefined || heavyKind(made.type) || state.book?.lit.has(b.id) === true ? 'gas' : made.type;
  }
  return b.type;
}

/**
 * MASS, SIZE or DENSITY of `b` set to `number`: the one held stays, the third follows, and the kind comes out of the two. A sun
 * nobody has held or sized follows its MASS by the universe's rule. (A gas world's size goes by the same line: under 0.6 suns
 * the rule keeps the density, so over the line and back is where it was.) `stay` (`[ AS MADE ]`): what stays, whatever is held.
 */
function setLinked(state: EditState, b: EditBody, key: Held, number: number, stay?: Held): void {
  const now = shownOf(state, b);
  const fell = isHole(b) && key === 'mass' ? state.book?.fell.get(b.id) : undefined;
  if (fell !== undefined && ((sunMade(b) ? SUN_DENSITY : EARTH_DENSITY) * number) / fell.r ** 3 < COLLAPSES_AT * (1 - 1e-9)) {
    // Back under the line it fell in at, by the MASS that took it over: what it was, in the size it had.
    state.book?.fell.delete(b.id);
    b.type = fell.type;
    setShown(state, b, number, fell.r);
    const kind = kindFrom(state, b);
    if (kind !== b.type) become(state, b, kind);
    return;
  }
  if (isHole(b)) {
    setShown(state, b, key === 'mass' ? number : now.m, key === 'radius' ? number : now.r);
    if (key === 'mass') b.r = holeRadiusOf(b.m);
    return;
  }
  const byRule = stay === undefined && key === 'mass' && untouched(state, b.id) && (b.type === 'star' || b.type === 'gas');
  const off = byRule ? heatOff(state, b) : 0;
  const was = b.type;
  const suns = sunsOf(state, b);
  // (A gas world's too: that SIZE may light it.)
  if (stay === undefined && key === 'radius' && (b.type === 'star' || b.type === 'gas') && untouched(state, b.id)) state.book?.own.add(b.id);
  const held = stay ?? heldOf(state, b.id) ?? 'density';
  let { m, r } = now;
  if (key === 'mass') {
    m = number;
    if (byRule) r = Math.min(Math.max(endsOf(b).r[1], now.r), now.r * (ruleSize((suns * m) / now.m) / ruleSize(suns)));
    else if (held === 'density') r = now.r * Math.cbrt(m / now.m);
  } else if (key === 'radius') {
    r = number;
    if (held === 'density') m = now.m * (r / now.r) ** 3;
  } else if (held === 'mass') r = now.r * Math.cbrt(now.d / number);
  else m = (now.m * number) / now.d;
  setShown(state, b, m, r);
  const kind = kindFrom(state, b);
  if (kind !== b.type) {
    state.book?.forced.delete(b.id);
    if (kind === 'hole') state.book?.fell.set(b.id, { type: b.type, r });
    if (kind === 'star') state.book?.lit.add(b.id);
    become(state, b, kind);
  }
  if (byRule && (was === 'star' || b.type === 'star')) b.heat = heatHeld(off + ruleHeat(sunsOf(state, b)));
}

/** Row `key` of body `id` set by hand. */
function byHand(state: EditState, id: string, key: HandRow): void {
  const hand = state.book?.hand;
  hand?.set(id, (hand.get(id) ?? new Set()).add(key));
}

const LINKED: ReadonlySet<RowKey> = new Set<RowKey>(['mass', 'radius', 'density']);
const FELL_IN = 'IT FELL IN: LESS MASS, OR [ AS MADE ] ON TYPE, BRINGS IT BACK';
const HELD_WHY = 'HELD: HOLD ANOTHER ROW TO CHANGE THIS ONE';
const LINKS: Readonly<Record<Held | 'rule', string>> = {
  rule: 'SIZE, DENSITY AND SURFACE FOLLOW MASS TILL YOU HOLD OR SET ONE',
  density: 'DENSITY IS HELD: MASS AND SIZE MOVE TOGETHER',
  radius: 'SIZE IS HELD: MASS AND DENSITY MOVE TOGETHER',
  mass: 'MASS IS HELD: A SMALLER BODY IS A DENSER ONE',
};

/** BODY EDITOR B8, `[ COPY ]`: what a body is (in Earths, whatever its card reads in), not where it is or how it goes round. */
export type Copied = { name: string; type: BodyType; earths: number; across: number; heat: number; spin: number; axis: number; air: number; rings: boolean };
export function copyOf(state: EditState, id: string): Copied | null {
  const b = find(state, id);
  if (b === undefined) return null;
  const now = shownOf(state, b);
  const sun = sunMade(b);
  return { name: b.name, type: b.type, earths: now.m * (sun ? EARTHS_PER_SUN : 1), across: now.r * (sun ? EARTHS_ACROSS_SUN : 1), heat: b.heat, spin: b.spin, axis: b.axis, air: b.air, rings: b.rings };
}
/** Whether body `id` can be made what was copied: its TYPE row has that kind (a sun can't be made of rock). */
export const canPaste = (state: EditState, id: string, from: Copied): boolean => rowsOf(state, id).find((r) => r.key === 'type')?.options?.some((o) => o.value === from.type) === true;
/** `[ PASTE ]`: body `id` made what was copied, by its own rows, one after another; it stays where it is, moving as it did. A row it hasn't got is left out. */
export function pasteOn(state: EditState, id: string, from: Copied): EditState {
  if (!canPaste(state, id, from)) return state;
  let now = state;
  const row = (key: RowKey): Row | undefined => rowsOf(now, id).find((r) => r.key === key);
  const set = (key: RowKey, value: number | string | boolean): void => {
    now = edit(now, id, key, value);
  };
  const sun = sunMade(find(state, id) as EditBody);
  const [mass, size] = [from.earths / (sun ? EARTHS_PER_SUN : 1), from.across / (sun ? EARTHS_ACROSS_SUN : 1)];
  if (find(now, id)?.type !== from.type) set('type', from.type);
  // (First as heavy as it, as dense as it was, then as big: never so dense on the way that it falls in. More than once, for a row goes no further than the one that follows it.)
  for (let n = 0; n < 4 && (differs(row('mass')?.value ?? mass, mass) || (from.type !== 'hole' && differs(row('radius')?.value ?? size, size))); n += 1) {
    set('hold', 'density');
    set('mass', mass);
    if (from.type === 'hole') continue;
    set('hold', 'mass');
    set('radius', size);
  }
  set('hold', 'density');
  if (row('kelvin') !== undefined) set('kelvin', kelvinOf(from.heat));
  if (row('spin') !== undefined && differs(find(now, id)?.spin ?? from.spin, from.spin)) set('spin', (from.spin * 60) / (2 * Math.PI));
  if (row('axis') !== undefined && differs(find(now, id)?.axis ?? from.axis, from.axis)) set('axis', from.axis * DEG);
  if (row('air') !== undefined) set('air', from.air * 100);
  if (row('rings') !== undefined) set('rings', from.rings);
  return soiled(now);
}

/** Every row the card shows for body `id`, in real units. Empty when there is no such body. */
export function rowsOf(state: EditState, id: string): Row[] {
  const b = find(state, id);
  if (b === undefined) return [];
  const rows: Row[] = [];
  const big = heavy(b);
  const now = shownOf(state, b);
  const sun = sunMade(b);
  rows.push(
    sun
      ? choice('type', 'TYPE', 'WHAT IT IS: A BURNING STAR, A DEAD WHITE DWARF, A DARK BALL OF GAS, OR A BLACK HOLE THAT SWALLOWS', SUN_TYPES, b.type)
      : choice('type', 'TYPE', 'WHAT IT IS MADE OF; A STAR BURNS, A BLACK HOLE SWALLOWS WHAT COMES NEAR', WORLD_TYPES, b.type),
  );
  const [leastM, mostM] = reachOfRow(state, b, 'mass');
  const [leastR, mostR] = reachOfRow(state, b, 'radius');
  const pulls = isHole(b) ? 'HOW HARD IT PULLS; IT ONLY GROWS AS IT SWALLOWS' : big ? 'HOW HARD IT PULLS: HEAVIER, ITS PLANETS GO ROUND FASTER' : 'HOW HARD IT HOLDS ITS MOONS; A GAS WORLD OF 0.08 SUNS BURNS';
  rows.push(range('mass', 'MASS', pulls, sun ? 'SUNS' : 'EARTHS', now.m, leastM, mostM, 0.05, true));
  rows.push(range('radius', 'SIZE', isHole(b) ? 'HOW BIG ITS BLACK DISC IS' : 'HOW BIG IT IS ACROSS', sun ? "SUN'S" : 'EARTHS', now.r, leastR, mostR, sun ? 0.05 : 0.1, true));
  if (!isHole(b)) {
    // Grams a cubic centimetre (the Sun's is 1.41, the Earth's 5.51).
    const [leastD, mostD] = reachOfRow(state, b, 'density');
    rows.push(range('density', 'DENSITY', 'HOW TIGHTLY IT IS PACKED; AT 1,000 IT FALLS IN AND IS A BLACK HOLE', 'G/CM3', now.d, leastD, mostD, 0.05, true));
    // In Earths: the pull at its surface, and the speed that leaves it for good.
    const earths = now.m * (sun ? EARTHS_PER_SUN : 1);
    const across = now.r * (sun ? EARTHS_ACROSS_SUN : 1);
    rows.push(worked('gravity', 'GRAVITY', 'WORKED OUT: HOW HARD IT PULLS YOU DOWN, STANDING ON IT', 'G', earths / across ** 2));
    rows.push(worked('escape', 'ESCAPE', 'WORKED OUT: HOW FAST YOU MUST GO TO LEAVE IT FOR GOOD', 'KM/S', 11.19 * Math.sqrt(earths / across)));
  }
  if (isHole(b)) rows.push(worked('reach', 'REACH', 'ANYTHING CLOSER THAN THIS IS SWALLOWED', 'AU', b.r * HOLE_REACH * UNITS.auPerUnit));
  if (isSun(b)) {
    const kelvin = kelvinOf(b.heat);
    rows.push(range('kelvin', 'SURFACE', 'HOW HOT IT BURNS: COOL RED TO HOT BLUE', 'K', kelvin, 3200, 14080, 10));
    rows.push(choice('class', 'CLASS', 'ITS STAR CLASS BY HEAT, HOTTEST B TO COOLEST M', CLASS_OPTIONS, classOfKelvin(kelvin)));
    rows.push(worked('brightness', 'BRIGHTNESS', 'WORKED OUT FROM ITS SIZE AND HEAT', 'SUNS', b.r ** 2 * (kelvin / SUN_KELVIN) ** 4));
  } else if (!isHole(b)) {
    rows.push(worked('warmth', 'SURFACE', 'WORKED OUT FROM ITS SUNS AND HOW FAR IT IS', 'K', warmthOf(state, b)));
  }
  if (b.role === 'planet' || b.role === 'moon' || (b.role === 'added' && !big)) {
    rows.push(range('spin', 'SPIN', ONE_TIME.on ? 'HOW OFTEN IT TURNS IN 24 HOURS (UNDER 0: BACKWARDS)' : 'HOW FAST IT TURNS AS YOU WATCH, AT TIME 1 (UNDER 0: BACKWARDS)', 'TURNS A MINUTE', (b.spin * 60) / (2 * Math.PI), -120, 120, 0.1));
    // Its day by the same clock as its YEAR (about 11.3 seconds a year at TIME 1), so the two read together. (ONE TIME: a second of turning stands for `DAY_SCALE`, a second of its rail for `YEAR_SCALE`, which is the same 11.3 seconds a year.)
    if (b.spin !== 0) rows.push(worked('day', 'DAY', 'WORKED OUT: ONCE ROUND ITS OWN AXIS, BY THE CLOCK ITS YEAR IS COUNTED IN', 'EARTH DAYS', ((2 * Math.PI) / Math.abs(b.spin)) * (ONE_TIME.on ? DAY_SCALE / 86_400 : UNITS.yearsPerSecond * 365.25)));
    rows.push(range('axis', 'AXIS', 'HOW FAR ITS AXIS LEANS', 'DEG', b.axis * DEG, -90, 90, 1));
  }
  const aim = aimOf(state, b);
  if (aim !== null) {
    rows.push(range('speed', 'SPEED', 'HOW FAST IT GOES ROUND: FASTER SWINGS IT WIDER', 'KM/S', aim.speed * UNITS.kmsPerSpeed, 0, 400, 0.5));
    rows.push(range('heading', 'HEADING', 'ITS AIM: 0 GOES ROUND, 90 STRAIGHT OUT', 'DEG', aim.heading * DEG, -180, 180, 1));
    rows.push(range('climb', 'CLIMB', 'ITS AIM UP OR DOWN OUT OF THE PLANE', 'DEG', aim.climb * DEG, -90, 90, 1));
  }
  const el = elementsOf(state, b);
  if (el !== null) {
    const closed = el.e < 1 && el.a < Infinity;
    rows.push(range('distance', 'DISTANCE', 'HOW FAR OUT IT GOES ROUND (HALF ITS LONG AXIS)', 'AU', closed ? el.a * UNITS.auPerUnit : length(sub(b, find(state, b.parent) as EditBody)) * UNITS.auPerUnit, 0.05, 40, 0.01, true));
    rows.push(range('stretch', 'STRETCH', 'HOW STRETCHED ITS ORBIT IS: 0 A CIRCLE', '', closed ? el.e : 0.95, 0, 0.95, 0.01));
    rows.push(range('tilt', 'TILT', b.role === 'moon' ? "HOW FAR ITS ORBIT LEANS FROM ITS PLANET'S" : 'HOW FAR ITS ORBIT LEANS FROM ITS SYSTEM', 'DEG', tiltOf(state, b, el) * DEG, 0, 180, 1));
    rows.push(worked('year', b.role === 'moon' ? 'MONTH' : 'YEAR', 'WORKED OUT: ONCE ROUND; — WHEN IT IS LEAVING', 'YEARS', yearOf(state, b) * UNITS.yearsPerSecond));
    // BODY EDITOR B9: `[ ROUND ORBIT ]`, Universe Sandbox's Auto Orbit: a circle from where it stands now.
    const text = !closed ? 'LEAVING' : el.e < ROUND_UNDER ? 'ROUND' : 'STRETCHED';
    rows.push({ key: 'round', label: 'ORBIT', tip: 'A CIRCLE FROM WHERE IT IS, OR NO ORBIT AT ALL', unit: '', kind: 'key', value: 0, text, min: 0, max: 0, step: 0, options: ROUND_KEY, group: 'motion' });
    if (!b.loose) rows.push({ key: 'rails', label: 'ITS RAILS', tip: 'ON ITS RAILS IT KEEPS TO ITS ORBIT', unit: '', kind: 'key', value: 0, text: 'ON', min: 0, max: 0, step: 0, options: RAILS_KEY, group: 'motion' });
  }
  const hosts = hostsOf(state, b);
  if (hosts.length > 1) rows.push(choice('circles', 'GOES ROUND', 'ITS SUN, OR A HEAVIER WORLD THAT CAN HOLD IT', hosts, b.parent as string));
  const world = b.role === 'planet' || b.role === 'moon';
  const asMade = madeList(state).find((r) => r.id === b.id);
  if (world && !big && (b.air > 0 || asMade?.air)) rows.push(range('air', 'AIR', 'HOW THICK ITS AIR IS, AS A SHARE OF ITS SIZE', '%', b.air * 100, 0, 20, 0.1));
  if (b.role === 'planet' && !big && (b.rings || b.type === 'gas' || asMade?.rings)) rows.push({ ...choice('rings', 'RINGS', 'A RING ROUND IT', SWITCH, b.rings ? 'on' : 'off'), kind: 'switch' });
  if (b.role === 'planet') {
    const moons = state.bodies.filter((m) => m.parent === b.id && m.role === 'moon').length;
    rows.push({ key: 'moons', label: 'MOONS', tip: 'ADD ONE FURTHER OUT, OR TAKE AWAY THE OUTERMOST', unit: '', kind: 'count', value: moons, text: String(moons), min: 0, max: MOST_MOONS, step: 1, group: 'surface' });
  }
  // BODY EDITOR B9: the end of it. (A sun is not taken away: its worlds would have nothing to go round and no card to say so.)
  if (world || (b.role === 'sun' && b.type === 'star')) rows.push({ key: 'end', label: 'ENDS', tip: world ? 'IT IS GONE, AND ITS MOONS WITH IT' : 'IT THROWS ITS WORLDS OUT AND LEAVES A WHITE DWARF', unit: '', kind: 'key', value: 0, text: '', min: 0, max: 0, step: 0, options: world ? END_WORLD : END_SUN, group: 'body' });
  return dress(state, b, rows);
}

/** BODY EDITOR B5: each row's units, what holds and follows, and whether it is as the universe made it. */
function dress(state: EditState, b: EditBody, rows: Row[]): Row[] {
  const sun = sunMade(b);
  const held = heldOf(state, b.id);
  const linked = !isHole(b) && state.book !== undefined;
  const rule = ruled(state, b);
  const made = madeOf(state, b);
  const massOff = made !== undefined && differs(shownOf(state, b).m, shownOf(state, made).m);
  for (const row of rows) {
    if (row.key === 'mass') row.units = sun ? named(MASS_IN_EARTHS, MASS_WHAT, 'SUNS') : named(MASS_IN_EARTHS, MASS_WHAT, 'EARTHS');
    else if (row.key === 'radius') row.units = sun ? named(SIZE_IN_EARTHS, SIZE_WHAT, "SUN'S") : named(SIZE_IN_EARTHS, SIZE_WHAT, 'EARTHS');
    else if (UNITS_OF[row.key]) row.units = row.key === 'spin' && ONE_TIME.on ? SPIN_A_DAY : UNITS_OF[row.key];
    if (linked && LINKED.has(row.key)) {
      row.held = !rule && held === row.key;
      if (row.held) row.locked = HELD_WHY;
    }
    if (rule && (row.key === 'radius' || row.key === 'density' || row.key === 'kelvin' || row.key === 'class')) {
      row.follows = 'mass';
      if (row.key === 'density') row.locked = 'FOLLOWS MASS: HOLD A ROW, OR SET SIZE OR SURFACE, AND IT STOPS';
    }
    if (isHole(b) && row.key === 'radius') row.follows = 'mass';
    if (made === undefined || !changedFrom(state, b, made, row)) continue;
    row.changed = true;
    // (What follows MASS comes home with it; MASS at home already, it has a key of its own.)
    if (row.locked === undefined && !(rule && row.follows === 'mass' && massOff) && canPutBack(state, b, made, row)) row.asMade = true;
  }
  return rows;
}

/** Which of MASS, SIZE and DENSITY of body `id` stays as it is; null: none, a sun that follows its MASS by the universe's rule. */
export function heldOf(state: EditState, id: string): Held | null {
  const held = state.book?.held.get(id);
  if (held !== undefined) return held;
  const b = find(state, id);
  return b !== undefined && ruled(state, b) ? null : 'density';
}

/** Two numbers apart by more than a rounding. */
const differs = (a: number, b: number): boolean => Math.abs(a - b) > 1e-6 * Math.max(Math.abs(a), Math.abs(b)) + 1e-9;

/** The way an orbit's plane faces. */
const facing = (p: Vec, q: Vec): Vec => unit(cross(p, q));
const orbitFacing = (o: Orbit): Vec => facing({ x: o.px, y: o.py, z: o.pz }, { x: o.qx, y: o.qy, z: o.qz });

/** Whether row `row` of body `b` reads otherwise than the universe made it (a motion row by its orbit, not the moment). */
function changedFrom(state: EditState, b: EditBody, made: EditBody, row: Row): boolean {
  switch (row.key) {
    case 'mass':
      return differs(shownOf(state, b).m, shownOf(state, made).m);
    case 'radius':
      return differs(shownOf(state, b).r, shownOf(state, made).r);
    case 'density':
      return differs(shownOf(state, b).d, shownOf(state, made).d);
    case 'gravity':
    case 'escape': {
      const [is, was] = [shownOf(state, b), shownOf(state, made)];
      const by = row.key === 'gravity' ? 2 : 1;
      return differs(is.m / is.r ** by, was.m / was.r ** by);
    }
    case 'kelvin':
    case 'class':
      return differs(b.heat, made.heat);
    case 'brightness':
      return b.type !== made.type || differs(b.r ** 2 * kelvinOf(b.heat) ** 4, made.r ** 2 * kelvinOf(made.heat) ** 4);
    case 'type':
      return b.type !== made.type;
    case 'spin':
    case 'day':
      return differs(b.spin, made.spin);
    case 'axis':
      return differs(b.axis, made.axis);
    case 'air':
      return differs(b.air, made.air);
    case 'rings':
      return b.rings !== made.rings;
    case 'circles':
      return b.parent !== made.parent;
    case 'moons':
      return row.value !== madeList(state).filter((m) => m.parent === b.id).length;
    case 'speed':
    case 'heading':
    case 'climb':
    case 'distance':
    case 'stretch':
    case 'tilt':
    case 'year': {
      const o = made.orbit;
      const el = elementsOf(state, b);
      if (o === null || el === null) return false;
      if (b.parent !== made.parent) return true;
      if (!(el.a < Infinity) || el.e >= 1) return true;
      const tipped = differs(1, dot(facing(el.p, el.q), orbitFacing(o)));
      const size = differs(el.a, o.a);
      const shape = Math.abs(el.e - o.e) > 1e-6;
      if (row.key === 'distance') return size;
      if (row.key === 'stretch' || row.key === 'heading') return shape;
      if (row.key === 'tilt' || row.key === 'climb') return tipped;
      if (row.key === 'speed') return size || shape;
      return differs(el.mu / el.a ** 3, o.n * o.n);
    }
    default:
      return false;
  }
}

/** Whether `[ AS MADE ]` can put a changed row back: nothing worked out, and no speed or aim once loose. */
function canPutBack(state: EditState, b: EditBody, made: EditBody, row: Row): boolean {
  if (row.kind === 'worked' || row.kind === 'count') return false;
  // (Round another world its own orbit is no measure: GOES ROUND puts all of it back.)
  if (b.parent !== made.parent && row.key !== 'circles' && GROUP_OF[row.key] === 'motion' && row.key !== 'spin' && row.key !== 'axis') return false;
  if (row.key === 'speed' || row.key === 'heading' || row.key === 'climb') return !b.loose && b.orbit !== null && made.orbit !== null;
  return true;
}

/** A planet's TYPE as its ground's maker has it (`bodies.ts`: ice is rock there). */
const GROUND_FROM: Partial<Record<BodyType, 'rocky' | 'gas' | 'metal' | 'anomaly'>> = { rock: 'rocky', ice: 'rocky', gas: 'gas', metal: 'metal', anomaly: 'anomaly' };
/**
 * BODY EDITOR B6 KINDS: what planet `b`'s ground is, by the very rule its ground is made with (`terrain/planet.ts`'s `kindOf`: its
 * kind, its air, the light that reaches it, and a roll of its own); undefined for a sun, a moon or a body added.
 */
export function groundOf(b: EditBody): WorldKind | undefined {
  return groundFacts(b)?.kind;
}
/** ...and (CLIMATE FIRST) with it the climate it comes of, where there is one. */
function groundFacts(b: EditBody): ReturnType<typeof firstFacts> | undefined {
  const kind = GROUND_FROM[b.type];
  if (b.soil === undefined || kind === undefined) return undefined;
  const { starDistance, heat, locked } = b.soil;
  return firstFacts({ id: b.id, kind, radius: b.r, air: b.air, spin: b.spin, axis: b.axis, starDistance, locked }, { heat });
}
/** The card's words for a ground. */
const GROUND_WORDS: Partial<Record<WorldKind, string>> = { temperate: 'TEMPERATE WORLD', ocean: 'OCEAN WORLD', desert: 'DESERT WORLD', ice: 'ICE WORLD', volcanic: 'VOLCANIC WORLD', metal: 'METAL WORLD', airless: 'AIRLESS WORLD', drowned: 'DROWNED WORLD', salt: 'SALT WORLD', shattered: 'SHATTERED WORLD', eye: 'EYE WORLD' };

const TYPE_WORDS: Record<BodyType, string> = { star: 'STAR', dwarf: 'WHITE DWARF', hole: 'BLACK HOLE', rock: 'ROCKY', ice: 'ICE', gas: 'GAS GIANT', metal: 'METAL WORLD', anomaly: 'ANOMALY' };

/** What a body is, in the card's line: a sun and its class, a planet's ground, or what it is made of. */
function whatItIs(b: EditBody): string {
  if (isSun(b)) return `${TYPE_WORDS[b.type]} ${classOfKelvin(kelvinOf(b.heat))}`;
  const ground = groundOf(b);
  // (An EYE world set turning: its eye is closed for good, whatever its numbers are put back to.)
  if (ground === 'eye' && b.eye !== true) return TYPE_WORDS[b.type];
  // (A world of two things is called by both.)
  const first = groundFacts(b)?.first;
  return (first === undefined ? null : mixedWords(first)) ?? (ground === undefined ? undefined : GROUND_WORDS[ground]) ?? TYPE_WORDS[b.type];
}

/**
 * The card for body `id`: its name, one line saying what it is, and its rows. A body that had a card and is no longer there
 * (swallowed, merged) reads GONE, so the card does not just vanish (BODY EDITOR B5). Null when there is no such body.
 */
export function cardOf(state: EditState, id: string): Card | null {
  const b = find(state, id);
  if (b === undefined) {
    const name = state.book === undefined ? undefined : carded.get(state.book)?.get(id);
    return name === undefined ? null : { id, name, line: 'GONE · SWALLOWED OR MERGED', loose: true, rows: [], gone: true, ...(state.system < 0 ? { lone: true } : {}) };
  }
  if (state.book !== undefined) {
    let names = carded.get(state.book);
    if (names === undefined) carded.set(state.book, (names = new Map()));
    names.set(id, b.name);
  }
  const parts = [whatItIs(b)];
  // (ROCK or ICE pressed by hand changes its stuff, never its ground: said, so the key is seen to have done something.)
  if ((b.type === 'rock' || b.type === 'ice') && b.role === 'planet' && b.type !== madeOf(state, b)?.type) parts.push(`MADE OF ${b.type === 'ice' ? 'ICE' : 'ROCK'}`);
  if (b.role === 'moon') parts.push('MOON');
  const moons = state.bodies.filter((m) => m.parent === b.id && m.role === 'moon').length;
  if (b.role === 'planet') parts.push(`${moons} ${moons === 1 ? 'MOON' : 'MOONS'}`);
  if (b.role === 'added') parts.push('ADDED');
  parts.push(b.loose ? 'LOOSE' : b.parent === null ? 'STILL' : 'ON RAILS');
  const host = b.role === 'planet' ? find(state, b.parent) : undefined;
  if (host?.role === 'planet') parts.push(`ROUND ${shortName(state, host)}`);
  return { id: b.id, name: b.name, line: parts.join(' · '), loose: b.loose, rows: rowsOf(state, id), ...(state.book === undefined ? {} : isHole(b) ? (state.book.fell.has(id) ? { link: FELL_IN } : {}) : { link: LINKS[heldOf(state, id) ?? 'rule'] }) };
}

// ---------------------------------------------------------------------------------------------------------------------
// Edits

const clamp = (value: number, row: Row): number => Math.min(row.max, Math.max(row.min, value));

/** A copy of the state's bodies, each its own object (the state handed in is never changed). */
const copyBodies = (state: EditState): EditBody[] => state.bodies.map((b) => ({ ...b }));

/** Takes a body off its rails where it is now, moving as it was. */
function loosen(b: EditBody): void {
  b.loose = true;
  b.orbit = null;
}

/** BODY EDITOR B1: the rows that change only how a body looks. */
const LOOKS: ReadonlySet<RowKey> = new Set<RowKey>(['kelvin', 'class', 'spin', 'axis', 'air', 'rings']);

/**
 * BODY EDITOR B1 (OMEGA-STRUCTURE's BODY-EDITOR.md, "LOOK EDITS STAY ON THE RAILS"): whether row `key` set to `value` only
 * changes how body `b` looks (its heat, air, rings, spin, axis, or a world's TYPE other than a black hole or a star), so the body
 * keeps its rails (the sky sets it in place: `starfieldplus/edits.ts`). Its mass, its motion, a sun's TYPE and a world made a
 * black hole set it loose.
 */
export const isLookEdit = (b: EditBody, key: RowKey, value: number | string | boolean): boolean => LOOKS.has(key) || (key === 'type' && !plainScale(b) && value !== 'hole' && value !== 'star');

/** Everything going round `id` leaves its rails (they were made for the mass it had). */
function loosenChildren(bodies: EditBody[], id: string): void {
  for (const c of bodies) if (c.parent === id && !c.loose) loosen(c);
}

/** BODY EDITOR B2: the rows that re-fit a body's rail (or its children's) instead of setting it loose. */
const RAILS: ReadonlySet<RowKey> = new Set<RowKey>(['mass', 'radius', 'density', 'speed', 'heading', 'climb', 'distance', 'stretch', 'tilt', 'round']);

/**
 * BODY EDITOR B2: whether row `key` of body `b` keeps the rails (re-fitted, `refit`): a body still on its rails, of a system with
 * one sun (a twin's second sun has no rail; a world's own MASS, SIZE and DENSITY only touch its moons' rails, there too), a sun or world (not a black hole). The rest set it loose, as before.
 */
const keepsRails = (state: EditState, b: EditBody, key: RowKey): boolean =>
  RAILS.has(key) && !b.loose && !isHole(b) && b.role !== 'added' && ((LINKED.has(key) && b.role !== 'sun') || state.rails.filter((r) => r.role === 'sun').length === 1);

/** BODY EDITOR B2: body `b` given the rail it makes now round `parent` (weighing `mass`), or set loose when it can make none. */
function refitOrLoosen(b: EditBody, parent: EditBody, mass: number, time: number): void {
  const orbit = refit(b, parent, mass, time);
  if (orbit === null) loosen(b);
  else {
    b.orbit = orbit;
    b.held = mass;
  }
}

/** BODY EDITOR B2: everything still on its rails round `parent` re-fitted to its mass now (each keeps its place and speed). */
function refitChildren(bodies: EditBody[], parent: EditBody, time: number): void {
  for (const c of bodies) if (c.parent === parent.id && !c.loose) refitOrLoosen(c, parent, parent.m, time);
}

/* BODY EDITOR B9, GOES ROUND. Two deep and no deeper: a world that goes round another has none going round it but its moons. */

/** How far out a world's own reach: the farthest point of its farthest moon's orbit, or its rings' edge. */
function reachesTo(state: EditState, b: EditBody): number {
  const out = (m: EditBody): number => Math.max(length(sub(m, b)), !m.loose && m.orbit !== null ? m.orbit.a * (1 + m.orbit.e) : 0) + m.r;
  return state.bodies.reduce((far, m) => (m.parent === b.id && m.role === 'moon' ? Math.max(far, out(m)) : far), b.r * 2.2);
}
/** How far from `host` world `b` is set to go round it: clear of the moons and rings of both. */
const standOff = (state: EditState, b: EditBody, host: EditBody): number => 1.2 * (reachesTo(state, host) + reachesTo(state, b));
/** The share of the space round a world where it outpulls its sun (its Hill radius) that what goes round it the way it goes itself can keep to for good. */
const KEEPS = 0.49; /* REAL D17 */
/** How many times as heavy a world has to be to hold another: nearer alike, neither goes round the other. */
const HEAVIER = 2;
/** How many heavier worlds are offered. */
const MOST_HOSTS = 4;
const shortName = (state: EditState, b: EditBody): string => b.name.replace(state.name, '').trim() || b.name;

/** What world `b` can go round: its sun, and the heaviest worlds that can hold it there against that sun. Empty: it has no such row (a sun, a moon, a world that is one's host itself). */
function hostsOf(state: EditState, b: EditBody): { value: string; label: string }[] {
  const suns = state.bodies.filter((one) => one.role === 'sun');
  const sun = suns[0];
  if (b.role !== 'planet' || heavy(b) || suns.length !== 1 || sun === undefined || state.bodies.some((one) => one.parent === b.id && one.role === 'planet')) return [];
  const holds = (host: EditBody): boolean => {
    if (host.id === b.parent) return true;
    if (host.role !== 'planet' || host.id === b.id || heavy(host) || host.parent !== sun.id || !(host.m >= HEAVIER * b.m)) return false;
    const el = elementsOf(state, host);
    return el !== null && el.e < 1 && el.a < Infinity && standOff(state, b, host) < KEEPS * el.a * (1 - el.e) * Math.cbrt(host.m / (3 * sun.m));
  };
  const worlds = state.bodies.filter((host) => host.role === 'planet' && holds(host)).sort((one, two) => Number(two.id === b.parent) - Number(one.id === b.parent) || two.m - one.m).slice(0, MOST_HOSTS);
  return [{ value: sun.id, label: 'ITS SUN' }, ...worlds.sort((one, two) => state.bodies.indexOf(one) - state.bodies.indexOf(two)).map((host) => ({ value: host.id, label: shortName(state, host) }))];
}

/** Body `b` of `state` (its bodies its own copies) set going round `to`, its moons with it: round a world on a circle in that one's plane, on the side it stands on; round its sun again, on the orbit it was made with. Null: it can't. */
function goRound(state: EditState, b: EditBody, to: string): EditState | null {
  const host = state.bodies.find((one) => one.id === to);
  if (host === undefined || b.parent === to) return null;
  const was = { ...b };
  if (host.role === 'sun') {
    const made = madeOf(state, b);
    if (made === undefined || made.orbit === null) return null;
    Object.assign(b, { parent: to, loose: false }, madeRail(state, made, host));
  } else {
    const away = standOff(state, b, host);
    const el = elementsOf(state, host);
    if (el === null) return null;
    const up = facing(el.p, el.q);
    const from = sub(b, host);
    const flat = sub(from, scale(up, dot(from, up)));
    const out = length(flat) > 1e-9 ? unit(flat) : el.p;
    const go = scale(cross(up, out), Math.sqrt((G * host.m) / away));
    Object.assign(b, { parent: to, loose: false, x: host.x + out.x * away, y: host.y + out.y * away, z: host.z + out.z * away, vx: host.vx + go.x, vy: host.vy + go.y, vz: host.vz + go.z });
    refitOrLoosen(b, host, host.m, state.time);
  }
  // (Those on their rails are put where these have them; a loose moon keeps its place beside it.)
  placeAll(state.bodies as EditBody[], state.time);
  for (const m of state.bodies as EditBody[]) if (m.parent === b.id && m.loose) Object.assign(m, { x: m.x + b.x - was.x, y: m.y + b.y - was.y, z: m.z + b.z - was.z, vx: m.vx + b.vx - was.vx, vy: m.vy + b.vy - was.vy, vz: m.vz + b.vz - was.vz });
  return state;
}

/** `[ LET LOOSE ]` (BODY EDITOR B2's fifth reason; its key comes with B9): body `id` off its rails, where it is, moving as it was. */
export function letLoose(state: EditState, id: string): EditState {
  const bodies = copyBodies(state);
  const b = bodies.find((one) => one.id === id);
  if (b === undefined || b.loose || b.orbit === null) return state;
  loosen(b);
  return { ...state, bodies };
}

/**
 * Sets row `key` of body `id` to `value` (in the row's shown unit; a choice by its word, a switch true/false, the moons by
 * their count) and returns the new state with the body loose (a look edit, `isLookEdit`: still on its rails; BODY EDITOR B2, a
 * mass or motion edit of a body on its rails, `keepsRails`: its rail, or its children's, re-fitted, loose only where no rail
 * fits). The value is held inside the row's range. Unknown body or a
 * row the body doesn't have: the state comes back as it was.
 */
export function applyEdit(state: EditState, id: string, key: RowKey, value: number | string | boolean): EditState {
  return soiled(edit(state, id, key, value));
}

/** ...with what each planet's ground is made from as the edit left it: on its rails, how far out it now goes and its sun's heat now; off them its ground stays. */
function soiled(state: EditState): EditState {
  const sun = state.bodies.find((b) => b.role === 'sun');
  if (sun === undefined || !state.bodies.some((b) => soilOf(b, sun) !== b.soil)) return state;
  return { ...state, bodies: state.bodies.map((b) => (soilOf(b, sun) === b.soil ? b : { ...b, soil: soilOf(b, sun) })) };
}
function soilOf(b: EditBody, sun: EditBody): EditBody['soil'] {
  // (Round another world it stands as far from the sun as that one does, not as from that one.)
  if (b.soil === undefined || b.loose || b.orbit === null || b.parent !== sun.id || sun.loose || (b.soil.starDistance === b.orbit.a && b.soil.heat === sun.heat)) return b.soil;
  return { ...b.soil, starDistance: b.orbit.a, heat: sun.heat };
}

function edit(state: EditState, id: string, key: RowKey, value: number | string | boolean): EditState {
  if (key === 'hold') {
    // BODY EDITOR B5: nothing about a body changes, only what its next edit leaves alone (a new state, so it is shown).
    if ((value !== 'mass' && value !== 'radius' && value !== 'density') || state.book === undefined || heldOf(state, id) === value || !rowsOf(state, id).some((r) => r.held !== undefined)) return state;
    state.book.held.set(id, value);
    return { ...state };
  }
  const row = rowsOf(state, id).find((r) => r.key === key);
  if (row === undefined || row.kind === 'worked' || row.locked !== undefined) return state;
  if (value === AS_MADE) return putBack(state, id, row);
  // A word the row doesn't have, or a number that isn't one, changes nothing (it would set the body to garbage or NaN).
  if (row.kind === 'choice' && !(row.options ?? []).some((o) => o.value === value)) return state;
  if (row.kind === 'switch' && typeof value !== 'boolean' && value !== 'on' && value !== 'off' && value !== 1 && value !== 0) return state;
  if (row.kind === 'key' && value !== true && !(row.options ?? []).some((o) => o.value === value)) return state;
  if ((row.kind === 'range' || row.kind === 'count') && (typeof value !== 'number' || Number.isNaN(value))) return state;
  const bodies = copyBodies(state);
  const next: EditState = { ...state, bodies };
  const b = bodies.find((one) => one.id === id) as EditBody;
  const parent = b.parent === null ? undefined : bodies.find((one) => one.id === b.parent);
  const number = typeof value === 'number' ? clamp(value, row) : Number.NaN;
  if (key === 'moons') return setMoons(next, b, Math.round(clamp(Number(value), row)));
  if (key === 'circles') return goRound(next, b, String(value)) ?? state;
  if (key === 'end') {
    if (b.role !== 'sun') {
      // (A world that went round it is let go; its moons go with it.)
      const sun = bodies.find((one) => one.role === 'sun');
      for (const one of bodies) if (one.parent === id && one.role === 'planet' && sun !== undefined) {
        loosen(one);
        one.parent = sun.id;
      }
      return { ...next, bodies: bodies.filter((one) => one.id !== id && one.parent !== id) };
    }
    for (const c of bodies) {
      if (c.parent !== id) continue;
      const out = unit(sub(c, b));
      [c.vx, c.vy, c.vz] = [c.vx + out.x * NOVA_KICK, c.vy + out.y * NOVA_KICK, c.vz + out.z * NOVA_KICK];
      for (const moon of bodies) if (moon.parent === c.id) [moon.vx, moon.vy, moon.vz] = [moon.vx + out.x * NOVA_KICK, moon.vy + out.y * NOVA_KICK, moon.vz + out.z * NOVA_KICK];
      // (And the moons of a world that goes round this one.)
      for (const moon of bodies) if (bodies.some((w) => w.role === 'planet' && w.parent === c.id && w.id === moon.parent)) [moon.vx, moon.vy, moon.vz] = [moon.vx + out.x * NOVA_KICK, moon.vy + out.y * NOVA_KICK, moon.vz + out.z * NOVA_KICK];
      loosen(c);
    }
    loosen(b);
    byHand(state, id, 'type');
    setType(state, b, 'dwarf');
    state.book?.forced.add(id);
    return next;
  }
  const rails = keepsRails(state, b, key);
  if (key === 'mass' || key === 'radius' || key === 'density') {
    const [mass, kind] = [b.m, b.type];
    byHand(state, id, key);
    setLinked(state, b, key, number);
    // A size alone is a look: it stays on its rails. A new kind can't: the sky draws a star, a gas world and a hole each its own way.
    if (b.type !== kind || (b.m !== mass && !rails)) loosen(b);
    // BODY EDITOR B2: what goes round it keeps its place and speed, on the rail that makes round the new mass.
    if (b.m !== mass) {
      if (rails) refitChildren(bodies, b, state.time);
      else loosenChildren(bodies, b.id);
    }
    return next;
  }
  if (!isLookEdit(b, key, value) && !rails) loosen(b);
  // BODY EDITOR B6: a sun's SURFACE set by hand is the sun's own from now on.
  if ((key === 'kelvin' || key === 'class') && ruled(state, b)) state.book?.own.add(id);
  if (key === 'kelvin' || key === 'class') byHand(state, id, 'kelvin');
  if (key === 'type') byHand(state, id, 'type');
  switch (key) {
    case 'kelvin':
      b.heat = Math.min(1, Math.max(0, heatOfKelvin(number)));
      break;
    case 'class': {
      const c = STAR_CLASSES.find((one) => one.value === value);
      if (c !== undefined) b.heat = Math.min(1, Math.max(0, heatOfKelvin(c.mid)));
      break;
    }
    case 'spin':
      b.spin = (number * 2 * Math.PI) / 60;
      delete b.eye;
      break;
    case 'axis':
      b.axis = number / DEG;
      delete b.eye;
      break;
    case 'air':
      b.air = number / 100;
      break;
    case 'rings':
      b.rings = value === true || value === 'on' || value === 1;
      break;
    case 'type': {
      const mass = b.m;
      setType(state, b, String(value) as BodyType);
      state.book?.forced.add(id);
      state.book?.fell.delete(id);
      state.book?.lit.delete(id);
      // (What goes round it was on rails made for the pull it had; a sun made a hole pulls as it did.)
      if (b.m !== mass) loosenChildren(bodies, b.id);
      break;
    }
    case 'speed':
    case 'heading':
    case 'climb': {
      if (parent === undefined) break;
      const aim = aimOf(state, state.bodies.find((one) => one.id === id) as EditBody);
      if (aim === null) break;
      const speed = key === 'speed' ? number / UNITS.kmsPerSpeed : aim.speed;
      const heading = key === 'heading' ? number / DEG : aim.heading;
      const climb = key === 'climb' ? number / DEG : aim.climb;
      const { out, fwd, up } = frameOf(state, b, parent);
      const flat = add(scale(fwd, Math.cos(heading)), scale(out, Math.sin(heading)));
      const v = scale(add(scale(flat, Math.cos(climb)), scale(up, Math.sin(climb))), speed);
      b.vx = parent.vx + v.x;
      b.vy = parent.vy + v.y;
      b.vz = parent.vz + v.z;
      if (rails) refitOrLoosen(b, parent, parent.m, state.time);
      break;
    }
    case 'round': {
      // BODY EDITOR B9: where it stands, moving round its parent at the speed of a circle there, the way it was going round
      // (in the plane of its motion now; with none to speak of, its system's). On its rails, the rail is that circle.
      if (parent === undefined) break;
      if (value === 'stop') {
        // (Standing still it is on no orbit: it falls.)
        [b.vx, b.vy, b.vz] = [parent.vx, parent.vy, parent.vz];
        loosen(b);
        break;
      }
      const r = sub(b, parent);
      const away = length(r);
      if (!(away > 0)) break;
      let n = cross(r, { x: b.vx - parent.vx, y: b.vy - parent.vy, z: b.vz - parent.vz });
      if (length(n) < 1e-12 * away) n = referenceNormal(state, b);
      const v = scale(unit(cross(unit(n), r)), Math.sqrt((G * parent.m) / away));
      b.vx = parent.vx + v.x;
      b.vy = parent.vy + v.y;
      b.vz = parent.vz + v.z;
      if (rails) refitOrLoosen(b, parent, parent.m, state.time);
      break;
    }
    case 'distance':
    case 'stretch':
    case 'tilt': {
      if (parent === undefined) break;
      const was = elementsOf(state, state.bodies.find((one) => one.id === id) as EditBody);
      if (was === null) break;
      const el: Elements = { ...was, mu: G * parent.m };
      if (!(el.a < Infinity) || el.e >= 1) {
        // Leaving for good: start from a circle where it is now.
        el.a = length(sub(b, parent));
        el.e = 0;
      }
      if (key === 'distance') el.a = number / UNITS.auPerUnit;
      if (key === 'stretch') el.e = number;
      if (key === 'tilt') {
        const n = referenceNormal(state, b);
        const normal = unit(cross(el.p, el.q));
        let axisLine = cross(n, normal);
        if (length(axisLine) < 1e-9) axisLine = el.p;
        axisLine = unit(axisLine);
        const turn = number / DEG - tiltOf(state, b, was);
        el.p = rotate(el.p, axisLine, turn);
        el.q = rotate(el.q, axisLine, turn);
      }
      const { r, v } = motionOfElements(el);
      b.x = parent.x + r.x;
      b.y = parent.y + r.y;
      b.z = parent.z + r.z;
      b.vx = parent.vx + v.x;
      b.vy = parent.vy + v.y;
      b.vz = parent.vz + v.z;
      if (rails) refitOrLoosen(b, parent, parent.m, state.time);
      break;
    }
    default:
      break;
  }
  return next;
}

/**
 * BODY EDITOR B5, `[ AS MADE ]`: row `row` of body `id` put back to what the universe made. A number the body keeps is
 * written back exactly; SPEED, HEADING and CLIMB put the whole made rail back (they are one orbit), its year by the mass it
 * goes round now.
 *
 * BODY EDITOR B6: MASS, SIZE, DENSITY, SURFACE and TYPE come home from any order of steps. What only FOLLOWED a row (by the
 * universe's rule, or by what was held) comes home with it, whatever has been held since: once no row set by hand is left, all
 * is as made. With others still set by hand, what is home already stays home and the third follows, so the second press ends it
 * (the held row staying off, two rows pushed each other away for ever).
 */
function putBack(state: EditState, id: string, row: Row): EditState {
  if (!row.asMade) return state;
  const here = state.bodies.find((b) => b.id === id) as EditBody;
  const made = madeOf(state, here) as EditBody;
  const patch = (from: EditState, fields: Partial<EditBody>): EditState => withFields(from, id, fields);
  // BODY EDITOR B6: a kind that came out by itself came out of the numbers, so to put it back is to put them all back.
  const byItself = here.type !== made.type && state.book?.forced.has(id) === false;
  const hand = state.book?.hand.get(id) ?? new Set<HandRow>();
  if (here.type === made.type) hand.delete('type');
  const whole = (): EditState => {
    // (Its own SURFACE, set by hand, is a row of its own: it stays till its own key is pressed, on a kind that has one.)
    const heat = hand.has('kelvin') && here.type === made.type ? here.heat : made.heat;
    if (heat === made.heat) hand.clear();
    return settle(weighed(state, id, (b) => Object.assign(b, { type: made.type, m: made.m, r: made.r, heat })), id, made);
  };
  switch (row.key) {
    case 'mass':
    case 'radius':
    case 'density': {
      const key = row.key;
      if (isHole(here)) {
        // A body that fell in by itself comes back whole; one made a hole by hand keeps being one.
        if (byItself) return whole();
        if (key === 'radius') return weighed(state, id, (b) => setLinked(state, b, key, shownOf(state, made).r));
      }
      hand.delete(key);
      // (A sun that follows its MASS: at its made mass it is all as made, also when it has swallowed since.)
      if (!isHole(here) && ([...hand].every((one) => one === 'kelvin') || (key === 'mass' && ruled(state, here) && made.type === 'star'))) return whole();
      const [want, now] = [shownOf(state, made), shownOf(state, here)];
      const [m, r, d] = [!differs(now.m, want.m), !differs(now.r, want.r), !differs(now.d, want.d)];
      const others = ([['mass', m], ['radius', r], ['density', d]] as const).filter(([other]) => other !== key);
      const held = heldOf(state, id) ?? 'density';
      const stay = others.find(([, home]) => home)?.[0] ?? (held === key ? 'density' : held);
      return settle(weighed(state, id, (b) => setLinked(state, b, key, { mass: want.m, radius: want.r, density: want.d }[key], stay)), id, made);
    }
    case 'kelvin':
    case 'class':
      hand.delete('kelvin');
      return settle(patch(state, { heat: made.heat }), id, made);
    case 'spin':
      return patch(state, { spin: made.spin });
    case 'axis':
      return patch(state, { axis: made.axis });
    case 'air':
      return patch(state, { air: made.air });
    case 'rings':
      return patch(state, { rings: made.rings });
    case 'type': {
      hand.delete('type');
      if (byItself || [...hand].every((one) => one === 'kelvin')) return whole();
      // The mass stays as it is (a MASS edit is its own row, and what goes round it is on rails made for it); a sun's size and
      // heat go back with its type, and a world that was a black hole gets its size back.
      const next = applyEdit(state, id, 'type', made.type);
      hand.delete('type');
      if (next === state) return state;
      if (here.role === 'sun') return settle(patch(next, { r: made.r, heat: made.heat }), id, made);
      return settle(isHole(here) ? patch(next, { r: made.r }) : next, id, made);
    }
    case 'distance':
    case 'stretch': {
      const o = made.orbit as Orbit;
      return onMadeRail(applyEdit(state, id, row.key, row.key === 'distance' ? o.a * UNITS.auPerUnit : o.e), id, made);
    }
    case 'tilt': {
      // The orbit turned onto the made plane (its angle alone leaves it anywhere round the cone).
      const next = patch(state, {});
      const bodies = next.bodies as EditBody[];
      const b = bodies.find((one) => one.id === id) as EditBody;
      const parent = bodies.find((one) => one.id === b.parent);
      const el = elementsOf(state, here);
      const o = made.orbit;
      if (parent === undefined || el === null || o === null || !(el.a < Infinity) || el.e >= 1) return state;
      const from = facing(el.p, el.q);
      const to = orbitFacing(o);
      const across = cross(from, to);
      const line = length(across) > 1e-9 ? unit(across) : el.p;
      const angle = Math.atan2(length(across), dot(from, to));
      const { r, v } = motionOfElements({ ...el, mu: G * parent.m, p: rotate(el.p, line, angle), q: rotate(el.q, line, angle) });
      Object.assign(b, { x: parent.x + r.x, y: parent.y + r.y, z: parent.z + r.z, vx: parent.vx + v.x, vy: parent.vy + v.y, vz: parent.vz + v.z });
      if (keepsRails(state, here, 'tilt')) refitOrLoosen(b, parent, parent.m, state.time);
      else loosen(b);
      return onMadeRail({ ...next, bodies: placeAll(bodies, state.time) }, id, made);
    }
    case 'circles': {
      const next = { ...state, bodies: copyBodies(state) };
      return goRound(next, next.bodies.find((b) => b.id === id) as EditBody, made.parent as string) ?? state;
    }
    case 'speed':
    case 'heading':
    case 'climb': {
      const parent = state.bodies.find((b) => b.id === here.parent);
      const o = made.orbit;
      if (parent === undefined || o === null) return state;
      const next = patch(state, madeRail(state, made, parent));
      return { ...next, bodies: placeAll(next.bodies as EditBody[], state.time) };
    }
    default:
      return state;
  }
}

/** `state` with `fields` written on body `id`. */
const withFields = (state: EditState, id: string, fields: Partial<EditBody>): EditState => ({ ...state, bodies: state.bodies.map((b) => (b.id === id ? { ...b, ...fields } : { ...b })) });

/** `state` with `change` made to body `id`'s mass, size or kind: what goes round it is re-fitted to a new mass, or let go, as by an edit. */
function weighed(state: EditState, id: string, change: (b: EditBody) => void): EditState {
  const bodies = copyBodies(state);
  const b = bodies.find((one) => one.id === id) as EditBody;
  const [mass, kind, rails] = [b.m, b.type, keepsRails(state, b, 'mass')];
  change(b);
  if (b.type !== kind || (b.m !== mass && !rails)) loosen(b);
  if (b.m !== mass) {
    if (rails) refitChildren(bodies, b, state.time);
    else loosenChildren(bodies, id);
  }
  return { ...state, bodies };
}

/**
 * BODY EDITOR B6: body `id` after a row was put back: every number that has come home but for a rounding is the made one to the
 * last bit, a heat nobody set comes home with the mass, and a sun whose size and heat are again the rule's for its mass follows
 * its MASS again.
 */
function settle(state: EditState, id: string, made: EditBody): EditState {
  const bodies = copyBodies(state);
  const b = bodies.find((one) => one.id === id) as EditBody;
  if (b.type !== made.type) return state;
  const hand = state.book?.hand.get(id);
  if (!isSun(b)) hand?.delete('kelvin');
  hand?.delete('type');
  if (!differs(b.m, made.m)) b.m = made.m;
  if (!differs(b.r, made.r)) b.r = made.r;
  if (!differs(b.heat, made.heat) || (b.m === made.m && hand?.has('kelvin') !== true)) b.heat = made.heat;
  if (b.m === made.m && hand?.size === 0) b.r = made.r;
  if (b.m === made.m && b.r === made.r) for (const key of ['mass', 'radius', 'density'] as const) hand?.delete(key);
  if (b.m === made.m && b.r === made.r && b.heat === made.heat) {
    state.book?.own.delete(id);
    hand?.clear();
  }
  if (b.type === 'star' && state.book !== undefined && !differs(b.r / ruleSize(b.m), made.r / ruleSize(made.m)) && !differs(b.heat, heatHeld(made.heat + ruleHeat(b.m) - ruleHeat(made.m)))) state.book.own.delete(id);
  return { ...state, bodies };
}

/**
 * With its size, shape and plane all as made again, body `id` goes back on the made rail itself: its year too, which a rail
 * re-fitted to a sun the sky has shrunk or grown would leave a little off.
 */
function onMadeRail(state: EditState, id: string, made: EditBody): EditState {
  const b = state.bodies.find((one) => one.id === id);
  const o = made.orbit;
  if (b === undefined || o === null || b.loose || b.orbit === null) return state;
  if (differs(b.orbit.a, o.a) || Math.abs(b.orbit.e - o.e) > 1e-6 || differs(1, dot(orbitFacing(b.orbit), orbitFacing(o)))) return state;
  const bodies = copyBodies(state);
  const mine = bodies.find((one) => one.id === id) as EditBody;
  const parent = bodies.find((one) => one.id === mine.parent);
  if (parent === undefined) return state;
  Object.assign(mine, madeRail(state, made, parent));
  return { ...state, bodies: placeAll(bodies, state.time) };
}

/**
 * The made rail of `made`, round `parent` as it weighs now: its own year while the parent weighs what it did (the sky's own
 * growing or shrinking aside), else the year that weight gives, so a body never goes round a heavier sun at the old speed.
 */
function madeRail(state: EditState, made: EditBody, parent: EditBody): { orbit: Orbit; held: number } {
  const o = made.orbit as Orbit;
  const was = madeOf(state, parent);
  const same = was !== undefined && !differs(parent.m, was.m);
  return same ? { orbit: { ...o }, held: made.held } : { orbit: { ...o, n: Math.sqrt((G * parent.m) / o.a ** 3) }, held: parent.m };
}

/** `v` turned by `angle` round the unit `axis` (Rodrigues). */
function rotate(v: Vec, axis: Vec, angle: number): Vec {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return add(add(scale(v, c), scale(cross(axis, v), s)), scale(axis, dot(axis, v) * (1 - c)));
}

/**
 * The TYPE keys: any kind, whatever its mass says, till MASS or DENSITY next changes. The mass stays what it was (BODY EDITOR B6),
 * but for a white dwarf, which keeps a share of its star's mass and size and gives them back. A world made of something else takes
 * the new material's density, its size with the cube root of the two (2026-12-12: ICE to METAL read the same density), kept
 * inside the SIZE row; out of a black hole, which has no density, the size its material gives its mass.
 */
function setType(state: EditState, b: EditBody, to: BodyType): void {
  if (to === b.type) return;
  const from = b.type;
  let { m, r } = shownOf(state, b);
  if (from === 'dwarf') {
    m /= DWARF_MASS;
    r /= DWARF_SIZE;
  }
  if (to === 'dwarf') m *= DWARF_MASS;
  b.type = to;
  setShown(state, b, m, r);
  const suns = sunsOf(state, b);
  const perSun = sunMade(b) ? 1 : EARTHS_ACROSS_SUN;
  if (to === 'hole') {
    b.r = holeRadiusOf(b.m);
    return;
  }
  if (to === 'dwarf') {
    r = (from === 'hole' ? perSun : r) * DWARF_SIZE;
    b.heat = DWARF_HEAT;
  } else if (to === 'star') {
    if (from === 'hole') r = ruleSize(suns) * perSun;
  } else {
    const dense = DENSITY_OF[to] ?? EARTH_DENSITY;
    const was = heavyKind(from) ? DENSITY_OF.gas : (DENSITY_OF[from] ?? EARTH_DENSITY);
    const size = from === 'hole' ? Math.cbrt(((sunMade(b) ? SUN_DENSITY : EARTH_DENSITY) * m) / dense) : r * Math.cbrt(was / dense);
    const [least, most] = endsOf(b).r;
    r = Math.min(Math.max(most, r), Math.max(Math.min(least, r), size));
  }
  setShown(state, b, m, r);
}
const heavyKind = (type: BodyType): boolean => type === 'star' || type === 'dwarf' || type === 'hole';

/** Adds moons further out or takes the outermost away until the planet has `count`. */
function setMoons(state: EditState, planet: EditBody, count: number): EditState {
  let bodies = state.bodies as EditBody[];
  const moonsOf = () => bodies.filter((m) => m.parent === planet.id && m.role === 'moon');
  let added = state.added;
  while (moonsOf().length > count) {
    const moons = moonsOf();
    let outer = moons[0];
    for (const m of moons) if (length(sub(m, planet)) > length(sub(outer, planet))) outer = m;
    bodies = bodies.filter((m) => m !== outer);
  }
  while (moonsOf().length < count) {
    const moons = moonsOf();
    const far = moons.reduce((most, m) => Math.max(most, length(sub(m, planet))), planet.r * 2.2);
    const a = far + 0.4;
    added += 1;
    // A circle in the planet's own plane (round its spin's plane when it has no orbit to go by).
    const el: Elements = { a, e: 0, p: { x: 1, y: 0, z: 0 }, q: { x: 0, y: 0, z: 1 }, mean: added * 2.4, mu: G * planet.m };
    const planetEl = elementsOf({ ...state, bodies }, planet);
    if (planetEl !== null) {
      el.p = planetEl.p;
      el.q = planetEl.q;
    }
    const { r, v } = motionOfElements(el);
    const index = moons.length;
    bodies = [...bodies];
    const at = bodies.lastIndexOf(moons[moons.length - 1] ?? planet) + 1;
    bodies.splice(at, 0, {
      id: `${planet.id}+${added}`,
      name: `${planet.name}-${LETTERS[index] ?? index + 1}`,
      role: 'moon',
      type: 'rock',
      parent: planet.id,
      m: 0.08 * MASS_PER_RADIUS,
      r: 0.08,
      made: { type: 'rock', m: 0.08 * MASS_PER_RADIUS, r: 0.08 },
      heat: 0,
      spin: Math.sqrt(el.mu / a ** 3),
      axis: 0,
      air: 0,
      rings: false,
      orbit: null,
      held: planet.m,
      loose: true,
      x: planet.x + r.x,
      y: planet.y + r.y,
      z: planet.z + r.z,
      vx: planet.vx + v.x,
      vy: planet.vy + v.y,
      vz: planet.vz + v.z,
    });
  }
  return { ...state, bodies, added };
}

/** What can be added: a sun, a planet or a black hole, where and how it moves (in the system's frame). */
export type AddInit = { type: 'star' | 'rock' | 'gas' | 'hole'; x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; m?: number; r?: number; heat?: number };

/** Adds a body (loose, going round nothing: it pulls and is pulled as a sun is). Returns the new state and its id. */
export function addToState(state: EditState, init: AddInit): { state: EditState; id: string } {
  const added = state.added + 1;
  const m = init.m ?? (init.type === 'hole' ? 25 : init.type === 'star' ? 1.6 : 0.3 * MASS_PER_RADIUS);
  const r = init.r ?? (init.type === 'hole' ? holeRadiusOf(m) : init.type === 'star' ? 0.55 + m * 0.42 : 0.3);
  const body: EditBody = {
    id: `a${added}`,
    name: `ADDED ${init.type === 'hole' ? 'HOLE' : init.type === 'star' ? 'SUN' : 'PLANET'} ${added}`,
    role: 'added',
    type: init.type,
    parent: null,
    m,
    r,
    heat: init.type === 'star' ? (init.heat ?? 0.5) : 0,
    spin: 0,
    axis: 0,
    air: 0,
    rings: false,
    orbit: null,
    held: 0,
    loose: true,
    x: init.x,
    y: init.y,
    z: init.z,
    vx: init.vx ?? 0,
    vy: init.vy ?? 0,
    vz: init.vz ?? 0,
    made: { type: init.type, m, r },
  };
  const book = state.book ?? newBook([]);
  return { state: { ...state, bodies: [...state.bodies.map((b) => ({ ...b })), body], added, book }, id: body.id };
}

// ---------------------------------------------------------------------------------------------------------------------
// Moving it on

/** The kind `nbody.ts` gives a body: a hole swallows, a sun burns, everything else is a planet. */
const kindOf = (b: EditBody): number => (isHole(b) ? HOLE : isSun(b) ? SUN : PLANET);

/** Whether a body pulls on everything (goes round nothing, or a black hole). */
const pullsAll = (b: EditBody): boolean => b.parent === null || isHole(b);

/**
 * Moves the state on by `seconds` of simulation time. Bodies on rails go exactly where their rails say; while anything is
 * loose (or a black hole is there to swallow), the loose bodies are moved by real gravity, `nbody.ts`'s leapfrog on its fixed
 * step (`STEP`), and touching bodies merge (mass and momentum kept; a black hole swallows). A body whose parent's mass changed,
 * or whose parent was swallowed, leaves its rails. Returns a new state (the one handed in is not changed).
 */
export function stepState(state: EditState, seconds: number, h = STEP): EditState {
  const time = state.time + seconds;
  const bodies = copyBodies(state);
  const live = bodies.some((b) => b.loose || isHole(b));
  if (!live || !(seconds > 0)) return { ...state, time, bodies: placeAll(bodies, time) };
  const index = new Map<string, number>();
  bodies.forEach((b, i) => index.set(b.id, i));
  const parentOf = bodies.map((b) => (b.parent === null ? -1 : (index.get(b.parent) ?? -1)));
  const pullers = bodies.map(pullsAll);
  const world = newWorld({ cap: bodies.length + 4, limits: { h, most: 1 << 30, budgetMs: 0 } });
  for (const [i, b] of bodies.entries()) addBody(world, { kind: kindOf(b), x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, m: b.m, r: b.r, tag: i });
  const at = new Int32Array(bodies.length);
  // Steps counted on the clock's own grid, so many short calls add up to the same motion as one long one.
  const steps = Math.max(0, Math.floor((time + 1e-9) / h) - Math.floor((state.time + 1e-9) / h));
  let clock = state.time;
  /** Where each body is in the world now (-1: swallowed). */
  const locate = (w: World): void => {
    at.fill(-1);
    for (let j = 0; j < w.n; j += 1) at[w.tag[j]] = j;
  };
  /** Bodies still on rails put on them, round where their parent is in the world. */
  const railsAt = (w: World, t: number): void => {
    for (let i = 0; i < bodies.length; i += 1) {
      const b = bodies[i];
      const j = at[i];
      if (j < 0 || b.loose || b.orbit === null) continue;
      const p = parentOf[i] < 0 ? -1 : at[parentOf[i]];
      if (p < 0) continue;
      railMotion(b.orbit, t, scratch);
      w.x[j] = w.x[p] + scratch.x;
      w.y[j] = w.y[p] + scratch.y;
      w.z[j] = w.z[p] + scratch.z;
      w.vx[j] = w.vx[p] + scratch.vx;
      w.vy[j] = w.vy[p] + scratch.vy;
      w.vz[j] = w.vz[p] + scratch.vz;
    }
  };
  world.forces = (w: World) => {
    // Called once before the first step (at the step's start) and once after each drift (at its end).
    const t = w.accValid ? clock + h : clock;
    locate(w);
    railsAt(w, t);
    const e2 = w.soft * w.soft;
    for (let j = 0; j < w.n; j += 1) {
      const i = w.tag[j];
      let ax = 0;
      let ay = 0;
      let az = 0;
      const pull = (k: number): void => {
        const dx = w.x[k] - w.x[j];
        const dy = w.y[k] - w.y[j];
        const dz = w.z[k] - w.z[j];
        const r2 = dx * dx + dy * dy + dz * dz + e2;
        const f = (w.g * w.m[k]) / (r2 * Math.sqrt(r2));
        ax += dx * f;
        ay += dy * f;
        az += dz * f;
      };
      // Its parent chain (what it goes round, and what that goes round) ...
      const chain = new Set<number>();
      for (let p = parentOf[i]; p >= 0; p = parentOf[p]) {
        chain.add(p);
        if (at[p] >= 0) pull(at[p]);
      }
      // ... and everything that pulls on all (suns, black holes, added bodies), once each.
      for (let k = 0; k < w.n; k += 1) {
        const other = w.tag[k];
        if (k === j || chain.has(other) || !(pullers[other] || w.kind[k] === HOLE)) continue;
        pull(k);
      }
      w.ax[j] = ax;
      w.ay[j] = ay;
      w.az[j] = az;
    }
  };
  locate(world);
  railsAt(world, clock);
  for (let s = 0; s < steps; s += 1) {
    const before = world.n;
    substep(world, h);
    clock = state.time + (s + 1) * h;
    if (world.n !== before || world.events.length > 0) {
      // A merge: the eater's mass changed (its children's rails no longer fit), the eaten's children lost what they went round.
      // They go on loose from where they are, moving as they were.
      locate(world);
      for (let i = 0; i < bodies.length; i += 1) {
        const parent = parentOf[i];
        if (parent < 0 || bodies[i].loose || at[i] < 0) continue;
        const j = at[parent];
        if (j < 0 || world.m[j] !== bodies[parent].m) loosen(bodies[i]);
      }
      world.events.length = 0;
      world.accValid = false;
    }
  }
  locate(world);
  railsAt(world, time);
  const out: EditBody[] = [];
  for (let i = 0; i < bodies.length; i += 1) {
    const j = at[i];
    if (j < 0) continue;
    const b = bodies[i];
    b.x = world.x[j];
    b.y = world.y[j];
    b.z = world.z[j];
    b.vx = world.vx[j];
    b.vy = world.vy[j];
    b.vz = world.vz[j];
    if (world.m[j] !== b.m || world.r[j] !== b.r) {
      b.m = world.m[j];
      b.r = world.r[j];
      if (!b.loose && b.parent !== null) loosen(b);
    }
    if (world.kind[j] === HOLE && !isHole(b)) b.type = 'hole';
    out.push(b);
  }
  // Rails placed exactly as `placeAll` has them (the world holds them as they were at the last step, to the same numbers).
  return { ...state, time, bodies: placeAll(out, time) };
}
