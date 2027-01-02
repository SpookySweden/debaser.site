import type { EngineEnv, Reading } from '../engine';
import type { Values } from '../knobs';
import { DWARF, GONE, WHOLE } from '../starfieldplus/powers';
import { coreOf, setCore } from '../starfieldplus/skydial';
import { goTo, type StarState } from '../starfieldplus/sim';
import { livedBy, livesIn, newSunNow, sunNow } from '../starfieldplus/sun-now';
import type { StarSystem } from '../starfieldplus/universe';
import { inVault } from '../starfieldplus/mix';
import { bookOf, STEPS, type Book } from './book';
import { bookInput, readingBook } from './book-held';
import { cycleAt, SPREAD_TO, STILL_FROM } from './cycle';
import { bookFor, gathersAlong, laidInto, ownAt, patternOf, paceToOutlast, readAt, readHeld, stands, sunOfBook, type Held, type OwnBook } from './device';
import { DEVICE_READING, DEVICE_SAYS, WHERE, type DeviceAnswer } from './device-switch';
import { dotInVault, dotPlace, galaxyOf, layFor, leave, lifeOf, mistAt, PLACE_OF, sceneIn, sceneOut, shareNow, skyNow, type OmegaState } from './dive';
import { fateOf, newFate, type Place } from './fate';
import type { Field } from './field';
import { enterGalaxy, galaxySeed, leaveGalaxy, rememberGalaxy, specOf, specOfDot } from './galaxies';
import { LAYOUT_VERSION } from './layout';
import { dotToWatch } from './opening-inside';
import { mapSpread, trueRails } from './drawing-out';
import type { SimClock } from './sandbox';
import { newRewind } from './sandbox-rewind';
import { putBack, readSky, type ScenePart } from './scene-live';
import { cyclicalEngine, minutesOf, momentOf, openCam, ZOOM } from './sim';
import { STRUCTURE_OF } from './structure';
import { THROUGH } from './through-switch';
import { goneAt, HELD, WAY_OUT } from './way-out';

/**
 * THE DEVICE, the sky's half (its law: `device.ts`; `?device=1`, SANDBOX only). `dive.ts` calls in here at a few places, each of which does nothing while there is no record (`OmegaState.device`), and there is none until the
 * page sends one.
 *
 * WITHIN one is in a galaxy's sky like any other (`StarState`), followed by its own sun and no other. While its galaxy is still on the map that whole sky is round it, and only its own sun goes by the shell's clock (`ownSun`).
 * Once its galaxy is gone (`goneAt`, whoever says so: a hole, the edge of the dark, the end, the turn) nobody is put out, as anybody else is: the sky is made again with that one system in it, and what shines in from the map: the
 * last galaxies, the dark, the next opening and its soup, the next universe's galaxies.
 * OUTSIDE its place is empty: in its own galaxy that system is not there (`emptied`).
 * IN THE NEXT UNIVERSE its pattern has grown in the galaxy at its place, whoever goes there by whatever way (`laidHere`): the look ahead is that very universe, and no picture of one.
 */

export type DeviceSky = {
  held: Held | null;
  inside: boolean;
  /** Within, and its galaxy is no more. */
  alone: boolean;
  /** Looking at where its pattern has grown. */
  ahead: boolean;
  /** What its galaxy held when one was last within, and where it stood: newer than the page's record. */
  kept: ScenePart | null;
  place: { x: number; y: number };
  /** How far on in its life its galaxy was when it went: its worlds keep the colours they had then. */
  was: Place | null;
  /** Its galaxy's systems, as they were handed to it (what was done to them on their rails is on them). */
  systems: readonly StarSystem[] | null;
  book: OwnBook | null;
  /** The universe its sky was last made from, and steps since the map was last brought up to now. */
  sky: object | null;
  tick: number;
  answer: DeviceAnswer | null;
};
const newDevice = (): DeviceSky => ({ held: null, inside: false, alone: false, ahead: false, kept: null, place: { x: 0, y: 0 }, was: null, systems: null, book: null, sky: null, tick: 0, answer: null });

/** From this far out (the visit's zoom: 1 is the whole system in view) one is out of the shell. */
export const SHELL_AT = 8;
/** The next universe's galaxies are looked for on its map once it has spread, a little before the first light. */
const SKY_FROM = 0.2;
/** The map is out of sight from within, and brought up to now so often (steps). */
const MAP_EVERY = 60;

const nowOf = (state: OmegaState, values: Values): { n: number; f: number } => cycleAt(momentOf(state.cosmos), minutesOf(values), state.cosmos.offset);
const mapNow = (state: OmegaState, values: Values, env: EngineEnv): void => cyclicalEngine.step(state.cosmos, values, { ...env, pointer: null });

/* ---------------------------------------------------------------- its galaxy on the map */

/** Which dot of a universe holds galaxy `seed` (-1: none), looked for once. */
const DOTS = new WeakMap<object, Map<number, number>>();
function dotOf({ cosmos }: OmegaState, seed: number): number {
  const { cycle, u, n } = cosmos;
  let known = DOTS.get(cycle);
  if (known === undefined) DOTS.set(cycle, (known = new Map()));
  const had = known.get(seed);
  if (had !== undefined) return had;
  let dot = -1;
  for (let i = 0; i < cycle.matter.n && dot < 0; i += 1) if (galaxySeed(u, n, cycle.matter, i) === seed) dot = i;
  known.set(seed, dot);
  return dot;
}
/** Whether the universe there is now is the one it was sealed in. */
const ownUniverse = (state: OmegaState, held: Held, values: Values): boolean => state.cosmos.n === held.n && minutesOf(values) === held.minutes && THROUGH.line === held.line;
/** Whether the universe there is now is the one it was let or laid into. */
const inItsNew = (state: OmegaState, held: Held, values: Values): boolean => state.cosmos.n === held.into && minutesOf(values) === held.minutes && THROUGH.line === held.line;
/** The share of that universe's cycle it was let in at. */
const letInAt = (held: Held): number => cycleAt(held.at, held.minutes).f;
/** Which system of the galaxy one is in it is, while it is there: within, its own; let in, the one it was let in as; else -1. */
function seatOf(state: OmegaState, d: DeviceSky, held: Held, values: Values): number {
  if (d.inside) return held.k;
  return held.state === 'open' && held.to?.seed === state.seed && inItsNew(state, held, values) ? held.to.slot : -1;
}
/** The dot of its galaxy while that is on the map; -1: it is not, any more. */
function dotStill(state: OmegaState, held: Held, values: Values): number {
  if (!ownUniverse(state, held, values)) return -1;
  const dot = dotOf(state, held.seed);
  return dot < 0 || goneAt(lifeOf(state.cosmos, dot), nowOf(state, values)) ? -1 : dot;
}

/* ---------------------------------------------------------------- into the shell and out of it */

const LONELY = new WeakMap<Values, Values>();
/** The knobs for a sky with nothing of a galaxy in it: no band, no far stars, no clouds, no holes, no shooting stars. */
export function lonelyValues(values: Values): Values {
  let lonely = LONELY.get(values);
  if (lonely === undefined) LONELY.set(values, (lonely = { ...values, galaxy: 0, stars: 0, nebulae: 0, moments: 0, holes: 0, dust: 0, systems: 320 }));
  return lonely;
}

/** The same, over the knobs as its galaxy last had them. */
const LAST: { values: Values | null; was: Place | null; laid: Values } = { values: null, was: null, laid: {} };
export function aloneValues({ device, seed }: OmegaState, values: Values): Values {
  const was = device?.was ?? null;
  if (was === null) return lonelyValues(values);
  if (LAST.values !== values || LAST.was !== was) Object.assign(LAST, { values, was, laid: lonelyValues(layFor(was, seed, values).laid) });
  return LAST.laid;
}

/** What is within, kept as a scene is. */
function keepWithin(state: OmegaState, d: DeviceSky): void {
  const { held } = d;
  if (held === null || state.galaxy === null || state.seed !== held.seed) return;
  d.kept = sceneOut(state);
  // (By itself it has no galaxy's hour any more: the one it had when that went.)
  if (d.alone && d.kept.sky.galaxy !== null) d.kept.sky.galaxy.place = d.was;
  d.systems = state.galaxy.systems;
  d.held = { ...held, kept: d.kept, place: d.place, pattern: patternOf(state.galaxy.systems, held.k, coreOf(state.galaxy.systems)) };
}

/** The sky within made: round it its galaxy, at dot `dot` of the map, or nothing (-1). */
function stand(state: OmegaState, d: DeviceSky, dot: number, values: Values, env: EngineEnv): void {
  const held = d.held as Held;
  const { seed, k } = held;
  const part = d.kept ?? held.kept;
  const saved = readSky(part.sky).galaxy;
  const { cosmos } = state;
  const alone = dot < 0;
  if (dot >= 0) rememberGalaxy(seed, specOfDot(cosmos.cycle, cosmos.cycle.matter, dot, seed));
  else if (held.spec !== null) rememberGalaxy(seed, held.spec);
  const place = alone ? null : dotPlace(cosmos, dot, values);
  if (place !== null) mistAt(place, cosmos, dot, values);
  // (Taken at its very last it is no longer lit: as it was just before.)
  d.was = saved?.place?.stage === 'swallowed' ? { ...saved.place, stage: 'spent' } : (saved?.place ?? null);
  const { laid, age } = place === null ? { laid: lonelyValues(values), age: d.was === null ? undefined : layFor(d.was, seed, values).age } : layFor(place, seed, values);
  const galaxy = galaxyOf(seed, env, age, state.line?.orbit);
  if (!alone) inVault(galaxy, dotInVault(cosmos, dot));
  if (saved !== null) putBack(galaxy, saved, part.bodies);
  d.systems = galaxy.systems;
  if (alone) emptyRound(galaxy, k);
  // One looks at it as one last did.
  const visit = saved?.visit ?? null;
  const planet = visit !== null && visit.system === k && visit.planet < galaxy.systems[k].planets.length ? visit.planet : -1;
  const found = galaxy.atlas[k];
  galaxy.atlas[k] = 1;
  goTo(galaxy, k, laid, planet);
  galaxy.atlas[k] = found;
  if (galaxy.visit !== null) Object.assign(galaxy.visit, { arrive: 1 }, visit !== null && visit.system === k ? { yaw: visit.yaw, pitch: visit.pitch, zoom: Math.min(SHELL_AT / 2, visit.zoom), shown: Math.min(SHELL_AT / 2, visit.zoom) } : {});
  PLACE_OF.set(galaxy, d.place);
  if (state.galaxy !== null && state.seed !== seed) leaveGalaxy(state.seed);
  Object.assign(state, {
    galaxy, seed, dot, rung: 'galaxy', fade: 0, under: null, stand: null, sky: null, held: null, due: null, edit: null, editShut: true, dark: 0, parked: null, stay: null, wait: null, go: undefined, ghost: undefined,
    phase: place === null ? null : { place, age, own: values, laid, tick: 0, life: lifeOf(cosmos, dot) },
    rewind: newRewind(),
    liveS: 0,
  });
  Object.assign(d, { inside: true, alone, ahead: false, book: null, sky: alone ? null : cosmos.cycle, tick: 0 });
  if (!alone) state.sky = skyNow(state, env);
}

/** Everything but system `k` taken out of a sky just made. */
function emptyRound(galaxy: StarState, k: number): void {
  const { sb } = galaxy;
  const { reach } = galaxy.systems[k];
  const at = galaxy.systems[k];
  for (let j = 0; j < sb.how.length; j += 1) if (j !== k) [sb.how[j], galaxy.agedDwarf[j]] = [GONE, 0];
  sb.moving = sb.moving.filter((j) => j === k);
  // (Its own bodies, and what had been thrown in among its worlds.)
  sb.free = sb.free.filter((f) => f.part?.k === k || Math.hypot(f.x - at.x - sb.off[k * 3], f.y - at.y - sb.off[k * 3 + 1], f.z - at.z - sb.off[k * 3 + 2]) < 2 * reach);
  Object.assign(galaxy, { holes: [], holesBorn: [], portrait: null, sky: null, alone: true });
  STRUCTURE_OF.delete(galaxy);
}

/** Out of the shell: above the map, over where it stood. */
function goOut(state: OmegaState, d: DeviceSky, values: Values, env: EngineEnv): void {
  keepWithin(state, d);
  const { cosmos } = state;
  leave(state);
  Object.assign(d, { inside: false, alone: false, book: null, sky: null });
  mapNow(state, values, env);
  overPlace(state, d.place, env);
}
function overPlace(state: OmegaState, place: { x: number; y: number }, env: EngineEnv): void {
  const { root, n, rails } = state.cosmos;
  // (While the map is drawn together, all of it.)
  const whole = rails.f >= STILL_FROM || rails.f < SPREAD_TO;
  root.camTo = whole ? openCam(mapSpread(n, rails.f)) : { ...place, z: WAY_OUT.zoom, lift: 0 };
  root.cam = { ...root.camTo };
  root.aim = null;
  root.glide = null;
  root.roamed = !whole;
  Object.assign(state, { stand: null, dark: env.still === true ? 0 : HELD });
}

/* ---------------------------------------------------------------- what the page asks */

const no = (d: DeviceSky, why: string): void => void (d.answer = { device: null, why });

/** A word of the page's (`DEVICE_SAYS`). */
export function deviceHears(state: OmegaState, action: string, values: Values, env: EngineEnv): void {
  if (action.startsWith(DEVICE_SAYS.held)) return takeRecord(state, action.slice(DEVICE_SAYS.held.length), values, env);
  const d = (state.device ??= newDevice());
  if (action === DEVICE_SAYS.find) return findOne(state, d, values, env);
  if (action === DEVICE_SAYS.seal) return seal(state, d, values);
  const { held } = d;
  if (held === null) return no(d, 'NOTHING IS PROTECTED');
  if (action === DEVICE_SAYS.inside) {
    if (held.state !== 'sealed') return no(d, 'THE SHELL IS OPEN');
    if (!d.inside) {
      mapNow(state, values, env);
      stand(state, d, dotStill(state, held, values), values, env);
    }
    d.answer = { device: d.held, why: '' };
  } else if (action === DEVICE_SAYS.outside) {
    if (d.inside) goOut(state, d, values, env);
    else if (state.rung !== 'cosmos') {
      leave(state);
      mapNow(state, values, env);
      overPlace(state, d.place, env);
    }
    d.ahead = false;
    d.answer = { device: d.held, why: '' };
  } else if (action === DEVICE_SAYS.open) letInto(state, d, values, env);
  else if (action === DEVICE_SAYS.ahead) lookAhead(state, d, values, env);
}

/** The page's record, said again every second: the same one (`seed`, `k`, `sealed`) keeps what has been seen within since. */
function takeRecord(state: OmegaState, text: string, values: Values, env: EngineEnv): void {
  let raw: unknown = null;
  try {
    raw = JSON.parse(text);
  } catch {
    // (Not a record: as none.)
  }
  const held = readHeld(raw);
  const d = state.device;
  if (held === null) {
    if (d === undefined || d === null || d.held === null) return;
    LAID.now = null;
    // (Opened where there is nothing for it to come back to: out above the map.)
    if (d.inside && d.alone) goOut(state, d, values, env);
    Object.assign(d, { held: null, inside: false, alone: false, ahead: false, kept: null, systems: null, book: null });
    return;
  }
  const into = d ?? newDevice();
  state.device = into;
  const was = into.held;
  if (was?.state !== held.state) LAID.now = null;
  const same = was !== null && was.seed === held.seed && was.k === held.k && was.sealed === held.sealed && was.n === held.n;
  if (!same) {
    LAID.now = null;
    Object.assign(into, { inside: false, alone: false, ahead: false, kept: null, systems: null, place: held.place });
  }
  into.held = same && was !== null ? { ...held, kept: was.kept, place: was.place, pattern: was.pattern } : held;
  into.book = null;
  // (Let go of: it is a part of what is round it again; where nothing is, one is out above the map.)
  if (into.inside && held.state !== 'sealed') {
    if (into.alone || held.state === 'laid' || held.to?.seed !== held.seed || held.to.slot !== held.k) goOut(state, into, values, env);
    else into.inside = false;
  }
}

/** The book of the galaxy one is in, written to its end now if need be (a picture or two's work: only when asked). */
function wholeBook(state: OmegaState): Book | null {
  const { galaxy, phase, seed } = state;
  const life = phase?.life ?? null;
  if (galaxy === null || life === null || galaxy.portrait?.field === undefined) return null;
  const run = readingBook(galaxy, seed, fateOf(life.fate));
  for (;;) {
    const step = run.next();
    if (step.done === true) return step.value;
  }
}

/** Seals the system one is at. */
function seal(state: OmegaState, d: DeviceSky, values: Values): void {
  const { galaxy, cosmos } = state;
  const visit = galaxy?.visit ?? null;
  if (d.held !== null && d.held.state === 'sealed') return no(d, 'IT HOLDS ONE SYSTEM ALREADY. LET THAT ONE GO FIRST');
  if (galaxy === null || visit === null || state.rung !== 'galaxy' || visit.heart !== undefined || visit.arrive < 1 || Math.max(visit.zoom, visit.shown) >= SHELL_AT) return no(d, 'GO TO A SUN FIRST, CLOSE ENOUGH TO SEE ITS WORLDS, OR PRESS FIND ONE');
  const k = visit.system;
  const book = wholeBook(state);
  if (book === null) return no(d, 'NOTHING IS WRITTEN OF THIS SUN, SO NOBODY CAN SAY HOW LONG IT WOULD HOLD');
  const f = shareNow(cosmos, values);
  const { state: is } = sunNow(book, k, f, newSunNow());
  if (is === 'unborn') return no(d, 'THIS SUN IS NOT ALIGHT YET: ITS LIGHT IS WHAT HOLDS THE SHELL');
  if (is !== 'shining' && is !== 'swelling') return no(d, 'THIS SUN HAS BURNT OUT: ITS LIGHT IS WHAT HOLDS THE SHELL');
  const rails = trueRails(cosmos.rails);
  d.place = { x: rails.matterX[state.dot], y: rails.matterY[state.dot] };
  const held: Held = {
    v: 1, state: 'sealed', name: galaxy.systems[k].name, seed: state.seed, spec: specOf(state.seed), k, n: cosmos.n, line: THROUGH.line, minutes: minutesOf(values),
    place: d.place, sun: sunOfBook(book, k), own: f, at: momentOf(cosmos), rate: 1, runs: true, sealed: f, kept: sceneOut(state), pattern: patternOf(galaxy.systems, k, coreOf(galaxy.systems)),
  };
  held.rate = paceToOutlast(held, f, f);
  LAID.now = null;
  // (Nothing on the screen changes: one is within it from here on.)
  Object.assign(d, { held, inside: true, alone: false, ahead: false, kept: held.kept, systems: galaxy.systems, book: null, sky: cosmos.cycle, tick: 0 });
  d.answer = { device: held, why: '' };
}

/** How many of the nearest galaxies are looked through for one to show. */
const LOOKED_AT = 24;
/** One whose galaxy stands a good while yet (a share of the cycle), if there is one; else any that does not go at once. */
const STANDS_ON = [0.2, 0.02] as const;
/** A galaxy alight near where one is, and in it a sun with worlds and a good part of its life before it. */
function findOne(state: OmegaState, d: DeviceSky, values: Values, env: EngineEnv): void {
  if (d.inside) return no(d, 'YOU ARE WITHIN THE SHELL');
  mapNow(state, values, env);
  const { cycle, root, rails: seen } = state.cosmos;
  const { x, y } = root.cam;
  const rails = trueRails(seen);
  const near: { i: number; off: number }[] = [];
  for (let i = 0; i < cycle.matter.n; i += 1) if (rails.matterIn[i] !== 1) near.push({ i, off: Math.hypot(rails.matterX[i] - x, rails.matterY[i] - y) });
  near.sort((one, two) => one.off - two.off);
  if (STANDS_ON.some((more) => foundAmong(state, near, more, values, env))) d.answer = { device: null, why: '' };
  else no(d, 'NO SUN WITH WORLDS IS ALIGHT HERE AT THIS MOMENT. DRAG THE STRIP TO FRICTION AND TRY AGAIN');
}
/** At the first good sun of the nearest spirals that stand `more` of a cycle yet: whether there is one. */
function foundAmong(state: OmegaState, near: readonly { i: number }[], more: number, values: Values, env: EngineEnv): boolean {
  const { cosmos } = state;
  const { cycle, n, u } = cosmos;
  const now = nowOf(state, values);
  const then = { n: now.n, f: Math.min(STILL_FROM - 0.01, now.f + more) };
  let tried = 0;
  for (const { i } of near) {
    if (tried >= LOOKED_AT) return false;
    const { stage } = dotPlace(cosmos, i, values);
    if ((stage !== 'young' && stage !== 'burning') || goneAt(lifeOf(cosmos, i), then)) continue;
    const seed = galaxySeed(u, n, cycle.matter, i);
    if (specOfDot(cycle, cycle.matter, i, seed).kind !== 'spiral') continue;
    tried += 1;
    goInto(state, i, seed, 0, values, env);
    const book = wholeBook(state);
    const k = book === null || state.galaxy === null ? -1 : bestOf(state.galaxy.systems, book, now.f);
    if (k < 0) continue;
    goInto(state, i, seed, k, values, env);
    return true;
  }
  return false;
}
/** Of a galaxy's own suns, the one like ours with the most worlds and the most of its life to come (-1: none shines). */
function bestOf(systems: readonly StarSystem[], book: Book, f: number): number {
  let [best, most] = [-1, 0];
  const here = newSunNow();
  for (let k = 0; k < coreOf(systems); k += 1) {
    const worlds = systems[k].planets.length;
    if (worlds < 2 || sunNow(book, k, f, here).state !== 'shining') continue;
    const good = Math.min(worlds, 5) * (1 - here.age) * (here.weight > 0.6 && here.weight < 2 ? 3 : 1);
    if (good > most) [best, most] = [k, good];
  }
  return best;
}
/** At system `k` of the galaxy of dot `dot`, as a saved scene opens. */
function goInto(state: OmegaState, dot: number, seed: number, k: number, values: Values, env: EngineEnv): void {
  const { cosmos } = state;
  rememberGalaxy(seed, specOfDot(cosmos.cycle, cosmos.cycle.matter, dot, seed));
  const t = state.line?.orbit ?? 0;
  sceneIn(state, { galaxy: seed, bodies: [], sky: { web: null, galaxy: { t, day: t, along: 0.6, dot, place: null, visit: { system: k, planet: -1, yaw: 0.6, pitch: -0.32, zoom: 1 }, hold: null, systems: [], moving: [], layout: LAYOUT_VERSION } } }, values, env);
  // (Where one comes out again, and what lies round this galaxy: as a dive leaves them.)
  const rails = trueRails(cosmos.rails);
  cosmos.root.cam = { x: rails.matterX[dot], y: rails.matterY[dot], z: ZOOM.most, lift: 0 };
  cosmos.root.camTo = { ...cosmos.root.cam };
  if (state.galaxy !== null) state.sky = skyNow(state, env);
}

/* ---------------------------------------------------------------- its pattern in another universe */

/** The galaxy its pattern has grown in, with it in it (one sky a thread: kept here). */
const LAID: { now: { seed: number; n: number; of: object; k: number; dot: number; systems: StarSystem[]; /** It itself was let in there as one more sun, which no dial hides. */ seats: readonly number[] } | null } = { now: null };
const NO_SEATS: readonly number[] = [];
/** The suns of galaxy `seed` that no dial may hide: it, where it was let in. */
export const seatsIn = (seed: number): readonly number[] => (LAID.now !== null && LAID.now.seed === seed ? LAID.now.seats : NO_SEATS);
/** Galaxy `seed`'s systems: with the pattern in them where it was laid. Whoever makes that galaxy's sky asks. */
export const laidHere = (seed: number, systems: StarSystem[]): StarSystem[] => (LAID.now !== null && LAID.now.seed === seed ? LAID.now.systems : systems);

/** The pattern laid into the universe there is now: in the galaxy that lights first at its place, along the sun that is there what its own was. */
export function layDown(state: OmegaState, held: Held, place: { x: number; y: number }): typeof LAID.now {
  const { cycle, n, u } = state.cosmos;
  if (LAID.now !== null && LAID.now.of === cycle) return LAID.now;
  LAID.now = null;
  const dot = dotToWatch(cycle, place.x, place.y);
  if (dot < 0) return null;
  const seed = galaxySeed(u, n, cycle.matter, dot);
  rememberGalaxy(seed, specOfDot(cycle, cycle.matter, dot, seed));
  const { systems: made, portrait } = enterGalaxy(seed);
  leaveGalaxy(seed);
  const count = coreOf(made);
  const book = bookOf(bookInput(made, portrait.field as unknown as Field, seed, fateOf(lifeOf(state.cosmos, dot)?.fate ?? newFate())));
  const k = gathersAlong(held.pattern, made, count, (j) => book.born[j] >= 0);
  if (k < 0) return null;
  const systems = laidInto(held.pattern, made, k);
  setCore(systems, count);
  return (LAID.now = { seed, n, of: cycle, k, dot, systems, seats: NO_SEATS });
}
/** It itself in the galaxy it was let into: in its own place there, or as the last of that galaxy's list, a sun only the SKY dial's richest shows, at that one's place. */
function seated(state: OmegaState, held: Held): typeof LAID.now {
  const { cosmos } = state;
  const { cycle, n } = cosmos;
  if (LAID.now !== null && LAID.now.of === cycle) return LAID.now;
  LAID.now = null;
  const { to } = held;
  const dot = to === undefined ? -1 : dotOf(state, to.seed);
  if (to === undefined || dot < 0) return null;
  if (held.spec !== null && held.seed !== to.seed) rememberGalaxy(held.seed, held.spec);
  const own = enterGalaxy(held.seed).systems[held.k];
  rememberGalaxy(to.seed, specOfDot(cycle, cycle.matter, dot, to.seed));
  const { systems: made } = enterGalaxy(to.seed);
  leaveGalaxy(to.seed);
  if (own === undefined || made[to.slot] === undefined) return null;
  const home = to.seed === held.seed && to.slot === held.k;
  const systems = home ? made : made.map((s, j) => (j === to.slot ? { ...own, x: s.x, y: s.y, z: s.z } : s));
  if (!home) setCore(systems, coreOf(made));
  return (LAID.now = { seed: to.seed, n, of: cycle, k: to.slot, dot, systems, seats: [to.slot] });
}

/** The shell opened, into the universe there is, at this moment of it: in its own place where that is empty, else among the suns of the galaxy that stands where it stood. */
function letInto(state: OmegaState, d: DeviceSky, values: Values, env: EngineEnv): void {
  const held = d.held as Held;
  if (held.state !== 'sealed') return no(d, 'IT IS OPEN ALREADY');
  mapNow(state, values, env);
  const { cosmos } = state;
  const now = nowOf(state, values);
  const own = ownUniverse(state, held, values);
  const dot = own ? dotStill(state, held, values) : dotToWatch(cosmos.cycle, d.place.x, d.place.y);
  const stage = dot < 0 ? 'swallowed' : dotPlace(cosmos, dot, values).stage;
  if (dot < 0 || stage === 'unlit' || stage === 'swallowed' || goneAt(lifeOf(cosmos, dot), now)) return no(d, 'NO GALAXY STANDS AT ITS PLACE AT THIS MOMENT. DRAG THE STRIP TO ONE WITH SUNS');
  const seed = galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, dot);
  // (Before the moment it was sealed at, its first self still stands in its place: then there are two.)
  const home = own && now.f >= held.sealed;
  rememberGalaxy(seed, specOfDot(cosmos.cycle, cosmos.cycle.matter, dot, seed));
  const slot = home ? held.k : enterGalaxy(seed).systems.length - 1;
  const moment = momentOf(cosmos);
  const open = (): Held => ({ ...(d.held as Held), state: 'open', into: cosmos.n, to: { seed, slot }, own: ownAt(held, moment), at: moment, rate: 1, runs: true, minutes: minutesOf(values), line: THROUGH.line });
  LAID.now = null;
  d.ahead = false;
  if (d.inside && !d.alone && home) {
    // (Nothing on the screen changes: its shell is no more, that is all.)
    Object.assign(d, { held: open(), inside: false, book: null });
    seated(state, d.held as Held);
  } else {
    if (d.inside) goOut(state, d, values, env);
    d.held = open();
    d.book = null;
    if (seated(state, d.held) === null) return no(d, 'IT FOUND NO PLACE THERE');
    goInto(state, dot, seed, slot, values, env);
    state.dark = 0;
  }
  d.answer = { device: d.held, why: '' };
}
/** To where it was let in, from the moment it was on. */
function goToIt(state: OmegaState, d: DeviceSky, held: Held, values: Values, env: EngineEnv): void {
  const at = letInAt(held);
  const there = inItsNew(state, held, values) ? seated(state, held) : null;
  if (there === null) return no(d, 'THAT UNIVERSE IS NOT THE ONE THERE IS');
  if (nowOf(state, values).f < at) return void (d.answer = { device: held, why: '', at: at + 0.005 });
  goInto(state, there.dot, there.seed, there.k, values, env);
  state.dark = 0;
  d.ahead = false;
  d.answer = { device: held, why: state.galaxy === null ? 'ITS GALAXY IS GONE BY THIS MOMENT: DRAG THE STRIP BACK' : '' };
}

/** When to look at sun `k` of the galaxy one is in: null, it shines now; else a share of the cycle a third of the way through its life there, its galaxy's end at the latest. */
function shinesAt(state: OmegaState, k: number, values: Values): number | null {
  const book = wholeBook(state);
  const life = state.phase?.life ?? null;
  if (book === null || life === null || book.born[k] < 0 || sunNow(book, k, shareNow(state.cosmos, values), here).state === 'shining') return null;
  const from = book.born[k] / STEPS;
  const to = Math.min(book.dies[k] / STEPS, fateOf(life.fate).swallow, STILL_FROM);
  return from + Math.max(0, to - from) / 3;
}

function lookAhead(state: OmegaState, d: DeviceSky, values: Values, env: EngineEnv): void {
  const held = d.held as Held;
  if (d.inside) goOut(state, d, values, env);
  mapNow(state, values, env);
  if (held.state === 'open') return goToIt(state, d, held, values, env);
  if (ownUniverse(state, held, values)) return no(d, 'THIS IS THE UNIVERSE IT IS FROM');
  const laid = layDown(state, d.held as Held, d.place);
  if (laid === null) return no(d, 'NO GALAXY EVER LIGHTS AT ITS PLACE IN THIS UNIVERSE');
  goInto(state, laid.dot, laid.seed, laid.k, values, env);
  state.dark = 0;
  d.ahead = state.galaxy !== null;
  const at = d.ahead ? shinesAt(state, laid.k, values) : null;
  d.answer = { device: d.held, why: d.ahead ? '' : 'AT THIS MOMENT ITS GALAXY IS GONE: DRAG THE STRIP TO AN EARLIER ONE', ...(at === null ? {} : { at }) };
}

/* ---------------------------------------------------------------- every step */

/** Before the galaxy's own step: where one stands, and what is round one. */
export function deviceStep(state: OmegaState, values: Values, env: EngineEnv): void {
  const d = state.device ?? null;
  const held = d?.held ?? null;
  if (d === null || held === null) return;
  if (held.state !== 'sealed' && inItsNew(state, held, values)) (held.state === 'laid' ? layDown(state, held, d.place) : seated(state, held));
  if (!d.inside || state.rung !== 'galaxy' || state.galaxy === null || state.seed !== held.seed) {
    d.inside = false;
    emptied(state, held, values);
    return;
  }
  const { cosmos } = state;
  const now = nowOf(state, values);
  if (d.alone || now.n !== cosmos.n) {
    d.tick += 1;
    if (now.n !== cosmos.n || d.tick >= MAP_EVERY) {
      d.tick = 0;
      mapNow(state, values, env);
    }
  }
  const dot = dotStill(state, held, values);
  // Its galaxy gone, or (the universe dragged back to before that) there again.
  if (dot < 0 !== d.alone) {
    keepWithin(state, d);
    const { sky, dot: was } = state;
    stand(state, d, dot, values, env);
    // (What shone in till now shines in still: the same galaxies in the same places.)
    if (d.alone && sky && ownUniverse(state, held, values)) {
      Object.assign(state, { sky, dot: was });
      d.sky = cosmos.cycle;
    }
  } else if (!d.alone) {
    const rails = trueRails(cosmos.rails);
    if (dot < rails.matterX.length) d.place = { x: rails.matterX[dot], y: rails.matterY[dot] };
    // (Another DETAIL has other dots.)
    state.dot = dot;
  }
  const { galaxy } = state;
  if (d.alone) shinesIn(state, d, env);
  // NOTHING LEAVES: one follows its sun or a world of it, and no other sun. (A card's camera is held on a body of it: let be.)
  if ((galaxy.visit === null && !state.edit?.hold) || (galaxy.visit !== null && galaxy.visit.system !== held.k)) goTo(galaxy, held.k, lonelyValues(values));
  if (galaxy.visit !== null && galaxy.visit.planet < 0 && galaxy.visit.arrive >= 1 && galaxy.visit.shown > SHELL_AT) goOut(state, d, values, env);
}

/** What shines in from a map its galaxy is no longer on: the galaxies round its place, looked for afresh in each universe. */
function shinesIn(state: OmegaState, d: DeviceSky, env: EngineEnv): void {
  const { cosmos } = state;
  const { cycle, rails, root } = cosmos;
  if (d.sky !== cycle) {
    d.sky = cycle;
    state.sky = null;
    state.dot = dotToWatch(cycle, d.place.x, d.place.y);
  }
  if (state.sky !== null || state.dot < 0 || rails.f < SKY_FROM) return;
  root.cam = { x: rails.matterX[state.dot], y: rails.matterY[state.dot], z: ZOOM.most, lift: 0 };
  root.camTo = { ...root.cam };
  state.sky = skyNow(state, env) ?? [];
}

/** From outside that system is not there from the moment it was sealed on, in the galaxy one is in or the one seen on the web; unless it was let back into its own place. */
function emptied(state: OmegaState, held: Held, values: Values): void {
  if (!ownUniverse(state, held, values)) return;
  const { f } = nowOf(state, values);
  if (f < held.sealed - 1e-9 || (held.state === 'open' && held.into === held.n && held.to?.seed === held.seed && held.to.slot === held.k && f >= letInAt(held))) return;
  const { stand: seen } = state;
  for (const galaxy of [state.seed === held.seed ? state.galaxy : null, seen && seen.seed === held.seed ? seen.galaxy : null]) {
    if (galaxy === null) continue;
    const { sb } = galaxy;
    sb.how[held.k] = GONE;
    galaxy.agedDwarf[held.k] = 0;
    if (sb.free.some((f) => f.part?.k === held.k)) sb.free = sb.free.filter((f) => f.part?.k !== held.k);
    // (Come in on that very sun: on another one, then.)
    if (galaxy.visit?.system === held.k && galaxy.visit.heart === undefined) {
      const other = galaxy.systems.findIndex((_, j) => j !== held.k && sb.how[j] !== GONE);
      if (other >= 0) Object.assign(galaxy.visit, { system: other, planet: -1, terrain: null });
    }
  }
}

const here = newSunNow();
/** After the suns have been told the universe's moment (`joinSuns`): its own sun is told the shell's. */
export function ownSun(state: OmegaState, values: Values): void {
  const d = state.device ?? null;
  const held = d?.held ?? null;
  const { galaxy } = state;
  if (d === null || held === null || galaxy === null || state.rung !== 'galaxy') return;
  if (!d.inside) emptied(state, held, values);
  const k = seatOf(state, d, held, values);
  if (k < 0) return;
  const own = ownAt(held, momentOf(state.cosmos));
  const f = Math.max(0, Math.min(1, shareNow(state.cosmos, values)));
  if (!d.inside && f < letInAt(held)) {
    // (Not there yet; but in its own place its first self is, till that was sealed.)
    if (k !== held.k || state.seed !== held.seed || f >= held.sealed) [galaxy.sb.how[k], galaxy.agedDwarf[k]] = [GONE, 0];
    return;
  }
  const told = d.alone ? null : (livedBy(galaxy)?.book ?? null);
  // (Its galaxy's book is still being written: every sun as it was dealt, a picture or two.)
  if (!d.alone && told === null) return;
  if (d.book === null || d.book.own !== held || d.book.of !== told || d.book.k !== k) d.book = bookFor(held, told, k);
  const book = d.alone ? d.book : readAt(d.book, own, f);
  const at = d.alone ? own : f;
  livesIn(galaxy, book, at);
  const { sb } = galaxy;
  // (Off its rails: its bodies are their own, `edit-live.ts`.)
  if (sb.free.some((one) => one.part?.k === k)) return;
  const { state: is } = sunNow(book, k, at, here);
  sb.how[k] = is === 'ember' ? DWARF : is === 'gone' ? GONE : WHOLE;
  galaxy.agedDwarf[k] = is === 'ember' || is === 'gone' ? 1 : 0;
}

/* ---------------------------------------------------------------- what `dive.ts` asks */

/** Within, with nothing of a galaxy round one. */
export const isAlone = ({ device }: OmegaState): boolean => device !== undefined && device !== null && device.inside && device.alone;
/** Within: nobody is put out (`goneNow`). */
export const isWithin = ({ device }: OmegaState): boolean => device !== undefined && device !== null && device.inside;

let behind = new Uint32Array(0);
/** The sky has no soup of its own, within: it is laid here. */
export const noSoup = (sky: Uint32Array): boolean => {
  sky.fill(0);
  return true;
};
/** From how bright on a cell is a body, an orbit or a name, and not the glow about a sun. */
const SOLID = 96;
/** What fills the whole sky out there (the opening, the soup) laid behind what is within: that stands before it, however bright it is out there. */
export function standBefore(pixels: Uint32Array, lay: (sky: Uint32Array) => boolean): void {
  if (behind.length !== pixels.length) behind = new Uint32Array(pixels.length);
  behind.fill(0);
  if (!lay(behind)) return;
  for (let i = 0; i < pixels.length; i += 1) {
    const light = behind[i];
    const c = pixels[i];
    if (light === 0) continue;
    const [r, g, b] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
    if (r >= SOLID || g >= SOLID || b >= SOLID) continue;
    pixels[i] = (0xff000000 | (Math.max(b, (light >>> 16) & 255) << 16) | (Math.max(g, (light >>> 8) & 255) << 8) | Math.max(r, light & 255)) >>> 0;
  }
}

/** The clock one lives by: within, the shell's. (At LIVE's own multiples worlds go as quick as their step takes, in the shell as anywhere.) */
const SCALED = new WeakMap<SimClock, { rate: number; clock: SimClock }>();
export function clockHere(state: OmegaState, clock: SimClock): SimClock {
  const rate = isWithin(state) ? (state.device?.held?.rate ?? 1) : 1;
  if (rate === 1 || !(clock.pace > 0)) return clock;
  let had = SCALED.get(clock);
  if (had === undefined || had.rate !== rate) SCALED.set(clock, (had = { rate, clock: { ...clock, pace: clock.pace * rate } }));
  return had.clock;
}

/** A roll out, or ESC, from as far out as the shell goes: out of it. Whether that was it. */
export function rollsOut(state: OmegaState, action: string, values: Values, env: EngineEnv): boolean {
  const d = state.device ?? null;
  const visit = state.galaxy?.visit ?? null;
  if (d === null || !d.inside || visit === null || visit.planet >= 0) return false;
  if (action !== 'wide' && visit.zoom < SHELL_AT / 1.3) return false;
  goOut(state, d, values, env);
  d.answer = { device: d.held, why: '' };
  return true;
}

/** Its reading (`DEVICE_READING`), and, for the page to open the shell by, whether its sun still burns. None while nothing was ever asked. */
export function deviceReadings(state: OmegaState): Reading[] {
  const d = state.device ?? null;
  if (d === null) return [];
  const where = d.inside ? (d.alone ? WHERE.alone : WHERE.within) : d.ahead && state.rung === 'galaxy' && LAID.now !== null && state.seed === LAID.now.seed ? WHERE.ahead : WHERE.outside;
  const lit = d.held !== null && stands(d.held, ownAt(d.held, momentOf(state.cosmos)));
  return [{ id: DEVICE_READING, label: 'SHELL', value: where, most: WHERE.ahead, quiet: true }, { id: 'device-lit', label: 'LIT', value: lit ? 1 : 0, most: 1, quiet: true }];
}

/** What it has to say to the page, once (`Engine.scene`). */
export function deviceSays({ device }: OmegaState): DeviceAnswer | undefined {
  const answer = device?.answer ?? null;
  if (device === undefined || device === null || answer === null) return undefined;
  device.answer = null;
  return answer;
}
