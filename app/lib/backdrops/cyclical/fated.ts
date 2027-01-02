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

export type FatedKind = 'comet' | 'ring' | 'fall' | BriefKind;
/**
 * V4 THE BRIEF ONES (SCALE-STRETCH section 22; Luke, 2026-12-12: "these things may also happen only briefly in the simulation
 * as things continue to occur, but i want these things to happen"): a wanderer sun PASSes a system, one is CAUGHT and held
 * for a while, a SPIKE breaks a big world's moon into a swarm of small ones. They take slots in the list, never add to it.
 */
export type BriefKind = 'pass' | 'caught' | 'spike';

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
  /** A brief one's length in real minutes, from `at` (PASS: its whole pass; CAUGHT: until it leaves, settles or sinks; SPIKE: until its lumps end). */
  minutes?: number;
  /** A wanderer's nearest (PASS) or held orbit (CAUGHT), in the system's outermost world's orbits. */
  wide?: number;
  /** How a CAUGHT one ends: it leaves, it stays as a wide pair to the cycle's end, or it sinks to a close pair. */
  end?: 'leaves' | 'stays' | 'sinks';
  /** A sinking end's pair: the two suns' parting, in the system's own units (every world stands PAIR_CLEAR partings out or more). */
  pair?: number;
  /** A SPIKE: how many lumps of the broken moon are bound and go round as small moons, how many of them last, and whether a faint ring is left. */
  lumps?: number;
  kept?: number;
  ringLeft?: boolean;
};

/** Off: no galaxy has fated crashes (for checks and captures that pin a galaxy dot for dot). */
export const FATED = { on: true };

/** How many a cycle (Luke: "About every 4 min (Recommended)", 16 in a spiral's 60 minutes; 16 x systems / 224, rounded as the design's table). */
export const PER_CYCLE: Readonly<Record<KindId | 'home', number>> = { dwarf: 7, spiral: 16, giant: 22, home: 16 }; /* REAL C24 */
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

/**
 * V4a: each kind has its own switch, on once it is played: PASS and CAUGHT by V4b (`wander-play.ts`), SPIKE by V4c (`spike-play.ts`). The slots are always
 * worked out for all three, and a kind that is off gives its slots back to the old kinds, so turning one on never moves
 * another's slots (V4b and V4c land in either order). All off, every list is the one it always was, to the bit.
 */
export const BRIEF: Record<BriefKind, boolean> = { pass: false, caught: false, spike: true };
/** How many a cycle (section 22.3): wanderers (of which `caught` are held; a dwarf's one is caught 1 cycle in 2) and spikes. */
export const BRIEF_PER_CYCLE: Readonly<Record<KindId | 'home', { wanderers: number; caught: number; spikes: number }>> = {
  dwarf: { wanderers: 1, caught: 0.5, spikes: 1 },
  spiral: { wanderers: 3, caught: 1, spikes: 2 },
  giant: { wanderers: 4, caught: 2, spikes: 3 },
  home: { wanderers: 3, caught: 1, spikes: 2 },
};
/** No two brief ones nearer than this share of the cycle (3 minutes of 60), so the clock's cap (CAP_MINUTES) never drops one. */
export const BRIEF_APART = 0.05;
/** A PASS: about three real minutes (one brightening, one near, one leaving), never nearer than 1.5 outermost orbits. */
export const PASS_MINUTES = 3;
export const PASS_WIDE: readonly [number, number] = [1.5, 2.5];
/** A CAUGHT one: held 8 to 20 minutes on an orbit 3 to 6 outermost orbits wide; it leaves 6 in 10, stays 3 in 10, sinks 1 in 10. */
export const CAUGHT_MINUTES: readonly [number, number] = [8, 20];
export const CAUGHT_WIDE: readonly [number, number] = [3, 6];
export const CAUGHT_ENDS: readonly [number, number] = [0.6, 0.9];
/**
 * A sinking end's pair parts by the innermost world's orbit over this, so every world stands 2.4 partings out or more: past
 * the 2.3 where worlds round a close equal pair stay safe (Holman & Wiegert 1999). Only where that parting puts the second
 * sun's middle outside the first's radius (PAIR_TOUCH radii). The drawn worlds stand 2.4 to 5.5 sun radii out, so a wider
 * rule would leave no system able to hold one; how big the pair is drawn is V4b's.
 */
export const PAIR_CLEAR = 2.4;
export const PAIR_TOUCH = 1;
/** A SPIKE: 6 to 15 minutes; about 8 lumps bound (the floor one enough for ten moons, of the twelve `debris.ts` throws); 1 to 3 of them last (0 to 2 moons more than before); a ring 1 in 4. */
export const SPIKE_MINUTES: readonly [number, number] = [6, 15];
export const SPIKE_LUMPS = 8;
export const SPIKE_LUMPS_MOST = 12;
export const SPIKE_TEN = 10;
export const SPIKE_KEPT: readonly [number, number] = [1, 3];
export const SPIKE_RING = 0.25;
const BRIEF_KINDS: ReadonlySet<FatedKind> = new Set<FatedKind>(['pass', 'caught', 'spike']);
export const isBrief = (e: FatedEvent): boolean => BRIEF_KINDS.has(e.kind);

const STAGE_MIX = (s: number, fate: Fate): (typeof MIX)['young'] | null => {
  const age = (s - fate.ignite) / Math.max(1e-9, fate.tau);
  if (!(age >= 0)) return null;
  return age < YOUNG_TO ? MIX.young : age < BURNING_TO ? MIX.burning : MIX.fading;
};

/** The stretches of the cycle a galaxy's events are dealt over, each with how thick: [from, to, thick]. */
function stretchesOf(fate: Fate, home: boolean): [number, number, number][] {
  if (home) return [[0, 1, 1]];
  const ignite = fate.ignite;
  if (!(ignite < Infinity) || !(fate.tau > 0)) return [];
  // (Its whole life, to the moment a hole takes it: past its first burn time it glows on, and things go on happening in it.)
  const end = Math.min(1, Number.isNaN(fate.swallow) ? Infinity : fate.swallow);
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
 * life (`ignite`, `tau`, `swallow` as shares), and none are dealt outside its lit life (never unlit or swallowed), twice
 * as thick while young. HOME (Luke: "Every kind") has a burning galaxy's list, dealt over the whole cycle (`fated-live.ts` plays what falls
 * in its lit life), and its falls only inside its own dot's fading stretch (`fadingOf`).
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
  // V4a: which slots the brief ones take (none while BRIEF is off), and what they need to deal.
  const brief = BRIEF.pass || BRIEF.caught || BRIEF.spike ? briefSlots(base, count, weighed, stretches, BRIEF_PER_CYCLE[home ? 'home' : kind]) : new Map<number, BriefKind>();
  for (const [slot, which] of brief) if (!BRIEF[which]) brief.delete(slot);
  const wandered = new Set<number>();
  let aimed = false;
  for (let i = 0; i < count; i += 1) {
    // Each event draws from its own seeded stream (F1, 2026-12-12): one event dealt differently (HOME's fading stretch is
    // its dot's, so a reader at another DETAIL can have a fall where another has a comet) never reshuffles the rest.
    const random = seeded((base ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0);
    // Where along the weighed stretches, then back to the cycle.
    const at = atAlong(((i + random()) / count) * weighed, stretches);
    const takes = brief.get(i);
    if (takes !== undefined) {
      const event = takes === 'spike' ? spikeOf(systems, random, at, !aimed, taken, ringed, free) : wandererOf(systems, random, at, takes, wandered);
      if (event !== null) {
        event.id = `${seed}.${n}.${i}`;
        if (takes === 'spike') {
          aimed = true;
          const key = planetKey(event.system, event.planet);
          last.set(key, at);
          ringed.add(key);
        } else wandered.add(event.system);
        events.push(event);
        continue;
      }
      // (None could be dealt here: the slot is an old kind's, as it always was.)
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

/** `w` along the weighed stretches, back to the cycle's share. */
function atAlong(w: number, stretches: readonly [number, number, number][]): number {
  let at = 0;
  for (const [a, b, thick] of stretches) {
    const span = (b - a) * thick;
    if (w <= span) return a + w / thick;
    w -= span;
    at = b;
  }
  return at;
}

/**
 * V4a: the slots the brief ones take, by slot index. The floors first (a wanderer, a caught one where there is one; a spike),
 * then the rest in turn; each aimed at an even spread of the list and moved to the nearest slot at least BRIEF_APART from the
 * others, so a short lit life drops the extras, never the floors first. Its own stream: the old kinds' slots draw as before.
 */
function briefSlots(base: number, count: number, weighed: number, stretches: readonly [number, number, number][], per: (typeof BRIEF_PER_CYCLE)['home']): Map<number, BriefKind> {
  const out = new Map<number, BriefKind>();
  if (count <= 0) return out;
  const random = seeded((base ^ 0xb81ef0) >>> 0);
  const caught = per.caught >= 1 ? Math.min(per.wanderers, Math.floor(per.caught)) : random() < per.caught ? 1 : 0;
  const wanderers: BriefKind[] = [...Array<BriefKind>(caught).fill('caught'), ...Array<BriefKind>(per.wanderers - caught).fill('pass')];
  const want: BriefKind[] = [];
  for (let j = 0; j < Math.max(wanderers.length, per.spikes); j += 1) {
    if (j < wanderers.length) want.push(wanderers[j]);
    if (j < per.spikes) want.push('spike');
  }
  const b = want.length;
  // Where each slot falls in the cycle (its own stream's first draw, as fatedOf draws it).
  const ats = Array.from({ length: count }, (_, i) => atAlong(((i + seeded((base ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0)()) / count) * weighed, stretches));
  // An even spread, in a seeded order, so a kind is not always at the same time of the cycle.
  const spots = Array.from({ length: b }, (_, j) => j);
  for (let j = b - 1; j > 0; j -= 1) {
    const k = Math.floor(random() * (j + 1));
    [spots[j], spots[k]] = [spots[k], spots[j]];
  }
  const chosen: number[] = [];
  for (let j = 0; j < b; j += 1) {
    const aim = Math.min(count - 1, Math.floor(((spots[j] + 0.5) / b) * count));
    for (let d = 0; d < count; d += 1) {
      const at = [aim - d, aim + d].find((i) => i >= 0 && i < count && !out.has(i) && chosen.every((c) => Math.abs(ats[c] - ats[i]) >= BRIEF_APART));
      if (at === undefined) continue;
      out.set(at, want[j]);
      chosen.push(at);
      break;
    }
  }
  return out;
}

const pick = (random: () => number, [a, b]: readonly [number, number]): number => a + random() * (b - a);
const outermost = (s: StarSystem): number => s.planets.reduce((m, p) => Math.max(m, p.a), 0);

/** A PASS or a CAUGHT one: a system with worlds, none passed already this cycle; how near, how long, and a caught one's end. */
function wandererOf(systems: readonly StarSystem[], random: () => number, at: number, kind: 'pass' | 'caught', wandered: Set<number>): FatedEvent | null {
  const can = systems.flatMap((s, k) => (s.planets.length > 0 && !wandered.has(k) ? [k] : []));
  if (can.length > 0) {
    const k = can[Math.floor(random() * can.length)];
    const s = systems[k];
    const event = bare(at, kind, k, -1, -1, 0);
    event.from = unit(random);
    if (kind === 'pass') return Object.assign(event, { minutes: PASS_MINUTES, wide: pick(random, PASS_WIDE), end: 'leaves' as const });
    const roll = random();
    const inner = s.planets.reduce((m, p) => Math.min(m, p.a), Infinity);
    const pair = inner / PAIR_CLEAR;
    // It sinks only where the pair would stand clear of every world and of each other; otherwise it leaves.
    const end = roll < CAUGHT_ENDS[0] ? 'leaves' : roll < CAUGHT_ENDS[1] ? 'stays' : pair >= PAIR_TOUCH * s.radius ? 'sinks' : 'leaves';
    return Object.assign(event, { minutes: pick(random, CAUGHT_MINUTES), wide: pick(random, CAUGHT_WIDE), end, ...(end === 'sinks' ? { pair } : {}) });
  }
  return null;
}

/**
 * A second sun comes to a sun that BURNS from its moment till it is gone (`burns`, from the book of its galaxy's suns; one that stays: to `lasts`). The list is dealt before that book is read, and a third of them went to suns not
 * born yet: there is nothing to come to, and nothing of such a system is drawn. One dealt so goes to another, by its own id, so to the same for everybody: with worlds, and with no crash of its own; where there is none it does not come.
 */
export function rehost(events: readonly FatedEvent[], systems: readonly StarSystem[], burns: (k: number, from: number, to: number) => boolean, lasts: number): FatedEvent[] {
  const comes = (e: FatedEvent): boolean => e.kind === 'pass' || e.kind === 'caught';
  // (By the shortest CYCLE, where its minutes are the largest share: the same suns at any.)
  const till = (e: FatedEvent): number => Math.min(lasts, e.end === 'stays' || e.end === 'sinks' ? lasts : e.at + ((e.minutes ?? PASS_MINUTES) + 2) / 10);
  const kept = new Set(events.filter((e) => !comes(e) || burns(e.system, e.at, till(e))));
  const taken = new Set([...kept].map((e) => e.system));
  return events.flatMap((e) => {
    if (kept.has(e)) return [e];
    const can = systems.flatMap((s, k) => (s.planets.length > 0 && !taken.has(k) && burns(k, e.at, till(e)) ? [k] : []));
    if (can.length === 0) return [];
    let h = 2166136261;
    for (let i = 0; i < e.id.length; i += 1) h = Math.imul(h ^ e.id.charCodeAt(i), 16777619);
    const k = can[Math.floor(seeded((h ^ 0x5eed) >>> 0)() * can.length)];
    taken.add(k);
    const rest = { ...e };
    delete rest.pair;
    const pair = systems[k].planets.reduce((m, p) => Math.min(m, p.a), Infinity) / PAIR_CLEAR;
    if (e.end !== 'sinks') return [{ ...rest, system: k }];
    return [pair >= PAIR_TOUCH * systems[k].radius ? { ...rest, system: k, pair } : { ...rest, system: k, end: 'leaves' as const }];
  });
}

/** A SPIKE: a fast comet into a moon of a world with moons. The galaxy's first (`aim`) takes the world with the most, with lumps enough for ten. */
function spikeOf(systems: readonly StarSystem[], random: () => number, at: number, aim: boolean, taken: Set<string>, ringed: Set<string>, free: (key: string, at: number) => boolean): FatedEvent | null {
  const open = (k: number, p: number): boolean => systems[k].planets[p].moons.length > 0 && !taken.has(planetKey(k, p)) && !ringed.has(planetKey(k, p)) && free(planetKey(k, p), at);
  let k = -1;
  let p = -1;
  if (aim) {
    let most = 0;
    systems.forEach((s, sk) =>
      s.planets.forEach((planet, sp) => {
        if (planet.moons.length > most && open(sk, sp)) [most, k, p] = [planet.moons.length, sk, sp];
      }),
    );
  } else {
    // (From every world that can take one: most worlds have no moons, so a few random tries would often miss them all.)
    // V4c: every world with moons in a seeded order, the first open one taken, so a world taken in one reader's list and
    // not another's (HOME's fading stretch is its dot's, another at another DETAIL) moves the pick only off that world.
    const all: [number, number][] = [];
    systems.forEach((s, sk) => s.planets.forEach((planet, sp) => planet.moons.length > 0 && all.push([sk, sp])));
    for (let j = all.length - 1; j > 0; j -= 1) {
      const r = Math.floor(random() * (j + 1));
      [all[j], all[r]] = [all[r], all[j]];
    }
    const first = all.find(([sk, sp]) => open(sk, sp));
    if (first !== undefined) [k, p] = first;
  }
  if (k < 0) return null;
  const moons = systems[k].planets[p].moons.length;
  const event = bare(at, 'spike', k, p, Math.floor(random() * moons), 0);
  event.from = unit(random);
  event.fast = true;
  const lumps = Math.min(SPIKE_LUMPS_MOST, aim ? Math.max(SPIKE_LUMPS, SPIKE_TEN + 1 - moons) : SPIKE_LUMPS);
  const kept = Math.min(lumps, SPIKE_KEPT[0] + Math.floor(random() * (SPIKE_KEPT[1] - SPIKE_KEPT[0] + 1)));
  return Object.assign(event, { minutes: pick(random, SPIKE_MINUTES), lumps, kept, ringLeft: random() < SPIKE_RING });
}

/** One lump of a SPIKE: when it ends, as a share of the spike's minutes (1: it lasts), and how. */
export type Lump = { end: number; how: 'stays' | 'falls' | 'thrown' | 'ring' | 'merges' };

/** A SPIKE's lumps and their ends, from its id alone (the same for every reader): `kept` last, one joins the ring where one is left, the rest fall, are thrown clear or merge. */
export function spikeLumps(e: FatedEvent): Lump[] {
  if (e.kind !== 'spike') return [];
  let h = 2166136261;
  for (let i = 0; i < e.id.length; i += 1) h = Math.imul(h ^ e.id.charCodeAt(i), 16777619);
  const random = seeded(h >>> 0);
  const ends: Lump['how'][] = ['falls', 'thrown', 'merges'];
  return Array.from({ length: e.lumps ?? 0 }, (_, i): Lump => {
    const end = 0.1 + 0.85 * random();
    const how = ends[Math.floor(random() * ends.length)];
    if (i < (e.kept ?? 0)) return { end: 1, how: 'stays' };
    if (i === (e.kept ?? 0) && e.ringLeft === true) return { end, how: 'ring' };
    return { end, how };
  });
}

/** A world's moon count `u` of the way through a SPIKE (0 its strike, 1 its end; before 0, as it was): the moon gone, its live lumps added. */
export function spikeMoons(e: FatedEvent, before: number, u: number): number {
  if (e.kind !== 'spike' || u < 0) return before;
  return before - 1 + spikeLumps(e).filter((l) => l.how === 'stays' || l.end > u).length;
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
export const sinkShare = (e: FatedEvent, minutes: number): number => (e.kind === 'ring' || e.kind === 'fall' ? SINK_MINUTES[e.kind] / Math.max(1, minutes) : 0);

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
    // (V4a: the brief ones touch no body here until V4b and V4c play them; a moon gone with no swarm drawn would be a lie.)
    if (isBrief(e)) continue;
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

/**
 * The list as it plays in a cycle of `minutes`: walking it in time, one nearer than CAP_MINUTES to one kept is left out. The
 * brief ones are walked first (V4a: they must happen), then the rest around them; with none, the plain walk it always was.
 * Pure, so every reader at the same CYCLE plays the same.
 */
export function cappedOf(events: readonly FatedEvent[], minutes: number): FatedEvent[] {
  const gap = CAP_MINUTES / Math.max(1e-9, minutes);
  const kept: FatedEvent[] = [];
  const clear = (e: FatedEvent): boolean => kept.every((k) => Math.abs(e.at - k.at) >= gap);
  for (const e of events) if (isBrief(e) && clear(e)) kept.push(e);
  for (const e of events) if (!isBrief(e) && clear(e)) kept.push(e);
  return events.filter((e) => kept.includes(e));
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
  if (e.kind === 'pass') return past ? `A SECOND SUN PASSED ${who}` : `A SECOND SUN PASSES ${who}`;
  if (e.kind === 'caught') return past ? `${who} CAUGHT A SECOND SUN` : `${who} IS CATCHING A SECOND SUN`;
  if (e.kind === 'spike') return past ? `${who}'S MOON BROKE INTO MOONS` : `${who}'S MOON IS STRUCK`;
  if (e.kind === 'ring') return past ? `${who}'S MOON BROKE INTO A RING` : `${who}'S MOON IS BREAKING UP`;
  return past ? `${who} FELL INTO ITS SUN` : `${who} IS FALLING INTO ITS SUN`;
}
