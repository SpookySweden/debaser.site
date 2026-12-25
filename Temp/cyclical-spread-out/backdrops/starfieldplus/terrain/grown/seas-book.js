"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BOOKS = void 0;
exports.bookSteps = bookSteps;
const seas_1 = require("./seas");
const CELLS = 6 * seas_1.SEA_NET * seas_1.SEA_NET;
/** How finely the heights are seen (radians). */
const FINE = 2 / 96;
/** A sea that can pay for this much of its surface stands; one for less than this is gone. */
const STANDS = 0.93;
const GONE = 0.02;
/** Of a sea that is gone: the lowest part of its floor, where what runs to it ends. */
const LOWEST = 0.06;
/** The water left when salt begins to fall; and where the rim begins of a sea that never came so far: one with a third of its water or more left, and one with less (of the way down). */
const BRINE = 1 / 10;
const RIM_BLUE = 0.92;
const RIM_BRINE = 0.78;
/** ...and one with less than a tenth has this much of its way down under salt at the least: its rings are to be seen from orbit. */
const SALT_MOST = 0.7;
/** A place this many cells past a shore is still that sea's. */
const PAST = 3;
/** Country drier than this has no pond the net doesn't know. How deep such a pond may be, and how much of the move it has (its floor is no shore: it lies just dry). */
const DRY_COUNTRY = 0.22;
const POND = 0.6;
const POND_HAS = 0.08;
const even = (v) => Math.floor(v * 1048576 + 0.5) / 1048576;
let net = null;
const cellOf = (x, y, z) => {
    (0, seas_1.onCube)(x, y, z);
    return (seas_1.ON_CUBE[0] * seas_1.SEA_NET + Math.min(seas_1.SEA_NET - 1, Math.floor(((seas_1.ON_CUBE[2] + 1) / 2) * seas_1.SEA_NET))) * seas_1.SEA_NET + Math.min(seas_1.SEA_NET - 1, Math.floor(((seas_1.ON_CUBE[1] + 1) / 2) * seas_1.SEA_NET));
};
/** A place of a face's plane, though it be past the face's edge. */
const place = (f, a, b) => {
    const e = seas_1.FACES[f];
    const p = [0, 1, 2].map((m) => e[m] + a * e[3 + m] + b * e[6 + m]);
    const l = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]);
    return [p[0] / l, p[1] / l, p[2] / l];
};
const middle = (i) => ((i + 0.5) / seas_1.SEA_NET) * 2 - 1;
function* netSteps() {
    if (net !== null)
        return net;
    const at = new Float64Array(CELLS * 3);
    const next = new Int32Array(CELLS * 8);
    const size = new Float64Array(CELLS);
    for (let c = 0; c < CELLS; c += 1) {
        const f = Math.floor(c / (seas_1.SEA_NET * seas_1.SEA_NET));
        const a = middle(c % seas_1.SEA_NET);
        const b = middle(Math.floor(c / seas_1.SEA_NET) % seas_1.SEA_NET);
        at.set(place(f, a, b), c * 3);
        const m = 1 + a * a + b * b;
        size[c] = 4 / (seas_1.SEA_NET * seas_1.SEA_NET) / (m * Math.sqrt(m));
        let k = c * 8;
        for (let y = -1; y <= 1; y += 1)
            for (let x = -1; x <= 1; x += 1)
                if (x !== 0 || y !== 0)
                    next[k++] = cellOf(...place(f, a + (x * 2) / seas_1.SEA_NET, b + (y * 2) / seas_1.SEA_NET));
        if ((c & 1023) === 1023)
            yield;
    }
    net = { at, next, size };
    return net;
}
/** The books as they were made, for the checks: straight after `bookSteps`. */
exports.BOOKS = { sun: 0, seas: [] };
/** Where each cell's water goes: from the seas uphill, lowest first (a hollow is run through), then down the steepest way. */
function* waysOf(h, { next, at }) {
    const to = new Int32Array(CELLS).fill(-1);
    const order = new Int32Array(CELLS);
    const place = new Int32Array(CELLS);
    const done = new Uint8Array(CELLS);
    const filled = Float64Array.from(h);
    const heap = [];
    const less = (a, b) => filled[a] < filled[b] || (filled[a] === filled[b] && a < b);
    const push = (c) => {
        let k = heap.length;
        heap.push(c);
        while (k > 0) {
            const p = (k - 1) >> 1;
            if (!less(c, heap[p]))
                break;
            heap[k] = heap[p];
            k = p;
        }
        heap[k] = c;
    };
    const pop = () => {
        const top = heap[0];
        const last = heap.pop();
        const n = heap.length;
        if (n === 0)
            return top;
        let k = 0;
        for (;;) {
            let m = 2 * k + 1;
            if (m >= n)
                break;
            if (m + 1 < n && less(heap[m + 1], heap[m]))
                m += 1;
            if (!less(heap[m], last))
                break;
            heap[k] = heap[m];
            k = m;
        }
        heap[k] = last;
        return top;
    };
    for (let c = 0; c < CELLS; c += 1)
        if (h[c] <= 0) {
            done[c] = 1;
            push(c);
        }
    let count = 0;
    while (heap.length > 0) {
        const c = pop();
        place[c] = count;
        order[count] = c;
        count += 1;
        for (let d = 0; d < 8; d += 1) {
            const j = next[c * 8 + d];
            if (done[j] === 1)
                continue;
            done[j] = 1;
            to[j] = c;
            if (filled[c] > filled[j])
                filled[j] = filled[c];
            push(j);
        }
        if ((count & 511) === 0)
            yield;
    }
    for (let c = 0; c < CELLS; c += 1) {
        if ((c & 1023) === 1023)
            yield;
        if (to[c] < 0 || h[c] < filled[c])
            continue;
        let best = 0;
        for (let d = 0; d < 8; d += 1) {
            const j = next[c * 8 + d];
            if (place[j] >= place[c])
                continue;
            const [x, y, z] = [at[c * 3] - at[j * 3], at[c * 3 + 1] - at[j * 3 + 1], at[c * 3 + 2] - at[j * 3 + 2]];
            const s = (filled[c] - filled[j]) / Math.sqrt(x * x + y * y + z * z);
            if (s > best) {
                best = s;
                to[c] = j;
            }
        }
    }
    yield;
    // (Then straight to the sea it comes to in the end, from the lowest up.)
    for (let k = 0; k < count; k += 1) {
        const c = order[k];
        to[c] = to[c] < 0 ? c : to[to[c]];
    }
    return to;
}
/** The whole book, in small steps (`planet.ts` `worldSteps`). */
function* bookSteps(w, before) {
    const { steps, at: skyAt } = seas_1.CLIMATE_DOOR;
    if (steps === null || skyAt === null)
        throw new Error('THE SEAS THAT SHRINK: biome.ts is not loaded, and the book needs its climate');
    yield* steps(w);
    const all = yield* netSteps();
    const { at, next, size } = all;
    const h = new Float64Array(CELLS);
    const heat = new Float64Array(CELLS);
    const wet = new Float64Array(CELLS);
    for (let c = 0; c < CELLS; c += 1) {
        const [x, y, z] = [at[c * 3], at[c * 3 + 1], at[c * 3 + 2]];
        h[c] = even(before(w, x, y, z, FINE));
        const sky = skyAt(w, x, y, z);
        heat[c] = even(sky[0]);
        wet[c] = even(sky[1]);
        if ((c & 63) === 63)
            yield;
    }
    const to = yield* waysOf(h, all);
    /* 1. each sea, and what it gets and would lose */
    const of = new Int32Array(CELLS).fill(-1);
    const seas = [];
    for (let c = 0; c < CELLS; c += 1) {
        if ((c & 1023) === 1023)
            yield;
        if (h[c] > 0 || of[c] >= 0)
            continue;
        const s = { at: [c], area: 0, warm: 0, gets: 0, sky: 0, stands: false, holds: 1 };
        of[c] = seas.length;
        let shore = 0;
        let rain = 0;
        for (let k = 0; k < s.at.length; k += 1) {
            const e = s.at[k];
            if ((k & 511) === 511)
                yield;
            s.area += size[e];
            s.warm += size[e] * (0, seas_1.takesOf)(heat[e]);
            for (let d = 0; d < 8; d += 1) {
                const j = next[e * 8 + d];
                if (h[j] > 0) {
                    rain += wet[j];
                    shore += 1;
                }
                else if (of[j] < 0) {
                    of[j] = seas.length;
                    s.at.push(j);
                }
            }
        }
        // (The rain on a sea is what falls on its shores: over open water the climate's grid has no rain of its own.)
        s.sky = shore > 0 ? rain / shore : 0.5;
        seas.push(s);
    }
    for (let c = 0; c < CELLS; c += 1)
        if (h[c] > 0)
            seas[of[to[c]]].gets += size[c] * wet[c] * wet[c];
    yield;
    /* 2. the sun: all of them together lose what they get */
    let down = 0;
    let up = 0;
    let whole = 0;
    let great = -1;
    for (let n = 0; n < seas.length; n += 1) {
        const s = seas[n];
        down += s.gets + s.sky * s.area;
        up += s.warm;
        whole += s.area;
        if (great < 0 || s.area > seas[great].area)
            great = n;
    }
    const sun = up > 0 ? down / up : 0;
    if (great >= 0 && seas[great].area > whole / 2)
        seas[great].stands = true;
    /* 3. each judged alone */
    const each = new Float64Array(seas.length * seas_1.EACH);
    for (let n = 0; n < seas.length; n += 1) {
        const s = seas[n];
        const o = n * seas_1.EACH;
        const takes = (sun * s.warm) / s.area;
        const pays = s.gets / Math.max(1e-9, takes - s.sky) / s.area;
        s.holds = s.stands || takes <= s.sky || pays >= STANDS ? 1 : pays;
        // Deepest first. (The net's cells stand for the floor between them.)
        const deep = s.at.map((c) => ({ c, d: Math.max(5e-4, -h[c]), a: size[c] })).sort((p, q) => q.d - p.d || p.c - q.c);
        const most = deep[0].d;
        const water = (level) => {
            let v = 0;
            for (const { d, a } of deep) {
                if (d <= level)
                    break;
                v += (d - level) * a;
            }
            return v;
        };
        /** How low the water stands that covers `share` of the sea's surface: between the depths of its cells, so that each step of the way down is a little one. */
        const levelOf = (share) => {
            let a = 0;
            for (let k = 0; k < deep.length; k += 1) {
                const more = a + deep[k].a;
                if (more >= s.area * share) {
                    const under = k + 1 < deep.length ? deep[k + 1].d : 0;
                    return deep[k].d + ((s.area * share - a) / deep[k].a) * (under - deep[k].d);
                }
                a = more;
            }
            return 0;
        };
        const full = water(0);
        each[o + seas_1.IS.DEEP] = most;
        each[o + seas_1.IS.AREA] = s.area;
        each[o + seas_1.IS.LEFT] = s.area;
        each[o + seas_1.IS.LESS] = 1;
        each.set(at.subarray(deep[0].c * 3, deep[0].c * 3 + 3), o + seas_1.IS.X);
        if ((n & 7) === 7)
            yield;
        if (s.holds === 1)
            continue;
        yield;
        const gone = s.holds < GONE;
        const level = levelOf(gone ? LOWEST : s.holds);
        const left = water(level);
        const less = gone ? 1e6 : full / Math.max(1e-9, left);
        let lo = 0;
        let hi = most;
        for (let k = 0; k < 30; k += 1) {
            const m = (lo + hi) / 2;
            if (water(m) > full * BRINE)
                lo = m;
            else
                hi = m;
        }
        each[o + seas_1.IS.FELL] = level;
        each[o + seas_1.IS.LESS] = less;
        each[o + seas_1.IS.GONE] = gone ? 1 : 0;
        each[o + seas_1.IS.LEFT] = gone ? 0 : s.area * s.holds;
        each[o + seas_1.IS.SALT] = less * BRINE >= 1 ? Math.min(SALT_MOST, hi / level) : less >= 3 ? RIM_BRINE : RIM_BLUE;
    }
    exports.BOOKS.sun = sun;
    exports.BOOKS.seas = seas;
    yield;
    /* 4. laid on the net, a little past each shore, with a rim round each face */
    let edge = [...of.keys()].filter((c) => of[c] >= 0);
    for (let r = 0; r < PAST; r += 1) {
        const more = [];
        const was = of.slice();
        // (A place two seas come to at once is the greater one's.)
        for (const c of edge)
            for (let d = 0; d < 8; d += 1) {
                const j = next[c * 8 + d];
                if (was[j] >= 0)
                    continue;
                if (of[j] < 0)
                    more.push(j);
                if (of[j] < 0 || seas[was[c]].area > seas[of[j]].area)
                    of[j] = was[c];
            }
        edge = more;
        yield;
    }
    const cells = 6 * seas_1.RIMMED * seas_1.RIMMED;
    const out = { fell: new Float32Array(cells), has: new Float32Array(cells), gone: new Float32Array(cells), of: new Int16Array(cells).fill(-1), near: new Uint8Array(cells), each, sun };
    const inner = (c) => (Math.floor(c / (seas_1.SEA_NET * seas_1.SEA_NET)) * seas_1.RIMMED + (Math.floor(c / seas_1.SEA_NET) % seas_1.SEA_NET) + 1) * seas_1.RIMMED + (c % seas_1.SEA_NET) + 1;
    for (let c = 0; c < CELLS; c += 1) {
        const k = inner(c);
        const n = of[c];
        out.of[k] = n;
        if (n < 0) {
            if (wet[c] >= DRY_COUNTRY || heat[c] <= 0)
                continue;
            out.fell[k] = POND;
            out.has[k] = POND_HAS;
        }
        else if (each[n * seas_1.EACH + seas_1.IS.FELL] > 0) {
            out.fell[k] = each[n * seas_1.EACH + seas_1.IS.FELL];
            out.has[k] = 1;
            out.gone[k] = each[n * seas_1.EACH + seas_1.IS.GONE];
        }
    }
    yield;
    // The rims: over an edge the very cell that lies across it, in the same row, so that both faces read one number there; at a corner the mean of the three that meet.
    const last = seas_1.SEA_NET - 1;
    const past = 1 + 1e-6;
    for (let f = 0; f < 6; f += 1) {
        const at2 = (i, j) => (f * seas_1.RIMMED + j + 1) * seas_1.RIMMED + i + 1;
        const copy = (k, c) => {
            const from = inner(c);
            out.fell[k] = out.fell[from];
            out.has[k] = out.has[from];
            out.gone[k] = out.gone[from];
            out.of[k] = out.of[from];
        };
        for (let i = 0; i < seas_1.SEA_NET; i += 1) {
            const m = middle(i);
            if ((i & 15) === 15)
                yield;
            copy(at2(-1, i), cellOf(...place(f, -past, m)));
            copy(at2(seas_1.SEA_NET, i), cellOf(...place(f, past, m)));
            copy(at2(i, -1), cellOf(...place(f, m, -past)));
            copy(at2(i, seas_1.SEA_NET), cellOf(...place(f, m, past)));
        }
        for (const [i, j] of [[-1, -1], [seas_1.SEA_NET, -1], [-1, seas_1.SEA_NET], [seas_1.SEA_NET, seas_1.SEA_NET]]) {
            const [x, y] = [i < 0 ? 0 : last, j < 0 ? 0 : last];
            const three = [at2(x, y), at2(i, y), at2(x, j)];
            const k = at2(i, j);
            for (const g of [out.fell, out.has, out.gone])
                g[k] = (g[three[0]] + g[three[1]] + g[three[2]]) / 3;
            out.of[k] = out.of[three[0]];
        }
    }
    for (let f = 0; f < 6; f += 1)
        for (let j = 1; j <= seas_1.SEA_NET; j += 1)
            for (let i = 1; i <= seas_1.SEA_NET; i += 1) {
                if (i === 1 && (j & 15) === 0)
                    yield;
                const k = (f * seas_1.RIMMED + j) * seas_1.RIMMED + i;
                let any = 0;
                for (let y = -1; y <= 1; y += 1)
                    for (let x = -1; x <= 1; x += 1)
                        if (out.has[k + y * seas_1.RIMMED + x] > 0)
                            any = 1;
                out.near[k] = any;
            }
    return out;
}
