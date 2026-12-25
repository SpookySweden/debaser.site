"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.bodiesOut = bodiesOut;
exports.galaxyOut = galaxyOut;
exports.readSky = readSky;
exports.putBack = putBack;
const fate_1 = require("./fate");
const sun_now_1 = require("../starfieldplus/sun-now");
const layout_1 = require("./layout");
const powers_1 = require("../starfieldplus/powers");
const universe_1 = require("../starfieldplus/universe");
const moon_links_1 = require("./moon-links");
const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
const isPlain = (o) => typeof o === 'object' && o !== null && !Array.isArray(o);
const whole = (n, least, below) => isNum(n) && Number.isInteger(n) && n >= least && n < below;
/** BODY EDITOR B6: a body of a system off its rails is saved with which it is (`Free.part`), in one number: this many moons a world at most. */
const MOONS = 4096;
/** What was added, as it stands (the dead, and anything with no place, left out), and where `find` is among it (-1: not there). */
function bodiesOut(sb, find = null) {
    const bodies = [];
    const index = new Map();
    let at = -1;
    for (const f of sb.free) {
        if (!f.alive)
            continue;
        const body = { kind: f.kind, x: f.x, y: f.y, z: f.z, vx: f.vx, vy: f.vy, vz: f.vz, m: f.m, r: f.r, tone: f.tone, heat: f.heat, ...(f.of === undefined ? {} : { tag: f.of }), ...(f.part === undefined ? {} : { part: (f.part.k * 16 + f.part.p + 1) * MOONS + f.part.m + 1 }) };
        if (!Object.values(body).every(isNum))
            continue;
        if (f === find)
            at = bodies.length;
        bodies.push(body);
        index.set(f, bodies.length - 1);
    }
    // MOON HOLD: a held moon keeps its planet (`moonOf`, its place in this list) and its system (`held`, on each body of it).
    const moons = (0, moon_links_1.heldMoons)(sb);
    if (moons !== undefined) {
        for (const f of moons) {
            const link = (0, moon_links_1.moonLinkOf)(f);
            const i = index.get(f);
            const planet = link === undefined ? undefined : index.get(link.planet);
            if (link === undefined || i === undefined || planet === undefined)
                continue;
            bodies[i].moonOf = planet;
            for (const g of link.system) {
                const j = index.get(g);
                if (j !== undefined)
                    bodies[j].held = link.k;
            }
        }
    }
    return { bodies, at };
}
/** The galaxy read out (`SavedGalaxy`). */
function galaxyOut(galaxy, dot, place, hold) {
    const sb = galaxy.sb;
    const systems = [];
    for (let k = 0; k < galaxy.systems.length; k += 1) {
        // A sun its age made a dwarf is the age's, made again with it.
        const how = (sb.how[k] === powers_1.DWARF || sun_now_1.SUNS_LIVE.on) && galaxy.agedDwarf[k] === 1 ? powers_1.WHOLE : sb.how[k]; // (Ended by itself: whoever opens the scene finds it as its hour has it.)
        const row = [k, sb.off[k * 3], sb.off[k * 3 + 1], sb.off[k * 3 + 2], sb.vel[k * 3], sb.vel[k * 3 + 1], sb.vel[k * 3 + 2], how, sb.grown[k]];
        if (row.every(isNum) && (how !== powers_1.WHOLE || sb.grown[k] !== 1 || row.slice(1, 7).some((v) => v !== 0)))
            systems.push(row);
    }
    const visit = galaxy.visit;
    return {
        t: galaxy.simRate === undefined ? galaxy.t : galaxy.simT,
        day: galaxy.clock - galaxy.heldClock,
        along: galaxy.along,
        dot,
        place: place === null ? null : { stage: place.stage, age: place.age, years: place.years },
        visit: visit === null ? null : { system: visit.system, planet: visit.planet, yaw: visit.yaw, pitch: visit.pitch, zoom: visit.heart?.truly === undefined ? visit.zoom : 1 }, // (THE HOLE IS FAR: a scene opens beside the sun, as it did; the hole's own zoom says nothing there.)
        hold,
        systems,
        moving: sb.moving.slice(),
        layout: layout_1.LAYOUT_VERSION,
    };
}
/** Plain numbers under these names, or null. */
function numbers(raw, keys) {
    if (!isPlain(raw))
        return null;
    const out = {};
    for (const key of keys) {
        const n = raw[key];
        if (!isNum(n))
            return null;
        out[key] = n;
    }
    return out;
}
function readGalaxy(raw) {
    if (!isPlain(raw) || !isNum(raw.t))
        return null;
    const p = raw.place;
    const place = isPlain(p) && isNum(p.age) && isNum(p.years) && fate_1.STAGES.includes(p.stage) ? { stage: p.stage, age: p.age, years: p.years } : null;
    const visit = numbers(raw.visit, ['system', 'planet', 'yaw', 'pitch', 'zoom']);
    const hold = numbers(raw.hold, ['body', 'dx', 'dy', 'dz', 'yaw', 'pitch']);
    return {
        t: raw.t,
        ...(isNum(raw.day) ? { day: raw.day } : {}),
        along: isNum(raw.along) ? raw.along : 0,
        dot: whole(raw.dot, 0, Infinity) ? raw.dot : -1,
        place,
        visit: visit !== null && whole(visit.system, 0, Infinity) && whole(visit.planet, -1, Infinity) && visit.zoom > 0 ? visit : null,
        hold: hold !== null && whole(hold.body, 0, powers_1.MOST_FREE_EVER) ? hold : null,
        systems: Array.isArray(raw.systems) ? raw.systems.filter((row) => Array.isArray(row) && row.length === 9 && row.every(isNum)) : [],
        moving: Array.isArray(raw.moving) ? raw.moving.filter(isNum) : [],
        layout: whole(raw.layout, 1, Infinity) ? raw.layout : 1,
    };
}
/** A saved sky read back (it came out of this browser's storage): what is not one reads as empty. */
function readSky(raw) {
    if (!isPlain(raw))
        return { web: null, galaxy: null };
    const web = numbers(raw.web, ['x', 'y', 'z']);
    return { web: web !== null && web.z > 0 ? web : null, galaxy: readGalaxy(raw.galaxy) };
}
function readBody(raw) {
    if (!isPlain(raw))
        return null;
    const b = numbers(raw, ['kind', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'm', 'r']);
    if (b === null || !whole(b.kind, 0, powers_1.HOLE + 1) || b.m <= 0 || b.r <= 0)
        return null;
    return { ...b, tone: isNum(raw.tone) ? raw.tone : 0, heat: isNum(raw.heat) ? raw.heat : 0, ...(whole(raw.tag, 0, universe_1.MOST_SYSTEMS * 16) ? { of: raw.tag } : {}), ...(whole(raw.part, 0, universe_1.MOST_SYSTEMS * 16 * MOONS) ? { part: { k: Math.floor(raw.part / MOONS / 16), p: (Math.floor(raw.part / MOONS) % 16) - 1, m: (raw.part % MOONS) - 1 } } : {}), lx: 0, ly: 1, lz: 0, alive: true, sx: Number.NaN, sy: Number.NaN, sr: 0 };
}
/**
 * What was saved put into a galaxy just made: its time, its systems, what was added (the room grows to hold it all). The
 * body the camera is held on is answered, when there is one.
 */
function putBack(galaxy, saved, bodies) {
    const sb = galaxy.sb;
    const count = galaxy.systems.length;
    galaxy.t = saved.t;
    galaxy.simT = saved.t;
    // (ONE WORLD CLOCK: its days and weather with it; one saved before had none of its own, and takes its orbits'.)
    galaxy.heldT = 0 - saved.t;
    galaxy.heldAir = 0 - saved.t;
    galaxy.heldClock = galaxy.clock - (saved.day ?? saved.t);
    galaxy.along = saved.along;
    for (const row of saved.systems) {
        const k = row[0];
        if (!whole(k, 0, count) || !whole(row[7], powers_1.WHOLE, powers_1.DWARF + 1) || !(row[8] > 0))
            continue;
        for (let d = 0; d < 3; d += 1) {
            sb.off[k * 3 + d] = row[1 + d];
            sb.vel[k * 3 + d] = row[4 + d];
        }
        if (row[7] !== powers_1.WHOLE) {
            sb.how[k] = row[7];
            galaxy.agedDwarf[k] = 0;
        }
        sb.grown[k] = row[8];
    }
    sb.moving = saved.moving.filter((k, i) => whole(k, 0, count) && saved.moving.indexOf(k) === i);
    // Bodies added stood among suns in other places if the layout has moved them since: let go, cleanly (the suns pushed or
    // blown up are kept by their number, so they are still right; the camera held on a body goes with the bodies).
    const stranded = saved.layout !== layout_1.LAYOUT_VERSION;
    const raws = !stranded && Array.isArray(bodies) ? bodies.slice(0, powers_1.MOST_FREE_EVER) : [];
    const list = raws.map(readBody);
    sb.free = list.filter((body) => body !== null);
    // MOON HOLD: the moons saved held by their planet are held again (`moonOf` the planet's place, `held` the system).
    raws.forEach((raw, i) => {
        const moon = list[i];
        if (moon === null || !isPlain(raw) || !whole(raw.moonOf, 0, list.length) || !whole(raw.held, 0, count))
            return;
        const planet = list[raw.moonOf];
        if (planet === null || planet === moon)
            return;
        const system = list.filter((f, j) => f !== null && isPlain(raws[j]) && raws[j].held === raw.held);
        (0, moon_links_1.linkMoon)(sb, moon, { planet, system, k: raw.held });
    });
    sb.mostFree = Math.max(sb.mostFree, sb.free.length);
    sb.touched = sb.free.length > 0 || saved.systems.length > 0;
    return saved.hold === null ? null : (list[saved.hold.body] ?? null);
}
