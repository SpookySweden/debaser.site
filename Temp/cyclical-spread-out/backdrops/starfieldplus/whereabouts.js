"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.slowed = exports.moonsOut = exports.MOONS = exports.LOOSE_OUT = exports.NEAR_LEAST = exports.face = exports.aimAt = exports.orbitAt = exports.visitAt = exports.BACK_SECONDS = exports.PITCH_MOST_CLOSE = exports.clampPitch = exports.PITCH_MOST_ORBIT = exports.turnToward = exports.ease = exports.poseOf = exports.starsOf = exports.handWidened = exports.NO_MOON = exports.STRETCH_HUNG = exports.orbitDot = exports.IN_FRAME = exports.BLOOM_NEAR = exports.gearOfSystem = exports.LOG_ROLL = exports.moonsIn = exports.sunIn = exports.moonScaleOf = exports.readableIn = exports.sizeOf = void 0;
exports.arrivalHalf = arrivalHalf;
exports.moonGearOf = moonGearOf;
exports.bloomStretch = bloomStretch;
exports.stretched = stretched;
exports.planetPlace = planetPlace;
exports.inFrameDrawn = inFrameDrawn;
exports.freePlace = freePlace;
exports.seenPlace = seenPlace;
exports.fromDrawn = fromDrawn;
exports.handShare = handShare;
exports.moonDrawn = moonDrawn;
exports.attendTo = attendTo;
exports.rulerAt = rulerAt;
exports.syncRuler = syncRuler;
exports.galaxyCamera = galaxyCamera;
exports.galaxyCameraOf = galaxyCameraOf;
exports.setGalaxyCamera = setGalaxyCamera;
exports.followedRadii = followedRadii;
exports.middleOf = middleOf;
exports.visitTarget = visitTarget;
exports.aimExactly = aimExactly;
exports.facingFrame = facingFrame;
exports.projectNear = projectNear;
exports.toUniverse = toUniverse;
exports.seenAt = seenAt;
exports.freeInFrame = freeInFrame;
exports.inFrameOf = inFrameOf;
const beacons_1 = require("./beacons");
const universe_1 = require("./universe");
const stretch_1 = require("./stretch");
const spheres_1 = require("./spheres");
const edits_1 = require("./edits");
const loose_1 = require("./loose");
const powers_1 = require("./powers");
const draw_lists_1 = require("./draw-lists");
const state_1 = require("./state");
/** What `stretched` hands `seen` (kept: nothing is made a frame). */
const STRETCH_SUN = { x: 0, y: 0, z: 0, radius: 0 };
const STRETCH_HANG = { ringEdge: 0, firstMoon: 0 };
/**
 * How big suns, planets and moons are drawn (the SIZE knob's 0.5 to 3), and 1, true size, while G2's `trueSun` is on in OMEGA whatever the knob says
 * (SCALE-STRETCH 17.2 rule 1: the fat chart look retires from OMEGA; the ramps are for touching, so a body falling in meets the disc it is drawn
 * with). `RATIOS.SUN` is 1 as shipped: the knob as it always was. Plain STARFIELDPLUS (not OMEGA) always keeps it.
 */
const sizeOf = (state, values) => ((0, exports.sunIn)(state) !== 1 ? 1 : 0.5 + 0.5 * (0, state_1.num)(values, 'size'));
exports.sizeOf = sizeOf;
/** READABLE AT TRUE SIZE (SCALE-STRETCH 23.4; cards RT2, RT3): with the planets at their true distance in OMEGA, and only then. */
const readableIn = (state) => beacons_1.BEACONS.on && (0, exports.sunIn)(state) !== 1;
exports.readableIn = readableIn;
/** G3: the ramp's flat part ends this share of the first moon's distance (a moon inside it would never move out). */
const MOON_FLAT = 0.97;
/** G3: how many times as far out a world's moons are drawn (its own: a giant's 6; 1 as shipped, MOONS off). */
const moonScaleOf = (state, planet) => ((0, exports.moonsIn)(state) === 1 ? 1 : (0, spheres_1.moonsOf)(planet.radius, (0, exports.moonsIn)(state)));
exports.moonScaleOf = moonScaleOf;
/** G2 and G3 are OMEGA's: plain STARFIELDPLUS (frozen) reads 1 whatever the rulers say, as `starsOf` does for STARS. */
const sunIn = (state) => (state.features.omega === true ? stretch_1.RATIOS.SUN : 1);
exports.sunIn = sunIn;
const moonsIn = (state) => (state.features.omega === true ? stretch_1.RATIOS.MOONS : 1);
exports.moonsIn = moonsIn;
/**
 * SECTION 24: the true width's half on the screen at the system's arrival framing: where `visitDistance` puts the camera (extent x focal / room, with its extent: the orbits
 * drawn SUN times as wide and a little more), so the gear is exactly full there whatever `room` is. Exported for the proof.
 */
function arrivalHalf(system, sun, size, room) {
    return (room * system.reach * sun) / (system.reach * sun * 1.1 + system.radius * size * 2);
}
/** One roll's share of a distance (1.25), as the wheel has it. */
exports.LOG_ROLL = Math.log(1.25);
/** SECTION 24: system `k`'s gear as the last picture worked it out (the true width `full` until it has been drawn). */
const gearOfSystem = (state, k, full) => {
    const g = k >= 0 ? state.gear[k] : Number.NaN;
    return g > 0 ? g : full;
};
exports.gearOfSystem = gearOfSystem;
/** SECTION 24: world `p` of system `k`'s moon gear as the last picture worked it out (its true width until then). */
function moonGearOf(state, k, planet, system, atFull) {
    const full = (0, spheres_1.moonsOf)(planet.radius, (0, exports.moonsIn)(state));
    if (atFull || full === 1)
        return full;
    const g = k >= 0 ? state.moonGear[k * 16 + system.planets.indexOf(planet)] : Number.NaN;
    return g > 0 ? g : full;
}
/** The rulers `stretched` hands `seen`: STARS as the camera's numbers have it (G1, `shrinkOf`), the rest as they are. */
const STRETCH_RATIOS = { STARS: 1, SUN: 1, MOONS: 1 };
/**
 * G1: how many times a system's glow is widened in the drawing's frame, `away` from the camera there (the frame's distances are
 * the same from either ruler, so the switch moves no glow): 1 while it is within BLOOM_NEAR of its reaches (today's look round a
 * sun the camera is near), then as far as it is past that, so its glow keeps its size on the screen (the glare), up to STARS
 * (`g`), where it is today's galaxy glow again.
 */
exports.BLOOM_NEAR = 16;
function bloomStretch(away, reach, g) {
    return Math.min(g, Math.max(1, away / (exports.BLOOM_NEAR * reach)));
}
/** G1: on while `drawStars` draws the systems in its frame (STARS times the galaxy, each system at today's size). */
exports.IN_FRAME = { on: false };
/** G2: the sun a loose body is drawn through (`widenFree`): kept, so nothing is made a body. */
const FREE_SUN = { id: -1, at: { x: 0, y: 0, z: 0 }, drawn: { x: 0, y: 0, z: 0 }, radius: 0, reach: 0, sun: true };
const FREE_OFFSET = { x: 0, y: 0, z: 0 };
const FREE_OWN = { x: 0, y: 0, z: 0 };
const FREE_SPHERES = [FREE_SUN];
const FREE_WORLD = { x: 0, y: 0, z: 0 };
/**
 * G2 THE TRUE SUN: where a loose body of system `j` (a crash, a thrown or fallen world; `at` its place in the galaxy's numbers, written back)
 * is drawn in the frame: its offset from its sun widened by the sun's ramp as the worlds' are (so it keeps among them), and, where it comes
 * within the sun's sphere, lying on the sun (a body falling in meets it; the widening alone would draw it 52 radii out). Only with SUN on;
 * the one call is in `freeInFrame` (`if (RATIOS.SUN !== 1) widenFree(state, j, b, at);`).
 */
function widenFree(state, j, b, at) {
    const system = state.systems[j];
    const off = state.sb.off;
    const size = state.drawnSize;
    const sx = system.x + off[j * 3], sy = system.y + off[j * 3 + 1], sz = system.z + off[j * 3 + 2];
    const dx = at.x - sx, dy = at.y - sy, dz = at.z - sz;
    const sunR = (0, powers_1.sunRadiusOf)(state.sb, system, j) * size;
    const s = (0, stretch_1.sunRamp)(Math.sqrt(dx * dx + dy * dy + dz * dz), sunR, (0, exports.gearOfSystem)(state, j, stretch_1.RATIOS.SUN));
    FREE_OWN.x = sx + dx * s;
    FREE_OWN.y = sy + dy * s;
    FREE_OWN.z = sz + dz * s;
    FREE_SUN.drawn.x = sx;
    FREE_SUN.drawn.y = sy;
    FREE_SUN.drawn.z = sz;
    FREE_SUN.radius = sunR;
    FREE_SUN.reach = sunR;
    FREE_OFFSET.x = dx;
    FREE_OFFSET.y = dy;
    FREE_OFFSET.z = dz;
    // (And within a world's sphere, by that world as it is drawn: a comet strikes the world it flies to, not a place 52 times its last gap away.)
    // (Not for what is in the hand: it is drawn under the hand, wherever that passes.)
    let near = 1;
    if ((state.sb.how[j] === powers_1.WHOLE || state.sb.loose?.has(j) === true) && state.sb.grab?.body !== b) {
        const gear = (0, exports.gearOfSystem)(state, j, stretch_1.RATIOS.SUN);
        for (let p = 0; p < system.planets.length; p += 1) {
            const planet = system.planets[p];
            if (planet.gone === true || planet.lost === true || b.of === j * 16 + p)
                continue;
            const radius = planet.radius * size;
            (0, universe_1.placeOnOrbit)(planet, (0, state_1.simTime)(state), FREE_WORLD);
            const gap = Math.hypot(dx - FREE_WORLD.x, dy - FREE_WORLD.y, dz - FREE_WORLD.z);
            if (gap >= (radius + b.r * size) * spheres_1.SPHERE_SPAN)
                continue;
            const a = (FREE_SPHERES[near] ?? (FREE_SPHERES[near] = { id: 0, at: { x: 0, y: 0, z: 0 }, drawn: { x: 0, y: 0, z: 0 }, radius: 0, reach: 0 }));
            const out = (0, stretch_1.sunRamp)(Math.hypot(FREE_WORLD.x, FREE_WORLD.y, FREE_WORLD.z), sunR, gear);
            a.id = p;
            [a.at.x, a.at.y, a.at.z] = [FREE_WORLD.x, FREE_WORLD.y, FREE_WORLD.z];
            [a.drawn.x, a.drawn.y, a.drawn.z] = [sx + FREE_WORLD.x * out, sy + FREE_WORLD.y * out, sz + FREE_WORLD.z * out];
            a.radius = a.reach = radius;
            near += 1;
        }
    }
    // (Those past `near` are a last call's: too far off to pull.)
    for (let n = near; n < FREE_SPHERES.length; n += 1)
        FREE_SPHERES[n].at.x = Infinity;
    (0, spheres_1.seenNear)(FREE_OWN, FREE_OFFSET, b.r * size, -2, FREE_SPHERES, 1, at);
}
/** G2: a dot of a planet's orbit, where the stretch draws it. */
exports.orbitDot = { x: 0, y: 0, z: 0 };
/** G2: a system's number, kept for the run of calls that ask about one system (`stretched` asks for every planet and moon in a row). */
const SYSTEM_AT = { system: null, k: -1 };
function systemIndex(state, system) {
    if (SYSTEM_AT.system !== system || state.systems[SYSTEM_AT.k] !== system) {
        SYSTEM_AT.system = system;
        SYSTEM_AT.k = state.systems.indexOf(system);
    }
    return SYSTEM_AT.k;
}
/** Whose hang STRETCH_HANG holds. */
exports.STRETCH_HUNG = { planet: null, size: NaN, omega: false, moons: NaN };
/** A planet's own place: nothing hangs off it. */
exports.NO_MOON = { x: 0, y: 0, z: 0 };
/** How far out a ring reaches, in its world's radii (the rings drawn, closeup.ts and body.ts, end inside this). */
const RING_REACH = 2.2;
/**
 * SCALE-STRETCH G0, THE SEAM: where a planet (`moon` NO_MOON) or one of its moons is drawn, into `out`: its sun at (sx, sy, sz)
 * (that system's place, its shove and any offset of the visit, as each caller had it), `orbit` the planet's offset from it,
 * `moon` the moon's from the planet (with OMEGA's moons-out already in it). Every ratio 1 (G0): the very sums as before,
 * (sun + orbit) + moon, so no dot moves. Drawing, the camera's target, the flight's held-back step and the hiding ball all ask here.
 */
function stretched(state, system, planet, sx, sy, sz, orbit, moon, out, atFull = false) {
    const size = state.drawnSize;
    STRETCH_SUN.x = sx;
    STRETCH_SUN.y = sy;
    STRETCH_SUN.z = sz;
    // G2: the sun's own radius as it is drawn (grown by what it swallowed, a dwarf's small one: `sunRadiusOf`, as its disc), the ramp's 2 sun
    // radii counted from there. SUN as shipped is 1, where the radius moves nothing and the made one is kept (no cost, no change).
    const sun = (0, exports.sunIn)(state);
    const moonsK = (0, exports.moonsIn)(state);
    const index = sun === 1 && moonsK === 1 ? -1 : systemIndex(state, system);
    STRETCH_SUN.radius = sun === 1 ? system.radius * size : (0, powers_1.sunRadiusOf)(state.sb, system, index) * size;
    // SECTION 24: the gears the ramps run at (the camera's own target asks at the full width: where a world will be when you arrive); sizes and the divisor stay the true ones.
    const gear = sun === 1 || atFull ? sun : (0, exports.gearOfSystem)(state, index, sun);
    const moonGear = moonsK === 1 || planet === null ? moonsK : moonGearOf(state, index, planet, system, atFull);
    // (A planet's own place has no moon offset, so its moons' hang is never read: not worked out.)
    // (Worked out once for a planet and its moons in a row: the same planet, size and OMEGA give the same hang.)
    if (moon !== exports.NO_MOON && planet !== null && (exports.STRETCH_HUNG.planet !== planet || exports.STRETCH_HUNG.size !== size || exports.STRETCH_HUNG.omega !== (state.features.omega === true) || exports.STRETCH_HUNG.moons !== moonGear)) {
        exports.STRETCH_HUNG.planet = planet;
        exports.STRETCH_HUNG.moons = moonGear;
        STRETCH_HANG.moons = moonsK === 1 ? undefined : moonGear;
        exports.STRETCH_HUNG.size = size;
        exports.STRETCH_HUNG.omega = state.features.omega === true;
        const ringEdge = planet.radius * size * (planet.ring ? RING_REACH : 1);
        const out1 = state.features.omega ? (0, exports.moonsOut)(planet, size) : 0;
        let first = Infinity;
        for (const m of planet.moons)
            first = Math.min(first, m.a + out1);
        STRETCH_HANG.ringEdge = moonsK === 1 ? ringEdge : Math.min(ringEdge, first * MOON_FLAT);
        STRETCH_HANG.firstMoon = moonsK === 1 ? Math.max(first, ringEdge * 1.05) : first;
    }
    // (In the drawing's frame every system is at today's size: G1, `drawStars`.)
    // G2: in the system's own ruler (the frame, or the camera inside the system) bodies keep today's sizes, so with SUN on nothing divides
    // by it there (`FRAME`); in the galaxy's ruler the whole system is divided by STARS x SUN. SUN 1: as it was.
    const frame = exports.IN_FRAME.on || (sun !== 1 && shrinkOf(state) === 1);
    STRETCH_RATIOS.STARS = frame ? 1 : shrinkOf(state);
    STRETCH_RATIOS.SUN = sun;
    STRETCH_RATIOS.SUNGEAR = gear;
    STRETCH_RATIOS.MOONS = moonsK;
    STRETCH_RATIOS.FRAME = frame && sun !== 1;
    return (0, stretch_1.seen)(STRETCH_SUN, orbit, moon, STRETCH_HANG, out, STRETCH_RATIOS);
}
const PLACE_AT = { x: 0, y: 0, z: 0 };
const PLACE_SUN = { x: 0, y: 0, z: 0 };
/**
 * Where planet `p` of system `k` is drawn now, into `out` (the sun's place plus its offset through the stretch law, in the ruler the camera is in): for the
 * checks that project a world themselves (the rulers move it from where its orbit puts it).
 */
function planetPlace(state, k, p, out) {
    const system = state.systems[k];
    const planet = system.planets[p];
    inFrameOf(state, system.x + state.sb.off[k * 3], system.y + state.sb.off[k * 3 + 1], system.z + state.sb.off[k * 3 + 2], k, PLACE_SUN);
    (0, universe_1.placeOnOrbit)(planet, (0, state_1.simTime)(state), PLACE_AT);
    return stretched(state, system, planet, PLACE_SUN.x, PLACE_SUN.y, PLACE_SUN.z, PLACE_AT, exports.NO_MOON, out);
}
/**
 * SECTION 24: a point of system `k` in today's space (a fated world's place, a held body's rail) as the picture draws it, into `out`: its offset from the sun through the
 * system's gear (`sunRamp`, as every planet is), then where the frame has the system (`inFrameOf`). So a crash's mark and rail sit where the world is drawn, at every gear.
 */
function inFrameDrawn(state, x, y, z, k, out) {
    const sun = (0, exports.sunIn)(state);
    if (k >= 0 && sun !== 1 && k < state.systems.length) {
        const system = state.systems[k];
        const off = state.sb.off;
        const [sx, sy, sz] = [system.x + off[k * 3], system.y + off[k * 3 + 1], system.z + off[k * 3 + 2]];
        const [dx, dy, dz] = [x - sx, y - sy, z - sz];
        const s = (0, stretch_1.sunRamp)(Math.sqrt(dx * dx + dy * dy + dz * dz), (0, powers_1.sunRadiusOf)(state.sb, system, k) * state.drawnSize, (0, exports.gearOfSystem)(state, k, sun));
        return inFrameOf(state, sx + dx * s, sy + dy * s, sz + dz * s, k, out);
    }
    return inFrameOf(state, x, y, z, k, out);
}
const FREE_PLACE = { x: 0, y: 0, z: 0 };
/**
 * Where a free body is drawn in the ruler the camera is in, into `out`: a planet of a system (a loose world) through the stretch law (`widenFree`) when the orbits
 * are drawn wider, else its own place. What holds the camera on a loose world (BODY EDITOR's hold) asks here, so the camera stays where the world is DRAWN.
 */
function freePlace(state, b, out = FREE_PLACE) {
    out.x = b.x;
    out.y = b.y;
    out.z = b.z;
    if ('kind' in b && b.kind === powers_1.PLANET && b.of !== undefined && (0, exports.sunIn)(state) !== 1)
        widenFree(state, b.of >> 4, b, out);
    return out;
}
/** A bare point asked about as a loose thing of no size and no system. */
const POINT = { kind: powers_1.HOLE, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, m: 0, r: 0, tone: 0, heat: 0, lx: 0, ly: 0, lz: 0, alive: true, sx: 0, sy: 0, sr: 0 };
const DRAWN_ROUND = { x: 0, y: 0, z: 0 };
/**
 * TRUE BODIES: where a loose body (or a bare point: a crash's place, a line's dot) is drawn, in the numbers of `state.camera`, into `out`: in a system's own
 * ruler by the very sum the picture uses (`freeInFrame`), so what is projected or flown to from outside the drawing lands where the body is seen. Out in
 * the galaxy's ruler, and with the gear off, its own place.
 */
function seenPlace(state, b, out) {
    const body = 'kind' in b ? b : POINT;
    [out.x, out.y, out.z] = [b.x, b.y, b.z];
    const ruler = state.ruler;
    if (ruler.of < 0 || ruler.g === 1)
        return out;
    Object.assign(DRAWN_ROUND, rulerAt(state, ruler.of));
    freeInFrame(state, body, out, DRAWN_ROUND, ruler.g, ruler.of);
    return out;
}
const UNDRAWN = { x: 0, y: 0, z: 0 };
const UNDRAWN_SUN = { x: 0, y: 0, z: 0 };
/** The sun a loose body is drawn round in this ruler: its own system's (a planet let loose), else the ruler's; its place, and into `UNDRAWN_SUN` where that is drawn. */
function drawnRound(state, body) {
    const k = body.kind === powers_1.PLANET && body.of !== undefined ? body.of >> 4 : state.ruler.of;
    const [system, off] = [state.systems[k], state.sb.off];
    const sun = { x: system.x + off[k * 3], y: system.y + off[k * 3 + 1], z: system.z + off[k * 3 + 2] };
    inFrameOf(state, sun.x, sun.y, sun.z, k, UNDRAWN_SUN);
    return sun;
}
/** Whether what the hand holds has to be taken back through the widening: in a system's own ruler with the true width on. */
const handWidened = (state) => state.ruler.of >= 0 && state.ruler.g !== 1 && (0, exports.sunIn)(state) !== 1;
exports.handWidened = handWidened;
/**
 * TRUE BODIES: `seenPlace` backwards: `at`, a place under the hand in a system's own ruler, becomes the place `body` (null: a bare point) has to be at to be
 * drawn there. Returns that place's distance from the sun over the drawn one's: what a speed of the hand is times that, to look as fast. 1, and `at` as it
 * was, with the true width off or out in the galaxy's ruler.
 */
function fromDrawn(state, body, at) {
    if (!(0, exports.handWidened)(state))
        return 1;
    const held = body ?? POINT;
    const sun = drawnRound(state, held);
    const [cx, cy, cz] = [UNDRAWN_SUN.x, UNDRAWN_SUN.y, UNDRAWN_SUN.z];
    const [dx, dy, dz] = [at.x - cx, at.y - cy, at.z - cz];
    const away = Math.hypot(dx, dy, dz);
    if (!(away > 1e-9))
        return 1;
    Object.assign(DRAWN_ROUND, rulerAt(state, state.ruler.of));
    // (A thing is never drawn nearer its sun than it is, and farther the farther it is: halved in on.)
    let [least, most] = [0, 1];
    for (let n = 0; n < 30; n += 1) {
        const share = (least + most) / 2;
        [UNDRAWN.x, UNDRAWN.y, UNDRAWN.z] = [sun.x + dx * share, sun.y + dy * share, sun.z + dz * share];
        freeInFrame(state, held, UNDRAWN, DRAWN_ROUND, state.ruler.g, state.ruler.of);
        if (Math.hypot(UNDRAWN.x - cx, UNDRAWN.y - cy, UNDRAWN.z - cz) < away)
            least = share;
        else
            most = share;
    }
    [at.x, at.y, at.z] = [sun.x + dx * most, sun.y + dy * most, sun.z + dz * most];
    return most;
}
/** The same share for a body where it is now (`fromDrawn`'s): a throw's speed on the screen, times this, is its speed. */
function handShare(state, body) {
    if (!(0, exports.handWidened)(state))
        return 1;
    const sun = drawnRound(state, body);
    seenPlace(state, body, UNDRAWN);
    const drawn = Math.hypot(UNDRAWN.x - UNDRAWN_SUN.x, UNDRAWN.y - UNDRAWN_SUN.y, UNDRAWN.z - UNDRAWN_SUN.z);
    const own = Math.hypot(body.x - sun.x, body.y - sun.y, body.z - sun.z);
    return drawn > 1e-9 && own > 1e-9 ? Math.min(1, own / drawn) : 1;
}
/**
 * TRUE BODIES: a moon of world `p` of system `k` at `moon`, its world at `world` (both today's places), as the picture draws it, into `out`: its world out by the
 * sun's ramp, itself out from its world by the moons' (`stretched`, in the frame): a sinking moon's press, rail and mark.
 */
function moonDrawn(state, world, moon, k, p, out) {
    const [system, off] = [state.systems[k], state.sb.off];
    const [sx, sy, sz] = [system.x + off[k * 3], system.y + off[k * 3 + 1], system.z + off[k * 3 + 2]];
    const orbit = { x: world.x - sx, y: world.y - sy, z: world.z - sz };
    const hung = { x: moon.x - world.x, y: moon.y - world.y, z: moon.z - world.z };
    inFrameOf(state, sx, sy, sz, k, out);
    const was = exports.IN_FRAME.on;
    exports.IN_FRAME.on = true;
    stretched(state, system, system.planets[p], out.x, out.y, out.z, orbit, hung, out);
    exports.IN_FRAME.on = was;
    return out;
}
/** G1: STARS as this galaxy draws it (outside OMEGA always 1, so plain STARFIELDPLUS never moves a dot). */
// (The frame's spread: STARS x SUN, as SCALE-STRETCH 17.3 divides a system's drawing by both; SUN is TRUE BODIES' own switch, 1 as shipped.)
const starsOf = (state) => (state.features.omega === true ? stretch_1.RATIOS.STARS * stretch_1.RATIOS.SUN : 1);
exports.starsOf = starsOf;
/** G1: whose ruler a visit puts the camera in: the followed system's; the galaxy's for a heart, a spot, no visit, the gear off. */
function rulerWanted(state) {
    const visit = state.visit;
    if ((0, exports.starsOf)(state) === 1)
        return -1;
    if (visit === null) {
        // (RUSH flies, and leans to its fly-bys, in the galaxy's numbers: an attended system waits until it is over.)
        const k = state.ruler.attend;
        return k >= 0 && k < state.systems.length && !state.rushing ? k : -1;
    }
    if (visit.heart !== undefined || visit.spot !== undefined)
        return -1;
    return visit.system;
}
/**
 * G1 (rule 2, "the camera changes rulers"): close work held on system `k` from outside a visit (an edited system's held camera,
 * a flight to a crash in it) wants that system's ruler, as a visit does: asked for here, and changed at once, so the camera
 * read or written after it is in that system's numbers (its worlds at their places, today's sizes) and nothing on the screen
 * moves. -1: the galaxy's again. A visit's own ruler comes first; the gear off: nothing changes.
 */
function attendTo(state, k) {
    state.ruler.attend = k;
    syncRuler(state);
}
/** G1: where the sun whose ruler the camera is in is (its place, its shove, the repeat the visit took it at). */
const RULER_AT = { x: 0, y: 0, z: 0 };
function rulerAt(state, k) {
    const sun = state.systems[k];
    const ruler = state.ruler;
    RULER_AT.x = sun.x + state.sb.off[k * 3] + ruler.ox;
    RULER_AT.y = sun.y + state.sb.off[k * 3 + 1] + ruler.oy;
    RULER_AT.z = sun.z + state.sb.off[k * 3 + 2] + ruler.oz;
    return RULER_AT;
}
/** Everything kept in the camera's own numbers, taken `by` times as far from `f`. */
function rescaleAbout(state, f, by) {
    for (const p of state.visit?.from === undefined ? [state.camera, state.lastCamera] : [state.camera, state.lastCamera, state.visit.from]) {
        p.x = f.x + (p.x - f.x) * by;
        p.y = f.y + (p.y - f.y) * by;
        p.z = f.z + (p.z - f.z) * by;
    }
}
/**
 * G1 THE STAR GULF (SCALE-STRETCH 17.2 rule 2): the camera changes rulers where a visit starts and ends, a change of units with
 * nothing on the screen moving. Inside a system its numbers are the system's own (NEAR_PLANE, the limb, TERRAIN's radii keep
 * their meaning) and the rest of the galaxy is STARS times as far; out in the galaxy they are the galaxy's and every system is
 * drawn STARS times smaller. `at`: the sun's place as the visit took it (`goTo`'s), else where it is. Nothing happens with the
 * gear off: the ruler is the galaxy's and stays so.
 */
function syncRuler(state, at, want = rulerWanted(state)) {
    const g = (0, exports.starsOf)(state);
    const ruler = state.ruler;
    if (ruler.of === want && (want < 0 || ruler.g === g))
        return;
    if (ruler.of >= 0 && ruler.of < state.systems.length)
        rescaleAbout(state, rulerAt(state, ruler.of), 1 / ruler.g);
    if (want >= 0) {
        const sun = state.systems[want];
        const k3 = want * 3;
        ruler.ox = at === undefined ? (state.visit?.ox ?? 0) : at.x - sun.x - state.sb.off[k3];
        ruler.oy = at === undefined ? (state.visit?.oy ?? 0) : at.y - sun.y - state.sb.off[k3 + 1];
        ruler.oz = at === undefined ? (state.visit?.oz ?? 0) : at.z - sun.z - state.sb.off[k3 + 2];
        rescaleAbout(state, rulerAt(state, want), g);
    }
    ruler.of = want;
    ruler.g = want < 0 ? 1 : g;
    // What was seen a moment ago was in the other numbers: no streak across the change.
    state.lastX.fill(Number.NaN);
    state.dustX.fill(Number.NaN);
}
/**
 * G1: how much smaller than today a system is drawn in the camera's numbers: STARS in the galaxy's ruler (the gear on), 1 in a
 * system's (there every system keeps today's sizes, the others STARS times as far: `renderStars`). 1 with the gear off.
 */
const shrinkOf = (state) => (state.ruler.of < 0 ? (0, exports.starsOf)(state) : 1);
/** G1's galaxy camera (kept: nothing is made a frame). */
const GALAXY_CAMERA = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 1, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
/**
 * G1 THE STAR GULF (SCALE-STRETCH 17.2, 17.3): the camera the galaxy's own layers are drawn with. In a system's ruler the rest
 * of the galaxy is G times as far round the followed sun F; seeing it so from the camera is the very picture of seeing it as it
 * is from F + (camera - F) / G (a projection has no scale), so this camera is there, turned and with the lens of the real one.
 * Its depths are true galaxy distances, so every light and fade by distance reads the galaxy (rule 3). In the galaxy's ruler
 * (no visit, the gear off, outside OMEGA) it IS the real camera, the same object: every picture as before, dot for dot.
 */
function galaxyCamera(state) {
    const ruler = state.ruler;
    if (ruler.of < 0 || ruler.g === 1)
        return state.camera;
    const c = state.camera;
    const f = rulerAt(state, ruler.of);
    Object.assign(GALAXY_CAMERA, c);
    GALAXY_CAMERA.x = f.x + (c.x - f.x) / ruler.g;
    GALAXY_CAMERA.y = f.y + (c.y - f.y) / ruler.g;
    GALAXY_CAMERA.z = f.z + (c.z - f.z) / ruler.g;
    return GALAXY_CAMERA;
}
/**
 * G1: the camera in the galaxy's own numbers, whichever ruler it works in: a copy (into `out`, else a new one), for code
 * that measures it against the galaxy's places (suns, holes, the cosmos). The gear off or no system's ruler: the camera as it is.
 */
function galaxyCameraOf(state, out) {
    return Object.assign(out ?? {}, galaxyCamera(state));
}
/**
 * G1: put the camera at a place given in the galaxy's own numbers (with any turn or lens given beside it, as they are):
 * into the followed system's ruler when it works in one. The gear off or no system's ruler: set as given.
 */
function setGalaxyCamera(state, pose) {
    const c = state.camera;
    const [x, y, z] = [pose.x, pose.y, pose.z];
    Object.assign(c, pose);
    const ruler = state.ruler;
    if (ruler.of < 0 || ruler.g === 1)
        return;
    const f = rulerAt(state, ruler.of);
    c.x = f.x + (x - f.x) * ruler.g;
    c.y = f.y + (y - f.y) * ruler.g;
    c.z = f.z + (z - f.z) * ruler.g;
}
/** How many of its radii the camera is from the planet followed (Infinity: none followed). */
const followedAt = { x: 0, y: 0, z: 0 };
function followedRadii(state, size, camera = state.camera) {
    const visit = state.visit;
    if (visit === null || visit.planet < 0)
        return Infinity;
    const system = state.systems[visit.system];
    const planet = system?.planets[visit.planet];
    if (planet === undefined)
        return Infinity;
    (0, universe_1.placeOnOrbit)(planet, (0, state_1.simTime)(state), draw_lists_1.at);
    const off = state.sb.off;
    const k = visit.system * 3;
    const p = stretched(state, system, planet, system.x + off[k], system.y + off[k + 1], system.z + off[k + 2], draw_lists_1.at, exports.NO_MOON, followedAt);
    return Math.hypot(p.x - camera.x, p.y - camera.y, p.z - camera.z) / (planet.radius * size);
}
const poseOf = (camera) => ({ x: camera.x, y: camera.y, z: camera.z, yaw: camera.yaw, pitch: camera.pitch });
exports.poseOf = poseOf;
/** Slow at both ends. */
const ease = (k) => k * k * (3 - 2 * k);
exports.ease = ease;
/** An angle part of the way to another, the short way round. */
const turnToward = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
exports.turnToward = turnToward;
/** How far a visit's orbit tips up or down (its pitch, either way). */
exports.PITCH_MOST_ORBIT = 1.35;
const clampPitch = (pitch) => Math.max(-exports.PITCH_MOST_ORBIT, Math.min(exports.PITCH_MOST_ORBIT, pitch));
exports.clampPitch = clampPitch;
/** THE 7a SWEEP, B3: close up, the most the view's own pitch is asked for (under the ±1.5 clamp, clear of its Euler swing). */
exports.PITCH_MOST_CLOSE = 1.4;
/** How long the flight back to the drift's loop takes after WIDE, in seconds. */
exports.BACK_SECONDS = 2.2;
/** A system's middle as the camera sees it (where POWERS pushed it): in RUSH the repeat nearest the camera. */
function middleOf(state, k, rush, out) {
    const system = state.systems[k];
    const { camera, sb } = state;
    const x = system.x + sb.off[k * 3];
    const y = system.y + sb.off[k * 3 + 1];
    const z = system.z + sb.off[k * 3 + 2];
    out.x = rush ? camera.x + (0, state_1.wrap)(x - camera.x, state_1.REPEAT) : x;
    out.y = rush ? camera.y + (0, state_1.wrap)(y - camera.y, state_1.REPEAT_UP) : y;
    out.z = rush ? camera.z + (0, state_1.wrap)(z - camera.z, state_1.REPEAT) : z;
    return out;
}
exports.visitAt = { x: 0, y: 0, z: 0 };
exports.orbitAt = { x: 0, y: 0, z: 0 };
/** What the camera looks at in a visit: the sun, or the planet it follows, where it is now. */
function visitTarget(state, visit, out) {
    if (visit.spot !== undefined) {
        out.x = visit.spot.x;
        out.y = visit.spot.y;
        out.z = visit.spot.z;
        return out;
    }
    const system = state.systems[visit.system];
    const off = state.sb.off;
    out.x = system.x + off[visit.system * 3] + visit.ox;
    out.y = system.y + off[visit.system * 3 + 1] + visit.oy;
    out.z = system.z + off[visit.system * 3 + 2] + visit.oz;
    if (visit.heart !== undefined)
        seenAt(state, visit.heart.x, visit.heart.y, visit.heart.z, out);
    if (visit.planet >= 0) {
        const planet = system.planets[visit.planet];
        (0, universe_1.placeOnOrbit)(planet, (0, state_1.simTime)(state), exports.orbitAt);
        // (SECTION 24: at the full width, where the world will be when the camera gets there, whatever its system's gear is now. NEAR WAYS: rolled at, it is looked at where it is drawn.)
        stretched(state, system, planet, out.x, out.y, out.z, exports.orbitAt, exports.NO_MOON, out, visit.way === undefined);
    }
    return out;
}
exports.aimAt = { sx: 0, sy: 0, depth: 0 };
/**
 * Turns the camera (no roll) so a point shows exactly at a spot on the screen: the ray through the spot, f + a·right + b·up,
 * points at it. Its rise fixes the pitch (sin p + b·cos p, over the ray's length, is the point's rise); then the yaw turns
 * what is left round to it. A point too nearly straight up or down to reach gets as near as the pitch's ±1.5 allows.
 */
function aimExactly(camera, at, sx, sy, w, h) {
    const a = (sx - w / 2) / camera.focal;
    const b = -(sy - h / 2) / camera.focal;
    const [dx, dy, dz] = [at.x - camera.x, at.y - camera.y, at.z - camera.z];
    const away = Math.hypot(dx, dy, dz);
    if (away <= 0)
        return;
    const rise = ((dy / away) * Math.sqrt(1 + a * a + b * b)) / Math.sqrt(1 + b * b);
    const pitch = Math.max(-1.5, Math.min(1.5, Math.asin(Math.max(-1, Math.min(1, rise))) - Math.atan(b)));
    const yaw = Math.atan2(dx, dz) - Math.atan2(a, Math.cos(pitch) - b * Math.sin(pitch));
    // The same way round as before (the yaw is never wrapped elsewhere: a flight away turns from it).
    camera.yaw += Math.atan2(Math.sin(yaw - camera.yaw), Math.cos(yaw - camera.yaw));
    camera.pitch = pitch;
    (0, universe_1.aimCamera)(camera);
}
/** The camera's frame turned to look straight at a point: forward to it, right and up as near the camera's as can be. */
exports.face = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
function facingFrame(camera, x, y, z) {
    let [fx, fy, fz] = [x - camera.x, y - camera.y, z - camera.z];
    const fl = Math.hypot(fx, fy, fz) || 1;
    [fx, fy, fz] = [fx / fl, fy / fl, fz / fl];
    const rf = camera.rx * fx + camera.ry * fy + camera.rz * fz;
    let [rx, ry, rz] = [camera.rx - fx * rf, camera.ry - fy * rf, camera.rz - fz * rf];
    const rl = Math.hypot(rx, ry, rz) || 1;
    [rx, ry, rz] = [rx / rl, ry / rl, rz / rl];
    const uf = camera.ux * fx + camera.uy * fy + camera.uz * fz;
    const ur = camera.ux * rx + camera.uy * ry + camera.uz * rz;
    const [ux, uy, uz] = [camera.ux - fx * uf - rx * ur, camera.uy - fy * uf - ry * ur, camera.uz - fz * uf - rz * ur];
    const ul = Math.hypot(ux, uy, uz) || 1;
    Object.assign(exports.face, { rx, ry, rz, ux: ux / ul, uy: uy / ul, uz: uz / ul, fx, fy, fz });
}
/** Nearer than this (and behind) nothing is placed on the screen, even by `projectNear`. */
exports.NEAR_LEAST = 1e-3;
/**
 * As `project`, but also nearer than NEAR_PLANE: for the planet followed, which SKYLINE brings closer than that when it is a
 * small one (before, the smallest vanished at the nearest zoom). Only what is behind the camera, or at it, is left unplaced.
 */
function projectNear(camera, x, y, z, w, h, out) {
    (0, universe_1.project)(camera, x, y, z, w, h, out);
    if (out.depth >= universe_1.NEAR_PLANE || out.depth <= exports.NEAR_LEAST)
        return out;
    const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
    const scale = camera.focal / out.depth;
    out.sx = w / 2 + (dx * camera.rx + dy * camera.ry + dz * camera.rz) * scale;
    out.sy = h / 2 - (dx * camera.ux + dy * camera.uy + dz * camera.uz) * scale;
    return out;
}
/* ================================================================== POWERS: what a press does to the universe (step 4) */
/** In RUSH the cosmos repeats, and the sandbox has one copy of it: a place in the repeat the camera is in, brought to that copy. */
function toUniverse(state, at) {
    if (!state.rushing)
        return at;
    at.x = (0, state_1.wrap)(at.x, state_1.REPEAT);
    at.y = (0, state_1.wrap)(at.y, state_1.REPEAT_UP);
    at.z = (0, state_1.wrap)(at.z, state_1.REPEAT);
    return at;
}
/** Where something added is seen: in RUSH the repeat of it nearest the camera. */
function seenAt(state, x, y, z, out) {
    const { camera } = state;
    out.x = state.rushing ? camera.x + (0, state_1.wrap)(x - camera.x, state_1.REPEAT) : x;
    out.y = state.rushing ? camera.y + (0, state_1.wrap)(y - camera.y, state_1.REPEAT_UP) : y;
    out.z = state.rushing ? camera.z + (0, state_1.wrap)(z - camera.z, state_1.REPEAT) : z;
    return out;
}
/**
 * G1: a loose body is wholly a system's out to LOOSE_IN of its reaches (and 2) from its sun, a point of the galaxy's past
 * LOOSE_OUT (OMEGA's suns are only a few reaches apart in the galaxy's numbers); a system whose edge is LOOSE_SHARE reaches
 * further off than the nearest one's has no part of it. Shared evenly between two suns' edges, it is drawn between the two
 * systems as drawn, as the galaxy's point halfway between them is.
 */
const LOOSE_IN = 1.5;
exports.LOOSE_OUT = 2;
const LOOSE_SHARE = 0.5;
const looseAt = { x: 0, y: 0, z: 0 };
const looseOver = [];
/**
 * G1: a loose body's place (`at`, the galaxy's) into the frame, in place: a planet let loose from a system (`of`) with that
 * system, moved with its sun; anything else a point of the galaxy (`gearG` times as far from `rf`) pulled with each system it
 * is in or near, by any sun (so the ruler's switch never moves it): wholly within LOOSE_IN reaches, easing off to nothing at
 * LOOSE_OUT, shared out where two systems' edges meet (their suns are only a few reaches apart in the galaxy's numbers), so
 * that it never jumps as it goes from one to the gulf or the next.
 */
function freeInFrame(state, b, at, rf, gearG, rulerSun) {
    if (b.kind === powers_1.PLANET && b.of !== undefined) {
        if ((0, exports.sunIn)(state) !== 1)
            widenFree(state, b.of >> 4, b, at);
        shiftInFrame(state, at, b.of >> 4, rf, gearG, rulerSun);
        return;
    }
    const { systems, sb } = state;
    const [x, y, z] = [at.x, at.y, at.z];
    shiftInFrame(state, at, -1, rf, gearG, rulerSun);
    const [gx, gy, gz] = [at.x, at.y, at.z];
    let [wx, wy, wz, sum, least] = [0, 0, 0, 0, Infinity];
    for (let n = 0; n < systems.length; n += 1) {
        const s = systems[n];
        const c = n === rulerSun ? rulerAt(state, n) : null;
        const d = c !== null ? Math.hypot(x - c.x, y - c.y, z - c.z) : Math.hypot(x - s.x - sb.off[n * 3], y - s.y - sb.off[n * 3 + 1], z - s.z - sb.off[n * 3 + 2]);
        looseOver[n] = (0, loose_1.gone)(sb, n) ? Infinity : (d - 2) / Math.max(s.reach, 1e-6);
        least = Math.min(least, looseOver[n]);
    }
    for (let n = 0; n < systems.length; n += 1) {
        const u = (Math.max(looseOver[n], LOOSE_IN) - LOOSE_IN) / (exports.LOOSE_OUT - LOOSE_IN);
        const v = (looseOver[n] - least) / LOOSE_SHARE;
        if (u >= 1 || v >= 1)
            continue;
        const t = (1 - u * u * (3 - 2 * u)) * (1 - v * v * (3 - 2 * v));
        [looseAt.x, looseAt.y, looseAt.z] = [x, y, z];
        if ((0, exports.sunIn)(state) !== 1)
            widenFree(state, n, b, looseAt);
        shiftInFrame(state, looseAt, n, rf, gearG, rulerSun);
        [wx, wy, wz, sum] = [wx + t * (looseAt.x - gx), wy + t * (looseAt.y - gy), wz + t * (looseAt.z - gz), sum + t];
    }
    const by = sum > 1 ? 1 / sum : 1;
    [at.x, at.y, at.z] = [gx + wx * by, gy + wy * by, gz + wz * by];
}
/** G1: `at`, a point of system `j`'s (-1: a galaxy point), moved to where the frame draws it (its system `gearG` times as far round `rf`, at today's size). */
function shiftInFrame(state, at, j, rf, gearG, rulerSun) {
    const sb = state.sb;
    if (j >= 0 && j < state.systems.length) {
        if (j === rulerSun)
            return;
        const s = state.systems[j];
        at.x += (gearG - 1) * (s.x + sb.off[j * 3] - rf.x);
        at.y += (gearG - 1) * (s.y + sb.off[j * 3 + 1] - rf.y);
        at.z += (gearG - 1) * (s.z + sb.off[j * 3 + 2] - rf.z);
        return;
    }
    at.x = rf.x + (at.x - rf.x) * gearG;
    at.y = rf.y + (at.y - rf.y) * gearG;
    at.z = rf.z + (at.z - rf.z) * gearG;
}
/**
 * G1, THE ONE SHARED PROJECTION HELPER (coordinator-1218's rule 2): a point (x, y, z) of system `k`'s (-1: a point of the galaxy's
 * own), in the numbers it is drawn in for `state.camera`, into `out`: project it with `state.camera` and it lands where the
 * picture has it (its system at today's size, the galaxy STARS times as far), whichever ruler. Gear off, or `k` the ruler's
 * own system: as it is. A caller that projects a system's body itself (FATED's press, seen and rail) asks here first.
 */
function inFrameOf(state, x, y, z, k, out) {
    out.x = x;
    out.y = y;
    out.z = z;
    const rulerSun = state.ruler.of;
    const gearG = rulerSun >= 0 ? state.ruler.g : (0, exports.starsOf)(state);
    if (gearG === 1)
        return out;
    shiftInFrame(state, out, k, rulerSun >= 0 ? rulerAt(state, rulerSun) : state.camera, gearG, rulerSun);
    return out;
}
/**
 * OMEGA: how much farther out a planet's moons go round than their rails say. SIZE swells the planets (three times, as it
 * comes) and not the rails, so close to a planet its moons were half in its ground: out past where its ground takes over
 * (2.4 radii, CAMERA_FROM) for one you can land on, and clear of its disc for the rest. (`MOONS` off: where STARFIELDPLUS has them, for the checks, as `BURN` is.)
 */
exports.MOONS = { on: true };
const moonsOut = (planet, size) => (exports.MOONS.on ? 1 : 0) * Math.max(0, planet.radius * size * ((0, edits_1.isBanded)(planet) ? 1.6 : 2.6) - planet.radius * 2.2 - 0.35);
exports.moonsOut = moonsOut;
/**
 * Farther out than its rail (`out`) a moon goes round slower, as far things do: by how much. By the rail it was made with where fate shrinks
 * it: a sinking moon's shrinks a little each frame, and an hour of world time turned that into a whirl.
 */
const slowed = (moon, out) => (1 + out / (moon.railMade ?? moon.a)) ** -1.5;
exports.slowed = slowed;
