"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roundSpeed = exports.ownStep = exports.pullOf = exports.sunRadiusOf = exports.massOf = exports.freeCap = exports.EDGE = exports.DWARF = exports.GONE = exports.WHOLE = exports.HOLE = exports.PLANET = exports.SUN = exports.MOST_SPARKS = exports.MOST_FREE_EVER = exports.MOST_FREE = exports.G = void 0;
exports.newSandbox = newSandbox;
exports.clearSandbox = clearSandbox;
exports.centreOf = centreOf;
exports.addFree = addFree;
exports.burst = burst;
exports.flash = flash;
exports.releasePlanets = releasePlanets;
exports.nova = nova;
exports.novaFree = novaFree;
exports.stepSandbox = stepSandbox;
exports.underScreen = underScreen;
const universe_1 = require("./universe");
/**
 * STARFIELDPLUS's sandbox (step 4; Luke, 2026-11-29: "the other interactions need to be massively reworked to be more fun
 * powerful and meaningfully interactive"): what you add to the universe and what you do to it. The seeded systems go on
 * their rails (`./universe.ts`) until something disturbs them: then a whole system (its sun, with its planets still going
 * round it) is pushed about by gravity, flung, merged into another, shattered, swallowed or blown apart. What you add (suns,
 * planets, black holes) and what is set loose (the planets of a sun that went nova) are free bodies, moved by real gravity
 * (the same strength the rails are made with), and collide: slow, they merge; fast, the smaller shatters into sparks.
 *
 * Nothing here is drawn: `./sim.ts` draws it. Every number is in the universe's own units and seconds.
 */
/** The strength of gravity: the rails' own (a planet's turn rate is KEPLER times the root of its sun's mass over a cubed). */
exports.G = universe_1.KEPLER * universe_1.KEPLER;
/** The most free bodies at once (the oldest goes first), sparks and flashes. */
exports.MOST_FREE = 160;
/** R4: the most free bodies a state may be given room for (`sb.mostFree`); what the drawing makes room for. */
exports.MOST_FREE_EVER = 2000;
exports.MOST_SPARKS = 2400;
const MOST_FLASHES = 24;
/** What a free body is. */
exports.SUN = 0;
exports.PLANET = 1;
exports.HOLE = 2;
/** How a system is: on its rails (or pushed about, still whole), gone (swallowed or merged away), or a dead sun after a nova. */
exports.WHOLE = 0;
exports.GONE = 1;
exports.DWARF = 2;
/** How far out a free body is lost, in a galaxy of THE universe's size. */
exports.EDGE = 1500;
/** R4: the free-body cap a sandbox holds to: its `mostFree`, whole, from 1 to MOST_FREE_EVER (Infinity: MOST_FREE_EVER; MOST_FREE when it is not a number). */
const freeCap = (sb) => typeof sb.mostFree === 'number' && !Number.isNaN(sb.mostFree) ? Math.min(exports.MOST_FREE_EVER, Math.max(1, Math.floor(sb.mostFree))) : exports.MOST_FREE;
exports.freeCap = freeCap;
function newSandbox(span = 1) {
    return {
        edge: exports.EDGE * span,
        off: new Float32Array(universe_1.MOST_SYSTEMS * 3),
        vel: new Float32Array(universe_1.MOST_SYSTEMS * 3),
        how: new Uint8Array(universe_1.MOST_SYSTEMS),
        grown: new Float32Array(universe_1.MOST_SYSTEMS).fill(1),
        pins: new Uint8Array(universe_1.MOST_SYSTEMS),
        pinTop: -1,
        moving: [],
        free: [],
        sparks: new Float32Array(exports.MOST_SPARKS * 8),
        sparkNext: 0,
        flashes: [],
        grab: null,
        well: null,
        touched: false,
        stepper: null,
        mostFree: exports.MOST_FREE,
    };
}
/** CLEAR: every system back on its rails, everything added gone. */
function clearSandbox(sb) {
    sb.off.fill(0);
    sb.vel.fill(0);
    sb.how.fill(exports.WHOLE);
    sb.grown.fill(1);
    sb.moving = [];
    sb.free = [];
    sb.sparks.fill(0);
    sb.flashes = [];
    sb.grab = null;
    sb.well = null;
    sb.touched = false;
}
/** A system's sun where it is now: its seeded place and its push. */
function centreOf(sb, system, k, out) {
    out.x = system.x + sb.off[k * 3];
    out.y = system.y + sb.off[k * 3 + 1];
    out.z = system.z + sb.off[k * 3 + 2];
    return out;
}
/** A sun's mass now (grown by what it swallowed; a dead sun keeps some). */
const massOf = (sb, system, k) => system.mass * sb.grown[k] * (sb.how[k] === exports.DWARF ? 0.6 : 1);
exports.massOf = massOf;
/** A sun's size now: grown with the cube root of its mass. */
const sunRadiusOf = (sb, system, k) => (sb.how[k] === exports.DWARF ? system.radius * 0.3 : system.radius * Math.cbrt(sb.grown[k]));
exports.sunRadiusOf = sunRadiusOf;
/** How strongly what you add pulls (GRAVITY): a quarter as hard at 0, about twice as hard at 100. */
const pullOf = (pull) => 0.25 + 1.75 * (pull / 100);
exports.pullOf = pullOf;
function setMoving(sb, k) {
    if (!sb.moving.includes(k))
        sb.moving.push(k);
}
/** A new free body; past the most, the oldest go (more than one when the cap was lowered since). */
function addFree(sb, kind, at, v, m, r, tone, heat) {
    const body = { kind, x: at.x, y: at.y, z: at.z, vx: v.x, vy: v.y, vz: v.z, m, r, tone, heat, lx: 0, ly: 1, lz: 0, alive: true, sx: Number.NaN, sy: Number.NaN, sr: 0 };
    body.id = sb.nextId = (sb.nextId ?? 1) + 1;
    sb.free.push(body);
    for (const cap = (0, exports.freeCap)(sb); sb.free.length > cap;)
        sb.free.splice(Math.max(0, sb.free.findIndex((b) => b.kind !== exports.HOLE)), 1);
    sb.touched = true;
    return body;
}
/** A spark, flying out from a place. */
function spark(sb, x, y, z, vx, vy, vz, life, tone) {
    const n = sb.sparkNext * 8;
    const s = sb.sparks;
    [s[n], s[n + 1], s[n + 2], s[n + 3], s[n + 4], s[n + 5], s[n + 6], s[n + 7]] = [x, y, z, vx, vy, vz, life, tone];
    sb.sparkNext = (sb.sparkNext + 1) % exports.MOST_SPARKS;
}
/** A burst of sparks in every direction (a shell, with some slower inside it), carried along at a speed. */
function burst(sb, at, carry, count, speed, tone, random) {
    for (let n = 0; n < count; n += 1) {
        const z = random() * 2 - 1;
        const turn = random() * Math.PI * 2;
        const r = Math.sqrt(1 - z * z);
        const v = speed * (0.35 + 0.65 * Math.sqrt(random()));
        spark(sb, at.x, at.y, at.z, carry.x + r * Math.cos(turn) * v, carry.y + z * v, carry.z + r * Math.sin(turn) * v, 1.2 + random() * 1.8, (tone + random() * 0.25) % 1);
    }
    sb.touched = true;
}
/** A flash: a ring that grows and fades. */
function flash(sb, at, size, heat) {
    sb.flashes.push({ x: at.x, y: at.y, z: at.z, age: 0, size, heat });
    if (sb.flashes.length > MOST_FLASHES)
        sb.flashes.shift();
    sb.touched = true;
}
const here = { x: 0, y: 0, z: 0 };
const there = { x: 0, y: 0, z: 0 };
const ahead = { x: 0, y: 0, z: 0 };
/**
 * A system's planets set loose: each goes on as a free body from where it was, at the speed it had on its orbit (plus the
 * system's own and a kick outward), so a sun gone nova or swallowed leaves its planets flying.
 */
function releasePlanets(sb, system, k, shown, t, kick) {
    centreOf(sb, system, k, here);
    const count = Math.min(shown, system.planets.length);
    for (let p = 0; p < count; p += 1) {
        const planet = system.planets[p];
        (0, universe_1.placeOnOrbit)(planet, t, there);
        (0, universe_1.placeOnOrbit)(planet, t + 0.01, ahead);
        const [ox, oy, oz] = [there.x, there.y, there.z];
        const out = Math.hypot(ox, oy, oz) || 1;
        const loose = addFree(sb, exports.PLANET, { x: here.x + ox, y: here.y + oy, z: here.z + oz }, {
            x: sb.vel[k * 3] + (ahead.x - ox) / 0.01 + (ox / out) * kick,
            y: sb.vel[k * 3 + 1] + (ahead.y - oy) / 0.01 + (oy / out) * kick,
            z: sb.vel[k * 3 + 2] + (ahead.z - oz) / 0.01 + (oz / out) * kick,
        }, 0.04 + planet.radius * 0.1, planet.radius, planet.tone, 0);
        loose.from = { k, p };
        loose.of = k * 16 + p;
    }
}
/** NOVA: the sun blows apart, its planets thrown out, a dead white sun left where it was. */
function nova(sb, system, k, shown, t, random) {
    if (sb.how[k] !== exports.WHOLE)
        return;
    releasePlanets(sb, system, k, shown, t, 7);
    centreOf(sb, system, k, here);
    burst(sb, here, { x: sb.vel[k * 3], y: sb.vel[k * 3 + 1], z: sb.vel[k * 3 + 2] }, 420, 26, system.heat * 0.4, random);
    flash(sb, here, system.reach * 1.6 + 6, system.heat);
    sb.how[k] = exports.DWARF;
}
/** A free sun blown apart. */
function novaFree(sb, body, random) {
    burst(sb, body, { x: body.vx, y: body.vy, z: body.vz }, 260, 20, body.heat * 0.4, random);
    flash(sb, body, 14, body.heat);
    body.alive = false;
}
/** A system gone: swallowed or merged away. What was on its rails is lost in sparks, or (merged) set loose. */
function lose(sb, system, k, shown, t, setLoose, random) {
    if (setLoose)
        releasePlanets(sb, system, k, shown, t, 1.5);
    centreOf(sb, system, k, here);
    burst(sb, here, { x: sb.vel[k * 3], y: sb.vel[k * 3 + 1], z: sb.vel[k * 3 + 2] }, setLoose ? 120 : 220, setLoose ? 8 : 14, system.heat * 0.4, random);
    flash(sb, here, setLoose ? system.radius * 6 : system.reach, system.heat);
    sb.how[k] = exports.GONE;
    sb.vel[k * 3] = sb.vel[k * 3 + 1] = sb.vel[k * 3 + 2] = 0;
}
const pullers = [];
/**
 * One step of the sandbox: `dt` of the universe's time (negative when it runs backwards), `count` the systems shown, `shown`
 * the planets each keeps, `pull` how strongly what you add pulls. A universe nobody has touched costs nothing; the one held
 * is moved by the hand, not by gravity. `fire` is the step the sparks and flashes go by, where it is not `dt` (SANDBOX's REAL
 * TIME: bodies creep, fire burns at its own pace).
 */
function stepSandbox(sb, systems, count, shown, t, dt, pull, random, fire = dt) {
    if (!sb.touched)
        return;
    const strength = (0, exports.pullOf)(pull);
    // Sparks and flashes age on the clock, whichever way time runs.
    const real = Math.abs(fire);
    const s = sb.sparks;
    for (let n = 0; n < exports.MOST_SPARKS; n += 1) {
        const i = n * 8;
        if (s[i + 6] <= 0)
            continue;
        s[i] += s[i + 3] * fire;
        s[i + 1] += s[i + 4] * fire;
        s[i + 2] += s[i + 5] * fire;
        s[i + 6] -= real;
    }
    for (const f of sb.flashes)
        f.age += real;
    sb.flashes = sb.flashes.filter((f) => f.age < 1.6);
    const SUBSTEPS = 2;
    const h = dt / SUBSTEPS;
    const move = sb.stepper ?? exports.ownStep;
    for (let step = 0; step < SUBSTEPS; step += 1) {
        move(sb, systems, count, h, strength);
        collide(sb, systems, count, shown, t, random);
    }
    if (sb.skipSunCrashes !== true)
        collideSystems(sb, systems, count, shown, t, random);
    // Gone far out of the universe: lost. The dead are cleared out, and one held that died is let go.
    const edge = sb.edge ?? exports.EDGE;
    for (const b of sb.free)
        if (Math.abs(b.x) > edge || Math.abs(b.y) > edge || Math.abs(b.z) > edge)
            b.alive = false;
    if (sb.free.some((b) => !b.alive))
        sb.free = sb.free.filter((b) => b.alive);
    if (sb.grab !== null && ((sb.grab.body !== null && !sb.grab.body.alive) || (sb.grab.what === 'system' && sb.how[sb.grab.index] === exports.GONE)))
        sb.grab = null;
}
/** STARFIELDPLUS's own substep (R4's default stepper): a free sun pulls nearby, a black hole and the well from anywhere. */
const ownStep = (sb, systems, count, h, strength) => {
    pullers.length = 0;
    for (const b of sb.free)
        if (b.alive && b.kind !== exports.PLANET)
            pullers.push({ x: b.x, y: b.y, z: b.z, m: b.m * (b.kind === exports.HOLE ? strength : 1) });
    if (sb.well !== null)
        pullers.push({ x: sb.well.x, y: sb.well.y, z: sb.well.z, m: 45 * strength });
    // Whole systems pulled about by what you added (a free sun only nearby; a black hole and the well from anywhere).
    if (pullers.length > 0) {
        for (let k = 0; k < count; k += 1) {
            if (sb.how[k] === exports.GONE || (sb.grab !== null && sb.grab.what === 'system' && sb.grab.index === k))
                continue;
            const system = systems[k];
            const cx = system.x + sb.off[k * 3];
            const cy = system.y + sb.off[k * 3 + 1];
            const cz = system.z + sb.off[k * 3 + 2];
            let moved = false;
            for (const p of pullers) {
                const dx = p.x - cx;
                const dy = p.y - cy;
                const dz = p.z - cz;
                const r2 = dx * dx + dy * dy + dz * dz + 1;
                if (p.m < 10 && r2 > 70 * 70)
                    continue;
                const a = (exports.G * p.m) / (r2 * Math.sqrt(r2));
                sb.vel[k * 3] += dx * a * h;
                sb.vel[k * 3 + 1] += dy * a * h;
                sb.vel[k * 3 + 2] += dz * a * h;
                moved = true;
            }
            if (moved)
                setMoving(sb, k);
        }
    }
    for (const k of sb.moving) {
        if (sb.grab !== null && sb.grab.what === 'system' && sb.grab.index === k)
            continue;
        sb.off[k * 3] += sb.vel[k * 3] * h;
        sb.off[k * 3 + 1] += sb.vel[k * 3 + 1] * h;
        sb.off[k * 3 + 2] += sb.vel[k * 3 + 2] * h;
    }
    // Free bodies: pulled by the suns of the systems near them and by what pulls.
    for (const b of sb.free) {
        if (!b.alive || (sb.grab !== null && sb.grab.body === b))
            continue;
        // Plain numbers in these loops, never little arrays: they run for every body against every sun, twice a step.
        let ax = 0;
        let ay = 0;
        let az = 0;
        let hardest = 0;
        for (let k = 0; k < count; k += 1) {
            if (sb.how[k] === exports.GONE)
                continue;
            const system = systems[k];
            const dx = system.x + sb.off[k * 3] - b.x;
            const dy = system.y + sb.off[k * 3 + 1] - b.y;
            const dz = system.z + sb.off[k * 3 + 2] - b.z;
            if (dx > 90 || dx < -90 || dz > 90 || dz < -90)
                continue;
            const r2 = dx * dx + dy * dy + dz * dz + 0.25;
            if (r2 > 90 * 90)
                continue;
            const d = Math.sqrt(r2);
            const a = (exports.G * (0, exports.massOf)(sb, system, k)) / (r2 * d);
            ax += dx * a;
            ay += dy * a;
            az += dz * a;
            if (a * d > hardest) {
                hardest = a * d;
                b.lx = dx / d;
                b.ly = dy / d;
                b.lz = dz / d;
            }
        }
        for (const p of pullers) {
            const dx = p.x - b.x;
            const dy = p.y - b.y;
            const dz = p.z - b.z;
            const r2 = dx * dx + dy * dy + dz * dz + 0.25;
            if (r2 < 0.3)
                continue;
            const a = (exports.G * p.m) / (r2 * Math.sqrt(r2));
            ax += dx * a;
            ay += dy * a;
            az += dz * a;
        }
        b.vx += ax * h;
        b.vy += ay * h;
        b.vz += az * h;
    }
    for (const b of sb.free) {
        if (!b.alive || (sb.grab !== null && sb.grab.body === b))
            continue;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.z += b.vz * h;
    }
};
exports.ownStep = ownStep;
/** Faster than this (units a second, one against the other) a collision shatters; slower, it merges. */
const SHATTER = 22;
/** CRASH MARKS (X1): the two that met, as the record keeps them (read before anything is changed); null when nobody is listening. */
const whoFree = (sb, b) => (sb.onCrash ? { kind: b.kind, m: b.m, body: b, system: -1, planet: -1 } : null);
const whoSun = (sb, systems, k) => (sb.onCrash ? { kind: exports.SUN, m: (0, exports.massOf)(sb, systems[k], k), body: null, system: k, planet: -1 } : null);
/** Told to `sb.onCrash`: where, who, how fast, what came of it, and the free bodies it made (those numbered above `since`). */
function told(sb, t, at, a, b, fast, outcome, since) {
    if (!sb.onCrash || a === null || b === null)
        return;
    sb.onCrash({ t, x: at.x, y: at.y, z: at.z, a, b, fast, outcome, lumps: sb.free.filter((f) => (f.id ?? 0) > since) });
}
function collide(sb, systems, count, shown, t, random) {
    // A free body against the suns.
    for (const b of sb.free) {
        if (!b.alive)
            continue;
        for (let k = 0; k < count && b.alive; k += 1) {
            if (sb.how[k] === exports.GONE)
                continue;
            const system = systems[k];
            const dx = system.x + sb.off[k * 3] - b.x;
            const dy = system.y + sb.off[k * 3 + 1] - b.y;
            const dz = system.z + sb.off[k * 3 + 2] - b.z;
            if (dx > 20 || dx < -20 || dz > 20 || dz < -20 || dy > 20 || dy < -20)
                continue;
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
            const sunR = (0, exports.sunRadiusOf)(sb, system, k);
            if (b.kind === exports.HOLE) {
                // A black hole swallows a whole system that comes within its reach.
                if (d > b.r * 2.2 + sunR)
                    continue;
                const [wh, ws] = [whoFree(sb, b), whoSun(sb, systems, k)];
                b.m += (0, exports.massOf)(sb, system, k) * 0.5;
                b.r = Math.min(4, b.r * 1.06);
                lose(sb, system, k, shown, t, false, random);
                told(sb, t, b, wh, ws, true, 'swallowed', Infinity);
                continue;
            }
            if (d > sunR + b.r)
                continue;
            const fast = Math.hypot(b.vx - sb.vel[k * 3], b.vy - sb.vel[k * 3 + 1], b.vz - sb.vel[k * 3 + 2]) > SHATTER;
            const [wb, wk, since] = [whoFree(sb, b), whoSun(sb, systems, k), sb.nextId ?? 1];
            if (b.kind === exports.SUN && fast) {
                // A sun thrown into a sun: both blow.
                nova(sb, system, k, shown, t, random);
                novaFree(sb, b, random);
                told(sb, t, b, wk, wb, true, 'blown', since);
            }
            else {
                // Swallowed by the sun: it grows a little, with a flash.
                sb.grown[k] += b.m / Math.max(0.3, system.mass);
                burst(sb, b, { x: sb.vel[k * 3], y: sb.vel[k * 3 + 1], z: sb.vel[k * 3 + 2] }, b.kind === exports.SUN ? 160 : 30, b.kind === exports.SUN ? 12 : 6, b.tone, random);
                flash(sb, b, b.kind === exports.SUN ? 10 : 3, system.heat);
                b.alive = false;
                told(sb, t, b, wk, wb, fast, 'swallowed', since);
            }
        }
    }
    // Free bodies against each other.
    const free = sb.free;
    // Only the bodies here as it starts (C7: a hook may add some, and at the cap that lets the oldest go).
    const met = free.length;
    for (let i = 0; i < met && i < free.length; i += 1) {
        const a = free[i];
        if (!a.alive)
            continue;
        let handled = false;
        for (let j = i + 1; j < met && j < free.length; j += 1) {
            const b = free[j];
            if (!b.alive)
                continue;
            // One whose crash the hook took, and that died of it, meets nothing more (its mass has gone into what it left).
            if (handled && !a.alive)
                break;
            const reach = a.kind === exports.HOLE || b.kind === exports.HOLE ? Math.max(a.kind === exports.HOLE ? a.r * 2.2 : 0, b.kind === exports.HOLE ? b.r * 2.2 : 0) + Math.min(a.r, b.r) : a.r + b.r;
            // R5 (CYCLICAL's ask): farther than the reach along any one axis is farther than it altogether (the distance is never
            // less than its biggest part), so the pair is passed over before the square root; the same pairs meet as before.
            const dx = a.x - b.x;
            const dy = a.y - b.y;
            const dz = a.z - b.z;
            if (dx > reach || dx < -reach || dy > reach || dy < -reach || dz > reach || dz < -reach)
                continue;
            const d = Math.hypot(dx, dy, dz);
            if (d > reach)
                continue;
            if (a.kind === exports.HOLE || b.kind === exports.HOLE) {
                const [hole, food] = a.kind === exports.HOLE && (b.kind !== exports.HOLE || a.m >= b.m) ? [a, b] : [b, a];
                const [wh, wf] = [whoFree(sb, hole), whoFree(sb, food)];
                hole.m += food.m;
                burst(sb, food, { x: hole.vx, y: hole.vy, z: hole.vz }, 40, 5, food.tone, random);
                food.alive = false;
                told(sb, t, food, wh, wf, Math.hypot(a.vx - b.vx, a.vy - b.vy, a.vz - b.vz) > SHATTER, 'swallowed', Infinity);
                continue;
            }
            const fast = Math.hypot(a.vx - b.vx, a.vy - b.vy, a.vz - b.vz) > SHATTER;
            const [big, small] = a.m >= b.m ? [a, b] : [b, a];
            const [wg, wl, since] = [whoFree(sb, big), whoFree(sb, small), sb.nextId ?? 1];
            if (sb.crash && a.alive && sb.crash(sb, big, small, fast)) {
                handled = true;
                told(sb, t, small, wg, wl, fast, 'shattered', since);
                continue;
            }
            if (fast) {
                // The smaller shatters; the bigger goes on.
                burst(sb, small, { x: small.vx, y: small.vy, z: small.vz }, small.kind === exports.SUN ? 220 : 70, 14, small.tone, random);
                flash(sb, small, small.r * 5 + 2, small.heat);
                small.alive = false;
                told(sb, t, small, wg, wl, true, 'shattered', since);
            }
            else {
                // They merge: the momentum kept, the mass added, the size by volume.
                const m = big.m + small.m;
                big.vx = (big.vx * big.m + small.vx * small.m) / m;
                big.vy = (big.vy * big.m + small.vy * small.m) / m;
                big.vz = (big.vz * big.m + small.vz * small.m) / m;
                big.m = m;
                big.r = Math.cbrt(big.r ** 3 + small.r ** 3);
                burst(sb, small, { x: big.vx, y: big.vy, z: big.vz }, 24, 4, small.tone, random);
                small.alive = false;
                told(sb, t, small, wg, wl, false, 'merged', since);
            }
        }
    }
}
/** Where every sun is now, worked out once a step for the test of system against system. */
const centres = new Float64Array(universe_1.MOST_SYSTEMS * 3);
/**
 * A moving system against the others (once a step: systems move slowly enough): slow, the bigger takes the smaller in (its
 * planets set loose round the bigger sun); fast, the smaller blows apart.
 */
function collideSystems(sb, systems, count, shown, t, random) {
    if (sb.moving.length === 0)
        return;
    for (let k = 0; k < count; k += 1) {
        centres[k * 3] = systems[k].x + sb.off[k * 3];
        centres[k * 3 + 1] = systems[k].y + sb.off[k * 3 + 1];
        centres[k * 3 + 2] = systems[k].z + sb.off[k * 3 + 2];
    }
    for (const k of sb.moving) {
        if (sb.how[k] === exports.GONE || k >= count)
            continue;
        const one = systems[k];
        const cx = centres[k * 3];
        const cy = centres[k * 3 + 1];
        const cz = centres[k * 3 + 2];
        for (let j = 0; j < count; j += 1) {
            const dx = centres[j * 3] - cx;
            if (dx > 20 || dx < -20)
                continue;
            const dz = centres[j * 3 + 2] - cz;
            if (dz > 20 || dz < -20)
                continue;
            if (j === k || sb.how[j] === exports.GONE || sb.how[k] === exports.GONE)
                continue;
            const other = systems[j];
            const dy = centres[j * 3 + 1] - cy;
            const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
            if (d > ((0, exports.sunRadiusOf)(sb, one, k) + (0, exports.sunRadiusOf)(sb, other, j)) * 1.4)
                continue;
            const fast = Math.hypot(sb.vel[k * 3] - sb.vel[j * 3], sb.vel[k * 3 + 1] - sb.vel[j * 3 + 1], sb.vel[k * 3 + 2] - sb.vel[j * 3 + 2]) > SHATTER;
            const [bigK, smallK] = (0, exports.massOf)(sb, one, k) >= (0, exports.massOf)(sb, other, j) ? [k, j] : [j, k];
            const [big, small] = [systems[bigK], systems[smallK]];
            const [wbig, wsmall, since] = [whoSun(sb, systems, bigK), whoSun(sb, systems, smallK), sb.nextId ?? 1];
            const where = { x: centres[smallK * 3], y: centres[smallK * 3 + 1], z: centres[smallK * 3 + 2] };
            if (fast) {
                nova(sb, small, smallK, shown, t, random);
                sb.how[smallK] = exports.GONE;
                told(sb, t, where, wbig, wsmall, true, 'blown', since);
            }
            else {
                const [mb, ms] = [(0, exports.massOf)(sb, big, bigK), (0, exports.massOf)(sb, small, smallK)];
                for (let c = 0; c < 3; c += 1)
                    sb.vel[bigK * 3 + c] = (sb.vel[bigK * 3 + c] * mb + sb.vel[smallK * 3 + c] * ms) / (mb + ms);
                sb.grown[bigK] += ms / big.mass;
                setMoving(sb, bigK);
                lose(sb, small, smallK, shown, t, true, random);
                told(sb, t, where, wbig, wsmall, false, 'merged', since);
            }
        }
    }
    if (sb.moving.some((k) => sb.how[k] === exports.GONE))
        sb.moving = sb.moving.filter((k) => sb.how[k] !== exports.GONE);
}
/** A world place `depth` in front of the camera, under a spot on the screen (in dots). */
function underScreen(camera, w, h, x, y, depth, out) {
    const [sx, sy] = [(x - w / 2) / camera.focal, -(y - h / 2) / camera.focal];
    out.x = camera.x + depth * (camera.fx + sx * camera.rx + sy * camera.ux);
    out.y = camera.y + depth * (camera.fy + sx * camera.ry + sy * camera.uy);
    out.z = camera.z + depth * (camera.fz + sx * camera.rz + sy * camera.uz);
    return out;
}
/** The speed of a round orbit `r` out from a mass. */
const roundSpeed = (m, r) => Math.sqrt((exports.G * m) / Math.max(0.3, r));
exports.roundSpeed = roundSpeed;
