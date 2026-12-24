"use strict";
/**
 * STARFIELDPLUS's universe (SPEC-backgrounds.md, "STARFIELDPLUS", Luke 2026-11-29): star systems scattered through a
 * thick cloud, each a sun with planets on real orbits and moons round the bigger planets. Plain numbers: no browser, so the
 * checks run the same code the site does.
 *
 * Orbits are ON RAILS (Kepler): each planet keeps one fixed ellipse and its place is worked out from the time, never added
 * up step by step, so nothing drifts or decays however long the page is open, and it costs a few multiplications a body.
 * Real in the ways that show: a planet's year grows with its orbit's size to the power 1.5 and shrinks with its sun's mass,
 * and a planet on a stretched orbit hurries near its sun and dawdles far out.
 *
 * The whole universe comes from one seed, so it is the same universe on every visit and every machine: SYSTEMS shows the
 * first so many of the same list, rather than drawing a new sky.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NEAR_PLANE = exports.MOST_HOLES = exports.KEPLER = exports.UNIVERSE_SEED = exports.CLOUD_THICK = exports.CLOUD = exports.MOST_SYSTEMS = void 0;
exports.seeded = seeded;
exports.tipped = tipped;
exports.orbitOf = orbitOf;
exports.makeUniverse = makeUniverse;
exports.universeSteps = universeSteps;
exports.makeHoles = makeHoles;
exports.placeOnOrbit = placeOnOrbit;
exports.pointOnEllipse = pointOnEllipse;
exports.newCamera = newCamera;
exports.aimCamera = aimCamera;
exports.project = project;
/** A small fast random sequence from a seed (mulberry32): the same numbers every time for the same seed. */
function seeded(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/** Every system that can be shown; SYSTEMS picks how many of them, in order. */
exports.MOST_SYSTEMS = 320;
/** The cloud the systems sit in: as wide as this, and this thick. */
exports.CLOUD = 380;
exports.CLOUD_THICK = 110;
/** The seed of the one universe. */
exports.UNIVERSE_SEED = 1998;
/**
 * How fast orbits run: with a sun of mass 1.5, a planet 3 out goes round in about six seconds at TIME 1, one 22 out in
 * about two minutes.
 */
exports.KEPLER = 4.44;
const SYLLABLES = ['VEX', 'KOR', 'RA', 'TEL', 'MIR', 'OS', 'DAN', 'LUX', 'ZE', 'NAR', 'QUO', 'BEL', 'SA', 'IRI', 'TOV', 'EN', 'GAL', 'UM', 'PHO', 'RHE', 'CY', 'DRA', 'KEL', 'YU'];
function nameOf(random) {
    const word = (parts) => Array.from({ length: parts }, () => SYLLABLES[Math.floor(random() * SYLLABLES.length)]).join('');
    const first = word(1 + Math.floor(random() * 2));
    return random() < 0.55 ? `${first}-${1 + Math.floor(random() * 99)}` : `${first} ${word(2)}`;
}
/** A unit direction from a random point on a sphere. */
function direction(random) {
    const z = random() * 2 - 1;
    const turn = random() * Math.PI * 2;
    const r = Math.sqrt(1 - z * z);
    return { x: r * Math.cos(turn), y: r * Math.sin(turn), z };
}
/** Two unit directions at right angles to `normal`, turned by `angle` round it. */
function planeOf(normal, angle) {
    const helper = Math.abs(normal.y) < 0.9 ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 };
    // u = helper x normal, normalised; v = normal x u.
    let ux = helper.y * normal.z - helper.z * normal.y;
    let uy = helper.z * normal.x - helper.x * normal.z;
    let uz = helper.x * normal.y - helper.y * normal.x;
    const length = Math.hypot(ux, uy, uz) || 1;
    [ux, uy, uz] = [ux / length, uy / length, uz / length];
    const vx = normal.y * uz - normal.z * uy;
    const vy = normal.z * ux - normal.x * uz;
    const vz = normal.x * uy - normal.y * ux;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    return { p: { x: ux * c + vx * s, y: uy * c + vy * s, z: uz * c + vz * s }, q: { x: -ux * s + vx * c, y: -uy * s + vy * c, z: -uz * s + vz * c } };
}
/** A normal tipped a little (up to `by` radians) from another, for planets not quite in their system's plane. */
function tipped(normal, by, random) {
    const side = direction(random);
    const x = normal.x + side.x * by;
    const y = normal.y + side.y * by;
    const z = normal.z + side.z * by;
    const length = Math.hypot(x, y, z) || 1;
    return { x: x / length, y: y / length, z: z / length };
}
/** One body's rail round something of mass `mass` (also the DESCENT groundwork's extra moons, `./bodies.ts`). */
function orbitOf(a, e, normal, mass, random) {
    const { p, q } = planeOf(normal, random() * Math.PI * 2);
    return { a, e, px: p.x, py: p.y, pz: p.z, qx: q.x, qy: q.y, qz: q.z, m0: random() * Math.PI * 2, n: exports.KEPLER * Math.sqrt(mass / (a * a * a)) };
}
/** The one universe: every system there can be, in order, from the seed. */
function makeUniverse(seed = exports.UNIVERSE_SEED) {
    const steps = universeSteps(seed);
    for (;;) {
        const step = steps.next();
        if (step.done === true)
            return step.value;
    }
}
/** The same, a system at a time, for CYCLICAL OMEGA to make a galaxy over several frames (`cyclical/galaxies.ts`). */
function* universeSteps(seed = exports.UNIVERSE_SEED) {
    const random = seeded(seed);
    const systems = [];
    for (let s = 0; s < exports.MOST_SYSTEMS; s += 1) {
        const mass = 0.6 + random() ** 2 * 2.6;
        const heat = Math.min(1, Math.max(0, (mass - 0.6) / 2.6 + (random() - 0.5) * 0.35));
        const normal = direction(random);
        const count = 1 + Math.floor(random() * 6.99);
        const planets = [];
        let a = 2.6 + random() * 1.5 + mass * 0.6;
        for (let n = 0; n < count; n += 1) {
            const radius = 0.14 + random() ** 1.6 * (n > 1 ? 0.75 : 0.35);
            const e = random() ** 3 * 0.45;
            const planet = { ...orbitOf(a, e, tipped(normal, 0.09, random), mass, random), radius, tone: random(), ring: radius > 0.5 && random() < 0.45, moons: [] };
            const moons = radius > 0.32 ? Math.floor(random() * (radius > 0.6 ? 4 : 2.5)) : 0;
            for (let m = 0; m < moons; m += 1) {
                const ma = radius * 2.2 + 0.35 + m * (0.35 + random() * 0.3);
                planet.moons.push({ ...orbitOf(ma, 0, tipped(normal, 0.25, random), radius * 4, random), radius: 0.05 + random() * 0.07, tone: random() });
            }
            planets.push(planet);
            a = a * (1.3 + random() * 0.22) + planet.radius * 1.5;
            // A system stays within about 30 of its sun, so neighbours never overlap.
            if (a > 24)
                break;
        }
        const reachOf = () => planets[planets.length - 1].a * (1 + planets[planets.length - 1].e);
        let reach = reachOf();
        // A thick disc, a little denser toward the middle, systems packed close but never so close that two systems' orbits
        // overlap. Packed close on purpose: the middle of the screen is under the site window, so only systems near enough to
        // fill the sides of the view are seen.
        let x = 0;
        let y = 0;
        let z = 0;
        // The place with the most room of a few tried; where even that is tight, the outer planets go until the system fits.
        let room = -Infinity;
        for (let tries = 0; tries < 40 && room < reach + 6; tries += 1) {
            const r = exports.CLOUD * Math.sqrt(random()) * (0.2 + 0.8 * random() ** 0.25);
            const turn = random() * Math.PI * 2;
            const [cx, cz] = [r * Math.cos(turn), r * Math.sin(turn)];
            const cy = (random() - 0.5) * exports.CLOUD_THICK * (1 - (r / exports.CLOUD) * 0.4);
            let free = Infinity;
            for (const other of systems)
                free = Math.min(free, Math.hypot(other.x - cx, other.y - cy, other.z - cz) - other.reach);
            if (free > room)
                [room, x, y, z] = [free, cx, cy, cz];
        }
        while (planets.length > 1 && reach + 6 > room) {
            planets.pop();
            reach = reachOf();
        }
        systems.push({ name: nameOf(random), x, y, z, mass, radius: 0.55 + mass * 0.42, heat, planets, reach });
        yield;
    }
    return systems;
}
/** BLACK HOLES at 100 has this many; 50, half; 0, none. */
exports.MOST_HOLES = 12;
/**
 * The black holes between the systems, in order (BLACK HOLES shows the first so many). From a seed of their own, so the
 * systems, their planets and their places are exactly as before. Each in the widest gap of a few tried, well clear of every
 * system's reach (and of the other holes), so one never sits inside a system; most in the thick of the disc, where the systems
 * are, so you pass them.
 */
function makeHoles(systems, seed = exports.UNIVERSE_SEED + 7) {
    const random = seeded(seed);
    const holes = [];
    for (let n = 0; n < exports.MOST_HOLES; n += 1) {
        const r = 0.5 + random() * 0.9;
        let best = { x: 0, y: 0, z: 0, r };
        let room = -Infinity;
        for (let tries = 0; tries < 30; tries += 1) {
            const out = exports.CLOUD * Math.sqrt(random()) * (0.25 + 0.75 * random() ** 0.5);
            const turn = random() * Math.PI * 2;
            const [x, z] = [out * Math.cos(turn), out * Math.sin(turn)];
            const y = (random() - 0.5) * exports.CLOUD_THICK * 0.8;
            let free = Infinity;
            for (const s of systems)
                free = Math.min(free, Math.hypot(s.x - x, s.y - y, s.z - z) - s.reach);
            for (const h of holes)
                free = Math.min(free, Math.hypot(h.x - x, h.y - y, h.z - z) - 40);
            if (free > room)
                [room, best] = [free, { x, y, z, r }];
        }
        holes.push(best);
    }
    return holes;
}
/**
 * Where on its ellipse a body is at a time (Kepler's equation, E - e sin E = M, by Newton's method), relative to what it goes
 * round. Written into `out`.
 */
function placeOnOrbit(orbit, time, out) {
    if (orbit.loose !== undefined) {
        out.x = orbit.loose.x;
        out.y = orbit.loose.y;
        out.z = orbit.loose.z;
        return out;
    }
    // Kept within one turn either side of nothing: a page open for days still solves as exactly as at the start.
    const turn = Math.PI * 2;
    const m = (((orbit.m0 + orbit.n * time) % turn) + turn * 1.5) % turn - Math.PI;
    let x;
    let y;
    if (orbit.e === 0) {
        x = orbit.a * Math.cos(m);
        y = orbit.a * Math.sin(m);
    }
    else {
        // Newton's method from a start that always converges, until it stops changing (two or three passes for most orbits).
        let big = orbit.e > 0.8 ? (m < 0 ? -Math.PI : Math.PI) * 0.75 + m * 0.25 : m;
        for (let pass = 0; pass < 16; pass += 1) {
            const change = (big - orbit.e * Math.sin(big) - m) / (1 - orbit.e * Math.cos(big));
            big -= change;
            if (Math.abs(change) < 1e-12)
                break;
        }
        x = orbit.a * (Math.cos(big) - orbit.e);
        y = orbit.a * Math.sqrt(1 - orbit.e * orbit.e) * Math.sin(big);
    }
    out.x = orbit.px * x + orbit.qx * y;
    out.y = orbit.py * x + orbit.qy * y;
    out.z = orbit.pz * x + orbit.qz * y;
    return out;
}
/** A point on the ellipse by its angle from the centre's long axis (for drawing the orbit as dots), relative to what it goes round. */
function pointOnEllipse(orbit, angle, out) {
    const x = orbit.a * (Math.cos(angle) - orbit.e);
    const y = orbit.a * Math.sqrt(1 - orbit.e * orbit.e) * Math.sin(angle);
    out.x = orbit.px * x + orbit.qx * y;
    out.y = orbit.py * x + orbit.qy * y;
    out.z = orbit.pz * x + orbit.qz * y;
    return out;
}
function newCamera() {
    return { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, focal: 300, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
}
function aimCamera(camera) {
    const [cy, sy, cp, sp] = [Math.cos(camera.yaw), Math.sin(camera.yaw), Math.cos(camera.pitch), Math.sin(camera.pitch)];
    camera.fx = sy * cp;
    camera.fy = sp;
    camera.fz = cy * cp;
    camera.rx = cy;
    camera.ry = 0;
    camera.rz = -sy;
    // up = right x forward... chosen so a positive pitch looks up and screen-up is world-up when level.
    camera.ux = -sy * sp;
    camera.uy = cp;
    camera.uz = -cy * sp;
}
/** Nearer than this to the lens, nothing is drawn. */
exports.NEAR_PLANE = 0.4;
/** A point in the universe on the screen: cells across and down from the top left, and how far in front. Depth under NEAR_PLANE: behind. */
function project(camera, x, y, z, w, h, out) {
    const dx = x - camera.x;
    const dy = y - camera.y;
    const dz = z - camera.z;
    const depth = dx * camera.fx + dy * camera.fy + dz * camera.fz;
    out.depth = depth;
    if (depth < exports.NEAR_PLANE)
        return out;
    const scale = camera.focal / depth;
    out.sx = w / 2 + (dx * camera.rx + dy * camera.ry + dz * camera.rz) * scale;
    out.sy = h / 2 - (dx * camera.ux + dy * camera.uy + dz * camera.uz) * scale;
    return out;
}
