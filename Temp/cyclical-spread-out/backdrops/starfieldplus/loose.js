"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.holdingMass = exports.ADDED = exports.drawnByItsSystem = exports.canVisit = exports.farthest = exports.looseBody = exports.gone = void 0;
exports.moonsRound = moonsRound;
exports.dropLoose = dropLoose;
exports.ownSystems = ownSystems;
exports.settleLoose = settleLoose;
/* OMEGA, A SYSTEM OFF ITS RAILS, DRAWN AS ITSELF: its worlds keep their ground, air, clouds, rings and moons, and it can still be visited. (Which file for what: docs/omega-files.md.) */
/**
 * BODY EDITOR B6, feedback A (Luke, 2026-12-12: "when editing the mass of an object you loose track of it"; 2026-12-22: a world
 * edited ten times was a smooth ball under the word GALAXY). An edit that no rail fits sets its system loose (`edit-live.ts`'s
 * `take`): GONE to everything that moves or meets it, its sun, worlds and moons free bodies under real gravity. The picture
 * drew those as thrown balls and the visit ended.
 *
 * Now each such body carries its `part` (which body of which system it is), and after every step the system's own numbers are
 * written from them (`settleLoose`): its sun's place, size and heat, each world's and moon's place (`Orbit.loose`), size and the
 * ellipse it is on at this moment. So the very code that draws, visits, lights and lands on a system on its rails goes on doing
 * so, and nothing else in the picture has to know. `gone(sb, k)` is what the picture asks instead of `how === GONE`; whoever
 * moves things still asks `how`.
 *
 * It holds while its sun burns: a sun made a hole, gone dark or swallowed leaves the bodies to be drawn as free ones, as before.
 * A world that has lit or fallen in is drawn as the free body it is, and one swallowed is not drawn. The numbers it writes over are
 * kept, and put back the moment the system is no longer loose (RESET, a rewind, CLEAR). Nobody's bodies carry a `part` in
 * STARFIELDPLUS's own sky, so nothing here runs there.
 */
const edits_1 = require("./edits");
const powers_1 = require("./powers");
const state_1 = require("./state");
const layers_1 = require("./layers");
const railOf = (o) => ({ a: o.a, e: o.e, px: o.px, py: o.py, pz: o.pz, qx: o.qx, qy: o.qy, qz: o.qz, m0: o.m0, n: o.n });
const key = (p, m) => `${p}:${m}`;
/** Whether system `k` is not there to be drawn or visited: gone, and not a loose one drawn as itself. */
const gone = (sb, k) => sb.how[k] === powers_1.GONE && sb.loose?.has(k) !== true;
exports.gone = gone;
/** The free body that is world `p` (-1: the sun) or its moon `m` of loose system `k`, if that is drawn as itself. */
const looseBody = (sb, k, p, m = -1) => sb.loose?.get(k)?.parts.get(key(p, m));
exports.looseBody = looseBody;
/** How far out system `k` goes: `reach`, or as far as a world of it off its rails has gone. */
const farthest = (sb, k, reach) => Math.max(reach, sb.loose?.get(k)?.far ?? 0);
exports.farthest = farthest;
/** Whether what a visit is on (`planet`, -1 the sun) can still be visited: false once a loose world has lit, fallen in or been swallowed. */
const canVisit = (sb, k, planet) => !(0, exports.gone)(sb, k) && (sb.how[k] !== powers_1.GONE || planet < 0 || (0, exports.looseBody)(sb, k, planet)?.kind === powers_1.PLANET);
exports.canVisit = canVisit;
/** Whether free body `f` is drawn by its system, not as a free body. */
const drawnByItsSystem = (sb, f) => {
    if (f.part === undefined || sb.loose?.has(f.part.k) !== true)
        return false;
    // (Its first sun is; a second sun and an added moon have no place in the system's own list.)
    if (f.part.p < 0)
        return f.part.m < 0;
    if (f.kind !== powers_1.PLANET)
        return false;
    return f.part.m < exports.ADDED;
};
exports.drawnByItsSystem = drawnByItsSystem;
/** Moons an edit added are numbered from here: past any the universe makes. */
exports.ADDED = 1000;
/**
 * THE one count of moons (feedback C): how many go round world `p` of system `k`: the ones drawn and the data-only ones (a ringed
 * giant's), and off its rails the ones still with it. The card and the label under the pointer both read this many.
 */
function moonsRound(state, k, p) {
    const parts = state.sb.loose?.get(k)?.parts;
    if (parts !== undefined) {
        let n = 0;
        for (const f of parts.values())
            if (f.part !== undefined && f.part.p === p && f.part.m >= 0)
                n += 1;
        return n;
    }
    const drawn = state.systems[k]?.planets[p]?.moons.length ?? 0;
    let more = 0;
    for (const body of (0, layers_1.bodiesOf)(state.systems)[k]?.bodies ?? [])
        if (body.planet === p && body.moon >= 0 && !body.drawn && !body.madeByLife)
            more += 1;
    return drawn + more;
}
/**
 * The mass a world holds its own moons with (its size times four, at the weight it has), from what it weighs in the sky: R4's
 * planet weight (0.04 + 0.1 r) is far less, so that a world never outweighs its sun.
 */
const holdingMass = (f) => (f.m * 4 * f.r) / (0.04 + 0.1 * f.r);
exports.holdingMass = holdingMass;
/** The ellipse a body at `r` moving at `v` round a pull `mu` is on now, written on `to` (left as it was when it is leaving for good). */
function writeRail(to, r, v, mu, time) {
    const dist = Math.hypot(r.x, r.y, r.z);
    const vv = v.x * v.x + v.y * v.y + v.z * v.z;
    const energy = vv / 2 - mu / dist;
    if (!(dist > 0) || !(energy < 0))
        return;
    const [hx, hy, hz] = [r.y * v.z - r.z * v.y, r.z * v.x - r.x * v.z, r.x * v.y - r.y * v.x];
    const h = Math.hypot(hx, hy, hz);
    if (!(h > 0))
        return;
    const [ex, ey, ez] = [(v.y * hz - v.z * hy) / mu - r.x / dist, (v.z * hx - v.x * hz) / mu - r.y / dist, (v.x * hy - v.y * hx) / mu - r.z / dist];
    const e = Math.hypot(ex, ey, ez);
    if (!(e < 0.99))
        return;
    // (A round one has no nearest point to speak of: from where it is.)
    const [px, py, pz] = e > 1e-9 ? [ex / e, ey / e, ez / e] : [r.x / dist, r.y / dist, r.z / dist];
    const [qx, qy, qz] = [(hy * pz - hz * py) / h, (hz * px - hx * pz) / h, (hx * py - hy * px) / h];
    const a = -mu / (2 * energy);
    const [c, s] = [(px * r.x + py * r.y + pz * r.z) / dist, (qx * r.x + qy * r.y + qz * r.z) / dist];
    const big = Math.atan2(Math.sqrt(1 - e * e) * s, e + c);
    const n = Math.sqrt(mu / a ** 3);
    to.a = a;
    to.e = e;
    to.px = px;
    to.py = py;
    to.pz = pz;
    to.qx = qx;
    to.qy = qy;
    to.qz = qz;
    to.m0 = big - e * Math.sin(big) - n * time;
    to.n = n;
}
/** System `k` as it is on its rails, kept before anything of it is written over. */
function keep(state, k) {
    const system = state.systems[k];
    const list = (0, layers_1.bodiesOf)(state.systems)[k]?.bodies ?? [];
    (0, edits_1.keepMade)(state.systems, k);
    return {
        radius: system.radius,
        heat: system.heat,
        mass: system.mass,
        far: 0,
        worlds: system.planets.map((planet, p) => ({
            planet,
            rail: railOf(planet),
            radius: planet.radius,
            moons: [
                ...planet.moons.map((moon, m) => ({ moon, m, rail: railOf(moon), radius: moon.radius })),
                ...list.flatMap((b) => (b.planet === p && !b.drawn && b.orbit !== undefined ? [{ moon: b.orbit, m: b.moon, rail: railOf(b.orbit) }] : [])),
            ],
        })),
        parts: new Map(),
    };
}
/** Body `to` back on `rail` at its own size, no longer loose. */
function back(to, rail, radius) {
    Object.assign(to, rail);
    if ('radius' in to && radius !== undefined)
        to.radius = radius;
    delete to.loose;
    delete to.lost;
}
/** Loose system `k` no longer drawn from its bodies: its own numbers as they were. `place`: its sun back too (RESET; a rewind and CLEAR put that back themselves). */
function dropLoose(state, k, place = false) {
    if (place) {
        const first = looked.get(state.sb)?.get(k);
        if (first !== undefined)
            state.sb.off.set(first.off, k * 3);
        dropLooks(state, k);
    }
    const was = state.sb.loose?.get(k);
    if (was === undefined)
        return;
    const system = state.systems[k];
    [system.radius, system.heat, system.mass] = [was.radius, was.heat, was.mass];
    for (const w of was.worlds) {
        back(w.planet, w.rail, w.radius);
        for (const m of w.moons)
            back(m.moon, m.rail, m.radius);
    }
    state.sb.loose?.delete(k);
}
/** Per universe, each system set loose: where its sun was pushed to (`off`) and how its worlds looked on their rails (`back`), and the look each has had set since, as last written. Kept while it is GONE, whatever becomes of its sun. */
const looked = new WeakMap();
/** The looks set off the rails written on system `k`'s worlds, when they are not the ones written last (an edit, a rewind). */
function settleLooks(state, k, parts) {
    const all = looked.get(state.sb) ?? new Map();
    looked.set(state.sb, all);
    let one = all.get(k);
    if (one === undefined)
        all.set(k, (one = { off: state.sb.off.slice(k * 3, k * 3 + 3), back: (0, edits_1.looksNow)(state.systems, k), set: new Map() }));
    const { set } = one;
    const worlds = state.systems[k].planets.map((_, p) => parts.get(key(p, -1))?.look);
    if (worlds.every((look, p) => set.get(p) === look))
        return;
    one.back();
    worlds.forEach((look, p) => {
        set.set(p, look);
        if (look !== undefined)
            (0, edits_1.setLook)(state.systems, k, `s${k}p${p}`, look);
    });
}
/** The looks of a system on its rails again (or put there now, `k`): as they were before it was set loose. */
function dropLooks(state, k = -1) {
    const all = looked.get(state.sb);
    if (all === undefined)
        return;
    for (const [j, one] of all) {
        if (j !== k && state.sb.how[j] === powers_1.GONE)
            continue;
        one.back();
        all.delete(j);
    }
}
const sunAt = { x: 0, y: 0, z: 0 };
const found = new Map();
/** Per universe: the galaxy whose loose bodies its systems are written from. One galaxy opened afresh (a dive again, a scene loaded) shares its systems with the last. */
const written = new WeakMap();
/** Galaxy `state`'s systems its own: what another galaxy's loose bodies had written on them put back (it writes them again when it is stepped again). */
function ownSystems(state) {
    const other = written.get(state.systems);
    if (other === state)
        return;
    written.set(state.systems, state);
    if (other === undefined)
        return;
    for (const k of [...(other.sb.loose?.keys() ?? [])])
        dropLoose(other, k);
    for (const one of looked.get(other.sb)?.values() ?? []) {
        one.back();
        one.set.clear();
    }
}
/** Every system off its rails written from where its bodies are now: after each step, and as soon as one is set loose. */
function settleLoose(state) {
    ownSystems(state);
    const { sb, systems } = state;
    found.clear();
    for (const f of sb.free) {
        if (f.part === undefined || !f.alive || sb.how[f.part.k] !== powers_1.GONE || systems[f.part.k] === undefined)
            continue;
        let parts = found.get(f.part.k);
        if (parts === undefined)
            found.set(f.part.k, (parts = new Map()));
        parts.set(key(f.part.p, f.part.m), f);
    }
    for (const [k, parts] of found)
        if (parts.get(key(-1, -1))?.kind !== powers_1.SUN)
            found.delete(k);
    if (sb.loose !== undefined)
        for (const k of [...sb.loose.keys()])
            if (!found.has(k))
                dropLoose(state, k);
    dropLooks(state);
    if (found.size === 0)
        return;
    const time = (0, state_1.simTime)(state);
    sb.loose ?? (sb.loose = new Map());
    for (const [k, parts] of found) {
        let one = sb.loose.get(k);
        if (one === undefined)
            sb.loose.set(k, (one = keep(state, k)));
        one.parts = parts;
        settleLooks(state, k, parts);
        writeSystem(sb, systems[k], k, one, time);
    }
}
function writeSystem(sb, system, k, one, time) {
    const sun = one.parts.get(key(-1, -1));
    sb.off[k * 3] = sun.x - system.x;
    sb.off[k * 3 + 1] = sun.y - system.y;
    sb.off[k * 3 + 2] = sun.z - system.z;
    // (`sunRadiusOf` and `massOf` multiply what it had swallowed back in.)
    system.radius = sun.r / Math.cbrt(sb.grown[k]);
    system.mass = sun.m / sb.grown[k];
    system.heat = sun.heat;
    (0, powers_1.centreOf)(sb, system, k, sunAt);
    one.far = 0;
    one.worlds.forEach((w, p) => {
        const f = one.parts.get(key(p, -1));
        // (Lit or fallen in: a free body draws it. Swallowed: nothing does.)
        if (f === undefined || f.kind !== powers_1.PLANET) {
            back(w.planet, w.rail, w.radius);
            w.planet.lost = true;
            return;
        }
        delete w.planet.lost;
        place(w.planet, w.rail.a, f, sun, powers_1.G * sun.m, time);
        one.far = Math.max(one.far, Math.hypot(f.x - sun.x, f.y - sun.y, f.z - sun.z) * 1.05);
        const holds = powers_1.G * (0, exports.holdingMass)(f);
        w.moons.forEach((kept) => {
            const g = one.parts.get(key(p, kept.m));
            if (g === undefined || g.kind !== powers_1.PLANET) {
                back(kept.moon, kept.rail, kept.radius);
                kept.moon.lost = true;
                return;
            }
            delete kept.moon.lost;
            place(kept.moon, kept.rail.a, g, f, holds, time);
        });
    });
}
/** `to` where free body `f` is, seen from `round`, at its size, on the ellipse that makes. */
function place(to, a, f, round, mu, time) {
    const r = { x: f.x - round.x, y: f.y - round.y, z: f.z - round.z, a };
    to.loose = r;
    if ('radius' in to)
        to.radius = f.r;
    writeRail(to, r, { x: f.vx - round.vx, y: f.vy - round.vy, z: f.vz - round.vz }, mu, time);
}
