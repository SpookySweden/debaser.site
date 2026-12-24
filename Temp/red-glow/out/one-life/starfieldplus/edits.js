"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lookMass = exports.lookType = exports.skyAir = exports.LOOK = exports.isBanded = void 0;
exports.keepMade = keepMade;
exports.reaches = reaches;
exports.setLook = setLook;
exports.looksNow = looksNow;
exports.resetLook = resetLook;
const closeup_1 = require("./closeup");
const layers_1 = require("./layers");
const turns_1 = require("./turns");
/** Per universe, per system: everything a look edit changed, as made. */
const made = new WeakMap();
/** A world's air as an edit set it (the sky's own: from its size and tone). */
const airs = new WeakMap();
/** A world's TYPE as the card's word, when an edit set it (the body list has no ICE: a cold rock is ice). */
const typed = new WeakMap();
/** A world's mass as an edit set it (the card's own: made, it is the mass a world of its size holds its moons with). */
const masses = new WeakMap();
/** Whether a world was made a banded one (its size over 0.36), kept once its size or TYPE can be edited: more MASS must not take its ground. */
const bands = new WeakMap();
/** Whether the sky draws a world banded, as a gas giant, and not with ground: as it was made, or as its TYPE was set. */
const isBanded = (planet) => bands.get(planet) ?? planet.radius > 0.36;
exports.isBanded = isBanded;
/** Bumped by every look edit and every RESET of one: what keeps a number worked out from a look can tell it is stale. */
exports.LOOK = { version: 0 };
/** `target`'s `fields` kept as made, the first time each is about to change (a field kept already is not kept again). */
function keep(systems, k, target, fields) {
    let all = made.get(systems);
    if (all === undefined)
        made.set(systems, (all = new Map()));
    let list = all.get(k);
    if (list === undefined)
        all.set(k, (list = []));
    const record = target;
    const one = list.find((m) => m.target === target);
    if (one === undefined)
        list.push({ target, was: Object.fromEntries(fields.map((f) => [f, record[f]])) });
    else
        for (const f of fields)
            if (!(f in one.was))
                one.was[f] = record[f];
}
const BODY_FIELDS = ['radius', 'air', 'rings', 'kind', 'locked'];
const RAIL_FIELDS = ['a', 'e', 'px', 'py', 'pz', 'qx', 'qy', 'qz', 'm0', 'n'];
/** Rail `rail` written on `target` (a `Planet`, a `Moon` or a data-only moon's own `Orbit`), kept as made first. */
function setRail(systems, k, target, rail) {
    keep(systems, k, target, RAIL_FIELDS);
    for (const f of RAIL_FIELDS)
        target[f] = rail[f];
}
/** Everything of system `k` an edit can touch kept as made now, before `loose.ts` writes it from bodies off their rails (a thing kept already is not kept again). */
function keepMade(systems, k) {
    const list = (0, layers_1.bodiesOf)(systems)[k];
    keep(systems, k, systems[k], ['radius', 'heat', 'mass']);
    if (list?.suns[0] !== undefined)
        keep(systems, k, list.suns[0], ['radius', 'heat', 'mass']);
    for (const planet of systems[k].planets) {
        keep(systems, k, planet, [...RAIL_FIELDS, 'radius', 'ring']);
        if (!bands.has(planet))
            bands.set(planet, planet.radius > 0.36);
        for (const moon of planet.moons)
            keep(systems, k, moon, [...RAIL_FIELDS, 'radius']);
    }
    for (const body of list?.bodies ?? []) {
        keep(systems, k, body, [...BODY_FIELDS, 'starDistance']);
        if (body.orbit !== undefined)
            keep(systems, k, body.orbit, RAIL_FIELDS);
    }
}
const ID = /^s(\d+)(?:p(\d+)(?:m(\d+))?)?$/;
/** Whether `setLook` reaches body `id` of system `k` (not a twin's second sun, not an added body, a body that is there). */
function reaches(systems, k, id) {
    const system = systems[k];
    const list = (0, layers_1.bodiesOf)(systems)[k];
    const at = ID.exec(id);
    if (system === undefined || list === undefined || at === null || Number(at[1]) !== k)
        return false;
    if (at[2] === undefined)
        return true;
    const p = Number(at[2]);
    const m = at[3] === undefined ? -1 : Number(at[3]);
    return system.planets[p] !== undefined && list.bodies.some((b) => b.planet === p && b.moon === m);
}
/**
 * EDIT, live: body `id` of system `k` (`s17` its sun, `s17p2` a planet, `s17p2m0` a moon) set to `look` from now on, on its
 * rails. False when the id is not one an edit on the rails reaches (`reaches`): the caller sets it loose.
 */
function setLook(systems, k, id, look) {
    if (!reaches(systems, k, id))
        return false;
    const system = systems[k];
    const list = (0, layers_1.bodiesOf)(systems)[k];
    const at = ID.exec(id);
    exports.LOOK.version += 1;
    if (at[2] === undefined) {
        const sun = list.suns[0];
        keep(systems, k, system, ['radius', 'heat', 'mass']);
        if (sun !== undefined)
            keep(systems, k, sun, ['radius', 'heat', 'mass']);
        if (look.radius !== undefined)
            system.radius = look.radius;
        if (look.heat !== undefined)
            system.heat = look.heat;
        if (look.mass !== undefined)
            system.mass = look.mass;
        if (sun !== undefined)
            Object.assign(sun, { radius: system.radius, heat: system.heat, mass: system.mass });
        return true;
    }
    const p = Number(at[2]);
    const m = at[3] === undefined ? -1 : Number(at[3]);
    const planet = system.planets[p];
    const body = list.bodies.find((b) => b.planet === p && b.moon === m);
    keep(systems, k, body, BODY_FIELDS);
    if (m < 0) {
        if (!bands.has(planet))
            bands.set(planet, planet.radius > 0.36);
        if (look.kind !== undefined && look.kind !== 'anomaly')
            bands.set(planet, look.kind === 'gas');
        keep(systems, k, planet, ['radius', 'ring']);
        if (look.radius !== undefined)
            planet.radius = look.radius;
        if (look.rings !== undefined)
            planet.ring = look.rings;
        if (look.air !== undefined)
            airs.set(planet, look.air);
        if (look.rail !== undefined) {
            setRail(systems, k, planet, look.rail);
            // How far out from its sun it and its moons are (the body list's), as its new rail has it.
            for (const one of list.bodies) {
                if (one.planet !== p)
                    continue;
                keep(systems, k, one, ['starDistance']);
                one.starDistance = look.rail.a;
            }
        }
    }
    else {
        const moon = planet.moons[m];
        if (moon !== undefined) {
            keep(systems, k, moon, ['radius']);
            if (look.radius !== undefined)
                moon.radius = look.radius;
        }
        const rail = body.orbit ?? moon;
        if (look.rail !== undefined && rail !== undefined)
            setRail(systems, k, rail, look.rail);
    }
    if (look.radius !== undefined)
        body.radius = look.radius;
    if (look.air !== undefined)
        body.air = look.air;
    if (look.rings !== undefined)
        body.rings = look.rings;
    if (look.kind !== undefined)
        body.kind = look.kind;
    if (look.type !== undefined)
        typed.set(body, look.type);
    if (look.mass !== undefined)
        masses.set(body, look.mass);
    // SPIN and AXIS through TURNS (T5 folds in here), which keeps its own made values.
    if (m < 0 && (look.spin !== undefined || look.axis !== undefined))
        (0, turns_1.setTurning)(systems, k, p, look.spin ?? body.spin, look.axis ?? body.axis);
    else if (look.spin !== undefined || look.axis !== undefined)
        Object.assign(body, { spin: look.spin ?? body.spin, axis: look.axis ?? body.axis });
    return true;
}
/**
 * How every world of system `k` looks now (its air, ring, kind, TYPE, spin and axis), and the way to put that back: what is set
 * while the system is off its rails is written here too, and goes with a rewind to when it was on them.
 */
function looksNow(systems, k) {
    const worlds = systems[k].planets.map((planet) => ({ planet, ring: planet.ring, air: airs.get(planet), band: bands.get(planet) }));
    const all = ((0, layers_1.bodiesOf)(systems)[k]?.bodies ?? []).map((body) => ({ body, typed: typed.get(body), was: { kind: body.kind, air: body.air, rings: body.rings, spin: body.spin, axis: body.axis, locked: body.locked } }));
    const put = (map, at, value) => void (value === undefined ? map.delete(at) : map.set(at, value));
    return () => {
        for (const w of worlds) {
            w.planet.ring = w.ring;
            put(airs, w.planet, w.air);
            put(bands, w.planet, w.band);
        }
        for (const b of all) {
            Object.assign(b.body, b.was);
            put(typed, b.body, b.typed);
        }
        exports.LOOK.version += 1;
    };
}
/** EDIT's `[ RESET ]`: every edit on the rails of system `k` undone (looks, rails, masses), each thing as the universe made it. */
function resetLook(systems, k) {
    const list = made.get(systems)?.get(k);
    (0, turns_1.resetTurning)(systems, k);
    if (list === undefined)
        return;
    exports.LOOK.version += 1;
    for (const { target, was } of list) {
        Object.assign(target, was);
        airs.delete(target);
        bands.delete(target);
        typed.delete(target);
        masses.delete(target);
    }
    made.get(systems)?.delete(k);
}
/** The air the sky draws round a world: as an edit set it, else from its size and tone (`closeup.ts`'s `airOf`). */
const skyAir = (planet) => airs.get(planet) ?? (0, closeup_1.airOf)(!bands.has(planet) ? planet.radius : (0, exports.isBanded)(planet) ? Math.max(planet.radius, 0.3601) : Math.min(planet.radius, 0.36), planet.tone);
exports.skyAir = skyAir;
/** A world's TYPE as the card's word, when a look edit set it (undefined: as the body list has it). */
const lookType = (body) => typed.get(body);
exports.lookType = lookType;
/** A world's mass as an edit set it (undefined: as made, from its size). */
const lookMass = (body) => masses.get(body);
exports.lookMass = lookMass;
