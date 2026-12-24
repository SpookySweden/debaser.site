"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.REWIND_S = exports.REWIND_ACTION = exports.SANDBOX_ACTION = exports.CALM = exports.TOOLS = exports.timeHeld = exports.heldShare = exports.ownPace = exports.START_PACE = exports.PACES = exports.WEEK_S = exports.DAY_S = exports.HOUR_S = exports.MINUTE_S = exports.REAL_WORDS = exports.REAL_PACE = exports.SHARED = exports.WATCH_MS = exports.GLIDE_MS = exports.SPEED_WORDS = exports.SPEEDS = void 0;
exports.rungsAt = rungsAt;
exports.cycleMs = cycleMs;
exports.simNow = simNow;
exports.worldSince = worldSince;
exports.livePace = livePace;
exports.slowShare = slowShare;
exports.easedShare = easedShare;
exports.worldPace = worldPace;
exports.worldUntil = worldUntil;
exports.speedNow = speedNow;
exports.watching = watching;
exports.gliding = gliding;
exports.setPace = setPace;
exports.openSlow = openSlow;
exports.loadedClock = loadedClock;
exports.togglePause = togglePause;
exports.setSpeed = setSpeed;
exports.scrubTo = scrubTo;
exports.momentAt = momentAt;
exports.watchCycle = watchCycle;
exports.stopWatch = stopWatch;
exports.backToNow = backToNow;
exports.cosmosRate = cosmosRate;
exports.speedWord = speedWord;
exports.paceWords = paceWords;
exports.askedPace = askedPace;
exports.spanWords = spanWords;
exports.behindWords = behindWords;
exports.sandboxAction = sandboxAction;
exports.readSandboxAction = readSandboxAction;
exports.sandboxNow = sandboxNow;
exports.setSandbox = setSandbox;
exports.subscribeToSandbox = subscribeToSandbox;
const time_scale_1 = require("../shared/time-scale");
const cosmology_1 = require("./cosmology");
const cycle_1 = require("./cycle");
/**
 * CYCLICAL OMEGA's SANDBOX time (SPEC-starfield-3.md, push 1; Luke, 2026-12-06: "scale it up to be like universe sandbox 2"):
 * in SANDBOX the time is yours (pause, the speed ladder, the cycle strip scrubbed, WATCH THE CYCLE); the calm background never
 * leaves the shared moment (SPEC-starfield-2's "Real clock, same for all"). On leaving, or with [ NOW ], the universe glides
 * back to the shared moment in about two seconds, eased, with no cut.
 *
 * A clock here is a plain description (an anchor and a speed), so the page's strip and readout and the sky's thread, each
 * reading the same real clock, always agree on the moment without sending it every frame. Plain numbers, no browser: the
 * checks run the same code the site does.
 */
/** The speed ladder (the rails work out any moment straight from the seed, so every speed costs the same). */
exports.SPEEDS = [1, 10, 100, 1000, 10000, 100000, 1000000];
exports.SPEED_WORDS = ['x1', 'x10', 'x100', 'x1K', 'x10K', 'x100K', 'x1M'];
/** [ NOW ] and leaving SANDBOX: how long the glide back to the shared moment takes. */
exports.GLIDE_MS = 2000;
/** WATCH THE CYCLE: one whole cycle in about a minute. */
exports.WATCH_MS = 60000;
exports.SHARED = { own: false, anchorReal: 0, anchorSim: 0, speed: 1, paused: false, watch: null, glide: null, pace: 0, world: 0, length: 0 };
/** A second of world time a real second: the slowest rung, and its words. */
exports.REAL_PACE = 1;
exports.REAL_WORDS = 'REAL TIME';
/** World seconds in a minute, an hour, a day, a week. */
exports.MINUTE_S = 60;
exports.HOUR_S = 3600;
exports.DAY_S = 86400;
exports.WEEK_S = 7 * exports.DAY_S;
/**
 * Card 1: the selector's rungs below LIVE, in world time a real second (world seconds), with their words. SANDBOX opens at
 * 1 HOUR/S (`START_PACE`); below it, a minute a second and real time (Luke, 2026-12-22: "it should slow down to near real time
 * if so chosen"). Faster than these the rungs are LIVE's own multiples (`SPEEDS`), with LIVE between, where the shared
 * pace is now (`livePace`).
 */
exports.PACES = [
    { pace: exports.REAL_PACE, word: exports.REAL_WORDS },
    { pace: exports.MINUTE_S, word: '1 MINUTE/S' },
    { pace: exports.HOUR_S, word: '1 HOUR/S' },
    { pace: exports.DAY_S, word: '1 DAY/S' },
    { pace: exports.WEEK_S, word: '1 WEEK/S' },
    { pace: time_scale_1.YEAR_S, word: '1 YEAR/S' },
    { pace: 10 * time_scale_1.YEAR_S, word: '10 YEARS/S' },
    { pace: 100 * time_scale_1.YEAR_S, word: '100 YEARS/S' },
    { pace: 1000 * time_scale_1.YEAR_S, word: '1,000 YEARS/S' },
    { pace: 1e6 * time_scale_1.YEAR_S, word: '1 MYR/S' },
];
exports.START_PACE = exports.HOUR_S;
/** The rungs up to 1 HOUR/S are paces even where LIVE is slower than they are. */
const heldRung = (pace) => pace <= exports.HOUR_S && exports.PACES.some((each) => each.pace === pace);
/**
 * Whether the slider's `pace` is a pace of its own (`setPace`) rather than a multiple of LIVE (`setSpeed`), where LIVE goes at
 * `live`: everything below LIVE, and REAL TIME, 1 MINUTE/S and 1 HOUR/S always. LIVE is slower than those for the first seconds
 * of a cycle, and one asked for then must stay what it says instead of racing off with LIVE.
 */
const ownPace = (pace, live) => pace < live * 0.999 || heldRung(pace);
exports.ownPace = ownPace;
/** The slider's rungs where LIVE goes at `live`, slowest first: the paces of their own, and LIVE's multiples. */
function rungsAt(live) {
    return [...new Set([...exports.PACES.map((each) => each.pace).filter((each) => (0, exports.ownPace)(each, live)), ...exports.SPEEDS.map((each) => live * each)])].sort((a, b) => a - b);
}
/** Past this many world seconds since its anchor a pace clock starts again from the moment it shows (the fine part then matters to nobody). */
const REBASE_S = 1000 * time_scale_1.YEAR_S;
/** One cycle's length in ms (CYCLE knob, clamped as the sky clamps it). */
function cycleMs(minutes) {
    return Math.max(cycle_1.CYCLE_MINUTES.least, Math.min(cycle_1.CYCLE_MINUTES.most, minutes)) * 60000;
}
/** The moment (sim ms, on the same footing as the real clock) a clock shows at real time `real`. */
function simNow(clock, real) {
    if (!clock.own) {
        const glide = clock.glide;
        if (glide === null)
            return real;
        const u = (real - glide.startReal) / exports.GLIDE_MS;
        if (u >= 1)
            return real;
        // From where you were to the moment as it moves: eased, so the glide starts and lands with no jolt.
        return glide.fromSim + (real - glide.fromSim) * (0, cycle_1.ease)(u);
    }
    if (clock.pace > 0)
        return paceMoment(clock, real);
    if (clock.paused)
        return clock.anchorSim;
    const sim = clock.anchorSim + (real - clock.anchorReal) * clock.speed;
    const watch = clock.watch;
    if (watch !== null && clock.speed > 1 && sim > watch.to) {
        // WATCH THE CYCLE has gone round: from its end the clock runs at x1.
        const endReal = clock.anchorReal + (watch.to - clock.anchorSim) / clock.speed;
        return watch.to + (real - endReal);
    }
    return sim;
}
/**
 * Card 1, the fine part: world seconds a pace clock has run past its anchor moment by real time `real` (0 for any other
 * clock). Exact at any moment of the cycle: plain seconds, never taken from the moment itself.
 */
function worldSince(clock, real) {
    if (!clock.own || !(clock.pace > 0))
        return 0;
    return clock.world + (clock.paused ? 0 : ((real - clock.anchorReal) / 1000) * clock.pace);
}
/** The shared pace at sim moment `sim`: world seconds a real second at LIVE (C1's slow clock; 0 through POINT B's stillness, and before `AGE_FROM` were the years to start later than the cycle). */
function livePace(sim, minutes) {
    const length = cycleMs(minutes);
    const t = (sim - cycle_1.CYCLE_EPOCH) / length;
    return ((0, cosmology_1.rateAt)(t - Math.floor(t)) * time_scale_1.YEAR_S) / (length / 1000);
}
/**
 * The moment a pace clock shows: its anchor's age plus the world time since, back through C1's slow clock to a share of the
 * cycle. The universe has no years to count from POINT B to the turn (nor on to `AGE_FROM`, were that later than the turn), so a
 * clock there runs on at x1, and the next cycle's world time counts from where its years start.
 */
function paceMoment(clock, real) {
    // Paused, the clock stands where it was when it stopped (its count then is `world`).
    const at = clock.paused ? clock.anchorReal : real;
    const length = clock.length > 0 ? clock.length : cycleMs(cycle_1.CYCLE_MINUTES.default);
    const t = (clock.anchorSim - cycle_1.CYCLE_EPOCH) / length;
    let start = cycle_1.CYCLE_EPOCH + Math.floor(t) * length;
    let f = t - Math.floor(t);
    let from = clock.anchorSim;
    // When, in real time at this pace, all the world time run since the anchor began (`world` was run before `anchorReal`).
    let world = worldSince(clock, at);
    let fromReal = at - (world / clock.pace) * 1000;
    const whole = (0, cosmology_1.yearsAt)(cycle_1.STILL_FROM);
    // A few turns at most (1 MYR/S takes almost four hours a cycle).
    for (let turn = 0; turn < 8; turn += 1) {
        if (f < cosmology_1.AGE_FROM) {
            // No years yet: at x1 to where they start.
            const born = start + cosmology_1.AGE_FROM * length;
            if (from + (at - fromReal) < born)
                return from + (at - fromReal);
            fromReal += born - from;
            world = ((at - fromReal) / 1000) * clock.pace;
            from = born;
            f = cosmology_1.AGE_FROM;
        }
        if (f < cycle_1.STILL_FROM) {
            const years = (0, cosmology_1.yearsAt)(f) + world / time_scale_1.YEAR_S;
            if (years < whole)
                return from + ((0, cosmology_1.fOfYears)(years) - (0, cosmology_1.fOfYears)((0, cosmology_1.yearsAt)(f))) * length;
            // POINT B reached: when, in real time.
            fromReal += (((whole - (0, cosmology_1.yearsAt)(f)) * time_scale_1.YEAR_S) / clock.pace) * 1000;
            from = start + cycle_1.STILL_FROM * length;
            f = cycle_1.STILL_FROM;
        }
        // Through the stillness at x1, to the next cycle's start.
        const end = start + length;
        if (from + (at - fromReal) < end)
            return from + (at - fromReal);
        fromReal += end - from;
        start = end;
        from = end;
        f = 0;
        // The next cycle's world time: what has run since its start.
        world = ((at - fromReal) / 1000) * clock.pace;
    }
    return from;
}
/**
 * A pace clock slower than 1 HOUR/S: its pace as a share of the sky's motion at TIME 1, which stands for 1 HOUR/S (0 paused);
 * undefined for every other clock. Below that share only what goes by world time slows (orbits, spin, climate, thrown
 * bodies: `dive.ts`); what has its own pace (twinkle, fire, rain, wind, the drift) keeps it.
 */
function slowShare(clock) {
    if (!clock.own || !(clock.pace > 0) || clock.pace >= exports.HOUR_S)
        return undefined;
    return clock.paused ? 0 : clock.pace / exports.HOUR_S;
}
/**
 * What a galaxy's world time is held to (`dive.ts`'s `paceGalaxy`): 0 while your own clock is paused, whatever its speed (a pace
 * or a multiple of LIVE), else a slow pace's share; undefined where nothing holds it. A clock that isn't your own never pauses.
 */
const heldShare = (clock) => (clock.own && clock.paused ? 0 : slowShare(clock));
exports.heldShare = heldShare;
/** Your own clock paused, or at REAL TIME: the sky all but stands, a picture to look at (AUTO EVERYWHERE leaves it alone: `auto-near.ts`). */
const timeHeld = (clock) => clock.own && (clock.paused || (clock.pace > 0 && clock.pace <= exports.REAL_PACE));
exports.timeHeld = timeHeld;
/**
 * A slow pace's share near a planet's ground, where the sky slows time to `ease` of itself: slowed with it, but never under real
 * time (standing there at REAL TIME, a second is a second). Paused (0) stays paused.
 */
function easedShare(share, ease) {
    return Math.max(share * ease, Math.min(share, exports.REAL_PACE / exports.HOUR_S));
}
/**
 * World seconds your own clock runs a real second (paused: as it will go again): its pace, or its multiple of LIVE's here. Where
 * no years pass the cycle runs at x1, so seconds count for themselves there.
 */
function worldPace(clock, real, minutes) {
    if (clock.pace > 0)
        return clock.pace;
    return (clock.paused ? clock.speed : speedNow(clock, real)) * (livePace(simNow(clock, real), minutes) || 1);
}
/**
 * World seconds until (past: since, negative) the moment `left` seconds of the SHARED clock on from share `share` of a cycle of
 * `minutes`: how long it is on a clock of your own, at any speed. Where no years pass between the two, the cycle runs at x1,
 * so `left` itself.
 */
function worldUntil(share, left, minutes) {
    const at = Math.max(0, Math.min(1, share + (left * 1000) / cycleMs(minutes)));
    const world = ((0, cosmology_1.yearsAt)(at) - (0, cosmology_1.yearsAt)(share)) * time_scale_1.YEAR_S;
    return world === 0 ? left : world;
}
/** The speed the clock runs at now (0 paused); x1 once WATCH THE CYCLE is over. A pace clock: its pace over LIVE's here. */
function speedNow(clock, real) {
    if (!clock.own)
        return 1;
    if (clock.paused)
        return 0;
    if (clock.pace > 0) {
        const live = livePace(simNow(clock, real), clock.length / 60000);
        return live > 0 ? clock.pace / live : 1;
    }
    if (clock.watch !== null && clock.speed > 1 && simNow(clock, real) >= clock.watch.to)
        return 1;
    return clock.speed;
}
/** True while WATCH THE CYCLE is going round. */
function watching(clock, real) {
    return clock.own && !clock.paused && clock.watch !== null && clock.speed > 1 && simNow(clock, real) < clock.watch.to;
}
/** True while the glide back to the shared moment is under way. */
function gliding(clock, real) {
    return !clock.own && clock.glide !== null && real - clock.glide.startReal < exports.GLIDE_MS;
}
/** Whether a pace clock's run from its anchor to `shown` took in a stretch with no years (an end in one, or another cycle). */
function crossedStill(clock, shown) {
    const [a, b] = [clock.anchorSim, shown].map((sim) => (sim - cycle_1.CYCLE_EPOCH) / clock.length);
    return Math.floor(a) !== Math.floor(b) || (0, cosmology_1.rateAt)(a - Math.floor(a)) === 0 || (0, cosmology_1.rateAt)(b - Math.floor(b)) === 0;
}
/**
 * The clock held where it shows now, on its own time. A pace clock keeps its anchor moment and carries its fine part on
 * (`world`), so pausing or going on never loses an hour; a new moment (`anchorSim` in `change`) starts the count again, and so
 * does a new pace where the clock has crossed a stretch with no years (run at x1 there, not at its pace).
 */
function anchored(clock, real, change) {
    if (clock.own && clock.pace > 0 && change.anchorSim === undefined && (change.pace === undefined || change.pace > 0)) {
        const world = worldSince(clock, real);
        const shown = simNow(clock, real);
        const base = world > REBASE_S || (change.pace !== undefined && crossedStill(clock, shown)) ? { anchorSim: shown, world: 0 } : { anchorSim: clock.anchorSim, world };
        return { ...clock, anchorReal: real, ...base, watch: null, glide: null, ...change };
    }
    const at = simNow(clock, real);
    const pace = clock.own ? clock.pace : 0;
    return { own: true, anchorReal: real, anchorSim: at, speed: pace > 0 ? 1 : speedNow(clock, real) || clock.speed, paused: clock.own && clock.paused, watch: null, glide: null, pace, world: 0, length: clock.length, ...(clock.own && clock.then === true ? { then: true } : {}), ...change };
}
/**
 * Card 1: world time a real second (`PACES`), from the moment shown, on your own clock. A clock on LIVE's multiples
 * (`setSpeed`) leaves the pace.
 */
function setPace(clock, real, pace, minutes) {
    return anchored(clock, real, { pace: heldPace(pace), length: cycleMs(minutes) });
}
/** A pace held between the slowest rung and the fastest. */
const heldPace = (pace) => Math.max(exports.PACES[0].pace, Math.min(exports.PACES[exports.PACES.length - 1].pace, pace));
/**
 * Card 1's ONE way in (the coordinator, 2026-12-12: SANDBOX, and HOME ARRIVAL's START, open through this): your own clock at
 * 1 HOUR/S, anchored at the live moment (or wherever a glide back to it has got to).
 */
function openSlow(clock, real, minutes) {
    return { own: true, anchorReal: real, anchorSim: simNow(clock, real), speed: 1, paused: false, watch: null, glide: null, pace: exports.START_PACE, world: 0, length: cycleMs(minutes) };
}
/**
 * Push 7: a saved scene's clock, held at moment `sim` at its saved speed (0 paused; a speed the ladder hasn't got: x1). A scene
 * saved on a pace clock kept its `pace` too, and comes back at it (in a cycle of `minutes`).
 */
function loadedClock(real, sim, speed, pace = 0, minutes = cycle_1.CYCLE_MINUTES.default) {
    if (pace > 0)
        return { own: true, anchorReal: real, anchorSim: sim, speed: 1, paused: speed === 0, watch: null, glide: null, pace: heldPace(pace), world: 0, length: cycleMs(minutes) };
    const known = exports.SPEEDS.find((each) => each === speed);
    return { own: true, anchorReal: real, anchorSim: sim, speed: known ?? 1, paused: speed === 0, watch: null, glide: null, pace: 0, world: 0, length: 0 };
}
/** [ || ]: pause, or go on from where it is held. */
function togglePause(clock, real) {
    const held = clock.own && clock.paused;
    // (A pace clock's speed is not read: its pace and count are kept by `anchored`.)
    if (clock.own && clock.pace > 0)
        return anchored(clock, real, { paused: !held });
    return anchored(clock, real, { paused: !held, speed: held ? clock.speed : speedNow(clock, real) || clock.speed });
}
/** The speed ladder: one of `SPEEDS`. Not paused by it (a paused clock stays paused at its new speed). */
function setSpeed(clock, real, speed) {
    return anchored(clock, real, { speed, pace: 0 });
}
/** The cycle strip dragged: the clock to sim moment `sim` (paused stays paused; running runs on from there). */
function scrubTo(clock, real, sim) {
    return anchored(clock, real, { anchorSim: sim, then: sim <= real });
}
/**
 * The sim moment at point `f` (0 to 1) of the cycle the clock is in now: what the cycle strip's cells stand for. Kept a hair
 * short of the next cycle's start, so the end of the strip is this cycle's last moment.
 */
function momentAt(clock, real, minutes, f) {
    const length = cycleMs(minutes);
    const n = Math.floor((simNow(clock, real) - cycle_1.CYCLE_EPOCH) / length);
    return cycle_1.CYCLE_EPOCH + (n + Math.min(1 - 1e-9, Math.max(0, f))) * length;
}
/**
 * WATCH THE CYCLE: from the OPEN MOMENT of the cycle shown now, the whole cycle in about a minute, and on through the turn to
 * the end of the next cycle's spreading out, where it carries on at x1.
 */
function watchCycle(clock, real, minutes) {
    const length = cycleMs(minutes);
    const start = momentAt(clock, real, minutes, 0);
    return { own: true, anchorReal: real, anchorSim: start, speed: length / exports.WATCH_MS, paused: false, watch: { to: start + length * (1 + cycle_1.SPREAD_TO) }, glide: null, pace: 0, world: 0, length };
}
/** Any touch while WATCH THE CYCLE goes round stops it where it is (paused there). A clock not watching is left as it is. */
function stopWatch(clock, real) {
    return watching(clock, real) ? anchored(clock, real, { paused: true, speed: 1 }) : clock;
}
/**
 * [ NOW ], and leaving SANDBOX: glide back to the shared moment. More than two cycles away (x1M left running), the glide
 * starts from the same point of the cycle before the shared one, so it crosses at most two turns (each turn makes a cycle,
 * about 80 ms on the thread); going round the turns is the cycle's own zoom, so even that has no cut in the picture's size.
 */
function backToNow(clock, real, minutes) {
    if (!clock.own && clock.glide === null)
        return clock;
    let from = simNow(clock, real);
    const length = cycleMs(minutes);
    if (Math.abs(real - from) > 2 * length)
        from = real - length - fold(real - from, length);
    return { ...exports.SHARED, glide: { fromSim: from, startReal: real } };
}
/** `v` folded into 0 to `span`. */
const fold = (v, span) => v - span * Math.floor(v / span);
/**
 * The cosmos's rate at real time `real`, in sim seconds a real second, for the time-scale line (`../shared/time-scale.ts`): the
 * true pace of the moment shown. Until 2026-12-22 it was the whole cycle's average.
 */
function cosmosRate(clock, real, minutes) {
    // Where no years pass (POINT B), none do at any pace.
    return livePace(simNow(clock, real), minutes) === 0 ? 0 : askedPace(clock, real, minutes);
}
/** The words of a speed on the ladder (or of one between, by the nearest below). */
function speedWord(speed) {
    if (speed <= 0)
        return 'PAUSED';
    let word = exports.SPEED_WORDS[0];
    for (let i = 0; i < exports.SPEEDS.length; i += 1)
        if (speed >= exports.SPEEDS[i] * 0.999)
            word = exports.SPEED_WORDS[i];
    return word;
}
/** Card 1: world time a real second in words (`REAL TIME`, `1 MINUTE/S`, `3.2 DAYS/S`, `2.5 MYR/S`). */
function paceWords(pace) {
    if (!(pace > 0))
        return 'STILL';
    // Under a minute a second (a hair short of it still reads as the minute): real time, give or take what RUNNING measures, or
    // the seconds themselves.
    if (pace < exports.MINUTE_S * 0.99) {
        if (Math.abs(pace - exports.REAL_PACE) < 0.05)
            return exports.REAL_WORDS;
        const n = pace.toFixed(pace < 10 ? 1 : 0).replace(/\.0$/, '');
        return `${n} ${n === '1' ? 'SECOND/S' : 'SECONDS/S'}`;
    }
    const units = [
        [1e12 * time_scale_1.YEAR_S, 'TYR/S', 'TYR/S'],
        [1e9 * time_scale_1.YEAR_S, 'BYR/S', 'BYR/S'],
        [1e6 * time_scale_1.YEAR_S, 'MYR/S', 'MYR/S'],
        [time_scale_1.YEAR_S, 'YEAR/S', 'YEARS/S'],
        [exports.WEEK_S, 'WEEK/S', 'WEEKS/S'],
        [exports.DAY_S, 'DAY/S', 'DAYS/S'],
        [exports.HOUR_S, 'HOUR/S', 'HOURS/S'],
        [exports.MINUTE_S, 'MINUTE/S', 'MINUTES/S'],
    ];
    const [size, one, many] = units.find(([each]) => pace >= each * 0.9995) ?? units[units.length - 1];
    const n = pace / size;
    const shown = n >= 100 ? Math.round(n).toLocaleString('en-US') : n >= 10 ? n.toFixed(0) : n.toFixed(1).replace(/\.0$/, '');
    return `${shown} ${shown === '1' ? one : many}`;
}
/**
 * Card 1, ASKED: world time a real second the clock is asked to run at now (its pace; on LIVE's multiples, LIVE's pace here
 * times the speed; 0 paused or still).
 */
function askedPace(clock, real, minutes) {
    if (clock.own && clock.paused)
        return 0;
    if (clock.own && clock.pace > 0)
        return clock.pace;
    // (`speedNow`: x1 once WATCH THE CYCLE is over.)
    return livePace(simNow(clock, real), minutes) * speedNow(clock, real);
}
/** A span of world time in words, to a tenth (`40 MINUTES`, `3.2 DAYS`, `1.4 BILLION YEARS`). */
function spanWords(seconds) {
    const units = [
        [1e9 * time_scale_1.YEAR_S, 'BILLION YEARS', 'BILLION YEARS'],
        [1e6 * time_scale_1.YEAR_S, 'MILLION YEARS', 'MILLION YEARS'],
        [time_scale_1.YEAR_S, 'YEAR', 'YEARS'],
        [exports.DAY_S, 'DAY', 'DAYS'],
        [exports.HOUR_S, 'HOUR', 'HOURS'],
        [60, 'MINUTE', 'MINUTES'],
    ];
    const [size, one, many] = units.find(([each]) => seconds >= each * 0.9995) ?? units[units.length - 1];
    const n = seconds / size;
    const shown = n >= 100 ? Math.round(n).toLocaleString('en-US') : n >= 10 ? n.toFixed(0) : n.toFixed(1).replace(/\.0$/, '');
    return `${shown} ${shown === '1' ? one : many}`;
}
/**
 * Card 1, LIVE: how far your own clock is from the shared moment, in the universe's own years (to the hour: the fine part
 * counts), or in whole cycles when it is in another one. `LIVE` on the shared clock. Where either has no age to give
 * (`measuresAt`) the years read `—`, and `NO SCALE` where the corner says it.
 */
function behindWords(clock, real, minutes) {
    if (!clock.own)
        return 'LIVE';
    const length = cycleMs(minutes);
    const shown = simNow(clock, real);
    const cycleOf = (sim) => Math.floor((sim - cycle_1.CYCLE_EPOCH) / length);
    const fOf = (sim) => (sim - cycle_1.CYCLE_EPOCH) / length - cycleOf(sim);
    const cycles = cycleOf(real) - cycleOf(shown);
    if (cycles !== 0)
        return `${Math.abs(cycles).toLocaleString('en-US')} ${Math.abs(cycles) === 1 ? 'CYCLE' : 'CYCLES'} ${cycles > 0 ? 'BEHIND' : 'AHEAD'}`;
    const own = (0, cosmology_1.measuresAt)(fOf(shown));
    if (own.noScale)
        return cosmology_1.NO_SCALE;
    if (!own.age || !(0, cosmology_1.measuresAt)(fOf(real)).age)
        return Math.abs(real - shown) < 1000 ? 'LIVE' : `${cosmology_1.NO_MEASURE} ${real > shown ? 'BEHIND' : 'AHEAD'}`;
    // In the one cycle: the universe's years apart, from the anchor's age plus the fine part (a pace clock), so an hour shows.
    const fine = clock.pace > 0 && cycleOf(clock.anchorSim) === cycleOf(real) && (0, cosmology_1.rateAt)(fOf(clock.anchorSim)) > 0;
    const ownYears = fine ? Math.min((0, cosmology_1.yearsAt)(cycle_1.STILL_FROM), (0, cosmology_1.yearsAt)(fOf(clock.anchorSim)) + worldSince(clock, real) / time_scale_1.YEAR_S) : (0, cosmology_1.yearsAt)(fOf(shown));
    const apart = ((0, cosmology_1.yearsAt)(fOf(real)) - ownYears) * time_scale_1.YEAR_S;
    if (Math.abs(apart) < 60)
        return Math.abs(real - shown) < 1000 ? 'LIVE' : real > shown ? 'IN THE STILLNESS, BEHIND' : 'IN THE STILLNESS, AHEAD';
    return `${spanWords(Math.abs(apart))} ${apart > 0 ? 'BEHIND' : 'AHEAD'}`;
}
exports.TOOLS = [
    { id: 'look', word: 'LOOK', tip: 'DRAG TO MOVE ACROSS THE UNIVERSE, THE WHEEL ZOOMS WHERE THE POINTER IS' },
    { id: 'friction', word: 'FRICTION', tip: 'DRAG TO MAKE THE MATTER UNDER THE POINTER BURN. IT FADES BACK INTO THE TIMELINE' },
    { id: 'hole', word: 'HOLE', tip: 'A PRESS DROPS A BLACK HOLE THAT GROWS LIKE THE OTHERS, THEN FADES BACK' },
];
exports.CALM = { on: false, clock: exports.SHARED, tool: 'look' };
/** The action that carries it to the sky's thread (`sandbox {...}`), and back from it. */
exports.SANDBOX_ACTION = 'sandbox';
/** Push 4 (SPEC-starfield-3): `[ < ]`, inside a galaxy, takes what POWERS added back REWIND_S seconds (up to two minutes). */
exports.REWIND_ACTION = 'rewind';
exports.REWIND_S = 5;
function sandboxAction(sandbox) {
    return `${exports.SANDBOX_ACTION} ${JSON.stringify(sandbox)}`;
}
function readSandboxAction(action) {
    if (!action.startsWith(`${exports.SANDBOX_ACTION} `))
        return null;
    try {
        const raw = JSON.parse(action.slice(exports.SANDBOX_ACTION.length + 1));
        const c = raw.clock;
        if (typeof c !== 'object' || c === null)
            return null;
        const n = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
        const clock = {
            own: c.own === true,
            anchorReal: n(c.anchorReal, 0),
            anchorSim: n(c.anchorSim, 0),
            speed: Math.max(0, Math.min(exports.SPEEDS[exports.SPEEDS.length - 1], n(c.speed, 1))),
            paused: c.paused === true,
            watch: c.watch !== null && typeof c.watch === 'object' ? { to: n(c.watch.to, 0) } : null,
            glide: c.glide !== null && typeof c.glide === 'object' ? { fromSim: n(c.glide.fromSim, 0), startReal: n(c.glide.startReal, 0) } : null,
            pace: Math.max(0, Math.min(exports.PACES[exports.PACES.length - 1].pace, n(c.pace, 0))),
            world: Math.max(0, n(c.world, 0)),
            length: Math.max(0, n(c.length, 0)),
        };
        const tool = raw.tool === 'friction' || raw.tool === 'hole' ? raw.tool : 'look';
        return { on: raw.on === true, clock, tool };
    }
    catch {
        return null;
    }
}
/** The page's one SANDBOX (only one sky runs at a time): the strip, the readout and the sky's hookup read it. */
let current = exports.CALM;
const listeners = new Set();
function sandboxNow() {
    return current;
}
function setSandbox(next) {
    if (next === current)
        return;
    current = next;
    for (const listener of listeners)
        listener();
}
function subscribeToSandbox(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}
