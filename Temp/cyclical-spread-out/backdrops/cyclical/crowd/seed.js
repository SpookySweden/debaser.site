"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COMET_PERI = exports.GAP_SHARE = exports.REACH_MORE = exports.MIN_BAND = exports.CLEAR = exports.RING_OUT = exports.RING_IN = exports.COMET_E_MAX = exports.COMET_E_MIN = exports.CROWD_MOST = exports.COMETS_MAX = exports.COMETS_MIN = exports.RING_MAX = exports.RING_MIN = exports.CLUMP_SIDE_MAX = exports.CLUMP_SIDE_MIN = exports.BELT_MAX = exports.BELT_MIN = exports.COMET = exports.RING = exports.CLUMP = exports.BELT = void 0;
exports.limitOf = limitOf;
exports.makeCrowd = makeCrowd;
const universe_1 = require("../../starfieldplus/universe");
const wave_1 = require("./wave");
const types_1 = require("./types");
Object.defineProperty(exports, "BELT", { enumerable: true, get: function () { return types_1.BELT; } });
Object.defineProperty(exports, "CLUMP", { enumerable: true, get: function () { return types_1.CLUMP; } });
Object.defineProperty(exports, "RING", { enumerable: true, get: function () { return types_1.RING; } });
Object.defineProperty(exports, "COMET", { enumerable: true, get: function () { return types_1.COMET; } });
/**
 * PORTABLE: CROWD's SEED (OMEGA-STRUCTURE CROWD.md, C1). A system's own crowd made from the galaxy's seed and the system's
 * number: belts in the widest gaps, clumps riding 60 degrees ahead of and behind the heaviest planet, grains round every ringed
 * planet, and a few comets on long thin orbits. Pure and seeded: no clock, no browser, no `Math.random`; the same arguments give
 * the same crowd to the bit. Nothing is made until a system is asked for.
 *
 * A grain is a row in typed arrays (the shapes CROWD.md fixes): `parent` (-1 the sun, else the planet's index), `a` and `e` (its
 * ellipse), `plane` (six numbers: the long-axis direction `p` then the across direction `q`), `m0` and `n` (where on it, and
 * how fast round: radians a second, the same rule as a planet's rail), `mass`, `tone`, `threshold` (the wave's) and `kind`.
 *
 * What the design said that the numbers didn't allow (kept here so the next reader knows):
 * - Comets' `e` is drawn from 0.85 to 0.97 and then lowered where the perihelion would fall inside the sun's disc (a sun's
 *   radius is 0.8 to 2 and most systems reach only 5 to 25, so at 0.85 and over most comets would be born inside it).
 * - Clumps share their planet's orbit on purpose, and comets cross every orbit: only belts keep clear of the planets' orbits.
 * - With no `gap` (HOME with islands off, or the layout not at hand) everything stays inside the system's reach; ring grains
 *   are measured from their planet (they ride with it).
 */
/** Counts (Luke asked for fuller: the coordinator scaled CROWD.md's table, belts and clumps most, so a median system has about 900). */
exports.BELT_MIN = 250;
exports.BELT_MAX = 600;
exports.CLUMP_SIDE_MIN = 40;
exports.CLUMP_SIDE_MAX = 80;
exports.RING_MIN = 60;
exports.RING_MAX = 150;
exports.COMETS_MIN = 4;
exports.COMETS_MAX = 9;
/** No system's crowd is over this (belts and clumps give way first). */
exports.CROWD_MOST = 1500;
exports.COMET_E_MIN = 0.85;
exports.COMET_E_MAX = 0.97;
/** A ring's grains lie between these multiples of the planet's radius. */
exports.RING_IN = 1.4;
exports.RING_OUT = 2.4;
/** A belt keeps this many planet-radii clear of every planet's orbit (the planet's own width). */
exports.CLEAR = 2;
/** A gap narrower than this holds no belt. */
exports.MIN_BAND = 0.25;
/** The system's crowd reaches no farther than this many reaches (with a neighbour known) ... */
exports.REACH_MORE = 1.25;
/** ... and no farther than this share of the gap to its nearest neighbour. */
exports.GAP_SHARE = 0.3;
/** A comet's perihelion stays this many sun radii out. */
exports.COMET_PERI = 1.3;
/** The limit on how far the sun-parented crowd goes. */
function limitOf(reach, gap) {
    if (gap === null || gap === undefined || !(gap > 0))
        return reach;
    return Math.max(reach, Math.min(exports.REACH_MORE * reach, exports.GAP_SHARE * gap));
}
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const norm = (v) => {
    const l = Math.hypot(v.x, v.y, v.z) || 1;
    return { x: v.x / l, y: v.y / l, z: v.z / l };
};
function makeCrowd(seed, index, sys, opts = {}) {
    const random = (0, universe_1.seeded)(((seed >>> 0) ^ Math.imul(index + 1, 0x9e3779b1) ^ 0x1c0de) >>> 0);
    random();
    random();
    const planets = sys.planets;
    const limit = limitOf(sys.reach, opts.gap);
    const c = { parent: [], a: [], e: [], plane: [], m0: [], n: [], mass: [], tone: [], threshold: [], kind: [] };
    const groups = [];
    const sunM = sys.mass;
    const pushGrain = (kind, parent, a, e, p, q, m0, n, mass, outness, r) => {
        c.parent.push(parent);
        c.a.push(a);
        c.e.push(e);
        c.plane.push(...(Array.isArray(p) ? p : [p.x, p.y, p.z]), ...(Array.isArray(q) ? q : [q.x, q.y, q.z]));
        c.m0.push(m0);
        c.n.push(n);
        c.mass.push(mass);
        c.tone.push(random());
        c.threshold.push((0, wave_1.thresholdOf)(r, outness));
        c.kind.push(kind);
    };
    const openGroup = (kind, parent, lo, hi) => {
        const g = { kind, parent, first: c.a.length, count: 0, lo, hi };
        groups.push(g);
        return g;
    };
    if (planets.length === 0)
        return finish(c, groups, limit, sunM);
    const p0 = planets[0];
    const normal = norm(cross({ x: p0.px, y: p0.py, z: p0.pz }, { x: p0.qx, y: p0.qy, z: p0.qz }));
    // BELTS: the widest radial gaps between orbits (inside the first planet, between planets, past the last), kept clear of each planet's orbit by its width.
    const bands = [];
    // A band after planet i (-1: inside them all) runs from the farthest any planet up to i swings out (and its width) to the nearest the rest swing in.
    for (let i = -1; i < planets.length; i += 1) {
        let lo = i < 0 ? sys.radius * 2.5 : -Infinity;
        let hi = i === planets.length - 1 ? limit : Infinity;
        for (let j = 0; j < planets.length; j += 1) {
            const pj = planets[j];
            if (j <= i)
                lo = Math.max(lo, pj.a * (1 + pj.e) + exports.CLEAR * pj.radius);
            else
                hi = Math.min(hi, pj.a * (1 - pj.e) - exports.CLEAR * pj.radius);
        }
        bands.push({ lo, hi });
    }
    const usable = bands.filter((b) => b.hi - b.lo >= exports.MIN_BAND).sort((x, y) => y.hi - y.lo - (x.hi - x.lo));
    const beltsWanted = usable.length >= 2 && random() < 0.75 ? 2 : 1;
    // How many of each, all drawn first so the whole can be held to CROWD_MOST (belts and clumps give way; rings and comets stay).
    const draw = (lo, hi) => lo + Math.floor(random() * (hi - lo + 1));
    const beltCounts = usable.slice(0, beltsWanted).map(() => draw(exports.BELT_MIN, exports.BELT_MAX));
    const clumpCounts = [draw(exports.CLUMP_SIDE_MIN, exports.CLUMP_SIDE_MAX), draw(exports.CLUMP_SIDE_MIN, exports.CLUMP_SIDE_MAX)];
    const ringCounts = planets.map((pl) => (pl.ring ? draw(exports.RING_MIN, exports.RING_MAX) : 0));
    const cometCount = draw(exports.COMETS_MIN, exports.COMETS_MAX);
    const fixed = cometCount + ringCounts.reduce((t, v) => t + v, 0);
    const flexible = beltCounts.reduce((t, v) => t + v, 0) + clumpCounts[0] + clumpCounts[1];
    if (fixed + flexible > exports.CROWD_MOST) {
        const f = Math.max(0, (exports.CROWD_MOST - fixed) / flexible);
        for (let i = 0; i < beltCounts.length; i += 1)
            beltCounts[i] = Math.floor(beltCounts[i] * f);
        clumpCounts[0] = Math.floor(clumpCounts[0] * f);
        clumpCounts[1] = Math.floor(clumpCounts[1] * f);
    }
    let beltAt = 0;
    for (const band of usable.slice(0, beltsWanted)) {
        const w = band.hi - band.lo;
        const lo = band.lo + 0.05 * w;
        const hi = band.hi - 0.05 * w;
        const count = beltCounts[beltAt++];
        const g = openGroup(types_1.BELT, -1, lo, hi);
        for (let k = 0; k < count; k += 1) {
            // Eccentric only as far as the band lets the whole orbit fit.
            const e = Math.min(0.08 * random() * random(), (0.9 * (hi - lo)) / (hi + lo));
            const amin = lo / (1 - e);
            const amax = hi / (1 + e);
            const u = (random() + random()) / 2;
            const a = amin + u * (amax - amin);
            const o = (0, universe_1.orbitOf)(a, e, (0, universe_1.tipped)(normal, 0.015 + 0.1 * random(), random), sunM, random);
            pushGrain(types_1.BELT, -1, a, e, [o.px, o.py, o.pz], [o.qx, o.qy, o.qz], o.m0, o.n, sunM * 1e-6 * (0.5 + random()), (a - lo) / Math.max(1e-9, hi - lo), random());
        }
        g.count = count;
    }
    // CLUMPS: ahead of and behind the heaviest planet (the biggest), on its own orbit.
    let heavy = 0;
    for (let i = 1; i < planets.length; i += 1)
        if (planets[i].radius > planets[heavy].radius)
            heavy = i;
    const hp = planets[heavy];
    const pv = { x: hp.px, y: hp.py, z: hp.pz };
    const qv = { x: hp.qx, y: hp.qy, z: hp.qz };
    const nv = cross(pv, qv);
    for (const side of [1, -1]) {
        const count = clumpCounts[side === 1 ? 0 : 1];
        const g = openGroup(types_1.CLUMP, -1, hp.a * 0.98, hp.a * 1.02);
        for (let k = 0; k < count; k += 1) {
            const e = Math.max(0, hp.e + (random() - 0.5) * 0.04);
            // The outermost planet's clump may not swing past the limit.
            const a = Math.min(hp.a * (1 + (random() - 0.5) * 0.04), limit / (1 + e));
            const tilt = (random() - 0.5) * 0.06;
            const [ct, st] = [Math.cos(tilt), Math.sin(tilt)];
            const q = [qv.x * ct + nv.x * st, qv.y * ct + nv.y * st, qv.z * ct + nv.z * st];
            const m0 = hp.m0 + side * (Math.PI / 3) + (random() - 0.5) * 0.44;
            const n = universe_1.KEPLER * Math.sqrt(sunM / (a * a * a));
            pushGrain(types_1.CLUMP, -1, a, e, [pv.x, pv.y, pv.z], q, m0, n, hp.radius * types_1.PLANET_PULL * 1e-4 * (0.5 + random()), (a - hp.a * 0.98) / (hp.a * 0.04), random());
        }
        g.count = count;
    }
    // RINGS: round every ringed planet, between 1.4 and 2.4 of its radius, on its own mass's rule (a moon's: the planet counts 4 x its radius).
    for (let pi = 0; pi < planets.length; pi += 1) {
        const pl = planets[pi];
        if (!pl.ring)
            continue;
        const count = ringCounts[pi];
        const g = openGroup(types_1.RING, pi, exports.RING_IN * pl.radius, exports.RING_OUT * pl.radius);
        const ringNormal = (0, universe_1.tipped)(normal, 0.3, random);
        for (let k = 0; k < count; k += 1) {
            const a = pl.radius * (exports.RING_IN + (exports.RING_OUT - exports.RING_IN) * random());
            const e = 0.03 * random();
            const o = (0, universe_1.orbitOf)(a, e, (0, universe_1.tipped)(ringNormal, 0.01, random), pl.radius * types_1.PLANET_PULL, random);
            pushGrain(types_1.RING, pi, a, e, [o.px, o.py, o.pz], [o.qx, o.qy, o.qz], o.m0, o.n, pl.radius * types_1.PLANET_PULL * 1e-5 * (0.5 + random()), (a / pl.radius - exports.RING_IN) / (exports.RING_OUT - exports.RING_IN), random());
        }
        g.count = count;
    }
    // COMETS: long thin orbits, far out slow and quick past the sun; the perihelion kept off the sun's disc.
    const cg = openGroup(types_1.COMET, -1, 0, limit);
    for (let k = 0; k < cometCount; k += 1) {
        const aph = Math.max(limit * (0.55 + 0.43 * random()), Math.min(limit, 2 * exports.COMET_PERI * sys.radius));
        let e = exports.COMET_E_MIN + (exports.COMET_E_MAX - exports.COMET_E_MIN) * random();
        const q = aph * (1 - e) / (1 + e);
        const minQ = exports.COMET_PERI * sys.radius;
        if (q < minQ)
            e = (aph - minQ) / (aph + minQ);
        e = Math.max(0.05, e);
        const a = aph / (1 + e);
        const o = (0, universe_1.orbitOf)(a, e, (0, universe_1.tipped)(normal, 0.1 + 0.9 * random(), random), sunM, random);
        pushGrain(types_1.COMET, -1, a, e, [o.px, o.py, o.pz], [o.qx, o.qy, o.qz], o.m0, o.n, sunM * 1e-9 * (0.5 + random()), a / limit, random());
    }
    cg.count = cometCount;
    return finish(c, groups, limit, sunM);
}
function finish(c, groups, limit, sunMass) {
    return {
        count: c.a.length,
        parent: Int16Array.from(c.parent),
        a: Float64Array.from(c.a),
        e: Float64Array.from(c.e),
        plane: Float64Array.from(c.plane),
        m0: Float64Array.from(c.m0),
        n: Float64Array.from(c.n),
        mass: Float64Array.from(c.mass),
        tone: Float32Array.from(c.tone),
        threshold: Float32Array.from(c.threshold),
        kind: Uint8Array.from(c.kind),
        groups,
        limit,
        sunMass,
    };
}
