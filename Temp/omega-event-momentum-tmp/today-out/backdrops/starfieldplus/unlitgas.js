"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unitOf = exports.ringOf = exports.gulfOf = exports.phaseOf = exports.UNLIT = void 0;
exports.newUnlitGas = newUnlitGas;
exports.speedAt = speedAt;
exports.stepUnlit = stepUnlit;
exports.heatOf = heatOf;
exports.rippleOf = rippleOf;
/**
 * C8 part 2 (COSMOLOGY.md, INSIDE AN UNLIT GALAXY): the gas that falls toward a heart that has no suns yet. Pure arithmetic, no clock,
 * no Math.random, no colours, no engine: where each of the 96 places of gas is, which way it falls, how fast, what the nearest streamers
 * (`heartgas.ts`) do, and the one ripple of the well locking. What it looks like drawn is `sim.ts`'s.
 *
 *   THE GROOVE  heart 0           gas drifts in along three to five lanes at 0.05 of the rush's top speed; streamers about 1 a second
 *   THE RUSH    heart 0 to 0.12   the gas falls in from every side, hardest down the lanes: top x (R / r) ^ 0.5, at most 6 times;
 *                                 streamers about 10 a second; drawn out up to 4 times its width
 *   THE SEED    heart 0.12 to 1   slower infall (a quarter of the rush's), streamers about 1 a second
 *
 * The well: the moment `heart` rises above 0 (kept: `was`) a ring 1.6 times the hole's full radius snaps in and one ripple runs out.
 */
const heartgas_1 = require("./heartgas");
Object.defineProperty(exports, "unitOf", { enumerable: true, get: function () { return heartgas_1.unitOf; } });
exports.UNLIT = {
    /** The places of gas (SKY 50's count: `wisps.ts`'s 96), and how many lie inside the streamers' reach at the start (so every slot has one). */
    places: 96,
    inside: 40,
    /** How far out the gas lies, in reaches (the first `inside` of them within one). */
    outTo: 2.2,
    lanesLeast: 3,
    lanesMost: 5,
    /** The share of the places dealt to a lane (the rest fall from anywhere), the angle a lane's gas is spread by (radians), and a lane's extra speed. */
    onLanes: 0.7,
    spread: 0.12,
    laneSpeed: 1.4,
    /** The groove's speed as a share of the rush's top, the seed's, and the cap on the rush's `(R / r) ^ 0.5` (times the top). */
    groove: 0.05,
    seed: 0.25,
    cap: 6,
    /** Seconds the rush's top speed takes to cross one reach. */
    crossing: 12,
    /** How many streamers go down into the disc a second in each state (`rateFor`). */
    perSecond: { groove: 1, rush: 10, seed: 1 },
    /** A run is drawn out up to this many times its width in the rush. */
    streak: 4,
    /** `heart` at the end of the rush (`heartShareAt`: 0.12 at `born`). */
    rushTo: 0.12,
    /** The well: the ring is this many times the hole's full radius (`grandRadius`), the ripple runs out to this many times the ring over this many seconds. */
    ring: 1.6,
    rippleTo: 5,
    rippleSeconds: 2.5,
};
/** Which of the three it is, from the phase layer's `heart`. */
const phaseOf = (heart) => (!(heart > 0) ? 'groove' : heart < exports.UNLIT.rushTo ? 'rush' : 'seed');
exports.phaseOf = phaseOf;
const unit3 = (a, b, c) => {
    const l = Math.hypot(a, b, c) || 1;
    return [a / l, b / l, c / l];
};
/** A seeded unit vector on the sphere from three numbers. */
function sphere(seed, a, b) {
    const z = (0, heartgas_1.hash01)(seed + a * 7, b * 3 + 1) * 2 - 1;
    const t = (0, heartgas_1.hash01)(seed + a * 11, b * 5 + 2) * Math.PI * 2;
    const s = Math.sqrt(Math.max(0, 1 - z * z));
    return [s * Math.cos(t), s * Math.sin(t), z];
}
/** A place dealt (again): its direction, lane and distance, by its own seeded numbers. `at` is where along the reach (1: at the reach and out to 2.2 of it). */
function deal(g, i, reach, first) {
    g.cycle[i] += 1;
    const c = g.cycle[i];
    const key = g.seed;
    const onLane = (0, heartgas_1.hash01)(key + i * 5 + 1, c * 3 + 1) < exports.UNLIT.onLanes;
    const lane = onLane ? Math.min(g.laneCount - 1, Math.floor((0, heartgas_1.hash01)(key + i * 5 + 2, c * 3 + 2) * g.laneCount)) : -1;
    let d;
    if (lane >= 0) {
        const side = (0, heartgas_1.hash01)(key + i * 5 + 3, c * 3 + 3) < 0.5 ? -1 : 1;
        const r = sphere(key + 99, i, c);
        d = unit3(side * g.lanes[lane * 3] + exports.UNLIT.spread * r[0], side * g.lanes[lane * 3 + 1] + exports.UNLIT.spread * r[1], side * g.lanes[lane * 3 + 2] + exports.UNLIT.spread * r[2]);
    }
    else
        d = sphere(key, i, c);
    g.dx[i] = d[0];
    g.dy[i] = d[1];
    g.dz[i] = d[2];
    g.lane[i] = lane;
    // The first deal lays the places out (the first `inside` within one reach, the rest out to `outTo`); a place dealt again starts at the far edge.
    const u = (0, heartgas_1.hash01)(key + i * 5 + 4, c * 3 + 4);
    g.rho[i] = first ? (i < exports.UNLIT.inside ? reach * (0.3 + 0.7 * u) : reach * (1 + (exports.UNLIT.outTo - 1) * u)) : reach * exports.UNLIT.outTo * (0.95 + 0.05 * u);
}
/** A new one for a galaxy: its places, lanes and streamers. `reach` is `HEARTGAS.reach x gulf`. */
function newUnlitGas(seed, reach) {
    const n = exports.UNLIT.places;
    const laneCount = exports.UNLIT.lanesLeast + Math.floor((0, heartgas_1.hash01)(seed + 41, 7) * (exports.UNLIT.lanesMost - exports.UNLIT.lanesLeast + 1));
    const lanes = new Float32Array(exports.UNLIT.lanesMost * 3);
    for (let k = 0; k < laneCount; k += 1) {
        const d = sphere(seed + 17, k, 3);
        lanes[k * 3] = d[0];
        lanes[k * 3 + 1] = d[1];
        lanes[k * 3 + 2] = d[2];
    }
    const g = {
        seed,
        was: 0,
        list: Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, size: 24, light: 1, ink: 0 })),
        dx: new Float32Array(n),
        dy: new Float32Array(n),
        dz: new Float32Array(n),
        rho: new Float32Array(n),
        lane: new Int8Array(n).fill(-1),
        cycle: new Uint32Array(n),
        lanes,
        laneCount,
        streams: (0, heartgas_1.newHeartGas)(n),
        normal: unit3(...sphere(seed + 5, 1, 1)),
        ripple: -1,
        phase: 'groove',
        speed: 0,
    };
    for (let i = 0; i < n; i += 1)
        deal(g, i, reach, true);
    return g;
}
/** The speed (units a second) of a place `rho` out from the heart, in this phase: 0.05 of the top in the groove; `top x (R / r) ^ 0.5` (at most 6 times) in the rush. */
function speedAt(phase, rho, reach, onLane) {
    const top = reach / exports.UNLIT.crossing;
    if (phase === 'groove')
        return top * exports.UNLIT.groove * (onLane ? exports.UNLIT.laneSpeed : 1);
    const fall = Math.min(exports.UNLIT.cap, Math.sqrt(reach / Math.max(1e-6, rho)));
    return top * fall * (onLane ? exports.UNLIT.laneSpeed : 1) * (phase === 'seed' ? exports.UNLIT.seed : 1);
}
/** The gulf round a heart of radius `r` (`cyclical/layout.ts`'s `gulfOf`: kept here so this file imports nothing of CYCLICAL's). */
const gulfOf = (r) => Math.max(6 * r, 240);
exports.gulfOf = gulfOf;
/**
 * How many times `HEARTGAS.inward` the streamers fall for `perSecond` of them to go down a second: worked out from how long one
 * takes from where it is dealt (half of `spread` in from the reach, on average) to the disc's edge by the disc's own law
 * (`spinAt`), with every slot falling. It depends on the heart's size. Until 2026-12-22 every heart began at one rate and was
 * steered every 4 seconds: a big one let 5 a second down in the groove and 60 in the rush for its first half minute, and a small
 * one swung up to 2.4, since a streamer takes some 24 seconds to show what a change of rate did.
 */
function rateFor(phase, r, reach, edge) {
    const from = reach * (1 - heartgas_1.HEARTGAS.spread / 2);
    const fall = ((2 / 3) * (from ** 1.5 - edge ** 1.5)) / (heartgas_1.HEARTGAS.inward * heartgas_1.HEARTGAS.spin * (heartgas_1.HEARTGAS.discIn * (0, heartgas_1.unitOf)(r)) ** 1.5);
    return (exports.UNLIT.perSecond[phase] * fall) / heartgas_1.HEARTGAS.most;
}
/** One frame: the places fall, the streamers stream, the well's ripple runs. Returns `g`. */
function stepUnlit(g, input) {
    const { heart } = input;
    const dt = input.gas ?? input.dt;
    const share = Math.max(0, Math.min(1, Number.isFinite(input.share) ? input.share : 0));
    const gulf = (0, exports.gulfOf)(heart.r);
    const reach = heartgas_1.HEARTGAS.reach * gulf;
    const edge = (0, heartgas_1.edgeOf)(heart.r, gulf);
    const phase = (0, exports.phaseOf)(share);
    g.phase = phase;
    // The well locks: heart rises above 0 (kept), one ripple from then (never again for a heart that falls and rises: only from none to some).
    if (g.was <= 0 && share > 0)
        g.ripple = 0;
    else if (g.ripple >= 0)
        g.ripple += dt;
    if (g.ripple > exports.UNLIT.rippleSeconds)
        g.ripple = -1;
    g.was = share;
    let sum = 0;
    for (let i = 0; i < exports.UNLIT.places; i += 1) {
        if (dt !== 0) {
            const v = speedAt(phase, g.rho[i], reach, g.lane[i] >= 0);
            const was = g.rho[i];
            g.rho[i] -= v * dt;
            sum += (was - g.rho[i]) / dt;
            if (g.rho[i] <= edge)
                deal(g, i, reach, false);
            else if (dt < 0 && g.rho[i] > reach * exports.UNLIT.outTo)
                g.rho[i] = edge * 1.02;
        }
        const w = g.list[i];
        w.x = heart.x + g.dx[i] * g.rho[i];
        w.y = heart.y + g.dy[i] * g.rho[i];
        w.z = heart.z + g.dz[i] * g.rho[i];
        w.light = 1;
        w.size = 24;
    }
    if (dt !== 0)
        g.speed = sum / exports.UNLIT.places;
    (0, heartgas_1.stepHeartGas)(g.streams, { heart, gulf, normal: g.normal, way: 1, dt: input.dt, gas: dt, share: 1, list: g.list, rate: rateFor(phase, heart.r, reach, edge) });
    return g;
}
/** Heat of something `rho` from the heart: its ink mixed toward white by `ease(1 - rho / (3 x ring))` (0 far out, 1 at the ring). */
function heatOf(rho, ring) {
    const k = Math.max(0, Math.min(1, 1 - rho / (3 * ring)));
    return k * k * (3 - 2 * k);
}
/** The ring's world radius: 1.6 times the hole's full drawn radius (`grandRadius(r)`, 5.6 r). */
const ringOf = (r) => exports.UNLIT.ring * 5.6 * r;
exports.ringOf = ringOf;
/** The ripple's world radius now, and how much of it is left (1 to 0), or null when none runs. */
function rippleOf(g, r) {
    if (g.ripple < 0)
        return null;
    const p = Math.max(0, Math.min(1, g.ripple / exports.UNLIT.rippleSeconds));
    const e = 1 - (1 - p) * (1 - p);
    return { radius: (0, exports.ringOf)(r) * (1 + (exports.UNLIT.rippleTo - 1) * e), left: 1 - p };
}
