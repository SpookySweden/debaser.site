"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gasSteps = gasSteps;
/**
 * THE GAS OF ONE SPIRAL, moving (HEARTH, docs/lanes/hearth/BRIEF.md): thin cold gas turns with the galaxy and runs into the arms it already has (`layout.ts`), is braked there,
 * piles up and falls together under its own weight; where it is thick enough suns are born, drift on, and blow it apart again. Nothing is placed by hand: lanes, sparks, spurs and
 * bubbles are what comes out. Some seconds' work: for a helper thread (`starfieldplus/hearth-helper.ts`), in steps with pauses between.
 *
 * The same on every machine, to the last place, or two people would see two galaxies: what moves is `hearth-kernel.ts` (WebAssembly's sums are the same everywhere), and all it
 * begins with is worked out here by `hearth-sums.ts`. No `Math.exp`, `sin`, `tanh` or their like in this file, nor `**`. (What comes from the field is rounded first.)
 * Lengths in the galaxy's radius, speeds in its turning speed.
 */
const hearth_1 = require("../starfieldplus/hearth");
const universe_1 = require("../starfieldplus/universe");
const field_1 = require("./field");
const hearth_map_1 = require("./hearth-map");
const hearth_kernel_1 = require("./hearth-kernel");
const hearth_sums_1 = require("./hearth-sums");
const layout_1 = require("./layout");
const M = hearth_1.SIDE;
const CELLS = M * M;
const CELL = hearth_1.BOX / M;
/** So many dots of gas, so many steps, and the laws they go by (the bench that found them: THINK GALAXY and THINK FAST, 2026-12-24). */
const RUN = { dots: 40000, steps: 300, dt: 0.012, hidden: 0.11, shine: 0.5, gasy: 0.03, cold: 0.045, arm: 0.03, core: 0.12, turnOver: 0.98, thick: 1.6, births: 0.9, blow: 0.18, brake: 12, longest: 0.05, most: 260000 };
/** Steps between two pauses. */
const PIECE = 10;
let code = null;
function kernel() {
    if (code === null) {
        const text = atob(hearth_kernel_1.KERNEL);
        const bytes = new Uint8Array(text.length);
        for (let n = 0; n < text.length; n += 1)
            bytes[n] = text.charCodeAt(n);
        code = new WebAssembly.Module(bytes);
    }
    return new WebAssembly.Instance(code).exports;
}
const ease = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
/** How many squares a square is from the middle. */
const fromMiddle = (x, y) => Math.sqrt((x + 0.5 - M / 2) * (x + 0.5 - M / 2) + (y + 0.5 - M / 2) * (y + 0.5 - M / 2));
/** 1 2 1 both ways, so many times. */
function soft(a, times) {
    const b = new Float32Array(CELLS);
    for (let t = 0; t < times; t += 1) {
        for (let y = 0; y < M; y += 1)
            for (let x = 0; x < M; x += 1)
                b[y * M + x] = 0.5 * a[y * M + x] + 0.25 * (a[y * M + ((x + 1) & (M - 1))] + a[y * M + ((x + M - 1) & (M - 1))]);
        for (let y = 0; y < M; y += 1)
            for (let x = 0; x < M; x += 1)
                a[y * M + x] = 0.5 * b[y * M + x] + 0.25 * (b[((y + 1) & (M - 1)) * M + x] + b[((y + M - 1) & (M - 1)) * M + x]);
    }
    return a;
}
/** What is given a place, shared among the four squares about it. */
function put(a, x, z, much) {
    const u = (x / hearth_1.BOX + 0.5) * M - 0.5;
    const v = (z / hearth_1.BOX + 0.5) * M - 0.5;
    if (!(u >= 0 && v >= 0 && u < M - 1 && v < M - 1))
        return;
    const [X, Y] = [Math.floor(u), Math.floor(v)];
    const [p, q, k] = [u - X, v - Y, Y * M + X];
    a[k] += much * (1 - p) * (1 - q);
    a[k + 1] += much * p * (1 - q);
    a[k + M] += much * (1 - p) * q;
    a[k + M + 1] += much * p * q;
}
/** Suns are born in crowds, few of them great: a crowd is who is born near by at about one time, and this is its lot, 0 to 1. */
function lotOf(seed, x, z, t) {
    let n = Math.imul(Math.floor(x / 0.055) + 911, 374761393) ^ Math.imul(Math.floor(z / 0.055) + 577, 668265263) ^ Math.imul(Math.floor(t / 0.16), 1274126177) ^ seed;
    n = Math.imul(n ^ (n >>> 13), 1103515245);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
/** Spiral `seed`'s arms as `layout.ts`'s `armAngle` has them, with what is the same everywhere worked out once; and where every arm is measured from. */
function linesOf(seed) {
    const arms = (0, layout_1.armsOf)('spiral', seed);
    const from = arms.bar > 0 ? arms.bar : 400 / layout_1.RADIUS.spiral;
    const lines = arms.each.map((look, k) => {
        const pitch = (look.pitch / 360) * hearth_sums_1.TAU;
        const [sin, cos] = [(0, hearth_sums_1.sinOf)(pitch), (0, hearth_sums_1.cosOf)(pitch)];
        return { k, sin, cos, winds: cos / sin, start: arms.turn + (k * hearth_sums_1.TAU) / arms.arms, wander: look.wander, bright: look.bright, reach: look.reach, from: Math.max(0.16, arms.bar) };
    });
    return { arms, from, lines };
}
/** The gas goes through an arm and piles up past it, some five squares on: so the arms pull that much before the line the suns one can go to stand on (radii). */
const BEFORE = 0.05;
/** What stays where it is, seen from the arms: their pull, the old suns, and how readily suns are born. */
function beginnings(seed, lump) {
    const { arms, from, lines } = linesOf(seed);
    const [pot, old, rich] = [new Float32Array(CELLS), new Float32Array(CELLS), new Float32Array(CELLS)];
    const [bc, bs] = [(0, hearth_sums_1.cosOf)(arms.turn), (0, hearth_sums_1.sinOf)(arms.turn)];
    for (let y = 0; y < M; y += 1)
        for (let x = 0; x < M; x += 1) {
            const i = y * M + x;
            const X = (x + 0.5) * CELL - hearth_1.BOX / 2;
            const Z = (y + 0.5) * CELL - hearth_1.BOX / 2;
            const r = Math.sqrt(X * X + Z * Z);
            const [th, long] = [(0, hearth_sums_1.atan2Of)(Z, X), (0, hearth_sums_1.logOf)(r / from)];
            const wander = (0, hearth_sums_1.quickSin)(2.6 * long);
            let [pull, bump, wide, poor] = [0, 0, 1e-6, 0.5e-6];
            for (const l of lines) {
                const alive = ease(l.from * 0.7, l.from * 1.5, r) * (1 - ease(l.reach * 0.96, l.reach + 0.18, r));
                if (alive <= 0)
                    continue;
                let d = th - (l.start + long * l.winds + l.wander * wander);
                d -= hearth_sums_1.TAU * Math.floor(d / hearth_sums_1.TAU + 0.5);
                const side = r * l.sin * d;
                const w = 0.055 + 0.05 * r;
                const [strong, before] = [alive * (0.45 + 0.55 * l.bright), side - BEFORE * ease(0.1, 0.4, r)];
                const b = strong * (0, hearth_sums_1.expOf)(-(side * side) / (2 * w * w));
                const c = (0, hearth_sums_1.expOf)(-(side * side) / 0.03) * alive;
                wide += c;
                poor += c * lump(l.k, r);
                pull = Math.max(pull, strong * (0, hearth_sums_1.expOf)(-(before * before) / (2 * w * w)) * (0.5 + 0.5 * ease(0.1, 0.5, r)));
                bump = Math.max(bump, b);
            }
            let bar = 0;
            if (arms.bar > 0) {
                const u = (X * bc + Z * bs) / arms.bar;
                const v = ((Z * bc - X * bs) / arms.bar) * 2.6;
                bar = (0, hearth_sums_1.expOf)(-(u * u + v * v) * 1.6);
            }
            pot[i] = -RUN.arm * pull - 0.05 * bar;
            rich[i] = poor / wide;
            old[i] = (0, hearth_sums_1.expOf)(-r / 0.3) * (0.62 + 0.75 * bump) * (1 - ease(0.95, 1.3, r)) + 0.5 * bar;
        }
    return { pot, old, rich };
}
/** Spiral `seed`'s five maps when its gas has run (`hearth.ts`'s; what `coarseMap` has smooth). A pause every few milliseconds. */
function* gasSteps(seed) {
    const { dots: N, dt } = RUN;
    const random = (0, universe_1.seeded)((seed ^ 0x51f3) >>> 0);
    const field = (0, field_1.fieldFor)('spiral', seed, layout_1.RADIUS.spiral, 'young');
    // (Rounded: the field's own sines are the browser's.)
    const { pot, old, rich } = beginnings(seed, (arm, r) => Math.floor(field.lump(arm, r * layout_1.RADIUS.spiral) * 65536 + 0.5) / 65536);
    yield;
    const waves = Array.from({ length: 26 }, () => {
        const a = random() * hearth_sums_1.TAU;
        const k = 7 + 34 * random();
        return [(0, hearth_sums_1.cosOf)(a) * k, (0, hearth_sums_1.sinOf)(a) * k, random() * hearth_sums_1.TAU, 1 / Math.sqrt(k)];
    });
    const uneven = (x, z) => {
        let s = 0;
        for (const [a, b, c, m] of waves)
            s += m * (0, hearth_sums_1.quickSin)(a * x + b * z + c);
        return s / 1.4;
    };
    const x = kernel();
    x.begin(M, N, RUN.most);
    const at = x.state();
    const floats = (k, n) => new Float32Array(x.memory.buffer, new Uint32Array(x.memory.buffer, at + 76, 32)[k], n);
    // (In the kernel's own order: px pz vx vz lies pull still limit luck re im tr ti kr ki tw smooth tmp sx sz svx svz born bub.)
    const [px, pz, vx, vz] = [0, 1, 2, 3].map((k) => floats(k, N));
    // The arms turn as one piece; out to `turnOver` the gas goes round faster than they do, so it runs into their inner edge.
    const W = -1 / Math.sqrt(RUN.turnOver * RUN.turnOver + RUN.core * RUN.core);
    const speed = (r) => r / Math.sqrt(r * r + RUN.core * RUN.core);
    const normal = () => Math.sqrt(-2 * (0, hearth_sums_1.logOf)(1 - random())) * (0, hearth_sums_1.quickSin)(random() * hearth_sums_1.TAU);
    // The gas as it comes: a thin sheet, uneven as clouds are, none in the very middle.
    for (let i = 0; i < N;) {
        const [out, a] = [Math.sqrt(random()) * 1.16, random() * hearth_sums_1.TAU];
        const [X, Z] = [out * (0, hearth_sums_1.quickSin)(a + hearth_sums_1.TAU / 4), out * (0, hearth_sums_1.quickSin)(a)];
        if (random() > (0, hearth_sums_1.expOf)((-out * out) / (0.72 * 0.72)) * ease(0.05, 0.2, out) + 0.1 * ease(0.1, 0.3, out) * (1 - ease(1, 1.16, out)))
            continue;
        if (random() > 0.55 + 0.45 * (0, hearth_sums_1.tanhOf)(1.6 * uneven(X, Z)))
            continue;
        const r = Math.sqrt(X * X + Z * Z) || 1e-6;
        const v = -speed(r) - W * r;
        px[i] = X;
        pz[i] = Z;
        vx[i] = (-Z / r) * v + normal() * RUN.cold * 0.5;
        vz[i] = (X / r) * v + normal() * RUN.cold * 0.5;
        i += 1;
        if (i % 4000 === 0)
            yield;
    }
    const still = floats(6, 2 * CELLS);
    for (let y = 1; y < M - 1; y += 1)
        for (let u = 1; u < M - 1; u += 1) {
            const i = y * M + u;
            still[2 * i] = -(pot[i + 1] - pot[i - 1]) / (2 * CELL);
            still[2 * i + 1] = -(pot[i + M] - pot[i - M]) / (2 * CELL);
        }
    const tw = floats(15, M);
    for (let k = 0; k < M / 2; k += 1) {
        tw[2 * k] = (0, hearth_sums_1.cosOf)((hearth_sums_1.TAU * k) / M);
        tw[2 * k + 1] = -(0, hearth_sums_1.sinOf)((hearth_sums_1.TAU * k) / M);
    }
    // The pull's own table where the transform leaves things: both ways scrambled, and lying on its side.
    const [kr, ki] = [floats(13, CELLS), floats(14, CELLS)];
    const wave = Array.from({ length: M }, (_, i) => {
        let f = 0;
        for (let b = 1, c = M >> 1; b < M; b <<= 1, c >>= 1)
            if ((i & b) !== 0)
                f |= c;
        return ((f < M / 2 ? f : f - M) * hearth_sums_1.TAU) / hearth_1.BOX;
    });
    for (let a = 0; a < M; a += 1)
        for (let c = 0; c < M; c += 1) {
            const k = Math.sqrt(wave[a] * wave[a] + wave[c] * wave[c]);
            const q = k === 0 ? 0 : ((hearth_sums_1.TAU / k) * (0, hearth_sums_1.expOf)(-k * 0.01)) / CELLS;
            kr[a * M + c] = -wave[c] * q;
            ki[a * M + c] = wave[a] * q;
        }
    yield;
    const each = RUN.gasy / N;
    new Uint32Array(x.memory.buffer, at + 24, 1)[0] = (seed ^ 0x2f6e2b1) >>> 0 || 1;
    new Float32Array(x.memory.buffer, at + 28, 12).set([hearth_1.BOX, dt, W, RUN.core * RUN.core, 1 - (0, hearth_sums_1.expOf)(-RUN.brake * dt), (0, hearth_sums_1.cosOf)(-2 * W * dt), (0, hearth_sums_1.sinOf)(-2 * W * dt), each / (CELL * CELL), RUN.cold * RUN.cold, RUN.blow, 0, 0]);
    x.lay();
    x.forces();
    // How thick the gas is on the way round at each distance, as it came: what is thick enough for suns is thick against this.
    const smooth = floats(16, CELLS);
    const rings = 95;
    const [usual, many] = [new Float32Array(rings), new Float32Array(rings)];
    const ring = new Uint8Array(CELLS);
    for (let y = 0; y < M; y += 1)
        for (let u = 0; u < M; u += 1) {
            const r = (ring[y * M + u] = Math.min(rings - 1, Math.floor((fromMiddle(u, y) / (M / 2)) * rings)));
            usual[r] += smooth[y * M + u];
            many[r] += 1;
        }
    const [limit, luck] = [floats(7, CELLS), floats(8, CELLS)];
    for (let i = 0; i < CELLS; i += 1) {
        limit[i] = RUN.thick * (1.45 - 0.75 * rich[i]) * Math.max(0.0015, usual[ring[i]] / Math.max(1, many[ring[i]]));
        // (`rich` 0.15 to 1: few places bear many, and most bear few, or the arms look like beads. To the power 1.8.)
        luck[i] = RUN.births * dt * 0.35 * (0.05 + 2.1 * (0, hearth_sums_1.expOf)(1.8 * (0, hearth_sums_1.logOf)(Math.max(1e-6, rich[i]))));
    }
    yield;
    for (let step = 0; step < RUN.steps; step += PIECE) {
        x.go(PIECE);
        yield;
    }
    const born = Math.min(RUN.most, new Int32Array(x.memory.buffer, at, 7)[3]);
    const [ax, az] = [x.room(born * 4), x.room(born * 4)];
    x.suns(ax, az, RUN.longest);
    yield;
    const [X, Z] = [new Float32Array(x.memory.buffer, ax, born), new Float32Array(x.memory.buffer, az, born)];
    const [bx, bz, when, lies] = [floats(18, born), floats(19, born), floats(22, born), floats(4, 4 * CELLS)];
    const time = new Float32Array(x.memory.buffer, at + 28, 12)[10];
    const [gas, blue, spark, mid] = [0, 1, 2, 3].map(() => new Float32Array(CELLS));
    for (let i = 0; i < CELLS; i += 1)
        gas[i] = lies[4 * i];
    for (let i = 0; i < born; i += 1) {
        const age = time - when[i];
        const lot = lotOf(seed, bx[i], bz[i], when[i]);
        const l3 = lot * lot * lot;
        put(blue, X[i], Z[i], ease(RUN.hidden * 0.3, RUN.hidden, age) * (0, hearth_sums_1.expOf)(-age / RUN.shine) * (0.4 + 2.6 * l3 * Math.sqrt(Math.sqrt(lot))));
        if (age < 0.05)
            put(spark, X[i], Z[i], (1 - age / 0.05) * (0.06 + 8.5 * l3 * l3 * l3 * lot * lot));
        put(mid, X[i], Z[i], (0, hearth_sums_1.expOf)(-age / 0.9));
    }
    soft(gas, 1);
    soft(blue, 2);
    soft(spark, 1);
    soft(mid, 5);
    yield;
    const strands = yield* hairOf(lies, gas, random);
    const map = new Float32Array(CELLS * hearth_1.MAPS);
    for (let i = 0, q = 0; i < CELLS; i += 1, q += hearth_1.MAPS) {
        map[q] = old[i];
        map[q + 1] = mid[i];
        map[q + 2] = blue[i];
        map[q + 3] = spark[i];
        map[q + 4] = gas[i] * strands[i];
    }
    yield;
    return (0, hearth_map_1.evened)(onTheirArms(map, seed), 'spiral');
}
/** How far to either side of an arm its light is looked for (squares), how far from where most of the arm has it one place's may lie, and how far apart the places along it are (radii). */
const ASIDE = 6;
const APART = 2;
const ALONG = 0.05;
const PLACES = 22;
/**
 * How far past an arm the gas piles up is never quite the same (`BEFORE`). So each arm's bright ridge is measured, all along it,
 * and everything but the old suns is laid back on the line: moved in or out along the radius, evenly between one arm and the next.
 */
function onTheirArms(map, seed) {
    const { from, lines } = linesOf(seed);
    const angle = (l, r) => {
        const long = (0, hearth_sums_1.logOf)(r / from);
        return l.start + long * l.winds + l.wander * (0, hearth_sums_1.quickSin)(2.6 * long);
    };
    const at = (k, X, Z) => {
        const [u, v] = [Math.floor((X / hearth_1.BOX + 0.5) * M), Math.floor((Z / hearth_1.BOX + 0.5) * M)];
        return u < 0 || v < 0 || u >= M || v >= M ? 0 : map[(v * M + u) * hearth_1.MAPS + k];
    };
    // (How bright the disc is as a whole, so that one great cloud doesn't speak for a whole arm.)
    let [blue, gas] = [0, 0];
    for (let q = 0; q < map.length; q += hearth_1.MAPS) {
        blue += map[q + 2] / CELLS;
        gas += map[q + 4] / CELLS;
    }
    const off = lines.map((l) => {
        const many = 2 * ASIDE + 1;
        const rows = Array.from({ length: PLACES }, (_, j) => {
            const row = new Float64Array(many);
            const mid = 0.15 + j * ALONG;
            if (mid < l.from * 1.1 || mid > l.reach + 0.02)
                return row;
            // (Not as far as the next arm.)
            const most = Math.min(ASIDE, ((0.45 * hearth_sums_1.TAU * mid * l.sin) / lines.length) / CELL);
            for (let n = 0; n < 6; n += 1) {
                const r = mid + ((n + 0.5) / 6 - 0.5) * ALONG;
                const a = angle(l, r);
                for (let s = -ASIDE; s <= ASIDE; s += 1) {
                    if (Math.abs(s) > most)
                        continue;
                    const th = a + (s * CELL) / (r * l.sin);
                    const [X, Z] = [r * (0, hearth_sums_1.quickSin)(th + hearth_sums_1.TAU / 4), r * (0, hearth_sums_1.quickSin)(th)];
                    row[s + ASIDE] += Math.min(8, at(2, X, Z) / blue) + 0.5 * Math.min(8, at(4, X, Z) / gas);
                }
            }
            return row;
        });
        const peak = (row, lo, hi) => {
            let [best, where] = [-1, 0];
            for (let s = Math.max(1, lo + ASIDE); s <= Math.min(many - 2, hi + ASIDE); s += 1) {
                const v = row[s - 1] + 2 * row[s] + row[s + 1];
                if (v > best)
                    [best, where] = [v, s - ASIDE];
            }
            return where;
        };
        const whole = new Float64Array(many);
        for (const row of rows)
            for (let s = 0; s < many; s += 1)
                whole[s] += row[s];
        const mean = peak(whole, -ASIDE, ASIDE);
        // Each place along it near that, by itself and its neighbours; then run smooth.
        let each = rows.map((_, j) => {
            const near = new Float64Array(many);
            for (let i = -2; i <= 2; i += 1)
                for (let s = 0; s < many; s += 1)
                    near[s] += (rows[j + i]?.[s] ?? 0) * (3 - Math.abs(i));
            return near.some((v) => v > 0) ? peak(near, mean - APART, mean + APART) : mean;
        });
        for (let t = 0; t < 3; t += 1)
            each = each.map((v, j) => 0.5 * v + 0.25 * ((each[j - 1] ?? v) + (each[j + 1] ?? v)));
        return each;
    });
    const moves = new Float32Array(CELLS);
    for (let y = 0; y < M; y += 1)
        for (let x = 0; x < M; x += 1) {
            const X = (x + 0.5) * CELL - hearth_1.BOX / 2;
            const Z = (y + 0.5) * CELL - hearth_1.BOX / 2;
            const r = Math.sqrt(X * X + Z * Z);
            if (r < 0.1)
                continue;
            const th = (0, hearth_sums_1.atan2Of)(Z, X);
            const j = Math.max(0, Math.min(PLACES - 1.001, (r - 0.15) / ALONG));
            const J = Math.floor(j);
            // The arm before and the arm behind, and how near each is.
            let [ahead, behind, one, two] = [hearth_sums_1.TAU, hearth_sums_1.TAU, 0, 0];
            for (const l of lines) {
                const d = th - angle(l, r);
                const past = d - hearth_sums_1.TAU * Math.floor(d / hearth_sums_1.TAU);
                const moved = (off[l.k][J] + (off[l.k][J + 1] - off[l.k][J]) * (j - J)) / l.cos;
                if (past < behind)
                    [behind, one] = [past, moved];
                if (hearth_sums_1.TAU - past < ahead)
                    [ahead, two] = [hearth_sums_1.TAU - past, moved];
            }
            const share = behind / (ahead + behind);
            moves[y * M + x] = (one + (two - one) * share * share * (3 - 2 * share)) * ease(0.1, 0.3, r);
        }
    // (Run smooth: where two arms all but touch, what lies between them would be drawn out into bars.)
    soft(moves, 60);
    const out = Float32Array.from(map);
    for (let y = 0; y < M; y += 1)
        for (let x = 0; x < M; x += 1) {
            const r = fromMiddle(x, y) || 1;
            const by = moves[y * M + x];
            const [u, v] = [x - ((x + 0.5 - M / 2) / r) * by, y - ((y + 0.5 - M / 2) / r) * by];
            const [U, V] = [Math.floor(u), Math.floor(v)];
            if (U < 0 || V < 0 || U >= M - 1 || V >= M - 1)
                continue;
            const [p, q, A] = [u - U, v - V, (V * M + U) * hearth_1.MAPS];
            for (let k = 1; k < hearth_1.MAPS; k += 1)
                out[(y * M + x) * hearth_1.MAPS + k] = (map[A + k] * (1 - p) + map[A + hearth_1.MAPS + k] * p) * (1 - q) + (map[A + M * hearth_1.MAPS + k] * (1 - p) + map[A + (M + 1) * hearth_1.MAPS + k] * p) * q;
        }
    return out;
}
/** The gas's own paths, seen from the arms: an even grain smeared along them, as how many times as thick the gas shows there (about 1); and `gas`, near the heart, drawn out along them (few dots lie there, and each clump of them stood as a black spot before the gold). */
function* hairOf(lies, gas, random) {
    const [fx, fz, many, grain, out, drawn] = [0, 1, 2, 3, 4, 5].map(() => new Float32Array(CELLS));
    for (let i = 0; i < CELLS; i += 1)
        [many[i], fx[i], fz[i], grain[i]] = [lies[4 * i], lies[4 * i + 1], lies[4 * i + 2], random() < 0.16 ? random() : 0];
    for (const a of [fx, fz, many])
        soft(a, 3);
    soft(grain, 1);
    for (let i = 0; i < CELLS; i += 1) {
        // (Where there is hardly any, round with the rest.)
        let [a, b] = many[i] < 0.02 ? [Math.floor(i / M) + 0.5 - M / 2, -((i % M) + 0.5 - M / 2)] : [fx[i], fz[i]];
        const l = Math.sqrt(a * a + b * b) || 1;
        a /= l;
        b /= l;
        [fx[i], fz[i]] = [a, b];
    }
    const LONG = 20;
    let mean = 0;
    for (let y = 0; y < M; y += 1) {
        for (let x = 0; x < M; x += 1) {
            let [sum, all, thick] = [0, 0, 0];
            for (let way = 1; way >= -1; way -= 2) {
                let [u, v] = [x + 0.5, y + 0.5];
                for (let s = 0; s < LONG; s += 1) {
                    const i = Math.floor(v) * M + Math.floor(u);
                    sum += grain[i] * (1 - s / LONG);
                    thick += gas[i] * (1 - s / LONG);
                    all += 1 - s / LONG;
                    u += way * fx[i];
                    v += way * fz[i];
                    if (u < 0 || v < 0 || u >= M || v >= M)
                        break;
                }
            }
            out[y * M + x] = sum / all;
            drawn[y * M + x] = thick / all;
            mean += sum / all;
        }
        if (y % 32 === 31)
            yield;
    }
    mean /= CELLS;
    for (let y = 0; y < M; y += 1)
        for (let x = 0; x < M; x += 1) {
            const i = y * M + x;
            const inner = 1 - ease(0.22, 0.5, fromMiddle(x, y) * CELL);
            gas[i] += (drawn[i] - gas[i]) * inner;
        }
    for (let i = 0; i < CELLS; i += 1)
        out[i] = Math.max(0.35, Math.min(1.75, 1 + 0.9 * (out[i] / mean - 1)));
    return out;
}
