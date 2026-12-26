import { hearthAhead, hearthSteps } from '../starfieldplus/hearth-live';
import { UNIVERSE_SEED, type Hole, type StarSystem } from '../starfieldplus/universe';
import { get, has, newKeep, pin, put, unpin, type Keep } from './keep';
import { heartOf, highPatchOf, HOME_HEART, KIND_IDS, patchIndexOf, patchMiddle, PATCHES_HIGH, placesOf, seatHeart, seatMass } from './places';
import { CYCLICAL_SEED, H, hash, LATTICES, W, type Cycle, type HolePlaces, type Species } from './rails';
import { sizeStepOf, traitsOf } from './sim';
import { HOME } from './home-switch';
import { buildSteps, finishBuild, homeAhead, homeBuilt, tiltOf, type Building, type Built, type GalaxySpec, type Portrait, type Structure } from './structure';

/**
 * CYCLICAL OMEGA's galaxies (SPEC-starfield-3, push 2b; "A galaxy's seed from (cycle seed, cycle number, dot index)"): which
 * galaxy a dot of the web holds, and the galaxies kept loaded (D9 (c)).
 *
 * - **The seed.** A dot's index is not the same dot on every machine (DETAIL and SHARE change how many dots the web has), so the
 *   dot is named by where it STARTED the cycle, on the coarsest lattice there is (LOW's matter: 94 x 47 patches of the
 *   universe): `hash(CYCLICAL_SEED, 12, universe, cycle, patch)`. The same dot gives the same galaxy on every machine at every
 *   DETAIL; two dots that started side by side in one patch share it (one galaxy, seen from two of its stars).
 * - **Home.** The patch the universe's middle starts in (where the view starts, HOME_CAM) holds the HOME galaxy in every
 *   cycle: STARFIELDPLUS's own universe, seed 1998, its 320 systems and holes made once for the page (`newStars` with no
 *   systems), so its pictures are STARFIELDPLUS's pictures. No other patch's hash is ever 1998.
 * - **Kept loaded.** A galaxy of its own takes about 27 ms to make on a busy SERVER (87 at worst) and holds about 800 KB
 *   (Temp/cyclical/galaxy-cost.cjs), so the last ones are kept in the thread's memory (`keep.ts`, PORTABLE: KEEP), the one in
 *   view pinned: diving back into a dot is instant. They are not put in the browser's storage: making one again (27 ms) is
 *   cheaper than reading 800 KB back, and a galaxy's FINDS (its atlas) are kept there already (`omega-atlas.ts`). Only systems
 *   and holes are kept, never a sky's state: only one galaxy state exists at a time (the SPEC; STARFIELDPLUS's module scratch
 *   assumes one sky a thread). A galaxy's systems are never changed once made, as THE universe's never are.
 */

/**
 * The patches (OMEGA-STRUCTURE part 8, "18,050 galaxies"): HIGH's matter lattice (190 x 95), `places.ts`. A LOW or MEDIUM dot
 * starts at a point that falls in exactly one HIGH patch, so every DETAIL names one dot's galaxy the same.
 */
export const PATCHES: readonly [number, number] = PATCHES_HIGH;

/** The HOME galaxy's seed: STARFIELDPLUS's own universe. */
export const HOME_SEED = UNIVERSE_SEED;

/** The patch (column, row) a starting place falls in. */
export const patchOf = highPatchOf;

const HOME_LOW: readonly [number, number] = [Math.floor(LATTICES.low.matter[0] / 2), Math.floor(LATTICES.low.matter[1] / 2)];

/**
 * Whether a patch is HOME: its middle lies in LOW's middle patch (where home has always been found, so home is home at every
 * DETAIL; `places.ts` reads the same rule). A few HIGH patches are, and all hold the one HOME galaxy. None is while HOME is
 * switched off (`home-switch.ts`): then nothing in OMEGA has HOME's seed.
 */
export function isHomePatch(c: number, r: number): boolean {
  if (!HOME.on) return false;
  const at = patchMiddle(c, r);
  const [cols, rows] = LATTICES.low.matter;
  return Math.min(cols - 1, Math.floor((at.x / W) * cols)) === HOME_LOW[0] && Math.min(rows - 1, Math.floor((at.y / H) * rows)) === HOME_LOW[1];
}

/** The galaxy in patch (`c`, `r`) of cycle `n` of universe `u`. */
export function patchSeed(u: number, n: number, c: number, r: number): number {
  if (isHomePatch(c, r)) return HOME_SEED;
  const seed = hash(CYCLICAL_SEED, 12, u, n, c, r);
  return seed === HOME_SEED ? seed + 1 : seed;
}

/** The galaxy dot `i` of the web holds (`matter`: the cycle's matter, `u` and `n` its universe and cycle). */
export function galaxySeed(u: number, n: number, matter: Species, i: number): number {
  const own = matter.seeds?.[i] ?? 0;
  if (own > 0) return own;
  const [c, r] = patchOf(matter.qx[i], matter.qy[i]);
  return patchSeed(u, n, c, r);
}

/**
 * Which of the galaxy's `shown` suns dot `i` lands at: by where in its patch the dot started (an 8 x 8 grid inside the
 * patch), so this too is the same on every machine, and dots of one patch land round different suns.
 */
export function sunOf(matter: Species, i: number, seed: number, shown: number): number {
  const [cols, rows] = PATCHES;
  const fx = Math.min(7, Math.floor(((((((matter.qx[i] / W) % 1) + 1) % 1) * cols) % 1) * 8));
  const fy = Math.min(7, Math.floor(((((((matter.qy[i] / H) % 1) + 1) % 1) * rows) % 1) * 8));
  return hash(seed, 13, fx, fy) % Math.max(1, shown);
}

export type Galaxy = { seed: number; systems: StarSystem[]; holes: Hole[]; span: number; structure: Structure; portrait: Portrait };

/**
 * What a galaxy is, by seed (OMEGA-STRUCTURE part 8): its kind and heart come from where its dot sits in the web
 * (`places.ts`), which only a caller with the cycle knows, so it says so before the galaxy is made (`rememberGalaxy`); a seed
 * nobody has spoken for (a loaded scene whose dot is gone) is a spiral.
 */
const SPECS = new Map<number, GalaxySpec>();

/** What the galaxy of dot `i` of `matter` (seed `seed`) is, from its place in `cycle`'s web: home, a knot's seat, or by its place. */
export function specOfDot(cycle: Cycle & HolePlaces, matter: Species, i: number, seed: number): GalaxySpec {
  if (seed === HOME_SEED) return { kind: 'spiral', heart: HOME_HEART, home: true };
  const places = placesOf(cycle);
  const at = patchIndexOf(matter.qx[i], matter.qy[i]);
  const seat = places.seat[at];
  const trait = matter === cycle.matter ? traitsOf(cycle)[i] : 0;
  const tilt = (matter.seeds?.[i] ?? 0) > 0 ? (((trait >> 3) & 31) * Math.PI) / 32 : tiltOf(at);
  const size = sizeStepOf(trait);
  if (seat >= 0) return { kind: 'giant', heart: seatHeart(seatMass(cycle, seat)), tilt, size };
  const kind = KIND_IDS[places.kind[at]];
  return { kind, heart: heartOf(kind, seed), tilt, size };
}

/** Say what galaxy `seed` is before it is made or entered. */
export function rememberGalaxy(seed: number, spec: GalaxySpec): void {
  SPECS.set(seed, spec);
}

/** The spec for a seed: as remembered, or a spiral. */
export function specOf(seed: number): GalaxySpec {
  if (seed === HOME_SEED) return { kind: 'spiral', heart: HOME_HEART, home: true };
  return SPECS.get(seed) ?? { kind: 'spiral', heart: heartOf('spiral', seed) };
}

/** One galaxy's size in the keep, as measured (Temp/cyclical/galaxy-cost.cjs: about 800 KB). */
export const GALAXY_BYTES = 800 * 1024;
/** How much the keep holds: about thirty galaxies. */
export const KEPT_BYTES = 24 << 20;

const GALAXIES: Keep<Galaxy> = newKeep<Galaxy>({ budgetBytes: KEPT_BYTES, size: () => GALAXY_BYTES });

/** How many galaxies have been made (the checks: a dive back into a kept galaxy makes none). */
export const MADE = { count: 0, ahead: 0, /** ...and how many were finished, however they were made. */ kept: 0 };

/** The galaxy being made ahead (`makeAhead`), a piece at a time; one at a time, the last asked for. */
let ahead: { seed: number; steps: Building } | null = null;
/** NO HITCH: those begun and set aside for it, oldest first, as far as they had got: two galaxies asked for by turns would else both begin again each time. */
let aside: { seed: number; steps: Building }[] = [];
const ASIDE = 3;

/** What is worked at last of a galaxy that is made in pieces, once for the page (`dive.ts` `firstReady`: the first drawing practised). Nothing for one made at once. */
export const FIRST: { steps: ((made: Built) => Generator<void, void, void>) | null; /** Whether the last piece worked at was one of them. */ on: boolean } = { steps: null, on: false };
/** Galaxy `seed` in pieces, and (HEARTH) what its first picture from outside needs. */
function* buildAll(seed: number): Building {
  const spec = specOf(seed);
  const built = yield* buildSteps(seed, spec);
  yield* hearthSteps(spec.kind, seed, built);
  if (FIRST.steps !== null) for (const _ of FIRST.steps(built)) {
    FIRST.on = true;
    yield _;
  }
  return built;
}

/** Galaxy `seed` made (whatever of it was made ahead, finished) and kept (not pinned). */
function make(seed: number): Galaxy {
  // Its systems are `makeUniverse(seed)`'s placed as lone islands (`layout.ts`); its holes are the layout's, the heart first.
  const steps = (ahead?.seed === seed ? ahead : aside.find((each) => each.seed === seed))?.steps ?? buildAll(seed);
  const { steps: first } = FIRST;
  // (At once: not a piece more of them.)
  FIRST.steps = null;
  const made = kept(seed, finishBuild(steps));
  FIRST.steps = first;
  return made;
}

/** NO HITCH: what the warm-up practises on (`dive.ts`): while HOME is switched off, the last galaxy made, most likely the very one to be gone into; HOME else. */
let model: Galaxy | null = null;
export const modelGalaxy = (): Galaxy | Built | null => (HOME.on ? null : model) ?? homeBuilt(HOME_HEART);

function kept(seed: number, built: Built): Galaxy {
  if (ahead?.seed === seed) ahead = null;
  aside = aside.filter((each) => each.seed !== seed);
  const made: Galaxy = { seed, systems: built.systems, holes: built.holes, span: built.span, structure: built.structure, portrait: built.portrait };
  model = made;
  put(GALAXIES, seed, made);
  MADE.kept += 1;
  return made;
}

/**
 * Galaxy `seed`'s systems and holes, from the keep or made now, and pinned as the one in view (the last one pinned is let go).
 * Home is not kept here: STARFIELDPLUS makes THE universe once for the page.
 */
export function enterGalaxy(seed: number): Galaxy {
  pin(GALAXIES, seed);
  const have = get(GALAXIES, seed);
  if (have !== undefined) return have;
  MADE.count += 1;
  return make(seed);
}

/** Whether galaxy `seed` is made already (HOME: `homeAhead`'s). */
export const galaxyMade = (seed: number): boolean => (seed === HOME_SEED ? homeAhead(HOME_HEART) : has(GALAXIES, seed));

/**
 * D9 (a): galaxy `seed` to be made AHEAD, while the pointer rests near its dot, so the dive into it finds it made. Made by
 * `workAhead`, over frames, and kept (not pinned: the one in view stays pinned). Nothing for the HOME galaxy (`workAhead` makes
 * it whenever it has nothing else to do) or one already kept. Says whether it started one.
 */
export function makeAhead(seed: number): boolean {
  if (seed === HOME_SEED || seed === ahead?.seed || has(GALAXIES, seed)) return false;
  const begun = aside.find((each) => each.seed === seed) ?? null;
  aside = aside.filter((each) => each !== begun);
  if (ahead !== null) aside = [...aside, ahead].slice(-ASIDE);
  ahead = begun ?? { seed, steps: buildAll(seed) };
  if (begun !== null) return false;
  hearthAhead(specOf(seed).kind, seed);
  MADE.ahead += 1;
  return true;
}

/** Whether a galaxy is being made ahead. */
export const isAsked = (): boolean => ahead !== null;

/** How long (ms) a picture's least may take. */
const LEAST_MS = 8;
/**
 * The galaxy asked for ahead, then HOME (while HOME is switched off, only what `dive.ts`'s `warming` practises on, and only if no other galaxy is made yet), made for up to `ms` (a piece is never cut short, so a little over; `least` of them if that is under `LEAST_MS`). Returns whether
 * there was nothing left to make (so a frame that made the last of it does nothing more).
 */
export function workAhead(ms: number, now: () => number, least = 1): boolean {
  const from = now();
  let worked = false;
  let pieces = 0;
  do {
    FIRST.on = false;
    if (ahead !== null) {
      const step = ahead.steps.next();
      if (step.done === true) kept(ahead.seed, step.value);
    } else if ((!HOME.on && model !== null) || homeAhead(HOME_HEART)) return !worked;
    worked = true;
    pieces += FIRST.on ? least : 1;
  } while (now() - from < (pieces < least ? Math.max(ms, LEAST_MS) : ms));
  return false;
}

/** The galaxy in view is no longer pinned (it stays kept until the keep needs the room). */
export function leaveGalaxy(seed: number): void {
  unpin(GALAXIES, seed);
}
