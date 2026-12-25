"use strict";
/**
 * LIVING SKY part 7, THE GAS MOVES, AND KEEPS YOUR WAKE (`LIVING-SKY.md`): in the cloud you are in or nearest, the threads stream
 * slowly along the arm (never boiling in place, never jumping), and the clear air round you trails behind as a lane that fills in
 * over some seconds. Other clouds keep today's slow stir; with motion off neither happens.
 *
 * This file is the ARITHMETIC of both, pure (no clock, no Math.random, no noise, no colours, no engine). `flowAt` says, for one
 * sample of the cloud, where along the cloud's `along` its noise is to be read twice (two phases half a turn apart) and how much
 * of each read to take; the caller reads its own noise at (sample - along x shift) for each and blends by the weights.
 * `stepWake`/`wakeClearAt` keep the camera's last places and say how much of a sample's hollow they make; `nebulae.ts`
 * (GRAND NEBULAE's file) takes the union of that with the camera's own hollow (`CLEAR`). Only the one cloud calls either.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.newWake = exports.newFlow = exports.GASFLOW = void 0;
exports.flowAt = flowAt;
exports.stepWake = stepWake;
exports.wakeClearAt = wakeClearAt;
exports.GASFLOW = {
    /** A turn of the flow, in seconds, and its speed along `along`: this share of the cloud's size a second. */
    turn: 40,
    speed: 0.02,
    /** The sample's own number moves its phase by up to this much of a turn (more, and neighbours read places too far apart and the threads tear). */
    keySpread: 0.5,
    /** The wake: a place of the camera's kept every `every` seconds, up to `kept`, each shrinking to nothing by `life` seconds. */
    every: 1,
    kept: 6,
    life: 6,
    /** Inside this share of an old place's hollow the air is wholly clear; over the rest (its outer quarter) it thins smoothly to the hollow's edge, so the lane has a soft edge, not a hard one. */
    full: 0.75,
};
const newFlow = () => ({ shiftA: 0, shiftB: 0, weightA: 1, weightB: 0 });
exports.newFlow = newFlow;
/**
 * The two-phase flow: two reads of one noise, each sliding along `along` at `speed` x `size` a second and starting over after a
 * turn, half a turn apart, blended by `1 - |1 - 2 x phase|` so each is faded out as it starts over. `key`, from 0 to 1, is the
 * sample's own number: it moves that sample's phase by up to `keySpread` of a turn so the blend is not at its dullest everywhere at
 * once (no pulse shows). It must change SLOWLY across the cloud (the caller reads a coarse noise at the sample's place, a
 * wavelength of half the cloud or more): a key that jumps from sample to sample makes neighbours read distant places, and the
 * threads tear to grain.
 * `moving` false (motion off): no shift, one read.
 */
function flowAt(time, key, size, moving, out = (0, exports.newFlow)()) {
    if (!moving) {
        out.shiftA = 0;
        out.shiftB = 0;
        out.weightA = 1;
        out.weightB = 0;
        return out;
    }
    const a = (((time / exports.GASFLOW.turn + key * exports.GASFLOW.keySpread) % 1) + 1) % 1;
    const b = (a + 0.5) % 1;
    out.shiftA = a * exports.GASFLOW.turn * exports.GASFLOW.speed * size;
    out.shiftB = b * exports.GASFLOW.turn * exports.GASFLOW.speed * size;
    out.weightA = 1 - Math.abs(1 - 2 * a);
    out.weightB = 1 - Math.abs(1 - 2 * b);
    return out;
}
const newWake = () => ({
    x: new Float32Array(exports.GASFLOW.kept),
    y: new Float32Array(exports.GASFLOW.kept),
    z: new Float32Array(exports.GASFLOW.kept),
    age: new Float32Array(exports.GASFLOW.kept),
    n: 0,
    since: 0,
});
exports.newWake = newWake;
/** One step of `dt` seconds with the camera at (`x`, `y`, `z`): the places age and the oldest go; one is kept each `every` seconds. Motion off: the wake empties. */
function stepWake(w, x, y, z, dt, moving) {
    if (!moving) {
        w.n = 0;
        w.since = 0;
        return;
    }
    for (let i = 0; i < w.n; i += 1)
        w.age[i] += dt;
    let keep = 0;
    for (let i = 0; i < w.n; i += 1) {
        if (w.age[i] >= exports.GASFLOW.life)
            continue;
        w.x[keep] = w.x[i];
        w.y[keep] = w.y[i];
        w.z[keep] = w.z[i];
        w.age[keep] = w.age[i];
        keep += 1;
    }
    w.n = keep;
    w.since += dt;
    if (w.since >= exports.GASFLOW.every || w.n === 0) {
        w.since = 0;
        if (w.n === exports.GASFLOW.kept) {
            for (let i = 1; i < w.n; i += 1) {
                w.x[i - 1] = w.x[i];
                w.y[i - 1] = w.y[i];
                w.z[i - 1] = w.z[i];
                w.age[i - 1] = w.age[i];
            }
            w.n -= 1;
        }
        w.x[w.n] = x;
        w.y[w.n] = y;
        w.z[w.n] = z;
        w.age[w.n] = 0;
        w.n += 1;
    }
}
/**
 * How clear the wake leaves the air at (`px`, `py`, `pz`), 0 to 1: the union (the greatest) of the kept places' hollows, each of
 * radius `radius` x (1 - age / life): wholly clear inside `full` of that, thinning smoothly (a smoothstep) to nothing at its edge. `radius` is the hollow
 * the camera makes round itself (the caller's own `CLEAR` one).
 */
function wakeClearAt(w, px, py, pz, radius) {
    let clear = 0;
    for (let i = 0; i < w.n; i += 1) {
        const r = radius * (1 - w.age[i] / exports.GASFLOW.life);
        if (r <= 0)
            continue;
        const d = Math.hypot(px - w.x[i], py - w.y[i], pz - w.z[i]);
        if (d >= r)
            continue;
        const t = Math.min(1, (1 - d / r) / (1 - exports.GASFLOW.full));
        const c = t * t * (3 - 2 * t);
        if (c > clear)
            clear = c;
    }
    return clear;
}
