import { seeded, type StarSystem } from '../starfieldplus/universe';
import { BURNING_TO, YOUNG_TO, type Fate } from './fate';
import type { KindId } from './places';

/**
 * FATED CRASHES, F1 (OMEGA-STRUCTURE FATED-CRASHES.md; Luke, 2026-12-11: "Yes, as a stage two (Recommended)"): a galaxy's own
 * crashes, written into it from its seed like the moment a great hole swallows it. The same list, at the same moments, for
 * everyone on the same CYCLE length: a comet strikes a world or a sun, a moon breaks into a ring, an old world falls into its
 * sun. Luke's answers: worlds may be lost, rarely ("Yes, rarely (Recommended)"); HOME gets "Every kind"; "About every 4 min
 * (Recommended)"; and every one can be stopped ("make it so that they can be stopped and they arent some unstoppable force",
 * then "Yes, all of them"): a stopped event's id is the reader's own (`stopped`), and `fatedState` skips it.
 *
 * PORTABLE: pure and seeded, no clock (the caller says the moment, as a share of the cycle: the real clock's, never a
 * galaxy's own `simT`), no browser, never changes what it is given.
 */

export type FatedKind = 'comet' | 'ring' | 'fall';

export type FatedEvent = {
  /** Unique in its galaxy and cycle (`<seed>.<n>.<i>`): what a reader's store of stopped ones keeps. */
  id: string;
  /** When, as a share of the cycle (0 to 1). */
  at: number;
  kind: FatedKind;
  system: number;
  /** The planet (-1: a comet into the sun). */
  planet: number;
  /** A ring's moon (its planet's innermost; -1 otherwise). */
  moon: number;
  /** A comet's way in: a unit direction from its target out to where it comes from. */
  from: [number, number, number];
  fast: boolean;
  /** What a sinking body's orbit shrinks to, as a share of its own: 1.6 planet radii for a moon, the sun's radius for a world (0 for a comet). */
  floor: number;
};

/** Off: no galaxy has fated crashes (for checks and captures that pin a galaxy dot for dot). */
export const FATED = { on: true };

/** How many a cycle (Luke: "About every 4 min (Recommended)", 16 in a spiral's 60 minutes; 16 x systems / 224, rounded as the design's table). */
export const PER_CYCLE: Readonly<Record<KindId | 'home', number>> = { dwarf: 7, spiral: 16, giant: 22, home: 16 };
/** While the galaxy is young it has twice as many. */
export const YOUNG_THICK = 2;
/** Each stage's mix, in tenths of a hundred: comet, ring, fall. */
export const MIX: Readonly<Record<'young' | 'burning' | 'fading', readonly [number, number, number]>> = {
  young: [90, 10, 0],
  burning: [75, 25, 0],
  fading: [55, 25, 20],
};
/** At most this many worlds fall in one galaxy in one cycle (Luke: "rarely"). */
export const FALLS_MOST = 2;
/** No two events on one body nearer than this share of the cycle. */
export const APART = 0.1;
/** A comet: into a planet 7 in 10 (else its sun), fast 6 in 10. */
export const COMET_PLANET = 0.7;
export const COMET_FAST = 0.6;
/** How long a moon sinks, and a world falls, in real minutes before the moment. */
export const SINK_MINUTES: Readonly<Record<'ring' | 'fall', number>> = { ring: 5, fall: 10 };
/** A moon sinks to this many of its planet's radii. */
export const MOON_FLOOR = 1.6;

const STAGE_MIX = (s: number, fate: Fate): (typeof MIX)['young'] | null => {
  const age = (s - fate.ignite) / Math.max(1e-9, fate.tau);
  if (!(age >= 0) || age >= 1) return null;
  return age < YOUNG_TO ? MIX.young : age < BURNING_TO ? MIX.burning : MIX.fading;
};

/** The stretches of the cycle a galaxy's events are dealt over, each with how thick: [from, to, thick]. */
function stretchesOf(fate: Fate, home: boolean): [number, number, number][] {
  if (home) return [[0, 1, 1]];
  const ignite = fate.ignite;
  if (!(ignite < Infinity) || !(fate.tau > 0)) return [];
  const end = Math.min(1, ignite + fate.tau, Number.isNaN(fate.swallow) ? Infinity : fate.swallow);
  const from = Math.max(0, ignite);
  const young = Math.min(end, ignite + YOUNG_TO * fate.tau);
  const out: [number, number, number][] = [];
  if (young > from) out.push([from, young, YOUNG_THICK]);
  const burn = Math.max(from, young);
  if (end > burn) out.push([burn, end, 1]);
  return out;
}

/** HOME's dot's fading stretch (the only place HOME's falls are dealt), as [from, to]; null when it never fades this cycle. */
export function fadingOf(fate: Fate): [number, number] | null {
  if (!(fate.ignite < Infinity) || !(fate.tau > 0)) return null;
  const from = Math.max(0, fate.ignite + BURNING_TO * fate.tau);
  const to = Math.min(1, fate.ignite + fate.tau, Number.isNaN(fate.swallow) ? Infinity : fate.swallow);
  return to > from ? [from, to] : null;
}

const planetKey = (k: number, p: number): string => `${k}:${p}`;

/**
 * A galaxy's fated crashes for cycle `n`, sorted by `at`: the same on every machine. `kind` sets how many; `fate` is its dot's
 * life (`ignite`, `tau`, `swallow` as shares), and none are dealt outside its lit life (never unlit, spent or swallowed), twice
 * as thick while young. HOME (Luke: "Every kind") never ages in its look, so its list is a burning galaxy's over the whole
 * cycle, and its falls only inside its dot's fading stretch (`fadingOf`).
 */
export function fatedOf(seed: number, n: number, kind: KindId, systems: readonly StarSystem[], fate: Fate, home = false): FatedEvent[] {
  if (!FATED.on || systems.length === 0) return [];
  const base = ((seed * 2654435761) ^ Math.imul(n + 1, 40503) ^ 0x5fa7ed) >>> 0;
  const random = seeded(base);
  const rate = PER_CYCLE[home ? 'home' : kind];
  const stretches = stretchesOf(fate, home);
  const weighed = stretches.reduce((t, [a, b, thick]) => t + (b - a) * thick, 0);
  // Evenly dealt with a jitter: about one every 1/rate of the cycle, the count right on average.
  const count = Math.floor(weighed * rate + random());
  const fading = home ? fadingOf(fate) : null;
  const events: FatedEvent[] = [];
  const last = new Map<string, number>();
  const taken = new Set<string>();
  const ringed = new Set<string>();
  let falls = 0;
  const free = (key: string, at: number): boolean => !taken.has(key) && Math.abs(at - (last.get(key) ?? -Infinity)) >= APART;
  for (let i = 0; i < count; i += 1) {
    // Each event draws from its own seeded stream (F1, 2026-12-12): one event dealt differently (HOME's fading stretch is
    // its dot's, so a reader at another DETAIL can have a fall where another has a comet) never reshuffles the rest.
    const random = seeded((base ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0);
    // Where along the weighed stretches, then back to the cycle.
    let w = ((i + random()) / count) * weighed;
    let at = 0;
    for (const [a, b, thick] of stretches) {
      const span = (b - a) * thick;
      if (w <= span) {
        at = a + w / thick;
        break;
      }
      w -= span;
      at = b;
    }
    const mix = home ? (fading !== null && at >= fading[0] && at < fading[1] ? MIX.fading : MIX.burning) : STAGE_MIX(at, fate);
    if (mix === null) continue;
    const roll = random() * 100;
    let want: FatedKind = roll < mix[0] ? 'comet' : roll < mix[0] + mix[1] ? 'ring' : 'fall';
    const from = unit(random);
    const fast = random() < COMET_FAST;
    const pick = random();
    let event: FatedEvent | null = null;
    if (want === 'fall') {
      event = falls < FALLS_MOST ? fallOf(systems, random, at, taken, free) : null;
      if (event === null) want = 'ring';
      else falls += 1;
    }
    if (want === 'ring') {
      event = ringOf(systems, random, at, taken, ringed, free);
      if (event === null) want = 'comet';
    }
    if (want === 'comet') event = cometOf(systems, random, at, pick, free);
    if (event === null) continue;
    Object.assign(event, { id: `${seed}.${n}.${i}`, from, fast: want === 'comet' ? fast : false });
    const key = event.planet < 0 ? `${event.system}:s` : planetKey(event.system, event.planet);
    last.set(key, at);
    if (event.kind === 'fall') taken.add(key);
    if (event.kind === 'ring') ringed.add(key);
    events.push(event);
  }
  return events.sort((p, q) => p.at - q.at);
}

function unit(random: () => number): [number, number, number] {
  const z = random() * 2 - 1;
  const turn = random() * Math.PI * 2;
  const r = Math.sqrt(1 - z * z);
  return [r * Math.cos(turn), r * Math.sin(turn), z];
}

const bare = (at: number, kind: FatedKind, system: number, planet: number, moon: number, floor: number): FatedEvent => ({ id: '', at, kind, system, planet, moon, from: [0, 0, 1], fast: false, floor });

const TRIES = 16;

function cometOf(systems: readonly StarSystem[], random: () => number, at: number, pick: number, free: (key: string, at: number) => boolean): FatedEvent | null {
  for (let t = 0; t < TRIES; t += 1) {
    const k = Math.floor(random() * systems.length);
    const s = systems[k];
    const toPlanet = pick < COMET_PLANET && s.planets.length > 0;
    const p = toPlanet ? Math.floor(random() * s.planets.length) : -1;
    if (free(p < 0 ? `${k}:s` : planetKey(k, p), at)) return bare(at, 'comet', k, p, -1, 0);
  }
  return null;
}

function ringOf(systems: readonly StarSystem[], random: () => number, at: number, taken: Set<string>, ringed: Set<string>, free: (key: string, at: number) => boolean): FatedEvent | null {
  for (let t = 0; t < TRIES; t += 1) {
    const k = Math.floor(random() * systems.length);
    const s = systems[k];
    for (let p = 0; p < s.planets.length; p += 1) {
      const planet = s.planets[p];
      const key = planetKey(k, p);
      if (planet.moons.length === 0 || planet.ring || ringed.has(key) || taken.has(key) || !free(key, at)) continue;
      const moon = planet.moons[0];
      return bare(at, 'ring', k, p, 0, Math.min(0.95, (MOON_FLOOR * planet.radius) / moon.a));
    }
  }
  return null;
}

function fallOf(systems: readonly StarSystem[], random: () => number, at: number, taken: Set<string>, free: (key: string, at: number) => boolean): FatedEvent | null {
  for (let t = 0; t < TRIES; t += 1) {
    const k = Math.floor(random() * systems.length);
    const s = systems[k];
    let p = 0;
    while (p < s.planets.length && taken.has(planetKey(k, p))) p += 1;
    if (s.planets.length - p < 2 || !free(planetKey(k, p), at)) continue;
    return bare(at, 'fall', k, p, -1, Math.min(0.95, s.radius / s.planets[p].a));
  }
  return null;
}

/** How long an event's sinking takes, as a share of a cycle of `minutes` (a comet: 0). */
export const sinkShare = (e: FatedEvent, minutes: number): number => (e.kind === 'comet' ? 0 : SINK_MINUTES[e.kind] / Math.max(1, minutes));

/** The sinking orbit's size, as a share of its own, `u` of the way from its start (0) to the moment (1): eased in, so it starts with no step. */
export const sinkOf = (u: number, floor: number): number => 1 - Math.min(1, Math.max(0, u)) ** 2 * (1 - floor);

/** One body a fated event has touched, at a moment. */
export type BodyFate = {
  event: FatedEvent;
  /** A moon's key `k:p:m`, a planet's `k:p`. */
  key: string;
  system: number;
  planet: number;
  moon: number;
  /** Gone from the sky (a moon broken up, a world fallen in). */
  gone: boolean;
  /** Sinking: how far along (0 to 1), and its orbit's size as a share of its own (1: on its rail). */
  u: number;
  size: number;
};

export type FatedState = {
  /** Every body touched now, by key. */
  bodies: Map<string, BodyFate>;
  /** The planets that have a ring they did not have (`k:p`). */
  rings: Set<string>;
};

/**
 * What is true at share `s` of a cycle of `minutes`: each touched body's state (a moon gone and its planet ringed from `at` on;
 * a world gone from `at` on; and the sinking before it). `stopped`: the reader's own store of stopped events' ids, which are
 * skipped, so a stopped body is on its own rail in this session and after a reload: one state, never two. Comets touch
 * nothing lasting. Pure: the clock dragged back undoes it.
 */
export function fatedState(events: readonly FatedEvent[], s: number, minutes: number, stopped: ReadonlySet<string> = new Set()): FatedState {
  const bodies = new Map<string, BodyFate>();
  const rings = new Set<string>();
  for (const e of events) {
    if (e.kind === 'comet' || stopped.has(e.id)) continue;
    const length = sinkShare(e, minutes);
    if (s < e.at - length) continue;
    const gone = s >= e.at;
    const u = gone ? 1 : length > 0 ? (s - (e.at - length)) / length : 1;
    const key = e.kind === 'ring' ? `${e.system}:${e.planet}:${e.moon}` : planetKey(e.system, e.planet);
    bodies.set(key, { event: e, key, system: e.system, planet: e.planet, moon: e.moon, gone, u, size: gone ? e.floor : sinkOf(u, e.floor) });
    if (gone && e.kind === 'ring') rings.add(planetKey(e.system, e.planet));
  }
  return { bodies, rings };
}

/** The events already behind share `s` (the latest `most`, newest last) and those within `within` minutes ahead (soonest first). */
/** Never nearer than this many minutes of the clock apart (the design's cap: at CYCLE 10, 16 a cycle would be one every 40 s). */
export const CAP_MINUTES = 2;

/** The list as it plays in a cycle of `minutes`: walking it in time, one nearer than CAP_MINUTES to the last kept is left out. Pure, so every reader at the same CYCLE plays the same. */
export function cappedOf(events: readonly FatedEvent[], minutes: number): FatedEvent[] {
  const gap = CAP_MINUTES / Math.max(1e-9, minutes);
  const out: FatedEvent[] = [];
  for (const e of events) if (out.length === 0 || e.at - out[out.length - 1].at >= gap) out.push(e);
  return out;
}

export function pastOf(events: readonly FatedEvent[], s: number, most = 8): FatedEvent[] {
  const behind = events.filter((e) => e.at <= s);
  return behind.slice(Math.max(0, behind.length - most));
}
export function comingOf(events: readonly FatedEvent[], s: number, minutes: number, within = 10): FatedEvent[] {
  const ahead = within / Math.max(1, minutes);
  return events.filter((e) => e.at > s && e.at - s <= ahead);
}

/** The words of an event's target: `TOVUM-29 III`, `TOVUM-29` (its sun). */
export function targetWords(e: FatedEvent, systems: readonly StarSystem[]): string {
  const name = systems[e.system]?.name ?? 'SYSTEM';
  return e.planet < 0 ? name : `${name} ${ROMAN[e.planet] ?? e.planet + 1}`;
}
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** What it is, in the marks' words: `A COMET INTO TOVUM-29 III`, `VASK-7 II'S MOON BREAKS INTO A RING`, `VASK-7 I FALLS INTO ITS SUN`. */
export function whatWords(e: FatedEvent, systems: readonly StarSystem[], past: boolean): string {
  const who = targetWords(e, systems);
  if (e.kind === 'comet') return `A COMET INTO ${who}`;
  if (e.kind === 'ring') return past ? `${who}'S MOON BROKE INTO A RING` : `${who}'S MOON IS BREAKING UP`;
  return past ? `${who} FELL INTO ITS SUN` : `${who} IS FALLING INTO ITS SUN`;
}
