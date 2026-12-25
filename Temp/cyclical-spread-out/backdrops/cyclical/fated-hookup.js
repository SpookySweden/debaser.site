"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fatedOut = exports.fatedHolding = exports.fatedTurn = exports.fatedFollowing = exports.fatedAfter = exports.fatedBefore = exports.FATED_OF = void 0;
exports.fatedSky = fatedSky;
exports.fatedOmega = fatedOmega;
exports.fatedSpikeWords = fatedSpikeWords;
exports.spikeMoonsNow = spikeMoonsNow;
exports.fatedPressAt = fatedPressAt;
exports.fatedCometPress = fatedCometPress;
exports.fatedFollowAt = fatedFollowAt;
exports.fatedFollowTake = fatedFollowTake;
exports.fatedFollowEnd = fatedFollowEnd;
exports.fatedFollowStep = fatedFollowStep;
exports.fatedCandidates = fatedCandidates;
exports.drawFated = drawFated;
const engine_1 = require("../engine");
const sim_1 = require("../starfieldplus/sim");
const powers_1 = require("../starfieldplus/powers");
const beacons_1 = require("../starfieldplus/beacons");
const draw_lists_1 = require("../starfieldplus/draw-lists");
const draw_marks_1 = require("../starfieldplus/draw-marks");
const on_page_1 = require("../starfieldplus/on-page");
const whereabouts_1 = require("../starfieldplus/whereabouts");
const stretch_1 = require("../starfieldplus/stretch");
const universe_1 = require("../starfieldplus/universe");
const crash_go_1 = require("./crash-go");
const hookup_1 = require("./crowd/hookup");
const crash_log_1 = require("./crash-log");
const fated_1 = require("./fated");
const fated_live_1 = require("./fated-live");
const omega_atlas_1 = require("./omega-atlas");
const spike_play_1 = require("./spike-play");
const structure_1 = require("./structure");
const variety_1 = require("./variety");
const wander_play_1 = require("./wander-play");
/**
 * FATED CRASHES' hook-up into OMEGA's galaxies (`dive.ts` calls these, one line each, marked FATED): each galaxy's list made
 * the first time it is stepped (from its seed, its cycle, its kind and its dot's fate), stepped on the cosmos's moment before
 * the galaxy's own step, a press tested for a sinking body before the sandbox has it, and a held body's old orbit drawn.
 */
exports.FATED_OF = new WeakMap();
const SKIES = new WeakMap();
/** V4b: the galaxy a sandbox is of (a mark's flight asks where a second sun is by its sandbox), the ORBITS and GLOW knobs its picture is drawn with, and the ground the page shows where it draws nothing. */
const GALAXY_OF = new WeakMap();
const KNOBS = new WeakMap();
crash_go_1.WANDER_AT.of = (sb, id) => {
    const galaxy = GALAXY_OF.get(sb);
    const live = galaxy === undefined ? undefined : exports.FATED_OF.get(galaxy);
    return galaxy === undefined || live === undefined ? null : (0, fated_live_1.wandererAt)(live, fatedSky(galaxy), id, true);
};
/** The fate last written onto a set of systems (one HOME's universe is every HOME's). */
const WRITTEN = new WeakMap();
/** The galaxy as fate reads it (its systems, sandbox and time, read through so a CLEAR's new arrays are seen). */
function fatedSky(galaxy) {
    let sky = SKIES.get(galaxy);
    if (sky === undefined) {
        // (G1: `frame` and `geared`, so a press, the hold, the drive window's marks land where the picture draws each system.)
        sky = {
            get systems() { return galaxy.systems; },
            get sb() { return galaxy.sb; },
            time: () => (0, sim_1.simTime)(galaxy),
            // (SECTION 24: through the gear too, where the picture draws the world: `inFrameDrawn`.)
            frame: (p, k) => { (0, sim_1.inFrameDrawn)(galaxy, p.x, p.y, p.z, k, p); },
            moon: (world, moon, k, p) => { (0, sim_1.moonDrawn)(galaxy, world, moon, k, p, moon); },
            aged: (k) => galaxy.agedDwarf[k] === 1,
            geared: () => galaxy.features.omega === true && stretch_1.RATIOS.STARS !== 1,
        };
        SKIES.set(galaxy, sky);
    }
    return sky;
}
/** In the galaxy's stepper, before and after it moves everything (a guided comet). */
const fatedBefore = (galaxy) => (0, fated_live_1.fatedGuard)(exports.FATED_OF.get(galaxy), fatedSky(galaxy));
exports.fatedBefore = fatedBefore;
const fatedAfter = (galaxy) => (0, fated_live_1.fatedGuide)(exports.FATED_OF.get(galaxy), fatedSky(galaxy));
exports.fatedAfter = fatedAfter;
/**
 * One step of a galaxy's fate: `seed` and `n` its galaxy and cycle, `fate` its dot's (null: a galaxy put in by hand, which has
 * none), `share` the cosmos's moment as a share of its cycle, `home` whether it is HOME. (HOME's `fate` is
 * its own dot's whichever of the web's dots you came in by, `lifeDotOf`, so its list is the same for everyone and at any moment.)
 */
function fatedOmega(galaxy, seed, n, fate, home, share, minutes, values, env, going = null) {
    if (fate === null)
        return;
    let live = exports.FATED_OF.get(galaxy);
    if (live === undefined || live.seed !== seed || live.n !== n) {
        if (live !== undefined)
            (0, fated_live_1.fatedRestore)(live);
        // HOME's systems are THE universe, made once a page and shared by every HOME entered: the fate last written onto them
        // (sinking moons, falling worlds) put back first, so every list is made from the systems as made (F1: everyone sees
        // the same crashes; 2026-12-12, an old HOME's sinkings changed the next HOME's list).
        const was = WRITTEN.get(galaxy.systems);
        if (was !== undefined && was !== live)
            (0, fated_live_1.fatedRestore)(was);
        const kind = structure_1.STRUCTURE_OF.get(galaxy)?.kind ?? 'spiral';
        const events = (0, fated_1.fatedOf)(seed, n, kind, galaxy.systems, fate, home);
        // (No fate this cycle, or FATED off: no store is opened.)
        live = (0, fated_live_1.newFatedLive)(seed, n, events, galaxy.systems, events.length > 0 ? omega_atlas_1.OMEGA_ATLAS.of(`fated-${seed}-${n}`) : null, [fate.ignite, Number.isNaN(fate.swallow) ? Infinity : fate.swallow]);
        exports.FATED_OF.set(galaxy, live);
        WRITTEN.set(galaxy.systems, live);
    }
    GALAXY_OF.set(galaxy.sb, galaxy);
    KNOBS.set(galaxy, { orbits: Number(values.orbits) / 100, glow: Number(values.glow) / 100, ground: env.ground ?? (0, engine_1.pixel)(0, 0, 0) });
    const near = hookup_1.CROWD_OF.get(galaxy)?.near;
    // `going`: the key of the mark X3's flight is on. A FATED mark's flight shows its system, though CROWD looks before the
    // flight puts the camera there: that system is near (Luke's (b), 2026-12-12).
    const shown = going === null ? -1 : (live.events.find((e) => `fated:${e.id}` === going)?.system ?? -1);
    const crowd = hookup_1.CROWD_OF.get(galaxy);
    (0, fated_live_1.fatedStep)(live, fatedSky(galaxy), share, minutes, { near: (k) => k === shown || near?.has(k) === true, pointer: env.pointer, camera: galaxy.camera, w: galaxy.w, h: galaxy.h, random: env.random, ...(crowd === undefined ? {} : { wreck: (0, hookup_1.crowdGrains)(crowd, galaxy) }) });
    // F5's drive window: only when the local drive has set it in the sky's thread (absent on the served site).
    const seen = globalThis.__debaserFatedSeen;
    if (typeof seen === 'object' && seen !== null)
        Object.assign(seen, (0, fated_live_1.fatedSeen)(live, fatedSky(galaxy), galaxy.camera, galaxy.w, galaxy.h), { visit: galaxy.visit === null ? null : { system: galaxy.visit.system, planet: galaxy.visit.planet }, near: near === undefined ? [] : [...near.keys()], flown: [...live.flown], follow: FOLLOWS.has(galaxy), kept: keptSeen(galaxy), minutes: live.minutes, list: live.events.map((e) => ({ id: e.id, kind: e.kind, at: e.at, system: e.system, planet: e.planet, target: (0, fated_1.targetWords)(e, galaxy.systems) })), cam: [galaxy.camera.x, galaxy.camera.y, galaxy.camera.z, galaxy.camera.yaw, galaxy.camera.pitch] });
    // Standing on a world that has fallen into its sun: the visit goes to its sun, as a visit to a destroyed body ends.
    const visit = galaxy.visit;
    if (visit !== null && visit.planet >= 0 && (0, fated_live_1.fallen)(live, visit.system, visit.planet))
        (0, sim_1.goTo)(galaxy, visit.system, values);
}
/** V4c: the words for planet `p` of system `k` mid-spike (how many of its moons are lumps, real minutes left); '' when none is being played. */
function fatedSpikeWords(galaxy, k, p) {
    const live = exports.FATED_OF.get(galaxy);
    if (live === undefined)
        return '';
    for (const [id, sp] of live.spikes) {
        const e = live.events.find((x) => x.id === id);
        if (e !== undefined && e.system === k && e.planet === p && !live.stopped.has(id))
            return (0, spike_play_1.spikeWords)(sp, e, sp.u);
    }
    return '';
}
/**
 * V4c, for L1's MOON HALO (coordinator-1211, 2026-12-13): planet `p` of system `k`'s moons now as the list has them
 * (`spikeMoons`: the moons it was made with, less the struck one, plus the lumps still there), or null when no spike is being
 * played on it (read `planet.moons` then). The same number its hover words say.
 */
function spikeMoonsNow(galaxy, k, p) {
    const live = exports.FATED_OF.get(galaxy);
    const planet = galaxy.systems[k]?.planets[p];
    return live === undefined || planet === undefined ? null : (0, fated_live_1.spikeMoonsOf)(live, planet, k, p);
}
/** A press on a sinking body takes hold of it (true: the press goes no further). */
function fatedPressAt(galaxy, x, y) {
    const live = exports.FATED_OF.get(galaxy);
    return live !== undefined && (0, fated_live_1.fatedPress)(live, fatedSky(galaxy), x, y, galaxy.camera, galaxy.w, galaxy.h);
}
/** A press on the flying FATED comet: it is taken as a SHIFT press takes a body (Luke, 2026-12-12, "Yes, plain press"). Not on the terrain camera. */
function fatedCometPress(galaxy, x, y) {
    const live = exports.FATED_OF.get(galaxy);
    return live !== undefined && (galaxy.visit?.terrain ?? null) === null && (0, fated_live_1.fatedCometAt)(live, x, y);
}
// ---- "Stay on the comet" (Luke, 2026-12-12): the camera on a FATED comet taken by hand (`followStep`) ----
const FOLLOWS = new WeakMap();
/** The followed comet's loose body, alive (null: none, or it is gone). */
function followed(galaxy) {
    const f = FOLLOWS.get(galaxy);
    return f === undefined ? null : (galaxy.sb.free.find((b) => b.alive && b.id === f.id) ?? null);
}
/** (The drive window: where the followed comet was drawn, cells; else the comet caught off its path.) */
function keptSeen(galaxy) {
    const b = followed(galaxy) ?? exports.FATED_OF.get(galaxy)?.guided?.body ?? null;
    return b === null || !b.alive || Number.isNaN(b.sx) ? null : { x: b.sx, y: b.sy };
}
/** A press on the comet already followed (taken again by a plain press, as the first time). */
function fatedFollowAt(galaxy, x, y) {
    const b = followed(galaxy);
    return b !== null && !Number.isNaN(b.sx) && Math.hypot(b.sx - x, b.sy - y) < Math.max(4, b.sr + 2);
}
/** The comet just pressed (the flying one, or the one followed) followed from where the camera is now. */
function fatedFollowTake(galaxy) {
    const b = followed(galaxy) ?? exports.FATED_OF.get(galaxy)?.guided?.body ?? null;
    if (b === null || !b.alive || b.id === undefined || FOLLOWS.get(galaxy)?.id === b.id)
        return;
    // G1: the comet is followed in the galaxy's own numbers (it flies in the open between systems).
    FOLLOWS.set(galaxy, (0, fated_live_1.newFollow)(b.id, (0, sim_1.galaxyCameraOf)(galaxy), b));
}
/** Whether a comet is being followed (HOME's drift leaves the view to the follow). */
const fatedFollowing = (galaxy) => FOLLOWS.has(galaxy);
exports.fatedFollowing = fatedFollowing;
/** The follow ended (a key, a pan, another flight): true when there was one, so the camera is glided back. */
function fatedFollowEnd(galaxy) {
    return FOLLOWS.delete(galaxy);
}
function putFollow(galaxy, f) {
    (0, sim_1.setGalaxyCamera)(galaxy, { x: f.x, y: f.y, z: f.z, yaw: f.yaw, pitch: f.pitch });
    (0, universe_1.aimCamera)(galaxy.camera);
}
/** `StarState.turn`, wrapped: the followed camera put back before the hand moves what it holds, so the comet stays under it. */
const fatedTurn = (turn) => (galaxy) => {
    turn(galaxy);
    const f = FOLLOWS.get(galaxy);
    if (f !== undefined)
        putFollow(galaxy, f);
};
exports.fatedTurn = fatedTurn;
/** After the galaxy's step: the follow on (true: it ended now, the comet gone or the ground camera on, so the camera is glided back). */
function fatedFollowStep(galaxy) {
    const f = FOLLOWS.get(galaxy);
    if (f === undefined)
        return false;
    const b = followed(galaxy);
    if (b === null || (galaxy.visit?.terrain ?? null) !== null)
        return FOLLOWS.delete(galaxy);
    (0, fated_live_1.followStep)(f, b, galaxy.sb.grab !== null && galaxy.sb.grab.body === b, 1 / 60);
    putFollow(galaxy, f);
    galaxy.velocity = 0;
    return false;
}
/** Whether a sinking body is in the hand (the galaxy's own step then gets no pointer). */
const fatedHolding = (galaxy) => (0, fated_live_1.fatedHeld)(exports.FATED_OF.get(galaxy));
exports.fatedHolding = fatedHolding;
// ---- F2: the marks, everywhere ----
/** The clock last seen by the marks (share, real ms), and until when the red ones are off (the clock fast or dragged). */
const CLOCK_OF = new WeakMap();
/** The words of the FATED marks last made, by their key (`fatedOut`). */
const WORDS = new Map();
/**
 * The galaxy's FATED marks as CRASH MARKS' candidates (X7's rule then picks which show), at the real clock `real` (ms); `now`
 * the galaxy's time and `rate` its seconds a real second, so a mark's time sits where the rule ages it.
 */
function fatedCandidates(galaxy, now, rate, real) {
    WORDS.clear();
    const live = exports.FATED_OF.get(galaxy);
    if (live === undefined || Number.isNaN(live.s) || !Number.isFinite(live.s))
        return [];
    let clock = CLOCK_OF.get(galaxy);
    if (clock === undefined)
        CLOCK_OF.set(galaxy, (clock = { s: live.s, real, off: 0 }));
    const sky = fatedSky(galaxy);
    const out = [];
    // The soonest red one drawn last, on top where two meet (drive 32: at the far view a fall 43 s off and a ring 3 minutes
    // off sat on the same cell, and the ring's covered the fall's); the purple ones already end with the latest.
    const marks = (0, fated_live_1.fatedMarks)(live, sky, live.s, live.minutes, (0, fated_live_1.redOn)(clock, live.s, live.minutes, real));
    for (const m of [...marks.filter((x) => x.left <= 0), ...marks.filter((x) => x.left > 0).reverse()]) {
        const e = m.event;
        const key = `fated:${e.id}`;
        // (V4b: a second sun there now says what it is doing: `CAUGHT 6 MIN AGO · LEAVES IN 9`.)
        WORDS.set(key, { what: m.now === undefined ? (0, fated_1.whatWords)(e, sky.systems, m.left <= 0) : `${(0, fated_1.targetWords)(e, sky.systems)} · ${m.now.words}`, left: m.left, stopped: m.stopped });
        // A comet flying on its path is named by its loose body's key, twice, so X3's flight follows the comet itself in, held
        // still on the screen (Luke's (b), 2026-12-12; midway to its sun it swung round the screen as it came).
        const comet = (0, fated_live_1.fatedCometKey)(live, e.id);
        // V4b: a second sun that is there is still going on: its mark stays red till it goes, and the flight to it keeps both suns in view till then (or till it has been let go of: a moment more, then the camera glides back).
        const on = m.now !== undefined;
        const until = on ? Math.min(STAYS_S, Math.max(0, m.now.ends - crash_go_1.AFTER_S)) : m.left;
        out.push({ key, soon: on || m.left > 0, weight: (0, fated_live_1.fatedMarkWeight)(e, on || m.left > 0), x: m.x, y: m.y, z: m.z, system: e.system, who: m.there ? [crash_go_1.WANDER_KEY + e.id, (0, crash_log_1.systemKey)(e.system)] : comet === null ? [key, (0, crash_log_1.systemKey)(e.system)] : [comet, comet], made: [], t: now + until * rate, words: ['FATED', (0, fated_1.targetWords)(e, sky.systems)], fast: e.fast, outcome: e.kind === 'comet' ? (e.planet < 0 ? 'swallowed' : e.fast ? 'shattered' : 'merged') : e.kind === 'ring' ? 'shattered' : 'swallowed', n: 0 });
    }
    return out;
}
/** (One that stays has no end of its own: a day, longer than any cycle.) */
const STAYS_S = 86400;
/** A shown mark's FATED words (undefined: not a FATED mark). */
const fatedOut = (key) => WORDS.get(key);
exports.fatedOut = fatedOut;
/** The orbit a held body started from, dotted; and V4b's second suns, what the picture itself cannot say of them. */
function drawFated(galaxy, pixels, palette, w, h) {
    const live = exports.FATED_OF.get(galaxy);
    if (live === undefined)
        return;
    if (live.wanderers.size > 0)
        drawSuns(galaxy, live, pixels, palette, w, h);
    if (live.hold === null)
        return;
    const white = (0, engine_1.dye)(palette, 'white');
    const where = { sx: 0, sy: 0, depth: 0 };
    // (G1: the rail where the picture has its body, whichever ruler the camera is in: `heldRail`'s own framing.)
    for (const p of (0, fated_live_1.heldRail)(live, fatedSky(galaxy), 96, true)) {
        (0, universe_1.project)(galaxy.camera, p.x, p.y, p.z, w, h, where);
        if (where.depth < universe_1.NEAR_PLANE)
            continue;
        const [x, y] = [Math.floor(where.sx), Math.floor(where.sy)];
        if (x < 0 || x >= w || y < 0 || y >= h)
            continue;
        pixels[y * w + x] = (0, engine_1.mix)(pixels[y * w + x], white, 0.75);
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
const HALO_CELLS = [18, 48];
const HALO_LIGHT = 0.5;
const CROSS_LONG = 1.5;
/** One whose first sun is gone shows whole once its orbit is this many cells across to its sun. */
const ALONE_CELLS = 12;
const seenAt = { sx: 0, sy: 0, depth: 0 };
/** The bodies the last picture drew nearer than `depth` that reach within `far` cells of (`x`, `y`): few, so a glow asks only them. */
const nearer = [];
function findNearer(x, y, far, depth) {
    const s = draw_lists_1.scratch;
    nearer.length = 0;
    for (let n = 0; n < draw_lists_1.drawnLast.is; n += 1)
        if (s.depth[n] < depth * (1 - 1e-6) && Math.abs(x - s.sx[n]) <= far + s.rad[n] + 1 && Math.abs(y - s.sy[n]) <= far + s.rad[n] + 1)
            nearer.push(n);
}
/** Whether one of them, nearer than `depth`, covers cell (`x`, `y`). */
function covered(x, y, depth) {
    const s = draw_lists_1.scratch;
    for (const n of nearer) {
        const [dx, dy, r] = [x + 0.5 - s.sx[n], y + 0.5 - s.sy[n], Math.max(0.71, s.rad[n])];
        if (s.depth[n] < depth * (1 - 1e-6) && dx * dx + dy * dy <= r * r)
            return true;
    }
    return false;
}
/** The darkest of the four cells round (`x`, `y`), an empty one as the ground: what is behind a star that is one cell. */
function behind(pixels, w, h, x, y, empty) {
    let [best, least] = [pixels[y * w + x], Infinity];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h)
            continue;
        const c = pixels[(y + dy) * w + x + dx] || empty;
        const light = (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
        if (light < least)
            [best, least] = [c, light];
    }
    return best;
}
/**
 * V4b: over the picture, for each second sun there: how BRIGHT it is (the picture draws a sun of any size as a whole cell of its
 * colour; one still brightening shows its share of that over what is behind it), its cross and its glow (as the first sun has;
 * a second sun's own disc is under a cell from most places), and the dotted orbit a caught one is on. Nothing is laid over a
 * body that is in front of it.
 */
function drawSuns(galaxy, live, pixels, palette, w, h) {
    if (draw_lists_1.drawnBy.is !== galaxy)
        return;
    // (`empty`: a cell nothing is drawn in is 0, and the page's own ground shows there: light is laid over that, never over black.)
    const { orbits, glow, ground: empty } = KNOBS.get(galaxy) ?? { orbits: 1, glow: 1, ground: (0, engine_1.pixel)(0, 0, 0) };
    const sky = fatedSky(galaxy);
    const s = draw_lists_1.scratch;
    const ground = galaxy.visit?.terrain ?? null;
    for (const one of live.wanderers.values()) {
        if (one.now === null || one.suns === null)
            continue;
        const k = one.w.event.system;
        const { rail } = one.now;
        const which = -(k * 4 + one.suns.length);
        let n = 0;
        while (n < draw_lists_1.drawnLast.is && !(s.kind[n] === 0 && s.which[n] === which))
            n += 1;
        const sun = (0, fated_live_1.wandererAt)(live, sky, one.w.event.id);
        if (sun !== null)
            sky.frame?.(sun, k);
        // (Its first sun taken away, swallowed or off its rails on the EDIT card: the picture draws no system there, so it is put here, a star of its
        // own colour, fading in with how wide its orbit is on the screen: from far off nothing is there.)
        const alone = galaxy.sb.how[k] === powers_1.GONE && sun !== null;
        if (alone)
            (0, universe_1.project)(galaxy.camera, sun.x, sun.y, sun.z, w, h, seenAt);
        const light = one.now.light * (alone ? Math.min(1, ((0, whereabouts_1.gearOfSystem)(galaxy, k, (0, whereabouts_1.sunIn)(galaxy)) * one.w.near * galaxy.camera.focal) / Math.max(universe_1.NEAR_PLANE, seenAt.depth) / ALONE_CELLS) : 1);
        if (n < draw_lists_1.drawnLast.is || (alone && seenAt.depth >= universe_1.NEAR_PLANE)) {
            const [x, y, r, depth, ink] = alone
                ? [Math.floor(seenAt.sx), Math.floor(seenAt.sy), 0, seenAt.depth, (0, engine_1.dye)(palette, 'salmon')]
                : [Math.floor(s.sx[n]), Math.floor(s.sy[n]), s.rad[n], s.depth[n], s.colour[n]];
            findNearer(x, y, HALO_CELLS[1], depth);
            // (From the ground of a world, whose land the picture lays over what is behind it: seen where its own cell still is, a star and no glow.)
            const hidden = ground !== null ? x < 0 || x >= w || y < 0 || y >= h || pixels[y * w + x] !== ink : covered(x, y, depth) || (sun !== null && (0, draw_lists_1.hiddenByFollowed)(galaxy.camera, sun.x, sun.y, sun.z));
            if (!hidden) {
                if ((light < 1 || alone) && r < 0.9 && x >= 0 && x < w && y >= 0 && y < h)
                    pixels[y * w + x] = (0, on_page_1.onPage)((0, engine_1.mix)(behind(pixels, w, h, x, y, empty), ink, light), empty);
                const shown = ground !== null ? 0 : light * (0, beacons_1.ownCrossWeight)(r) * Math.min(1, glow * 1.8);
                if (shown > 0) {
                    const over = (px, py, part) => {
                        if (px < 0 || px >= w || py < 0 || py >= h || covered(px, py, depth))
                            return;
                        if (part <= 0)
                            return;
                        // (NEVER DARKER: over a brighter star it takes nothing from it.)
                        const under = pixels[py * w + px] || empty;
                        pixels[py * w + px] = (0, on_page_1.onPage)((0, engine_1.mix)(under, ink, part), under);
                    };
                    const wide = (0, whereabouts_1.gearOfSystem)(galaxy, k, (0, whereabouts_1.sunIn)(galaxy)) * one.w.outer * HALO_WIDE * galaxy.camera.focal;
                    const halo = Math.min(HALO_CELLS[1], Math.max(HALO_CELLS[0], wide / depth));
                    const out = Math.ceil(halo);
                    for (let dy = -out; dy <= out; dy += 1)
                        for (let dx = -out; dx <= out; dx += 1) {
                            const part = shown * HALO_LIGHT * Math.max(0, 1 - Math.hypot(dx, dy) / halo) ** 2;
                            // (In steps of the 4 x 4 dither: no ring shows where it ends.)
                            if (part > 0 && (dx !== 0 || dy !== 0))
                                over(x + dx, y + dy, Math.floor(part * 16 + draw_marks_1.BAYER[((x + dx) & 3) + (((y + dy) & 3) << 2)]) / 16);
                        }
                    const glare = (0, beacons_1.glareOf)(one.w.radius, (0, variety_1.kelvinOf)(one.w.heat), 1);
                    const cells = (0, beacons_1.glareCross)(beacons_1.GLARE_CELLS, Math.min(beacons_1.ARM_MOST, glare.arm * CROSS_LONG) * light, shown);
                    for (let c = 0; c < cells; c += 1)
                        over(x + beacons_1.GLARE_CELLS.dx[c], y + beacons_1.GLARE_CELLS.dy[c], beacons_1.GLARE_CELLS.w[c]);
                }
            }
        }
        else if (light < 1) {
            // Far off a pair is two cells: this sun's own is the one put down as its system's last sun (never one that system was born with).
            for (let i = draw_lists_1.pairPick.n - 1; i >= 0; i -= 1) {
                if (draw_lists_1.pairPick.k[i] !== k || draw_lists_1.pairPick.c[i] !== one.suns.length - 1)
                    continue;
                const [x, y] = [Math.floor(draw_lists_1.pairPick.sx[i]), Math.floor(draw_lists_1.pairPick.sy[i])];
                if (x >= 0 && x < w && y >= 0 && y < h)
                    pixels[y * w + x] = (0, on_page_1.onPage)((0, engine_1.mix)(behind(pixels, w, h, x, y, empty), pixels[y * w + x], light), empty);
                break;
            }
        }
        if (rail <= 0 || orbits <= 0 || ground !== null || n >= draw_lists_1.drawnLast.is && galaxy.visit?.system !== k)
            continue;
        findNearer(w / 2, h / 2, w, Infinity);
        const ink = (0, engine_1.dye)(palette, 'white');
        const system = one.system;
        const off = galaxy.sb.off;
        for (let i = 0; i < RAIL_DOTS; i += 1) {
            const p = (0, wander_play_1.wanderPlace)(one.w, one.w.near, (i / RAIL_DOTS) * Math.PI * 2);
            [p.x, p.y, p.z] = [p.x + system.x + off[k * 3], p.y + system.y + off[k * 3 + 1], p.z + system.z + off[k * 3 + 2]];
            sky.frame?.(p, k);
            (0, universe_1.project)(galaxy.camera, p.x, p.y, p.z, w, h, seenAt);
            const [x, y] = [Math.floor(seenAt.sx), Math.floor(seenAt.sy)];
            if (seenAt.depth < universe_1.NEAR_PLANE || x < 0 || x >= w || y < 0 || y >= h || covered(x, y, seenAt.depth))
                continue;
            pixels[y * w + x] = (0, on_page_1.onPage)((0, engine_1.mix)(pixels[y * w + x] || empty, ink, RAIL_LIGHT * rail * Math.min(1, orbits)), empty);
        }
    }
}
