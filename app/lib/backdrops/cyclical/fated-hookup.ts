import { dye, mix, pixel, type EngineEnv, type Palette } from '../engine';
import type { Values } from '../knobs';
import { galaxyCameraOf, goTo, inFrameDrawn, moonDrawn, orbitTime, setGalaxyCamera, simTime, type StarState } from '../starfieldplus/sim';
import { GONE, type Free } from '../starfieldplus/powers';
import { ARM_MOST, GLARE_CELLS, glareCross, glareOf, ownCrossWeight } from '../starfieldplus/beacons';
import { drawnBy, drawnLast, hiddenByFollowed, pairPick, scratch } from '../starfieldplus/draw-lists';
import { BAYER } from '../starfieldplus/draw-marks';
import { onPage } from '../starfieldplus/on-page';
import { gearOfSystem, sunIn } from '../starfieldplus/whereabouts';
import { RATIOS } from '../starfieldplus/stretch';
import { livedBy, newSunNow, sunNow, SUNS_LIVE } from '../starfieldplus/sun-now';
import { EVERY_SUN } from '../starfieldplus/world-pace';
import { aimCamera, NEAR_PLANE, project } from '../starfieldplus/universe';
import { AFTER_S, WANDER_AT, WANDER_KEY } from './crash-go';
import { CROWD_OF, crowdGrains } from './crowd/hookup';
import { eclipseMark } from './next-eclipse';
import { ECLIPSE } from '../starfieldplus/terrain/eclipse-switch';
import { type Fate } from './fate';
import { systemKey, type Candidate } from './crash-log';
import { fatedOf, rehost, targetWords, whatWords, type FatedEvent } from './fated';
import { fallen, fatedCometAt, fatedCometKey, fatedGuard, fatedRestore, fatedGuide, fatedHeld, fatedMarks, fatedSeen, fatedPress, spikeMoonsOf, fatedStep, fatedMarkWeight, followStep, heldRail, newFatedLive, newFollow, redOn, wandererAt, type FatedLive, type Follow, type FatedSky, type MarksClock } from './fated-live';
import { OMEGA_ATLAS } from './omega-atlas';
import { spikeWords } from './spike-play';
import { STRUCTURE_OF } from './structure';
import { kelvinOf } from './variety';
import { wanderPlace } from './wander-play';

/**
 * FATED CRASHES' hook-up into OMEGA's galaxies (`dive.ts` calls these, one line each, marked FATED): each galaxy's list made
 * the first time it is stepped (from its seed, its cycle, its kind and its dot's fate), stepped on the cosmos's moment before
 * the galaxy's own step, a press tested for a sinking body before the sandbox has it, and a held body's old orbit drawn.
 */

export const FATED_OF = new WeakMap<StarState, FatedLive>();
const SKIES = new WeakMap<StarState, FatedSky>();
/** V4b: the galaxy a sandbox is of (a mark's flight asks where a second sun is by its sandbox), the ORBITS and GLOW knobs its picture is drawn with, and the ground the page shows where it draws nothing. */
const GALAXY_OF = new WeakMap<object, StarState>();
const KNOBS = new WeakMap<StarState, { orbits: number; glow: number; ground: number }>();
WANDER_AT.of = (sb, id) => {
  const galaxy = GALAXY_OF.get(sb);
  const live = galaxy === undefined ? undefined : FATED_OF.get(galaxy);
  return galaxy === undefined || live === undefined ? null : wandererAt(live, fatedSky(galaxy), id, true);
};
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
      // (ONE TIME: where its worlds and moons are, and the date a crash is written down with.)
      time: () => orbitTime(galaxy, EVERY_SUN),
      date: () => simTime(galaxy),
      // (SECTION 24: through the gear too, where the picture draws the world: `inFrameDrawn`.)
      frame: (p, k) => { inFrameDrawn(galaxy, p.x, p.y, p.z, k, p); },
      moon: (world, moon, k, p) => { moonDrawn(galaxy, world, moon, k, p, moon); },
      aged: (k) => galaxy.agedDwarf[k] === 1,
      geared: () => galaxy.features.omega === true && RATIOS.STARS !== 1,
    };
    SKIES.set(galaxy, sky);
  }
  return sky;
}

/** In the galaxy's stepper, before and after it moves everything (a guided comet). */
export const fatedBefore = (galaxy: StarState): void => fatedGuard(FATED_OF.get(galaxy), fatedSky(galaxy));
export const fatedAfter = (galaxy: StarState): void => fatedGuide(FATED_OF.get(galaxy), fatedSky(galaxy));

/** What a galaxy was dealt, while its second suns wait for the book of its suns. */
const DEALT = new WeakMap<FatedLive, FatedEvent[]>();
const comes = (e: FatedEvent): boolean => e.kind === 'pass' || e.kind === 'caught';
/** Whether its second suns are still waiting (for the checks and drives). */
export const fatedWaits = (galaxy: StarState): boolean => { const live = FATED_OF.get(galaxy); return live !== undefined && DEALT.has(live); };
/** The book is there: each second sun comes to a sun that burns while it is there (`rehost`). Asked before a new cycle's list is made, whose own book is not read yet. */
function hosted(galaxy: StarState, live: FatedLive | undefined, fate: Fate): void {
  const dealt = live === undefined ? undefined : DEALT.get(live);
  const lived = dealt === undefined ? null : livedBy(galaxy);
  if (live === undefined || dealt === undefined || lived === null) return;
  const at = newSunNow();
  const shines = (k: number, f: number): boolean => { const sun = sunNow(lived.book, k, f, at); return sun.state === 'shining' && sun.light > 0.99; };
  live.all = rehost(dealt, galaxy.systems, (k, from, to) => shines(k, from) && shines(k, to), Number.isNaN(fate.swallow) ? 1 : Math.min(1, fate.swallow));
  live.cappedFor = Number.NaN;
  DEALT.delete(live);
}

/**
 * One step of a galaxy's fate: `seed` and `n` its galaxy and cycle, `fate` its dot's (null: a galaxy put in by hand, which has
 * none), `share` the cosmos's moment as a share of its cycle, `home` whether it is HOME. (HOME's `fate` is
 * its own dot's whichever of the web's dots you came in by, `lifeDotOf`, so its list is the same for everyone and at any moment.)
 */
export function fatedOmega(galaxy: StarState, seed: number, n: number, fate: Fate | null, home: boolean, share: number, minutes: number, values: Values, env: EngineEnv, going: string | null = null): void {
  if (fate === null) return;
  let live = FATED_OF.get(galaxy);
  hosted(galaxy, live, fate);
  if (live === undefined || live.seed !== seed || live.n !== n) {
    if (live !== undefined) fatedRestore(live);
    // HOME's systems are THE universe, made once a page and shared by every HOME entered: the fate last written onto them
    // (sinking moons, falling worlds) put back first, so every list is made from the systems as made (F1: everyone sees
    // the same crashes; 2026-12-12, an old HOME's sinkings changed the next HOME's list).
    const was = WRITTEN.get(galaxy.systems);
    if (was !== undefined && was !== live) fatedRestore(was);
    const kind = STRUCTURE_OF.get(galaxy)?.kind ?? 'spiral';
    const events = fatedOf(seed, n, kind, galaxy.systems, fate, home);
    // (No fate this cycle, or FATED off: no store is opened.)
    live = newFatedLive(seed, n, events, galaxy.systems, events.length > 0 ? OMEGA_ATLAS.of(`fated-${seed}-${n}`) : null, [fate.ignite, Number.isNaN(fate.swallow) ? Infinity : fate.swallow]);
    FATED_OF.set(galaxy, live);
    WRITTEN.set(galaxy.systems, live);
    // (Its second suns wait till the book of its suns is read, some steps on: then each comes to one that burns. A galaxy with no book has them as they were dealt.)
    if (SUNS_LIVE.on && !home && galaxy.portrait?.field !== undefined && Number.isFinite(fate.ignite) && events.some(comes)) {
      DEALT.set(live, events);
      live.all = live.events = events.filter((e) => !comes(e));
    }
  }
  GALAXY_OF.set(galaxy.sb, galaxy);
  KNOBS.set(galaxy, { orbits: Number(values.orbits) / 100, glow: Number(values.glow) / 100, ground: env.ground ?? pixel(0, 0, 0) });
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
  // (A TRUE ECLIPSE: the next one hangs there as a fated event does, where a fate stands or not.)
  const eclipse = ECLIPSE.on ? eclipseMark(galaxy, now, (galaxy.simRate ?? rate) * galaxy.ease, real) : null, out: Candidate[] = eclipse === null ? [] : [eclipse.candidate];
  if (eclipse !== null) WORDS.set(eclipse.candidate.key, { what: eclipse.what, left: eclipse.left, stopped: -1 });
  if (live === undefined || Number.isNaN(live.s) || !Number.isFinite(live.s)) return out;
  let clock = CLOCK_OF.get(galaxy);
  if (clock === undefined) CLOCK_OF.set(galaxy, (clock = { s: live.s, real, off: 0 }));
  const sky = fatedSky(galaxy);
  // The soonest red one drawn last, on top where two meet (drive 32: at the far view a fall 43 s off and a ring 3 minutes
  // off sat on the same cell, and the ring's covered the fall's); the purple ones already end with the latest.
  const marks = fatedMarks(live, sky, live.s, live.minutes, redOn(clock, live.s, live.minutes, real));
  for (const m of [...marks.filter((x) => x.left <= 0), ...marks.filter((x) => x.left > 0).reverse()]) {
    const e = m.event;
    const key = `fated:${e.id}`;
    // (V4b: a second sun there now says what it is doing: `CAUGHT 6 MIN AGO · LEAVES IN 9`.)
    WORDS.set(key, { what: m.now === undefined ? whatWords(e, sky.systems, m.left <= 0) : `${targetWords(e, sky.systems)} · ${m.now.words}`, left: m.left, stopped: m.stopped });
    // A comet flying on its path is named by its loose body's key, twice, so X3's flight follows the comet itself in, held
    // still on the screen (Luke's (b), 2026-12-12; midway to its sun it swung round the screen as it came).
    const comet = fatedCometKey(live, e.id);
    // V4b: a second sun that is there is still going on: its mark stays red till it goes, and the flight to it keeps both suns in view till then (or till it has been let go of: a moment more, then the camera glides back).
    const on = m.now !== undefined;
    const until = on ? Math.min(STAYS_S, Math.max(0, m.now!.ends - AFTER_S)) : m.left;
    out.push({ key, soon: on || m.left > 0, weight: fatedMarkWeight(e, on || m.left > 0), x: m.x, y: m.y, z: m.z, system: e.system, who: m.there ? [WANDER_KEY + e.id, systemKey(e.system)] : comet === null ? [key, systemKey(e.system)] : [comet, comet], made: [], t: now + until * rate, words: ['FATED', targetWords(e, sky.systems)], fast: e.fast, outcome: e.kind === 'comet' ? (e.planet < 0 ? 'swallowed' : e.fast ? 'shattered' : 'merged') : e.kind === 'ring' ? 'shattered' : 'swallowed', n: 0 });
  }
  return out;
}

/** (One that stays has no end of its own: a day, longer than any cycle.) */
const STAYS_S = 86_400;

/** A shown mark's FATED words (undefined: not a FATED mark). */
export const fatedOut = (key: string): FatedWords | undefined => WORDS.get(key);

/** The orbit a held body started from, dotted; and V4b's second suns, what the picture itself cannot say of them. */
export function drawFated(galaxy: StarState, pixels: Uint32Array, palette: Palette, w: number, h: number): void {
  const live = FATED_OF.get(galaxy);
  if (live === undefined) return;
  if (live.wanderers.size > 0) drawSuns(galaxy, live, pixels, palette, w, h);
  if (live.hold === null) return;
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

/** How many dots the wide orbit of a caught sun is, and how strong they are at ORBITS 100. */
const RAIL_DOTS = 180;
const RAIL_LIGHT = 0.8;
/**
 * The glow round a second sun, dithered as the first sun's: as wide on the screen as HALO_WIDE of its system's outermost orbit is
 * there, never under or over HALO_CELLS (a sun has to be told from the stars behind it, whose crosses are as big as its own),
 * and how strong it is beside it. Its cross is CROSS_LONG times what a sun of its light has in its own system.
 */
const HALO_WIDE = 0.45;
const HALO_CELLS: readonly [number, number] = [18, 48];
const HALO_LIGHT = 0.5;
const CROSS_LONG = 1.5;
/** One whose first sun is gone shows whole once its orbit is this many cells across to its sun. */
const ALONE_CELLS = 12;
const seenAt = { sx: 0, sy: 0, depth: 0 };

/** The bodies the last picture drew nearer than `depth` that reach within `far` cells of (`x`, `y`): few, so a glow asks only them. */
const nearer: number[] = [];
function findNearer(x: number, y: number, far: number, depth: number): void {
  const s = scratch;
  nearer.length = 0;
  for (let n = 0; n < drawnLast.is; n += 1) if (s.depth[n] < depth * (1 - 1e-6) && Math.abs(x - s.sx[n]) <= far + s.rad[n] + 1 && Math.abs(y - s.sy[n]) <= far + s.rad[n] + 1) nearer.push(n);
}
/** Whether one of them, nearer than `depth`, covers cell (`x`, `y`). */
function covered(x: number, y: number, depth: number): boolean {
  const s = scratch;
  for (const n of nearer) {
    const [dx, dy, r] = [x + 0.5 - s.sx[n], y + 0.5 - s.sy[n], Math.max(0.71, s.rad[n])];
    if (s.depth[n] < depth * (1 - 1e-6) && dx * dx + dy * dy <= r * r) return true;
  }
  return false;
}

/** The darkest of the four cells round (`x`, `y`), an empty one as the ground: what is behind a star that is one cell. */
function behind(pixels: Uint32Array, w: number, h: number, x: number, y: number, empty: number): number {
  let [best, least] = [pixels[y * w + x], Infinity];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h) continue;
    const c = pixels[(y + dy) * w + x + dx] || empty;
    const light = (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
    if (light < least) [best, least] = [c, light];
  }
  return best;
}

/**
 * V4b: over the picture, for each second sun there: how BRIGHT it is (the picture draws a sun of any size as a whole cell of its
 * colour; one still brightening shows its share of that over what is behind it), its cross and its glow (as the first sun has;
 * a second sun's own disc is under a cell from most places), and the dotted orbit a caught one is on. Nothing is laid over a
 * body that is in front of it.
 */
function drawSuns(galaxy: StarState, live: FatedLive, pixels: Uint32Array, palette: Palette, w: number, h: number): void {
  if (drawnBy.is !== galaxy) return;
  // (`empty`: a cell nothing is drawn in is 0, and the page's own ground shows there: light is laid over that, never over black.)
  const { orbits, glow, ground: empty } = KNOBS.get(galaxy) ?? { orbits: 1, glow: 1, ground: pixel(0, 0, 0) };
  const sky = fatedSky(galaxy);
  const s = scratch;
  const ground = galaxy.visit?.terrain ?? null;
  for (const one of live.wanderers.values()) {
    if (one.now === null || one.suns === null) continue;
    const k = one.w.event.system;
    const { rail } = one.now;
    const which = -(k * 4 + one.suns.length);
    let n = 0;
    while (n < drawnLast.is && !(s.kind[n] === 0 && s.which[n] === which)) n += 1;
    const sun = wandererAt(live, sky, one.w.event.id);
    if (sun !== null) sky.frame?.(sun, k);
    // (Its first sun taken away, swallowed or off its rails on the EDIT card: the picture draws no system there, so it is put here, a star of its
    // own colour, fading in with how wide its orbit is on the screen: from far off nothing is there.)
    const alone = galaxy.sb.how[k] === GONE && sun !== null;
    if (alone) project(galaxy.camera, sun.x, sun.y, sun.z, w, h, seenAt);
    const light = one.now.light * (alone ? Math.min(1, (gearOfSystem(galaxy, k, sunIn(galaxy)) * one.w.near * galaxy.camera.focal) / Math.max(NEAR_PLANE, seenAt.depth) / ALONE_CELLS) : 1);
    if (n < drawnLast.is || (alone && seenAt.depth >= NEAR_PLANE)) {
      const [x, y, r, depth, ink] = alone
        ? [Math.floor(seenAt.sx), Math.floor(seenAt.sy), 0, seenAt.depth, dye(palette, 'salmon')]
        : [Math.floor(s.sx[n]), Math.floor(s.sy[n]), s.rad[n], s.depth[n], s.colour[n]];
      findNearer(x, y, HALO_CELLS[1], depth);
      // (From the ground of a world, whose land the picture lays over what is behind it: seen where its own cell still is, a star and no glow.)
      const hidden = ground !== null ? x < 0 || x >= w || y < 0 || y >= h || pixels[y * w + x] !== ink : covered(x, y, depth) || (sun !== null && hiddenByFollowed(galaxy.camera, sun.x, sun.y, sun.z));
      if (!hidden) {
        if ((light < 1 || alone) && r < 0.9 && x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = onPage(mix(behind(pixels, w, h, x, y, empty), ink, light), empty);
        const shown = ground !== null ? 0 : light * ownCrossWeight(r) * Math.min(1, glow * 1.8);
        if (shown > 0) {
          const over = (px: number, py: number, part: number): void => {
            if (px < 0 || px >= w || py < 0 || py >= h || covered(px, py, depth)) return;
            if (part <= 0) return;
            // (NEVER DARKER: over a brighter star it takes nothing from it.)
            const under = pixels[py * w + px] || empty;
            pixels[py * w + px] = onPage(mix(under, ink, part), under);
          };
          const wide = gearOfSystem(galaxy, k, sunIn(galaxy)) * one.w.outer * HALO_WIDE * galaxy.camera.focal;
          const halo = Math.min(HALO_CELLS[1], Math.max(HALO_CELLS[0], wide / depth));
          const out = Math.ceil(halo);
          for (let dy = -out; dy <= out; dy += 1) for (let dx = -out; dx <= out; dx += 1) {
            const part = shown * HALO_LIGHT * Math.max(0, 1 - Math.hypot(dx, dy) / halo) ** 2;
            // (In steps of the 4 x 4 dither: no ring shows where it ends.)
            if (part > 0 && (dx !== 0 || dy !== 0)) over(x + dx, y + dy, Math.floor(part * 16 + BAYER[((x + dx) & 3) + (((y + dy) & 3) << 2)]) / 16);
          }
          const glare = glareOf(one.w.radius, kelvinOf(one.w.heat), 1);
          const cells = glareCross(GLARE_CELLS, Math.min(ARM_MOST, glare.arm * CROSS_LONG) * light, shown);
          for (let c = 0; c < cells; c += 1) over(x + GLARE_CELLS.dx[c], y + GLARE_CELLS.dy[c], GLARE_CELLS.w[c]);
        }
      }
    } else if (light < 1) {
      // Far off a pair is two cells: this sun's own is the one put down as its system's last sun (never one that system was born with).
      for (let i = pairPick.n - 1; i >= 0; i -= 1) {
        if (pairPick.k[i] !== k || pairPick.c[i] !== one.suns.length - 1) continue;
        const [x, y] = [Math.floor(pairPick.sx[i]), Math.floor(pairPick.sy[i])];
        if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = onPage(mix(behind(pixels, w, h, x, y, empty), pixels[y * w + x], light), empty);
        break;
      }
    }
    if (rail <= 0 || orbits <= 0 || ground !== null || n >= drawnLast.is && galaxy.visit?.system !== k) continue;
    findNearer(w / 2, h / 2, w, Infinity);
    const ink = dye(palette, 'white');
    const system = one.system;
    const off = galaxy.sb.off;
    for (let i = 0; i < RAIL_DOTS; i += 1) {
      const p = wanderPlace(one.w, one.w.near, (i / RAIL_DOTS) * Math.PI * 2);
      [p.x, p.y, p.z] = [p.x + system.x + off[k * 3], p.y + system.y + off[k * 3 + 1], p.z + system.z + off[k * 3 + 2]];
      sky.frame?.(p, k);
      project(galaxy.camera, p.x, p.y, p.z, w, h, seenAt);
      const [x, y] = [Math.floor(seenAt.sx), Math.floor(seenAt.sy)];
      if (seenAt.depth < NEAR_PLANE || x < 0 || x >= w || y < 0 || y >= h || covered(x, y, seenAt.depth)) continue;
      pixels[y * w + x] = onPage(mix(pixels[y * w + x] || empty, ink, RAIL_LIGHT * rail * Math.min(1, orbits)), empty);
    }
  }
}
