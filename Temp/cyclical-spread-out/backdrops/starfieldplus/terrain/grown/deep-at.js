"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deepAt = deepAt;
exports.openDoor = openDoor;
/**
 * THE LADDER'S LAND AS THE TILES READ IT (`ground.ts` `groundAt`, which calls this through `deep-switch.ts` once COUNTRY has been read): the height and slope of the finest pieces that are kept and that the eye
 * can use, and the river that runs there. Toward a neighbour that is not in yet a finer land goes out again as COUNTRY does. Nothing is grown by asking.
 */
const tiles_1 = require("../tiles");
const ball_1 = require("./ball");
const ask_1 = require("./ask");
const deep_1 = require("./deep");
const deep_switch_1 = require("./deep-switch");
const ground_1 = require("./ground");
const tiles_2 = require("../tiles");
/** A river is told of so many samples to either side; from so much water on one is drawn, at each fineness as COUNTRY has it: so many of its own samples. */
const REACH = 12;
const SQUARE = 8;
const SQUARES = ball_1.KEEPS / SQUARE;
const DRAWN = ball_1.ACROSS.map((_, l) => 2.5 * ground_1.UNIT * (ball_1.SIZE[l] / ball_1.SIZE[ball_1.FINEST]) * (ball_1.SIZE[l] / ball_1.SIZE[ball_1.FINEST]) * deep_1.RADIUS * deep_1.RADIUS);
const EACH = 8;
const known = new WeakMap();
const P = new Float64Array(3);
function linesOf(land, p) {
    const had = known.get(p);
    if (had !== undefined)
        return had;
    const o = (0, ball_1.whereIs)(p.name);
    const r = (0, deep_1.riversOf)(land, p.name);
    const at = [];
    const near = Array.from({ length: SQUARES * SQUARES }, () => []);
    for (let k = 0; k < r.length; k += deep_1.STRETCH) {
        if (r[k + 6] < DRAWN[o.l])
            continue;
        const n = at.length / EACH;
        for (const [u, v] of [[r[k], r[k + 1]], [r[k + 3], r[k + 4]]]) {
            (0, tiles_2.facePoint)(o.f, o.a0 + ((u - ball_1.EDGE) / ball_1.CORE) * o.side, o.b0 + ((v - ball_1.EDGE) / ball_1.CORE) * o.side, P);
            at.push(P[0], P[1], P[2]);
        }
        at.push(r[k + 6], (0, deep_1.channelOf)(land, r[k + 6], P[0], P[1], P[2]) / 2 / deep_1.RADIUS);
        const row = (v) => Math.max(0, Math.min(SQUARES - 1, Math.floor(v / SQUARE)));
        for (let y = row(Math.min(r[k + 1], r[k + 4]) - REACH); y <= row(Math.max(r[k + 1], r[k + 4]) + REACH); y += 1)
            for (let x = row(Math.min(r[k], r[k + 3]) - REACH); x <= row(Math.max(r[k], r[k + 3]) + REACH); x += 1)
                near[y * SQUARES + x].push(n);
    }
    const made = { at: Float64Array.from(at), near };
    known.set(p, made);
    return made;
}
/** The river nearest a place in a piece, into `UNDER` 4 and 5. None near: what COUNTRY said of one lies aside of its bed here, and is moved out of the way. */
function riverAt(land, p, l, u, v, x, y, z) {
    const { at, near } = linesOf(land, p);
    const list = near[Math.min(SQUARES - 1, Math.floor(v / SQUARE)) * SQUARES + Math.min(SQUARES - 1, Math.floor(u / SQUARE))];
    let best = REACH * ball_1.SIZE[l];
    let water = 0;
    // (By how far outside its water a place is: beside a great river a brook's line may be nearer.)
    let out = best;
    for (const n of list) {
        const o = n * EACH;
        const [ax, ay, az] = [at[o], at[o + 1], at[o + 2]];
        const [lx, ly, lz] = [at[o + 3] - ax, at[o + 4] - ay, at[o + 5] - az];
        let t = ((x - ax) * lx + (y - ay) * ly + (z - az) * lz) / (lx * lx + ly * ly + lz * lz || 1e-30);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const [ex, ey, ez] = [x - ax - lx * t, y - ay - ly * t, z - az - lz * t];
        const off = Math.sqrt(ex * ex + ey * ey + ez * ez);
        const past = off - at[o + 7];
        if (past >= out)
            continue;
        out = past;
        best = off;
        water = at[o + 6];
    }
    if (water > 0) {
        tiles_1.UNDER[4] = best;
        tiles_1.UNDER[5] = (0, deep_1.channelOf)(land, water, x, y, z) / 2 / deep_1.RADIUS;
        ground_1.RUNS.broad = (0, ground_1.widthOf)(water / (deep_1.RADIUS * deep_1.RADIUS));
    }
    else {
        if (ground_1.RUNS.broad === 0)
            ground_1.RUNS.broad = tiles_1.UNDER[5];
        if (tiles_1.UNDER[4] < best)
            tiles_1.UNDER[4] = best;
        if (tiles_1.UNDER[5] > best / 4)
            tiles_1.UNDER[5] = best / 4;
    }
}
function deepAt(land, x, y, z, wide) {
    const kept = land.deep;
    if (kept === undefined || kept.size === 0)
        return;
    const want = (0, ask_1.levelFor)(wide, ball_1.DEEPEST);
    let own = 0;
    for (let l = ball_1.FINEST + 1; l <= ball_1.DEEPEST && want > l - 1; l += 1) {
        const n = (0, ball_1.whoAt)(l, x, y, z);
        const p = kept.get(ball_1.WHO.name[0]);
        if (p === undefined)
            break;
        let t = (0, ground_1.sayOf)(kept, p.name, ball_1.WHO.x[0] - ball_1.EDGE, ball_1.WHO.y[0] - ball_1.EDGE);
        if (want < l)
            t *= want - l + 1;
        if (t <= 0)
            break;
        ground_1.S[0] = ground_1.S[1] = ground_1.S[2] = ground_1.S[3] = 0;
        let all = 0;
        for (let k = 0; k < n; k += 1)
            if (kept.has(ball_1.WHO.name[k]))
                all += ball_1.WHO.k[k];
        for (let k = 0; k < n; k += 1) {
            const o = kept.get(ball_1.WHO.name[k]);
            if (o !== undefined)
                (0, ground_1.curve)(o.h, 0, ball_1.KEEPS, ball_1.WHO.x[k], ball_1.WHO.y[k], (ball_1.CORE * ball_1.ACROSS[l]) / 2, (0, ball_1.faceIn)(o.name), x, y, z, ball_1.WHO.k[k] / all);
        }
        for (let k = 0; k < 4; k += 1)
            tiles_1.UNDER[k] += (ground_1.S[k] / deep_1.METRES - tiles_1.UNDER[k]) * t;
        if (t > own)
            own = t;
        if (t >= 0.5)
            riverAt(land, p, l, ball_1.WHO.x[0], ball_1.WHO.y[0], x, y, z);
    }
    // (The world's own fine noise is laid on COUNTRY by this number, `tiles.ts` `fineOver`: where the ladder has the say its ground is there already.)
    if (own > 0 && tiles_1.UNDER[6] > 1)
        tiles_1.UNDER[6] = 1 + (tiles_1.UNDER[6] - 1) * (1 - own);
}
function openDoor() {
    deep_switch_1.DOOR.steps = deep_1.deepSteps;
    deep_switch_1.DOOR.at = deepAt;
}
