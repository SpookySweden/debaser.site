import { dye, mix, type EngineEnv, type Palette } from '../engine';
import type { Values } from '../knobs';
import { goTo, simTime, type StarState } from '../starfieldplus/sim';
import { NEAR_PLANE, project } from '../starfieldplus/universe';
import { CROWD_OF } from './crowd/hookup';
import { type Fate } from './fate';
import { systemKey, type Candidate } from './crash-log';
import { fatedOf, targetWords, whatWords } from './fated';
import { fallen, fatedGuard, fatedRestore, fatedGuide, fatedHeld, fatedMarks, fatedSeen, fatedPress, fatedStep, fatedWeight, heldRail, newFatedLive, redOn, type FatedLive, type FatedSky, type MarksClock } from './fated-live';
import { OMEGA_ATLAS } from './omega-atlas';
import { STRUCTURE_OF } from './structure';

/**
 * FATED CRASHES' hook-up into OMEGA's galaxies (`dive.ts` calls these, one line each, marked FATED): each galaxy's list made
 * the first time it is stepped (from its seed, its cycle, its kind and its dot's fate), stepped on the cosmos's moment before
 * the galaxy's own step, a press tested for a sinking body before the sandbox has it, and a held body's old orbit drawn.
 */

export const FATED_OF = new WeakMap<StarState, FatedLive>();
const SKIES = new WeakMap<StarState, FatedSky>();

/** The galaxy as fate reads it (its systems, sandbox and time, read through so a CLEAR's new arrays are seen). */
export function fatedSky(galaxy: StarState): FatedSky {
  let sky = SKIES.get(galaxy);
  if (sky === undefined) {
    sky = { get systems() { return galaxy.systems; }, get sb() { return galaxy.sb; }, time: () => simTime(galaxy) };
    SKIES.set(galaxy, sky);
  }
  return sky;
}

/** In the galaxy's stepper, before and after it moves everything (a guided comet). */
export const fatedBefore = (galaxy: StarState): void => fatedGuard(FATED_OF.get(galaxy), fatedSky(galaxy));
export const fatedAfter = (galaxy: StarState): void => fatedGuide(FATED_OF.get(galaxy), fatedSky(galaxy));

/**
 * One step of a galaxy's fate: `seed` and `n` its galaxy and cycle, `fate` its dot's (null: a galaxy put in by hand, which has
 * none), `share` the cosmos's moment as a share of its cycle, `home` whether it is HOME.
 */
export function fatedOmega(galaxy: StarState, seed: number, n: number, fate: Fate | null, home: boolean, share: number, minutes: number, values: Values, env: EngineEnv): void {
  if (fate === null) return;
  let live = FATED_OF.get(galaxy);
  if (live === undefined || live.seed !== seed || live.n !== n) {
    if (live !== undefined) fatedRestore(live);
    const kind = STRUCTURE_OF.get(galaxy)?.kind ?? 'spiral';
    const events = fatedOf(seed, n, kind, galaxy.systems, fate, home);
    // (No fate this cycle, or FATED off: no store is opened.)
    live = newFatedLive(seed, n, events, galaxy.systems, events.length > 0 ? OMEGA_ATLAS.of(`fated-${seed}-${n}`) : null);
    FATED_OF.set(galaxy, live);
  }
  const near = CROWD_OF.get(galaxy)?.near;
  fatedStep(live, fatedSky(galaxy), share, minutes, { near: (k) => near?.has(k) === true, pointer: env.pointer, camera: galaxy.camera, w: galaxy.w, h: galaxy.h, random: env.random });
  // F5's drive window: only when the local drive has set it in the sky's thread (absent on the served site).
  const seen = (globalThis as Record<string, unknown>).__debaserFatedSeen;
  if (typeof seen === 'object' && seen !== null) Object.assign(seen, fatedSeen(live, fatedSky(galaxy), galaxy.camera, galaxy.w, galaxy.h), { visit: galaxy.visit === null ? null : { system: galaxy.visit.system, planet: galaxy.visit.planet } });
  // Standing on a world that has fallen into its sun: the visit goes to its sun, as a visit to a destroyed body ends.
  const visit = galaxy.visit;
  if (visit !== null && visit.planet >= 0 && fallen(live, visit.system, visit.planet)) goTo(galaxy, visit.system, values);
}

/** A press on a sinking body takes hold of it (true: the press goes no further). */
export function fatedPressAt(galaxy: StarState, x: number, y: number): boolean {
  const live = FATED_OF.get(galaxy);
  return live !== undefined && fatedPress(live, fatedSky(galaxy), x, y, galaxy.camera, galaxy.w, galaxy.h);
}

/** Whether a sinking body is in the hand (the galaxy's own step then gets no pointer). */
export const fatedHolding = (galaxy: StarState): boolean => fatedHeld(FATED_OF.get(galaxy));

// ---- F2: the marks, everywhere ----

/** The clock last seen by the marks (share, real ms), and until when the red ones are off (the clock fast or dragged). */
const CLOCK_OF = new WeakMap<StarState, MarksClock>();
/** The words of the FATED marks last made, by their key (`fatedOut`). */
const WORDS = new Map<string, FatedWords>();

/** What a FATED mark says besides its place: what it is, real seconds until it (past: negative), and how this reader stopped it (-1: not). */
export type FatedWords = { what: string; left: number; stopped: number };

/**
 * The galaxy's FATED marks as CRASH MARKS' candidates (X7's rule then picks which show), at the real clock `real` (ms); `now`
 * the galaxy's time and `rate` its seconds a real second, so a mark's time sits where the rule ages it.
 */
export function fatedCandidates(galaxy: StarState, now: number, rate: number, real: number): Candidate[] {
  WORDS.clear();
  const live = FATED_OF.get(galaxy);
  if (live === undefined || Number.isNaN(live.s) || !Number.isFinite(live.s)) return [];
  let clock = CLOCK_OF.get(galaxy);
  if (clock === undefined) CLOCK_OF.set(galaxy, (clock = { s: live.s, real, off: 0 }));
  const sky = fatedSky(galaxy);
  const out: Candidate[] = [];
  for (const m of fatedMarks(live, sky, live.s, live.minutes, redOn(clock, live.s, live.minutes, real))) {
    const e = m.event;
    const key = `fated:${e.id}`;
    WORDS.set(key, { what: whatWords(e, sky.systems, m.left <= 0), left: m.left, stopped: m.stopped });
    out.push({ key, soon: m.left > 0, weight: fatedWeight(e), x: m.x, y: m.y, z: m.z, system: e.system, who: [key, systemKey(e.system)], made: [], t: now + m.left * rate, words: ['FATED', targetWords(e, sky.systems)], fast: e.fast, outcome: e.kind === 'comet' ? (e.planet < 0 ? 'swallowed' : e.fast ? 'shattered' : 'merged') : e.kind === 'ring' ? 'shattered' : 'swallowed', n: 0 });
  }
  return out;
}

/** A shown mark's FATED words (undefined: not a FATED mark). */
export const fatedOut = (key: string): FatedWords | undefined => WORDS.get(key);

/** The orbit a held body started from, dotted. */
export function drawFated(galaxy: StarState, pixels: Uint32Array, palette: Palette, w: number, h: number): void {
  const live = FATED_OF.get(galaxy);
  if (live === undefined || live.hold === null) return;
  const white = dye(palette, 'white');
  const where = { sx: 0, sy: 0, depth: 0 };
  for (const p of heldRail(live, fatedSky(galaxy), 96)) {
    project(galaxy.camera, p.x, p.y, p.z, w, h, where);
    if (where.depth < NEAR_PLANE) continue;
    const [x, y] = [Math.floor(where.sx), Math.floor(where.sy)];
    if (x < 0 || x >= w || y < 0 || y >= h) continue;
    pixels[y * w + x] = mix(pixels[y * w + x], white, 0.75);
  }
}
