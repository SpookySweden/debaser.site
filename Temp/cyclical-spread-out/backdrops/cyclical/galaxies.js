"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.galaxyMade = exports.modelGalaxy = exports.MADE = exports.KEPT_BYTES = exports.GALAXY_BYTES = exports.patchOf = exports.HOME_SEED = exports.PATCHES = void 0;
exports.isHomePatch = isHomePatch;
exports.patchSeed = patchSeed;
exports.galaxySeed = galaxySeed;
exports.sunOf = sunOf;
exports.specOfDot = specOfDot;
exports.rememberGalaxy = rememberGalaxy;
exports.specOf = specOf;
exports.enterGalaxy = enterGalaxy;
exports.makeAhead = makeAhead;
exports.workAhead = workAhead;
exports.leaveGalaxy = leaveGalaxy;
const hearth_live_1 = require("../starfieldplus/hearth-live");
const universe_1 = require("../starfieldplus/universe");
const keep_1 = require("./keep");
const places_1 = require("./places");
const rails_1 = require("./rails");
const sim_1 = require("./sim");
const home_switch_1 = require("./home-switch");
const structure_1 = require("./structure");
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
exports.PATCHES = places_1.PATCHES_HIGH;
/** The HOME galaxy's seed: STARFIELDPLUS's own universe. */
exports.HOME_SEED = universe_1.UNIVERSE_SEED;
/** The patch (column, row) a starting place falls in. */
exports.patchOf = places_1.highPatchOf;
const HOME_LOW = [Math.floor(rails_1.LATTICES.low.matter[0] / 2), Math.floor(rails_1.LATTICES.low.matter[1] / 2)];
/**
 * Whether a patch is HOME: its middle lies in LOW's middle patch (where home has always been found, so home is home at every
 * DETAIL; `places.ts` reads the same rule). A few HIGH patches are, and all hold the one HOME galaxy. None is while HOME is
 * switched off (`home-switch.ts`): then nothing in OMEGA has HOME's seed.
 */
function isHomePatch(c, r) {
    if (!home_switch_1.HOME.on)
        return false;
    const at = (0, places_1.patchMiddle)(c, r);
    const [cols, rows] = rails_1.LATTICES.low.matter;
    return Math.min(cols - 1, Math.floor((at.x / rails_1.W) * cols)) === HOME_LOW[0] && Math.min(rows - 1, Math.floor((at.y / rails_1.H) * rows)) === HOME_LOW[1];
}
/** The galaxy in patch (`c`, `r`) of cycle `n` of universe `u`. */
function patchSeed(u, n, c, r) {
    if (isHomePatch(c, r))
        return exports.HOME_SEED;
    const seed = (0, rails_1.hash)(rails_1.CYCLICAL_SEED, 12, u, n, c, r);
    return seed === exports.HOME_SEED ? seed + 1 : seed;
}
/** The galaxy dot `i` of the web holds (`matter`: the cycle's matter, `u` and `n` its universe and cycle). */
function galaxySeed(u, n, matter, i) {
    const own = matter.seeds?.[i] ?? 0;
    if (own > 0)
        return own;
    const [c, r] = (0, exports.patchOf)(matter.qx[i], matter.qy[i]);
    return patchSeed(u, n, c, r);
}
/**
 * Which of the galaxy's `shown` suns dot `i` lands at: by where in its patch the dot started (an 8 x 8 grid inside the
 * patch), so this too is the same on every machine, and dots of one patch land round different suns.
 */
function sunOf(matter, i, seed, shown) {
    const [cols, rows] = exports.PATCHES;
    const fx = Math.min(7, Math.floor(((((((matter.qx[i] / rails_1.W) % 1) + 1) % 1) * cols) % 1) * 8));
    const fy = Math.min(7, Math.floor(((((((matter.qy[i] / rails_1.H) % 1) + 1) % 1) * rows) % 1) * 8));
    return (0, rails_1.hash)(seed, 13, fx, fy) % Math.max(1, shown);
}
/**
 * What a galaxy is, by seed (OMEGA-STRUCTURE part 8): its kind and heart come from where its dot sits in the web
 * (`places.ts`), which only a caller with the cycle knows, so it says so before the galaxy is made (`rememberGalaxy`); a seed
 * nobody has spoken for (a loaded scene whose dot is gone) is a spiral.
 */
const SPECS = new Map();
/** What the galaxy of dot `i` of `matter` (seed `seed`) is, from its place in `cycle`'s web: home, a knot's seat, or by its place. */
function specOfDot(cycle, matter, i, seed) {
    if (seed === exports.HOME_SEED)
        return { kind: 'spiral', heart: places_1.HOME_HEART, home: true };
    const places = (0, places_1.placesOf)(cycle);
    const at = (0, places_1.patchIndexOf)(matter.qx[i], matter.qy[i]);
    const seat = places.seat[at];
    const trait = matter === cycle.matter ? (0, sim_1.traitsOf)(cycle)[i] : 0;
    const tilt = (matter.seeds?.[i] ?? 0) > 0 ? (((trait >> 3) & 31) * Math.PI) / 32 : (0, structure_1.tiltOf)(at);
    const size = (0, sim_1.sizeStepOf)(trait);
    if (seat >= 0)
        return { kind: 'giant', heart: (0, places_1.seatHeart)((0, places_1.seatMass)(cycle, seat)), tilt, size };
    const kind = places_1.KIND_IDS[places.kind[at]];
    return { kind, heart: (0, places_1.heartOf)(kind, seed), tilt, size };
}
/** Say what galaxy `seed` is before it is made or entered. */
function rememberGalaxy(seed, spec) {
    SPECS.set(seed, spec);
}
/** The spec for a seed: as remembered, or a spiral. */
function specOf(seed) {
    if (seed === exports.HOME_SEED)
        return { kind: 'spiral', heart: places_1.HOME_HEART, home: true };
    return SPECS.get(seed) ?? { kind: 'spiral', heart: (0, places_1.heartOf)('spiral', seed) };
}
/** One galaxy's size in the keep, as measured (Temp/cyclical/galaxy-cost.cjs: about 800 KB). */
exports.GALAXY_BYTES = 800 * 1024;
/** How much the keep holds: about thirty galaxies. */
exports.KEPT_BYTES = 24 << 20;
const GALAXIES = (0, keep_1.newKeep)({ budgetBytes: exports.KEPT_BYTES, size: () => exports.GALAXY_BYTES });
/** How many galaxies have been made (the checks: a dive back into a kept galaxy makes none). */
exports.MADE = { count: 0, ahead: 0 };
/** The galaxy being made ahead (`makeAhead`), a piece at a time; one at a time, the last asked for. */
let ahead = null;
/** NO HITCH: those begun and set aside for it, oldest first, as far as they had got: two galaxies asked for by turns would else both begin again each time. */
let aside = [];
const ASIDE = 3;
/** Galaxy `seed` in pieces, and (HEARTH) what its first picture from outside needs. */
function* buildAll(seed) {
    const spec = specOf(seed);
    const built = yield* (0, structure_1.buildSteps)(seed, spec);
    yield* (0, hearth_live_1.hearthSteps)(spec.kind, seed, built);
    return built;
}
/** Galaxy `seed` made (whatever of it was made ahead, finished) and kept (not pinned). */
function make(seed) {
    // Its systems are `makeUniverse(seed)`'s placed as lone islands (`layout.ts`); its holes are the layout's, the heart first.
    const steps = (ahead?.seed === seed ? ahead : aside.find((each) => each.seed === seed))?.steps ?? buildAll(seed);
    return kept(seed, (0, structure_1.finishBuild)(steps));
}
/** NO HITCH: what the warm-up practises on (`dive.ts`): while HOME is switched off, the last galaxy made, most likely the very one to be gone into; HOME else. */
let model = null;
const modelGalaxy = () => (home_switch_1.HOME.on ? null : model) ?? (0, structure_1.homeBuilt)(places_1.HOME_HEART);
exports.modelGalaxy = modelGalaxy;
function kept(seed, built) {
    if (ahead?.seed === seed)
        ahead = null;
    aside = aside.filter((each) => each.seed !== seed);
    const made = { seed, systems: built.systems, holes: built.holes, span: built.span, structure: built.structure, portrait: built.portrait };
    model = made;
    (0, keep_1.put)(GALAXIES, seed, made);
    return made;
}
/**
 * Galaxy `seed`'s systems and holes, from the keep or made now, and pinned as the one in view (the last one pinned is let go).
 * Home is not kept here: STARFIELDPLUS makes THE universe once for the page.
 */
function enterGalaxy(seed) {
    (0, keep_1.pin)(GALAXIES, seed);
    const have = (0, keep_1.get)(GALAXIES, seed);
    if (have !== undefined)
        return have;
    exports.MADE.count += 1;
    return make(seed);
}
/** Whether galaxy `seed` is made already (HOME: `homeAhead`'s). */
const galaxyMade = (seed) => (seed === exports.HOME_SEED ? (0, structure_1.homeAhead)(places_1.HOME_HEART) : (0, keep_1.has)(GALAXIES, seed));
exports.galaxyMade = galaxyMade;
/**
 * D9 (a): galaxy `seed` to be made AHEAD, while the pointer rests near its dot, so the dive into it finds it made. Made by
 * `workAhead`, over frames, and kept (not pinned: the one in view stays pinned). Nothing for the HOME galaxy (`workAhead` makes
 * it whenever it has nothing else to do) or one already kept. Says whether it started one.
 */
function makeAhead(seed) {
    if (seed === exports.HOME_SEED || seed === ahead?.seed || (0, keep_1.has)(GALAXIES, seed))
        return false;
    const begun = aside.find((each) => each.seed === seed) ?? null;
    aside = aside.filter((each) => each !== begun);
    if (ahead !== null)
        aside = [...aside, ahead].slice(-ASIDE);
    ahead = begun ?? { seed, steps: buildAll(seed) };
    if (begun !== null)
        return false;
    (0, hearth_live_1.hearthAhead)(specOf(seed).kind, seed);
    exports.MADE.ahead += 1;
    return true;
}
/** How long (ms) a picture's least may take. */
const LEAST_MS = 8;
/**
 * The galaxy asked for ahead, then HOME (while HOME is switched off, only what `dive.ts`'s `warming` practises on, and only if no other galaxy is made yet), made for up to `ms` (a piece is never cut short, so a little over; `least` of them if that is under `LEAST_MS`). Returns whether
 * there was nothing left to make (so a frame that made the last of it does nothing more).
 */
function workAhead(ms, now, least = 1) {
    const from = now();
    let worked = false;
    let pieces = 0;
    do {
        if (ahead !== null) {
            const step = ahead.steps.next();
            if (step.done === true)
                kept(ahead.seed, step.value);
        }
        else if ((!home_switch_1.HOME.on && model !== null) || (0, structure_1.homeAhead)(places_1.HOME_HEART))
            return !worked;
        worked = true;
        pieces += 1;
    } while (now() - from < (pieces < least ? Math.max(ms, LEAST_MS) : ms));
    return false;
}
/** The galaxy in view is no longer pinned (it stays kept until the keep needs the room). */
function leaveGalaxy(seed) {
    (0, keep_1.unpin)(GALAXIES, seed);
}
