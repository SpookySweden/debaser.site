"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TONGUE = exports.GORGE = exports.POINT = void 0;
exports.tonguesOf = tonguesOf;
exports.tongueAt = tongueAt;
/**
 * TONGUES (ICE, second session; the coordinator, 2026-12-24: "a tongue flows"): where the ice of a frozen world leaves its sheet and runs down a valley. Worked out once, for the whole world, as
 * LINES on the ball, and read from there at every fineness: so a tongue is the same from orbit as from the ground, and no joint of two pieces lies in one.
 *
 * Its middle line is the river's way drawn smooth: no bend tighter than three of its own widths. Its width is what it carries (`iceQ`, the book), narrowing evenly to a round end, wider where it comes
 * out on flat ground. Where there is no valley there is none: there the sheet ends (`ice.ts`, in lobes). Two that meet run on as one, with a seam of rubble between what each brought.
 */
const noise_1 = require("../noise");
const ball_1 = require("./ball");
const grid_1 = require("./grid");
/** Numbers to a point of a line: where (x, y, z), half its width (radians), what it carries, where across it a seam runs (-1 to 1; 9: none), how far to its end and from its beginning (radians), how deep its valley (heights), its line's number. */
exports.POINT = 10;
/** Points to a step of the world's net. */
const PARTS = 8;
/** Half a width where `UNIT` of ice runs (`ice.ts`), the least and the most (radians). */
const UNIT = 2.2e-4;
const HALF = 0.0118;
const HALF_LEAST = 0.0046;
const HALF_MOST = 0.024;
/** However much runs, half of its width comes no nearer than this before its valley and its mouth have their say. */
const HALF_FULL = 0.0165;
/** It narrows to so much of the most it had; its foot on flat ground is so much wider, over so many of its widths. */
const NARROWS = 0.4;
/** Its mouth, where it leaves the sheet, is so much wider; and its width varies so much with its valley, over so far (radians). */
const OPENS = 0.55;
const VARIES = 0.3;
const VARIES_OVER = 0.055;
const FOOT = 0.55;
/** It widens or narrows by no more than so much of the way. */
const GROWS = 0.45;
/** No bend tighter than this (in halves of a width: three widths). */
const BEND = 6;
/** A bend is told over so many points to either side. */
const AT_ONCE = 6;
/** Ground that rises so high to both sides (heights) within `SIDES` steps of the net is a valley; with so much, a deep one. */
const VALLEY = 0.045;
const SIDES = [1, 1.7, 2.5];
exports.GORGE = 0.16;
/** A tongue shorter than so many steps of the net is none. */
const SHORT = 2;
/** So far into its sheet a tongue begins (steps). */
const FROM_IN = 3;
const away = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const halfOf = (q) => {
    const r = Math.sqrt(Math.sqrt(q / UNIT));
    const e = Math.sqrt(r);
    return HALF * r * e * Math.sqrt(e);
};
/** How much the ground rises to the lesser side of a cell's way down (heights). */
function valleyAt(h, at, c, to) {
    const [x, y, z] = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
    const [ex, ey, ez] = [at[to * 3] - x, at[to * 3 + 1] - y, at[to * 3 + 2] - z];
    let [px, py, pz] = [y * ez - z * ey, z * ex - x * ez, x * ey - y * ex];
    const l = Math.sqrt(px * px + py * py + pz * pz) || 1;
    [px, py, pz] = [(px / l) * ball_1.SIZE[0], (py / l) * ball_1.SIZE[0], (pz / l) * ball_1.SIZE[0]];
    let least = 9;
    for (const side of [-1, 1]) {
        let most = -9;
        for (const r of SIDES) {
            (0, ball_1.netAt)(x + px * r * side, y + py * r * side, z + pz * r * side);
            most = Math.max(most, (0, ball_1.onNet)(h));
        }
        least = Math.min(least, most);
    }
    return least - h[c];
}
/** One line's places smoothed: each toward the middle of its two neighbours, its ends held. */
function relax(q, n) {
    let [ax, ay, az] = [q[0], q[1], q[2]];
    for (let k = 1; k < n - 1; k += 1) {
        const o = k * 3;
        const [x, y, z] = [q[o], q[o + 1], q[o + 2]];
        q[o] = x * 0.5 + (ax + q[o + 3]) * 0.25;
        q[o + 1] = y * 0.5 + (ay + q[o + 4]) * 0.25;
        q[o + 2] = z * 0.5 + (az + q[o + 5]) * 0.25;
        [ax, ay, az] = [x, y, z];
    }
}
/**
 * A line's bends eased till none is tighter than its width allows (900 rounds at the most): each place that is, toward the middle of its two neighbours. A place is looked at again only once one of the three it is told by has
 * moved: the same line to the last digit, in a fraction of the time.
 */
let ASKS = new Uint8Array(0);
function easeBends(q, n, half) {
    if (ASKS.length < n)
        ASKS = new Uint8Array(n);
    ASKS.fill(1, 0, n);
    const last = n - 1;
    for (let r = 0, moved = true; r < 900 && moved; r += 1) {
        moved = false;
        let ax = q[0];
        let ay = q[1];
        let az = q[2];
        for (let k = 1; k < last; k += 1) {
            const o = k * 3;
            const x = q[o];
            const y = q[o + 1];
            const z = q[o + 2];
            if (ASKS[k] === 1) {
                ASKS[k] = 0;
                if (bendAt(q, n, k, AT_ONCE) < half[k] * BEND * 1.15) {
                    q[o] = x * 0.5 + (ax + q[o + 3]) * 0.25;
                    q[o + 1] = y * 0.5 + (ay + q[o + 4]) * 0.25;
                    q[o + 2] = z * 0.5 + (az + q[o + 5]) * 0.25;
                    moved = true;
                    // (It, and whoever is told by it: `AT_ONCE` places off, or nearer by an end of the line.)
                    ASKS[k] = 1;
                    if (k > AT_ONCE)
                        ASKS[k - AT_ONCE] = 1;
                    if (k + AT_ONCE < last)
                        ASKS[k + AT_ONCE] = 1;
                    if (k < AT_ONCE * 2 && (k & 1) === 0)
                        ASKS[k >> 1] = 1;
                    if (last - k < AT_ONCE * 2 && ((last - k) & 1) === 0)
                        ASKS[last - ((last - k) >> 1)] = 1;
                }
            }
            ax = x;
            ay = y;
            az = z;
        }
    }
}
/** How round a bend is at a place (its radius, radians), told over `r` places to either side. */
function bendAt(q, n, k, r) {
    const s = Math.min(r, k, n - 1 - k);
    if (s < 1)
        return 9;
    const a = (k - s) * 3;
    const b = k * 3;
    const c = (k + s) * 3;
    let one = 0;
    let two = 0;
    let turn = 0;
    for (let m = 0; m < 3; m += 1) {
        const u = q[b + m] - q[a + m];
        const v = q[c + m] - q[b + m];
        one += u * u;
        two += v * v;
        turn += (v - u) * (v - u);
    }
    return ((one + two) / 2) / Math.sqrt(turn + 1e-18);
}
/**
 * The tongues of a world: `bal` what each cell of the net wins or loses, `iceQ` what runs through it, `rec` where its water goes. Given back as points, line by line. `iceQ` is put to nothing where
 * no ice runs after all: past a tongue's end, and on a plain. In small steps.
 */
function* tonguesOf(w, h, at, rec, bal, iceQ) {
    const cells = h.length;
    const s = ball_1.SIZE[0];
    const least = UNIT * 0.04;
    const runs = (c) => c >= 0 && h[c] > 0 && bal[c] <= 0 && iceQ[c] > least;
    const from = new Int32Array(cells).fill(-1);
    for (let c = 0; c < cells; c += 1)
        if (rec[c] >= 0 && h[c] > 0 && iceQ[c] > 0 && (from[rec[c]] < 0 || iceQ[c] > iceQ[from[rec[c]]]))
            from[rec[c]] = c;
    const deep = new Float32Array(cells);
    for (let c = 0; c < cells; c += 1)
        if (runs(c) && rec[c] >= 0)
            deep[c] = valleyAt(h, at, c, rec[c]);
    yield;
    const lines = [];
    const kept = new Uint8Array(cells);
    for (let c = 0; c < cells; c += 1) {
        if (!runs(c) || (from[c] >= 0 && runs(from[c])))
            continue;
        const list = [c];
        for (let k = from[c], n = 0; k >= 0 && n < FROM_IN; k = from[k], n += 1)
            list.unshift(k);
        const head = list.length - 1;
        let meets = -1;
        let part = 1;
        let flat = false;
        let most = iceQ[c];
        for (let k = c;;) {
            const j = rec[k];
            const valley = (deep[k] + (runs(j) ? deep[j] : deep[k])) / 2;
            if (valley < VALLEY && k !== c) {
                flat = true;
                break;
            }
            if (j < 0)
                break;
            if (!runs(j)) {
                list.push(j);
                part = h[j] <= 0 ? 0.6 : bal[j] > 0 ? 1 : (0, grid_1.clamp)(iceQ[k] / Math.max(1e-12, iceQ[k] - iceQ[j]), 0.2, 1);
                break;
            }
            list.push(j);
            if (from[j] !== k) {
                meets = j;
                break;
            }
            most = Math.max(most, iceQ[j]);
            k = j;
        }
        if (list.length - 1 - head < SHORT)
            continue;
        lines.push({ cells: list, meets, most, part, flat });
    }
    // (The greatest first: a lesser one runs into a line that is there.)
    lines.sort((a, b) => b.most - a.most || a.cells[0] - b.cells[0]);
    /* 2. drawn smooth */
    const where = new Map();
    const made = [];
    const wave = 1 / (s * 5);
    const place = (c) => {
        const d = rec[c] < 0 ? c : rec[c];
        const e = rec[d] < 0 ? d : rec[d];
        const q = [0, 1, 2].map((k) => at[c * 3 + k] * 0.5 + at[d * 3 + k] * 0.35 + at[e * 3 + k] * 0.15);
        const [a, b, g] = q.map((v) => v * wave);
        // (As the finer land draws the river's way, `beds.ts`: so it lies in its valley.)
        return [q[0] + 0.55 * s * (0, noise_1.snoise)(w.warpNoise, a, b, g), q[1] + 0.55 * s * (0, noise_1.snoise)(w.contNoise, a, b, g), q[2] + 0.55 * s * (0, noise_1.snoise)(w.ridgeNoise, a, b, g)];
    };
    for (const line of lines) {
        if ((made.length & 7) === 7)
            yield;
        const m = line.cells.length;
        const joins = line.meets >= 0 ? where.get(line.meets) : undefined;
        const nodes = line.cells.map(place);
        if (joins !== undefined) {
            const o = made[Math.floor(joins / 65536)];
            const k = joins % 65536;
            nodes[m - 1] = [o.q[k * 3], o.q[k * 3 + 1], o.q[k * 3 + 2]];
        }
        else
            nodes[m - 1] = nodes[m - 1].map((v, k) => nodes[m - 2][k] + (v - nodes[m - 2][k]) * line.part);
        const n = (m - 1) * PARTS + 1;
        const q = new Float64Array(n * 3);
        const half = new Float64Array(n);
        const carries = new Float64Array(n);
        const valley = new Float64Array(n);
        let most = 0;
        for (let k = 0; k < n; k += 1) {
            const i = Math.min(m - 2, Math.floor(k / PARTS));
            const t = k / PARTS - i;
            const [a, b] = [line.cells[i], line.cells[i + 1]];
            for (let v = 0; v < 3; v += 1)
                q[k * 3 + v] = nodes[i][v] + (nodes[i + 1][v] - nodes[i][v]) * t;
            carries[k] = iceQ[a] + ((i === m - 2 && joins !== undefined ? iceQ[a] : iceQ[b]) - iceQ[a]) * t;
            valley[k] = Math.max(0, deep[a] + (deep[b] - deep[a]) * t);
            most = Math.max(most, halfOf(carries[k]));
        }
        // (As wide as what it carries, wider where it leaves its sheet and where its valley has room for it; and no valley is as wide all along.)
        const full = (HALF_FULL * most) / (most + HALF_FULL * 0.35);
        let gone = 0;
        for (let k = 0; k < n; k += 1) {
            if (k > 0)
                gone += away(q[k * 3] - q[k * 3 - 3], q[k * 3 + 1] - q[k * 3 - 2], q[k * 3 + 2] - q[k * 3 - 1]);
            const share = halfOf(carries[k]) / most;
            const v = 1 / VARIES_OVER;
            const odd = (0, noise_1.snoise)(w.hillNoise, q[k * 3] * v + 2.3, q[k * 3 + 1] * v, q[k * 3 + 2] * v - 6.1);
            const opens = 1 + OPENS * (1 - (0, grid_1.smooth)(0, 5 * full, gone - (FROM_IN - 1) * s));
            half[k] = (0, grid_1.clamp)(full * (NARROWS + (1 - NARROWS) * share * share) * (1 + VARIES * odd) * opens, HALF_LEAST, HALF_MOST);
        }
        for (let r = 0; r < 60; r += 1)
            relax(q, n);
        // (Its free end goes on as it came: held where the net has it, it was a hook.)
        if (joins === undefined && n > PARTS * 2) {
            const k0 = n - 1 - PARTS;
            for (let k = k0 + 1; k < n; k += 1)
                for (let v = 0; v < 3; v += 1)
                    q[k * 3 + v] = q[k0 * 3 + v] + ((q[k0 * 3 + v] - q[(k0 - 4) * 3 + v]) / 4) * (k - k0);
        }
        // (A width is as wide as those beside it: no tongue swells from one place to the next.)
        for (let r = 0; r < 14; r += 1) {
            let was = half[0];
            for (let k = 1; k < n - 1; k += 1) {
                const v = half[k];
                half[k] = v * 0.5 + (was + half[k + 1]) * 0.25;
                was = v;
            }
        }
        // (Out on flat ground it spreads: a round foot.)
        if (joins === undefined && line.part !== 0.6) {
            let to = 0;
            for (let k = n - 1; k > 0; k -= 1) {
                const wide = half[k];
                const u = to / (7 * wide);
                if (u > 1)
                    break;
                half[k] = Math.min(HALF_MOST, wide * (1 + FOOT * (line.flat ? 1 : 1 - (0, grid_1.smooth)(VALLEY, exports.GORGE, valley[k])) * (1 - (0, grid_1.smooth)(0.1, 1, u))));
                to += away(q[k * 3] - q[k * 3 - 3], q[k * 3 + 1] - q[k * 3 - 2], q[k * 3 + 2] - q[k * 3 - 1]);
            }
        }
        easeBends(q, n, half);
        for (let k = 0; k < n; k += 1) {
            const l = away(q[k * 3], q[k * 3 + 1], q[k * 3 + 2]);
            for (let v = 0; v < 3; v += 1)
                q[k * 3 + v] /= l;
        }
        // (Where its ends hold a bend that can't be eased it is narrower instead.)
        const fits = Float64Array.from(half, (v, k) => Math.min(v, bendAt(q, n, k, AT_ONCE) / (BEND * 1.2)));
        for (let r = 0; r < 8; r += 1) {
            for (let k = 0; k < n; k += 1)
                half[k] = Math.min(half[k], fits[k]);
            // (And no wider than it can have grown since the place beside it.)
            const beside = (k, j) => {
                half[k] = Math.min(half[k], half[j] + GROWS * away(q[k * 3] - q[j * 3], q[k * 3 + 1] - q[j * 3 + 1], q[k * 3 + 2] - q[j * 3 + 2]));
            };
            for (let k = 1; k < n; k += 1)
                beside(k, k - 1);
            for (let k = n - 2; k >= 0; k -= 1)
                beside(k, k + 1);
            for (let k = 1; k < n - 1; k += 1)
                half[k] = half[k] * 0.5 + (half[k - 1] + half[k + 1]) * 0.25;
        }
        for (let k = 0; k < n; k += 1)
            half[k] = Math.min(half[k], fits[k]);
        // (And no wider than it can have grown since the place beside it.)
        const beside = (k, j) => {
            half[k] = Math.min(half[k], half[j] + GROWS * away(q[k * 3] - q[j * 3], q[k * 3 + 1] - q[j * 3 + 1], q[k * 3 + 2] - q[j * 3 + 2]));
        };
        for (let k = 1; k < n; k += 1)
            beside(k, k - 1);
        for (let k = n - 2; k >= 0; k -= 1)
            beside(k, k + 1);
        const number = made.length;
        const seam = new Float64Array(n).fill(9);
        for (let i = 0; i < m; i += 1) {
            const c = line.cells[i];
            if (!where.has(c) && c !== line.meets)
                where.set(c, number * 65536 + i * PARTS);
            if (runs(c))
                kept[c] = 1;
        }
        // (What it brings runs on beside the greater one's: a seam of rubble from here down, by how much of the whole each is.)
        if (joins !== undefined) {
            const o = made[Math.floor(joins / 65536)];
            const k0 = joins % 65536;
            const a = Math.max(0, k0 - 2) * 3;
            const b = Math.min(o.n - 1, k0 + 2) * 3;
            const [x, y, z] = [q[(n - PARTS) * 3] - q[(n - 1) * 3], q[(n - PARTS) * 3 + 1] - q[(n - 1) * 3 + 1], q[(n - PARTS) * 3 + 2] - q[(n - 1) * 3 + 2]];
            const [ex, ey, ez] = [o.q[b] - o.q[a], o.q[b + 1] - o.q[a + 1], o.q[b + 2] - o.q[a + 2]];
            const [cx, cy, cz] = [q[(n - 1) * 3], q[(n - 1) * 3 + 1], q[(n - 1) * 3 + 2]];
            const side = (cy * ez - cz * ey) * x + (cz * ex - cx * ez) * y + (cx * ey - cy * ex) * z > 0 ? 1 : -1;
            const share = (0, grid_1.clamp)(iceQ[line.cells[m - 2]] / Math.max(1e-12, o.carries[Math.min(o.n - 1, k0 + 1)]), 0.14, 0.5);
            for (let k = k0; k < o.n; k += 1)
                o.seam[k] = side * (1 - 2 * share);
        }
        made.push({ q, n, half, carries, seam, deep: valley });
    }
    for (let c = 0; c < cells; c += 1)
        if (bal[c] <= 0 && kept[c] === 0)
            iceQ[c] = 0;
    /* 3. in a row */
    const out = new Float32Array(made.reduce((t, o) => t + o.n, 0) * exports.POINT);
    let o = 0;
    for (const [number, line] of made.entries()) {
        const { q, n } = line;
        const long = new Float64Array(n);
        for (let k = 1; k < n; k += 1)
            long[k] = long[k - 1] + away(q[k * 3] - q[k * 3 - 3], q[k * 3 + 1] - q[k * 3 - 2], q[k * 3 + 2] - q[k * 3 - 1]);
        const ends = lines[number].meets < 0 || where.get(lines[number].meets) === undefined;
        for (let k = 0; k < n; k += 1, o += exports.POINT)
            out.set([q[k * 3], q[k * 3 + 1], q[k * 3 + 2], line.half[k], line.carries[k], line.seam[k], ends ? long[n - 1] - long[k] : 9, long[k], line.deep[k], number], o);
    }
    return out;
}
/** The lines by the net's cell, made once by whoever reads them. */
const nears = new WeakMap();
const TOGETHER = 4;
function nearOf(lines) {
    let near = nears.get(lines);
    if (near !== undefined)
        return near;
    near = new Map();
    // (A few steps of a line at once; asked closer together than the least of the net's cells, toward a corner of its face.)
    const r = HALF_MOST * 1.4 + TOGETHER * 0.0032;
    for (let k = 0; k + exports.POINT <= lines.length; k += exports.POINT) {
        if (k > 0 && lines[k - 1] === lines[k + 9] && Math.floor(k / exports.POINT) % TOGETHER !== 0)
            continue;
        const [x, y, z] = [lines[k], lines[k + 1], lines[k + 2]];
        // (Two ways across the ball there.)
        const [ax, ay, az] = Math.abs(y) < 0.7 ? [z, 0, -x] : [0, z, -y];
        const l = Math.sqrt(ax * ax + ay * ay + az * az);
        const [bx, by, bz] = [(y * az - z * ay) / l, (z * ax - x * az) / l, (x * ay - y * ax) / l];
        const met = new Set();
        for (let v = -5; v <= 5; v += 1)
            for (let u = -5; u <= 5; u += 1)
                if (u * u + v * v < 30)
                    met.add((0, ball_1.cellAt)(x + (((ax / l) * u + bx * v) * r) / 5, y + (((ay / l) * u + by * v) * r) / 5, z + (((az / l) * u + bz * v) * r) / 5));
        const steps = [];
        for (let j = k; j + exports.POINT * 2 <= lines.length && lines[j + 9] === lines[j + exports.POINT + 9]; j += exports.POINT) {
            steps.push(j);
            if (Math.floor(j / exports.POINT) % TOGETHER === TOGETHER - 1)
                break;
        }
        for (const c of met) {
            const list = near.get(c);
            if (list === undefined)
                near.set(c, [...steps]);
            else
                list.push(...steps);
        }
    }
    nears.set(lines, near);
    return near;
}
/** The tongue a place is in or beside, as `tongueAt` found it: how far out from its middle (1: its edge; 9: none near), to which side (-1 to 1 across it), half its width there, its seam, how far to its end and from its beginning. */
exports.TONGUE = { a: 9, across: 0, half: 0, seam: 9, left: 9, head: 0 };
/** `wide`: a sample is so wide: a tongue narrower than one is drawn as wide as it. */
function tongueAt(lines, x, y, z, wide) {
    exports.TONGUE.a = 9;
    const list = nearOf(lines).get((0, ball_1.cellAt)(x, y, z));
    if (list === undefined)
        return;
    for (const k of list) {
        const j = k + exports.POINT;
        const [px, py, pz] = [x - lines[k], y - lines[k + 1], z - lines[k + 2]];
        const [ex, ey, ez] = [lines[j] - lines[k], lines[j + 1] - lines[k + 1], lines[j + 2] - lines[k + 2]];
        let t = (px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez || 1e-12);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const [dx, dy, dz] = [px - ex * t, py - ey * t, pz - ez * t];
        const half = lines[k + 3] + (lines[j + 3] - lines[k + 3]) * t;
        if (half < wide * 0.3)
            continue;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const a = d / Math.max(half, wide * 0.6);
        if (a >= exports.TONGUE.a)
            continue;
        exports.TONGUE.a = a;
        exports.TONGUE.half = half;
        exports.TONGUE.across = (y * ez - z * ey) * dx + (z * ex - x * ez) * dy + (x * ey - y * ex) * dz > 0 ? a : -a;
        exports.TONGUE.seam = lines[k + 5];
        exports.TONGUE.left = Math.min(9, lines[k + 6] + (lines[j + 6] - lines[k + 6]) * t);
        exports.TONGUE.head = lines[k + 7] + (lines[j + 7] - lines[k + 7]) * t;
    }
}
