"use strict";
/**
 * PORTABLE: CROWD's shared shapes (OMEGA-STRUCTURE CROWD.md, "The pieces"): a grain is a row in typed arrays, a puller is
 * `x, y, z, m, r`. Nothing here draws, and nothing is random. `./seed.ts` makes `Grains`, `./paths.ts` says where they are,
 * `./light.ts` moves the ones that have been disturbed.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PLANET_PULL = exports.WRECK = exports.COMET = exports.RING = exports.CLUMP = exports.BELT = void 0;
exports.newGrains = newGrains;
exports.copyGrains = copyGrains;
exports.newPullers = newPullers;
exports.addPuller = addPuller;
/** What a grain is. */
exports.BELT = 0;
exports.CLUMP = 1;
exports.RING = 2;
exports.COMET = 3;
exports.WRECK = 4;
/** What circles a planet circles `PLANET_PULL` times its radius of mass, as the rails' own moons do (`universe.ts`). */
exports.PLANET_PULL = 4;
function newGrains(room) {
    return {
        count: 0,
        parent: new Int16Array(room),
        a: new Float64Array(room),
        e: new Float64Array(room),
        plane: new Float64Array(room * 6),
        m0: new Float64Array(room),
        n: new Float64Array(room),
        mass: new Float64Array(room),
        tone: new Float32Array(room),
        threshold: new Float32Array(room),
        kind: new Uint8Array(room),
    };
}
/** A copy of `g`, its arrays `room` long (at least its count). */
function copyGrains(g, room = g.count) {
    const n = g.count;
    const out = newGrains(Math.max(room, n));
    out.count = n;
    out.parent.set(g.parent.subarray(0, n));
    out.a.set(g.a.subarray(0, n));
    out.e.set(g.e.subarray(0, n));
    out.plane.set(g.plane.subarray(0, n * 6));
    out.m0.set(g.m0.subarray(0, n));
    out.n.set(g.n.subarray(0, n));
    out.mass.set(g.mass.subarray(0, n));
    out.tone.set(g.tone.subarray(0, n));
    out.threshold.set(g.threshold.subarray(0, n));
    out.kind.set(g.kind.subarray(0, n));
    return out;
}
function newPullers(room = 64) {
    return {
        count: 0,
        x: new Float64Array(room),
        y: new Float64Array(room),
        z: new Float64Array(room),
        m: new Float64Array(room),
        r: new Float64Array(room),
        key: new Int32Array(room),
        wakes: new Uint8Array(room),
        ate: new Float64Array(room),
    };
}
/** Adds a puller (the arrays grow as they must); empty the list with `count = 0`. Returns its place in the list. */
function addPuller(p, x, y, z, m, r, key = -1, wakes = false) {
    const i = p.count;
    if (i >= p.x.length) {
        const room = i * 2 + 8;
        for (const name of ['x', 'y', 'z', 'm', 'r', 'ate']) {
            const next = new Float64Array(room);
            next.set(p[name]);
            p[name] = next;
        }
        const key2 = new Int32Array(room);
        key2.set(p.key);
        p.key = key2;
        const wakes2 = new Uint8Array(room);
        wakes2.set(p.wakes);
        p.wakes = wakes2;
    }
    p.x[i] = x;
    p.y[i] = y;
    p.z[i] = z;
    p.m[i] = m;
    p.r[i] = r;
    p.key[i] = key;
    p.wakes[i] = wakes ? 1 : 0;
    p.ate[i] = 0;
    p.count = i + 1;
    return i;
}
