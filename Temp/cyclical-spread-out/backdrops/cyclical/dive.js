"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.omegaEngine = exports.AROUND = exports.HINT = exports.CRASHES_OF = exports.LIVE_STEP = exports.LIVE_MOST = exports.SYSTEM_TO = exports.NEAR_WATCH = exports.TIME_MOST = exports.TO_MIDDLE = exports.WARM = exports.WEB_EASE = exports.WANTED_MS = exports.AHEAD_MS = exports.AHEAD_REACH = exports.AHEAD_DOTS = exports.STAND = exports.GALAXY_DAY_S = exports.steppedAge = exports.AGE_STEP = exports.AGE_EVERY = exports.PHASE_EVERY = exports.DIVE = void 0;
exports.dotPlace = dotPlace;
exports.goneNow = goneNow;
exports.dotInVault = dotInVault;
exports.nearPlace = nearPlace;
exports.galaxyValues = galaxyValues;
exports.skyValues = skyValues;
exports.scaleOf = scaleOf;
exports.depthOf = depthOf;
exports.galaxyOf = galaxyOf;
exports.dive = dive;
exports.standShare = standShare;
exports.climb = climb;
exports.atFarEnd = atFarEnd;
exports.stepOmega = stepOmega;
exports.renderOmega = renderOmega;
exports.placeInSoup = placeInSoup;
exports.grainsLeft = grainsLeft;
exports.ovalsNow = ovalsNow;
exports.skyShown = skyShown;
exports.sceneOut = sceneOut;
exports.sceneIn = sceneIn;
exports.actOmega = actOmega;
exports.probeGalaxy = probeGalaxy;
exports.homeWorlds = homeWorlds;
exports.standFast = standFast;
exports.onWorld = onWorld;
exports.seen = seen;
const engine_1 = require("../engine");
const loose_1 = require("../starfieldplus/loose");
const powers_1 = require("../starfieldplus/powers");
const bodies_1 = require("../starfieldplus/bodies"); // SKY
const universe_1 = require("../starfieldplus/universe"); // SKY
const skydial_1 = require("../starfieldplus/skydial"); // SKY
const crash_log_1 = require("./crash-log");
const looking_1 = require("../seeing/looking");
const switch_1 = require("../seeing/switch");
const passage_1 = require("../seeing/passage");
const hearth_live_1 = require("../starfieldplus/hearth-live");
const hearth_lens_1 = require("../starfieldplus/hearth-lens");
const hearth_1 = require("../starfieldplus/hearth");
const ways_ahead_1 = require("../starfieldplus/ways-ahead");
const switch_2 = require("../seeing/switch");
const climate_1 = require("../starfieldplus/climate");
const galaxy_1 = require("../starfieldplus/galaxy");
const stretch_1 = require("../starfieldplus/stretch");
const sim_1 = require("../starfieldplus/sim");
const grand_1 = require("../starfieldplus/grand");
const in_view_1 = require("../starfieldplus/in-view");
const nightsky_1 = require("../starfieldplus/nightsky");
const starsky_1 = require("../starfieldplus/starsky");
const framing_1 = require("../starfieldplus/framing");
const universe_2 = require("../starfieldplus/universe");
const storms_1 = require("../starfieldplus/storms");
const cycle_1 = require("./cycle");
const fate_1 = require("./fate");
const fated_hookup_1 = require("./fated-hookup");
const galaxies_1 = require("./galaxies");
const live_1 = require("../starfieldplus/nebula/live");
const nebula_hookup_1 = require("./nebula-hookup");
const home_switch_1 = require("./home-switch");
const sparkle_hookup_1 = require("./sparkle-hookup");
const suns_hookup_1 = require("./suns-hookup");
const sun_now_1 = require("../starfieldplus/sun-now");
const structure_1 = require("./structure");
const chart_1 = require("./chart");
const post_map_1 = require("./post-map");
const posts_1 = require("../starfieldplus/posts");
const mark_live_1 = require("./mark-live");
const post_names_1 = require("../post-names");
const chart_words_1 = require("./chart-words");
const skeleton_1 = require("./skeleton");
const home_arrival_1 = require("./home-arrival");
const home_show_sky_1 = require("./home-show-sky");
const layers_1 = require("../starfieldplus/layers");
const planet_1 = require("../starfieldplus/terrain/planet");
const layout_1 = require("./layout");
const quiet_1 = require("./quiet");
const surroundings_1 = require("./surroundings");
const places_1 = require("./places");
const hole_far_1 = require("../starfieldplus/hole-far");
const rails_1 = require("./rails");
const drawing_in_1 = require("./drawing-in");
const one_light_1 = require("./one-light");
const auto_near_1 = require("./auto-near");
const step_ground_1 = require("../starfieldplus/step-ground");
const aim_path_1 = require("./aim-path");
const crash_go_1 = require("./crash-go");
const foresee_1 = require("./foresee");
const edit_live_1 = require("./edit-live");
const edit_words_1 = require("./edit-words");
const hookup_1 = require("./crowd/hookup");
const hearts_1 = require("./hearts");
const live_cap_1 = require("./live-cap");
const live_step_1 = require("./live-step");
const prefetch_1 = require("./prefetch");
const omega_atlas_1 = require("./omega-atlas");
const map_marks_1 = require("./map-marks");
const click_go_1 = require("./click-go");
const pair_map_1 = require("./pair-map");
const mark_live_2 = require("./mark-live");
const phase_layer_1 = require("./phase-layer");
const cosmology_1 = require("./cosmology");
const field_1 = require("./field");
const glow_1 = require("./glow");
const readout_1 = require("./readout");
const live_2 = require("../starfieldplus/gas/live");
const ground_words_1 = require("./ground-words");
const terrain_1 = require("../starfieldplus/terrain");
const sandbox_1 = require("./sandbox");
const scene_live_1 = require("./scene-live");
const scene_words_1 = require("./scene-words");
const sandbox_rewind_1 = require("./sandbox-rewind");
const lift_1 = require("./lift");
const way_out_1 = require("./way-out");
const road_1 = require("./road");
const web_crash_marks_1 = require("./web-crash-marks");
const sim_2 = require("./sim");
const nightmap_1 = require("./nightmap");
const websky_1 = require("./websky");
const world_clock_1 = require("./world-clock");
const state_1 = require("../starfieldplus/state");
const darkmatter_1 = require("./darkmatter");
const soup_1 = require("./soup");
const opening_inside_1 = require("./opening-inside");
const darkweb_draw_1 = require("./darkweb-draw");
const mix_1 = require("../starfieldplus/mix");
/**
 * CYCLICAL OMEGA's dive (SPEC-starfield-3, push 2a; Luke, 2026-12-06: "cyclical omega is supposed to be a new itteration of
 * starfieldplus, i want it to retain the planets and stars and the controls we have there too", and "i want the process of
 * zooming in to have the same inspiration as we had in starfield plus when loading lods and zooming on a planet"). One engine,
 * `cyclical`, wrapping two: the cosmos (CYCLICAL's own state, as pushes 1-4 built it) and, once you roll in on a dot of the
 * web at the cosmos's deepest zoom, ONE STARFIELDPLUS state, made and run exactly as STARFIELDPLUS makes and runs its own
 * (`starfieldplusEngine`, by import: never copied, no gate touched). It arrives at the far end of STARFIELDPLUS's PULL-BACK
 * (the whole cloud a disc of coloured stars round one sun) and from there it IS STARFIELDPLUS: roll in to the system, FIND,
 * FOLLOW, close-up suns, SKYLINE, DESCENT into the air, every knob. Rolling out past the PULL-BACK's far end (or ESC from the
 * open sky) climbs back out: the galaxy shrinks into its dot and the web comes back round it.
 *
 * - ONE ROAD (OMEGA-STRUCTURE's DIVE.md, part 1; Luke, 2026-12-11: "the universe overlay glitches and appears at times it
 *   should not and sometimes both are visible at once", "you pick a spot and you really feel yourself going to it"): how far in
 *   you are is one number, the web's zoom (`depthOf`), and a roll is 1.25 times, on the web and in a galaxy. Past the web's
 *   deepest zoom the picture is the galaxy's, short of it the web's: never both, never a fade. The two draw your galaxy at the
 *   same cell and the same size there (the one you aim at is drawn from its own sky some way before that: `Stand`), so the one goes on as the other did, in and out, however fast you roll and wherever
 *   you turn round. The galaxy is made in the last `DIVE.unseen` steps before, the web still rolling in. From there the wheel goes to
 *   what you point at (`road.ts`).
 * - Rate 60, STARFIELDPLUS's own (its flight is stepped a sixtieth at a time); the cosmos is stepped every second step, its
 *   30 a second as before, and not at all while it is out of sight (its rails run on the clock, so it is where it should be
 *   when it comes back).
 * - Push 2b: each dot holds a galaxy of its own (`galaxies.ts`: its seed from the universe, the cycle and where the dot
 *   started, the same on every machine), made through STARFIELD's R1 (`newStars(w, h, { systems, holes })`) and kept loaded,
 *   so diving back is instant. The dot the universe's middle starts in holds the HOME galaxy (THE universe, seed 1998:
 *   STARFIELDPLUS's own, its pictures dot for dot).
 * - The atlas: STARFIELDPLUS's own store is never written. Each galaxy is made with OMEGA's own store under its own key
 *   (STARFIELD's R1, `newStars(w, h, { atlas })`: its finds kept in `debaser-cyclical`).
 * - SANDBOX's time keys drive the cosmos; a galaxy runs on its own time, never frozen (D7).
 * - Push 3 (the phase decides what is there): the dot's OWN stage of life, read from its rails fate at this moment of the
 *   cycle (`fate.ts`, PORTABLE: FATE), not the shared phase, is laid over the galaxy's knobs (`phase-layer.ts`, PORTABLE:
 *   PHASE: an unlit dot's galaxy dark, a young one the reader's own look, then black holes up, suns and glow down to the
 *   swallowed end) and given to STARFIELD's R3 as its age (redder suns, a share of them dwarfs, holes grown). Read again about
 *   once a second as the cycle moves on, HOME's too (Luke, 2026-12-22: "It goes like any other"). D7 overrides the layer's `stepped`: inside
 *   a galaxy nothing is ever frozen, POINT B included; only the cosmos's web stands still there.
 * - Push 3b (the stages too faint at the landing distance, coordinator-1206): the layer widened (young brighter than the
 *   reader's own, spent ash in SKY colours). Its STAGE VEIL (the web mixed over an unlit or swallowed galaxy) went on
 *   2026-12-11: it was the universe showing inside a galaxy.
 */
/**
 * `unseen`: the steps in which the galaxy dived into is made and set going, the web still on the screen; `reach` how near the
 * pointer (cells) a dot must be to be the one a roll goes to: about one dot's spacing at the deepest zoom, so a roll between
 * two goes to the nearer rather than nowhere.
 */
exports.DIVE = { unseen: 3, reach: 40 };
/** How often (steps) the dot's stage is read again while inside its galaxy: about once a second. */
exports.PHASE_EVERY = 60;
/** THE LONG RED GLOW: and how often its age alone, four times as often, so it grows old in small steps and never at a stroke. */
exports.AGE_EVERY = 15;
/**
 * The steps a galaxy's age is taken in (each walks the suns). Whole steps from its first light, not from when you came: whoever is in
 * it at a moment has the same suns, there since minute 20 or just arrived.
 */
exports.AGE_STEP = 0.004;
const steppedAge = (age) => Math.floor(age / exports.AGE_STEP + 1e-9) * exports.AGE_STEP;
exports.steppedAge = steppedAge;
/** Sim seconds a real second inside a galaxy at TIME 1x: STARFIELDPLUS's orbits read as a day a second (TERRAIN's own reading, `terrain/time.ts`: "with the orbit at one day a second"). A choice, stated, as CYCLE_YEARS is the cosmos's. */
exports.GALAXY_DAY_S = 86400;
exports.STAND = { made: 12, from: 22, full: 42, ease: 10, late: 4 };
/** D9 (a): the most dots near the pointer the prefetch weighs (at the deepest zoom they lie some 40 cells apart: a handful). */
exports.AHEAD_DOTS = 32;
/** D9 (a): how near the pointer (in cells) a dot must be to be made ahead: about one dot's spacing at the deepest zoom. */
exports.AHEAD_REACH = 40;
/**
 * D9 (a), PREFETCH (`prefetch.ts`, PORTABLE: PREFETCH, from the API lane, wired here): on each cosmos step, the galaxy of the
 * dot the visitor is most likely to dive into next (the one under the pointer, or ahead of it as it moves, held against
 * flapping) is made ahead and kept (`makeAhead`), so the dive's first frame does not pay the ~27 ms of making it. Only near the
 * deepest zoom (the prefetch's `zoomShare` of it) and only within AHEAD_REACH of the pointer; nothing for one already kept.
 * It is made over frames, AHEAD_MS at a time (every second step, the one the cosmos rests on), and with nothing to make for
 * the pointer, HOME is made, then the galaxies' own drawing is warmed up (`warmUp`): so a dive's first frames cost no more
 * than the next ones. While the pointer is off the web only the warm-up goes on.
 */
function lookAhead(state, values, env) {
    let a = state.ahead;
    if (a === null || a === undefined) {
        const x = new Float32Array(exports.AHEAD_DOTS);
        const heading = [0, 0];
        a = {
            pf: (0, prefetch_1.newPrefetch)({ reach: exports.AHEAD_REACH }),
            idx: new Int32Array(exports.AHEAD_DOTS),
            cols: { n: 0, seed: new Float64Array(exports.AHEAD_DOTS), x, y: new Float32Array(exports.AHEAD_DOTS) },
            view: { px: 0, py: 0, heading, zoom: 0, zoomMost: sim_2.ZOOM.most },
            heading,
            ms: 0,
            px: Number.NaN,
            py: Number.NaN,
        };
        state.ahead = a;
    }
    a.ms += 1000 / 60;
    const p = env.pointer;
    if (p === null) {
        (0, prefetch_1.resetPrefetch)(a.pf);
        a.px = Number.NaN;
        // (NO HITCH: only the warm-up, once for the page, while the map is looked at: begun with the pointer's first touch, it all fell into the flight after the click.)
        if (!state.odd && env.still !== true && (0, sandbox_1.speedNow)(state.cosmos.root.sandbox.clock, sim_2.CYCLICAL_CLOCK.now()) > 0 && exports.WARM.drawn < exports.WARM.most)
            aheadNow(state, values, env, exports.AHEAD_MS);
        return;
    }
    // Nothing is made ahead while the web is dragged or glides: those frames are all its own.
    if (p.down || state.cosmos.root.glide !== null)
        return;
    // (NO HITCH: a galaxy clicked, or rolled in on, is made before any other, and worked at in every picture: it is what will be needed.)
    const cosmos = state.cosmos;
    const going = clickedAhead(cosmos);
    if (going >= 0)
        askAhead(cosmos, going);
    const sure = going >= 0 || (state.due ?? null) !== null;
    const wanted = sure || state.wanted === true;
    if (wanted || !state.odd)
        aheadNow(state, values, env, wanted ? exports.WANTED_MS : exports.AHEAD_MS, wanted ? WANTED_LEAST : 1);
    const n = (0, sim_2.dotsNear)(cosmos, p.x, p.y, env, exports.AHEAD_REACH, a.idx, a.cols.x, a.cols.y);
    for (let k = 0; k < n; k += 1)
        a.cols.seed[k] = (0, galaxies_1.galaxySeed)(cosmos.u, cosmos.n, cosmos.cycle.matter, a.idx[k]);
    a.cols.n = n;
    // The way the pointer moved since the last step (the first step after it came: NaN, which the prefetch reads as still).
    a.heading[0] = p.x - a.px;
    a.heading[1] = p.y - a.py;
    a.px = p.x;
    a.py = p.y;
    a.view.px = p.x;
    a.view.py = p.y;
    a.view.zoom = cosmos.root.camTo.z;
    const seed = (0, prefetch_1.prefetchAt)(a.pf, a.view, a.cols, a.ms);
    if (seed !== null) {
        // What the galaxy is comes from the dot it is made for (`galaxies.ts` `specOfDot`).
        for (let k = 0; k < n; k += 1) {
            if (a.cols.seed[k] === seed) {
                (0, galaxies_1.rememberGalaxy)(seed, (0, galaxies_1.specOfDot)(cosmos.cycle, cosmos.cycle.matter, a.idx[k], seed));
                break;
            }
        }
        // (The one to be drawn on the web from its own sky is made first: `standStep`.)
        if (state.wanted !== true && !sure)
            (0, galaxies_1.makeAhead)(seed);
    }
}
/** The galaxy a click chose, while it is still to be made (once it is, the one under the pointer has its turn again); -1: none. */
function clickedAhead(cosmos) {
    const dot = (0, click_go_1.clickedTo)(cosmos.root);
    if (dot < 0 || dot >= cosmos.cycle.matter.n || cosmos.rails.matterIn[dot] === 1)
        return -1;
    return (0, galaxies_1.galaxyMade)((0, galaxies_1.galaxySeed)(cosmos.u, cosmos.n, cosmos.cycle.matter, dot)) ? -1 : dot;
}
/** What the last picture took without what was made ahead in it, and what this one's has taken (ms); how long the two may be together, and the least that is made ahead in one. */
const BESIDE = { own: 0, took: 0, most: 13, least: 2 };
/** The work of one picture that is not for it: what is asked for ahead, then the warm-up, for up to `ms`, less where the pictures themselves are heavy (NO HITCH). */
function aheadNow(state, values, env, ms, least = 1) {
    const from = sim_2.CYCLICAL_CLOCK.perf();
    if ((0, galaxies_1.workAhead)(Math.max(BESIDE.least, Math.min(ms, BESIDE.most - BESIDE.own)), sim_2.CYCLICAL_CLOCK.perf, least))
        warmUp(values, env, state.cosmos);
    BESIDE.took += sim_2.CYCLICAL_CLOCK.perf() - from;
}
/** Dot `dot`'s galaxy asked for ahead: its seed. */
function askAhead(cosmos, dot) {
    const seed = (0, galaxies_1.galaxySeed)(cosmos.u, cosmos.n, cosmos.cycle.matter, dot);
    (0, galaxies_1.rememberGalaxy)(seed, (0, galaxies_1.specOfDot)(cosmos.cycle, cosmos.cycle.matter, dot, seed));
    (0, galaxies_1.makeAhead)(seed);
    return seed;
}
/**
 * NO HITCH: whether dot `dot`'s galaxy is made, so that it can be gone into; else it is worked at (twice as long as another picture's share) and the web stands as it
 * is, as near as it goes, for the few pictures it takes. All that was left of it used to be made in the one picture of the dive.
 */
function madeFor(cosmos, dot) {
    const seed = askAhead(cosmos, dot);
    const until = sim_2.CYCLICAL_CLOCK.perf() + 2 * exports.AHEAD_MS;
    for (let n = 0; !(0, galaxies_1.galaxyMade)(seed); n += 1) {
        if (n >= WAITED_LEAST && sim_2.CYCLICAL_CLOCK.perf() >= until)
            return false;
        if (seed !== galaxies_1.HOME_SEED)
            (0, galaxies_1.workAhead)(0, sim_2.CYCLICAL_CLOCK.perf);
    }
    return true;
}
/** How long (ms) the galaxies are made ahead for in one frame. */
exports.AHEAD_MS = 4;
/** ...and in every one of them, for the galaxy that is on its way to being gone into (clicked, rolled in on). */
exports.WANTED_MS = 6;
/** ...of which so many pieces at least, if they are quick (a galaxy is about a thousand): so that on a busy machine it is still there in about as many pictures as the way in takes. */
const WANTED_LEAST = 20;
/** The least pieces of it in a picture that waits for it (`madeFor`), whatever the clock says. */
const WAITED_LEAST = 8;
/** The web's camera ease a step in OMEGA, which steps it every frame: two of these go as far as one `ZOOM.ease` did every second frame. */
exports.WEB_EASE = 1 - Math.sqrt(1 - sim_2.ZOOM.ease);
/** The warm-up: how many small pictures it draws, one a turn, and how many it has drawn. */
exports.WARM = { most: 8, drawn: 0 };
/** From how far off each of them sees the great hole (`visit.zoom`: where it begins to bend the sky, nearer, and at it); 0: one beside a sun. */
const WARM_HOLE = [0, 60, 0, 12, 1, 0, 60, 3];
/**
 * A browser runs a piece of code slowly the first few times it is asked to: the first galaxy's first step and picture took 90 ms
 * of a dive. So a few small pictures of a galaxy (`modelGalaxy`; a throwaway sky, as a dive lands in it: no finds, nothing kept) are drawn where nobody
 * sees them while the pointer is on the web, a piece a turn: what is made once for the page (the sky's band), a
 * system's weather, a step, a picture.
 */
function* warming(values, env, cosmos) {
    const small = smallOf(env);
    // (NO HITCH: which galaxies are near the pointer, asked at every step from the zoom where they have their own depth: the first few times it took 10 ms.)
    const { root } = cosmos;
    for (let k = 0; k < 6; k += 1) {
        const cam = { ...root.cam, z: 3 + k };
        (0, sim_2.dotsNear)({ ...cosmos, root: { ...root, cam, camTo: cam } }, env.w / 2, env.h / 2, env, exports.AHEAD_REACH, new Int32Array(exports.AHEAD_DOTS), new Float32Array(exports.AHEAD_DOTS), new Float32Array(exports.AHEAD_DOTS));
        yield;
    }
    yield* (0, galaxy_1.bandSteps)();
    // (NO HITCH: what the first picture of any galaxy makes once, made before it, in pieces.)
    yield* (0, grand_1.matterSteps)();
    yield;
    const home = (0, galaxies_1.modelGalaxy)();
    const world = home === null ? {} : { systems: home.systems, holes: home.holes, span: home.span, portrait: home.portrait };
    const sky = (0, sim_1.newStars)(small.w, small.h, { ...world, atlas: null });
    yield;
    sim_1.starfieldplusEngine.step(sky, values, small);
    yield;
    // (Its first world with air: with none held, every step below would work the weather out afresh.)
    let air = null;
    for (let p = 0; climate_1.WEATHER.on && air === null && p < sky.systems[0].planets.length; p += 1) {
        air = (0, climate_1.conditionsOf)(sky.systems, 0, p);
        yield;
    }
    if (air !== null) {
        const grid = (0, climate_1.startClimate)(air, 0, 0);
        for (let n = 0; n < 48; n += 1) {
            (0, climate_1.stepClimate)(grid, air, 0);
            if (n % 4 === 3)
                yield;
        }
        // (That one alone, taken as caught up with the clock, or every step after would work out a frame's most of it.)
        grid.tick = (0, climate_1.tickAt)(sky.clock, 0);
        sky.weather.system = 0;
        sky.weather.grids.set(air.planet, grid);
        yield;
    }
    sky.weather.held = true;
    (0, sim_1.goTo)(sky, 0, values);
    if (sky.visit !== null)
        sky.visit.arrive = 1;
    const pixels = new Uint32Array(small.w * small.h);
    yield* (0, in_view_1.waySteps)(sky.stars, starsky_1.FARSKY.stars);
    yield* (0, nightsky_1.fieldSteps)(sky.portrait?.field?.seed ?? 0);
    if (sky.sky !== null && sky.portrait?.skyField !== undefined)
        yield* (0, starsky_1.practiseSky)(sky.sky, sky.portrait.skyField(sky.age), sky.portrait.radius);
    (0, grand_1.setArms)([0, 2, 4]);
    yield;
    // (And the web's galaxies as a sky round one of them, asked for in the picture of the way in.)
    for (let k = 0; k < 2; k += 1) {
        const { cam } = cosmos.root;
        (0, websky_1.skyOf)(cosmos.cycle, cosmos.rails, 0, { w: env.w, h: env.h, x: cam.x, y: cam.y, height: (0, lift_1.heightOf)(cam.z, cam.lift ?? 0), k: (0, cosmology_1.spreadAt)(cosmos.rails.f) }, sky.camera, (i) => (0, sim_2.webInkOf)(cosmos, i), (i, zoom) => (0, sim_2.webOvalOf)(cosmos, i, zoom));
        yield;
    }
    while (exports.WARM.drawn < exports.WARM.most) {
        // (By turns beside its sun and near its great hole. Since THE HOLE IS FAR it bends nothing seen from a sun: all that knows how to bend, the body, the clouds, the stars behind, was gone through for the
        // first time in one picture on the way in to it, of 50 to 110 ms.)
        const near = WARM_HOLE[exports.WARM.drawn % WARM_HOLE.length];
        if (near === 0 || !sky.holes.some((hole) => hole.giant === true))
            (0, sim_1.goTo)(sky, 0, values);
        else
            (0, sim_1.goToHeart)(sky, 0, values);
        if (sky.visit !== null)
            Object.assign(sky.visit, near === 0 ? { arrive: 1 } : { arrive: 1, zoom: near, shown: near });
        sim_1.starfieldplusEngine.step(sky, values, small);
        yield;
        holdFar(sky, values);
        yield* (0, sim_1.renderSteps)(sky, values, pixels, {}, small);
        exports.WARM.drawn += 1;
        yield;
    }
}
/** The size the warming is drawn at: an eighth of the sky each way. */
function smallOf(env) {
    return { ...env, w: Math.max(1, env.w >> 3), h: Math.max(1, env.h >> 3), pointer: null, solids: [], random: () => 0.5 };
}
let warm = null;
function warmUp(values, env, cosmos) {
    if (exports.WARM.drawn >= exports.WARM.most)
        return;
    if ((warm ?? (warm = warming(values, env, cosmos))).next().done === true)
        warm = null;
}
/** The moment of the cosmos's cycle, as a share of it: its end once the cycle has turned over, its start before it. */
function shareNow(cosmos, values) {
    const { n, f } = (0, cycle_1.cycleAt)((0, sim_2.momentOf)(cosmos), (0, sim_2.minutesOf)(values), cosmos.offset);
    return n === cosmos.n ? f : n > cosmos.n ? 1 : 0;
}
const FATE_BUF = (0, fate_1.newFate)();
/**
 * Dot `dot`'s stage of life now (`fate.ts`): its rails fate read at the cosmos's moment. A cycle that has rolled on since the
 * dive is past its end for this dot (its fate is its cycle's). HOME's is one life, by whichever of its dots (`lifeDotOf`).
 */
function dotPlace(cosmos, dot, values, out = (0, fate_1.newPlace)()) {
    const f = shareNow(cosmos, values);
    HEART_OF.set(out, heartAt(cosmos, dot, f));
    return (0, fate_1.stageIntoBuf)(out, (0, fate_1.fateAt)(cosmos.cycle, (0, sim_2.lifeDotOf)(cosmos, dot), FATE_BUF), f);
}
/**
 * C8 (COSMOLOGY.md): the share of its full radius each place's heart has now (`heartShareAt`, from the shared clock, never the
 * galaxy's own time), for the phase layer. None for a place put back from a save: drawn whole, as before.
 */
const HEART_OF = new WeakMap();
function heartAt(cosmos, dot, f) {
    const own = (0, sim_2.heartSeedOf)(cosmos, (0, sim_2.lifeDotOf)(cosmos, dot));
    return own === null ? 0 : (0, cosmology_1.heartShareAt)(f, own.born, own.id, cosmos.cycle.n);
}
/** Dot `dot`'s life as the galaxy takes it up at a dive (`rephase` reads it on). */
const lifeOf = (cosmos, dot) => {
    const { cycle, n } = cosmos;
    const own = (0, sim_2.lifeDotOf)(cosmos, dot);
    const life = { fate: (0, fate_1.fateAt)(cycle, own, (0, fate_1.newFate)()), n, hole: cycle.holes[cycle.owner[own]].id, kind: (0, sim_2.swallowWords)(cosmos, dot).kind };
    return cycle.by[own] === drawing_in_1.BY_EDGE ? { ...life, edge: { x: cycle.matter.qx[own], y: cycle.matter.qy[own] } } : life;
};
/** OUT BEFORE THE END (`way-out.ts`): whether the galaxy you are in is gone from the map now. (Not one put in by hand, by a check.) */
function goneNow({ phase, cosmos }, values) {
    if (phase === null || phase === undefined)
        return null;
    const now = (0, cycle_1.cycleAt)((0, sim_2.momentOf)(cosmos), (0, sim_2.minutesOf)(values), cosmos.offset);
    // (Its dot lost while SURVEY was open, `survey.ts`: its cycle is still known.)
    return phase.life === null && phase.of !== undefined && phase.of !== now.n ? 'turned' : (0, way_out_1.whyGone)(phase.life, now);
}
/** The web's camera over the hole that has that galaxy, or over where it stood if the edge of the dark has it; over the whole web at the cycle's end and once it has turned. */
function overHole(state, life, why) {
    const { cosmos } = state;
    const { root, cycle, rails } = cosmos;
    const h = why !== 'hole' || life === null ? -1 : cycle.holes.findIndex((hole) => hole.id === life.hole);
    const at = why === 'edge' && life?.edge ? (0, rails_1.webPlaceAt)(cycle, life.edge.x, life.edge.y, Math.max(0, rails.t - rails_1.LAG)) : h < 0 ? null : { x: rails.holeX[h], y: rails.holeY[h] };
    root.camTo = at === null ? (0, sim_2.openCam)((0, cosmology_1.spreadAt)(rails.f)) : { ...at, z: way_out_1.WAY_OUT.zoom, lift: 0 };
    root.cam = { ...root.camTo };
    root.aim = null;
    root.roamed = at !== null;
    state.parked = at === null ? null : { n: cosmos.n, cam: root.cam, at: root.camTo };
    if (life !== null)
        (0, way_out_1.holdsNow)(cycle, life);
    if (!opening_inside_1.OPENING_INSIDE.on)
        return;
    // (Its hole; none, or gone by the edge: where its dot last stood; that forgotten, its cycle being over: the middle of what you look at.)
    const had = life !== null && life.n === cosmos.n && state.dot >= 0 && state.dot < cycle.matter.n;
    state.stay = { n: cosmos.n, hole: life !== null && why !== 'edge' && life.fate[fate_1.SWALLOW_AT] <= 1 ? life.hole : -1, x: why === 'edge' && at !== null ? at.x : had ? rails.matterX[state.dot] : root.cam.x, y: why === 'edge' && at !== null ? at.y : had ? rails.matterY[state.dot] : root.cam.y, dot: -1, of: null, at: sim_2.CYCLICAL_CLOCK.now() };
}
/** From this share of the cycle on the galaxy to be taken into is made ahead, `AHEAD_MS` of every other picture. */
const STAY_FROM = 0.94;
/** Seconds with no step (a tab asleep) after which nobody is taken anywhere: the whole map, as ever. */
const STAY_ASLEEP = 3000;
/** OPENING FROM INSIDE: who was put out of a galaxy, and has not touched the map since, is taken at the turn into the first to light where the hole stood (no picture of the map between). */
function stayStep(state, values, env) {
    const stay = state.stay ?? null;
    if (stay === null)
        return;
    const { cosmos } = state;
    const { root, cycle, rails, next } = cosmos;
    const real = sim_2.CYCLICAL_CLOCK.now();
    const awake = env.still === true || real - stay.at < STAY_ASLEEP;
    stay.at = real;
    if (state.rung !== 'cosmos' || !opening_inside_1.OPENING_INSIDE.on) {
        state.stay = null;
        return;
    }
    if (cosmos.n === stay.n) {
        const h = cycle.holes.findIndex((hole) => hole.id === stay.hole);
        if (h >= 0) {
            stay.x = rails.holeX[h];
            stay.y = rails.holeY[h];
        }
        if (next === null || rails.f < STAY_FROM)
            return;
        // (Another DETAIL, by hand or by AUTO: the next universe is made again with other dots.)
        if (stay.of !== next.cycle) {
            stay.of = next.cycle;
            stay.dot = (0, opening_inside_1.dotToWatch)(next.cycle, stay.x, stay.y);
        }
        if (stay.dot < 0)
            return;
        const seed = (0, galaxies_1.galaxySeed)(cosmos.u, next.n, next.cycle.matter, stay.dot);
        if ((0, galaxies_1.galaxyMade)(seed))
            return;
        (0, galaxies_1.rememberGalaxy)(seed, (0, galaxies_1.specOfDot)(next.cycle, next.cycle.matter, stay.dot, seed));
        (0, galaxies_1.makeAhead)(seed);
        if (state.odd)
            (0, galaxies_1.workAhead)(exports.AHEAD_MS, sim_2.CYCLICAL_CLOCK.perf);
        return;
    }
    state.stay = null;
    // (Any other cycle than the next, deep into it, time too fast to follow, more than one universe on the screen, or the view moved by some other hand: the map.)
    if (cosmos.n !== stay.n + 1 || rails.f >= darkmatter_1.OPENING.flight || !awake || root.roamed || (0, sim_2.panesShown)(cosmos) !== 1 || (0, sandbox_1.speedNow)(root.sandbox.clock, real) > 100)
        return;
    const dot = stay.of === cycle && stay.dot >= 0 ? stay.dot : (0, opening_inside_1.dotToWatch)(cycle, stay.x, stay.y);
    if (dot < 0)
        return;
    dive(state, dot, values, env);
    const { galaxy } = state;
    if (galaxy === null)
        return;
    state.wait = { galaxy, left: 1, over: false, near: false };
    Object.assign(galaxy, { waits: true, turns: 0 });
    // There at once, its middle in the middle of the screen, where the crunch's last point is.
    if (env.still !== true)
        for (let n = 0; n < 2; n += 1) {
            const laid = galaxyValues(state, values);
            fromDot(cosmos, galaxy, dot, laid, env, true);
            holdFar(galaxy, laid);
            if (galaxy.visit !== null && !Number.isNaN(galaxy.aim.x))
                galaxy.visit.off = { x: env.w / 2 - galaxy.aim.x, y: env.h / 2 - galaxy.aim.y };
            sim_1.starfieldplusEngine.step(galaxy, laid, { ...env, pointer: null });
        }
    Object.assign(state, { sky: skyNow(state, env), rung: 'galaxy', fade: 0, under: null, stand: null });
}
/** How much of the picture's height the galaxy waited in is across (its thin edge goes past what is seen of it: about a third is). */
const WAIT_TALL = 0.45;
/** Nearer than its far end by as much as that takes (the coordinator, 2026-12-23: "the whole cloud in sight, about a third of the picture's height"). */
function standNear(galaxy, env) {
    const { visit, portrait } = galaxy;
    if (visit === null || portrait === null)
        return;
    const c = (0, sim_1.galaxyCameraOf)(galaxy);
    const tall = (2 * c.focal * portrait.radius) / Math.max(1, Math.hypot(c.x, c.y, c.z));
    const nearer = Math.max(1, Math.min(6, (env.h * WAIT_TALL) / Math.max(1, tall)));
    visit.zoom /= nearer;
    visit.shown = visit.zoom;
}
/** The way from a galaxy's far end to its middle as it is made (`standOf`): where the opening comes from, for whoever is in it, however they turn. */
exports.TO_MIDDLE = new WeakMap();
/** How long (steps) the waiting takes to pass, once over. */
const WAIT_PASSES = 90;
/** While you wait for its first light nothing but your hand moves the view, and no other galaxy shows; then, or as you roll, both come back by degrees. */
function waitStep(state, values, env) {
    const wait = state.wait ?? null;
    if (wait === null)
        return;
    const life = state.phase?.life ?? null;
    if (state.galaxy === wait.galaxy && life !== null && shareNow(state.cosmos, values) >= life.fate[fate_1.IGNITE_AT])
        wait.over = true;
    // (At its far end while the opening hides it, so that one roll is the way out; nearer the moment it begins to show, unseen.)
    if (!wait.near && shareNow(state.cosmos, values) >= (0, opening_inside_1.opensTill)()) {
        wait.near = true;
        if (!wait.over && atFarEnd(state, values))
            standNear(wait.galaxy, env);
    }
    if (wait.over)
        wait.left = Math.max(0, wait.left - 1 / WAIT_PASSES);
    if (wait.left <= 0 || state.galaxy !== wait.galaxy) {
        wait.galaxy.waits = false;
        state.wait = null;
    }
    else
        wait.galaxy.waits = !wait.over;
}
/** A step of the way out: darker while your galaxy is gone and you are in it, lighter once you are not. Why you are out: all dark, or no motion to darken with. */
function wayOut(state, values, env) {
    const why = state.rung === 'galaxy' ? goneNow(state, values) : null;
    if (why === null && !state.dark)
        return null;
    // (Its cycle over, or nothing left on the map: no picture of it any more.)
    state.dark = why === 'end' || why === 'turned' ? 1 : (0, way_out_1.darken)(state.dark ?? 0, why !== null);
    return env.still === true || state.dark >= 1 ? why : null;
}
/** A view left over a hole, and not touched since, drawn out to the whole web before the shrink. */
function drawOut(state) {
    const parked = state.parked ?? null;
    const { root, n, rails } = state.cosmos;
    if (parked === null)
        return;
    // (Gone anywhere else since, by whatever hand: SURVEY, a click, a dive.)
    if (state.rung !== 'cosmos' || root.camTo.z !== parked.at.z || root.camTo.x !== parked.at.x || root.camTo.y !== parked.at.y) {
        state.parked = null;
        state.stay = null;
        return;
    }
    if (n === parked.n && rails.f < cycle_1.STILL_FROM)
        return;
    root.camTo = parked.at = (0, way_out_1.drawnOut)(parked.cam, (0, sim_2.openCam)((0, cosmology_1.spreadAt)(rails.f)), rails.f, n !== parked.n);
    root.cam = { ...root.camTo };
    if (root.cam.z > 1)
        return;
    state.parked = null;
    root.roamed = false;
}
/**
 * COLOURS MIX (Luke, 2026-12-11: "much more common inside black hole vaults"): whether dot `dot`'s galaxy lit inside one of
 * dark matter's sealed vaults. Its systems are then RAINBOW one in four, not one in 50 (`../starfieldplus/mix.ts`). Only
 * yes or no: where the vaults are stays dark matter's own (`matterInVault`; sealed, nothing pressed knows of them).
 */
function dotInVault(cosmos, dot) {
    if (dot < 0)
        return false;
    const { matter } = cosmos.cycle;
    return (0, darkmatter_1.matterInVault)(cosmos.cycle, (0, rails_1.lifePatchOf)((0, places_1.patchIndexOf)(matter.qx[dot], matter.qy[dot])));
}
/** The galaxy's time rate: sim seconds a real second, negative running BACKWARDS (TIME's speed on GALAXY_DAY_S; slower by its `ease` near a planet's ground). */
function galaxyRate(values) {
    return (values.backwards === true ? -1 : 1) * (typeof values.time === 'number' ? values.time : 1) * exports.GALAXY_DAY_S;
}
/** DOTS AND GLOW: a place's gas, dust and glow now (`glow.ts`), for the phase layer, as `HEART_OF` has its heart. */
const MIST_OF = new WeakMap();
function mistAt(place, cosmos, dot, values) {
    if (!glow_1.GLOW.on || dot < 0)
        return;
    const { cycle } = cosmos;
    MIST_OF.set(place, (0, glow_1.glowOf)(cycle, (0, places_1.patchIndexOf)(cycle.matter.qx[dot], cycle.matter.qy[dot]), shareNow(cosmos, values), (0, sim_2.allMeetings)(cycle), (m, patch) => (0, pair_map_1.passOf)(cycle, m, patch)));
}
/** The phase layer for this place and galaxy, over the reader's own `values`. */
function layFor(place, seed, values) {
    const lived = (0, exports.steppedAge)(place.age);
    const out = (0, phase_layer_1.phaseLayer)({ stage: place.stage, age: lived, home: seed === galaxies_1.HOME_SEED, pointB: false, heart: HEART_OF.get(place) }, values, { homeFollows: true });
    // LIVING SKY part 2: how much of its gas the galaxy has left by now (HOME too: Luke, 2026-12-22, "the inside of galaxies need to age and experience"), for its clouds.
    Object.assign(out.values, (0, field_1.gasValues)(place.stage, lived));
    // (DOTS AND GLOW: how misty its gas and dust make it, where they have been asked: `mistAt`.)
    const mist = MIST_OF.get(place);
    if (glow_1.GLOW.on && mist !== undefined)
        Object.assign(out.values, (0, glow_1.glowValues)(mist));
    // (No shooting stars or flares once a hole has it.)
    if (place.stage === 'swallowed')
        out.values.moments = 0;
    // (SUNS LIVE AND DIE: how many suns there are is their own lives' to say, not its age's, till a hole has them.)
    else if (sun_now_1.SUNS_LIVE.on && seed !== galaxies_1.HOME_SEED)
        out.values.systems = values.systems;
    return { laid: out.values, age: out.age };
}
/** The knob values the galaxy runs on: the reader's own with its phase laid over (as they are with no phase). */
/**
 * Card 1, THE SPEED SELECTOR (LIFE-LAYER.md §14.1): on a pace clock the galaxy's bodies go at the asked pace, today's motion
 * at TIME 1 being 1 HOUR/S (until card 2 gives each world its own day and year), up to TIME's top (`TIME_MOST`, the most its
 * step takes): asked for more, RUNNING says how far short it falls. On LIVE's multiples: TIME as it is set.
 * Below 1 HOUR/S TIME stays at 1 and the sky's world time alone slows; paused, TIME stays the pace's (your own flight goes on as
 * it went) and the world time alone stands (`paceGalaxy`).
 */
exports.TIME_MOST = 3;
function paceTime(clock) {
    if (!clock.own || !(clock.pace > 0))
        return undefined;
    return Math.max(1, Math.min(exports.TIME_MOST, clock.pace / sandbox_1.HOUR_S));
}
/**
 * REAL TIME and 1 MINUTE/S (Luke, 2026-12-22: "it should slow down to near real time if so chosen"), before each step of the
 * galaxy: only what goes by world time slows. The orbits, moons and thrown bodies run on a sim rate of their own (R7), and the
 * world's clock (planets' spin, their climate) is held back by the rest, as it is near a planet's ground (where a slow pace
 * stops at real time: `easedShare`). Twinkle, fire, rain, wind, the drift and your flight keep their own pace. Paused, at any speed of your own clock, the world time stands
 * (`heldShare`: 0). Once a galaxy has a sim rate it keeps one, at TIME's: dropping it would jump the orbits back to the drift's
 * own time.
 */
function paceGalaxy(galaxy, clock, values) {
    const held = (0, sandbox_1.heldShare)(clock);
    // (The air's: as slow by the ground as from orbit, where the sim's rate stops at real time.)
    galaxy.airRate = held;
    if (held !== undefined) {
        // (The step eases the sim rate by the ground's `ease` itself, and turns the planets and their weather by what is left: `step.ts`'s `heldClock`.)
        const eased = (0, sandbox_1.easedShare)(held, galaxy.ease);
        galaxy.simRate = eased / galaxy.ease;
    }
    else if (galaxy.simRate !== undefined)
        galaxy.simRate = values.time;
}
/**
 * ONE WORLD CLOCK, at the start of each step: this reader's world time moved on (`moveLine`), and `galaxy` (the one in view, or none) told
 * what it runs at. Near a planet's ground, where the sky slows time, the line goes on at its usual pace: the galaxy follows again from the orbit out.
 */
function worldStep(state, values) {
    const { cosmos } = state;
    const { clock } = cosmos.root.sandbox;
    const line = (state.line ?? (state.line = (0, world_clock_1.newLine)()));
    const galaxy = state.rung === 'galaxy' ? state.galaxy : null;
    let running = null;
    if (galaxy !== null) {
        const gv = (0, crash_go_1.goValues)(state.go, (0, sim_1.simTime)(galaxy), galaxyValues(state, values));
        const way = gv.backwards === true ? -1 : 1;
        const held = (0, sandbox_1.heldShare)(clock);
        running = { orbit: way * (held ?? gv.time), day: way * (held ?? Math.min(exports.TIME_MOST, gv.time)), air: way * (held ?? gv.time), plain: way > 0 && gv.time === 1 && !PUT_BACK.has(galaxy), at: hoursOf(galaxy) };
        if (clock.glide !== null)
            PUT_BACK.delete(galaxy);
    }
    const now = sim_2.CYCLICAL_CLOCK.now();
    const before = line.real;
    const moved = (0, world_clock_1.moveLine)(line, clock, now, (0, sim_2.minutesOf)(values), running);
    STEPPED.moved = moved;
    STEPPED.elapsed = before < 0 ? 0 : Math.max(0, (now - before) / 1000);
}
/** The galaxies of saved scenes: the reader's own copies, at their own time until [ NOW ] or until they are left. */
const PUT_BACK = new WeakSet();
const STEPPED = { moved: 'none', elapsed: 0 };
const hoursOf = (galaxy) => ({ orbit: (0, sim_1.simTime)(galaxy), day: (0, state_1.worldClock)(galaxy), air: (0, state_1.airClock)(galaxy) });
/** A galaxy's worlds moved in time by so much, what keeps its own pace (the twinkle, your flight) left as it is. */
function shiftWorlds(galaxy, orbit, day) {
    galaxy.t += orbit;
    galaxy.heldT -= orbit;
    if (galaxy.simRate !== undefined)
        galaxy.simT += orbit;
    galaxy.heldClock -= day;
}
/** From this many times out from its sun (a visit's zoom) no world is to be seen, so a galaxy is set right at once. */
const WORLDS_TO = 3 * 8;
const outOfSight = (state, galaxy) => state.rung !== 'galaxy' || (galaxy.visit !== null && galaxy.visit.planet < 0 && Math.min(galaxy.visit.zoom, galaxy.visit.shown) > WORLDS_TO);
/** After `paceGalaxy`, before its step: the galaxy kept on this reader's world time. */
function followLine(state, galaxy, values) {
    const line = state.line;
    if (line === undefined || STEPPED.moved === 'none')
        return;
    const way = values.backwards === true ? -1 : 1;
    const free = STEPPED.moved === 'set' || outOfSight(state, galaxy);
    // (The air is never slowed by the ground, so it keeps to the line down there too: `airClock`.)
    galaxy.heldAir -= (0, world_clock_1.follow)(line.air - (0, state_1.airClock)(galaxy), way * (galaxy.airRate ?? galaxy.simRate ?? values.time), STEPPED.elapsed, free);
    if (!free && galaxy.ease < 1)
        return;
    const at = hoursOf(galaxy);
    const orbits = way * (galaxy.simRate ?? values.time) * galaxy.ease;
    const days = Math.max(-exports.TIME_MOST, Math.min(exports.TIME_MOST, orbits));
    const orbit = (0, world_clock_1.follow)(line.orbit - at.orbit, orbits, STEPPED.elapsed, free);
    shiftWorlds(galaxy, orbit, (0, world_clock_1.follow)(line.day - at.day, days, STEPPED.elapsed, free));
    // (Set right by more than a step: a flight ahead worked out from before is of another hour.)
    if (free && Math.abs(orbit) > world_clock_1.ASLEEP_S && state.foresee !== undefined)
        (0, foresee_1.dropForesight)(state.foresee);
    // (Moved by hand, not by the time that went by: a crash is as long ago as it was.)
    const byHand = orbit + orbits / 60 - orbits * STEPPED.elapsed;
    if (free && (Math.abs(byHand) > 1 || line.off !== null))
        for (const record of exports.CRASHES_OF.get(galaxy)?.records ?? [])
            record.t += byHand;
}
/** The values with TIME at the pace's (one object for each values and TIME, so what is kept by them stays kept). */
const PACED = new WeakMap();
function paced(values, time) {
    if (time === undefined)
        return values;
    const kept = PACED.get(values);
    if (kept !== undefined && kept.time === time)
        return kept.values;
    const out = { ...values, time };
    PACED.set(values, { time, values: out });
    return out;
}
/**
 * Card 1's RUNNING and FRAME, measured: the world time a pace clock actually advanced a real second (inside a galaxy, its
 * bodies' own time, an hour for each second of it at TIME 1; on the web, the clock's, as the rails cost the same at any
 * pace), and what a frame takes from its first step to its picture (ms, eased), in SANDBOX too, where AUTO's governor counts
 * nothing. Both eased over about half a second.
 */
const PACE_METER = { from: -1, frameMs: 0, real: -1, world: 0, running: -1, inside: false };
/** AUTO EVERYWHERE (`auto-near.ts`): what this machine keeps smooth at each place; it lives with the thread, as `AUTO` does. */
exports.NEAR_WATCH = (0, auto_near_1.newNear)();
/** Where the viewer is, for it: null on a flight, `'web'` out of every galaxy. */
function nearPlace(state) {
    const { galaxy } = state;
    if (state.rung !== 'galaxy' || galaxy === null)
        return 'web';
    const { visit } = galaxy;
    if (visit === null)
        return 'galaxy';
    if (visit.arrive < 1)
        return null;
    if (visit.heart !== undefined)
        return 'heart';
    if (((0, step_ground_1.terrainAway)(galaxy) ?? Infinity) < step_ground_1.NEAR_GROUND.from)
        return 'ground';
    return visit.planet >= 0 ? 'world' : scaleOf(state) === 1 ? 'galaxy' : 'star';
}
function frameDone(state, values) {
    const now = sim_2.CYCLICAL_CLOCK.perf();
    // (A DETAIL picked is kept to: nothing is watched, and nothing it had learnt is left on.)
    if (!sim_2.AUTO.on || values.detail !== 'auto')
        (0, auto_near_1.resetNear)(exports.NEAR_WATCH);
    else if (PACE_METER.from >= 0)
        (0, auto_near_1.watchNear)(exports.NEAR_WATCH, nearPlace(state), now - PACE_METER.from, now, values.cell === auto_near_1.COMES, (0, sandbox_1.timeHeld)(state.cosmos.root.sandbox.clock));
    if (PACE_METER.from >= 0) {
        const cost = now - PACE_METER.from;
        BESIDE.own = Math.max(0, cost - BESIDE.took);
        PACE_METER.frameMs = PACE_METER.frameMs === 0 ? cost : PACE_METER.frameMs + (cost - PACE_METER.frameMs) * 0.1;
    }
    BESIDE.took = 0;
    PACE_METER.from = -1;
    const clock = state.cosmos.root.sandbox.clock;
    if (!clock.own || !(clock.pace > 0)) {
        PACE_METER.real = -1;
        PACE_METER.running = -1;
        return;
    }
    const galaxy = state.rung === 'galaxy' ? state.galaxy : null;
    const world = galaxy !== null ? (0, sim_1.simTime)(galaxy) * sandbox_1.HOUR_S : (0, sandbox_1.worldSince)(clock, sim_2.CYCLICAL_CLOCK.now());
    // Gone in or out: the other time is counted, from the next frame.
    if (PACE_METER.inside !== (galaxy !== null))
        PACE_METER.real = -1;
    PACE_METER.inside = galaxy !== null;
    const real = sim_2.CYCLICAL_CLOCK.now();
    const was = PACE_METER.real;
    const moved = world - PACE_METER.world;
    PACE_METER.real = real;
    PACE_METER.world = world;
    // (The first frame, or one after the rung changed which time is counted: nothing to say yet.)
    if (was < 0 || real - was <= 0 || real - was > 1000 || moved < 0)
        return;
    const pace = (moved * 1000) / (real - was);
    PACE_METER.running = PACE_METER.running < 0 ? pace : PACE_METER.running + (pace - PACE_METER.running) * 0.1;
}
/** RUNNING (world seconds a real second; only on a pace clock) and FRAME (ms) for the selector, quiet (the readout's). */
function paceReadings() {
    const out = [{ id: 'frame-ms', label: 'FRAME', value: PACE_METER.frameMs, most: 16, quiet: true }];
    // AUTO's last step near something: the page makes the dots one size bigger (`CanvasBackdrop.tsx`).
    if (exports.NEAR_WATCH.dot)
        out.push({ id: auto_near_1.AUTO_DOTS, label: 'AUTO DOTS', value: 1, most: 1, quiet: true });
    if (PACE_METER.running >= 0)
        out.push({ id: 'pace-running', label: 'RUNNING', value: PACE_METER.running, most: 1, quiet: true });
    return out;
}
function galaxyValues(state, values) {
    const phase = state.phase;
    if (phase === null || phase === undefined)
        return paced(values, paceTime(state.cosmos.root.sandbox.clock));
    const time = paceTime(state.cosmos.root.sandbox.clock);
    // (Going dark, it stays as it was.)
    if (!state.dark && (phase.own !== values || phase.time !== time)) {
        phase.laid = layFor(phase.place, state.seed, paced(values, time)).laid;
        phase.own = values;
        phase.time = time;
    }
    return skyValues(state.galaxy, state.seed, phase.laid); // SKY
}
/**
 * SKY (LIVING SKY part 9): the galaxy's `systems` once the dial has its say over the phase's (`sunsShown`, `skydial.ts`): the suns
 * shown are the first N of its rank order, so the dial moves a line and nothing moves. The dial is the sim's eased one (half a
 * second to cross), so turning it sweeps suns in or out. Never fewer than HOME's five, the system in or followed, or one pushed,
 * dwarfed or gone. The result is kept (one object) until the dial or a pin moves; `laid` itself is never written.
 */
const SKY_OF = new WeakMap();
const HOME_FIVE = bodies_1.ODD_SYSTEMS.map((one) => one.system);
const PIN_NOW = new Uint8Array(universe_1.MOST_SYSTEMS);
/** The suns the dial must not hide, as a set in `sb.pins` (written only when it changes); returns a number that changes when the set does. */
function skyPin(galaxy, seed) {
    const { sb } = galaxy;
    const top = (0, skydial_1.pinsFor)(PIN_NOW, galaxy.systems.length, galaxy.visit === null ? -1 : galaxy.visit.system, seed === galaxies_1.HOME_SEED ? HOME_FIVE : [], sb.how, powers_1.WHOLE, sb.moving);
    let same = top === sb.pinTop;
    for (let k = 0; same && k <= top; k += 1)
        if (PIN_NOW[k] !== sb.pins[k])
            same = false;
    if (!same) {
        sb.pins.set(PIN_NOW);
        sb.pinTop = top;
        PIN_KEY.set(galaxy, (PIN_KEY.get(galaxy) ?? 0) + 1);
    }
    return PIN_KEY.get(galaxy) ?? 0;
}
const PIN_KEY = new WeakMap();
function skyValues(galaxy, seed, laid) {
    const structure = galaxy === null ? undefined : structure_1.STRUCTURE_OF.get(galaxy);
    if (galaxy === null || structure === undefined)
        return laid;
    const dial = galaxy.dial >= 0 ? galaxy.dial : typeof laid.sky === 'number' ? laid.sky : 50;
    const pin = skyPin(galaxy, seed);
    const kept = SKY_OF.get(laid);
    if (kept !== undefined && kept.dial === dial && kept.pin === pin && kept.galaxy === galaxy)
        return kept.values;
    const asked = typeof laid.systems === 'number' ? laid.systems : galaxy.systems.length;
    const values = { ...laid, systems: (0, skydial_1.sunsShown)(structure.kind, (0, skydial_1.coreOf)(galaxy.systems), galaxy.systems.length, Math.round(asked), dial) };
    SKY_OF.set(laid, { dial, pin, galaxy, values });
    return values;
}
/**
 * The dot's stage read again; the galaxy aged again (R3) when its age has moved a step or its stage changed. A galaxy has one
 * age, the universe's own moment, inside as on the web (Luke, 2026-12-22: "the inside of galaxies need to age and experience"):
 * stay in one and it goes from blue to gold to red round you, and when its hole takes it, it is taken. Its planets keep their days.
 * (Until then it stood still at the age you came in at.)
 */
function rephase(state, values, env, whole) {
    const phase = state.phase;
    const galaxy = state.galaxy;
    const { cosmos } = state;
    const gone = goneNow(state, values) !== null;
    // The cosmos is out of sight and not stepped: brought to now for the label's bars, also once its cycle has turned over. (Going dark,
    // it holds still: what falls in with your galaxy would go from round it at a stroke. `climb` brings it to now.)
    if (whole && !gone)
        sim_2.cyclicalEngine.step(cosmos, values, { ...env, pointer: null });
    const life = phase?.life;
    if (phase === null || phase === undefined || life === null || life === undefined || galaxy === null || state.dot < 0)
        return;
    const before = phase.place.stage;
    const f = shareNow(cosmos, values);
    (0, fate_1.stageIntoBuf)(phase.place, life.fate, f);
    // (Gone: the picture you had goes dark as it was, `wayOut`.)
    if (gone)
        return;
    HEART_OF.set(phase.place, heartAt(cosmos, state.dot, f));
    mistAt(phase.place, cosmos, state.dot, values);
    const time = paceTime(cosmos.root.sandbox.clock);
    const { laid, age } = layFor(phase.place, state.seed, paced(values, time));
    if (whole || phase.place.stage !== before) {
        phase.laid = laid;
        phase.own = values;
        phase.time = time;
    }
    if (phase.age !== age || phase.place.stage !== before) {
        phase.age = age;
        (0, sim_1.ageStars)(galaxy, age);
    }
}
/**
 * How far out (STARFIELDPLUS's visit zoom: 1 is the system framed, about 73 the PULL-BACK's whole cloud) the readout still says
 * SYSTEM; beyond it the galaxy is what is in view.
 */
exports.SYSTEM_TO = 8;
/**
 * Which scale is in view (the `scale` reading): the web, a galaxy (its open sky or pulled back), a system, a planet. The word
 * changes as you arrive, not as you set off: on the way to another system it says GALAXY, on the way to one of this system's
 * planets (or back out to its sun) SYSTEM, and diving in COSMOS until the galaxy is whole.
 */
function scaleOf(state) {
    const galaxy = state.galaxy;
    if (state.rung !== 'galaxy' || galaxy === null)
        return 0;
    const visit = galaxy.visit;
    if (visit === null)
        return 1;
    // (THE HOLE IS FAR: on the way to it the corner counts down, from the last suns on.)
    if (visit.heart?.truly !== undefined)
        return Math.max(visit.zoom, visit.shown) / (0, hole_far_1.heartGear)(visit.heart) < exports.SYSTEM_TO ? 2 : 1;
    if (visit.arrive < 1 && state.arrived !== visit.system)
        return 1;
    if (visit.planet >= 0)
        return visit.arrive < 1 ? 2 : 3;
    return Math.max(visit.zoom, visit.shown) < exports.SYSTEM_TO ? 2 : 1;
}
/** THE one number: how far in you are, as the web's own zoom (1 the whole cosmos, ZOOM.most the web's deepest; past it, in a galaxy). */
function depthOf(state, values) {
    // Going in (`in`, the last `DIVE.unseen` steps): from the web's zoom to the zoom its dot is drawn at, which the galaxy then
    // goes on from. Rolled in on a dot the camera is lifted (`lift.ts`), so that dot is drawn nearer than the web's zoom says (a
    // quarter deeper at a fast roll: seed 10 of check-omega-rolls went 80 to 128 in one step at the hand-over, 2026-12-12).
    if (state.rung === 'in' && state.galaxy !== null && state.dot >= 0) {
        const seen = (0, sim_2.seenZoom)(state.cosmos);
        return seen * ((0, sim_2.dotZoom)(state.cosmos, state.dot) / seen) ** Math.min(1, state.fade / exports.DIVE.unseen);
    }
    if (state.rung !== 'galaxy' || state.galaxy === null)
        return (0, sim_2.seenZoom)(state.cosmos);
    return (0, road_1.webZoom)(state.galaxy, galaxyValues(state, values), sim_2.ZOOM.most);
}
/** Whether dot `dot` is still galaxy `seed` (not swallowed since, nor its cycle turned over). */
function dotHeld({ cosmos, dot, seed }) {
    const { matter } = cosmos.cycle;
    return dot >= 0 && dot < matter.n && cosmos.rails.matterIn[dot] !== 1 && (0, galaxies_1.galaxySeed)(cosmos.u, cosmos.n, matter, dot) === seed;
}
/** The sky of galaxy `seed`: the HOME galaxy as STARFIELDPLUS makes its own, any other from the keep (or made now). */
function galaxyOf(seed, env, age, now = 0) {
    // SKY SOUND's readings in the meters (R1205-18, STARFIELD's): every galaxy's, while OMEGA's `skysound` knob is up. And
    // TERRAIN's grounds (R1206-09), every galaxy's: down a rocky planet under 2.4 radii, its camera takes over.
    const features = { skySound: true, terrain: true };
    // OMEGA-STRUCTURE part 8: HOME gets the islands and its heart (`HOME_ISLANDS`; off, STARFIELDPLUS's own packed layout).
    if (seed === galaxies_1.HOME_SEED) {
        const home = (0, structure_1.homeBuilt)(places_1.HOME_HEART);
        if (home === null)
            return live((0, sim_1.newStars)(env.w, env.h, { atlas: omega_atlas_1.OMEGA_ATLAS.of('home'), features, age, now }), seed);
        const sky = live((0, sim_1.newStars)(env.w, env.h, { systems: home.systems, holes: home.holes, span: home.span, portrait: home.portrait, atlas: omega_atlas_1.OMEGA_ATLAS.of('home'), features, age, now }), seed);
        structure_1.STRUCTURE_OF.set(sky, home.structure);
        return sky;
    }
    const { systems, holes, span, structure, portrait } = (0, galaxies_1.enterGalaxy)(seed);
    // Push 3: aged as it is made (R3), so its first picture already has the dot's own age.
    const sky = live((0, sim_1.newStars)(env.w, env.h, { systems, holes, span, portrait, atlas: omega_atlas_1.OMEGA_ATLAS.of(`g${seed}`), features, age, now }), seed);
    structure_1.STRUCTURE_OF.set(sky, structure);
    return sky;
}
/**
 * Push 4: how many bodies POWERS may add to an OMEGA galaxy at once (STARFIELDPLUS's own: 160, which pull nothing between
 * them; R4's `mostFree`), before a machine shows it can carry more (LIVE_STEP). coordinator-1206's rule: the largest count
 * whose whole frame (step and drawing, in a visit, holding a body and not) keeps median 8 ms and 95th 12 on SERVER: 100 does
 * (7.9 / 9.4), 125 does not (8.4).
 */
exports.LIVE_MOST = 100;
/**
 * Push 6, SCALE: the room grows by itself (`live-cap.ts`, PORTABLE: LIVECAP), LIVE_STEP bodies at a time, while whole frames'
 * work (from the frame's first step to the end of its picture) keeps median 8 ms and 95th 12, and comes back down when it
 * does not; never under LIVE_MOST. Only a galaxy near its room (within LIVE_STEP of it) says anything about what one more
 * step would cost, so only its frames count. The room coming down takes no body away: until they are fewer, a new one takes
 * the oldest's place.
 */
exports.LIVE_STEP = 50;
/** CROWD's rooms (CROWD.md, "Rooms"): the dots shown, from 900 (a full system) up and down by the same frames. */
const CROWD_DOTS = { least: 150, most: 3000, step: 150, from: 900 };
const newRooms = () => ({
    feed: (0, live_cap_1.makeLiveRooms)({ bodies: { least: exports.LIVE_MOST, most: powers_1.MOST_FREE_EVER, step: exports.LIVE_STEP }, dots: CROWD_DOTS }),
    room: exports.LIVE_MOST,
    dots: CROWD_DOTS.from,
    light: 1200,
});
function roomWatch(state, galaxy) {
    const from = state.workFrom ?? -1;
    state.workFrom = -1;
    const sb = galaxy.sb;
    const cap = (state.cap ?? (state.cap = newRooms()));
    const bodies = sb.free.length;
    const crowd = hookup_1.CROWD_OF.get(galaxy);
    // The bodies' dial counts a frame only near its own room, the crowd's only near its (`makeLiveRooms`).
    if (from >= 0) {
        const rooms = cap.feed(sim_2.CYCLICAL_CLOCK.perf() - from, { bodies, dots: crowd?.shown ?? 0, light: crowd?.light.count ?? 0 });
        cap.room = rooms.bodies;
        cap.dots = rooms.dots;
        cap.light = rooms.light;
    }
    sb.mostFree = Math.max(cap.room, bodies);
}
/**
 * Push 4: an OMEGA galaxy's POWERS made live (R4, per state: STARFIELDPLUS's own states keep their own step and cap): every
 * free body pulls every other, planets too (`live-step.ts`), up to LIVE_MOST at once. Part 9: its heart pulls them too.
 * CROWD: it has a crowd of its own, whose grains awake follow each substep.
 */
/** CRASH MARKS (X1): each galaxy's record of its crashes. */
exports.CRASHES_OF = new WeakMap();
function live(galaxy, seed) {
    const crowd = (0, hookup_1.newCrowd)(seed);
    hookup_1.CROWD_OF.set(galaxy, crowd);
    const gravity = (0, live_step_1.makeLiveStepper)({ hearts: (0, hearts_1.heartsOf)(galaxy) });
    galaxy.sb.mostFree = exports.LIVE_MOST;
    galaxy.sb.stepper = (sb, systems, count, h, strength) => {
        (0, fated_hookup_1.fatedBefore)(galaxy); // FATED (F3): a comet something touched is guided no more
        // EDIT: a planet off its rails holds its own moons (`edit-live.ts`'s `holdMoons`), half a kick each side of the step.
        (0, edit_live_1.holdMoons)(sb, h / 2);
        gravity(sb, systems, count, h, strength);
        (0, edit_live_1.holdMoons)(sb, h / 2);
        (0, hookup_1.crowdSub)(crowd, galaxy, h);
        (0, fated_hookup_1.fatedAfter)(galaxy); // FATED (F3): a guided comet back on its path
    };
    galaxy.sb.crash = (0, hookup_1.crowdCrash)(crowd, galaxy);
    // CRASH MARKS (X1): every crash in it is written down.
    const log = (0, crash_log_1.newCrashLog)();
    exports.CRASHES_OF.set(galaxy, log);
    (0, crash_log_1.watchCrashes)(log, galaxy.sb, galaxy.systems, () => (0, sim_1.simTime)(galaxy));
    galaxy.turn = (0, fated_hookup_1.fatedTurn)(road_1.turnCamera); // FATED ("Stay on the comet"): a followed comet's camera put back before the hand moves it
    galaxy.halt = road_1.stopFlight;
    return galaxy;
}
/** Into the galaxy under `dot`, at the far end of the PULL-BACK, where the web draws it. */
function dive(state, dot, values, env) {
    const cosmos = state.cosmos;
    (0, sim_2.letWebGo)(cosmos);
    // (HOME by another of its dots, once its own is taken: there is nothing to go into.)
    state.due = null;
    if ((0, way_out_1.goneAt)(lifeOf(cosmos, dot), (0, cycle_1.cycleAt)((0, sim_2.momentOf)(cosmos), (0, sim_2.minutesOf)(values), cosmos.offset)))
        return;
    state.dark = 0;
    // (Motion off: no steps run between the still pictures, so the world time is asked now.)
    if (env.still === true)
        worldStep(state, values);
    const seed = (0, galaxies_1.galaxySeed)(cosmos.u, cosmos.n, cosmos.cycle.matter, dot);
    (0, galaxies_1.rememberGalaxy)(seed, (0, galaxies_1.specOfDot)(cosmos.cycle, cosmos.cycle.matter, dot, seed));
    (0, map_marks_1.markVisited)(seed);
    if (state.seed >= 0 && state.seed !== seed)
        (0, galaxies_1.leaveGalaxy)(state.seed);
    if (state.rung !== 'cosmos' || state.stand?.dot !== dot || state.stand.seed !== seed)
        state.stand = standOf(state, dot, seed, values, env);
    // Push 3: the dot's own stage now, laid over the knobs.
    const { stand } = state;
    const { galaxy } = stand;
    const place = dotPlace(cosmos, dot, values);
    mistAt(place, cosmos, dot, values);
    const { laid, age } = layFor(place, seed, values);
    if (age !== stand.age)
        (0, sim_1.ageStars)(galaxy, age);
    Object.assign(stand, { place, age, own: values, laid });
    state.phase = { place, age, own: values, laid, tick: 0, life: lifeOf(cosmos, dot) };
    // Its sun is found (DISCOVERY) now that it is gone to: what is followed stays as it is.
    const visit = galaxy.visit;
    if (visit !== null) {
        (0, sim_1.goTo)(galaxy, visit.system, laid);
        galaxy.visit = visit;
    }
    holdFar(galaxy, laid);
    state.galaxy = galaxy;
    state.dot = dot;
    state.seed = seed;
    state.rung = 'in';
    state.fade = 0;
    // (Motion off: no steps ease the camera, so it is where it was going.)
    if (env.still === true)
        cosmos.root.cam = { ...cosmos.root.camTo };
    // The web goes on rolling in meanwhile, on the dot where it is.
    const at = (0, sim_2.dotAt)(cosmos, dot, env);
    cosmos.root.camTo = (0, sim_2.camForDot)(cosmos, dot, Math.max(sim_2.ZOOM.most, cosmos.root.camTo.z), at.x, at.y, env);
    state.due = null;
    state.rewind = (0, sandbox_rewind_1.newRewind)();
    state.liveS = 0;
    // Motion off: no steps run between the still frames, so the galaxy is there at once, let settle as STARFIELDPLUS lets its
    // own (its `stillSteps`).
    if (env.still === true) {
        cosmos.root.cam = { ...cosmos.root.camTo };
        // (Begun as much earlier as these steps take it on.)
        shiftWorlds(galaxy, -sim_1.starfieldplusEngine.stillSteps / 60, -sim_1.starfieldplusEngine.stillSteps / 60);
        for (let n = 0; n < sim_1.starfieldplusEngine.stillSteps; n += 1) {
            fromDot(cosmos, galaxy, dot, laid, env, true);
            sim_1.starfieldplusEngine.step(galaxy, laid, env);
        }
        state.sky = skyNow(state, env);
        state.rung = 'galaxy';
        state.stand = null;
    }
}
/**
 * DIVE part 4: the sky of the galaxy being entered, from the web as it is now and the galaxy's camera as it is now (the far end's,
 * at the hand-over). Null when there is no galaxy or dot (put back from a save: STARFIELDPLUS's own nine are drawn).
 */
function skyNow(state, env) {
    const { cosmos, galaxy, dot } = state;
    if (galaxy === null || dot < 0)
        return null;
    const cam = cosmos.root.cam;
    const web = { w: env.w, h: env.h, x: cam.x, y: cam.y, height: (0, lift_1.heightOf)(cam.z, cam.lift ?? (0, lift_1.liftsOf)(cosmos.cycle).lift[dot] ?? 0), k: (0, cosmology_1.spreadAt)(cosmos.rails.f) };
    // (GALAXIES MEET: the two of a meeting where they were drawn.)
    const seen = pair_map_1.MEET.on ? (0, pair_map_1.railsSeen)(cosmos, { ...web, seen: cam.z }) : null;
    const sky = (0, websky_1.skyOf)(cosmos.cycle, seen?.rails ?? cosmos.rails, dot, web, galaxy.camera, (i) => (0, sim_2.webInkOf)(cosmos, i), (i, zoom) => (0, sim_2.webOvalOf)(cosmos, i, zoom), seen?.lift);
    return sky.length === 0 ? null : (0, websky_1.skyIn)(sky, (0, sim_2.webSeenIn)(cosmos));
}
/** Dot `dot`'s galaxy made, to be drawn on the web from its own sky: its middle followed, as a dive finds it (nothing is marked found). */
function standOf({ cosmos, line }, dot, seed, values, env) {
    (0, galaxies_1.rememberGalaxy)(seed, (0, galaxies_1.specOfDot)(cosmos.cycle, cosmos.cycle.matter, dot, seed));
    const place = dotPlace(cosmos, dot, values);
    mistAt(place, cosmos, dot, values);
    const { laid, age } = layFor(place, seed, values);
    const galaxy = galaxyOf(seed, env, age, line?.orbit);
    (0, mix_1.inVault)(galaxy, dotInVault(cosmos, dot));
    // The suns SYSTEMS shows (STARFIELDPLUS draws the first that many: the phase's count).
    const asked = typeof laid.systems === 'number' ? laid.systems : galaxy.systems.length;
    const k = (0, galaxies_1.sunOf)(cosmos.cycle.matter, dot, seed, Math.max(1, Math.min(galaxy.systems.length, Math.round(asked))));
    galaxy.atlas[k] = 1;
    (0, sim_1.goTo)(galaxy, k, laid);
    galaxy.atlas[k] = 0;
    galaxy.visited.length = 0;
    if (galaxy.visit !== null)
        galaxy.visit.arrive = 1;
    (0, road_1.fromWeb)(galaxy);
    if (galaxy.visit !== null) {
        const { yaw, pitch } = galaxy.visit;
        exports.TO_MIDDLE.set(galaxy, { x: Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: Math.cos(yaw) * Math.cos(pitch) });
    }
    return { galaxy, dot, seed, place, age, own: values, laid, steps: 0, ready: 0 };
}
/** GALAXIES MEET: a galaxy in a meeting is seen in the meeting's own grains nearly all the way in; its own sky comes only on the way into it. */
const STAND_MET = { from: 41, full: 47 };
const standBand = (cosmos, dot) => (pair_map_1.MEET.on && (0, pair_map_1.inMeeting)(cosmos, dot) ? STAND_MET : exports.STAND);
/** How much of its galaxy on the web is drawn from its own sky, 0 to 1, by the zoom its dot is drawn at. */
function standShare(state) {
    const stand = state.stand ?? null;
    if (stand === null || stand.steps <= exports.DIVE.unseen)
        return 0;
    const { from, full } = standBand(state.cosmos, stand.dot);
    const u = Math.min(1, Math.max(0, ((0, sim_2.dotZoom)(state.cosmos, stand.dot) - from) / (full - from)));
    return (u * u * (3 - 2 * u) * stand.ready) / exports.STAND.ease;
}
/** The dot to be drawn so: the one the wheel last aimed at, else the one drawn so already, else (rolled in by the keys) the one a dive would take; -1: none. */
function standWanted(state, env) {
    const { cosmos } = state;
    const { aim, cam } = cosmos.root;
    const { matterIn } = cosmos.rails;
    if (env.still === true || (0, sim_2.panesShown)(cosmos) !== 1 || (0, cycle_1.scaleAt)(cosmos.rails.f) < 1)
        return -1;
    const near = (dot) => matterIn[dot] !== 1 && (0, sim_2.dotZoom)(cosmos, dot) > exports.STAND.made;
    // (Riding a meeting, the two are seen in it, however near one goes by, till you roll in.)
    if (pair_map_1.MEET.on && (0, pair_map_1.riding)(cosmos) !== null && cam.z < STAND_MET.from)
        return -1;
    if (aim !== null && aim.dot >= 0 && near(aim.dot))
        return aim.dot;
    const had = state.stand ?? null;
    if (had !== null && dotHeld({ cosmos, dot: had.dot, seed: had.seed }) && near(had.dot))
        return had.dot;
    if (cam.z <= exports.STAND.made)
        return -1;
    const dot = dotFor(state, true, env);
    return dot >= 0 && near(dot) ? dot : -1;
}
/** On the web: the galaxy drawn from its own sky chosen, made ahead, and kept where its dot is. */
function standStep(state, values, env) {
    const { cosmos } = state;
    const dot = standWanted(state, env);
    state.wanted = false;
    // (Its dot taken, or another universe's since the cycle turned: gone at once, never aged by the life of the dot that has its number now.)
    if (state.stand && !dotHeld({ cosmos, dot: state.stand.dot, seed: state.stand.seed })) {
        (0, galaxies_1.leaveGalaxy)(state.stand.seed);
        state.stand = null;
    }
    let stand = state.stand ?? null;
    const far = (0, sim_2.dotZoom)(cosmos, stand?.dot ?? dot) <= standBand(cosmos, stand?.dot ?? dot).from;
    if (stand !== null && (dot < 0 || dot !== stand.dot || far)) {
        // (Another's turn: this one goes first, unless it is too far off to tell.)
        stand.ready -= 1;
        if (dot < 0 || far || stand.ready <= 0) {
            (0, galaxies_1.leaveGalaxy)(stand.seed);
            stand = state.stand = null;
        }
    }
    else if (stand !== null && stand.steps > exports.DIVE.unseen)
        stand.ready = Math.min(exports.STAND.ease, stand.ready + 1);
    if (stand === null) {
        if (dot < 0)
            return;
        const seed = (0, galaxies_1.galaxySeed)(cosmos.u, cosmos.n, cosmos.cycle.matter, dot);
        if (!(0, galaxies_1.galaxyMade)(seed)) {
            // (Never while the web is dragged or glides, as `lookAhead`, which works on it when there is a pointer on the screen.)
            if (env.pointer?.down === true || cosmos.root.glide !== null)
                return;
            (0, galaxies_1.rememberGalaxy)(seed, (0, galaxies_1.specOfDot)(cosmos.cycle, cosmos.cycle.matter, dot, seed));
            state.wanted = true;
            // (NO HITCH: never in the place of one that is being gone to.)
            const clicked = clickedAhead(cosmos);
            if (clicked >= 0 && clicked !== dot)
                return;
            (0, galaxies_1.makeAhead)(seed);
            if (!state.odd && env.pointer === null)
                (0, galaxies_1.workAhead)(exports.AHEAD_MS, sim_2.CYCLICAL_CLOCK.perf);
            return;
        }
        if ((0, sim_2.dotZoom)(cosmos, dot) > standBand(cosmos, dot).from)
            state.stand = standOf(state, dot, seed, values, env);
        return;
    }
    if (stand.own !== values)
        Object.assign(stand, { own: values, laid: layFor(stand.place, stand.seed, values).laid });
    stand.steps += 1;
    // (THE LONG RED GLOW: held in view on the web, it ages with its dot.)
    if (stand.steps % exports.PHASE_EVERY === 0) {
        const place = dotPlace(cosmos, stand.dot, values);
        mistAt(place, cosmos, stand.dot, values);
        const { laid, age } = layFor(place, stand.seed, values);
        if (stand.age !== age) {
            (0, sim_1.ageStars)(stand.galaxy, age);
            stand.age = age;
        }
        Object.assign(stand, { place, laid });
    }
    const standLaid = skyValues(stand.galaxy, stand.seed, stand.laid); // SKY
    fromDot(cosmos, stand.galaxy, stand.dot, standLaid, env, false);
    (0, hearts_1.keepHearts)(stand.galaxy, heartOf(standLaid));
    // (NEBULAE: its clouds from the first it is seen, so the old coloured gas never shows on the way in.)
    // (Its suns first: its clouds are theirs.)
    (0, suns_hookup_1.joinSuns)(stand.galaxy, stand.seed, stand.seed === galaxies_1.HOME_SEED ? null : (0, fate_1.fateOf)((0, fate_1.fateAt)(cosmos.cycle, stand.dot, FATE_BUF)), shareNow(cosmos, values));
    if (live_1.NEBULAE.on)
        (0, nebula_hookup_1.joinNebulae)(stand.galaxy, shareNow(cosmos, values), stand.seed === galaxies_1.HOME_SEED, (0, fate_1.fateOf)((0, fate_1.fateAt)(cosmos.cycle, stand.dot, FATE_BUF)));
    paceGalaxy(stand.galaxy, state.cosmos.root.sandbox.clock, standLaid);
    followLine(state, stand.galaxy, standLaid);
    sim_1.starfieldplusEngine.step(stand.galaxy, standLaid, { ...env, pointer: null });
}
/** The phase layer's KEY_HEART in these values (1 when the galaxy has no phase: HOME, or neutral). */
const heartOf = (values) => (typeof values.heart === 'number' ? values.heart : 1);
/**
 * A galaxy's camera set where it is drawn just as the web draws its dot, at the same cell and the same size (how far that is
 * depends on the bare patch of desk, `aim`, which it works out only when it is first stepped). `going`: rolled on into it.
 */
function fromDot(cosmos, galaxy, dot, values, env, going) {
    if (galaxy.visit === null)
        backOnRoad(cosmos, galaxy, dot, values);
    const visit = galaxy.visit;
    if (visit === null)
        return;
    holdFar(galaxy, values);
    const far = visit.zoom;
    const z = (0, sim_2.dotZoom)(cosmos, dot);
    visit.shown = far / (0, sim_2.sizeAt)(cosmos, dot, z);
    visit.zoom = going ? (far * sim_2.ZOOM.most) / cosmos.root.camTo.z : visit.shown;
    if (Number.isNaN(galaxy.aim.x))
        return;
    const at = (0, sim_2.dotAt)(cosmos, dot, env);
    visit.off = { x: at.x - galaxy.aim.x, y: at.y - galaxy.aim.y };
}
/**
 * A galaxy in open flight (no star followed) followed by its middle again, as a dive finds it, so it is laid on its dot like any other: left as it
 * was, it showed where its own camera had been left (144 cells off and 1.95 times as big in one picture: seed 39 of check-omega-rolls, 2026-12-22).
 * Nothing is marked found.
 */
function backOnRoad(cosmos, galaxy, dot, values) {
    const seed = (0, galaxies_1.galaxySeed)(cosmos.u, cosmos.n, cosmos.cycle.matter, dot);
    const asked = typeof values.systems === 'number' ? values.systems : galaxy.systems.length;
    const own = (0, galaxies_1.sunOf)(cosmos.cycle.matter, dot, seed, Math.max(1, Math.min(galaxy.systems.length, Math.round(asked))));
    const k = (0, loose_1.gone)(galaxy.sb, own) ? galaxy.systems.findIndex((_, n) => !(0, loose_1.gone)(galaxy.sb, n)) : own;
    if (k < 0)
        return;
    const found = galaxy.atlas[k];
    galaxy.atlas[k] = 1;
    (0, sim_1.goTo)(galaxy, k, values);
    galaxy.atlas[k] = found;
    if (galaxy.visit !== null)
        galaxy.visit.arrive = 1;
    (0, road_1.fromWeb)(galaxy);
}
/** The galaxy held as far out as the PULL-BACK goes round its sun (the disc of the whole cloud), already there. */
function holdFar(galaxy, values) {
    const visit = galaxy.visit;
    if (visit === null || visit.planet >= 0)
        return;
    visit.zoom = (0, sim_1.zoomMost)(galaxy, visit, values);
    visit.shown = visit.zoom;
    visit.swing = 0;
}
/**
 * Back out to the web: the cosmos brought to the moment now (it was not stepped while out of sight, and the web moves on the
 * real clock), its camera put where it draws this galaxy's dot just as the galaxy is drawn, and rolled on out as far as was
 * asked.
 */
function climb(state, values, env) {
    const { cosmos, galaxy } = state;
    (0, sim_2.letWebGo)(cosmos);
    sim_2.cyclicalEngine.step(cosmos, values, { ...env, pointer: null });
    const root = cosmos.root;
    root.camTo = { ...root.camTo, z: Math.min(sim_2.ZOOM.most, root.camTo.z) };
    root.cam = { ...root.camTo };
    const life = state.phase?.life ?? null;
    const gone = galaxy === null ? null : goneNow(state, values);
    // (HOME come in at by another of its dots, taken since: out at its own.)
    if (life !== null && gone === null && !dotHeld(state))
        state.dot = (0, sim_2.lifeDotOf)(cosmos, state.dot);
    if (gone !== null) {
        overHole(state, life, gone);
        // (From POINT B on no picture of it is drawn, on the web either.)
        state.stand = null;
        state.dark = env.still === true ? 0 : (state.dark ?? 0) >= 1 ? way_out_1.HELD : state.dark;
    }
    else if (galaxy !== null) {
        const gv = galaxyValues(state, values);
        const visit = galaxy.visit;
        const far = visit !== null && env.still !== true && atFarEnd(state, values) ? (visit.zoom / (0, sim_1.zoomMost)(galaxy, visit, gv)) : 1;
        if (dotHeld(state)) {
            const at = (0, road_1.middleCell)(galaxy);
            const z = env.still === true || visit === null ? sim_2.ZOOM.most : Math.max(1, Math.min(sim_2.ZOOM.most * 2, (0, road_1.webZoom)(galaxy, gv, sim_2.ZOOM.most)));
            root.cam = (0, sim_2.camForDot)(cosmos, state.dot, z, at.x, at.y, env);
            root.camTo = (0, sim_2.camForDot)(cosmos, state.dot, Math.max(1, sim_2.ZOOM.most / Math.max(1, far)), at.x, at.y, env);
            const phase = state.phase ?? null;
            if (phase !== null && env.still !== true && (0, road_1.toMiddle)(galaxy, gv)) {
                // (A press begun in it is over: let go on the web, it was a click in the galaxy, and dropped or changed the star it follows.)
                galaxy.pending = null;
                state.stand = { galaxy, dot: state.dot, seed: state.seed, place: phase.place, age: phase.age, own: values, laid: gv, steps: exports.DIVE.unseen + 1, ready: exports.STAND.ease };
                fromDot(cosmos, galaxy, state.dot, gv, env, false);
            }
        }
    }
    leave(state);
}
/** The galaxy left for the web. */
function leave(state) {
    state.rung = 'cosmos';
    state.sky = null;
    state.galaxy = null;
    state.phase = null;
    state.due = null;
    state.fade = 0;
    state.under = null;
    // Kept, no longer pinned: the keep may let it go when it needs the room (once it is not on the web from its own sky).
    if ((state.stand ?? null) === null)
        (0, galaxies_1.leaveGalaxy)(state.seed);
}
/** Whether the galaxy's camera is set as far out as the PULL-BACK goes (rolling out further climbs back to the web). */
function atFarEnd(state, values) {
    const galaxy = state.galaxy;
    const visit = galaxy?.visit ?? null;
    if (galaxy === null || visit === null || visit.planet >= 0)
        return false;
    return visit.zoom >= (0, sim_1.zoomMost)(galaxy, visit, galaxyValues(state, values)) * 0.999;
}
/** Whether it is rolled past there and the picture has got there: the web from here. */
function pastFarEnd(state, values) {
    const visit = state.galaxy?.visit ?? null;
    if (state.galaxy === null || visit === null || visit.planet >= 0 || visit.arrive < 1)
        return false;
    const far = (0, sim_1.zoomMost)(state.galaxy, visit, galaxyValues(state, values));
    if (!(visit.zoom > far * 1.0001 && visit.shown >= far))
        return false;
    // (Not while the view still comes round to what a flight cut short was going to, or back to how the web has it: it stands at the far end till it has.)
    if (!(0, road_1.comingRound)(visit) && !(0, sim_1.stillSettling)(visit))
        return true;
    visit.shown = far;
    return false;
}
/** Whether the web is drawn as far in as it goes. */
const drawnIn = (state) => state.cosmos.root.cam.z >= sim_2.ZOOM.most * 0.999 && (0, pair_map_1.lensOf)(state.cosmos) < 1.01;
/** The dot nearest the pointer (`aimed`: a roll), or nearest the middle of the screen (the + key, which has nothing to aim with: anywhere on it); -1: none. */
function dotFor(state, aimed, env) {
    const at = aimCell(aimed, env);
    const held = (0, sim_2.aimHeld)(state.cosmos, at.x, at.y);
    return held >= 0 ? held : (0, sim_2.dotUnder)(state.cosmos, at.x, at.y, env, aimed && env.pointer !== null ? exports.DIVE.reach : (0, sim_2.keyReach)(env), true);
}
/** The cell a roll (`aimed`) or the + key goes in at. */
const aimCell = (aimed, env) => (aimed ? env.pointer : null) ?? { x: env.w / 2, y: env.h / 2 };
/** How long the way to the nearest galaxy shows (ms), and how long its line of dots is (cells). */
exports.HINT = { ms: 1000, cells: 12 };
/** No galaxy within reach of a roll in at the deepest zoom: a dotted line from there toward the nearest. The view stays. */
function pointOn(state, aimed, env) {
    const at = aimCell(aimed, env);
    const dot = (0, sim_2.dotUnder)(state.cosmos, at.x, at.y, env, Infinity);
    state.hint = dot >= 0 ? { dot, x: at.x, y: at.y, at: sim_2.CYCLICAL_CLOCK.now() } : null;
}
function drawHint(state, pixels, palette, env) {
    const hint = state.hint ?? null;
    if (hint === null)
        return;
    if (sim_2.CYCLICAL_CLOCK.now() - hint.at > exports.HINT.ms || state.cosmos.rails.matterIn[hint.dot] === 1) {
        state.hint = null;
        return;
    }
    const to = (0, sim_2.dotAt)(state.cosmos, hint.dot, env);
    const off = Math.hypot(to.x - hint.x, to.y - hint.y);
    const white = (0, engine_1.dye)(palette, 'white');
    for (let n = 2; n <= Math.min(exports.HINT.cells, off - 2); n += 2) {
        const x = Math.floor(hint.x + ((to.x - hint.x) * n) / off);
        const y = Math.floor(hint.y + ((to.y - hint.y) * n) / off);
        if (x >= 0 && x < env.w && y >= 0 && y < env.h)
            pixels[y * env.w + x] = white;
    }
}
/** Rolled in past the web's deepest zoom: into the galaxy there once the picture is, or back to that zoom when there is none. */
function dueStep(state, values, env) {
    if (state.rung !== 'cosmos')
        return;
    const due = state.due ?? null;
    const { root } = state.cosmos;
    if (due !== null) {
        if (!drawnIn(state))
            return;
        state.due = null;
        const dot = due.dot ?? dotFor(state, due.aimed, env);
        if (dot >= 0) {
            // (One farther off than the rest is gone to first.)
            if (due.dot === undefined && !(0, sim_2.aimDot)(state.cosmos, dot, env, aimCell(due.aimed, env)))
                return;
            if (madeFor(state.cosmos, dot)) {
                if (due.dot !== undefined) {
                    // (The hand may have moved while it was made: rolled on past at that same galaxy, not at whichever lies under the pointer now.)
                    (0, sim_2.aimDot)(state.cosmos, dot, env, aimCell(due.aimed, env));
                    (0, sim_2.zoomPast)(state.cosmos, env, due.aimed);
                }
                dive(state, dot, values, env);
            }
            else {
                // (The web stands: rolled on past where the galaxy takes its place, it would leap back to it.)
                root.camTo = { ...root.cam };
                state.due = { aimed: due.aimed, dot };
            }
            return;
        }
        pointOn(state, due.aimed, env);
    }
    // (As far in as it is: one galaxy may be nearer than the web goes.)
    if (root.camTo.z > Math.max(sim_2.ZOOM.most, root.cam.z))
        root.camTo = { ...root.cam, z: Math.max(sim_2.ZOOM.most, root.cam.z) };
}
/** Out of open flight: flown to the PULL-BACK's far end round the sun last visited, the same road out as ever. False: no sun left. */
function pullOut(state, values) {
    const galaxy = state.galaxy;
    if (galaxy === null)
        return false;
    const lost = (k) => galaxy.systems[k] === undefined || (0, loose_1.gone)(galaxy.sb, k);
    const at = state.at ?? 0;
    const k = lost(at) ? galaxy.systems.findIndex((_, n) => !lost(n)) : at;
    if (k < 0)
        return false;
    const laid = galaxyValues(state, values);
    (0, sim_1.goTo)(galaxy, k, laid, -1, true);
    holdFar(galaxy, laid);
    return true;
}
function stepOmega(state, values, env) {
    if (PACE_METER.from < 0)
        PACE_METER.from = sim_2.CYCLICAL_CLOCK.perf();
    // Push 6: what a frame's work takes is timed from its first step (inside a galaxy; `roomWatch`).
    if (state.rung !== 'galaxy')
        state.workFrom = -1;
    else if ((state.workFrom ?? -1) < 0)
        state.workFrom = sim_2.CYCLICAL_CLOCK.perf();
    state.odd = !state.odd;
    state.cosmos.steps = (state.cosmos.steps ?? 0) + 1;
    worldStep(state, values);
    // (Going in or out, the hand has nothing to hold: a press held through a dive doesn't drag the web off under it.)
    // GRAND part 4: the web steps every frame (60 Hz; it was every second one, and past zoom 48 a galaxy is big enough that each
    // stepped frame moved a fifth of the picture at once), its camera easing half as far a step so it arrives as fast as before.
    state.cosmos.root.ease = exports.WEB_EASE;
    if (state.rung !== 'galaxy')
        sim_2.cyclicalEngine.step(state.cosmos, values, state.rung === 'cosmos' ? env : { ...env, pointer: null });
    else
        (0, sim_2.stampsAgain)(state.cosmos); // (The galaxies round it are the web's, which stands still meanwhile.)
    if (state.rung === 'cosmos')
        lookAhead(state, values, env);
    // MAP INTUITIVE N2: a clicked galaxy gone in to, as the + key goes in from there, once the web is drawn as far in as it goes.
    if (state.rung === 'cosmos' && (0, click_go_1.goingIn)(state.cosmos.root) && drawnIn(state) && madeFor(state.cosmos, (0, click_go_1.clickedTo)(state.cosmos.root)))
        actOmega(state, 'zoom-in', values, env);
    dueStep(state, values, env);
    if (state.rung === 'cosmos')
        standStep(state, values, env);
    if (state.rung === 'in' && state.galaxy !== null)
        fromDot(state.cosmos, state.galaxy, state.dot, galaxyValues(state, values), env, true);
    const galaxy = state.galaxy;
    if (galaxy !== null) {
        // D7: stepped in every phase, POINT B included (the layer's `stepped` is not read).
        const phase = state.phase;
        if (phase !== null && phase !== undefined && state.rung === 'galaxy') {
            phase.tick += 1;
            if (phase.tick % exports.AGE_EVERY === 0)
                rephase(state, values, env, phase.tick >= exports.PHASE_EVERY);
            if (phase.tick >= exports.PHASE_EVERY)
                phase.tick = 0;
        }
        // (X3: a click on a coming crash eases a fast TIME down to 1 for the last of the way to it.)
        const gv = (0, crash_go_1.goValues)(state.go, (0, sim_1.simTime)(galaxy), galaxyValues(state, values));
        if (state.rung !== 'galaxy') {
            [state.go, state.ghost] = [undefined, undefined];
            goLetGo(galaxy);
        }
        (0, hearts_1.keepHearts)(galaxy, heartOf(gv));
        const crowd = state.rung === 'galaxy' ? hookup_1.CROWD_OF.get(galaxy) : undefined;
        if (crowd !== undefined) {
            if (state.edit !== null && state.edit !== undefined)
                (0, hookup_1.crowdTie)(crowd, galaxy, state.edit);
            (0, hookup_1.crowdBefore)(crowd, galaxy, gv, (0, hearts_1.heartsOf)(galaxy));
        }
        // FATED (F1, F3, F4): the galaxy's own crashes, on the cosmos's moment, before its step.
        if (state.rung === 'galaxy')
            (0, fated_hookup_1.fatedOmega)(galaxy, state.seed, state.cosmos.n, state.phase?.life ? (0, fate_1.fateOf)(state.phase.life.fate) : null, state.seed === galaxies_1.HOME_SEED, shareNow(state.cosmos, values), (0, sim_2.minutesOf)(values), gv, env, state.go?.key ?? null);
        if (state.rung === 'galaxy' || state.rung === 'in')
            (0, suns_hookup_1.joinSuns)(galaxy, state.seed, sunsFate(state), shareNow(state.cosmos, values));
        if (live_1.NEBULAE.on && (state.rung === 'galaxy' || state.rung === 'in'))
            (0, nebula_hookup_1.joinNebulae)(galaxy, shareNow(state.cosmos, values), state.seed === galaxies_1.HOME_SEED, state.phase?.life ? (0, fate_1.fateOf)(state.phase.life.fate) : null);
        if (state.rung === 'galaxy')
            sparkleNow(state, galaxy, values, false);
        // (Not in the frame a dive makes it in: `renderOmega`.)
        // (Nor is anything in the hand while you go in, nor while a sinking body is held: FATED.)
        (0, mark_live_2.markBefore)(state, galaxy, gv, env); // MARK AND GO: a star clicked, and the visit its leg hangs on
        // HOME's drift turns the orbit before the step (STARFIELD's OK, 2026-12-13: the road then keeps the sun on its cell).
        const turning = state.rung === 'galaxy' ? driftStep(state, galaxy, env) : null;
        const yawWas = turning?.yaw ?? 0;
        paceGalaxy(galaxy, state.cosmos.root.sandbox.clock, gv);
        const post = postAsked(state, gv);
        if (post !== null) {
            (0, post_map_1.postBefore)(post, env);
        }
        if (state.rung !== 'in' || state.fade > 0 || (state.stand?.steps ?? 0) > 0)
            followLine(state, galaxy, gv);
        if (env.still === true)
            (0, road_1.letTurnGo)(galaxy);
        if (state.rung !== 'in' || state.fade > 0 || (state.stand?.steps ?? 0) > 0)
            sim_1.starfieldplusEngine.step(galaxy, gv, state.rung === 'galaxy' && !(0, fated_hookup_1.fatedHolding)(galaxy) ? env : { ...env, pointer: null });
        if (turning !== null && galaxy.visit === turning && state.drift !== undefined)
            state.drift.self = turning.yaw - yawWas;
        if (crowd !== undefined)
            (0, hookup_1.crowdAfter)(crowd, galaxy, gv, (state.cap ?? (state.cap = newRooms())), 1 / 60);
        // (Every way of seeing practised while one rests here: `ways-ahead.ts`.)
        if (state.rung === 'galaxy' && env.still !== true)
            (0, ways_ahead_1.waysAhead)(galaxy, values, sim_2.CYCLICAL_CLOCK.now() / 1000, sim_2.CYCLICAL_CLOCK.perf);
        if (galaxy.visit !== null)
            state.at = galaxy.visit.system;
        if (galaxy.visit === null)
            state.arrived = -1;
        else if (galaxy.visit.arrive >= 1)
            state.arrived = galaxy.visit.system;
        // Push 5: the system being edited stays in view (its card open).
        if (state.edit !== null && state.edit !== undefined && state.rung === 'galaxy')
            (0, edit_live_1.holdCamera)(state.edit, galaxy);
        if (state.go !== undefined || state.ghost !== undefined)
            goStep(state, galaxy, gv, values, env);
        // FATED ("Stay on the comet"): a comet taken by hand followed on; a flight to a mark takes the camera from it.
        if (state.go !== undefined || state.rung !== 'galaxy')
            (0, fated_hookup_1.fatedFollowEnd)(galaxy);
        else if ((0, fated_hookup_1.fatedFollowStep)(galaxy))
            (0, edit_live_1.glideBack)(galaxy);
        if (state.held)
            keepHeld(state, galaxy);
        (0, mark_live_2.markAfter)(state, galaxy, gv, env); // MARK AND GO: the camera on its way to the star marked
        if (post !== null)
            (0, post_map_1.postAfter)(post, env);
        // Push 4: a snapshot of the sandbox once a second, the untouched galaxy too (so a rewind can take the first body back);
        // untouched, it is a few small arrays. (None while paused: they would be the same one over and over, and push the rest out.)
        if (state.rung === 'galaxy' && (0, sandbox_1.heldShare)(state.cosmos.root.sandbox.clock) !== 0 && state.rewind !== null && state.rewind !== undefined) {
            state.liveS = (state.liveS ?? 0) + 1 / 60;
            const record = exports.CRASHES_OF.get(galaxy);
            if (record !== undefined)
                record.ls = state.liveS;
            if ((0, sandbox_rewind_1.rewindTick)(state.rewind, galaxy.sb, state.liveS) && crowd !== undefined)
                (0, hookup_1.crowdKeep)(crowd);
        }
        if (state.rung === 'galaxy') {
            state.aimPath ?? (state.aimPath = (0, aim_path_1.newAimPath)());
            (0, aim_path_1.stepAimPath)(state.aimPath, galaxy, gv);
            foreseeOmega(state, galaxy, gv, crowd);
        }
    }
    drawOut(state);
    stayStep(state, values, env);
    waitStep(state, values, env);
    const out = wayOut(state, values, env);
    if (state.rung === 'galaxy' && (out !== null || pastFarEnd(state, values)))
        climb(state, values, env);
    else if (state.rung === 'in') {
        state.fade += 1;
        const stand = state.stand ?? null;
        if (stand !== null) {
            stand.steps += 1;
            if (stand.steps > exports.DIVE.unseen)
                stand.ready = Math.min(exports.STAND.ease, stand.ready + exports.STAND.late);
        }
        // (One not drawn on the web yet comes in first, unless the roll goes on and on.)
        if (state.fade > exports.DIVE.unseen && (stand === null || stand.ready >= exports.STAND.ease || state.cosmos.root.cam.z > sim_2.ZOOM.most * 1.5)) {
            state.sky = skyNow(state, env);
            state.rung = 'galaxy';
            state.fade = 0;
            state.under = null;
            state.stand = null;
        }
    }
}
/** The fate this galaxy's suns live by (`suns-hookup.ts`): HOME's have none yet, and age as they always did. */
const sunsFate = (state) => (state.seed === galaxies_1.HOME_SEED || !state.phase?.life ? null : (0, fate_1.fateOf)(state.phase.life.fate));
/** THE SPARKLE (`sparkle-hookup.ts`), told the galaxy's life and the universe's moment. */
function sparkleNow(state, galaxy, values, whole) {
    (0, sparkle_hookup_1.joinSparkle)(galaxy, state.seed, state.cosmos.n, sunsFate(state), shareNow(state.cosmos, values), (0, sim_2.minutesOf)(values), (0, sim_2.momentOf)(state.cosmos), sim_2.CYCLICAL_CLOCK.now(), whole);
}
/** THE GALAXY'S MAP: what it is asked with (`post-map.ts`); null: switched off, or not in a galaxy. (One not lit yet, burnt out or swallowed has none.) */
const DEAD = new Set(['unlit', 'spent', 'swallowed']);
function postAsked(state, values) {
    const { galaxy } = state;
    const structure = !posts_1.GALAXY_MAP.on || galaxy === null || state.rung !== 'galaxy' ? undefined : structure_1.STRUCTURE_OF.get(galaxy);
    if (galaxy === null || structure === undefined)
        return null;
    return { galaxy, kind: structure.kind, chart: structure.chart, skeleton: () => chartSkeleton(state.seed, structure.kind), values, lit: values.starless !== true && !state.dark && !DEAD.has(state.phase?.place.stage ?? 'burning'), cell: sim_2.cyclicalEngine.cell(values) };
}
function renderOmega(state, values, pixels, palette, env) {
    const galaxy = state.galaxy;
    if (state.rung === 'cosmos' || galaxy === null) {
        renderWeb(state, values, pixels, palette, env);
        // MAP INTUITIVE N1: HOME's rings (or its edge line; HOME off, the way to the light) and the ticks of galaxies gone into (`map-marks.ts`).
        (0, map_marks_1.drawMapMarks)(state.cosmos, pixels, palette, env, exports.omegaEngine.cell(values));
        // GALAXIES MEET: the marks of the great collisions going on (none while a galaxy is entered).
        if (pair_map_1.MEET.on && state.rung === 'cosmos')
            (0, pair_map_1.drawMeetMarks)(state.cosmos, pixels, palette, env);
        // MAP INTUITIVE N2: the bracket round the galaxy a click would go to (or is going to).
        if (state.rung === 'cosmos')
            (0, map_marks_1.drawGoBracket)(state.cosmos, pixels, palette, env);
        drawHint(state, pixels, palette, env);
        return;
    }
    // While it is made, the web alone, so no frame has two of a dive's first costs: the galaxy is made in the first and takes
    // its first step in the second; in the last, its first weather worked out, the picture of the frame before is shown again.
    if (state.rung === 'in') {
        if (state.stand?.steps === exports.DIVE.unseen && state.under !== null && state.under.length === pixels.length) {
            pixels.set(state.under);
            return;
        }
        renderWeb(state, values, pixels, palette, env);
        if (state.under === null || state.under.length !== pixels.length)
            state.under = new Uint32Array(pixels.length);
        state.under.set(pixels);
        return;
    }
    const gv = galaxyValues(state, values);
    if (env.still === true)
        (0, suns_hookup_1.joinSuns)(galaxy, state.seed, sunsFate(state), shareNow(state.cosmos, values), true);
    if (env.still === true)
        sparkleNow(state, galaxy, values, true);
    const crowd = hookup_1.CROWD_OF.get(galaxy);
    if (crowd !== undefined) {
        // Motion off: the one still picture has the whole crowd, not its first moment.
        if (env.still === true)
            (0, hookup_1.crowdAfter)(crowd, galaxy, gv, { dots: CROWD_DOTS.most, light: crowd.light.room }, 60);
        (0, hookup_1.crowdDots)(crowd, galaxy, gv);
    }
    // (With AUTO off, a check's own hand is on the levels.)
    // (A DETAIL picked keeps the older watch, over 22 ms, the sky's and the ground's (D17), exactly as it was: AUTO's steps are AUTO's alone. What they had let go
    // comes back as it is picked, and that watch goes on from a whole picture.)
    if (sim_2.AUTO.on && values.detail === 'auto')
        Object.assign(galaxy.gov, (0, auto_near_1.shedNear)(exports.NEAR_WATCH, galaxy.gov.ground));
    else if (sim_2.AUTO.on && galaxy.gov.night !== undefined)
        Object.assign(galaxy.gov, { level: 0, ground: 0, night: undefined });
    // FOUR WAYS OF SEEING: the galaxies about you keep the inks they had on the web as you came in, so another layer has its own made.
    if (state.sky)
        state.sky = (0, websky_1.skyIn)(state.sky, looking_1.SEEING.layer, () => { (0, sim_2.webColours)(state.cosmos, palette, env.ground ?? 0); return (dot) => (0, sim_2.webInkOf)(state.cosmos, dot); });
    galaxy_1.farSky.hour = shareNow(state.cosmos, values);
    // (The web's inks as they are now, worked out once for the two that ask.)
    const inks = webInks(state, palette, env.ground ?? 0);
    galaxy_1.farSky.list = ovalsNow(state, values, palette, env.ground ?? 0, inks);
    galaxy_1.farSky.near = (0, nightmap_1.nightOf)(state.cosmos.cycle, state.sky ?? null, galaxy_1.farSky.hour, inks, palette, env.ground ?? 0);
    galaxy_1.farSky.share = (0, nightmap_1.shareAlight)(state.cosmos.cycle, galaxy_1.farSky.hour);
    // (The hot soup, from where this galaxy will be on the map.)
    const { cycle, rails } = state.cosmos;
    const [f, dot] = [galaxy_1.farSky.hour, Math.max(0, state.dot)];
    const speed = (0, sandbox_1.speedNow)(state.cosmos.root.sandbox.clock, sim_2.CYCLICAL_CLOCK.now());
    galaxy_1.farSky.soup = soup_1.SOUP.on && f < soup_1.SOUP.to && speed <= 100 ? (sky, w, h, camera) => (0, darkmatter_1.soupSky)(sky, w, h, camera, state.cosmos.detail !== 'high', env.still === true, cycle, f, rails.matterX[dot], rails.matterY[dot], palette, env.ground ?? 0) : undefined;
    // OPENING FROM INSIDE: the opening from this place (where its dot will be as the soup begins), under the soup.
    const place = opening_inside_1.OPENING_INSIDE.on && f < (0, opening_inside_1.opensTill)() && speed <= 100 ? placeOf(state, galaxy) : null;
    // (Nothing of the galaxy before the fog has cleared: the sky as it is without one is kept, to be laid over the picture.)
    const there = (0, opening_inside_1.galaxyThere)(f, (0, sim_2.minutesOf)(values));
    let bare = null;
    if (state.wait && state.wait.left >= 1) {
        galaxy_1.farSky.list = [];
        galaxy_1.farSky.near = [];
    }
    const opening = (at, sky, w, h, camera) => (0, opening_inside_1.openingSky)(sky, w, h, camera, cycle, f, at.x, at.y, palette, env.ground ?? 0, (0, sim_2.momentOf)(state.cosmos) / Math.max(1, speed), env.still === true, exports.TO_MIDDLE.get(galaxy) ?? AHEAD);
    if (place !== null || there < 1) {
        const { soup } = galaxy_1.farSky;
        galaxy_1.farSky.soup = (sky, w, h, camera) => {
            bare = sky;
            const any = place !== null && opening(place, sky, w, h, camera);
            return (soup?.(sky, w, h, camera) ?? false) || any || there < 1;
        };
    }
    try {
        sim_1.starfieldplusEngine.render(galaxy, gv, pixels, palette, env);
    }
    finally {
        galaxy_1.farSky.list = null;
        galaxy_1.farSky.hour = undefined;
        galaxy_1.farSky.near = undefined;
        galaxy_1.farSky.share = undefined;
        galaxy_1.farSky.soup = undefined;
    }
    drawAround(state, values, pixels, palette, env);
    if (bare !== null)
        (0, opening_inside_1.bareSky)(pixels, bare, env.w, env.h, there);
    // (WEIGHT draws no sky to lay it on: over its chart, which comes as it thins.)
    else if (place !== null)
        opening(place, pixels, env.w, env.h, (0, sim_1.galaxyCameraOf)(galaxy));
    if (state.aimPath)
        (0, aim_path_1.drawAimPath)(state.aimPath, galaxy, pixels, palette, env.w, env.h);
    (0, fated_hookup_1.drawFated)(galaxy, pixels, palette, env.w, env.h); // FATED (F4): a held body's old orbit, dotted
    // HOME ARRIVAL (card 1b): the home's name above its planet, in HOME only.
    if (state.home && state.seed === galaxies_1.HOME_SEED)
        (0, home_arrival_1.drawHomeLabel)(pixels, palette, env.w, env.h, homeOnScreen(galaxy, state.home, env), state.home.name, state.home.colour, scaleOf(state));
    // Card 1b-2: the guide that only leans: the worlds that will green breathe, and the world under the hand draws its orbit.
    if (state.seed === galaxies_1.HOME_SEED)
        drawHomeGuide(state, galaxy, pixels, palette, env);
    // HOME's LIFE and ENTROPY keys (`home-show-sky.ts`).
    if (state.seed === galaxies_1.HOME_SEED && (0, home_show_sky_1.homeShowOf)(state) !== 'off')
        (0, home_show_sky_1.drawHomeShow)(state, showAsk(state, galaxy, gv, values), scaleOf(state), (k, p) => planetOnScreen(galaxy, k, p, env), pixels, palette, env.w, env.h, env.ground ?? 0);
    if (state.ghost !== undefined)
        drawGhost(state.ghost, galaxy, pixels, palette, env.w, env.h);
    groundLook(galaxy, env.still === true);
    const post = there >= 1 ? postAsked(state, gv) : null;
    if (post !== null)
        (0, post_map_1.drawPostMap)(post, pixels, palette, env.ground ?? 0, env.still === true);
    if (there >= 1)
        (0, mark_live_2.drawMark)(state, pixels, palette, env, exports.omegaEngine.cell(values)); // MARK AND GO: over the finished sky
    roomWatch(state, galaxy);
}
/** (One put back from a saved scene was never on the web.) */
const AHEAD = { x: 0, y: 0, z: 1 };
/** Where on the map dot `dot` of a cycle is as its soup begins. */
const SOUP_PLACES = new WeakMap();
function placeInSoup(cycle, dot) {
    let kept = SOUP_PLACES.get(cycle);
    if (kept?.dot !== dot)
        SOUP_PLACES.set(cycle, (kept = { dot, at: (0, rails_1.webPlaceAt)(cycle, cycle.matter.qx[dot], cycle.matter.qy[dot], soup_1.SOUP.from) }));
    return kept.at;
}
/** The same for the galaxy you are in: kept with it, for its dot has another number once DETAIL has changed. Null: its dot was never known. */
const PLACE_OF = new WeakMap();
function placeOf(state, galaxy) {
    const kept = PLACE_OF.get(galaxy);
    if (kept !== undefined)
        return kept;
    if (!dotHeld(state))
        return null;
    const at = placeInSoup(state.cosmos.cycle, state.dot);
    PLACE_OF.set(galaxy, at);
    return at;
}
let stood = new Uint32Array(0);
let spots = new Float32Array(0);
/** The web, with the galaxy aimed at drawn from its own sky in place of its oval, cell by cell (`Stand`). */
function renderWeb(state, values, pixels, palette, env) {
    const { cosmos } = state;
    const stand = state.stand ?? null;
    const share = looking_1.SEEING.layer === 'weight' ? 0 : standShare(state); // (WEIGHT: a galaxy on the web is its weight, not its picture)
    if (stand === null || share <= 0) {
        cosmos.standIn = null;
        sim_2.cyclicalEngine.render(cosmos, values, pixels, palette, env);
        return;
    }
    if (stood.length !== pixels.length) {
        stood = new Uint32Array(pixels.length);
        spots = Float32Array.from(stood, (_, n) => ((Math.imul(n + 1, 2654435761) ^ Math.imul(n + 7, 1597334677)) >>> 0) / 4294967296);
    }
    sim_1.starfieldplusEngine.render(stand.galaxy, skyValues(stand.galaxy, stand.seed, stand.laid), stood, palette, env); // SKY
    cosmos.standIn = { dot: stand.dot, left: one_light_1.ONE_LIGHT.on ? grainsLeft(state, stand.dot, share, palette, env) : 1 - share };
    sim_2.cyclicalEngine.render(cosmos, values, pixels, palette, env);
    cosmos.standIn = null;
    // (Till it is wholly there its dim cells hide none of the map's grains.)
    const over = one_light_1.ONE_LIGHT.on && share < 1;
    for (let n = 0; n < pixels.length; n += 1)
        if (stood[n] !== 0 && spots[n] < share && (!over || (0, one_light_1.lightOf)(stood[n]) >= (0, one_light_1.lightOf)(pixels[n])))
            pixels[n] = stood[n];
}
/**
 * A GALAXY'S LIGHT IS ONE SUM (`one-light.ts`): how much of the map's own grains of dot `dot` still stand while `share` of its sky has come (`stood`): what that has not of the light it has
 * at this distance. (From far off its own sky is dim; till 2026-12-25 the grains went by the share alone, and a dwarf lost half its light and more on the way.)
 */
function grainsLeft(state, dot, share, palette, env) {
    if (share >= 1)
        return 0;
    const { cosmos } = state;
    const zoom = (0, sim_2.dotZoom)(cosmos, dot);
    const { half } = (0, sim_2.webOvalOf)(cosmos, dot, zoom);
    (0, sim_2.webColours)(cosmos, palette, env.ground ?? 0);
    const want = (0, one_light_1.lightAt)(places_1.KIND_IDS[(0, sim_2.traitsOf)(cosmos.cycle)[dot] & 3], (0, sim_2.webInkOf)(cosmos, dot), zoom) * half * half;
    let has = 0;
    for (let n = 0; n < stood.length; n += 1)
        if (stood[n] !== 0 && spots[n] < share)
            has += (0, one_light_1.lightOf)(stood[n]);
    // (And none at the last, whatever its sky has.)
    return Math.max(0, Math.min(1, 1 - has / Math.max(1e-6, want))) * Math.min(1, (1 - share) / LAST_OF);
}
/** The last of the grains go over so much of the share. */
const LAST_OF = 0.2;
/** How far out (`StarState.outer.p`) the galaxies round the one you are in begin to show, and where they are all there. */
exports.AROUND = { from: 0.7, full: 0.9 };
let around = new Uint32Array(0);
/**
 * The galaxies round the one you are in, seen from just outside it (DIVE.md, the one band where both are drawn): the web's own
 * ovals, as it draws them at this depth round your galaxy's middle, fading by light as you go in. Never yours a second time,
 * never the web's haze, and only on cells your galaxy leaves empty.
 */
/** How much of the web's own picture is drawn round the galaxy (0: none, 1: all of it). */
function aroundLight(state) {
    const { galaxy } = state;
    if (galaxy === null || galaxy.visit === null || galaxy.portrait === null || galaxy.outer.p <= exports.AROUND.from || !(dotHeld(state) || state.dark))
        return 0;
    const u = Math.min(1, (galaxy.outer.p - exports.AROUND.from) / (exports.AROUND.full - exports.AROUND.from));
    return u * u * (3 - 2 * u) * (1 - (state.wait?.left ?? 0));
}
/** The sky as drawn now: it gives way to the web's own picture round the galaxy (the same galaxies: never both at once). */
let skyFaded = { from: null, step: -1, list: [] };
/** The web's own ink for each of its dots as they are now, worked out when first asked for. */
function webInks(state, palette, ground) {
    let inkOf = null;
    return () => {
        if (inkOf === null)
            (0, sim_2.webColours)(state.cosmos, palette, ground);
        return (inkOf ?? (inkOf = (dot) => (0, sim_2.webInkOf)(state.cosmos, dot)));
    };
}
/** The ovals the sky is drawn with at this moment: those alight on the map (`skyLit`), giving way to the web's own picture (`skyShown`). */
function ovalsNow(state, values, palette, ground, inks = webInks(state, palette, ground)) {
    return skyShown(state, state.sky ? (0, nightmap_1.skyLit)(state.cosmos.cycle, state.sky, shareNow(state.cosmos, values), inks, palette, ground) : null);
}
function skyShown(state, sky = state.sky ?? null) {
    if (sky === null)
        return null;
    const light = aroundLight(state);
    if (light <= 0)
        return sky;
    if (light >= 1)
        return [];
    const step = Math.round((1 - light) * 16);
    if (skyFaded.from !== sky || skyFaded.step !== step) {
        const black = (0, engine_1.pixel)(0, 0, 0);
        skyFaded = { from: sky, step, list: sky.map((g) => ({ ...g, ink: (0, engine_1.mix)(black, g.ink, step / 16) })) };
    }
    return skyFaded.list;
}
function drawAround(state, values, pixels, palette, env) {
    const { galaxy, cosmos } = state;
    const light = aroundLight(state);
    if (galaxy === null || light <= 0 || looking_1.SEEING.layer === 'weight')
        return;
    const at = (0, road_1.middleCell)(galaxy);
    if (around.length !== pixels.length)
        around = new Uint32Array(pixels.length);
    around.fill(0);
    (0, sim_2.renderNeighbours)(cosmos, around, palette, env, (0, sim_2.camForDot)(cosmos, state.dot, (0, road_1.webZoom)(galaxy, galaxyValues(state, values), sim_2.ZOOM.most), at.x, at.y, env), state.dot);
    const ground = env.ground === undefined || env.ground === 0 ? (0, engine_1.pixel)(0, 0, 0) : env.ground;
    for (let i = 0; i < pixels.length; i += 1) {
        if (around[i] === 0)
            continue;
        const there = pixels[i];
        const shown = light >= 1 ? around[i] : (0, engine_1.mix)(ground, around[i], light);
        if (there === 0) {
            pixels[i] = shown;
            continue;
        }
        // A nebula's faint stain does not claim the cell (GRAND part 3): the neighbour shows through it, the brighter of the two
        // in each colour. A star, a grain or a lit cloud (brighter than a stain) is never covered.
        if ((there & 255) <= STAIN && ((there >>> 8) & 255) <= STAIN && ((there >>> 16) & 255) <= STAIN) {
            pixels[i] = (0, engine_1.pixel)(Math.max(there & 255, shown & 255), Math.max((there >>> 8) & 255, (shown >>> 8) & 255), Math.max((there >>> 16) & 255, (shown >>> 16) & 255));
        }
    }
}
/** The most any colour of a cell may hold for the cell to count as only a nebula's stain, so a neighbour galaxy shows through (`drawAround`). */
const STAIN = 56;
/** What the sky holds, for the page to save (push 7): the galaxy in view with what was added to it, or the cosmos's web. */
function sceneOut(state) {
    // (Its zoom as the middle of the web's heights reads it, unless the view is past that: `lift.ts`.)
    const { x, y, z: near, lift } = state.cosmos.root.camTo;
    const web = { x, y, z: (0, lift_1.refocus)(near, lift ?? 0, 0) ?? near };
    const galaxy = state.galaxy;
    if (galaxy === null || (state.rung !== 'galaxy' && state.rung !== 'in'))
        return { galaxy: null, bodies: [], sky: { web, galaxy: null } };
    // An edited system's camera sits on a body of it (the EDIT card's hold: its planet or sun, BODY EDITOR F1; or a loaded
    // scene's): kept with it.
    const live = state.edit;
    const taken = live?.hold && state.galaxy !== null ? (0, edit_live_1.heldBody)(live, state.galaxy) : null;
    const on = taken ?? state.held?.on ?? null;
    const from = taken !== null ? live?.hold : state.held?.hold;
    const { bodies, at } = (0, scene_live_1.bodiesOut)(galaxy.sb, on);
    const hold = at < 0 || !from ? null : { body: at, dx: from.dx, dy: from.dy, dz: from.dz, yaw: from.yaw, pitch: from.pitch };
    return { galaxy: state.seed, bodies, sky: { web, galaxy: (0, scene_live_1.galaxyOut)(galaxy, state.dot, state.phase?.place ?? null, hold) } };
}
/**
 * A saved scene put on the sky (push 7): the web's camera where it was, and the galaxy made again from its seed with its time,
 * its pushed and blown up systems, what was added and where you were in it. Its dot is the one it was saved in when this
 * moment of the cycle still has it (the stage of life then goes on with the cycle); otherwise it keeps the stage it had.
 */
function sceneIn(state, part, values, env) {
    const { cosmos } = state;
    const sky = (0, scene_live_1.readSky)(part.sky);
    sim_2.cyclicalEngine.step(cosmos, values, env);
    (0, sim_2.letWebGo)(cosmos);
    if (sky.web !== null) {
        // (As far out as the whole web is at this moment: `openCam`.)
        const z = Math.min(sim_2.ZOOM.most, Math.max(1 / (0, cosmology_1.spreadAt)(cosmos.rails.f), sky.web.z));
        cosmos.root.camTo = { x: sky.web.x, y: sky.web.y, z };
        cosmos.root.cam = { x: sky.web.x, y: sky.web.y, z };
    }
    if (state.galaxy !== null)
        (0, galaxies_1.leaveGalaxy)(state.seed);
    state.galaxy = null;
    state.phase = null;
    state.stand = null;
    state.held = null;
    state.due = null;
    state.edit = null;
    state.editShut = true;
    state.rung = 'cosmos';
    state.fade = 0;
    state.dark = 0;
    state.parked = null;
    state.stay = null;
    const seed = part.galaxy;
    const saved = sky.galaxy;
    if (typeof seed !== 'number' || !Number.isSafeInteger(seed) || seed < 0 || saved === null)
        return;
    // A scene saved inside HOME while HOME is switched off: the whole web (the scene itself is kept, for when HOME is back).
    if (seed === galaxies_1.HOME_SEED && !home_switch_1.HOME.on) {
        cosmos.root.camTo = (0, sim_2.openCam)((0, cosmology_1.spreadAt)(cosmos.rails.f));
        cosmos.root.cam = (0, sim_2.openCam)((0, cosmology_1.spreadAt)(cosmos.rails.f));
        return;
    }
    const matter = cosmos.cycle.matter;
    const dot = saved.dot >= 0 && saved.dot < matter.n && (0, galaxies_1.galaxySeed)(cosmos.u, cosmos.n, matter, saved.dot) === seed ? saved.dot : -1;
    if (dot >= 0)
        (0, galaxies_1.rememberGalaxy)(seed, (0, galaxies_1.specOfDot)(cosmos.cycle, matter, dot, seed));
    const life = dot >= 0 ? lifeOf(cosmos, dot) : null;
    // (OUT BEFORE THE END: one that has gone opens on the web, over its hole; from POINT B there is no galaxy to be in.)
    const gone = dot >= 0 || saved.place !== null ? (0, way_out_1.whyGone)(life, { n: cosmos.n, f: cosmos.rails.f }) : null;
    if (gone !== null)
        return overHole(state, life, gone);
    const place = dot >= 0 ? dotPlace(cosmos, dot, values) : saved.place;
    if (place !== null)
        mistAt(place, cosmos, dot, values);
    const { laid, age } = place === null ? { laid: values, age: undefined } : layFor(place, seed, values);
    const galaxy = galaxyOf(seed, env, age);
    (0, mix_1.inVault)(galaxy, dotInVault(cosmos, dot));
    const on = (0, scene_live_1.putBack)(galaxy, saved, part.bodies);
    // ONE WORLD CLOCK: its own time wins, and this reader's goes on from there.
    if (state.line === undefined)
        worldStep(state, values);
    Object.assign(state.line, hoursOf(galaxy), { clock: cosmos.root.sandbox.clock, real: sim_2.CYCLICAL_CLOCK.now(), off: null });
    PUT_BACK.add(galaxy);
    const visit = saved.visit;
    const to = visit === null ? undefined : galaxy.systems[visit.system];
    if (visit !== null && to !== undefined && visit.planet < to.planets.length) {
        (0, sim_1.goTo)(galaxy, visit.system, laid, visit.planet);
        if (galaxy.visit !== null)
            Object.assign(galaxy.visit, { arrive: 1, yaw: visit.yaw, pitch: visit.pitch, zoom: visit.zoom, shown: visit.zoom });
    }
    state.galaxy = galaxy;
    state.seed = seed;
    state.dot = dot;
    state.phase = place === null ? null : { place, age, own: values, laid, tick: 0, life };
    state.rung = 'galaxy';
    state.rewind = (0, sandbox_rewind_1.newRewind)();
    state.liveS = 0;
    if (on !== null && saved.hold !== null) {
        state.held = { on, hold: saved.hold };
        keepHeld(state, galaxy);
    }
}
/** The camera kept on a loaded scene's held body, as the EDIT card kept it (`holdCamera`); let go when that body is gone. */
function keepHeld(state, galaxy) {
    const held = state.held;
    if (held === null || held === undefined)
        return;
    if (!held.on.alive || !galaxy.sb.free.includes(held.on) || galaxy.visit !== null) {
        state.held = null;
        return;
    }
    (0, edit_live_1.standFrom)(galaxy, held.on, held.hold);
}
/** What goes in, what goes out, and what turns or moves the view (any of these lets go of a dive or climb not yet begun). */
const INWARD = new Set(['wheel-in', 'zoom-in']);
const OUTWARD = new Set(['wheel-out', 'zoom-out', 'wide']);
const LOOKING = new Set(['left', 'right', 'up', 'down']);
/** A loaded scene's held camera let go by a touch: it glides back to the sky's own flight, as after a visit. */
function letHeldGo(state) {
    if (!state.held)
        return;
    state.held = null;
    if (state.galaxy !== null)
        (0, edit_live_1.glideBack)(state.galaxy);
}
/** When the last roll out was with motion off. */
let stillRoll = 0;
function actOmega(state, action, values, env) {
    // What HOME's keys show, told by the page on a timer: never a touch.
    if ((0, home_show_sky_1.takeShow)(state, action))
        return;
    // THE GALAXY'S MAP asked for in the address: the page is answered with no names, and says it no more.
    if (action === post_names_1.MAP_ON) {
        if (!posts_1.GALAXY_MAP.on || state.postTold === undefined)
            state.postTold = { told: '-' };
        posts_1.GALAXY_MAP.on = true;
        return;
    }
    // HOME's drift: a key or the wheel is a touch (the home and SANDBOX's clock, told by the page on a timer, are not).
    if (state.drift !== undefined && (0, home_arrival_1.readHomeAction)(action) === undefined && (0, sandbox_1.readSandboxAction)(action) === null)
        state.drift.alone = 0;
    if (action !== scene_words_1.SCENE_SAVE && (0, home_arrival_1.readHomeAction)(action) === undefined && (0, sandbox_1.readSandboxAction)(action) === null)
        state.parked = state.stay = null;
    // Push 7: a scene asked for, or put back.
    if (action === scene_words_1.SCENE_SAVE) {
        state.sceneDue = true;
        return;
    }
    const scene = (0, scene_words_1.readSceneAction)(action);
    if (scene !== null) {
        sceneIn(state, scene, values, env);
        return;
    }
    // (Motion off no step puts you out of a galaxy that is gone: the next key does, `way-out.ts`.)
    if (env.still === true && state.rung === 'galaxy' && goneNow(state, values) !== null) {
        climb(state, values, env);
        return;
    }
    // CRASH MARKS (X1): the strip's key: SMART, then ALL, then OFF.
    if (action === crash_log_1.CRASHES_ACTION) {
        state.crashes = (0, crash_log_1.nextMode)(state.crashes ?? 'smart');
        return;
    }
    // CRASH MARKS (X3): a mark clicked.
    if (action.startsWith(crash_go_1.GO_ACTION)) {
        goOmega(state, action.slice(crash_go_1.GO_ACTION.length), values, env);
        return;
    }
    // Push 5: the EDIT card's keys (inside a galaxy, for the body whose card is open).
    if (action.startsWith('edit')) {
        actEdit(state, action, values);
        return;
    }
    // HOME ARRIVAL (card 1b): the page tells the home picked (or none).
    const home = (0, home_arrival_1.readHomeAction)(action);
    if (home !== undefined) {
        state.home = home;
        (0, map_marks_1.setHomeName)(home?.name ?? '');
        return;
    }
    // SANDBOX's clock and tools are the cosmos's, whatever is in view.
    if ((0, sandbox_1.readSandboxAction)(action) !== null) {
        sim_2.cyclicalEngine.action?.(state.cosmos, action, values, env);
        return;
    }
    // Any other key of yours takes the camera back (the flight to a crash ends; a ghost goes on).
    if (state.go !== undefined || (state.galaxy !== null && (0, fated_hookup_1.fatedFollowEnd)(state.galaxy))) { // FATED: a followed comet too
        state.go = undefined;
        goLetGo(state.galaxy);
        if (state.galaxy !== null)
            (0, edit_live_1.glideBack)(state.galaxy);
    }
    if ((0, mark_live_2.markAct)(state, action, () => galaxyValues(state, values), env))
        return; // MARK AND GO: the wheel goes to the star marked
    // OMEGA-STRUCTURE part 8, TO THE HEART: fly to the giant hole itself (nothing in a dwarf, or outside a galaxy).
    if (action === structure_1.TO_HEART) {
        const structure = state.galaxy === null ? undefined : structure_1.STRUCTURE_OF.get(state.galaxy);
        if (state.rung !== 'galaxy' || state.galaxy === null || structure === undefined)
            return;
        const laid = galaxyValues(state, values);
        const to = (0, structure_1.heartVisit)(structure, state.galaxy.systems, typeof laid.systems === 'number' ? Math.round(laid.systems) : state.galaxy.systems.length);
        if (to === null)
            return;
        letHeldGo(state);
        (0, sim_1.goToHeart)(state.galaxy, to.system, laid);
        return;
    }
    // MAP INTUITIVE N1: FORGET VISITS takes the galaxies' rings too (inside a galaxy it goes on to wipe its suns' as well).
    if (action === 'forget')
        (0, map_marks_1.forgetVisited)();
    if (action !== sandbox_1.REWIND_ACTION)
        letHeldGo(state);
    // Push 4: the rewind key works inside a galaxy only (the cosmos rewinds by its own TIME bar).
    if (action === sandbox_1.REWIND_ACTION && state.rung !== 'galaxy')
        return;
    if (state.rung === 'cosmos') {
        // MAP INTUITIVE N2: a roll where a galaxy was clicked goes in to that galaxy (it has glided from under the pointer).
        if (action === 'wheel-in' && (0, click_go_1.wheelMeansGo)(state.cosmos.root, env.pointer)) {
            (0, click_go_1.goIn)(state.cosmos.root);
            return;
        }
        if (INWARD.has(action) && state.cosmos.root.camTo.z >= sim_2.ZOOM.most * 0.999) {
            if (state.due?.dot !== undefined)
                return;
            const aimed = action === 'wheel-in';
            // (Motion off, the rolls of one flick come with no step between: what is under the pointer is read where they have got to.)
            if (env.still === true)
                state.cosmos.root.cam = { ...state.cosmos.root.camTo };
            const dot = env.still === true || drawnIn(state) ? dotFor(state, aimed, env) : -1;
            // (A galaxy farther off than the rest is gone to first, as the web goes: `lift.ts`.)
            const near = dot >= 0 && (0, sim_2.aimDot)(state.cosmos, dot, env, aimCell(aimed, env));
            const past = env.still !== true && !drawnIn(state);
            if (near && env.still !== true && !madeFor(state.cosmos, dot)) {
                state.due = { aimed, dot };
                return;
            }
            if (near ? env.still !== true : dot >= 0 || past)
                (0, sim_2.zoomPast)(state.cosmos, env, aimed);
            if (near)
                dive(state, dot, values, env);
            else if (dot < 0 && past)
                state.due = { aimed };
            else if (dot < 0)
                pointOn(state, aimed, env);
            return;
        }
        if (INWARD.has(action) || OUTWARD.has(action) || LOOKING.has(action))
            state.due = null;
        sim_2.cyclicalEngine.action?.(state.cosmos, action, values, env);
        return;
    }
    const galaxy = state.galaxy;
    if (galaxy === null)
        return;
    if (state.rung === 'in') {
        // Still making it: the web rolls on, or back out of it.
        const { root } = state.cosmos;
        const z = action === 'wide' ? 0 : root.camTo.z * (INWARD.has(action) ? sim_2.ZOOM.step : OUTWARD.has(action) ? 1 / sim_2.ZOOM.step : 1);
        const at = (0, sim_2.dotAt)(state.cosmos, state.dot, env);
        root.camTo = (0, sim_2.camForDot)(state.cosmos, state.dot, Math.max(1, z), at.x, at.y, env);
        if (z < sim_2.ZOOM.most * 0.999)
            leave(state);
        if (action === 'wide')
            sim_2.cyclicalEngine.action?.(state.cosmos, action, values, env);
        return;
    }
    // Push 4: `[ < ]` takes what POWERS added back a few seconds (the cosmos rewinds by its own TIME bar).
    if (action === sandbox_1.REWIND_ACTION) {
        if (state.rewind === null || state.rewind === undefined)
            return;
        const before = state.rewind.snaps.length;
        (0, sandbox_rewind_1.rewindBack)(state.rewind, galaxy.sb, sandbox_1.REWIND_S);
        // The crashes after the moment it went back to did not happen.
        const record = exports.CRASHES_OF.get(galaxy);
        if (record !== undefined)
            (0, crash_log_1.trimAfter)(record, (state.liveS ?? 0) - (before - state.rewind.snaps.length) * state.rewind.every);
        const crowd = hookup_1.CROWD_OF.get(galaxy);
        if (crowd !== undefined)
            (0, hookup_1.crowdBack)(crowd, galaxy, sandbox_1.REWIND_S);
        return;
    }
    const gv = galaxyValues(state, values);
    // THE GALAXY'S MAP: a great sun's name clicked is that sun clicked; any other touch puts the map out.
    const post = postAsked(state, gv);
    if (post !== null && action.startsWith(post_names_1.POST_ACTION)) {
        (0, mark_live_1.markStar)(state, galaxy, Number(action.slice(post_names_1.POST_ACTION.length)), gv);
        return;
    }
    if (post !== null)
        (0, post_map_1.postRoll)(post);
    if (env.still === true) {
        // (Motion off: the sky's clock stands between pictures, and a roll out from a world waits for a pause on it: told the real one.)
        const now = sim_2.CYCLICAL_CLOCK.now();
        galaxy.wheelOut = galaxy.clock - (now - stillRoll) / 1000;
        if (OUTWARD.has(action))
            stillRoll = now;
    }
    if (state.wait && (OUTWARD.has(action) || INWARD.has(action)))
        state.wait.over = true;
    if (OUTWARD.has(action)) {
        const visit = galaxy.visit;
        if (visit === null) {
            // From open flight, out to where the whole galaxy is seen: a roll stops there, ESC goes on out to the web.
            if (!pullOut(state, values))
                climb(state, values, env);
            else if (action === 'wide') {
                if (env.still === true)
                    climb(state, values, env);
                else
                    (0, road_1.roadOut)(galaxy, gv, true);
            }
            return;
        }
        // (On its way out to the web already: ESC again changes nothing.)
        if (action === 'wide' && visit.planet < 0 && visit.zoom > (0, sim_1.zoomMost)(galaxy, visit, gv) * 1.0001)
            return;
        if (action !== 'wide') {
            if (env.still === true && atFarEnd(state, values)) {
                climb(state, values, env);
                return;
            }
            if ((0, road_1.roadOut)(galaxy, gv)) {
                if (env.still === true)
                    visit.zoom = Math.min(visit.zoom, (0, sim_1.zoomMost)(galaxy, visit, gv));
                return;
            }
        }
    }
    else if (INWARD.has(action) && (0, road_1.roadIn)(galaxy, gv, action === 'wheel-in' ? env.pointer : null, galaxy.clock * 1000))
        return;
    sim_1.starfieldplusEngine.action?.(galaxy, action, gv, env);
    // CLEAR takes everything added away, and the crashes with it.
    if (action === 'clear') {
        const record = exports.CRASHES_OF.get(galaxy);
        if (record !== undefined) {
            record.records.length = 0;
            record.memory.clear();
        }
    }
}
/** Roman numerals for a planet's place round its sun, as the site names them (`TOVUM-29 III`). */
function roman(n) {
    const marks = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let out = '';
    let left = n;
    for (const [value, mark] of marks)
        while (left >= value) {
            out += mark;
            left -= value;
        }
    return out;
}
/** The hover label inside a galaxy: the sun or planet drawn under the cell (STARFIELD's R5 `bodyUnder`), in words. */
function probeGalaxy(galaxy, x, y, home = false) {
    const under = (0, sim_1.bodyUnder)(galaxy, x, y);
    if (under === null)
        return null;
    const [k, p] = under;
    const system = galaxy.systems[k];
    if (system === undefined)
        return null;
    // GALAXY MEANING M8a: with the chart on, a sun's hover reads it (`chart-words.ts`): its tier or sort, its worlds, and how many
    // lanes away it is from the visited sun, over the whole chart (R10). Off, as before.
    const charted = p < 0 && chart_1.CHART.on ? chartSunWords(galaxy, k) : null;
    if (charted !== null)
        return charted;
    if (p < 0)
        return `${system.name} · SUN · ${system.planets.length} ${system.planets.length === 1 ? 'PLANET' : 'PLANETS'}`;
    const planet = system.planets[p];
    if (planet === undefined)
        return null;
    const moons = (0, loose_1.moonsRound)(galaxy, k, p); // (The card's own count: BODY EDITOR B6, feedback C.)
    // V4c THE SPIKE: mid-spike, how many of those moons are its lumps and how long they have (`10 MOONS · 7 OF THEM WRECKAGE · 4 MIN LEFT`).
    const spike = (0, fated_hookup_1.fatedSpikeWords)(galaxy, k, p);
    const words = `${system.name} ${roman(p + 1)} · PLANET · ${moons} ${moons === 1 ? 'MOON' : 'MOONS'}${spike === '' ? '' : ` · ${spike}`}${planet.ring ? ' · RINGED' : ''}`;
    // HOME ARRIVAL (card 1b-2): in HOME, the one line about that world (`worldLine`).
    const line = home ? homeWorldLine(galaxy, k, p) : null;
    return line === null ? words : `${words} · ${line}`;
}
/** M8a: the visited sun a galaxy's words count from (-1: none; TO THE HEART counts as none). */
function visitedSun(galaxy) {
    const visit = galaxy.visit;
    return visit === null || visit.heart !== undefined ? -1 : visit.system;
}
/** M8a: the hover of sun `k` by the galaxy's chart (null: no chart, or one that does not hold it). */
function chartSunWords(galaxy, k) {
    const structure = structure_1.STRUCTURE_OF.get(galaxy);
    return structure === undefined ? null : (0, chart_words_1.sunWords)(structure.chart, galaxy.systems, k, visitedSun(galaxy));
}
/** M8a: the skeleton a galaxy was laid on, made again as `structure.ts` `buildSteps` makes it (from its kind, seed and heart), kept for the one asked last. */
const SKELETON = { seed: NaN, kind: null, skeleton: null };
function chartSkeleton(seed, kind) {
    if (SKELETON.seed !== seed || SKELETON.kind !== kind || SKELETON.skeleton === null) {
        const spec = (0, galaxies_1.specOf)(seed);
        const heartR = kind === 'dwarf' ? 0 : (spec.heart?.r ?? (0, layout_1.heartRadius)(kind, seed));
        Object.assign(SKELETON, { seed, kind, skeleton: (0, skeleton_1.skeletonOf)(kind, seed, layout_1.RADIUS[kind], heartR) });
    }
    return SKELETON.skeleton;
}
/**
 * M8a: what the corner says of the chart, as quiet readings (`readout.ts` `whereLine`): the charted suns on show and the anchor seats
 * for the GALAXY line; for the SYSTEM line where the visited sun stands (`chart-words.ts` `systemChart`), with the nearest
 * anchor's name in `chart-to`'s label. None while `CHART.on` is off.
 */
function chartReadings(seed, galaxy, structure, shown) {
    if (!chart_1.CHART.on)
        return [];
    const quiet = true;
    const skeleton = chartSkeleton(seed, structure.kind);
    // R12: the charted suns on show (the dial's first `shown`).
    const suns = (0, chart_words_1.chartedCount)(structure.chart, shown);
    const out = [
        { id: 'chart-suns', label: 'CHARTED', value: suns, most: Math.max(1, structure.chart.tier.length), quiet },
        { id: 'chart-anchors', label: 'ANCHORS', value: skeleton.anchors.length, most: Math.max(1, skeleton.anchors.length), quiet },
    ];
    const at = visitedSun(galaxy);
    const c = at < 0 ? null : (0, chart_words_1.systemChart)(structure.chart, galaxy.systems, skeleton, at);
    if (c === null)
        return out;
    out.push({ id: 'chart-at', label: 'CHART', value: c.at, most: 2, quiet }, { id: 'chart-trunk', label: 'TRUNK', value: c.trunk, most: 70, quiet }, { id: 'chart-anchor', label: 'ANCHOR', value: c.anchor, most: 1, quiet }, { id: 'chart-to', label: c.name, value: c.to, most: Math.max(1, c.to), quiet }, { id: 'chart-lane', label: 'NEAREST LANE', value: c.lane, most: Math.max(1, c.lane), quiet });
    return out;
}
/** Inside a system a galaxy unit is this many AU (`structure.ts`'s own, for its FROM SUN reading); a light-year in AU. */
const RULER_AU_PER_UNIT = 0.25;
/** The ruler's galaxy camera (kept). */
const RULER_CAMERA = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 1, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
const AU_PER_LY = 63241;
/**
 * SCALE-STRETCH M2, THE RULER: how wide the view is, in light-years, at every rung. On the web, the web's own width from THE one
 * number (`depthOf`, 1 the whole cosmos). Inside a galaxy, from its camera: the view's width at what it looks at (the visited
 * sun, or the galaxy's middle), at the lens's cells per unit; between suns a unit is `LY_PER_UNIT` light-years, once a system
 * is reached `RULER_AU_PER_UNIT` AU (the galaxy's two scales: the marker steps down as you arrive, until G0's rulers, §17).
 */
/** THE HOLE IS FAR: how far off the heart visited truly is, in light-years (0: come to, or no such visit). */
function wayLeft(galaxy) {
    const heart = galaxy.visit?.heart;
    if (galaxy.visit === null || heart?.truly === undefined)
        return 0;
    if (galaxy.visit.arrive >= 1 && galaxy.visit.shown <= 1.2)
        return 0;
    const camera = (0, sim_1.galaxyCameraOf)(galaxy, RULER_CAMERA);
    return (0, hole_far_1.trulyOff)(Math.hypot(heart.x - camera.x, heart.y - camera.y, heart.z - camera.z), heart.truly.gulf) * layout_1.LY_PER_UNIT;
}
function rulerReading(state, values) {
    const galaxy = state.galaxy;
    if (state.rung !== 'galaxy' || galaxy === null)
        return { id: 'ruler-ly', label: 'RULER', value: sim_2.UNIVERSE_LY / Math.max(1e-9, depthOf(state, values)), most: sim_2.UNIVERSE_LY, quiet: true };
    const { visit } = galaxy;
    if (visit?.heart?.truly !== undefined) {
        const at = (0, sim_1.galaxyCameraOf)(galaxy, RULER_CAMERA);
        return { id: 'ruler-ly', label: 'RULER', value: (galaxy.w / Math.max(1e-9, at.focal)) * (0, hole_far_1.trulyOff)(Math.hypot(visit.heart.x - at.x, visit.heart.y - at.y, visit.heart.z - at.z), visit.heart.truly.gulf) * layout_1.LY_PER_UNIT, most: sim_2.UNIVERSE_LY, quiet: true };
    }
    // (G1: inside a system its own numbers, today's AU; between suns the galaxy's, where the gulf is STARS times as far.)
    const camera = scaleOf(state) >= 2 ? galaxy.camera : (0, sim_1.galaxyCameraOf)(galaxy, RULER_CAMERA);
    const sun = visit === null ? undefined : galaxy.systems[visit.system];
    const d = Math.hypot(camera.x - (sun?.x ?? 0), camera.y - (sun?.y ?? 0), camera.z - (sun?.z ?? 0));
    const units = (galaxy.w * Math.max(1e-6, d)) / Math.max(1e-9, camera.focal);
    // (TRUE BODIES: in a system's own ruler its orbits are drawn SUN times as wide as their numbers, so a unit there is that many times fewer AU; SUN 1: as it was.)
    const wide = galaxy.features.omega === true ? stretch_1.RATIOS.SUN : 1;
    const ly = scaleOf(state) >= 2 ? (units * RULER_AU_PER_UNIT) / wide / AU_PER_LY : units * layout_1.LY_PER_UNIT;
    return { id: 'ruler-ly', label: 'RULER', value: ly, most: sim_2.UNIVERSE_LY, quiet: true };
}
/** WHERE AM I, LOW OVER A WORLD (`ground-words.ts`): each galaxy's ground as the corner last had it, while the view is low over one. */
const GROUND_OF = new WeakMap();
/** One picture's share of it: the world TERRAIN's camera is over, near enough that its ground stands up; let go from higher, or anywhere else (a gas world and an anomaly have no ground, and a moon none to come down to). */
function groundLook(galaxy, still) {
    const visit = galaxy.visit;
    const terrain = visit?.terrain ?? null;
    const known = GROUND_OF.get(galaxy);
    const high = terrain === null ? Infinity : (0, terrain_1.awayOf)(terrain.c) - 1;
    const world = visit === null || terrain === null || visit.planet < 0 || high > (known === undefined ? ground_words_1.LOW.from : ground_words_1.LOW.till) ? null : (0, terrain_1.terrainWorld)(galaxy.terrain, galaxy.systems, terrain.system, terrain.planet);
    const from = sim_2.CYCLICAL_CLOCK.perf();
    const ground = known ?? (0, ground_words_1.newGroundWords)();
    const middle = world === null || terrain === null ? null : (0, ground_words_1.viewOf)(ground, world, terrain.c, still);
    if (world === null || middle === null) {
        if (known !== undefined)
            GROUND_OF.delete(galaxy);
        return;
    }
    if (known === undefined)
        GROUND_OF.set(galaxy, ground);
    (0, ground_words_1.groundStep)(ground, world, galaxy.terrain.seen.get(world.key)?.tiles.rivers ?? null, middle, sim_2.CYCLICAL_CLOCK.now(), still ? ground_words_1.never : () => sim_2.CYCLICAL_CLOCK.perf() - from >= ground_words_1.SHARE_MS);
}
/** ...as quiet readings, for the corner's line (`readout.ts` `groundLine`). */
function groundReadings(galaxy) {
    // INTO A GAS WORLD: how far down its decks one is, how much air lies over one, and how warm it is.
    const air = (0, live_2.gasSaid)(galaxy);
    if (air !== null)
        return [{ id: 'gas-deck', label: 'IN ITS CLOUDS', value: air.deck, most: 5, quiet: true }, { id: 'gas-km', label: 'OVER ITS CLOUDS', value: air.km, most: Math.max(1, air.km), quiet: true }, { id: 'gas-bar', label: 'PRESSURE', value: air.bar, most: 20, quiet: true }, { id: 'gas-warm', label: 'WARMTH', value: air.celsius, most: 3000, quiet: true }];
    const said = GROUND_OF.get(galaxy)?.said ?? null;
    if (said === null)
        return [];
    const quiet = true;
    const here = { id: 'ground', label: 'UNDER YOU', value: said.word, most: readout_1.GROUND.length - 1, quiet };
    if (said.thing < 0)
        return [here];
    return [here, { id: 'ground-to', label: 'NEAREST', value: said.thing, most: readout_1.GROUND.length - 1, quiet }, { id: 'ground-km', label: 'HOW FAR', value: said.km, most: Math.max(1, said.km), quiet }, { id: 'ground-way', label: 'WHICH WAY', value: said.way, most: readout_1.WAYS.length - 1, quiet }];
}
/** The `scale` reading (push 3; quiet: the readout's, not a meter of the window's): which of SCALES is in view, for the readout's title after the phase. */
function scaleReading(state) {
    return { id: 'scale', label: 'SCALE', value: scaleOf(state), most: readout_1.SCALES.length - 1, quiet: true };
}
/**
 * Inside a galaxy (push 3): the scale, the dot's own stage (an index of fate.ts's STAGES) and the years since it lit, and the
 * galaxy's time rate (sim seconds a real second: TIME's speed on GALAXY_DAY_S, negative running BACKWARDS), for the readout's
 * words (`fate.ts` wordsOf, `time-scale.ts` scaleWords).
 */
function galaxyReadings(state, values) {
    const out = [scaleReading(state)];
    // (Only when there is something to say: in any other way of seeing the readings are what they were.)
    if (values.layer === 'weight' && onWorld(state))
        out.push({ id: switch_1.ON_WORLD_READING, label: 'DOWN', value: 1, most: 1, quiet: true });
    if (hearth_1.HEARTH.on && state.galaxy !== null && values.layer !== undefined && values.layer !== 'natural' && values.layer !== 'weight') {
        const gv = galaxyValues(state, values);
        const whole = (0, hearth_lens_1.wholeFrom)(state.galaxy, gv);
        out.push({ id: switch_2.OUTSIDE_READING, label: 'WHOLE', value: whole, most: 1, quiet: true });
        if (whole >= 0.5 && (0, hearth_lens_1.seesNothing)(state.galaxy, gv, values.layer))
            out.push({ id: switch_2.NOTHING_READING, label: 'NOTHING', value: 1, most: 1, quiet: true });
    }
    const phase = state.phase;
    // Which cycle the sky is at now, against the one this galaxy is of: stayed in past the turn, it is the last universe's still.
    const { n, f } = (0, cycle_1.cycleAt)((0, sim_2.momentOf)(state.cosmos), (0, sim_2.minutesOf)(values), state.cosmos.offset);
    const life = phase?.life;
    if (phase !== null && phase !== undefined) {
        out.push({ id: 'galaxy-stage', label: 'STAGE', value: fate_1.STAGES.indexOf(phase.place.stage), most: fate_1.STAGES.length - 1, quiet: true });
        // OPENING FROM INSIDE: when, in seconds of the cycle, an unlit one lights (`readout.ts`).
        if (opening_inside_1.OPENING_INSIDE.on && phase.place.stage === 'unlit' && life && life.n === n && life.fate[fate_1.IGNITE_AT] <= life.fate[fate_1.SWALLOW_AT] && life.fate[fate_1.IGNITE_AT] < 1)
            out.push({ id: 'galaxy-lights', label: 'LIGHTS', value: life.fate[fate_1.IGNITE_AT] * (0, sim_2.minutesOf)(values) * 60, most: (0, sim_2.minutesOf)(values) * 60, quiet: true });
        out.push({ id: 'galaxy-age', label: 'AGE', value: phase.place.age, most: 1, quiet: true });
        // (No years pass in the stillness: past its start they are held, as the universe's age is.)
        const years = phase.place.stage === 'swallowed' ? phase.place.years : Math.max(0, phase.place.years - Math.max(0, f - cycle_1.STILL_FROM) * fate_1.YEARS_PER_CYCLE);
        out.push({ id: 'galaxy-years', label: 'YEARS', value: years, most: Math.max(1, years), quiet: true });
        // The cycle it is of (-1: a saved scene's that this one has not got).
        out.push({ id: 'galaxy-cycle', label: 'ITS CYCLE', value: life?.n ?? phase.of ?? -1, most: Math.max(1, n), quiet: true });
    }
    // Push 4: LIVE, how many bodies the live gravity is moving (what POWERS added, and their debris).
    const galaxy = state.galaxy;
    // OMEGA-STRUCTURE part 8: the galaxy's kind, width and heart, and how far the visit is from it (the corner label's distance line).
    const structure = galaxy === null ? undefined : structure_1.STRUCTURE_OF.get(galaxy);
    if (galaxy !== null && structure !== undefined) {
        const asked = galaxyValues(state, values).systems;
        const shown = typeof asked === 'number' ? Math.round(asked) : galaxy.systems.length;
        const own = (0, structure_1.structureReadings)(structure, galaxy.systems, galaxy.visit, shown, wayLeft(galaxy));
        // Its heart as it stands now, the hover's own figure (it grows from its seed; `structure` has it as the cycle leaves it).
        if (state.dot >= 0 && life?.n === n && state.cosmos.n === n) {
            const heart = (0, sim_2.heartNow)(state.cosmos, state.dot);
            for (const reading of own)
                if (reading.id === 'heart-suns')
                    reading.value = heart.suns;
            out.push({ id: 'heart-stage', label: 'HEART', value: heart.stage === 'none' ? 0 : heart.stage === 'rush' ? 1 : 2, most: 2, quiet: true });
        }
        out.push(...own);
        // SCALE-STRETCH M2: how crowded or quiet the visited sun's place is (`quiet.ts`, the layout's `lonely`), for the same line.
        out.push(...(0, quiet_1.quietReadings)(galaxy.systems, galaxy.visit, shown));
        // GALAXY MEANING M8a: the chart in the corner (none while `CHART.on` is off).
        out.push(...chartReadings(state.seed, galaxy, structure, shown));
        if (scaleOf(state) === 3)
            out.push(...groundReadings(galaxy));
        // HOME ARRIVAL (card 1b): HOME's own facts for its description (`home-arrival.ts`'s HOME_READINGS).
        if (state.seed === galaxies_1.HOME_SEED)
            out.push(...homeReadings(structure.kind, shown, scaleOf(state) === 3 ? galaxy.visit : null));
        if (state.seed === galaxies_1.HOME_SEED && (0, home_show_sky_1.homeShowOf)(state) !== 'off')
            out.push(...(0, home_show_sky_1.showReadings)(state, showAsk(state, galaxy, galaxyValues(state, values), values)));
    }
    // GALAXY-LIFE GL1: where this galaxy stands on the web now (`surroundings.ts`, by its patch: the same at every DETAIL). None once
    // the cycle has turned: the web out there is another one, and it is not on it.
    if (state.dot >= 0 && (life === null || life === undefined || (life.n === n && state.cosmos.n === n))) {
        const cosmos = state.cosmos;
        const q = cosmos.cycle.matter;
        out.push(...(0, surroundings_1.surroundingsReadings)((0, surroundings_1.surroundingsOf)(cosmos.cycle, shareNow(cosmos, values), (0, places_1.patchIndexOf)(q.qx[state.dot], q.qy[state.dot])), sim_2.UNIVERSE_LY));
    }
    if (galaxy !== null)
        out.push({ id: 'galaxy-live', label: 'LIVE', value: galaxy.sb.free.length, most: Math.max(1, galaxy.sb.mostFree), quiet: true });
    // CROWD: the grains flying under real gravity now.
    const light = galaxy === null ? undefined : hookup_1.CROWD_OF.get(galaxy)?.light;
    if (light !== undefined)
        out.push({ id: 'galaxy-grains', label: 'GRAINS', value: light.count, most: Math.max(1, light.room), quiet: true });
    // SANDBOX's time sped up: the cosmos's own rate is the one on the screen, and the one the galaxy ages at (`rephase`).
    const sped = (0, sandbox_1.speedNow)(state.cosmos.root.sandbox.clock, sim_2.CYCLICAL_CLOCK.now()) > 1;
    const held = (0, sandbox_1.heldShare)(state.cosmos.root.sandbox.clock);
    const time = paceTime(state.cosmos.root.sandbox.clock);
    const ease = galaxy?.ease ?? 1;
    const paced = held !== undefined ? (0, sandbox_1.easedShare)(held, ease) : time === undefined ? undefined : time * ease;
    // (Run back as far as the start of the cycle, its worlds stand there.)
    const back = values.backwards === true;
    const stopped = back && galaxy !== null && (0, sim_1.simTime)(galaxy) <= 0;
    if (paced !== undefined || stopped)
        out.push({ id: 'galaxy-rate', label: 'RATE', value: stopped || !paced ? 0 : (back ? -1 : 1) * paced * sandbox_1.HOUR_S, most: exports.TIME_MOST * sandbox_1.HOUR_S, quiet: true });
    else if (!sped)
        out.push({ id: 'galaxy-rate', label: 'RATE', value: galaxyRate(values) * (galaxy?.ease ?? 1), most: 3 * exports.GALAXY_DAY_S, quiet: true });
    return out;
}
/** HOME ARRIVAL (card 1b): the home planet on the screen (its radius as drawn there), or null when it is not on it. */
function homeOnScreen(galaxy, home, env) {
    return planetOnScreen(galaxy, home.system, home.planet, env);
}
/** A planet of a system on the screen (its radius as drawn there), by its system and planet index, or null when it is not on it. */
function planetOnScreen(galaxy, k, p, env) {
    const system = galaxy.systems[k];
    const planet = system?.planets[p];
    if (system === undefined || planet === undefined || planet.gone === true)
        return null;
    (0, universe_2.placeOnOrbit)(planet, (0, sim_1.simTime)(galaxy), homeAt);
    // (TRUE BODIES: where the world is drawn, `inFrameDrawn`, not where its orbit's numbers have it.)
    (0, sim_1.inFrameDrawn)(galaxy, system.x + galaxy.sb.off[k * 3] + homeAt.x, system.y + galaxy.sb.off[k * 3 + 1] + homeAt.y, system.z + galaxy.sb.off[k * 3 + 2] + homeAt.z, k, homeAt);
    const where = (0, universe_2.project)(galaxy.camera, homeAt.x, homeAt.y, homeAt.z, env.w, env.h, homeWhere);
    if (where.depth < universe_2.NEAR_PLANE)
        return null;
    return { sx: where.sx, sy: where.sy, r: Math.max(1, (planet.radius * galaxy.camera.focal) / where.depth) };
}
const homeAt = { x: 0, y: 0, z: 0 };
const homeWhere = { sx: 0, sy: 0, depth: 0 };
/** HOME's planets as the guide reads them (card 1b-2), by `homeKey`: their life facts and whether they are warm. Worked out once a sky. */
const HOME_WORLDS = new WeakMap();
/** A planet's key: its system and its index there (stable ids, never a place: a home moves with its sun). */
const homeKey = (k, p) => k * 256 + p;
function homeWorlds(galaxy) {
    const known = HOME_WORLDS.get(galaxy.systems);
    if (known !== undefined)
        return known;
    const worlds = new Map();
    for (const sys of (0, layers_1.bodiesOf)(galaxy.systems)) {
        const sun = sys.suns[0];
        if (sun === undefined)
            continue;
        for (const body of sys.bodies) {
            // Planets only: gas giants and anomalies have no ground (`globe.ts` makes no world for them), moons come later.
            if (body.moon !== -1 || body.kind === 'gas' || body.kind === 'anomaly' || body.kind === 'moon')
                continue;
            const basics = (0, planet_1.worldBasics)(body, sun);
            worlds.set(homeKey(body.system, body.planet), { facts: (0, home_arrival_1.homeWorldFacts)(basics), warm: (0, home_arrival_1.warmLight)(basics.light) });
        }
    }
    const made = { worlds, breathing: (0, home_arrival_1.breathList)([...worlds].map(([key, world]) => ({ key, facts: world.facts }))) };
    HOME_WORLDS.set(galaxy.systems, made);
    return made;
}
/**
 * HOME's DRIFT (LIFE-LAYER.md §15.1; the coordinator's (b): a pan at GALAXY scale), before the galaxy's step: left alone
 * DRIFT.after frames (no pointer move, press, drag, held body, wheel or key), the orbit round the sun visited turns to put the
 * brightest breathing system straight behind it (`driftTurn`), and stops there. It writes the orbit's yaw only (never its
 * pitch, zoom or what it looks at), less the turn the step is about to add by itself (`self`, as the last step measured it).
 * None with reduced motion, nor while M1 eases the view on after a flight (`behind`), nor in a flight, a follow, a hold or an
 * EDIT card. Gives back the visit whose own turn the step is to measure (null: no visit).
 */
function driftStep(state, galaxy, env) {
    const d = (state.drift ?? (state.drift = { alone: 0, self: 0, px: NaN, py: NaN }));
    const hand = env.pointer ?? null;
    const [px, py] = hand === null ? [NaN, NaN] : [hand.x, hand.y];
    const moved = !Object.is(px, d.px) || !Object.is(py, d.py) || hand?.down === true;
    [d.px, d.py] = [px, py];
    const visit = galaxy.visit;
    if (visit === null) {
        d.alone = 0;
        return null;
    }
    const free = state.seed === galaxies_1.HOME_SEED && env.still !== true && scaleOf(state) === 1 && visit.arrive >= 1 && visit.behind !== true &&
        (visit.terrain ?? null) === null && visit.heart === undefined && galaxy.dragX === null && galaxy.sb.grab === null &&
        (state.held ?? null) === null && (state.edit ?? null) === null && state.go === undefined && state.ghost === undefined &&
        !(0, fated_hookup_1.fatedHolding)(galaxy) && !(0, fated_hookup_1.fatedFollowing)(galaxy);
    if (moved || !free) {
        d.alone = 0;
        return visit;
    }
    d.alone = Math.min(d.alone + 1, 1e9);
    const u = (0, home_arrival_1.driftIn)(d.alone);
    const k = u > 0 ? (0, home_arrival_1.driftTarget)(homeWorlds(galaxy).breathing, visit.system) : -1;
    if (k < 0)
        return visit;
    const off = galaxy.sb.off;
    const [sun, to] = [galaxy.systems[visit.system], galaxy.systems[k]];
    const want = (0, home_arrival_1.driftWant)({ x: sun.x + off[visit.system * 3], z: sun.z + off[visit.system * 3 + 2] }, { x: to.x + off[k * 3], z: to.z + off[k * 3 + 2] });
    visit.yaw += (0, home_arrival_1.driftTurn)(visit.yaw, want, d.self, u) - d.self;
    return visit;
}
/** HOME ARRIVAL (card 1b-2): the breathing worlds' rings (none with reduced motion), and the orbit of the planet under the hand. */
function drawHomeGuide(state, galaxy, pixels, palette, env) {
    if (scaleOf(state) < home_arrival_1.LABEL_FROM_SCALE)
        return;
    const { breathing } = homeWorlds(galaxy);
    // (LIFE and ENTROPY ring the worlds with their own dots: two rings on one world would say two things.)
    const light = (0, home_show_sky_1.homeShowOf)(state) === 'off' ? (0, home_arrival_1.breathAt)(sim_2.CYCLICAL_CLOCK.now(), env.still === true) : null;
    // The visited system's own worlds only: rings round far systems' dots are clutter, and drawn over the near world.
    const visiting = galaxy.visit?.system ?? -1;
    if (light !== null && visiting >= 0) {
        for (const key of breathing) {
            if (Math.floor(key / 256) !== visiting)
                continue;
            const at = planetOnScreen(galaxy, Math.floor(key / 256), key % 256, env);
            if (at !== null)
                (0, home_arrival_1.drawBreath)(pixels, palette, env.w, env.h, at, light);
        }
    }
    const hand = env.pointer;
    if (hand === null || hand === undefined || hand.down)
        return;
    const under = (0, sim_1.bodyUnder)(galaxy, hand.x, hand.y);
    if (under === null || under[1] < 0)
        return;
    const [k, p] = under;
    const system = galaxy.systems[k];
    const planet = system?.planets[p];
    if (system === undefined || planet === undefined || planet.gone === true || planet.n === 0)
        return;
    const cells = [];
    for (let n = 0; n < home_arrival_1.ORBIT_DOTS.points; n += 1) {
        (0, universe_2.pointOnEllipse)(planet, (2 * Math.PI * n) / home_arrival_1.ORBIT_DOTS.points, homeAt);
        (0, sim_1.inFrameDrawn)(galaxy, system.x + galaxy.sb.off[k * 3] + homeAt.x, system.y + galaxy.sb.off[k * 3 + 1] + homeAt.y, system.z + galaxy.sb.off[k * 3 + 2] + homeAt.z, k, homeAt);
        const where = (0, universe_2.project)(galaxy.camera, homeAt.x, homeAt.y, homeAt.z, env.w, env.h, homeWhere);
        if (where.depth >= universe_2.NEAR_PLANE)
            cells.push({ x: where.sx, y: where.sy });
    }
    (0, home_arrival_1.drawOrbitDots)(pixels, palette, env.w, env.h, cells);
}
/** What HOME's LIFE and ENTROPY keys ask about: its worlds, the suns out (`gv`'s SYSTEMS), and the moment the TIMELINE's clock shows, whichever cycle that is in. */
function showAsk(state, galaxy, gv, values) {
    const years = (0, cosmology_1.yearsAt)((0, cycle_1.cycleAt)((0, sim_2.momentOf)(state.cosmos), (0, sim_2.minutesOf)(values), state.cosmos.offset).f);
    return { galaxy, worlds: homeWorlds(galaxy).worlds, count: typeof gv.systems === 'number' ? Math.round(gv.systems) : galaxy.systems.length, home: state.home ? homeKey(state.home.system, state.home.planet) : -1, years };
}
/** HOME ARRIVAL (card 1b-2): the hover line's words about one of HOME's planets (a giant's or an anomaly's: it has no ground). */
function homeWorldLine(galaxy, k, p) {
    const world = homeWorlds(galaxy).worlds.get(homeKey(k, p));
    return world === undefined ? home_arrival_1.GROUNDLESS_LINE : (0, home_arrival_1.worldLine)(world.facts, world.warm);
}
/** HOME ARRIVAL (card 1b): that HOME is in view, its spiral's arms (`armsOf`; none for another kind), the suns charted, and the world flown to (`visit-system`, `visit-planet`: -1 none). */
function homeReadings(kind, suns, visit) {
    const quiet = true;
    return [
        { id: home_arrival_1.HOME_READINGS.system, label: 'SYSTEM', value: visit?.system ?? -1, most: Math.max(1, suns), quiet },
        { id: home_arrival_1.HOME_READINGS.planet, label: 'PLANET', value: visit?.planet ?? -1, most: 12, quiet },
        { id: home_arrival_1.HOME_READINGS.home, label: 'HOME', value: 1, most: 1, quiet },
        { id: home_arrival_1.HOME_READINGS.arms, label: 'ARMS', value: kind === 'spiral' ? (0, layout_1.armsOf)(kind, galaxies_1.HOME_SEED).arms : 0, most: 6, quiet },
        { id: home_arrival_1.HOME_READINGS.suns, label: 'SUNS', value: suns, most: Math.max(1, suns), quiet },
    ];
}
/** What `standFast` would have the zoom at, held to nothing, beside what it set: an edit put back brings the view back too. */
const heldZoom = new WeakMap();
/** How near and far of its arrival an edited world may be left: twice as big on the screen, and a third. */
const EDIT_VIEW = { near: 0.5, far: 3 };
/**
 * BODY EDITOR B6: `edit` done with the camera standing where it stands. A visit stands so many of its world's own sizes off, so a
 * world made bigger was backed away from by as much and looked the same ("its mass doesnt seem to even really change"). Now it
 * swells on the screen; the view eases back only when it is over twice as big as a visit shows it, or in when under a third.
 */
function standFast(galaxy, values, edit) {
    const room = (visit) => (0, framing_1.visitDistance)(galaxy, visit, values, Number.isNaN(galaxy.aim.r) ? Math.min(galaxy.w, galaxy.h) / 2 : galaxy.aim.r, 1);
    const visit = galaxy.visit;
    const before = visit !== null && visit.planet >= 0 && (visit.terrain ?? null) === null ? room(visit) : 0;
    edit();
    if (visit === null || galaxy.visit !== visit || !(before > 0))
        return;
    const by = before / room(visit);
    if (!(Math.abs(by - 1) > 1e-9))
        return;
    const kept = heldZoom.get(visit);
    const from = kept !== undefined && kept.set === visit.zoom ? kept.want : visit.zoom;
    const want = from * by;
    // (One zoomed nearer or farther than that already is left so.)
    visit.shown *= by;
    visit.zoom = Math.min(Math.max(EDIT_VIEW.far, visit.zoom), Math.max(Math.min(EDIT_VIEW.near, visit.zoom), want));
    heldZoom.set(visit, { set: visit.zoom, want });
}
/** Push 5: the EDIT card's keys. A row set acts only on the body whose card is open (a word for another is stale). */
function actEdit(state, action, values) {
    const live = state.edit;
    const galaxy = state.galaxy;
    if (action === edit_words_1.EDIT_CLOSE) {
        if (live !== null && live !== undefined && galaxy !== null)
            (0, edit_live_1.letCameraGo)(live, galaxy);
        state.edit = null;
        state.editShut = true;
        return;
    }
    if (live === null || live === undefined || galaxy === null || state.rung !== 'galaxy')
        return;
    if (action === edit_words_1.EDIT_RESET) {
        // A system back on its rails is visited again (taking it off them had left the visit).
        const wasTaken = live.taken && live.k >= 0;
        standFast(galaxy, galaxyValues(state, values), () => (0, edit_live_1.resetLive)(live, galaxy));
        if (wasTaken && galaxy.visit?.system !== live.k)
            (0, sim_1.goTo)(galaxy, live.k, galaxyValues(state, values), -1);
    }
    else if (action === edit_words_1.EDIT_FOLLOW) {
        const p = /p(\d+)$/.exec(live.id);
        if (live.k >= 0 && (!live.taken || (0, loose_1.canVisit)(galaxy.sb, live.k, p === null ? -1 : Number(p[1]))))
            (0, sim_1.goTo)(galaxy, live.k, galaxyValues(state, values), p === null ? -1 : Number(p[1]));
        // BODY EDITOR F1: off its rails, the camera moves in on the card's body and is held there.
        else
            (0, edit_live_1.followLive)(live, galaxy);
    }
    else {
        const word = (0, edit_words_1.readEditAction)(action);
        if (word !== null && word.id === live.id)
            standFast(galaxy, galaxyValues(state, values), () => (0, edit_live_1.editLive)(live, galaxy, word.key, word.value));
    }
}
/** Push 5: the EDIT card for the page (`Engine.card`): new numbers when there are some, null once it is put away or left. */
function cardOmega(state) {
    const live = state.edit;
    if (live !== null && live !== undefined) {
        if (state.galaxy === null || (state.rung !== 'galaxy' && state.rung !== 'in')) {
            state.edit = null;
            return null;
        }
        const card = (0, edit_live_1.cardLive)(live, state.galaxy);
        if (card === null) {
            (0, edit_live_1.letCameraGo)(live, state.galaxy);
            state.edit = null;
        }
        return card;
    }
    if (state.editShut === true) {
        state.editShut = false;
        return null;
    }
    return undefined;
}
/** What the camera looks at (X7): the system visited, the body or system whose card is open, the added body held. */
function lookedAt(state, galaxy) {
    const keys = [];
    if (galaxy.visit !== null)
        keys.push((0, crash_log_1.systemKey)(galaxy.visit.system));
    const edit = state.edit;
    if (edit !== null && edit !== undefined) {
        if (edit.k >= 0)
            keys.push((0, crash_log_1.systemKey)(edit.k));
        for (const body of edit.bound.values())
            if (body.id !== undefined)
                keys.push((0, crash_log_1.freeKey)(body.id));
    }
    const held = state.held?.on;
    if (held !== undefined && held.id !== undefined)
        keys.push((0, crash_log_1.freeKey)(held.id));
    const hand = galaxy.sb.grab?.body;
    if (hand !== null && hand !== undefined && hand.id !== undefined)
        keys.push((0, crash_log_1.freeKey)(hand.id));
    return keys;
}
const marked = { sx: 0, sy: 0, depth: 0 };
const markAt = { x: 0, y: 0, z: 0 };
/** The numbers of the free bodies looked at. */
function lookedIds(state, galaxy) {
    return lookedAt(state, galaxy).filter((k) => k.startsWith('f')).map((k) => Number(k.slice(1)));
}
/** CRASH MARKS (X2): after the galaxy's step, one frame of the scratch flight that finds the crashes to come; and the held body's line's end. */
/** Galaxy seconds a real second now (the TIME knob, or the sim's own rate). */
const rateOf = (galaxy, values) => (galaxy.simRate === undefined ? values.time : galaxy.simRate);
/**
 * G1: the system whose ruler a crash flight holds the camera in (`attendTo`): a crash with a free body in it is in its system's
 * numbers (its bodies at today's places round their sun); one of suns or the heart, the galaxy's. Let go where the flight ends.
 */
const GO_RULER = new WeakMap();
function goAttend(galaxy, c) {
    GO_RULER.delete(galaxy);
    const k = c.who.some((w) => w[0] === 'f') ? c.system : -1;
    // (Only when no one else holds the ruler: EDIT's held system attends through the same slot, and keeps it.)
    if (k < 0 || galaxy.ruler.attend >= 0)
        return;
    GO_RULER.set(galaxy, k);
    (0, sim_1.attendTo)(galaxy, k);
}
function goLetGo(galaxy) {
    const k = galaxy === null ? undefined : GO_RULER.get(galaxy);
    if (galaxy === null || k === undefined)
        return;
    GO_RULER.delete(galaxy);
    if (k >= 0 && galaxy.ruler.attend === k)
        (0, sim_1.attendTo)(galaxy, -1);
}
/** A mark clicked (X3): a coming crash, the camera flies to both and follows them in; a young past one plays again as a ghost; an old one is flown to. Motion off: nothing. */
function goOmega(state, key, values, env) {
    // X4's web: a mark on a galaxy the holes take: dive to it, as the wheel does (the same aim).
    if (state.rung === 'cosmos' && key.startsWith('w')) {
        const dot = Number(key.slice(1));
        const cos = state.cosmos;
        if (Number.isInteger(dot) && dot >= 0 && dot < cos.cycle.matter.n && env.still !== true && (0, sim_2.focusDot)(cos, dot)) {
            // The camera glides to the galaxy, centred, in as far as the web goes without going into it (the wheel does the rest).
            cos.root.camTo = (0, sim_2.camForDot)(cos, dot, Math.min(sim_2.ZOOM.most * 0.99, 48), Math.round(env.w / 2), Math.round(env.h / 2), env);
            cos.root.aim = null;
        }
        return;
    }
    const galaxy = state.galaxy;
    if (galaxy === null || state.rung !== 'galaxy' || env.still === true)
        return;
    const c = state.cands?.find((x) => x.key === key);
    if (c === undefined)
        return;
    state.ghost = undefined;
    state.go = undefined;
    goLetGo(galaxy);
    const log = exports.CRASHES_OF.get(galaxy);
    const rec = c.soon || log === undefined ? undefined : log.records.find((r) => `c${r.n}` === key);
    const ring = state.rewind;
    if (rec !== undefined && log !== undefined && ring !== null && ring !== undefined && (0, crash_go_1.young)(log, rec)) {
        const snap = (0, crash_go_1.snapshotFor)(ring.snaps, ring.last, ring.every, rec.ls, 3);
        if (snap !== null) {
            const gv = galaxyValues(state, values);
            const dt = (0, aim_path_1.aimStep)(galaxy, gv) * 2;
            const hearts = (0, hearts_1.heartsOf)(galaxy);
            state.ghost = (0, crash_go_1.newGhost)(snap, rec, {
                systems: galaxy.systems,
                count: Math.min(galaxy.systems.length, Math.round(gv.systems)),
                shown: Math.round(gv.planets),
                pull: gv.pull,
                dt: Math.min(3 / 60, Math.max(1 / 240, dt > 0 ? dt : 1 / 120)),
                t: rec.t,
                edge: galaxy.sb.edge,
                mostFree: galaxy.sb.mostFree ?? 400,
                nextId: galaxy.sb.nextId ?? 1,
                hearts,
                stepper: (0, live_step_1.makeLiveStepper)({ hearts, quiet: true }),
                random: () => 0.5,
            });
            return;
        }
    }
    goAttend(galaxy, c);
    state.go = (0, crash_go_1.startGo)(c, galaxy.camera, (0, sandbox_1.heldShare)(state.cosmos.root.sandbox.clock) === 0 ? values.time : rateOf(galaxy, values), values.time, seenIn(galaxy));
    if (key.startsWith('fated:'))
        state.go.easing = false; // FATED (F2): fate keeps the CYCLE's clock, so TIME is left alone
}
/** TRUE BODIES: where a loose body or a crash's place is drawn in this galaxy, for the flight to it. */
const seenIn = (galaxy) => (b) => (0, sim_1.seenPlace)(galaxy, b, { x: 0, y: 0, z: 0 });
/** After a galaxy step (X3): the ghost made on or played on, and the camera kept on its way to the crash. */
function goStep(state, galaxy, gv, values, env) {
    const ghost = state.ghost;
    if (ghost !== undefined) {
        if (ghost.state === 'making') {
            (0, crash_go_1.stepGhostMaking)(ghost, { systems: galaxy.systems, count: Math.min(galaxy.systems.length, Math.round(gv.systems)), shown: Math.round(gv.planets), pull: gv.pull, random: () => 0.5 }, 1, () => sim_2.CYCLICAL_CLOCK.perf());
        }
        else if (!(0, crash_go_1.stepGhost)(ghost, 1 / 60))
            state.ghost = undefined;
        if (ghost.state === 'none')
            state.ghost = undefined;
    }
    const go = state.go;
    if (go !== undefined && !(0, crash_go_1.stepGo)(go, galaxy.sb, galaxy.systems, galaxy.camera, (0, sim_1.simTime)(galaxy), 1 / 60, values.time, env.w, seenIn(galaxy))) {
        state.go = undefined;
        goLetGo(galaxy);
        (0, edit_live_1.glideBack)(galaxy);
    }
    else if (go !== undefined) {
        (0, universe_2.aimCamera)(galaxy.camera);
        galaxy.velocity = 0;
    }
}
const ghosted = { sx: 0, sy: 0, depth: 0 };
const ghostPoint = { x: 0, y: 0, z: 0 };
/** The ghost's dots (X3): each body a single cell, faint (0.45 at most), every other cell skipped so it is dithered; no faces, no sparks. */
function drawGhost(g, galaxy, pixels, palette, w, h) {
    if (g.state !== 'playing')
        return;
    const strength = (0, crash_go_1.ghostStrength)(g);
    const white = (0, engine_1.dye)(palette, 'white');
    for (let i = 0; i < Math.min(g.bodies, crash_go_1.GHOST_DOTS); i += 1) {
        (0, sim_1.seenPlace)(galaxy, (0, crash_go_1.ghostAt)(g, i, ghostPoint), ghostPoint);
        (0, universe_2.project)(galaxy.camera, ghostPoint.x, ghostPoint.y, ghostPoint.z, w, h, ghosted);
        if (ghosted.depth < universe_2.NEAR_PLANE)
            continue;
        const x = Math.floor(ghosted.sx);
        const y = Math.floor(ghosted.sy);
        if (x < 0 || x >= w || y < 0 || y >= h || (x + y) % 2 !== 0)
            continue;
        const at = y * w + x;
        pixels[at] = (0, engine_1.mix)(pixels[at], white, strength);
    }
}
function foreseeOmega(state, galaxy, gv, crowd) {
    const fore = (state.foresee ?? (state.foresee = (0, foresee_1.newForesight)()));
    const log = exports.CRASHES_OF.get(galaxy);
    if (log === undefined)
        return (0, foresee_1.dropForesight)(fore);
    const look = (fore.look ?? (fore.look = {
        sb: galaxy.sb,
        systems: galaxy.systems,
        count: 0,
        shown: 0,
        pull: 0,
        t: 0,
        dt: 0,
        crowdOn: false,
        hearts: [],
        looked: () => lookedIds(state, galaxy),
        camera: galaxy.camera,
        log,
        clock: () => sim_2.CYCLICAL_CLOCK.perf(),
    }));
    look.sb = galaxy.sb;
    look.systems = galaxy.systems;
    look.count = Math.min(galaxy.systems.length, Math.round(gv.systems));
    look.shown = Math.round(gv.planets);
    look.pull = gv.pull;
    look.t = (0, sim_1.simTime)(galaxy);
    look.dt = (0, aim_path_1.aimStep)(galaxy, gv) * 2;
    look.crowdOn = crowd?.on === true;
    look.hearts = (0, hearts_1.heartsOf)(galaxy);
    look.camera = galaxy.camera;
    look.log = log;
    look.rushing = galaxy.rushing;
    look.held = (0, sandbox_1.heldShare)(state.cosmos.root.sandbox.clock) === 0;
    (0, foresee_1.stepForesight)(fore, look);
    const ap = state.aimPath;
    state.aimIn = ap === undefined || ap === null ? undefined : ap.points * aim_path_1.AIM_EVERY * (0, aim_path_1.aimStep)(galaxy, gv);
}
/** The held body's line ends in a sun: a coming crash like the flight's (the same red x), at the line's last point. */
function aimMark(state, galaxy, now) {
    const ap = state.aimPath ?? null;
    const body = ap?.body;
    if (ap === null || body === null || body === undefined || ap.points === 0 || ap.hit < 0 || state.aimIn === undefined)
        return null;
    const i = (ap.points - 1) * 3;
    const id = body.id ?? -1;
    return {
        key: 'xaim',
        soon: true,
        weight: 0.85,
        x: ap.path[i] + body.x - ap.from[0],
        y: ap.path[i + 1] + body.y - ap.from[1],
        z: ap.path[i + 2] + body.z - ap.from[2],
        system: ap.hit,
        who: [(0, crash_log_1.freeKey)(id), (0, crash_log_1.systemKey)(ap.hit)],
        made: [],
        t: now + state.aimIn,
        words: ['THE BODY IN HAND', galaxy.systems[ap.hit]?.name ?? 'A SUN'],
        fast: true,
        outcome: 'swallowed',
        n: 0,
    };
}
/**
 * CRASH MARKS (X1, X7; `Engine.marks`): what the page draws over the sky for the galaxy's crashes, each step while one is in
 * view: where on the screen (in cells), how strong, who met, and how long ago, with the mode and the galaxy's time rate so the
 * page can keep the hover's clock ticking between steps. Undefined: nothing new to send.
 */
function marksOmega(state, values, env) {
    const galaxy = state.galaxy;
    const log = galaxy === null ? undefined : exports.CRASHES_OF.get(galaxy);
    const mode = state.crashes ?? 'smart';
    if (state.rung === 'cosmos' && !state.dark)
        return marksWeb(state, mode, values, env);
    // (Nor in a galaxy with no suns yet: there is nothing in it to crash. They begin when it lights.)
    if (state.dark || galaxy === null || log === undefined || state.rung !== 'galaxy' || state.phase?.place.stage === 'unlit') {
        if (state.marksSent === undefined || state.marksSent === mode + ':0')
            return undefined;
        state.marksSent = mode + ':0';
        return { mode, now: 0, rate: 1, marks: [] };
    }
    const real = sim_2.CYCLICAL_CLOCK.perf();
    const dt = state.marksAt === undefined ? 0 : Math.min(0.25, Math.max(0, (real - state.marksAt) / 1000));
    state.marksAt = real;
    const now = (0, sim_1.simTime)(galaxy);
    const crowds = new Map();
    const cands = log.records.map(crash_log_1.candidateOf);
    if (state.foresee !== undefined)
        cands.push(...(0, foresee_1.comingOf)(state.foresee, now));
    const aimed = aimMark(state, galaxy, now);
    if (aimed !== null)
        cands.push(aimed);
    cands.push(...(0, fated_hookup_1.fatedCandidates)(galaxy, now, 1, real)); // FATED (F2): the galaxy's own crashes
    state.cands = cands;
    const go = state.go;
    if (go !== undefined && go.soon)
        for (const c of cands)
            if (c.key === go.key)
                go.t = c.t;
    // FATED (Luke's (b), 2026-12-12): a FATED mark's flight follows its comet once it flies, glided over to it from where it is.
    const fatedGo = go?.key.startsWith('fated:') === true ? cands.find((c) => c.key === go?.key) : undefined;
    if (go !== undefined && fatedGo !== undefined && fatedGo.who[0] !== go.who[0]) {
        const cam = galaxy.camera;
        [go.who, go.age, go.from] = [fatedGo.who, 0, { x: cam.x, y: cam.y, z: cam.z, yaw: cam.yaw, pitch: cam.pitch }];
    }
    const shown = (0, crash_log_1.showOf)(cands, {
        mode,
        now,
        dt,
        real,
        crowd: (k) => {
            let c = crowds.get(k);
            if (c === undefined)
                crowds.set(k, (c = (0, crash_log_1.crowdOf)(galaxy.sb, galaxy.systems, k)));
            return c;
        },
        looked: lookedAt(state, galaxy),
        memory: log.memory,
    });
    // On your own clock, at any speed, the marks' words give the time on it (a FATED one's own countdown is the shared clock's).
    const clock = state.cosmos.root.sandbox.clock;
    const share = shareNow(state.cosmos, values);
    const fatedSaid = (key) => {
        const said = (0, fated_hookup_1.fatedOut)(key);
        return said === undefined || !clock.own ? said : { ...said, world: (0, sandbox_1.worldUntil)(share, said.left, (0, sim_2.minutesOf)(values)) };
    };
    // Any other crash is the galaxy's own, in its seconds. Ahead: what your clock runs while the bodies get there (they go at most
    // TIME_MOST hours a second, however fast the clock, and slower by `ease` near a planet's ground). Behind: the bodies' own time, an hour a second.
    const plain = clock.pace > 0 ? Math.max(1, clock.pace / (exports.TIME_MOST * sandbox_1.HOUR_S)) * sandbox_1.HOUR_S : (0, sandbox_1.worldPace)(clock, sim_2.CYCLICAL_CLOCK.now(), (0, sim_2.minutesOf)(values)) / values.time;
    const time = clock.pace > 0 && clock.pace < sandbox_1.HOUR_S ? plain : plain / galaxy.ease;
    const crashSaid = (soon, ago) => (!clock.own || !Number.isFinite(time) || (!soon && !(clock.pace > 0)) ? undefined : ago * (soon ? time : sandbox_1.HOUR_S));
    const inSystem = new Map();
    for (const c of cands)
        inSystem.set(c.system, (inSystem.get(c.system) ?? 0) + 1);
    const marks = [];
    for (const m of shown) {
        // (TRUE BODIES: over where it is drawn: a FATED one's world in its system, any other a place among the loose bodies.)
        if (m.key.startsWith('fated:'))
            (0, sim_1.inFrameDrawn)(galaxy, m.x, m.y, m.z, m.system, markAt);
        else
            (0, sim_1.seenPlace)(galaxy, { x: m.x, y: m.y, z: m.z }, markAt);
        (0, universe_2.project)(galaxy.camera, markAt.x, markAt.y, markAt.z, galaxy.w, galaxy.h, marked);
        if (marked.depth < universe_2.NEAR_PLANE || marked.sx < -8 || marked.sx > galaxy.w + 8 || marked.sy < -8 || marked.sy > galaxy.h + 8)
            continue;
        marks.push({ key: m.key, x: marked.sx, y: marked.sy, soon: m.soon, strength: m.strength, looked: m.looked, ago: now - m.t, world: crashSaid(m.soon, now - m.t), words: m.words, fast: m.fast, outcome: m.outcome, made: m.made.length, about: m.about === true, fated: fatedSaid(m.key), sys: m.system, all: inSystem.get(m.system) ?? 1 });
    }
    const sent = mode + ':' + (marks.length > 0 ? 1 : 0);
    if (marks.length === 0 && state.marksSent === sent)
        return undefined;
    state.marksSent = sent;
    return { mode, now, rate: galaxy.simRate ?? 1, marks };
}
/**
 * X4's web: the galaxies a great hole takes within two minutes of the real clock (red), or took (purple), each at its dot. Sent
 * only while there are some (or once, empty, when the last has gone), like the galaxy's.
 */
function marksWeb(state, mode, values, env) {
    const own = state.cosmos.root.sandbox.clock.own;
    const found = mode === 'off' ? [] : (0, web_crash_marks_1.webMarksOf)(state.cosmos, env, (0, sim_2.minutesOf)(values));
    const marks = found.map((m) => ({
        key: 'w' + m.dot,
        x: m.x,
        y: m.y,
        soon: m.left > 0,
        strength: m.left > 0 ? 0.7 : 0.55,
        looked: false,
        ago: -m.left,
        words: [m.knot, m.kind],
        fast: false,
        outcome: 'swallowed',
        made: 0,
        web: { left: m.left, years: m.years, knot: m.knot, kind: m.kind, world: own ? (0, sandbox_1.worldUntil)(state.cosmos.rails.f, m.left, (0, sim_2.minutesOf)(values)) : undefined },
    }));
    const sent = mode + ':' + (marks.length > 0 ? 1 : 0);
    if (marks.length === 0 && (state.marksSent === undefined || state.marksSent === sent))
        return undefined;
    state.marksSent = sent;
    return { mode, now: 0, rate: 1, marks };
}
/**
 * Down on a world: its ground (or a great world's cloud deck) lies all along the foot of the view. `up`, `down`: how far from its middle, in its radii, that begins and ends;
 * a little apart, so that hanging just there does not flick between the two.
 */
const ON_WORLD = { down: 1.15, up: 1.2 };
function onWorld(state) {
    const { galaxy } = state;
    const away = galaxy === null || state.rung !== 'galaxy' ? null : (0, step_ground_1.terrainAway)(galaxy) ?? galaxy.visit?.deck ?? null;
    return (state.down = away !== null && away < (state.down === true ? ON_WORLD.up : ON_WORLD.down));
}
/**
 * FOUR WAYS OF SEEING: `draw` seen through the layer the values name (none unless they name one), and none again after it, so that no other background is;
 * another than the picture before, and one passes into the other. OMEGA's own picture, and WHOLE's (`survey.ts`).
 * Down on a world WEIGHT is NATURAL (the coordinator for Luke, 2026-12-22): all about you pulls one way, so there is nothing to map, and the corner says so (`seenIn`).
 */
function seen(state, values, pixels, env, draw, web = state.rung !== 'galaxy') {
    (0, looking_1.seeThrough)(values.layer === 'weight' && !web && onWorld(state) ? { ...values, layer: 'natural' } : values);
    // (The solid dark matter of the dark ages is drawn in WEIGHT alone: Luke, 2026-12-22, "kept as a visual layer that is switched off".)
    (0, darkweb_draw_1.showClay)(looking_1.SEEING.layer === 'weight');
    const passage = (state.passage ?? (state.passage = (0, passage_1.newPassage)()));
    const seconds = sim_2.CYCLICAL_CLOCK.now() / 1000;
    // (WEIGHT's maps of the web and of a galaxy are two maps: one passes into the other as a layer does.)
    const way = looking_1.SEEING.lens ?? looking_1.SEEING.layer;
    (0, passage_1.passageBegins)(passage, pixels, looking_1.SEEING.layer === 'weight' ? `${way} ${web ? 'web' : 'galaxy'}` : way, seconds, env.still === true);
    hearth_live_1.hearthSeen.by = 0;
    hearth_live_1.hearthSeen.waits = false;
    try {
        draw();
        // (HEARTH: a galaxy seen whole goes over evenly, as light does.)
        if (hearth_1.HEARTH.on && hearth_live_1.hearthSeen.by > 0)
            (0, passage_1.passageFades)(passage, pixels, seconds, env.still === true, hearth_live_1.hearthSeen.waits, env.ground || (0, engine_1.pixel)(0, 0, 0));
        else
            (0, passage_1.passageOver)(passage, pixels, env.w, env.h, seconds, env.still === true);
    }
    finally {
        (0, darkweb_draw_1.showClay)(false);
        (0, looking_1.seeThrough)(null);
    }
}
/** THE GALAXY'S MAP: and the words of a galaxy's map, when they change (`post-map.ts`). */
function withPosts(state, base) {
    const posts = posts_1.GALAXY_MAP.on || state.postTold !== undefined ? (0, post_map_1.postSays)(state.galaxy, state.rung === 'galaxy' && !state.dark, (state.postTold ?? (state.postTold = { told: '' }))) : undefined;
    return posts === undefined ? base : { mode: state.crashes ?? 'smart', now: 0, rate: 1, marks: [], ...base, posts };
}
exports.omegaEngine = {
    keeps: true,
    id: 'cyclical',
    cell: (values) => sim_2.cyclicalEngine.cell(values),
    rate: () => 60,
    init: (env, values) => ({ cosmos: sim_2.cyclicalEngine.init(env, values), galaxy: null, rung: 'cosmos', fade: 0, dot: -1, seed: -1, odd: false, under: null }),
    step: stepOmega,
    render: (state, values, pixels, palette, env) => {
        seen(state, values, pixels, env, () => renderOmega(state, values, pixels, palette, env));
        (0, way_out_1.dim)(pixels, state.dark ?? 0, env.ground);
        frameDone(state, values);
    },
    action: actOmega,
    press: (state, x, y, values, env, move) => {
        state.due = null;
        state.parked = state.stay = null;
        if (state.rung === 'cosmos')
            sim_2.cyclicalEngine.press?.(state.cosmos, x, y, values, env, move);
        else if (state.rung === 'galaxy' && state.galaxy !== null) {
            // Push 5 (D6): a press on a body opens its EDIT card; the press still does what it did (POWERS takes hold, a click follows).
            // (Not a plain press on a storm's ring: that is a click to ride it, `storms.ts`.)
            const toStorm = move !== true && (values.press ?? 'look') === 'look' && !state.galaxy.visit?.terrain && (0, storms_1.stormRingAt)(state.galaxy.storms, x, y);
            const toMark = !toStorm && (0, mark_live_2.markPress)(state, state.galaxy, x, y, values, move === true); // MARK AND GO: a press that will mark a star: no card
            // FATED (F4): a press on a sinking moon or world holds it, and goes no further. (Out between the suns none is seen: a star there is the star's.)
            if ((!toMark || scaleOf(state) >= 2) && (0, fated_hookup_1.fatedPressAt)(state.galaxy, x, y))
                return;
            if (!toStorm && !toMark)
                state.edit = (0, edit_live_1.openEdit)(state.galaxy, x, y, state.edit ?? null);
            letHeldGo(state);
            // FATED (Luke, 2026-12-12): a plain press on the flying comet takes it as SHIFT would, and the camera stays on it ("Stay
            // on the comet": a flight to a mark ends there); any other press ends that.
            const comet = (0, fated_hookup_1.fatedCometPress)(state.galaxy, x, y) || (0, fated_hookup_1.fatedFollowAt)(state.galaxy, x, y);
            if (comet) {
                state.go = undefined;
                goLetGo(state.galaxy);
                (0, fated_hookup_1.fatedFollowTake)(state.galaxy);
            }
            else if ((0, fated_hookup_1.fatedFollowEnd)(state.galaxy))
                (0, edit_live_1.glideBack)(state.galaxy);
            sim_1.starfieldplusEngine.press?.(state.galaxy, x, y, galaxyValues(state, values), env, move === true || comet);
        }
    },
    probe: (state, x, y, values, env) => {
        if (state.rung === 'cosmos')
            return sim_2.cyclicalEngine.probe?.(state.cosmos, x, y, values, env) ?? null;
        if (state.rung !== 'galaxy' || state.galaxy === null)
            return null;
        const words = probeGalaxy(state.galaxy, x, y, state.seed === galaxies_1.HOME_SEED);
        return state.seed === galaxies_1.HOME_SEED && (0, home_show_sky_1.homeShowOf)(state) !== 'off' ? (0, home_show_sky_1.withLife)(state, showAsk(state, state.galaxy, galaxyValues(state, values), values), (0, sim_1.bodyUnder)(state.galaxy, x, y), words) : words;
    },
    meters: (state, values, env) => {
        const cosmos = sim_2.cyclicalEngine.meters?.(state.cosmos, values, env) ?? [];
        if (state.galaxy === null || state.rung !== 'galaxy')
            return [...cosmos, scaleReading(state), rulerReading(state, values), ...paceReadings()];
        // The label's three bars go on inside a galaxy: the cosmos's own, which runs on out there.
        // With the cycle they are of: once the turn has come they are the last one's, and the readout gives none (`readoutAt`).
        const bars = cosmos.filter((each) => each.id === 'cycle' || readout_1.STRIPS.some((strip) => strip.id === each.id)).map((each) => ({ ...each, quiet: true }));
        return [...(sim_1.starfieldplusEngine.meters?.(state.galaxy, galaxyValues(state, values), env) ?? []), ...bars, ...galaxyReadings(state, values), rulerReading(state, values), ...paceReadings()];
    },
    card: cardOmega,
    // (And the storms' names, on a planet followed: `../starfieldplus/storms.ts`. A new galaxy, off its rung, or the picture going dark: said once, none.)
    marks: (state, values, env) => withPosts(state, (0, storms_1.stormMarks)(state.galaxy?.storms, marksOmega(state, values, env), state.crashes ?? 'smart', state.rung === 'galaxy' && !state.dark, (state.stormsNamed ?? (state.stormsNamed = { named: false })), sim_2.cyclicalEngine.cell(values))),
    scene: (state) => {
        if (state.sceneDue !== true)
            return undefined;
        state.sceneDue = false;
        return sceneOut(state);
    },
    files: sim_1.starfieldplusEngine.files,
    stillSteps: 2,
};
