import { dye, mix, type EngineEnv, type Palette } from '../engine';
import type { Values } from '../knobs';
import { galaxyCameraOf, goTo, inFrameDrawn, moonDrawn, setGalaxyCamera, simTime, type StarState } from '../starfieldplus/sim';
import type { Free } from '../starfieldplus/powers';
import { RATIOS } from '../starfieldplus/stretch';
import { aimCamera, NEAR_PLANE, project } from '../starfieldplus/universe';
import { CROWD_OF, crowdGrains } from './crowd/hookup';
import { type Fate } from './fate';
import { systemKey, type Candidate } from './crash-log';
import { fatedOf, targetWords, whatWords } from './fated';
import { fallen, fatedCometAt, fatedCometKey, fatedGuard, fatedRestore, fatedGuide, fatedHeld, fatedMarks, fatedSeen, fatedPress, spikeMoonsOf, fatedStep, fatedMarkWeight, followStep, heldRail, newFatedLive, newFollow, redOn, type FatedLive, type Follow, type FatedSky, type MarksClock } from './fated-live';
import { OMEGA_ATLAS } from './omega-atlas';
import { spikeWords } from './spike-play';
import { STRUCTURE_OF } from './structure';

/**
 * FATED CRASHES' hook-up into OMEGA's galaxies (`dive.ts` calls these, one line each, marked FATED): each galaxy's list made
 * the first time it is stepped (from its seed, its cycle, its kind and its dot's fate), stepped on the cosmos's moment before
 * the galaxy's own step, a press tested for a sinking body before the sandbox has it, and a held body's old orbit drawn.
 */

export const FATED_OF = new WeakMap<StarState, FatedLive>();
const SKIES = new WeakMap<StarState, FatedSky>();
/** The fate last written onto a set of systems (one HOME's universe is every HOME's). */
const WRITTEN = new WeakMap<object, FatedLive>();

/** The galaxy as fate reads it (its systems, sandbox and time, read through so a CLEAR's new arrays are seen). */
export function fatedSky(galaxy: StarState): FatedSky {
  let sky = SKIES.get(galaxy);
  if (sky === undefined) {
    // (G1: `frame` and `geared`, so a press, the hold, the drive window's marks land where the picture draws each system.)
    sky = {
      get systems() { return galaxy.systems; },
      get sb() { return galaxy.sb; },
      time: () => simTime(galaxy),
      // (SECTION 24: through the gear too, where the picture draws the world: `inFrameDrawn`.)
      frame: (p, k) => { inFrameDrawn(galaxy, p.x, p.y, p.z, k, p); },
      moon: (world, moon, k, p) => { moonDrawn(galaxy, world, moon, k, p, moon); },
      geared: () => galaxy.features.omega === true && RATIOS.STARS !== 1,
    };
    SKIES.set(galaxy, sky);
  }
  return sky;
}

/** In the galaxy's stepper, before and after it moves everything (a guided comet). */
export const fatedBefore = (galaxy: StarState): void => fatedGuard(FATED_OF.get(galaxy), fatedSky(galaxy));
export const fatedAfter = (galaxy: StarState): void => fatedGuide(FATED_OF.get(galaxy), fatedSky(galaxy));

/**
 * One step of a galaxy's fate: `seed` and `n` its galaxy and cycle, `fate` its dot's (null: a galaxy put in by hand, which has
 * none), `share` the cosmos's moment as a share of its cycle, `home` HOME's own dot's fate, or null when it is not HOME. The web has
 * several ways into HOME, each a dot with a life of its own, and one may be taken while another is not: the list is dealt by HOME's own
 * dot whichever way you came in, so it is the same for everyone and at any moment; what of it happens is what falls in the life of yours.
 */
export function fatedOmega(galaxy: StarState, seed: number, n: number, fate: Fate | null, home: Fate | null, share: number, minutes: number, values: Values, env: EngineEnv, going: string | null = null): void {
  if (fate === null) return;
  let live = FATED_OF.get(galaxy);
  if (live === undefined || live.seed !== seed || live.n !== n) {
    if (live !== undefined) fatedRestore(live);
    // HOME's systems are THE universe, made once a page and shared by every HOME entered: the fate last written onto them
    // (sinking moons, falling worlds) put back first, so every list is made from the systems as made (F1: everyone sees
    // the same crashes; 2026-12-12, an old HOME's sinkings changed the next HOME's list).
    const was = WRITTEN.get(galaxy.systems);
    if (was !== undefined && was !== live) fatedRestore(was);
    const kind = STRUCTURE_OF.get(galaxy)?.kind ?? 'spiral';
    const events = fatedOf(seed, n, kind, galaxy.systems, home ?? fate, home !== null);
    // (No fate this cycle, or FATED off: no store is opened.)
    live = newFatedLive(seed, n, events, galaxy.systems, events.length > 0 ? OMEGA_ATLAS.of(`fated-${seed}-${n}`) : null, [fate.ignite, Number.isNaN(fate.swallow) ? Infinity : fate.swallow]);
    FATED_OF.set(galaxy, live);
    WRITTEN.set(galaxy.systems, live);
  }
  const near = CROWD_OF.get(galaxy)?.near;
  // `going`: the key of the mark X3's flight is on. A FATED mark's flight shows its system, though CROWD looks before the
  // flight puts the camera there: that system is near (Luke's (b), 2026-12-12).
  const shown = going === null ? -1 : (live.events.find((e) => `fated:${e.id}` === going)?.system ?? -1);
  const crowd = CROWD_OF.get(galaxy);
  fatedStep(live, fatedSky(galaxy), share, minutes, { near: (k) => k === shown || near?.has(k) === true, pointer: env.pointer, camera: galaxy.camera, w: galaxy.w, h: galaxy.h, random: env.random, ...(crowd === undefined ? {} : { wreck: crowdGrains(crowd, galaxy) }) });
  // F5's drive window: only when the local drive has set it in the sky's thread (absent on the served site).
  const seen = (globalThis as Record<string, unknown>).__debaserFatedSeen;
  if (typeof seen === 'object' && seen !== null) Object.assign(seen, fatedSeen(live, fatedSky(galaxy), galaxy.camera, galaxy.w, galaxy.h), { visit: galaxy.visit === null ? null : { system: galaxy.visit.system, planet: galaxy.visit.planet }, near: near === undefined ? [] : [...near.keys()], flown: [...live.flown], follow: FOLLOWS.has(galaxy), kept: keptSeen(galaxy), minutes: live.minutes, list: live.events.map((e) => ({ id: e.id, kind: e.kind, at: e.at, system: e.system, planet: e.planet, target: targetWords(e, galaxy.systems) })), cam: [galaxy.camera.x, galaxy.camera.y, galaxy.camera.z, galaxy.camera.yaw, galaxy.camera.pitch] });
  // Standing on a world that has fallen into its sun: the visit goes to its sun, as a visit to a destroyed body ends.
  const visit = galaxy.visit;
  if (visit !== null && visit.planet >= 0 && fallen(live, visit.system, visit.planet)) goTo(galaxy, visit.system, values);
}

/** V4c: the words for planet `p` of system `k` mid-spike (how many of its moons are lumps, real minutes left); '' when none is being played. */
export function fatedSpikeWords(galaxy: StarState, k: number, p: number): string {
  const live = FATED_OF.get(galaxy);
  if (live === undefined) return '';
  for (const [id, sp] of live.spikes) {
    const e = live.events.find((x) => x.id === id);
    if (e !== undefined && e.system === k && e.planet === p && !live.stopped.has(id)) return spikeWords(sp, e, sp.u);
  }
  return '';
}

/**
 * V4c, for L1's MOON HALO (coordinator-1211, 2026-12-13): planet `p` of system `k`'s moons now as the list has them
 * (`spikeMoons`: the moons it was made with, less the struck one, plus the lumps still there), or null when no spike is being
 * played on it (read `planet.moons` then). The same number its hover words say.
 */
export function spikeMoonsNow(galaxy: StarState, k: number, p: number): number | null {
  const live = FATED_OF.get(galaxy);
  const planet = galaxy.systems[k]?.planets[p];
  return live === undefined || planet === undefined ? null : spikeMoonsOf(live, planet, k, p);
}

/** A press on a sinking body takes hold of it (true: the press goes no further). */
export function fatedPressAt(galaxy: StarState, x: number, y: number): boolean {
  const live = FATED_OF.get(galaxy);
  return live !== undefined && fatedPress(live, fatedSky(galaxy), x, y, galaxy.camera, galaxy.w, galaxy.h);
}

/** A press on the flying FATED comet: it is taken as a SHIFT press takes a body (Luke, 2026-12-12, "Yes, plain press"). Not on the terrain camera. */
export function fatedCometPress(galaxy: StarState, x: number, y: number): boolean {
  const live = FATED_OF.get(galaxy);
  return live !== undefined && (galaxy.visit?.terrain ?? null) === null && fatedCometAt(live, x, y);
}

// ---- "Stay on the comet" (Luke, 2026-12-12): the camera on a FATED comet taken by hand (`followStep`) ----

const FOLLOWS = new WeakMap<StarState, Follow>();

/** The followed comet's loose body, alive (null: none, or it is gone). */
function followed(galaxy: StarState): Free | null {
  const f = FOLLOWS.get(galaxy);
  return f === undefined ? null : (galaxy.sb.free.find((b) => b.alive && b.id === f.id) ?? null);
}

/** (The drive window: where the followed comet was drawn, cells; else the comet caught off its path.) */
function keptSeen(galaxy: StarState): { x: number; y: number } | null {
  const b = followed(galaxy) ?? FATED_OF.get(galaxy)?.guided?.body ?? null;
  return b === null || !b.alive || Number.isNaN(b.sx) ? null : { x: b.sx, y: b.sy };
}

/** A press on the comet already followed (taken again by a plain press, as the first time). */
export function fatedFollowAt(galaxy: StarState, x: number, y: number): boolean {
  const b = followed(galaxy);
  return b !== null && !Number.isNaN(b.sx) && Math.hypot(b.sx - x, b.sy - y) < Math.max(4, b.sr + 2);
}

/** The comet just pressed (the flying one, or the one followed) followed from where the camera is now. */
export function fatedFollowTake(galaxy: StarState): void {
  const b = followed(galaxy) ?? FATED_OF.get(galaxy)?.guided?.body ?? null;
  if (b === null || !b.alive || b.id === undefined || FOLLOWS.get(galaxy)?.id === b.id) return;
  // G1: the comet is followed in the galaxy's own numbers (it flies in the open between systems).
  FOLLOWS.set(galaxy, newFollow(b.id, galaxyCameraOf(galaxy), b));
}

/** Whether a comet is being followed (HOME's drift leaves the view to the follow). */
export const fatedFollowing = (galaxy: StarState): boolean => FOLLOWS.has(galaxy);

/** The follow ended (a key, a pan, another flight): true when there was one, so the camera is glided back. */
export function fatedFollowEnd(galaxy: StarState): boolean {
  return FOLLOWS.delete(galaxy);
}

function putFollow(galaxy: StarState, f: Follow): void {
  setGalaxyCamera(galaxy, { x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch });
  aimCamera(galaxy.camera);
}

/** `StarState.turn`, wrapped: the followed camera put back before the hand moves what it holds, so the comet stays under it. */
export const fatedTurn = (turn: (galaxy: StarState) => void) => (galaxy: StarState): void => {
  turn(galaxy);
  const f = FOLLOWS.get(galaxy);
  if (f !== undefined) putFollow(galaxy, f);
};

/** After the galaxy's step: the follow on (true: it ended now, the comet gone or the ground camera on, so the camera is glided back). */
export function fatedFollowStep(galaxy: StarState): boolean {
  const f = FOLLOWS.get(galaxy);
  if (f === undefined) return false;
  const b = followed(galaxy);
  if (b === null || (galaxy.visit?.terrain ?? null) !== null) return FOLLOWS.delete(galaxy);
  followStep(f, b, galaxy.sb.grab !== null && galaxy.sb.grab.body === b, 1 / 60);
  putFollow(galaxy, f);
  galaxy.velocity = 0;
  return false;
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
  // The soonest red one drawn last, on top where two meet (drive 32: at the far view a fall 43 s off and a ring 3 minutes
  // off sat on the same cell, and the ring's covered the fall's); the purple ones already end with the latest.
  const marks = fatedMarks(live, sky, live.s, live.minutes, redOn(clock, live.s, live.minutes, real));
  for (const m of [...marks.filter((x) => x.left <= 0), ...marks.filter((x) => x.left > 0).reverse()]) {
    const e = m.event;
    const key = `fated:${e.id}`;
    WORDS.set(key, { what: whatWords(e, sky.systems, m.left <= 0), left: m.left, stopped: m.stopped });
    // A comet flying on its path is named by its loose body's key, twice, so X3's flight follows the comet itself in, held
    // still on the screen (Luke's (b), 2026-12-12; midway to its sun it swung round the screen as it came).
    const comet = fatedCometKey(live, e.id);
    out.push({ key, soon: m.left > 0, weight: fatedMarkWeight(e, m.left > 0), x: m.x, y: m.y, z: m.z, system: e.system, who: comet === null ? [key, systemKey(e.system)] : [comet, comet], made: [], t: now + m.left * rate, words: ['FATED', targetWords(e, sky.systems)], fast: e.fast, outcome: e.kind === 'comet' ? (e.planet < 0 ? 'swallowed' : e.fast ? 'shattered' : 'merged') : e.kind === 'ring' ? 'shattered' : 'swallowed', n: 0 });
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
  // (G1: the rail where the picture has its body, whichever ruler the camera is in: `heldRail`'s own framing.)
  for (const p of heldRail(live, fatedSky(galaxy), 96, true)) {
    project(galaxy.camera, p.x, p.y, p.z, w, h, where);
    if (where.depth < NEAR_PLANE) continue;
    const [x, y] = [Math.floor(where.sx), Math.floor(where.sy)];
    if (x < 0 || x >= w || y < 0 || y >= h) continue;
    pixels[y * w + x] = mix(pixels[y * w + x], white, 0.75);
  }
}
