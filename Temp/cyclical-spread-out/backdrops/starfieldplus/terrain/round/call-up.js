"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CallUp = exports.LEAVES = exports.WOOD = exports.TUFTS = exports.PEBBLES = exports.BALLS = exports.SLOTS = exports.margin = exports.TWIGS = exports.LEAN = exports.GONE = exports.ACROSS = exports.TILE = void 0;
exports.reachOf = reachOf;
exports.cutTiles = cutTiles;
exports.TILE = 64;
/** Numbers a row of the texture holds: two texels a thing, 4096 texels across. */
exports.ACROSS = 4096;
/** A height under the world: a thing dug away or felled. */
exports.GONE = -1e9;
/** How far each kind of plant leans over, against its own height (`near-words.ts` draws by these same numbers): kind 12, the river's reeds, lies down. */
exports.LEAN = [0, 0, 0, 0, 0, 0.55, 0.75, 0.95, 0.6, 0.2, 0, 0, 5.5];
/** The thicknesses a part's wood is counted by, thickest first (`Part.thick`). */
exports.TWIGS = [0.12, 0.06, 0.03, 0.015, 0.0075];
const fract = (v) => v - Math.floor(v);
/**
 * From how far off a thing is told. A stone: far < reach * px * tell. A tuft: (full / far)^2 > 1 / reach^2. A leaf: 1.3 one / (d d) > its number, reach = 1 / its root. Wood: 2 wide px / d > 0.16. Nought: it is gone.
 */
function reachOf(what, F, o) {
    if (F[o + 2] < -1e8)
        return 0;
    if (what === 'stone')
        return Math.abs(F[o + 3]) / (0.62 + 0.42 * fract((((F[o + 4] >> 16) & 255) / 255) * 7.31) - 1e-3);
    if (what === 'tuft')
        return (F[o + 3] === 9 ? 1.6 : 1) / Math.sqrt(Math.max(1e-9, F[o + 4]));
    if (what === 'leaf')
        return 1 / Math.sqrt(Math.max(1e-9, F[o + 3]));
    return Math.abs(F[o + 3]) / 0.08;
}
/** How far round its own place a thing can cover anything: to the sides, and up and down. What is widened to so many cells far off (blades, twigs, leaves) is no matter of metres: that lies in how wide the picture is looked at (`margin`). */
const AROUND = { side: 0, up: 0 };
function around(what, F, o) {
    if (what === 'stone') { // (Its shape goes out to 1.48 of its half width at the most; lying on a slope it is lifted by as much as it leans.)
        const r = Math.abs(F[o + 3]) * 0.74, n = Math.min(1, Math.hypot(F[o + 5], F[o + 6])), nz = Math.sqrt(1 - n * n);
        AROUND.side = r * (1 + 0.97 * n);
        AROUND.up = r * (0.97 * nz + 0.26 + n / Math.max(0.5, nz));
    }
    else if (what === 'tuft') {
        const tall = F[o + 5];
        AROUND.side = tall * (exports.LEAN[F[o + 3]] + 0.5) + 0.42;
        AROUND.up = tall * 1.35 + 0.1;
    }
    else if (what === 'leaf')
        AROUND.side = AROUND.up = 0.35;
    else
        AROUND.side = AROUND.up = Math.max(Math.abs(F[o + 3]), fract(F[o + 7] / 10) * 10) + 0.02;
}
const KEY = new Float32Array(exports.TILE), ROW = new Float32Array(exports.TILE * 8), WHOSE = new Uint32Array(exports.TILE), ORDER = new Uint16Array(exports.TILE);
/** One tile's things sorted by reach, and its box. */
function settle(c, what, t) {
    const { rows: F, reach: R, whose, box } = c, a = c.from[t], n = c.from[t + 1] - a, b = t * 6;
    for (let k = 0; k < n; k += 1) {
        const r = reachOf(what, F, (a + k) * 8);
        let q = k;
        while (q > 0 && KEY[q - 1] < r) {
            KEY[q] = KEY[q - 1];
            ORDER[q] = ORDER[q - 1];
            q -= 1;
        }
        KEY[q] = r;
        ORDER[q] = k;
    }
    for (let k = 0; k < n; k += 1) {
        const from = (a + ORDER[k]) * 8;
        for (let v = 0; v < 8; v += 1)
            ROW[k * 8 + v] = F[from + v];
        WHOSE[k] = whose[a + ORDER[k]];
    }
    let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9, big = 0;
    for (let k = 0; k < n; k += 1) {
        const o = (a + k) * 8;
        for (let v = 0; v < 8; v += 1)
            F[o + v] = ROW[k * 8 + v];
        R[a + k] = KEY[k];
        whose[a + k] = WHOSE[k];
        if (!(KEY[k] > 0))
            continue;
        around(what, F, o);
        const { side, up } = AROUND, x = F[o], y = F[o + 1], z = F[o + 2], wood = what === 'wood', X = wood ? F[o + 4] : x, Y = wood ? F[o + 5] : y, Z = wood ? F[o + 6] : z;
        if (what === 'stone')
            big = Math.max(big, Math.abs(F[o + 3]));
        x0 = Math.min(x0, x - side, X - side);
        x1 = Math.max(x1, x + side, X + side);
        y0 = Math.min(y0, y - side, Y - side);
        y1 = Math.max(y1, y + side, Y + side);
        z0 = Math.min(z0, z - up, Z - up);
        z1 = Math.max(z1, z + up, Z + up);
    }
    // (Told in halves of the numbers they came from: a hair more, so that nothing is rounded out of its box.)
    box[b] = x0 - 1e-3;
    box[b + 1] = y0 - 1e-3;
    box[b + 2] = z0 - 1e-3;
    box[b + 3] = x1 + 1e-3;
    box[b + 4] = y1 + 1e-3;
    box[b + 5] = z1 + 1e-3;
    c.big[t] = big;
}
/** All parts into tiles. It reads the things only, so it may run in the helper that makes a square. */
function cutTiles(things) {
    const src = new Float32Array(things.body), parts = things.parts;
    let n = 0, most = 0;
    for (const p of parts) {
        n += p.n;
        most = Math.max(most, p.n);
    }
    const room = Math.ceil(n / (exports.TILE / 2)) + parts.length + 1, tall = Math.max(1, Math.ceil((n * 2) / exports.ACROSS)), rows = new Float32Array(exports.ACROSS * tall * 4), whose = new Uint32Array(n), from = new Uint32Array(room + 1), part = new Uint32Array(room), first = new Uint32Array(parts.length + 1);
    const order = new Uint32Array(most), X = new Float32Array(most), Y = new Float32Array(most);
    let at = 0, tiles = 0, base = 0, who = 0;
    /** The middle one of order[lo..hi) by K where it belongs, the lesser before it. */
    const halve = (K, lo, hi, mid) => {
        let a = lo, b = hi - 1;
        while (a < b) {
            const u = K[order[a]], v = K[order[(a + b) >> 1]], w = K[order[b]], pivot = u < v ? (v < w ? v : u < w ? w : u) : u < w ? u : v < w ? w : v;
            let i = a, j = b;
            while (i <= j) {
                while (K[order[i]] < pivot)
                    i += 1;
                while (K[order[j]] > pivot)
                    j -= 1;
                if (i <= j) {
                    const s = order[i];
                    order[i] = order[j];
                    order[j] = s;
                    i += 1;
                    j -= 1;
                }
            }
            if (mid <= j)
                b = j;
            else if (mid >= i)
                a = i;
            else
                return;
        }
    };
    const cut = (lo, hi) => {
        if (hi - lo <= exports.TILE) {
            from[tiles] = at;
            part[tiles] = who;
            tiles += 1;
            for (let k = lo; k < hi; k += 1) {
                const o = base + order[k] * 8;
                for (let v = 0; v < 8; v += 1)
                    rows[at * 8 + v] = src[o + v];
                whose[at] = o / 8;
                at += 1;
            }
            return;
        }
        let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
        for (let k = lo; k < hi; k += 1) {
            const x = X[order[k]], y = Y[order[k]];
            if (x < x0)
                x0 = x;
            if (x > x1)
                x1 = x;
            if (y < y0)
                y0 = y;
            if (y > y1)
                y1 = y;
        }
        const mid = (lo + hi) >> 1;
        halve(x1 - x0 > y1 - y0 ? X : Y, lo, hi, mid);
        cut(lo, mid);
        cut(mid, hi);
    };
    parts.forEach((p, k) => { first[k] = tiles; base = p.from; who = k; for (let i = 0; i < p.n; i += 1) {
        order[i] = i;
        X[i] = src[base + i * 8];
        Y[i] = src[base + i * 8 + 1];
    } if (p.n > 0)
        cut(0, p.n); });
    first[parts.length] = tiles;
    from[tiles] = at;
    const c = { things: n, tiles, rows, reach: new Float32Array(n), whose, box: new Float32Array(tiles * 6), from: from.slice(0, tiles + 1), big: new Float32Array(tiles), part: part.slice(0, tiles), first };
    for (let t = 0; t < tiles; t += 1)
        settle(c, parts[part[t]].what, t);
    return c;
}
/** How many cells beyond the picture's edge a thing may stand and still reach into it: far off, twigs and blades are kept a share of a cell wide, and the leaves that are left grow by those that went. */
const margin = (leaf) => 1 + 1.05 * Math.sqrt(leaf);
exports.margin = margin;
/** One call each, in the order they are drawn: three balls, pebbles beside balls and pebbles for whole parts, tufts by nearness and faces, wood near and far, leaves by how many and near and far. */
exports.SLOTS = 17, exports.BALLS = 0, exports.PEBBLES = 3, exports.TUFTS = 5, exports.WOOD = 11, exports.LEAVES = 13;
/** Steps of nearness, two to a halving, from half a metre on: near things first, without a sort. */
const STEPS = 24;
class CallUp {
    constructor(cut, parts) {
        this.cut = cut;
        this.parts = parts;
        /** The list: thing numbers (24 bits; the upper eight are kept free for how often a thing's tile has been changed), slot after slot: where each begins, and how many. */
        this.ids = new Uint32Array(1 << 18);
        this.start = new Uint32Array(exports.SLOTS);
        this.many = new Uint32Array(exports.SLOTS);
        /** What the last list was made of. */
        this.told = { things: 0, looked: 0 };
        this.tag = 0;
        /** What was found, in runs: the first thing, how many, and slot and step in one. */
        this.runs = 0;
        this.runAt = new Uint32Array(1 << 15);
        this.runN = new Uint32Array(1 << 15);
        this.runK = new Uint16Array(1 << 15);
        this.count = new Uint32Array(exports.SLOTS * STEPS);
        /** TREES THAT FALL (`fell.ts`): the tiles that hold some of them, and by which fall's number each of their things goes. */
        this.falls = new Map();
        /** The tiles changed since the card last had them. */
        this.changed = [];
        this.card = null;
        this.ages = new Uint8Array(cut.tiles);
        this.loose = new Uint8Array(cut.tiles);
    }
    run(at, n, k) {
        if (this.runs === this.runAt.length) {
            const wider = (a, b) => { b.set(a); return b; }, l = this.runs * 2;
            this.runAt = wider(this.runAt, new Uint32Array(l));
            this.runN = wider(this.runN, new Uint32Array(l));
            this.runK = wider(this.runK, new Uint16Array(l));
        }
        this.runAt[this.runs] = at + this.tag;
        this.runN[this.runs] = n;
        this.runK[this.runs] = k;
        this.runs += 1;
        this.count[k] += n;
    }
    /** THE LIST for one picture, or (`light`) for the sun's square, out of the first `lotsN` parts that near.ts has found. How many things it holds. */
    list(s, rung, lots, lotsN, light) {
        const { box, reach: R, rows: F, from, big, first } = this.cut, { ex, ey, ez, px, fine, pebbles, planes: P } = s, { middle: m, su, sv, to, wide, deep } = s.sun, tell = Math.min(1.5, fine), { full, last, ball } = rung, leaf = light ? Math.max(6, rung.leaf) : rung.leaf, leafReach = Math.sqrt((0.0225 * 1.3) / leaf) * px, swap = Math.sqrt((0.0225 * 1.3 * 16) / rung.leaf) * px;
        const p0 = P[0], p1 = P[1], p2 = P[2], p3 = P[3], p4 = P[4], p5 = P[5], p6 = P[6], p7 = P[7], p8 = P[8], p9 = P[9], p10 = P[10], p11 = P[11];
        let looked = 0;
        this.runs = 0;
        this.count.fill(0);
        for (let q = 0; q < lotsN; q += 1) {
            const l = lots[q], w = l.part.what, thin = l.part.thin === 1;
            let slot = -1, balls = -1, least = 0;
            if (w === 'stone') {
                if (l.mesh > 0)
                    balls = exports.BALLS + 3 - l.mesh;
                if (l.thin && !(light && l.mesh > 0))
                    slot = exports.PEBBLES + (l.mesh === 0 ? 1 : 0);
            }
            else if (w === 'tuft')
                slot = exports.TUFTS + l.band * 2 + (l.thin ? 1 : 0);
            else if (w === 'leaf')
                slot = exports.LEAVES + (l.mesh > 1 ? 0 : 2) + (thin ? 1 : 0);
            else {
                slot = exports.WOOD + (thin ? 1 : 0);
                if (light) {
                    const twig = (0.16 * l.far) / px / 2;
                    let k = 0;
                    while (k < 5 && exports.TWIGS[k] > twig)
                        k += 1;
                    least = k >= 5 ? 1e-9 : exports.TWIGS[k] / 0.08;
                }
            }
            for (let t = first[l.at], end = first[l.at + 1]; t < end; t += 1) {
                looked += 1;
                const o = t * 6, x0 = box[o] - ex, y0 = box[o + 1] - ey, x1 = box[o + 3] - ex, y1 = box[o + 4] - ey, z1 = box[o + 5] - ez;
                if (x1 < x0)
                    continue; // (All of it is gone.)
                // (The ball bends away under the level frame: the farthest of it lies this much lower.)
                const wx = -x0 > x1 ? -x0 : x1, wy = -y0 > y1 ? -y0 : y1, wide2 = wx * wx + wy * wy, z0 = box[o + 2] - ez - wide2 / 12742000;
                const nx = x0 > 0 ? x0 : x1 < 0 ? -x1 : 0, ny = y0 > 0 ? y0 : y1 < 0 ? -y1 : 0, nz = z0 > 0 ? z0 : z1 < 0 ? -z1 : 0, flat2 = nx * nx + ny * ny, far = Math.sqrt(flat2 + nz * nz);
                if (light) {
                    const hx = (x1 - x0) / 2, hy = (y1 - y0) / 2, hz = (z1 - z0) / 2, mx = x0 + hx + ex - m[0], my = y0 + hy + ey - m[1], mz = z0 + hz + ez - m[2], more = wide + (w === 'leaf' ? (1.05 * Math.sqrt(leaf) * (far + 2 * (hx + hy + hz))) / px : 0.1);
                    if (Math.abs(mx * su[0] + my * su[1] + mz * su[2]) > more + hx * Math.abs(su[0]) + hy * Math.abs(su[1]) + hz * Math.abs(su[2]) || Math.abs(mx * sv[0] + my * sv[1] + mz * sv[2]) > more + hx * Math.abs(sv[0]) + hy * Math.abs(sv[1]) + hz * Math.abs(sv[2]) || Math.abs(mx * to[0] + my * to[1] + mz * to[2]) > deep + 1 + hx * Math.abs(to[0]) + hy * Math.abs(to[1]) + hz * Math.abs(to[2]))
                        continue;
                }
                else {
                    if ((p0 > 0 ? x1 : x0) * p0 + (p1 > 0 ? y1 : y0) * p1 + (p2 > 0 ? z1 : z0) * p2 < 0 || (p3 > 0 ? x1 : x0) * p3 + (p4 > 0 ? y1 : y0) * p4 + (p5 > 0 ? z1 : z0) * p5 < 0 || (p6 > 0 ? x1 : x0) * p6 + (p7 > 0 ? y1 : y0) * p7 + (p8 > 0 ? z1 : z0) * p8 < 0 || (p9 > 0 ? x1 : x0) * p9 + (p10 > 0 ? y1 : y0) * p10 + (p11 > 0 ? z1 : z0) * p11 < 0)
                        continue;
                }
                // (Trees have two lists, one for near by and one for far off: each piece is drawn out of one of them.)
                if (slot >= exports.WOOD && (thin ? wide2 < swap * swap : flat2 > swap * swap))
                    continue;
                let need;
                if (w === 'stone')
                    need = (far > 0.3 ? far : 0.3) / (px * tell * (light || (balls >= 0 && fine < 0.5) ? 1 : pebbles)); // (Whole stones, nine cells wide and more, are told by either while enough is told at all.)
                else if (w === 'tuft') {
                    let k = (last - far) / (last * 0.33);
                    if (k <= 0)
                        continue;
                    if (k > 1)
                        k = 1;
                    need = (far > full ? far / full : 1) / Math.sqrt(k * k * (3 - 2 * k));
                }
                else if (w === 'leaf')
                    need = (far > 0.5 ? far : 0.5) / leafReach;
                else
                    need = light ? least : (far > 0.5 ? far : 0.5) / px;
                need *= 0.9995; // (The card reckons in shorter numbers.)
                const a = from[t], e = from[t + 1];
                let lo = a, hi = e;
                if (R[lo] <= need)
                    continue;
                if (R[e - 1] > need)
                    lo = e;
                else {
                    while (hi - lo > 1) {
                        const mid = (lo + hi) >> 1;
                        if (R[mid] > need)
                            lo = mid;
                        else
                            hi = mid;
                    }
                    lo += 1;
                }
                this.tag = this.ages[t] * 16777216;
                let step = far < 0.5 ? 0 : (Math.log2(far) * 2 + 2) | 0;
                if (step >= STEPS)
                    step = STEPS - 1;
                if (slot >= exports.WOOD && this.falls.size > 0) {
                    const by = this.falls.get(t);
                    if (by !== undefined) {
                        for (let i = a, since = a; i < lo; i += 1)
                            if (i + 1 === lo || by[i + 1 - a] !== by[i - a]) {
                                this.tag = by[i - a] * 16777216;
                                this.run(since, i + 1 - since, slot * STEPS + step);
                                since = i + 1;
                            }
                        continue;
                    }
                }
                if (balls < 0 || (!light && big[t] * px < 0.999 * ball * (far > 0.3 ? far : 0.3))) {
                    if (slot >= 0)
                        this.run(a, lo - a, slot * STEPS + step);
                    continue;
                }
                if (light) {
                    this.run(a, lo - a, balls * STEPS + step);
                    continue;
                }
                // A tile with stones large enough for their full shape: each goes where it belongs, its neighbours with it as long as they are alike.
                if (this.loose[t] === 1) {
                    if (slot >= 0)
                        this.run(a, lo - a, slot * STEPS + step);
                    this.run(a, lo - a, balls * STEPS + step);
                    continue;
                }
                let was = 0, since = a;
                for (let i = a; i <= lo; i += 1) {
                    let is = 0;
                    if (i < lo) {
                        const r = i * 8, u = F[r] - ex, v = F[r + 1] - ey, z = F[r + 2] - ez, d = Math.sqrt(u * u + v * v + z * z), cells = (Math.abs(F[r + 3]) * px) / (d > 0.3 ? d : 0.3);
                        is = cells < ball * 0.999 ? 1 : cells > ball * 1.001 ? 2 : 3;
                    }
                    if (is === was)
                        continue;
                    if (was & 1 && slot >= 0)
                        this.run(since, i - since, slot * STEPS + step);
                    if (was & 2)
                        this.run(since, i - since, balls * STEPS + step);
                    was = is;
                    since = i;
                }
            }
        }
        // Slot by slot, near steps first: where each begins, and the numbers put there.
        let at = 0;
        const { count, runAt, runN, runK } = this;
        for (let g = 0; g < exports.SLOTS; g += 1) {
            this.start[g] = at;
            for (let k = g * STEPS, e = k + STEPS; k < e; k += 1) {
                const n = count[k];
                count[k] = at;
                at += n;
            }
            this.many[g] = at - this.start[g];
        }
        if (at > this.ids.length)
            this.ids = new Uint32Array(Math.max(at, this.ids.length * 2));
        const ids = this.ids;
        for (let r = 0, n = this.runs; r < n; r += 1) {
            const k = runK[r];
            let to = count[k], i = runAt[r];
            for (const e = i + runN[r]; i < e; i += 1)
                ids[to++] = i;
            count[k] = to;
        }
        this.told.things = at;
        this.told.looked = looked;
        return at;
    }
    /** Every tile with something to lower (trees stand on their roots) that comes within a circle. */
    touched(x, y, r, f) {
        const { box, first } = this.cut;
        for (let k = 0; k < this.parts.length; k += 1) {
            const p = this.parts[k];
            if (p.what === 'wood' || p.what === 'leaf' || p.x > x + r + 1 || p.x + p.size < x - r - 1 || p.y > y + r + 1 || p.y + p.size < y - r - 1)
                continue;
            for (let t = first[k]; t < first[k + 1]; t += 1) {
                const b = t * 6;
                if (box[b] <= x + r && box[b + 3] >= x - r && box[b + 1] <= y + r && box[b + 4] >= y - r)
                    f(t);
            }
        }
    }
    /** A stroke was made: what lies there is `deep` lower at the most (or higher), and is looked for so until its tile has taken it. */
    loosen(x, y, r, deep) { const { box, part } = this.cut; let last = -1; this.touched(x, y, r, (t) => { const k = part[t], p = this.parts[k]; this.loose[t] = 1; if (deep > 0)
        box[t * 6 + 2] -= deep;
    else
        box[t * 6 + 5] -= deep; if (k !== last) {
        last = k;
        if (deep > 0)
            p.lo -= deep;
        else
            p.hi -= deep;
    } }); }
    /** What goes with a thing's number in its upper eight bits, for whoever lists tiles by himself (`shade.ts`): its tile's strokes, or its fall. */
    tagOf(t, k) { return (this.falls.size > 0 ? this.falls.get(t)?.[k] ?? this.ages[t] : this.ages[t]) * 16777216; }
    /** A tree begins to fall: every tile with any of it, into `tiles`; it is looked for all round its foot from now on, so far as it reaches. */
    fell(x, y, z, reach, tree, slot, of, tiles) {
        const { box, first, from, whose } = this.cut;
        for (let k = 0; k < this.parts.length; k += 1) {
            const p = this.parts[k];
            if ((p.what !== 'wood' && p.what !== 'leaf') || p.x > x + reach || p.x + p.size < x - reach || p.y > y + reach || p.y + p.size < y - reach)
                continue;
            let some = false;
            for (let t = first[k]; t < first[k + 1]; t += 1) {
                const b = t * 6;
                if (box[b] > x + reach || box[b + 3] < x - reach || box[b + 1] > y + reach || box[b + 4] < y - reach)
                    continue;
                let had = this.falls.get(t), here = false;
                for (let i = from[t]; i < from[t + 1]; i += 1)
                    if (of[whose[i]] === tree) {
                        if (had === undefined)
                            this.falls.set(t, (had = new Uint8Array(from[t + 1] - from[t])));
                        had[i - from[t]] = slot;
                        here = true;
                    }
                if (!here)
                    continue;
                tiles.add(t);
                some = true;
                box[b] = Math.min(box[b], x - reach);
                box[b + 1] = Math.min(box[b + 1], y - reach);
                box[b + 2] = Math.min(box[b + 2], z - reach * 0.8);
                box[b + 3] = Math.max(box[b + 3], x + reach);
                box[b + 4] = Math.max(box[b + 4], y + reach);
                box[b + 5] = Math.max(box[b + 5], z + reach);
            }
            if (!some)
                continue;
            const x0 = Math.min(p.x, x - reach), y0 = Math.min(p.y, y - reach);
            p.size = Math.max(p.x + p.size, x + reach) - x0;
            p.size = Math.max(p.size, p.y + p.size - y0, y + reach - y0);
            p.x = x0;
            p.y = y0;
            p.lo = Math.min(p.lo, z - reach * 0.8);
            p.hi = Math.max(p.hi, z + reach);
        }
    }
    /** It lies: what one tile has of it is changed for good, by `f`. */
    lay(t, slot, f) {
        const had = this.falls.get(t), { from, rows } = this.cut;
        if (had === undefined)
            return;
        const wood = this.parts[this.cut.part[t]].what === 'wood', a = from[t];
        let more = false;
        for (let k = 0; k < had.length; k += 1) {
            if (had[k] === slot) {
                f(rows, (a + k) * 8, wood);
                had[k] = 0;
            }
            else if (had[k] !== 0)
                more = true;
        }
        // (Another tree of the same tile still falls: its things keep their places, and all its room.)
        if (more) {
            if (!this.changed.includes(t))
                this.changed.push(t);
        }
        else {
            this.falls.delete(t);
            this.anew(t);
        }
    }
    /** A tile whose rows were changed: sorted and boxed again, and sent. */
    anew(t) { settle(this.cut, this.parts[this.cut.part[t]].what, t); this.loose[t] = 0; if (!this.changed.includes(t))
        this.changed.push(t); }
    lost() { this.card = null; }
    /** All rows to the card, and the buffer the lists will lie in. */
    begin(gl) {
        const { rows } = this.cut, tall = rows.length / (exports.ACROSS * 4), t = gl.createTexture(), list = gl.createBuffer();
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, exports.ACROSS, tall);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, exports.ACROSS, tall, gl.RGBA, gl.FLOAT, rows);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.bindTexture(gl.TEXTURE_2D, null);
        this.changed.length = 0;
        this.card = { gl, rows: t, list };
        return list;
    }
    get buffer() { return this.card?.list ?? null; }
    /** The last list to the card, and the rows of the tiles that were changed since, those alone. The rows are left bound at the sixth place. */
    send(gl, ids = true) {
        const c = this.card;
        if (c === null)
            return;
        gl.activeTexture(gl.TEXTURE5);
        gl.bindTexture(gl.TEXTURE_2D, c.rows);
        const { from, rows } = this.cut;
        for (let k = 0; k < this.changed.length; k += 1) {
            const t = this.changed[k];
            for (let a = from[t] * 2, e = from[t + 1] * 2; a < e;) {
                const x = a % exports.ACROSS, w = Math.min(exports.ACROSS - x, e - a);
                gl.texSubImage2D(gl.TEXTURE_2D, 0, x, (a - x) / exports.ACROSS, w, 1, gl.RGBA, gl.FLOAT, rows, a * 4);
                a += w;
            }
        }
        this.changed.length = 0;
        if (!ids)
            return;
        gl.bindBuffer(gl.ARRAY_BUFFER, c.list);
        if (this.told.things > 0)
            gl.bufferData(gl.ARRAY_BUFFER, this.ids, gl.STREAM_DRAW, 0, this.told.things);
    }
    /**
     * Somebody dug, heaped or felled round a place: `f` is given the rows, where a thing's eight numbers begin, which thing of the things as they came it is, and what; it changes them (a height of GONE takes it away) and says whether it did.
     * Only the tiles it lies in are sorted again and sent again. How many things were changed.
     */
    change(x, y, r, f) {
        const { rows, box, from, whose, part, tiles } = this.cut;
        let all = 0;
        for (let t = 0; t < tiles; t += 1) {
            const b = t * 6;
            if (box[b] > x + r || box[b + 3] < x - r || box[b + 1] > y + r || box[b + 4] < y - r)
                continue;
            const p = this.parts[part[t]];
            let did = 0;
            for (let k = from[t]; k < from[t + 1]; k += 1) {
                const o = k * 8;
                if (Math.hypot(rows[o] - x, rows[o + 1] - y) >= r || !f(rows, o, whose[k], p.what))
                    continue;
                did += 1;
                const z = rows[o + 2];
                if (z > -1e8) {
                    p.lo = Math.min(p.lo, z);
                    p.hi = Math.max(p.hi, z);
                    if (p.what === 'stone')
                        p.most = Math.max(p.most ?? 0, Math.abs(rows[o + 3]));
                }
            } // (Its part goes as high and as low as it must, no more: by how near a part is its things have their shapes.)
            if (did === 0)
                continue;
            settle(this.cut, p.what, t);
            if (!this.changed.includes(t))
                this.changed.push(t);
            all += did;
        }
        return all;
    }
}
exports.CallUp = CallUp;
