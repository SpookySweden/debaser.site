"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.skyNow = exports.simTime = exports.PLANET_SPIN = exports.ownTime = exports.holeTime = exports.gasTime = exports.airClock = exports.worldClock = exports.timeStands = exports.RUSH_SWELL = exports.DRIFT_SWELL = exports.GLOW_SWELL = exports.sunOn = exports.sunTop = exports.wrap = exports.rushMode = exports.TOP_SPEED = exports.REPEAT_UP = exports.REPEAT = exports.DUST_BOX = exports.MOST_DUST = exports.MOST_PICKED = exports.MOST_DRAWN = exports.FAR = exports.HYPER_SECONDS = exports.SKY_KNOB_ONE = exports.MOST_STARS = exports.ALL_ROUND = exports.num = void 0;
exports.warpOf = warpOf;
const powers_1 = require("./powers");
const num = (values, key) => values[key];
exports.num = num;
/**
 * The far stars are scattered all round the sky, and about one in twelve is in view at a time: FAR STARS counts what you see
 * round you, so each one it asks for is this many round the whole sky (the old screensaver's 200 stars were all in view).
 */
exports.ALL_ROUND = 8;
/** How many far stars there can be, all round. */
exports.MOST_STARS = 1200 * exports.ALL_ROUND;
/** FAR STARS at this is the sky as the galaxy's field says (LIVING SKY part 3): less, fewer; more, more (until part 9 takes the knob away). */
exports.SKY_KNOB_ONE = 360;
/** How long a warp jump lasts, in seconds. */
exports.HYPER_SECONDS = 2;
/** Farther than this nothing of the universe is drawn (the far stars are drawn at any distance: they have none). */
exports.FAR = 1100;
/** Most things one step can draw: every sun, planet and moon there is, and everything added. */
exports.MOST_DRAWN = 3200 + powers_1.MOST_FREE_EVER;
/** The most planets a visit can pick from (PLANETS goes to 7). */
exports.MOST_PICKED = 12;
/** How much near dust there can be (DUST at 100), all round: about one speck in thirteen is in view. */
exports.MOST_DUST = 3000;
/** The box of dust round the camera: this wide each way. */
exports.DUST_BOX = 46;
/** In RUSH the cosmos has no end: the universe repeats every this far across, and every `REPEAT_UP` up and down. */
exports.REPEAT = 900;
exports.REPEAT_UP = 300;
/** The fastest RUSH, in units a second (a system every second or so). */
exports.TOP_SPEED = 140;
/** Whether the camera flies (RUSH) rather than drifts. */
const rushMode = (values) => values.mode === 'rush';
exports.rushMode = rushMode;
/** A number brought within half a span either side of nothing (where a repeating thing is nearest). */
const wrap = (value, span) => value - span * Math.round(value / span);
exports.wrap = wrap;
/** The next system to pass: ahead, in range and in the cone, the nearest to the way the flight goes counting most. */
/** SKY (LIVING SKY part 9): the suns shown are the first `count` (rank order) and any the dial must not hide (`sb.pins`, set by OMEGA's `skyValues`). */
const sunTop = (state, count) => Math.min(state.systems.length, Math.max(count, state.sb.pinTop + 1));
exports.sunTop = sunTop;
const sunOn = (state, k, count) => k < count || state.sb.pins[k] === 1;
exports.sunOn = sunOn;
/** How fast the warp jump is going: up quickly, then easing off. */
function warpOf(hyper) {
    if (hyper <= 0)
        return 0;
    const gone = exports.HYPER_SECONDS - hyper;
    return Math.min(1, gone / 0.35) * Math.min(1, hyper / 0.9);
}
/** MUSIC at its most: how much farther the glow spreads, and how much faster the drift and a rush go, on the loudest passage. */
exports.GLOW_SWELL = 0.5;
exports.DRIFT_SWELL = 0.6;
exports.RUSH_SWELL = 0.25;
/**
 * PAUSE HOLDS THE VIEW TOO (OMEGA, 2026-12-23): whether SANDBOX's clock is paused. Then nothing moves by itself: neither the slow turn round a sun or a
 * world (`step-visit.ts`) nor the slide over the ground (`step-ground.ts`). A hand still turns, rolls and flies as ever.
 */
const timeStands = (state) => state.features.omega === true && state.airRate === 0;
exports.timeStands = timeStands;
/** World time as the days and the weather have it: `clock` (which always goes on), less what was held back or, time run back, taken back. */
const worldClock = (state) => state.clock - state.heldClock;
exports.worldClock = worldClock;
/**
 * The clock the air goes by (lightning, thunder, meteors, the clouds' own drift and a gas world's storms seen from low down): OMEGA's
 * follows TIME and BACKWARDS, stands with SANDBOX's PAUSE and slows with its REAL TIME, as the weather does, but is never slowed by the
 * ground; STARFIELDPLUS's is the steady one.
 */
const airClock = (state) => (state.features.omega ? state.t + state.heldT - state.heldAir : state.clock);
exports.airClock = airClock;
/**
 * STOPPED IS STOPPED (ONE WORLD CLOCK): the time a galaxy's gas goes by. OMEGA's is world time, at the pace it always had while you watch: paused
 * it stands, run back it goes back. The gas of the sky goes at TIME's pace with the orbits (`gasTime`); what a hole has round it, the galaxy's own
 * wheel and its jets, a second a second with the days (`holeTime`). STARFIELDPLUS keeps the clocks it had.
 */
const gasTime = (state) => (state.features.omega ? (0, exports.simTime)(state) : state.t + state.heldT);
exports.gasTime = gasTime;
const holeTime = (state) => (state.features.omega ? (0, exports.worldClock)(state) : state.clock);
exports.holeTime = holeTime;
/** The viewer's own clock, for what their flight does to the gas: OMEGA's never stands or runs back. */
const ownTime = (state) => (state.features.omega ? state.clock : state.t + state.heldT);
exports.ownTime = ownTime;
/** How fast a planet turns (radians a second of the world's clock). */
exports.PLANET_SPIN = 0.08;
/** R7: where the orbits are in time: `t` (as before) unless the state runs a sim rate of its own, then `simT`. */
const simTime = (state) => (state.simRate === undefined ? state.t : state.simT);
exports.simTime = simTime;
/** What a storm's ride reads of the sky (`./storms.ts`). */
const skyNow = (state) => ({ systems: state.systems, weather: state.weather, clock: (0, exports.worldClock)(state), time: (0, exports.simTime)(state) });
exports.skyNow = skyNow;
