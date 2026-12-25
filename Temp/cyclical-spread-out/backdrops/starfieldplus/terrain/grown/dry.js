"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.brineLives = exports.panKind = exports.PAN = exports.RELIEF_LAID = exports.LAID = exports.SEEN = exports.GROWN = void 0;
exports.drySteps = drySteps;
exports.layAt = layAt;
exports.panAt = panAt;
/**
 * THE DRIED AND CRACKED SEA (Luke, 2026-12-23: "i like the dried and cracked sea, but i like all"; docs/lanes/dried-sea/): the pans of a SALT world as the
 * floors of seas that dried by stages. From the shore inward: mud split into plates, small at the rim and large where it is deep; white salt crossed by low
 * ridges of its own; a pink rim, then a red one; the last pool. Some pans have none left, only salt.
 *
 * ONE NUMBER DECIDES: how deep the old sea was at a place (`depthAt`: 0 at the pan's edge, a bowl with the hollows and swells of its floor, and one hollow
 * deeper than the rest). Salt lies under the level at which nine tenths of the water had gone; the pool stands where what is left of it does; the red and
 * the pink are the last brine round it, where only its own life was left; mud is thicker the deeper the sea was over it, and its plates larger.
 *
 * CRACKS: seeds fixed on the cube's faces give the first plates; each is split across its longest way by its own dice until it is small enough for its mud.
 * A place asks only its own plate, so it is the same from every road and at any fineness, with no margin and no blend; a new crack stops on an older one.
 * The whole pattern is read a little aside, so its lines wander and what met still meets. RIDGES are the first plates of a finer net, all of one size: brine
 * turning over in the ground makes them, not the crust's thickness (Lasser and others, Physical Review X 2023). They stand up; they are no cracks.
 *
 * Only `+ - * /`, `Math.floor`, `Math.sqrt` and the world's own noise. `salt.ts` asks this file, never the other way round.
 */
const noise_1 = require("../noise");
/** The dried sea: its one switch. Off, a pan is the bare salt it was. A world keeps it as it was when it was made (`World.dry`). */
exports.GROWN = { dry: false };
const smooth = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
};
const smoothSlope = (edge0, edge1, x) => {
    const t = (x - edge0) / (edge1 - edge0);
    return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (edge1 - edge0);
};
/* ------------------------------------------------------------------ how deep the old sea was */
/** How soon its floor falls away from the shore (radians). */
const BOWL = 0.1;
/** The floor's hollows and swells: waves round the world, how tall, how much less at each 2.1 times finer. */
const FLOOR = 0.78;
const SWELL = 0.2;
const SWELL_F = 3.4;
const SWELL_FALL = 0.3;
const SWELLS = 2;
/** The hollow the last water ran to: how much deeper, and how wide (of its pan's radius). */
const HOLLOW = 0.38;
const HOLLOW_WIDE = 0.7;
/** What the water left is ragged by this (each its own wave wide), but nowhere so that an edge folds over: an island of one ground in another is a speck. */
const RAGGED = 0.2;
const RAGGED_F = 38;
const RAGGED_MOST = 6;
/** Under this share a pan has no say where two flow into one. */
const SAY = 0.12;
/** Per pan, once (`World.dry`): the hollow's middle (x, y, z) and its reach; the depths under which salt lies and the pool stands; the greatest. */
const EACH = 7;
/** How deep (0), how that changes along the ground (1 to 3), and how steeply without a shore's finest waves (4). */
const DEPTH = new Float64Array(5);
function depthAt(p, dry, w, x, y, z, fp) {
    const inn = -p.out[0];
    let sum = FLOOR;
    let gx = 0;
    let gy = 0;
    let gz = 0;
    let amp = SWELL;
    let f = SWELL_F;
    for (let o = 0; o < SWELLS; o += 1) {
        const k = f * fp;
        const fade = k <= 0.5 ? 1 : k >= 1 ? 0 : 2 - 2 * k;
        if (fade <= 0)
            break;
        sum += amp * fade * (0, noise_1.snoise)(w.contNoise, x * f + 9.1 * o, y * f - 3.3, z * f + 6.6, true);
        const g = amp * fade * f;
        gx += g * noise_1.GRAD[0];
        gy += g * noise_1.GRAD[1];
        gz += g * noise_1.GRAD[2];
        amp *= SWELL_FALL;
        f *= 2.1;
    }
    for (let n = 0; n < p.count; n += 1) {
        const k = n * EACH;
        const ex = x - dry[k];
        const ey = y - dry[k + 1];
        const ez = z - dry[k + 2];
        const r2 = dry[k + 3] * dry[k + 3];
        const s = 1 - (ex * ex + ey * ey + ez * ez) / r2;
        if (s <= 0)
            continue;
        sum += HOLLOW * s * s;
        const g = (-4 * HOLLOW * s) / r2;
        gx += g * ex;
        gy += g * ey;
        gz += g * ez;
    }
    const bowl = inn / (inn + BOWL);
    const by = (-sum * BOWL) / ((inn + BOWL) * (inn + BOWL));
    gx *= bowl;
    gy *= bowl;
    gz *= bowl;
    const bx = gx + by * p.out[4];
    const bz = gz + by * p.out[6];
    const bu = gy + by * p.out[5];
    const over = bx * x + bu * y + bz * z;
    DEPTH[4] = Math.sqrt(Math.max(0, bx * bx + bu * bu + bz * bz - over * over));
    gx += by * p.out[1];
    gy += by * p.out[2];
    gz += by * p.out[3];
    const up = gx * x + gy * y + gz * z;
    DEPTH[0] = bowl * sum;
    DEPTH[1] = gx - up * x;
    DEPTH[2] = gy - up * y;
    DEPTH[3] = gz - up * z;
}
/** The three levels at a place (salt, pool, greatest): its pan's own, or where two flow into one, between theirs. How the pool's changes along the ground: 3 to 5. */
const LEVEL = new Float64Array(6);
function levelsAt(p, dry) {
    let all = 0;
    let last = 0;
    let many = 0;
    for (let n = 0; n < p.count; n += 1)
        if (p.share[n] > SAY) {
            all += p.share[n] - SAY;
            last = n;
            many += 1;
        }
    LEVEL[3] = 0;
    LEVEL[4] = 0;
    LEVEL[5] = 0;
    if (many <= 1) {
        if (many === 0)
            for (let n = 1; n < p.count; n += 1)
                if (p.share[n] > p.share[last])
                    last = n;
        for (let m = 0; m < 3; m += 1)
            LEVEL[m] = dry[last * EACH + 4 + m];
        return;
    }
    LEVEL[0] = 0;
    LEVEL[1] = 0;
    LEVEL[2] = 0;
    for (let n = 0; n < p.count; n += 1)
        if (p.share[n] > SAY)
            for (let m = 0; m < 3; m += 1)
                LEVEL[m] += ((p.share[n] - SAY) / all) * dry[n * EACH + 4 + m];
    for (let n = 0; n < p.count; n += 1)
        if (p.share[n] > SAY)
            for (let m = 0; m < 3; m += 1)
                LEVEL[3 + m] += ((dry[n * EACH + 5] - LEVEL[1]) * p.way[n * 3 + m]) / all;
}
/** Places asked of a world, once. */
const ASKED = 9000;
/** How many times less water than the old sea is left (the least, and how much more a pan's own dice add); past GONE none is. */
const SHRUNK = 24;
const SHRUNK_MORE = 80;
const GONE = 80;
/** The water left when salt began to fall. */
const BRINE = 0.1;
/** The most of its pan a last pool covers, and the least of it that may be asked for. */
const POOL_MOST = 0.075;
const POOL_LEAST = 0.03;
/** What each sea left, in small steps (planet.ts `worldSteps`): under a millisecond each. */
function* drySteps(w, pans, ask, points) {
    const count = pans.length / 4;
    const dry = new Float64Array(count * EACH);
    const of = Array.from({ length: count }, () => []);
    const deep = new Float64Array(points.length / 3);
    const least = Float64Array.from({ length: count }, () => -1);
    for (let n = 0; n < count; n += 1)
        dry[n * EACH + 3] = 1e-9;
    for (let k = 0; k < deep.length; k += 1) {
        if ((k & 127) === 127)
            yield;
        const [x, y, z] = [points[k * 3], points[k * 3 + 1], points[k * 3 + 2]];
        const p = ask(w, x, y, z, 0.01);
        if (p.out[0] >= 0)
            continue;
        depthAt(p, dry, w, x, y, z, 0.01);
        let own = 0;
        for (let n = 1; n < count; n += 1)
            if (p.share[n] > p.share[own])
                own = n;
        of[own].push(k);
        deep[k] = DEPTH[0];
        // (The hollow lies in its own pan alone, or a pool would lie between two seas' levels.)
        if (p.share[own] > 0.97 && DEPTH[0] > least[own]) {
            least[own] = DEPTH[0];
            dry.set([x, y, z], own * EACH);
        }
    }
    for (let n = 0; n < count; n += 1)
        if (least[n] > 0)
            dry[n * EACH + 3] = HOLLOW_WIDE * pans[n * 4 + 3];
    for (let n = 0; n < count; n += 1) {
        yield;
        const list = of[n].map((k) => {
            const p = ask(w, points[k * 3], points[k * 3 + 1], points[k * 3 + 2], 0.01);
            depthAt(p, dry, w, points[k * 3], points[k * 3 + 1], points[k * 3 + 2], 0.01);
            return DEPTH[0];
        }).sort((a, b) => b - a);
        const water = (level) => {
            let s = 0;
            for (const d of list) {
                if (d <= level)
                    break;
                s += d - level;
            }
            return s;
        };
        const all = water(0);
        const levelFor = (share) => {
            let lo = 0;
            let hi = list[0] ?? 1;
            for (let k = 0; k < 40; k += 1) {
                const m = (lo + hi) / 2;
                if (water(m) > all * share)
                    lo = m;
                else
                    hi = m;
            }
            return hi;
        };
        const dice = (k) => (0, noise_1.hash32)((0, noise_1.hash32)(w.seed, 0xd21, n), k) / 4294967296;
        const greatest = list[0] ?? 1;
        const salt = levelFor(BRINE);
        const shrunk = SHRUNK + SHRUNK_MORE * dice(1);
        const wide = POOL_LEAST + (POOL_MOST - POOL_LEAST) * (1 - (shrunk - SHRUNK) / (GONE - SHRUNK));
        // (A flat floor would spread what is left over half the pan: then more of it has gone.)
        const pool = shrunk > GONE ? salt + 3.4 * (greatest - salt) : Math.max(levelFor(1 / shrunk), list[Math.floor(list.length * wide)] ?? greatest);
        dry[n * EACH + 4] = salt;
        dry[n * EACH + 5] = Math.max(salt + 0.02, pool);
        dry[n * EACH + 6] = Math.max(greatest, pool + 0.02);
    }
    return dry;
}
/* ------------------------------------------------------------------ plates */
/** The first plates lie so far apart (radians), and the salt's ridges. */
const PLATE = 0.024;
const RIDGE = 0.0085;
/** A plate is this large on no mud, and on the deepest. */
const LEAST = 0.0026;
const MOST = 0.0125;
/** ...and inside each, once one is near, a net of hair cracks: its own size this many times less. */
const HAIR = 0.2;
/** Kept of each net at most; past it all are let go and made again as they are asked for (the same ones). */
const KEPT = 6000;
/** How often a plate may be split. */
const SPLITS = 13;
/** The cube's faces, as tiles.ts has them: the way each looks, and its two sides. */
const FACES = [
    [1, 0, 0, 0, 0, -1, 0, 1, 0],
    [-1, 0, 0, 0, 0, 1, 0, 1, 0],
    [0, 1, 0, 1, 0, 0, 0, 0, -1],
    [0, -1, 0, 1, 0, 0, 0, 0, 1],
    [0, 0, 1, 1, 0, 0, 0, 1, 0],
    [0, 0, -1, -1, 0, 0, 0, 1, 0],
];
const AT = new Float64Array(3);
function onFace(x, y, z) {
    const ax = x < 0 ? -x : x;
    const ay = y < 0 ? -y : y;
    const az = z < 0 ? -z : z;
    const face = ax >= ay && ax >= az ? (x >= 0 ? 0 : 1) : ay >= az ? (y >= 0 ? 2 : 3) : z >= 0 ? 4 : 5;
    const n = face < 2 ? ax : face < 4 ? ay : az;
    const f = FACES[face];
    AT[0] = face;
    AT[1] = (x * f[3] + y * f[4] + z * f[5]) / n;
    AT[2] = (x * f[6] + y * f[7] + z * f[8]) / n;
}
const netOf = (step, salt) => ({ many: Math.floor(2 / step + 0.5), step, salt, seeds: new Map(), plates: new Map(), last: null });
function seedOf(w, net, k) {
    let s = net.seeds.get(k);
    if (s === undefined) {
        if (net.seeds.size > KEPT * 6)
            net.seeds.clear();
        const m = net.many;
        const dice = (n) => (0, noise_1.hash32)((0, noise_1.hash32)(w.seed, net.salt, n), k) / 4294967296;
        const a = (((k % m) + 0.15 + 0.7 * dice(1)) / m) * 2 - 1;
        const b = (((Math.floor(k / m) % m) + 0.15 + 0.7 * dice(2)) / m) * 2 - 1;
        const f = FACES[Math.floor(k / (m * m))];
        const x = f[0] + a * f[3] + b * f[6];
        const y = f[1] + a * f[4] + b * f[7];
        const z = f[2] + a * f[5] + b * f[8];
        const l = Math.sqrt(x * x + y * y + z * z);
        net.seeds.set(k, (s = Float64Array.of(x / l, y / l, z / l)));
    }
    return s;
}
/** The cells whose seeds may lie within `rings` cells of a place: into CELLS; how many. */
const CELLS = new Int32Array(160);
function cellsNear(net, x, y, z, rings) {
    const m = net.many;
    onFace(x, y, z);
    const face = AT[0];
    const u = ((AT[1] + 1) / 2) * m;
    const v = ((AT[2] + 1) / 2) * m;
    const [a, b] = [AT[1], AT[2]];
    let count = 0;
    if (u - rings >= 0 && v - rings >= 0 && u + rings < m && v + rings < m) {
        for (let j = Math.floor(v - rings); j <= v + rings; j += 1)
            for (let i = Math.floor(u - rings); i <= u + rings; i += 1)
                CELLS[count++] = (face * m + j) * m + i;
        return count;
    }
    // (Over a face's edge: the places round it at every half cell, each on whichever face it falls.)
    const f = FACES[face];
    for (let j = -rings; j <= rings; j += 0.5)
        for (let i = -rings; i <= rings; i += 0.5) {
            const p = a + (i * 2) / m;
            const q = b + (j * 2) / m;
            onFace(f[0] + p * f[3] + q * f[6], f[1] + p * f[4] + q * f[7], f[2] + p * f[5] + q * f[8]);
            const c = Math.max(0, Math.min(m - 1, Math.floor(((AT[1] + 1) / 2) * m)));
            const d = Math.max(0, Math.min(m - 1, Math.floor(((AT[2] + 1) / 2) * m)));
            const k = (AT[0] * m + d) * m + c;
            let known = false;
            for (let n = 0; n < count && !known; n += 1)
                known = CELLS[n] === k;
            if (!known)
                CELLS[count++] = k;
        }
    return count;
}
/** A polygon (x, y in turn) cut along a line: the side where the line's number is 0 or more, or the other. */
function half(poly, a, b, c, over) {
    const out = [];
    for (let i = 0; i < poly.length; i += 2) {
        const j = i + 2 === poly.length ? 0 : i + 2;
        const u = poly[i] * a + poly[i + 1] * b + c;
        const v = poly[j] * a + poly[j + 1] * b + c;
        if (u >= 0 === over)
            out.push(poly[i], poly[i + 1]);
        if (u >= 0 !== v >= 0) {
            const t = u / (u - v);
            out.push(poly[i] + (poly[j] - poly[i]) * t, poly[i + 1] + (poly[j + 1] - poly[i + 1]) * t);
        }
    }
    return out;
}
const piece = (poly, dice, gen, hair) => {
    let area = 0;
    for (let i = 0; i < poly.length; i += 2) {
        const j = i + 2 === poly.length ? 0 : i + 2;
        area += poly[i] * poly[j + 1] - poly[j] * poly[i + 1];
    }
    return { poly, dice, gen, hair, size: Math.sqrt(Math.abs(area) / 2), cut: undefined, one: null, two: null };
};
/** Nearer than this to a plate's side (radians) the last plate isn't trusted to be a place's own: which it is must not hang on the road there. */
const SURE = 1e-7;
/** The place (x, y, z) in the plane that touches the ball at its plate's seed, where the lines half way between two seeds are straight: into ON. */
const ON = new Float64Array(3);
const onPlate = (s, x, y, z) => {
    const d = x * s.q[0] + y * s.q[1] + z * s.q[2];
    ON[0] = (x * s.e[0] + y * s.e[1] + z * s.e[2]) / d;
    ON[1] = (x * s.n[0] + y * s.n[1] + z * s.n[2]) / d;
    ON[2] = d;
};
function plateAt(w, net, x, y, z) {
    const was = net.last;
    if (was !== null) {
        onPlate(was, x, y, z);
        let inside = ON[2] > 0.5;
        const l = was.sides;
        for (let i = 0; inside && i < l.length; i += 3)
            inside = ON[0] * l[i] + ON[1] * l[i + 1] + l[i + 2] > SURE;
        if (inside)
            return was;
    }
    const count = cellsNear(net, x, y, z, 1.5);
    let own = 0;
    let top = -2;
    for (let n = 0; n < count; n += 1) {
        const s = seedOf(w, net, CELLS[n]);
        const d = s[0] * x + s[1] * y + s[2] * z;
        if (d > top || (d === top && CELLS[n] < own)) {
            top = d;
            own = CELLS[n];
        }
    }
    let made = net.plates.get(own);
    if (made === undefined) {
        if (net.plates.size > KEPT)
            net.plates.clear();
        net.plates.set(own, (made = plateOf(w, net, own)));
    }
    onPlate(made, x, y, z);
    net.last = made;
    return made;
}
function plateOf(w, net, own) {
    const [x, y, z] = seedOf(w, net, own);
    // (Two ways along the ground; at the very pole any will do.)
    const l = Math.sqrt(x * x + z * z) || 1;
    const e = [z / l, 0, -x / l];
    const n = [y * e[2], z * e[0] - x * e[2], -y * e[0]];
    const r = 3 * net.step;
    let poly = [-r, -r, r, -r, r, r, -r, r];
    const lines = [];
    const cells = CELLS.slice(0, cellsNear(net, x, y, z, 2.5));
    for (const k of cells) {
        if (k === own)
            continue;
        const o = seedOf(w, net, k);
        const a = -(e[0] * o[0] + e[1] * o[1] + e[2] * o[2]);
        const b = -(n[0] * o[0] + n[1] * o[1] + n[2] * o[2]);
        const c = 1 - (x * o[0] + y * o[1] + z * o[2]);
        const m = Math.sqrt(a * a + b * b);
        if (m < 1e-12)
            continue;
        let cuts = false;
        for (let i = 0; !cuts && i < poly.length; i += 2)
            cuts = poly[i] * a + poly[i + 1] * b + c < 0;
        if (!cuts)
            continue;
        poly = half(poly, a, b, c, true);
        lines.push(a / m, b / m, c / m);
    }
    // (Only the lines that still bound it.)
    const sides = [];
    for (let i = 0; i < lines.length; i += 3) {
        let on = 0;
        for (let j = 0; j < poly.length; j += 2)
            if (Math.abs(poly[j] * lines[i] + poly[j + 1] * lines[i + 1] + lines[i + 2]) < 1e-9)
                on += 1;
        if (on >= 2)
            sides.push(lines[i], lines[i + 1], lines[i + 2]);
    }
    return { q: [x, y, z], e, n, sides, tree: piece(poly, own, 1, false) };
}
/** The next crack through a piece: across its longest way, a little off its middle; a hair crack if it is small enough for its mud, and none if it is for those too (0 to 1, asked at its middle). */
function cutOf(w, s, t, mudAt) {
    if (t.cut !== undefined)
        return t.cut;
    t.cut = null;
    if (t.gen > SPLITS)
        return null;
    const { poly } = t;
    let area = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < poly.length; i += 2) {
        const j = i + 2 === poly.length ? 0 : i + 2;
        const c = poly[i] * poly[j + 1] - poly[j] * poly[i + 1];
        area += c;
        cx += (poly[i] + poly[j]) * c;
        cy += (poly[i + 1] + poly[j + 1]) * c;
    }
    if (area === 0)
        return null;
    cx /= 3 * area;
    cy /= 3 * area;
    const x = s.q[0] + s.e[0] * cx + s.n[0] * cy;
    const y = s.q[1] + s.e[1] * cx + s.n[1] * cy;
    const z = s.q[2] + s.e[2] * cx + s.n[2] * cy;
    const l = Math.sqrt(x * x + y * y + z * z);
    const want = LEAST + (MOST - LEAST) * mudAt(x / l, y / l, z / l);
    const dice = (n) => (0, noise_1.hash32)(t.dice, n, w.seed) / 4294967296;
    const enough = want * want * (0.75 + 0.8 * dice(3));
    if (t.size * t.size < enough)
        t.hair = true;
    if (t.hair && t.size * t.size < enough * HAIR * HAIR)
        return null;
    let xx = 0;
    let yy = 0;
    let xy = 0;
    for (let i = 0; i < poly.length; i += 2) {
        xx += (poly[i] - cx) * (poly[i] - cx);
        yy += (poly[i + 1] - cy) * (poly[i + 1] - cy);
        xy += (poly[i] - cx) * (poly[i + 1] - cy);
    }
    // (Its longest way, by the half of the angle its corners' spread makes; then turned a little.)
    const spread = Math.sqrt((xx - yy) * (xx - yy) + 4 * xy * xy);
    const c2 = spread > 0 ? (xx - yy) / spread : 1;
    const c0 = Math.sqrt((1 + c2) / 2);
    const s0 = xy < 0 ? -Math.sqrt((1 - c2) / 2) : Math.sqrt((1 - c2) / 2);
    const k = (dice(4) - 0.5) * 0.7;
    const by = Math.sqrt(1 + k * k);
    const a = (c0 - s0 * k) / by;
    const b = (s0 + c0 * k) / by;
    const c = -(cx * a + cy * b) - (dice(5) - 0.5) * 0.36 * t.size;
    const one = half(poly, a, b, c, true);
    const two = half(poly, a, b, c, false);
    if (one.length < 6 || two.length < 6)
        return null;
    t.one = piece(one, (0, noise_1.hash32)(t.dice, 1, w.seed), t.gen + 1, t.hair);
    t.two = piece(two, (0, noise_1.hash32)(t.dice, 2, w.seed), t.gen + 1, t.hair);
    return (t.cut = [a, b, c]);
}
/* ------------------------------------------------------------------ lines on the ground */
/** Half a crack's width: the first plates' and the later ones' (radians), each of theirs this much of the last's, the least; half a ridge's. */
const WIDE = 0.00062;
const WIDE_NEXT = 0.00052;
const WIDE_FALL = 0.82;
const WIDE_LEAST = 0.00015;
/** A hair crack's half width, and how deep it is of a great one's depth. */
const WIDE_HAIR = 0.00005;
const HAIR_DEEP = 0.1;
const RIDGE_WIDE = 0.00013;
/** A rim is never drawn narrower than this many samples (thinner it breaks into dots); a line, which runs across the view far off where a row of the picture is deep, than this many. */
exports.SEEN = 1.7;
const LINE_SEEN = 2;
/** A plate shows once it is this many samples wide, a ridge's own later (coming in, its lines were a tenth of it); under twice that a crack is only darker mud, so none begins or ends dark in the open where the ground is read finer. */
const PLATE_SEEN = 11;
const RIDGE_SEEN = 12;
/** How deep a crack is and how tall a ridge (heights). */
const CRACK_DEEP = 0.01;
const RIDGE_TALL = 0.0007;
/** A place read a little aside: where (0 to 2), and how that changes with the place (3 to 11, a row for each of x, y, z). */
const BENT = new Float64Array(12);
function bend(w, x, y, z, much, f, k) {
    for (let m = 0; m < 3; m += 1) {
        let v = (0, noise_1.snoise)(w.ridgeNoise, x * f + 13.7 * m + k, y * f - 5.5 * m, z * f + 3.1, true);
        let gx = noise_1.GRAD[0];
        let gy = noise_1.GRAD[1];
        let gz = noise_1.GRAD[2];
        const g = f * 2.7;
        v += 0.45 * (0, noise_1.snoise)(w.ridgeNoise, x * g + 7.7 * m + k, y * g, z * g - 4.4 * m, true);
        gx += 0.45 * 2.7 * noise_1.GRAD[0];
        gy += 0.45 * 2.7 * noise_1.GRAD[1];
        gz += 0.45 * 2.7 * noise_1.GRAD[2];
        BENT[m] = (m === 0 ? x : m === 1 ? y : z) + much * v;
        BENT[3 + m * 3] = (m === 0 ? 1 : 0) + much * f * gx;
        BENT[4 + m * 3] = (m === 1 ? 1 : 0) + much * f * gy;
        BENT[5 + m * 3] = (m === 2 ? 1 : 0) + much * f * gz;
    }
}
/** The line a place lies in, if any: how much of its depth is there (0 none, 1 in its middle), and how that changes along the ground (1 to 3). */
const LINE = new Float64Array(4);
let lineA = 0;
let lineB = 0;
let lineBy = 0;
/** How much more of its depth there is there if it opens, by its width alone (0 where it is as narrow as it may be drawn). */
let lineOwn = 0;
/** Whether the place lies in a line of a plate wide enough to be dark. */
let lineDark = false;
/** One line of a plate, the place `off` it, `own` half its width, but never under `least`. */
const line = (off, own, least, a, b, dark, deep = 1) => {
    const wide = own > least ? own : least;
    const s = off / wide;
    const k = 1 - s * s;
    if (k <= 0)
        return;
    if (dark)
        lineDark = true;
    if (k * k * deep <= LINE[0])
        return;
    LINE[0] = k * k * deep;
    lineA = a;
    lineB = b;
    lineBy = (-4 * k * s * deep) / wide;
    lineOwn = own > least ? 4 * k * s * s * deep : 0;
};
/** ...and its slope, brought back from the plate's plane to the ground. */
function lineSlope(s) {
    if (LINE[0] <= 0)
        return;
    const a = (lineA * lineBy) / ON[2];
    const b = (lineB * lineBy) / ON[2];
    const c = a * ON[0] + b * ON[1];
    const x = a * s.e[0] + b * s.n[0] - c * s.q[0];
    const y = a * s.e[1] + b * s.n[1] - c * s.q[1];
    const z = a * s.e[2] + b * s.n[2] - c * s.q[2];
    LINE[1] = x * BENT[3] + y * BENT[6] + z * BENT[9];
    LINE[2] = x * BENT[4] + y * BENT[7] + z * BENT[10];
    LINE[3] = x * BENT[5] + y * BENT[8] + z * BENT[11];
}
const NETS = new WeakMap();
function netsOf(w) {
    let nets = NETS.get(w);
    if (nets === undefined)
        NETS.set(w, (nets = { mud: netOf(PLATE, 0x3a1), salt: netOf(RIDGE, 0x3a2) }));
    return nets;
}
function crackAt(w, x, y, z, fp, open, mudAt) {
    bend(w, x, y, z, 0.0019, 60, 0);
    const s = plateAt(w, netsOf(w).mud, BENT[0], BENT[1], BENT[2]);
    const [u, v] = ON;
    const least = (LINE_SEEN / 2) * fp;
    const dark = 2 * PLATE_SEEN * fp;
    lineDark = false;
    const l = s.sides;
    for (let i = 0; i < l.length; i += 3)
        line(u * l[i] + v * l[i + 1] + l[i + 2], WIDE * open, least, l[i], l[i + 1], PLATE >= dark);
    let wide = WIDE_NEXT;
    for (let t = s.tree; t !== null && t.size >= PLATE_SEEN * fp; wide *= WIDE_FALL) {
        const cut = cutOf(w, s, t, mudAt);
        if (cut === null || cut === undefined)
            break;
        const off = u * cut[0] + v * cut[1] + cut[2];
        if (t.hair)
            line(off, WIDE_HAIR * open, least, cut[0], cut[1], t.size >= 2 * dark, HAIR_DEEP);
        else
            line(off, Math.max(WIDE_LEAST, wide) * open, least, cut[0], cut[1], t.size >= dark);
        t = off >= 0 ? t.one : t.two;
    }
    lineSlope(s);
}
function ridgeAt(w, x, y, z, fp) {
    bend(w, x, y, z, 0.0006, 190, 40);
    const s = plateAt(w, netsOf(w).salt, BENT[0], BENT[1], BENT[2]);
    const [u, v] = ON;
    const l = s.sides;
    for (let i = 0; i < l.length; i += 3)
        line(u * l[i] + v * l[i + 1] + l[i + 2], RIDGE_WIDE, (LINE_SEEN / 2) * fp, l[i], l[i + 1], true);
    lineSlope(s);
}
/* ------------------------------------------------------------------ what a sea left at a place */
/** The share of the way from the salt's edge (0) to the pool's (1) from which it is pink, and red. */
const PINK = 0.8;
const RED = 0.93;
/** The pool's edge, where the sky lies on it, is this wide of the way from the salt; its darkest, by how much of its depth. */
const EDGE_LIT = 0.03;
const DEEP_FROM = 0.5;
const RIM_WIDER = 4;
const THIN_PINK = 0.86;
const THIN_RED = 0.955;
/** ...its first plates show once they are this many samples wide;
 * where a line of 1.7 samples is more of the way than this, no red; than this, no pink; and the pink alone is so wide at the most. */
const THIN_PLATE = 19;
const THIN_BOTH = 0.1;
const THIN_ONE = 0.5;
const THIN_WIDE = 0.22;
/** The floor under the pan's edge and how soon it is level (radians); how much lower the pool's rim lies, and the water under that. */
const EDGE = 0.03;
const EDGE_LEVEL = 0.12;
const FALL = 0.05;
const BANK = 0.004;
const BANK_FROM = 0.93;
/**
 * WHAT A DRIED SEA LEFT AT A PLACE, as `layAt` is told it: everything it knows, so any sea that shrank can be laid by it (a SALT world's pans are told by
 * `panAt`, below; another world's by whoever knows how deep its sea was). Each with how it changes along the ground (x, y, z).
 */
exports.LAID = {
    /** How far from the salt's edge (0) to the last water's (1), under 0 on the mud; over 1 in the water. */
    way: 0,
    waySlope: new Float64Array(3),
    /** How deep the mud is, 0 to 1. */
    mud: 0,
    mudSlope: new Float64Array(3),
    /** How far in from the old shore (radians). */
    shore: 0,
    shoreSlope: new Float64Array(3),
    /** In the water: how much of its greatest depth, 0 to 1. */
    deep: 0,
    /** Whether its water ever came to a tenth, so that salt fell: then a pink rim and a red one lie by the last of it. Else a pale rim only, as thin as it is told (grown/floor.ts). */
    salty: true,
    /** Thinner rims than a SALT pan's, for a sea far smaller than one: from afar the pink alone is drawn, then neither. */
    thin: false,
};
/** What `layAt` adds to the ground's height, and to its slope (1 to 3). */
exports.RELIEF_LAID = new Float64Array(4);
/**
 * The kind of ground at a place a sea has left (LAID says what lies there), and its relief: cracks in the mud, ridges on the salt (RELIEF_LAID).
 * (RUST: a crack, dark; DUNES: one only just wide enough to be seen; CRUST: a ridge of the salt, its palest.)
 */
function layAt(w, x, y, z, fp, mudAt) {
    const { way, waySlope, mud, mudSlope, shore, shoreSlope, deep } = exports.LAID;
    exports.RELIEF_LAID.fill(0);
    // (A rim is never narrower than a line may be: the outer one gives way.)
    const wide = exports.SEEN * fp * Math.sqrt(waySlope[0] * waySlope[0] + waySlope[1] * waySlope[1] + waySlope[2] * waySlope[2]);
    const seen = Math.min(0.3, wide);
    if (way >= 1)
        return way - 1 < Math.max(EDGE_LIT, seen) ? 'SHELF' : deep > DEEP_FROM ? 'DEEP' : 'SEA';
    const [wx, wy, wz] = waySlope;
    const { salty, thin } = exports.LAID;
    const red = !salty || (thin && wide > THIN_BOTH) ? 2 : Math.min(thin ? THIN_RED : RED, 1 - seen);
    const pink = !salty || (thin && wide > THIN_ONE) ? 2 : thin && red === 2 ? 1 - Math.min(THIN_WIDE, wide) : Math.min(thin ? THIN_PINK : PINK, red - seen);
    // (A rim alone is drawn a few times as wide as it is, seen from afar; from farther still it is left out.)
    const from = salty ? Math.min(0, pink - seen) : wide <= 1 ? 0 : wide <= RIM_WIDER ? 1 - wide : 2;
    LINE.fill(0);
    if (way < from) {
        // (On a small sea's floor the net comes in later, whole: seen from orbit its first lines were crumbs.)
        if (PLATE < (thin ? THIN_PLATE : PLATE_SEEN) * fp)
            return 'MUD';
        // (They close toward the wet salt and toward the old shore, where there is no mud to split.)
        const near = smooth(0, 0.3, from - way);
        const rim = smooth(0, 0.02, shore);
        const thick = 0.45 + 0.75 * mud;
        const open = near * rim * thick;
        const [mx, my, mz] = mudSlope;
        const [sx, sy, sz] = shoreSlope;
        crackAt(w, x, y, z, fp, open, mudAt);
        if (LINE[0] <= 0)
            return 'MUD';
        const k = -CRACK_DEEP * open;
        exports.RELIEF_LAID[0] = k * LINE[0];
        // (It closes along its way too: shallower, and where its width is its own, narrower.)
        const close = -CRACK_DEEP * (LINE[0] + lineOwn);
        const cm = close * near * rim * 0.75;
        const cw = -close * smoothSlope(0, 0.3, from - way) * rim * thick;
        const cs = close * near * smoothSlope(0, 0.02, shore) * thick;
        exports.RELIEF_LAID[1] = k * LINE[1] + cm * mx + cw * wx + cs * sx;
        exports.RELIEF_LAID[2] = k * LINE[2] + cm * my + cw * wy + cs * sy;
        exports.RELIEF_LAID[3] = k * LINE[3] + cm * mz + cw * wz + cs * sz;
        return lineDark ? 'RUST' : 'DUNES';
    }
    if (way >= red)
        return 'BLOOM';
    const flat = way < pink ? 'SALT' : 'BLUSH';
    if (RIDGE < RIDGE_SEEN * fp)
        return flat;
    // (They sink into the wet rim and the mud.)
    const tall = RIDGE_TALL * smooth(from, from + 0.04, way) * smooth(red, red - 0.04, way);
    if (tall <= 0)
        return flat;
    ridgeAt(w, x, y, z, fp);
    if (LINE[0] <= 0)
        return flat;
    for (let m = 0; m < 4; m += 1)
        exports.RELIEF_LAID[m] = tall * LINE[m];
    return 'CRUST';
}
/* ------------------------------------------------------------------ a SALT world's pans */
/** The height of a pan at a place, and its slope (1 to 3). */
exports.PAN = new Float64Array(4);
let kind = 'MUD';
/** What lies where `panAt` last was. */
const panKind = () => kind;
exports.panKind = panKind;
/** How thick the mud is, 0 to 1, at a depth of the old sea over the level under which salt lies. */
const mudOf = (depth, salt) => {
    const m = Math.min(1, Math.max(0, depth / salt));
    return m * Math.sqrt(m);
};
/** A place in a pan (`p` straight from salt.ts, its `out` under 0). */
function panAt(w, dry, p, x, y, z, fp, ask) {
    const out = p.out[0];
    const ox = p.out[1];
    const oy = p.out[2];
    const oz = p.out[3];
    depthAt(p, dry, w, x, y, z, fp);
    levelsAt(p, dry);
    const [salt, pool, greatest] = LEVEL;
    const depth = DEPTH[0];
    let e = depth;
    let ex = DEPTH[1];
    let ey = DEPTH[2];
    let ez = DEPTH[3];
    const steep = DEPTH[4];
    const span = pool - salt;
    const byMud = depth > 0 && depth < salt ? (1.5 * Math.sqrt(depth / salt)) / salt : 0;
    exports.LAID.mud = mudOf(depth, salt);
    exports.LAID.mudSlope[0] = byMud * ex;
    exports.LAID.mudSlope[1] = byMud * ey;
    exports.LAID.mudSlope[2] = byMud * ez;
    // (Ragged where an edge can be; the wide mud has none.)
    const ragged = smooth(-0.9, -0.5, (depth - salt) / span) * steep;
    if (ragged > 0) {
        let f = RAGGED_F;
        let sum = 0;
        let gx = 0;
        let gy = 0;
        let gz = 0;
        for (let o = 0; o < RAGGED_MOST; o += 1) {
            const k = f * fp;
            const fade = k <= 0.1 ? 1 : k >= 0.2 ? 0 : 2 - 10 * k;
            if (fade <= 0)
                break;
            sum += ((RAGGED * fade) / f) * (0, noise_1.snoise)(w.hillNoise, x * f + 3.7 * o, y * f - 8.1, z * f + 2.4, true);
            gx += RAGGED * fade * noise_1.GRAD[0];
            gy += RAGGED * fade * noise_1.GRAD[1];
            gz += RAGGED * fade * noise_1.GRAD[2];
            f *= 2.6;
        }
        e += ragged * sum;
        ex += ragged * gx;
        ey += ragged * gy;
        ez += ragged * gz;
    }
    exports.LAID.way = (e - salt) / span;
    exports.LAID.waySlope[0] = ex / span;
    exports.LAID.waySlope[1] = ey / span;
    exports.LAID.waySlope[2] = ez / span;
    exports.LAID.shore = -out;
    exports.LAID.shoreSlope[0] = -ox;
    exports.LAID.shoreSlope[1] = -oy;
    exports.LAID.shoreSlope[2] = -oz;
    exports.LAID.deep = (e - pool) / (greatest - pool);
    // The floor: down from the shore, then gently to the pool, which lies level a little under its rim.
    if (exports.LAID.way >= 1) {
        exports.PAN[0] = -EDGE - FALL - BANK;
        exports.PAN[1] = 0;
        exports.PAN[2] = 0;
        exports.PAN[3] = 0;
    }
    else {
        const r = Math.min(1, Math.max(0, e / pool));
        const byOut = EDGE * smoothSlope(0, EDGE_LEVEL, -out);
        const byR = r <= 0 ? 0 : -(FALL + BANK * smoothSlope(BANK_FROM, 1, r)) / pool;
        exports.PAN[0] = -EDGE * smooth(0, EDGE_LEVEL, -out) - FALL * r - BANK * smooth(BANK_FROM, 1, r);
        exports.PAN[1] = byOut * ox + byR * (ex - r * LEVEL[3]);
        exports.PAN[2] = byOut * oy + byR * (ey - r * LEVEL[4]);
        exports.PAN[3] = byOut * oz + byR * (ez - r * LEVEL[5]);
    }
    kind = layAt(w, x, y, z, fp, (cx, cy, cz) => {
        const c = ask(w, cx, cy, cz, 0.004);
        if (c.out[0] >= 0)
            return 0;
        depthAt(c, dry, w, cx, cy, cz, 0.004);
        levelsAt(c, dry);
        return mudOf(DEPTH[0], LEVEL[0]);
    });
    for (let m = 0; m < 4; m += 1)
        exports.PAN[m] += exports.RELIEF_LAID[m];
}
/* ------------------------------------------------------------------ its life */
/** Red belongs to life, not to salt: what paints a brine lives in air, between freezing and this many degrees. */
const TOO_HOT = 60;
const brineLives = (thick, warmth) => thick > 0 && warmth > 0 && warmth < TOO_HOT;
exports.brineLives = brineLives;
