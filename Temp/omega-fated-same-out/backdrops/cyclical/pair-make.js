"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shownOf = exports.isTail = exports.hostOf = exports.ease = exports.UNIT = exports.MAKE = void 0;
exports.discLeft = discLeft;
exports.seedsOf = seedsOf;
exports.axesOf = axesOf;
exports.planPair = planPair;
exports.makePair = makePair;
exports.grainInto = grainInto;
exports.toScreen = toScreen;
exports.runPair = runPair;
const fold_1 = require("./fold");
const layout_1 = require("./layout");
const rails_1 = require("./rails");
const stamps_1 = require("./stamps");
const surroundings_1 = require("./surroundings");
const tide_1 = require("./tide");
exports.MAKE = {
    /** The most grains a galaxy has (a spiral 200 cells wide shows about this many cells). */
    grains: 4096,
    /** The key moments a whole event has: a grain is worked out at these and moves evenly between them. */
    keys: 1920,
    /** The moment the last of the tails is home (the event ends at 1). */
    home: 1.3,
    /** Star-steps, and grain reads, to a slice. */
    slice: { tide: 1500, grains: 40 },
    /** Tries of a grain's place, and cells of the last stamp, to a slice. */
    deal: 800,
    cells: 400,
    /** How far a grain may be dealt off its even place (radii). */
    stray: 0.07,
    /** The nearest the hearts come at the first pass, in mean radii: least and most, by seed. */
    gap: [1.25, 1.75],
    /** How far apart they start (and swing back to), in disc widths: least and most. */
    apart: [1.4, 2],
    /** How many leans of the pass's plane are dealt, the best of them taken. */
    leans: 4,
};
/** The host's radius in the tide's units (a spiral's own). */
exports.UNIT = 2200;
const luck = (...parts) => (0, rails_1.hash)(...parts) / 4294967296;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ease = (x) => clamp01(x) ** 2 * (3 - 2 * clamp01(x));
exports.ease = ease;
const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
/**
 * HOW MUCH OF THE DISC IS LEFT (0.05 to 0.9): one number for the fold. `ratio` the lighter's mass over the heavier's, `gas` 0 to 1 (gas
 * settles into a disc again), `spin` -1 to 1 (1: the disc turns with the pass, in its plane, and is torn the most), `gap` the closest
 * pass in mean radii (nearer is worse), `age` 0 to 1 (an old disc has little to build again from).
 */
function discLeft(p) {
    const blow = Math.pow(clamp01(p.ratio), 0.7);
    const lost = blow * (1.08 - 0.62 * clamp01(p.gas)) * (1 + 0.22 * p.spin) * (1 + 0.45 * (1.5 - p.gap)) * (0.85 + 0.3 * clamp01(p.age));
    return Math.max(0.05, Math.min(0.9, 1 - lost));
}
/** Deal `n` grains out of a stamp: thick where it is thick, evenly spread (a low-discrepancy sequence, not a dice). */
function seedsOf(stamp, n) {
    const work = dealing(stamp, n);
    for (;;) {
        const r = work.next();
        if (r.done === true)
            return r.value;
    }
}
/** `seedsOf` in slices of `MAKE.deal` tries. */
function* dealing(stamp, n) {
    const out = { n, u: new Float32Array(n), v: new Float32Array(n), tone: new Uint8Array(n), shift: new Int8Array(n), luck: new Uint8Array(n), lit: 0 };
    const cos = Math.cos(stamp.tilt);
    const sin = Math.sin(stamp.tilt);
    let sum = 0;
    for (let k = 0; k < stamp.dens.length; k += 1)
        sum += stamp.dens[k] / 255;
    out.lit = sum / (stamp.half * stamp.half);
    // (Three numbers a try, each the multiples of a power of one irrational: any run of them covers the box evenly.)
    const from = luck(stamp.seed, 0x91);
    let i = 0;
    for (let t = 0; i < n && t < n * 400; t += 1) {
        if (t % exports.MAKE.deal === exports.MAKE.deal - 1)
            yield i;
        // (Each a hair off its even place: seen big, as one going by in front of the view is, the evenness itself was stripes.)
        const u = 2 * ((from + (t + 1) * 0.8191725133961645) % 1) - 1 + exports.MAKE.stray * (luck(stamp.seed, 0x94, t) - 0.5);
        const v = 2 * ((from + (t + 1) * 0.6710436067037893) % 1) - 1 + exports.MAKE.stray * (luck(stamp.seed, 0x95, t) - 0.5);
        const want = (from + (t + 1) * 0.5497004779019703) % 1;
        if (u * u + v * v >= 1)
            continue;
        const x = u * cos - v * stamp.flat * sin;
        const y = u * sin + v * stamp.flat * cos;
        const at = Math.round(stamp.half + y * stamp.half) * stamp.n + Math.round(stamp.half + x * stamp.half);
        const d = stamp.dens[at];
        if (d === 0 || d / 255 <= want)
            continue;
        out.u[i] = u;
        out.v[i] = v;
        out.tone[i] = d >= 180 ? 3 : d >= 90 ? 2 : 1;
        out.shift[i] = stamp.shift[at];
        out.luck[i] = (0, rails_1.hash)(stamp.seed, 0x92, i) & 255;
        i += 1;
    }
    out.n = i;
    return out;
}
/** A disc's axes on the screen: along its long axis, up out of it, across it. */
function axesOf(flat, tilt, side) {
    const c = Math.cos(tilt);
    const s = Math.sin(tilt);
    const x = [c, s, 0];
    const z = [-s * flat, c * flat, side * Math.sqrt(Math.max(0, 1 - flat * flat))];
    return [x, cross(z, x), z];
}
/** Which way a galaxy as it is stamped turns (`makeStamp`'s `sense`), in its own oval: a spiral trails its arms; a round one has no one way, and answers a pass as a disc turning against it does (no thin tails). */
function turnOf(b) {
    if (b.kind !== 'spiral')
        return 0;
    const arms = (0, layout_1.armsOf)(b.kind, b.seed);
    return (0, layout_1.armAngle)(arms, 0, 0.8 * layout_1.RADIUS.spiral, 1) - (0, layout_1.armAngle)(arms, 0, 0.4 * layout_1.RADIUS.spiral, 1) >= 0 ? -1 : 1;
}
const mass = (b) => surroundings_1.SURROUND.weights[b.kind] * b.size * b.size;
/** Which of two is the host, the heavier: 0 or 1 (the first on a tie). */
const hostOf = (a, b) => (mass(b) > mass(a) ? 1 : 0);
exports.hostOf = hostOf;
function planPair(ask) {
    const swapped = (0, exports.hostOf)(ask.a, ask.b) === 1;
    const bodies = swapped ? [ask.b, ask.a] : [ask.a, ask.b];
    const long = Math.hypot(ask.dx, ask.dy) || 1;
    const way = swapped ? -1 / long : 1 / long;
    const seed = (0, rails_1.hash)(0x6d65, bodies[0].seed, bodies[1].seed);
    const radii = [exports.UNIT, (exports.UNIT * bodies[1].cells) / bodies[0].cells];
    const mean = (radii[0] + radii[1]) / 2;
    const ratio = mass(bodies[1]) / mass(bodies[0]);
    // The pass's plane: it holds the line the two stand on (the path starts along minus x) and leans to you by a seeded angle. Of the few
    // angles dealt, the one the discs lie nearest is taken: a great collision is one that throws tails. Which side of each disc is the far
    // one is not to be seen on the map, so that is dealt too, and the way they pass is the one the heavier turns with, more or less.
    const ax = [-ask.dx * way, -ask.dy * way, 0];
    const laid = bodies.map((b, d) => {
        const side = luck(seed, 3, d) < 0.5 ? 1 : -1;
        return { side, own: axesOf(b.flat, b.tilt, side), turn: turnOf(b) };
    });
    let best = -1;
    let along = 0;
    let axes = [ax, ax, ax];
    for (let q = 0; q < exports.MAKE.leans; q += 1) {
        const lean = (0.3 + 0.75 * luck(seed, 1, q)) * (luck(seed, 2, q) < 0.5 ? 1 : -1);
        const z = [-ax[1] * Math.cos(lean), ax[0] * Math.cos(lean), Math.sin(lean)];
        const y = cross(z, ax);
        const sum = laid[0].turn * dot(laid[0].own[1], y) + ratio * laid[1].turn * dot(laid[1].own[1], y);
        if (Math.abs(sum) <= best)
            continue;
        best = Math.abs(sum);
        along = sum;
        axes = [ax, y, z];
    }
    const lay = laid.map((l) => ({ ...l, up: dot(l.own[1], axes[1]) }));
    const sense = along >= 0 ? 1 : -1;
    const gap = exports.MAKE.gap[0] + (exports.MAKE.gap[1] - exports.MAKE.gap[0]) * luck(seed, 4);
    const apart = Math.max(exports.MAKE.apart[0], Math.min(exports.MAKE.apart[1], ((long / bodies[0].cells) * exports.UNIT) / (2 * mean)));
    const swing = (0, tide_1.swingPath)({ a: { mass: 1, radius: radii[0] }, b: { mass: ratio, radius: radii[1] }, sense, form: ask.short ? 'short' : 'long', gap, apart });
    return { swapped, bodies, seed, radii, ratio, heavy: 1 / (1 + ratio), lay, axes, sense, gap, swing };
}
/** Make a pair: a generator, so no slice is long. It yields the pieces of work done so far. (`plan`: the pair's, if it is known already.) */
function* makePair(ask, plan = planPair(ask)) {
    const { swapped, bodies, seed, radii, ratio, lay, axes, sense, gap, swing } = plan;
    yield 0;
    const stamps = [];
    for (const b of bodies) {
        stamps.push((0, stamps_1.makeStamp)((0, stamps_1.lookOf)(b.kind), b.kind, b.seed, stamps_1.STAMPS.half, b.flat, b.tilt));
        yield 0;
    }
    const dealt = [];
    for (const stamp of stamps) {
        dealt.push(yield* dealing(stamp, exports.MAKE.grains));
        yield 0;
    }
    const sides = bodies.map((body, d) => {
        const { own, side, turn, up } = lay[d];
        // The disc's up in the pass's frame gives its tilt and bearing (tide.ts: Ry(bearing) . Rx(tilt)); what is left is a turn of its own angle.
        const w = (p) => [dot(p, axes[0]), dot(p, axes[1]), dot(p, axes[2])];
        const upW = w(own[1]);
        const lng = w(own[0]);
        const tilt = Math.acos(Math.max(-1, Math.min(1, upW[1])));
        const bearing = Math.atan2(upW[0], upW[2]);
        const cb = Math.cos(bearing);
        const sb = Math.sin(bearing);
        const z1 = lng[0] * sb + lng[2] * cb;
        const phase = Math.atan2(-lng[1] * Math.sin(tilt) + z1 * Math.cos(tilt), lng[0] * cb - lng[2] * sb);
        const seeds = dealt[d];
        const radius = radii[d];
        const grains = { n: seeds.n, x: new Float32Array(seeds.n), y: new Float32Array(seeds.n), z: new Float32Array(seeds.n) };
        for (let i = 0; i < seeds.n; i += 1) {
            grains.x[i] = radius * (seeds.u[i] * Math.cos(phase) - seeds.v[i] * Math.sin(phase));
            grains.z[i] = radius * (seeds.u[i] * Math.sin(phase) + seeds.v[i] * Math.cos(phase));
        }
        const against = up * sense > 0 ? -1 : 1;
        return { body, seeds, radius, phase, side, grains, disc: { mass: d === 0 ? 1 : ratio, radius, turn: turn === 0 ? against : turn, tilt, bearing, seed: body.seed >>> 0 } };
    });
    yield 1;
    let done = 1;
    function* through(work) {
        for (;;) {
            const r = work.next();
            if (r.done === true)
                return r.value;
            yield (done += 1);
        }
    }
    const m = swing.moments;
    const discs = [sides[0].disc, sides[1].disc];
    const tide = yield* through((0, tide_1.makeTide)(discs[0], discs[1], swing.path, swing.length, exports.MAKE.slice.tide, [], m.fold, swing.mean));
    const fate = yield* through((0, tide_1.fateSteps)(tide, { pass1: m.pass1, pass2: m.pass2, apo: m.apo }));
    // (A round host has no disc to lose: it stays as it is.)
    const kept = bodies[0].kind !== 'spiral' ? 0.9 : discLeft({ ratio, gas: ask.gas, spin: discs[0].turn * sense * lay[0].up, gap, age: ask.age });
    const rem = yield* through((0, fold_1.remnantOf)(tide, { discs, fate, swing, seed, kept, grains: [sides[0].grains, sides[1].grains], fEnd: exports.MAKE.home }, exports.MAKE.slice.grains));
    const pair = { ask, swapped, sides, axes, swing, tide, fate, rem, left: { stamp: stamps[0], grown: 1 }, kept, heavy: plan.heavy, slots: [], bytes: 0 };
    pair.left = yield* through(leftOf(pair));
    const each = (s) => s.seeds.n * (4 * 2 + 3 + 12);
    const slot = 3 * 16 * (sides[0].seeds.n + sides[1].seeds.n);
    pair.bytes = tide.bytes + rem.bytes + each(sides[0]) + each(sides[1]) + slot + pair.left.stamp.dens.byteLength * 2;
    return pair;
}
const G = [0, 0, 0, 1];
/** Grain `i` of side `d` at moment `f`: its place in its disc's own frame, in its disc's radius, and its light, into `out` at `at`. */
function grainInto(pair, f, d, i, out, at) {
    const s = pair.sides[d];
    (0, fold_1.foldGrainAt)(pair.tide, pair.rem, f, d, i, G);
    out[at] = (s.grains.x[i] + G[0]) / s.radius;
    out[at + 1] = (s.grains.y[i] + G[1]) / s.radius;
    out[at + 2] = (s.grains.z[i] + G[2]) / s.radius;
    out[at + 3] = G[3];
}
/** The nine numbers that carry a side's own frame to the screen, for an oval of this flatness and tilt now. */
function toScreen(s, flat, tilt) {
    const [x, y, z] = axesOf(flat, tilt, s.side);
    const c = Math.cos(s.phase);
    const n = Math.sin(s.phase);
    // (Own angle less the phase is the oval's own angle.)
    return [0, 1, 2].flatMap((q) => [x[q] * c - z[q] * n, y[q], x[q] * n + z[q] * c]);
}
/** Whether a grain is a tail's: it is still on its way home when the event ends. */
const isTail = (pair, d, i) => pair.rem.gk[d][i] === fold_1.KIND.stream;
exports.isTail = isTail;
/** How many of a side's grains an oval `cells` long shows: as many as cells its stamp lights, and a few for those that fall on one another. */
const shownOf = (s, cells) => Math.min(s.seeds.n, Math.max(1, Math.round(DEAL * s.seeds.lit * cells * cells)));
exports.shownOf = shownOf;
const DEAL = 1.3;
/**
 * THE GALAXY THAT IS LEFT, as a stamp: the fold's own last moment (every grain but the tails') counted into a small map, its oval taken from how
 * the grains lie, each cell half its own count and half its ring's (a few thousand grains are too few to be smooth). Thickness is the
 * chance that a cell holds a grain, so the stamp lights as many cells as the grains did.
 */
function* leftOf(pair) {
    const px = [];
    const py = [];
    const pw = [];
    const p = new Float64Array(4);
    let [xx, xy, yy] = [0, 0, 0];
    for (const d of [0, 1]) {
        const s = pair.sides[d];
        const m = toScreen(s, s.body.flat, s.body.tilt);
        const scale = s.radius / exports.UNIT;
        // (A grain stands for so many cells of an oval of long half 1.)
        const weight = (DEAL * s.seeds.lit * scale * scale) / s.seeds.n;
        for (let i = 0; i < s.seeds.n; i += 1) {
            if (i % exports.MAKE.slice.grains === exports.MAKE.slice.grains - 1)
                yield i;
            if ((0, exports.isTail)(pair, d, i))
                continue;
            grainInto(pair, 1, d, i, p, 0);
            const x = (m[0] * p[0] + m[1] * p[1] + m[2] * p[2]) * scale;
            const y = (m[3] * p[0] + m[4] * p[1] + m[5] * p[2]) * scale;
            px.push(x);
            py.push(y);
            pw.push(weight);
            xx += weight * x * x;
            xy += weight * x * y;
            yy += weight * y * y;
        }
    }
    const tilt = 0.5 * Math.atan2(2 * xy, xx - yy);
    const mid = (xx + yy) / 2;
    const off = Math.hypot((xx - yy) / 2, xy);
    const flat = Math.max(0.5, Math.min(1, Math.sqrt(Math.max(0, mid - off) / (mid + off))));
    const [c, n] = [Math.cos(tilt), Math.sin(tilt)];
    const out = (x, y) => Math.hypot(x * c + y * n, (y * c - x * n) / flat);
    const far = Float64Array.from(px, (x, i) => out(x, py[i]));
    yield far.length;
    far.sort();
    const grown = far[Math.floor(far.length * 0.985)];
    yield far.length;
    const half = stamps_1.STAMPS.half;
    const side = half * 2 + 1;
    const counts = new Float64Array(side * side);
    for (let i = 0; i < px.length; i += 1) {
        if (i % 2000 === 1999)
            yield i;
        // Spread over the four cells round it.
        const gx = half + (px[i] / grown) * half;
        const gy = half + (py[i] / grown) * half;
        const [x0, y0] = [Math.floor(gx), Math.floor(gy)];
        if (x0 < 0 || y0 < 0 || x0 >= side - 1 || y0 >= side - 1)
            continue;
        const [fx, fy] = [gx - x0, gy - y0];
        counts[y0 * side + x0] += pw[i] * (1 - fx) * (1 - fy);
        counts[y0 * side + x0 + 1] += pw[i] * fx * (1 - fy);
        counts[(y0 + 1) * side + x0] += pw[i] * (1 - fx) * fy;
        counts[(y0 + 1) * side + x0 + 1] += pw[i] * fx * fy;
    }
    const rings = new Float64Array(half + 2);
    const cells = new Float64Array(half + 2);
    const ringAt = (i, j) => out(i - half, j - half);
    for (let j = 0; j < side; j += 1)
        for (let i = 0; i < side; i += 1) {
            const r = Math.round(ringAt(i, j));
            if (r <= half) {
                rings[r] += counts[j * side + i];
                cells[r] += 1;
            }
        }
    const host = pair.sides[0].body;
    const dens = new Uint8Array(side * side);
    const shift = new Int8Array(side * side);
    // (Counts are for ovals of long half 1; a map cell is this much of one.)
    const area = (grown / half) ** 2;
    yield side;
    for (let j = 0, met = 0; j < side; j += 1)
        for (let i = 0; i < side; i += 1) {
            if ((met += 1) % exports.MAKE.cells === 0)
                yield met;
            const r = ringAt(i, j);
            if (r >= half)
                continue;
            const at = j * side + i;
            const lo = Math.floor(r);
            const ring = (q) => rings[q] / Math.max(1, cells[q]);
            const even = ring(lo) + (ring(lo + 1) - ring(lo)) * (r - lo);
            const thick = (0.35 * counts[at] + 0.65 * even) / area;
            // (`loose`: the dither would lay a square lattice where it is thin.)
            dens[at] = Math.round(255 * clamp01(1 - Math.exp(-thick)) * (0, exports.ease)((1 - r / half) / 0.45));
            shift[at] = dens[at] === 0 ? 0 : r < 0.16 * half ? 2 : r < 0.55 * half ? 1 : 0;
        }
    return { grown, stamp: { look: 'elliptical', seed: (0, rails_1.hash)(host.seed, pair.sides[1].body.seed), n: side, half, flat, tilt, arms: 0, bar: false, sense: 0, dens, shift, loose: true } };
}
/** Make a pair to its end (a film, a check). */
function runPair(ask) {
    const work = makePair(ask);
    for (;;) {
        const r = work.next();
        if (r.done === true)
            return r.value;
    }
}
