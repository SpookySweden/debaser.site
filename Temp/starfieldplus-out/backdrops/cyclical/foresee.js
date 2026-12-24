"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TIME_MOST = exports.COMING_MOST = exports.FLY_NEAR = exports.FLY_MOST = exports.TRAVEL = exports.STRIDE_MOST = exports.BUDGET_MS = exports.LEAD = void 0;
exports.strideFor = strideFor;
exports.newForesight = newForesight;
exports.lumpsCrash = lumpsCrash;
exports.dropForesight = dropForesight;
exports.stepForesight = stepForesight;
exports.comingOf = comingOf;
const powers_1 = require("../starfieldplus/powers");
const crash_log_1 = require("./crash-log");
const wreckage_1 = require("./crowd/wreckage");
const debris_1 = require("./debris");
const live_step_1 = require("./live-step");
/**
 * PORTABLE: CRASH MARKS X2 (TURNS-AND-CRASHES.md), FORESIGHT: where and when the crashes that are coming will happen, so a thin
 * red x can stand there counting down (Luke, 2026-12-11: "a subtle red x ... to represent future or past collisions").
 *
 * One scratch copy of the galaxy's sandbox is flown AHEAD of the real one by the real stepper (`stepSandbox`: the same two
 * substeps, the same collision code, the same fixed step), so nothing can disagree: until a hand changes something, the real
 * world arrives where the copy went. The copy tells every crash it meets through its own `onCrash`, and a crash's outcome is
 * applied in the copy too (the merge; a fast one's twelve lumps, without grains, which pull nothing), so a second crash after
 * a first is still right.
 *
 *  - How far: `LEAD` steps (a minute of the real clock at 60 a second), a step being what the real step takes. The copy flies
 *    in slices, at least one step a frame (so it never falls behind the real one) and more while the frame's budget lasts
 *    (`BUDGET_MS`): when it falls behind (many bodies, fast TIME) the lead is shorter, a mark comes later, never wrong.
 *    TIME `TIME_MOST` times and over, or the clock stopped or reversed, or a body in the hand: nothing flies, no marks.
 *  - Which bodies: every free body up to `FLY_MOST`; past that the ones looked at first, then the heaviest within
 *    `FLY_NEAR` of the camera. A partial flight leaves the rest out (their pull too), so its marks say ABOUT (`about`).
 *  - When it starts over (an epoch): nothing here is told what changed. Each frame the real sandbox's signature (where the
 *    bodies flown are, how many live, the next number to hand out, the systems' growth and push) is held to what the copy had
 *    at that same step; a mismatch (a grab, a throw, an add, NOVA, WELL, EDIT, a rewind, CLEAR, TIME changing, anything)
 *    begins again from the real world as it is. The old marks go from the list, and the thinning rule fades them over 0.3 s.
 *
 * Pure: no DOM, no Math.random, no clock of its own (the caller's `clock`). Nothing is allocated for a frame or for a flight
 * once the pools have grown (the copy's bodies, the arrays, the sets): only what a crash it finds makes (its record, its lumps).
 */
/** Steps flown ahead of the real one at most (a minute at 60 a second), and what is kept of them in the ring. */
exports.LEAD = 3600;
const RING = 4096;
/** The time a frame foresight may take (ms), once it is caught up. */
exports.BUDGET_MS = 0.4;
/**
 * A galaxy of hundreds of systems makes one step cost a millisecond or more, over the budget: the copy then takes bigger steps,
 * each `stride` real ones (never over STRIDE_MOST), and flies on only some frames, so its lead still grows and the cost stays near the budget.
 */
exports.STRIDE_MOST = 12;
function strideFor(cost) {
    // A step over half the budget cannot be flown twice in a frame: no lead would grow. Bigger steps do.
    return cost <= exports.BUDGET_MS / 2 ? 1 : Math.min(exports.STRIDE_MOST, 2 * Math.ceil(cost / exports.BUDGET_MS));
}
/** A body may travel this far (units) in one of the copy's steps: past that it could jump clean through another and a crash would go unseen. */
exports.TRAVEL = 0.5;
/** The most real steps one copy's step may cover so the fastest of the bodies flown travels no more than TRAVEL. */
function reach(bodies, dt) {
    let fast = 0;
    for (const b of bodies)
        if (b.alive)
            fast = Math.max(fast, b.vx * b.vx + b.vy * b.vy + b.vz * b.vz);
    // Twice the speed now: what falls inward is faster by the time it arrives.
    const per = 2 * Math.sqrt(fast) * Math.abs(dt);
    return per <= exports.TRAVEL / exports.STRIDE_MOST ? exports.STRIDE_MOST : Math.max(1, Math.floor(exports.TRAVEL / per));
}
/** Free bodies flown whole; past that the ones looked at, then the heaviest within `FLY_NEAR` of the camera. */
exports.FLY_MOST = 64;
exports.FLY_NEAR = 900;
/** The most crashes kept. */
exports.COMING_MOST = 64;
/** TIME this many times and over: nothing could be read, no red marks. */
exports.TIME_MOST = 100;
/** A signature that is off by more than this is a different world (flown whole: nothing should be off at all; partial: the left-out bodies pull a little). */
const SAME = 1e-6;
const SAME_ABOUT = 0.5;
/** Big steps drift from the real ones a little (the copy and the world integrate differently): a coarse flight holds to this much, still far less than a throw or a push makes. */
const SAME_COARSE = 5e-4;
function newForesight() {
    const hearts = [];
    const fs = {
        sb: (0, powers_1.newSandbox)(),
        well: { x: 0, y: 0, z: 0 },
        hearts,
        stepper: (0, live_step_1.makeLiveStepper)({ hearts, quiet: true }),
        live: false,
        epoch: 0,
        k: 0,
        real: 0,
        dt: 0,
        count: 0,
        shown: 0,
        pull: 0,
        tPer: 0,
        lastT: Number.NaN,
        about: false,
        flying: new Uint8Array(1024),
        flyingN: 0,
        pool: [],
        sigPos: new Float64Array(RING),
        sigSys: new Float64Array(RING),
        sigAlive: new Int32Array(RING),
        sigNext: new Int32Array(RING),
        coming: [],
        lumps: new Set(),
        seq: 0,
        crowdOn: false,
        systems: [],
        random: () => 0.5,
        cost: 0,
        stride: 1,
        strideCost: 1,
        flown: 0,
    };
    fs.sb.onCrash = (e) => hear(fs, e);
    fs.sb.crash = lumpsCrash(() => fs.crowdOn);
    return fs;
}
/** The crowd's rule without the grains (`crowdCrash`, which has them): a fast crash of a body heavy enough leaves twelve lumps. The copy's own; a check sets it on a real sandbox to hold the two together. */
function lumpsCrash(on) {
    return (sb, big, small, fast) => {
        if (!fast || !on() || small.m < wreckage_1.WRECK_FROM || sb.free.length + debris_1.DEBRIS_COUNT > sb.mostFree)
            return false;
        const left = (0, debris_1.shed)({ a: big, b: small });
        if (!left.fast)
            return false;
        const wreck = (0, wreckage_1.wreckage)(left, { share: 0 });
        small.alive = false;
        const { remnant } = wreck;
        [big.x, big.y, big.z, big.m] = [remnant.x, remnant.y, remnant.z, remnant.m];
        [big.vx, big.vy, big.vz, big.r] = [remnant.vx ?? 0, remnant.vy ?? 0, remnant.vz ?? 0, remnant.r ?? big.r];
        for (const lump of wreck.lumps)
            (0, powers_1.addFree)(sb, powers_1.PLANET, lump, { x: lump.vx ?? 0, y: lump.vy ?? 0, z: lump.vz ?? 0 }, lump.m, lump.r ?? 0.05, small.tone, 0);
        return true;
    };
}
/** The copy met a crash: written as a coming one, at the step it happens in. */
function hear(fs, e) {
    if (fs.coming.length >= exports.COMING_MOST)
        return;
    fs.seq += 1;
    const rec = (0, crash_log_1.describe)(fs.lumps, fs.sb, fs.systems, 0, 0, fs.seq, e);
    for (const key of rec.made)
        fs.lumps.add(key);
    const c = (0, crash_log_1.candidateOf)(rec);
    c.soon = true;
    c.key = `x${rec.heavy.key}.${rec.light.key}`;
    if (fs.about)
        c.about = true;
    fs.coming.push({ k: fs.k + fs.stride, c });
}
/** A signature of a sandbox: where the bodies flown are, how many of them live, the next number, the systems. */
function sign(sb, flying, count, out) {
    let pos = 0;
    let alive = 0;
    for (const b of sb.free) {
        if (!b.alive || b.id === undefined || b.id >= flying.length || flying[b.id] === 0)
            continue;
        pos += b.x + b.y * 1.3 + b.z * 1.7;
        alive += 1;
    }
    let sys = 0;
    for (let k = 0; k < count; k += 1)
        sys += sb.grown[k] + sb.how[k] + sb.off[k * 3] + sb.off[k * 3 + 1] * 1.3 + sb.off[k * 3 + 2] * 1.7;
    if (sb.well !== null)
        sys += sb.well.x + sb.well.y + sb.well.z + 1e5;
    out.pos = pos;
    out.sys = sys;
    out.alive = alive;
    out.next = sb.nextId ?? 0;
}
const sig = { pos: 0, sys: 0, alive: 0, next: 0 };
function put(fs, at) {
    sign(fs.sb, fs.flying, fs.count, sig);
    const i = at % RING;
    fs.sigPos[i] = sig.pos;
    fs.sigSys[i] = sig.sys;
    fs.sigAlive[i] = sig.alive;
    fs.sigNext[i] = sig.next;
}
/** Which free bodies are flown: all up to FLY_MOST; past that the looked-at, then the heaviest near the camera. */
function choose(L, out) {
    out.length = 0;
    const free = L.sb.free;
    if (free.length <= exports.FLY_MOST) {
        for (const b of free)
            if (b.alive)
                out.push(b);
        return false;
    }
    taken.clear();
    nearby.length = 0;
    const looked = L.looked();
    for (const b of free) {
        if (b.alive && b.id !== undefined && looked.includes(b.id) && out.length < exports.FLY_MOST) {
            out.push(b);
            taken.add(b);
        }
    }
    const c = L.camera;
    for (const b of free)
        if (b.alive && !taken.has(b) && (b.x - c.x) ** 2 + (b.y - c.y) ** 2 + (b.z - c.z) ** 2 <= exports.FLY_NEAR * exports.FLY_NEAR)
            nearby.push(b);
    nearby.sort(byMass);
    for (let i = 0; i < nearby.length && out.length < exports.FLY_MOST; i += 1)
        out.push(nearby[i]);
    nearby.length = 0;
    taken.clear();
    return true;
}
const picked = [];
const taken = new Set();
const nearby = [];
const byMass = (p, q) => q.m - p.m;
function blank() {
    return { kind: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, m: 0, r: 0, tone: 0, heat: 0, lx: 0, ly: 1, lz: 0, alive: true, sx: Number.NaN, sy: Number.NaN, sr: 0 };
}
/** A copy of a body into a pooled one (every field, the number and the planet it came from too). */
function copyFree(to, from) {
    to.kind = from.kind;
    to.x = from.x;
    to.y = from.y;
    to.z = from.z;
    to.vx = from.vx;
    to.vy = from.vy;
    to.vz = from.vz;
    to.m = from.m;
    to.r = from.r;
    to.tone = from.tone;
    to.heat = from.heat;
    to.lx = from.lx;
    to.ly = from.ly;
    to.lz = from.lz;
    to.alive = from.alive;
    to.sx = from.sx;
    to.sy = from.sy;
    to.sr = from.sr;
    to.id = from.id;
    to.from = from.from;
}
/** Starts a flight from the real world as it is now. */
function begin(fs, L) {
    const s = fs.sb;
    const sb = L.sb;
    fs.epoch += 1;
    fs.live = true;
    fs.k = 0;
    fs.real = 0;
    fs.dt = L.dt;
    fs.count = L.count;
    fs.shown = L.shown;
    fs.pull = L.pull;
    fs.tPer = Number.isFinite(fs.lastT) && L.t > fs.lastT ? L.t - fs.lastT : L.dt;
    fs.coming.length = 0;
    fs.seq = 0;
    fs.crowdOn = L.crowdOn;
    fs.systems = L.systems;
    fs.lumps.clear();
    for (const key of L.log.lumps)
        fs.lumps.add(key);
    s.edge = sb.edge;
    s.mostFree = sb.mostFree;
    s.nextId = sb.nextId;
    s.touched = true;
    s.off.set(sb.off);
    s.vel.set(sb.vel);
    s.how.set(sb.how);
    s.grown.set(sb.grown);
    s.moving.length = sb.moving.length;
    for (let i = 0; i < sb.moving.length; i += 1)
        s.moving[i] = sb.moving[i];
    if (sb.well !== null) {
        fs.well.x = sb.well.x;
        fs.well.y = sb.well.y;
        fs.well.z = sb.well.z;
        s.well = fs.well;
    }
    else
        s.well = null;
    s.grab = null;
    s.sparks.fill(0);
    s.sparkNext = 0;
    s.flashes.length = 0;
    fs.about = choose(L, picked);
    fs.flying.fill(0);
    fs.flyingN = 0;
    let top = 0;
    for (let i = 0; i < picked.length; i += 1)
        if ((picked[i].id ?? 0) > top)
            top = picked[i].id ?? 0;
    if (top >= fs.flying.length)
        fs.flying = new Uint8Array((top + 1) * 2);
    s.free.length = picked.length;
    for (let i = 0; i < picked.length; i += 1) {
        const copy = fs.pool[i] ?? (fs.pool[i] = blank());
        copyFree(copy, picked[i]);
        s.free[i] = copy;
        if (copy.id !== undefined) {
            fs.flying[copy.id] = 1;
            fs.flyingN += 1;
        }
    }
    fs.hearts.length = L.hearts.length;
    for (let i = 0; i < L.hearts.length; i += 1)
        fs.hearts[i] = L.hearts[i];
    picked.length = 0;
    fs.strideCost = strideFor(fs.cost);
    fs.stride = Math.min(fs.strideCost, reach(s.free, fs.dt));
    put(fs, 0);
}
/** Whether the real world is where the copy was at the same step. */
function same(fs, L) {
    if (fs.dt !== L.dt || fs.count !== L.count || fs.shown !== L.shown || fs.pull !== L.pull || fs.crowdOn !== L.crowdOn)
        return false;
    // The copy's signature is written every `stride` steps: between them there is nothing to hold it to.
    if (fs.real % fs.stride !== 0)
        return true;
    sign(L.sb, fs.flying, L.count, sig);
    const i = fs.real % RING;
    if (sig.alive !== fs.sigAlive[i] || sig.next !== fs.sigNext[i])
        return false;
    const tol = fs.about ? SAME_ABOUT : fs.stride > 1 ? SAME_COARSE : SAME;
    return Math.abs(sig.pos - fs.sigPos[i]) <= tol * Math.max(1, Math.abs(sig.pos)) && Math.abs(sig.sys - fs.sigSys[i]) <= tol * Math.max(1, Math.abs(sig.sys));
}
/** Nothing flies: the flight is dropped and its marks leave the list. */
function dropForesight(fs) {
    fs.live = false;
    fs.coming.length = 0;
    fs.lastT = Number.NaN;
}
/**
 * One frame, after the real galaxy's step: checks the copy still matches the real world, starts it again if not, and flies it
 * on (at least one step; more while the budget lasts) up to LEAD steps ahead of the real one.
 */
function stepForesight(fs, L) {
    const stopped = !(L.dt > 0) || L.dt * 60 >= exports.TIME_MOST || !L.sb.touched || L.sb.grab !== null || L.rushing === true || L.count < 1;
    if (stopped) {
        dropForesight(fs);
        return;
    }
    if (fs.live) {
        if (L.held !== true)
            fs.real += 1;
        if (fs.real > fs.k || !same(fs, L))
            fs.live = false;
    }
    if (!fs.live)
        begin(fs, L);
    else if (Number.isFinite(fs.lastT) && L.t > fs.lastT)
        fs.tPer = L.t - fs.lastT;
    fs.lastT = L.t;
    // Held, the real one never catches up: past LEAD the copy would fly on into its own place in the ring, and every mark be dropped.
    if (L.held === true && fs.k >= fs.real + exports.LEAD)
        return;
    const stepper = L.sb.stepper === null ? powers_1.ownStep : fs.stepper;
    fs.sb.stepper = stepper;
    const s = fs.sb;
    const stride = fs.stride;
    // Dear steps: fly on some frames only (the copy stays ahead, the average cost stays near the budget).
    if (stride > 1 && fs.k > fs.real + stride && fs.real % Math.max(1, Math.ceil(fs.cost / exports.BUDGET_MS)) !== 0)
        return;
    const want = Math.ceil((fs.real + exports.LEAD - fs.k) / stride);
    const from = L.clock();
    let flown = 0;
    do {
        const t = L.t + (fs.k + stride - fs.real) * fs.tPer;
        (0, powers_1.stepSandbox)(s, L.systems, fs.count, fs.shown, t, fs.dt * stride, fs.pull, fs.random);
        fs.k += stride;
        fs.flown += 1;
        put(fs, fs.k);
        flown += 1;
    } while (flown < want && L.clock() - from + fs.cost < exports.BUDGET_MS);
    const per = (L.clock() - from) / flown;
    fs.cost = fs.cost === 0 ? per : fs.cost * 0.8 + per * 0.2;
    // Dearer than the flight was begun for: begin again with bigger steps.
    if (strideFor(fs.cost) > fs.strideCost)
        fs.live = false;
}
/** The coming crashes as candidates, their time in the galaxy's time (`now`: its time now), those the real world has not reached yet. */
function comingOf(fs, now, out = []) {
    out.length = 0;
    if (!fs.live)
        return out;
    for (const { k, c } of fs.coming) {
        if (k <= fs.real)
            continue;
        out.push({ ...c, t: now + (k - fs.real) * fs.tPer });
    }
    return out;
}
