"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.crowdKeep = exports.CROWD_OF = exports.newCrowd = void 0;
exports.crowdTie = crowdTie;
exports.crowdBefore = crowdBefore;
exports.crowdSub = crowdSub;
exports.crowdCrash = crowdCrash;
exports.crowdGrains = crowdGrains;
exports.crowdAfter = crowdAfter;
exports.crowdBack = crowdBack;
exports.crowdDots = crowdDots;
const powers_1 = require("../../starfieldplus/powers");
const sim_1 = require("../../starfieldplus/sim");
const stretch_1 = require("../../starfieldplus/stretch");
const universe_1 = require("../../starfieldplus/universe");
const debris_1 = require("../debris");
const light_1 = require("./light");
const paths_1 = require("./paths");
const seed_1 = require("./seed");
const types_1 = require("./types");
const wave_1 = require("./wave");
const wreckage_1 = require("./wreckage");
/**
 * CROWD's hook-up (OMEGA-STRUCTURE CROWD.md, C8; Luke, 2026-12-11: "I'm sure we can accommodate for a fuller universe
 * considering this"): every system of an OMEGA galaxy near enough to see has a crowd of its own (belts, clumps, rings, comets:
 * `seed.ts`), made when it comes into view and drawn as dots, each on its own set orbit (`paths.ts`), swelling in and out with
 * the system's size on the screen (`wave.ts`). What you throw through it wakes the grains it passes (`light.ts`): they fly
 * under real gravity, then settle on the orbit they are left on. Only a galaxy you have touched steps anything.
 *
 * `dive.ts` calls it: `crowdBefore` (what stands near wakes grains), the galaxy's own step (whose stepper calls `crowdSub`
 * after each of its substeps), `crowdAfter` (settle, then this frame's dots), `crowdDots` (handed to the galaxy to draw),
 * `crowdKeep` / `crowdBack` (the rewind). One crowd a galaxy (`CROWD_OF`).
 *
 * A fast crash of two bodies leaves wreckage (`crowdCrash`, the galaxy's `sb.crash`): lumps, and grains awake from the start.
 */
/** A system is let go of once its crowd has been out of sight this long (seconds). */
const LINGER = 2;
/** A system pushed at least this far from its place wakes the crowds it passes. */
const PUSHED = 1;
/** Down by a planet the dots fade: whole this many of its drawn radii off, none by the second number (the air, the ground). */
const NEAR_FROM = 2.2;
const NEAR_TO = 1.4;
/** How brightly a grain shows (the share of its colour over black), and one that is moving or a comet. */
const STRENGTH = 0.8;
const STRENGTH_LIGHT = 1;
/** How far the colours of one system's grains spread (in turns of the wheel), so a belt reads as one thing among the stars. */
const SPREAD = 0.14;
/** A system visited (framed some 57 cells out from its sun) is full: the wave's cells count for this many times as much. */
const FULLER = 1.6;
/** A step this long (motion off) makes the whole picture at once. */
const WHOLE_STEP = 1;
/** SKY's dust, as places along the colours SKY gives planets (sim.ts's PLANET_DYES, eight): ash three times, salmon, light blue. */
const SKY_TONES = [4.5 / 8, 4.5 / 8, 4.5 / 8, 2.5 / 8, 1.5 / 8];
const newDots = (room) => ({ count: 0, x: new Float64Array(room), y: new Float64Array(room), z: new Float64Array(room), tone: new Float32Array(room), light: new Float32Array(room), system: new Int32Array(room) });
const num = (values, key, or) => (typeof values[key] === 'number' ? values[key] : or);
const newCrowd = (seed) => ({
    seed,
    light: (0, light_1.newLight)({ room: 200 }),
    ring: (0, light_1.newLightRing)(120),
    near: new Map(),
    wave: (0, wave_1.newRoom)(),
    pullers: (0, types_1.newPullers)(),
    owners: [],
    tied: new Map(),
    shown: 0,
    dots: newDots(0),
    live: false,
    sub: 0,
    seconds: 0,
    on: false,
    touched: false,
    waves: [],
    list: [],
});
exports.newCrowd = newCrowd;
/** Each galaxy's crowd. */
exports.CROWD_OF = new WeakMap();
// ---------------------------------------------------------------------------------------------------------------------
// Making and keeping the systems in view
function gapOf(systems, k) {
    const a = systems[k];
    let best = Infinity;
    for (let j = 0; j < systems.length; j += 1)
        if (j !== k)
            best = Math.min(best, Math.hypot(systems[j].x - a.x, systems[j].y - a.y, systems[j].z - a.z));
    return Number.isFinite(best) ? best : 0;
}
const isFree = (galaxy, f) => f !== undefined && f.alive && galaxy.sb.free.includes(f);
/** System `k`'s home: the one kept, or made from the seed round its sun as it is now; null when its sun is gone. */
function homeOf(c, galaxy, k) {
    const kept = c.light.homes.get(k);
    if (kept !== undefined)
        return kept;
    const sb = galaxy.sb;
    if (sb.how[k] === powers_1.GONE)
        return null;
    const system = galaxy.systems[k];
    const m = (0, powers_1.massOf)(sb, system, k);
    const sun = { x: system.x + sb.off[k * 3], y: system.y + sb.off[k * 3 + 1], z: system.z + sb.off[k * 3 + 2], m, r: (0, powers_1.sunRadiusOf)(sb, system, k) };
    return (0, light_1.addHome)(c.light, k, sun, system.planets, (0, seed_1.makeCrowd)(c.seed, k, m === system.mass ? system : { ...system, mass: m }, { gap: gapOf(galaxy.systems, k) }));
}
function enter(c, galaxy, k) {
    const home = homeOf(c, galaxy, k);
    if (home === null)
        return null;
    const { grains } = home;
    const near = { k, seen: { home, rows: new Int32Array(0), count: 0, at: new Float64Array(0), origins: new Float64Array(0) }, wave: (0, wave_1.newSystem)((0, wave_1.sortThresholds)(grains.threshold.subarray(0, grains.count))), thresholds: grains.count, away: 0 };
    c.near.set(k, near);
    return near;
}
/** Every home's sun brought to where it is now; one that has changed or gone tells its crowd. */
function keepSuns(c, galaxy, t) {
    const sb = galaxy.sb;
    for (const home of c.light.homes.values()) {
        const k = home.key;
        const system = galaxy.systems[k];
        const tie = c.tied.get(k);
        let m;
        if (isFree(galaxy, tie)) {
            home.x = tie.x;
            home.y = tie.y;
            home.z = tie.z;
            home.vx = tie.vx;
            home.vy = tie.vy;
            home.vz = tie.vz;
            home.r = tie.r;
            m = tie.m;
        }
        else if (sb.how[k] === powers_1.GONE) {
            (0, light_1.sunGone)(c.light, home);
            continue;
        }
        else {
            home.x = system.x + sb.off[k * 3];
            home.y = system.y + sb.off[k * 3 + 1];
            home.z = system.z + sb.off[k * 3 + 2];
            home.vx = sb.vel[k * 3];
            home.vy = sb.vel[k * 3 + 1];
            home.vz = sb.vel[k * 3 + 2];
            home.r = (0, powers_1.sunRadiusOf)(sb, system, k);
            m = (0, powers_1.massOf)(sb, system, k);
        }
        if (m !== home.m && m > 0)
            (0, light_1.sunChanged)(c.light, home, m, t);
    }
}
/** Each system in view given its home (the kept one, or made again); one with none is let go. */
function rehome(c, galaxy) {
    for (const near of c.near.values()) {
        const home = homeOf(c, galaxy, near.k);
        if (home === null) {
            c.near.delete(near.k);
            continue;
        }
        near.seen.home = home;
        near.seen.count = 0;
        near.thresholds = -1;
    }
}
/** The crowd as the seed has it again, what is in view staying in view ([ CLEAR ]). */
function startAgain(c, galaxy) {
    c.light.count = 0;
    c.light.homes.clear();
    c.tied.clear();
    rehome(c, galaxy);
}
/** EDIT's card: a system it takes off its rails keeps its crowd, round the body its sun became. */
function crowdTie(c, galaxy, edit) {
    if (edit.k < 0)
        return;
    const sun = edit.taken ? edit.bound.get(`s${edit.k}`) : undefined;
    if (isFree(galaxy, sun))
        c.tied.set(edit.k, sun);
    else if (!edit.taken)
        c.tied.delete(edit.k);
}
// ---------------------------------------------------------------------------------------------------------------------
// The step
/** The pullers as they stand: the suns near what is in view, the heart, what you added, the well. */
function fillPullers(c, galaxy, values, hearts) {
    const { sb, systems } = galaxy;
    const p = c.pullers;
    const owners = c.owners;
    p.count = 0;
    owners.length = 0;
    const strength = (0, powers_1.pullOf)(num(values, 'pull', 50));
    const count = Math.min(systems.length, Math.round(num(values, 'systems', systems.length)));
    const within = (x, y, z, reach) => {
        for (const { seen } of c.near.values()) {
            const far = reach + seen.home.far;
            const dx = x - seen.home.x;
            const dy = y - seen.home.y;
            const dz = z - seen.home.z;
            if (dx * dx + dy * dy + dz * dz < far * far)
                return true;
        }
        return false;
    };
    for (let k = 0; k < count; k += 1) {
        if (sb.how[k] === powers_1.GONE)
            continue;
        const x = systems[k].x + sb.off[k * 3];
        const y = systems[k].y + sb.off[k * 3 + 1];
        const z = systems[k].z + sb.off[k * 3 + 2];
        if (!within(x, y, z, light_1.LOST_AT))
            continue;
        const pushed = Math.hypot(sb.off[k * 3], sb.off[k * 3 + 1], sb.off[k * 3 + 2]) > PUSHED;
        (0, types_1.addPuller)(p, x, y, z, (0, powers_1.massOf)(sb, systems[k], k), (0, powers_1.sunRadiusOf)(sb, systems[k], k), k, pushed);
        owners.push(k);
    }
    for (const heart of hearts) {
        if (!within(heart.x, heart.y, heart.z, heart.r * 6))
            continue;
        (0, types_1.addPuller)(p, heart.x, heart.y, heart.z, heart.m, heart.r);
        owners.push(-1);
    }
    for (const b of sb.free) {
        if (!b.alive)
            continue;
        let key = -1;
        for (const [k, tie] of c.tied)
            if (tie === b)
                key = k;
        const hole = b.kind === powers_1.HOLE;
        (0, types_1.addPuller)(p, b.x, b.y, b.z, hole ? b.m * strength : b.m, hole ? b.r * 2.2 : b.r, key, true);
        owners.push(b);
    }
    if (sb.well !== null) {
        (0, types_1.addPuller)(p, sb.well.x, sb.well.y, sb.well.z, 45 * strength, 0, -1, true);
        owners.push(-1);
    }
}
/** The pullers where they are now; one that has died since pulls and eats nothing. */
function movePullers(c, galaxy) {
    const { sb, systems } = galaxy;
    const p = c.pullers;
    for (let j = 0; j < p.count; j += 1) {
        const owner = c.owners[j];
        if (typeof owner === 'number') {
            if (owner < 0)
                continue;
            p.x[j] = systems[owner].x + sb.off[owner * 3];
            p.y[j] = systems[owner].y + sb.off[owner * 3 + 1];
            p.z[j] = systems[owner].z + sb.off[owner * 3 + 2];
            if (sb.how[owner] === powers_1.GONE)
                p.m[j] = p.r[j] = 0;
        }
        else {
            p.x[j] = owner.x;
            p.y[j] = owner.y;
            p.z[j] = owner.z;
            if (!owner.alive)
                p.m[j] = p.r[j] = 0;
        }
    }
}
/** Before the galaxy's step: what stands near wakes grains. Nothing until something has been touched. */
function crowdBefore(c, galaxy, values, hearts) {
    c.live = false;
    c.sub = 0;
    c.seconds = 0;
    c.on = num(values, 'crowd', 0) > 0;
    if (!galaxy.sb.touched) {
        if (c.touched)
            startAgain(c, galaxy);
        c.touched = false;
        return;
    }
    c.touched = true;
    if (galaxy.rushing)
        return;
    c.live = true;
    const t = (0, sim_1.simTime)(galaxy);
    keepSuns(c, galaxy, t);
    fillPullers(c, galaxy, values, hearts);
    (0, light_1.wakeNear)(c.light, c.list, c.pullers, t);
}
/** After one of the galaxy's two substeps (its stepper calls this): the awake grains follow. */
function crowdSub(c, galaxy, h) {
    if (!c.live)
        return;
    const left = Math.max(0, 1 - c.sub);
    c.sub += 1;
    c.seconds += Math.abs(h);
    if (c.light.count === 0)
        return;
    movePullers(c, galaxy);
    const t = (0, sim_1.simTime)(galaxy) - h * left;
    keepSuns(c, galaxy, t);
    (0, light_1.stepLight)(c.light, c.pullers, h, t);
}
/**
 * What a fast crash of two bodies leaves (Luke's "thousands of actual simulated bodies": CROWD.md, "Crashes"): the heavier
 * goes on, less what it lost; the lighter's shattered share is twelve lumps that pull, and as many grains again as there is
 * room for. A slow one, a lump's, one with no room for its lumps, or CROWD at 0: STARFIELDPLUS's own rule.
 */
function crowdCrash(c, galaxy) {
    return (sb, big, small, fast) => {
        if (!fast || !c.on || small.m < wreckage_1.WRECK_FROM || sb.free.length + debris_1.DEBRIS_COUNT > sb.mostFree)
            return false;
        const left = (0, debris_1.shed)({ a: big, b: small });
        if (!left.fast)
            return false;
        let home = null;
        let nearest = light_1.LOST_AT;
        for (const { seen } of c.near.values()) {
            const gap = Math.hypot(seen.home.x - big.x, seen.home.y - big.y, seen.home.z - big.z);
            if (!seen.home.gone && gap < nearest)
                [home, nearest] = [seen.home, gap];
        }
        const perLump = home === null ? 0 : Math.min(wreckage_1.GRAINS_PER_LUMP, Math.floor((c.light.room - c.light.count) / debris_1.DEBRIS_COUNT));
        const wreck = (0, wreckage_1.wreckage)(left, perLump > 0 ? { perLump } : { share: 0 });
        // Its sparks: their own run of numbers, so the same crash is the same crash.
        let run = (sb.sparkNext * 7919 + 1) >>> 0;
        const random = () => (run = (Math.imul(run, 1664525) + 1013904223) >>> 0) / 4294967296;
        (0, powers_1.burst)(sb, small, { x: small.vx, y: small.vy, z: small.vz }, 70, 14, small.tone, random);
        (0, powers_1.flash)(sb, small, small.r * 5 + 2, small.heat);
        small.alive = false;
        const { remnant } = wreck;
        [big.x, big.y, big.z, big.m] = [remnant.x, remnant.y, remnant.z, remnant.m];
        [big.vx, big.vy, big.vz, big.r] = [remnant.vx ?? 0, remnant.vy ?? 0, remnant.vz ?? 0, remnant.r ?? big.r];
        for (const lump of wreck.lumps)
            (0, powers_1.addFree)(sb, powers_1.PLANET, lump, { x: lump.vx ?? 0, y: lump.vy ?? 0, z: lump.vz ?? 0 }, lump.m, lump.r ?? 0.05, small.tone, 0);
        if (home === null || perLump === 0)
            return true;
        movePullers(c, galaxy);
        const t = (0, sim_1.simTime)(galaxy);
        const g = wreck.grains;
        for (let i = 0; i < g.count; i += 1) {
            (0, light_1.addGrain)(c.light, home, { x: g.x[i], y: g.y[i], z: g.z[i], vx: g.vx[i], vy: g.vy[i], vz: g.vz[i], mass: g.mass[i], tone: g.tone[i], threshold: g.tone[i] * 0.5, kind: types_1.WRECK }, c.pullers, t);
        }
        return true;
    };
}
/**
 * V4c THE SPIKE (SCALE-STRETCH section 22.4: "the grains ride CROWD's wreckage as now"): a spike's crash as `shed` made it
 * (the moon broken, its lumps put on rails by the fated play) gives its grains to the nearest system in sight, as a fast
 * crash's do. Only the grains: the lumps are the play's. Nothing when CROWD is at 0 or there is no room.
 */
function crowdGrains(c, galaxy) {
    return (left) => {
        if (!c.on || !left.fast)
            return;
        const { x, y, z } = left.remnant;
        let home = null;
        let nearest = light_1.LOST_AT;
        for (const { seen } of c.near.values()) {
            const gap = Math.hypot(seen.home.x - x, seen.home.y - y, seen.home.z - z);
            if (!seen.home.gone && gap < nearest)
                [home, nearest] = [seen.home, gap];
        }
        const perLump = home === null ? 0 : Math.min(wreckage_1.GRAINS_PER_LUMP, Math.floor((c.light.room - c.light.count) / debris_1.DEBRIS_COUNT));
        if (home === null || perLump === 0)
            return;
        const g = (0, wreckage_1.wreckage)(left, { perLump }).grains;
        movePullers(c, galaxy);
        const t = (0, sim_1.simTime)(galaxy);
        for (let i = 0; i < g.count; i += 1) {
            (0, light_1.addGrain)(c.light, home, { x: g.x[i], y: g.y[i], z: g.z[i], vx: g.vx[i], vy: g.vy[i], vz: g.vz[i], mass: g.mass[i], tone: g.tone[i], threshold: g.tone[i] * 0.5, kind: types_1.WRECK }, c.pullers, t);
        }
    };
}
/** After the galaxy's step: the grains that have settled sleep, what was eaten is whose it is, and this frame's dots are placed. */
function crowdAfter(c, galaxy, values, room, dt) {
    const t = (0, sim_1.simTime)(galaxy);
    if (c.live) {
        c.live = false;
        movePullers(c, galaxy);
        if (c.light.count > 0)
            (0, light_1.settleLight)(c.light, c.pullers, c.seconds, t);
        const p = c.pullers;
        for (let j = 0; j < p.count; j += 1) {
            const ate = p.ate[j];
            if (ate === 0)
                continue;
            p.ate[j] = 0;
            const owner = c.owners[j];
            if (typeof owner !== 'number')
                owner.m += ate;
            else if (owner >= 0)
                galaxy.sb.grown[owner] += ate / Math.max(0.3, galaxy.systems[owner].mass);
        }
    }
    if (c.light.room !== room.light)
        (0, light_1.setRoom)(c.light, room.light, t);
    keepSuns(c, galaxy, t);
    look(c, galaxy, values, room.dots, dt, t);
}
const where = { sx: 0, sy: 0, depth: 0 };
const framed = { x: 0, y: 0, z: 0 };
/** How many cells across from its sun system `k` reaches on the screen; 0 when none of it is on it. */
function cellsOf(galaxy, k, x, y, z) {
    const { camera, w, h } = galaxy;
    // (G2: the orbits drawn SUN times as wide in OMEGA, so the system reaches that many times as far on the screen: `RATIOS.SUN`, 1 until it is on.)
    const reach = galaxy.systems[k].reach * gearOf(galaxy, k);
    // (G1: the sun where the frame draws it, its system at today's size; gear off, as it is.)
    ({ x, y, z } = (0, sim_1.inFrameOf)(galaxy, x, y, z, k, framed));
    const far = Math.hypot(x - camera.x, y - camera.y, z - camera.z);
    const cells = (reach * camera.focal) / Math.max(1e-3, far);
    if (cells < wave_1.CELLS_FROM || far <= reach * 1.5)
        return cells;
    (0, universe_1.project)(camera, x, y, z, w, h, where);
    return where.depth < universe_1.NEAR_PLANE || where.sx < -cells || where.sx > w + cells || where.sy < -cells || where.sy > h + cells ? 0 : cells;
}
/** The systems in view found, their levels moved on, and every grain asleep and shown put in its place at `t`. */
function look(c, galaxy, values, dots, dt, t) {
    const { sb, systems } = galaxy;
    const share = galaxy.rushing ? 0 : num(values, 'crowd', 0) / 100;
    const count = Math.min(systems.length, Math.round(num(values, 'systems', systems.length)));
    /** `cells` as the wave is told it: the CROWD knob's share of a full system's level (three quarters at 60). */
    const told = (cells) => wave_1.CELLS_FROM + (wave_1.CELLS_FULL - wave_1.CELLS_FROM) * (0, wave_1.targetLevel)(cells * FULLER) * Math.sqrt(share);
    for (const near of c.near.values())
        near.wave.cells = 0;
    let best = -1;
    let bestCells = wave_1.CELLS_FROM;
    for (let k = 0; share > 0 && k < count; k += 1) {
        const near = c.near.get(k);
        if (near !== undefined)
            near.wave.cells = told(cellsOf(galaxy, k, near.seen.home.x, near.seen.home.y, near.seen.home.z));
        else if (sb.how[k] !== powers_1.GONE) {
            const cells = cellsOf(galaxy, k, systems[k].x + sb.off[k * 3], systems[k].y + sb.off[k * 3 + 1], systems[k].z + sb.off[k * 3 + 2]);
            if (cells <= wave_1.CELLS_FROM)
                continue;
            if (dt >= WHOLE_STEP) {
                const made = enter(c, galaxy, k);
                if (made !== null)
                    made.wave.cells = told(cells);
            }
            else if (cells > bestCells)
                [best, bestCells] = [k, cells];
        }
    }
    // One system's crowd made a step, the biggest first.
    if (best >= 0) {
        const made = enter(c, galaxy, best);
        if (made !== null)
            made.wave.cells = told(bestCells);
    }
    c.waves.length = 0;
    for (const near of c.near.values()) {
        const { grains } = near.seen.home;
        if (near.thresholds !== grains.count) {
            near.wave.sorted = (0, wave_1.sortThresholds)(grains.threshold.subarray(0, grains.count));
            near.thresholds = grains.count;
        }
        c.waves.push(near.wave);
    }
    (0, wave_1.stepWave)(c.wave, c.waves, dt, dots);
    const planets = Math.round(num(values, 'planets', 7));
    c.shown = 0;
    c.list.length = 0;
    let left = false;
    for (const near of c.near.values()) {
        near.seen.count = 0;
        if (near.wave.level <= 0) {
            near.away += Math.min(dt, 1 / 30);
            if (near.away > LINGER) {
                (0, light_1.sleepHome)(c.light, near.k, t);
                c.near.delete(near.k);
                left = true;
                continue;
            }
        }
        else {
            near.away = 0;
            place(near, planets, sb.how[near.k] === powers_1.WHOLE, t);
            c.shown += near.seen.count;
        }
        c.list.push(near.seen);
    }
    if (left)
        (0, light_1.tidyHomes)(c.light, (key) => c.near.has(key));
}
/** One system's grains asleep and shown, in their places at `t` (none round a planet that is not there: PLANETS, a dead sun, EDIT). */
function place(near, planets, whole, t) {
    const { seen, wave } = near;
    const { home } = seen;
    const { grains, rank } = home;
    if (seen.rows.length < grains.parent.length) {
        seen.rows = new Int32Array(grains.parent.length);
        seen.at = new Float64Array(grains.parent.length * 3);
    }
    const { rows } = seen;
    const { threshold, parent } = grains;
    const level = wave.shownLevel;
    let n = 0;
    for (let row = 0; row < grains.count; row += 1) {
        if (threshold[row] >= level || rank[row] !== light_1.ASLEEP)
            continue;
        if (parent[row] >= 0 && (!whole || parent[row] >= planets))
            continue;
        rows[n] = row;
        n += 1;
    }
    seen.count = n;
    seen.origins = (0, paths_1.originsOf)(home.x, home.y, home.z, home.planets, t, seen.origins);
    (0, paths_1.placeRows)(grains, rows, n, t, seen.origins, seen.at);
}
// ---------------------------------------------------------------------------------------------------------------------
// The rewind
/** The crowd kept for the rewind, whenever the sandbox is. */
const crowdKeep = (c) => (0, light_1.keepLight)(c.ring, c.light);
exports.crowdKeep = crowdKeep;
/** The crowd put back `seconds` ago with the sandbox (already back). */
function crowdBack(c, galaxy, seconds) {
    if (!(0, light_1.rewindLight)(c.ring, c.light, seconds))
        return;
    c.touched = galaxy.sb.touched;
    // The bodies are copies of what they were: a taken system's sun is the sun now nearest where its crowd is.
    for (const [k, was] of c.tied) {
        let best = null;
        let gap = 25;
        for (const b of galaxy.sb.free) {
            const d = Math.hypot(b.x - was.x, b.y - was.y, b.z - was.z);
            if (b.kind === powers_1.SUN && d < gap)
                [best, gap] = [b, d];
        }
        if (best === null)
            c.tied.delete(k);
        else
            c.tied.set(k, best);
    }
    rehome(c, galaxy);
    keepSuns(c, galaxy, (0, sim_1.simTime)(galaxy));
}
// ---------------------------------------------------------------------------------------------------------------------
// The picture
const worldAt = { x: 0, y: 0, z: 0 };
/** How much of the crowd shows from where the camera is (none down in a planet's air). */
function clearOf(galaxy) {
    const { visit, camera } = galaxy;
    if (visit === null || visit.planet < 0)
        return 1;
    if (visit.terrain !== undefined && visit.terrain !== null)
        return 0;
    const k = visit.system;
    const planet = galaxy.systems[k]?.planets[visit.planet];
    if (planet === undefined)
        return 1;
    // (TRUE BODIES: from the world where it is drawn, in its radii as they are drawn: the camera stands by that one.)
    (0, sim_1.planetPlace)(galaxy, k, visit.planet, worldAt);
    const away = Math.hypot(worldAt.x - camera.x, worldAt.y - camera.y, worldAt.z - camera.z) / (planet.radius * galaxy.drawnSize);
    return Math.min(1, Math.max(0, (away - NEAR_TO) / (NEAR_FROM - NEAR_TO)));
}
/**
 * G2: where a sleeping grain is drawn when the orbits are drawn SUN times as wide, by the law the planets are drawn by (`stretch.ts` `sunRamp`): a grain
 * of the sun's own (a belt, a comet) as far out as the ramp puts anything at its distance, so a belt lies between the same two orbits as before; a ring's
 * grain with its planet, which goes out the same way, and its own offset from the planet as it was. SUN 1 (and outside OMEGA): where it was, untouched.
 */
const grainAt = { x: 0, y: 0, z: 0 };
/** SECTION 24: system `k`'s width as the last picture drew it (its gear: 1 to the true SUN as you roll in); 1 outside OMEGA or with the true width off. */
function gearOf(galaxy, k) {
    if (galaxy.features.omega !== true)
        return 1;
    const g = galaxy.gear[k];
    return g > 0 ? g : stretch_1.RATIOS.SUN;
}
function widened(galaxy, k, home, origins, parent, x, y, z) {
    const sun = gearOf(galaxy, k);
    grainAt.x = x;
    grainAt.y = y;
    grainAt.z = z;
    if (sun === 1 || galaxy.features.omega !== true)
        return grainAt;
    const sunR = (0, powers_1.sunRadiusOf)(galaxy.sb, galaxy.systems[k], k) * galaxy.drawnSize;
    const from = parent >= 0 ? (parent + 1) * 3 : 0;
    // the body the grain goes round: the planet (its place today) or the sun; it goes out by the ramp of ITS distance from the sun
    const ox = origins[from] - home.x, oy = origins[from + 1] - home.y, oz = origins[from + 2] - home.z;
    const s = (0, stretch_1.sunRamp)(Math.sqrt(ox * ox + oy * oy + oz * oz), sunR, sun);
    if (parent >= 0) {
        grainAt.x = home.x + ox * s + (x - origins[from]);
        grainAt.y = home.y + oy * s + (y - origins[from + 1]);
        grainAt.z = home.z + oz * s + (z - origins[from + 2]);
        return grainAt;
    }
    const dx = x - home.x, dy = y - home.y, dz = z - home.z;
    const r = (0, stretch_1.sunRamp)(Math.sqrt(dx * dx + dy * dy + dz * dz), sunR, sun);
    grainAt.x = home.x + dx * r;
    grainAt.y = home.y + dy * r;
    grainAt.z = home.z + dz * r;
    return grainAt;
}
/** This frame's dots, handed to the galaxy to draw in among its bodies (none in a RUSH, or down in a planet's air). */
function crowdDots(c, galaxy, values) {
    galaxy.dots = null;
    if (c.near.size === 0 || galaxy.rushing)
        return;
    const part = clearOf(galaxy);
    if (part <= 0)
        return;
    const { light } = c;
    const room = c.shown + light.count;
    if (c.dots.x.length < room)
        c.dots = newDots(Math.ceil(room * 1.25));
    const { dots } = c;
    const sky = values.colours === undefined || values.colours === 'sky';
    let n = 0;
    const dot = (x, y, z, tone, strength, k) => {
        dots.system[n] = k;
        dots.x[n] = x;
        dots.y[n] = y;
        dots.z[n] = z;
        dots.tone[n] = tone;
        dots.light[n] = strength * part;
        n += 1;
    };
    /** A grain's place along the colours: its system's own, or its planet's for a ring's (SKY's dust keeps its own mix). */
    const toneOf = (k, home, row) => {
        const { grains } = home;
        const own = grains.tone[row];
        if (sky)
            return SKY_TONES[Math.floor(own * SKY_TONES.length) % SKY_TONES.length];
        const planet = grains.parent[row] >= 0 ? home.planets[grains.parent[row]] : undefined;
        const base = planet !== undefined && 'tone' in planet ? planet.tone : k * 0.618 + 0.1;
        const at = base + (own - 0.5) * SPREAD + 1;
        return at - Math.floor(at);
    };
    for (const { k, seen, wave } of c.near.values()) {
        const { grains } = seen.home;
        for (let j = 0; j < seen.count; j += 1) {
            const row = seen.rows[j];
            const strength = (grains.kind[row] === seed_1.COMET ? STRENGTH_LIGHT : STRENGTH) * (0, wave_1.alphaOf)(wave.shownLevel, grains.threshold[row]);
            const at = widened(galaxy, k, seen.home, seen.origins, grains.parent[row], seen.at[j * 3], seen.at[j * 3 + 1], seen.at[j * 3 + 2]);
            dot(at.x, at.y, at.z, toneOf(k, seen.home, row), strength, k);
        }
    }
    for (let i = 0; i < light.count; i += 1) {
        const near = c.near.get(light.key[i]);
        const home = light.homes.get(light.key[i]);
        if (near === undefined || home === undefined || near.wave.shownLevel <= 0)
            continue;
        // (SECTION 24: an awake grain is drawn through the same law as a sleeping one, by the body it goes round, so it does not jump as it wakes or falls asleep; its physics is as it was.)
        const at = widened(galaxy, light.key[i], home, near.seen.origins, home.grains.parent[light.row[i]], light.x[i], light.y[i], light.z[i]);
        dot(at.x, at.y, at.z, toneOf(light.key[i], home, light.row[i]), STRENGTH_LIGHT, light.key[i]);
    }
    dots.count = n;
    galaxy.dots = dots;
}
