"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reachAt = exports.EDGE = exports.SOFT = exports.HALF_CUT = exports.LAYER = exports.LAYOUT = void 0;
exports.standOf = standOf;
exports.makeLife = makeLife;
exports.placesAt = placesAt;
const universe_1 = require("../starfieldplus/universe");
const block_fields_1 = require("./block-fields");
const cycle_1 = require("./cycle");
const rails_1 = require("./rails");
/**
 * CYCLICAL OMEGA's block (`block.ts`), its galaxies: every one off the first cut, from its start to the black hole that takes it, by
 * `rails.ts` `makeCycle`'s rules with a depth in the distances. The map's own galaxies are never worked out here: they are where the
 * map has them, each at a small depth of its own (`standOf`).
 *
 * A CUT SHOWS THE GALAXIES WITHIN THEIR REACH OF IT. Each has a reach of its own, from its seed. The map's own all lie within theirs of
 * the cut at depth 0; no other galaxy ever comes within its own of it.
 */
/** The galaxies off the first cut: columns, rows, layers; a layer's depth, and half the first cut's thickness. */
exports.LAYOUT = { cols: 96, rows: 48, layers: 48 };
exports.LAYER = block_fields_1.D / 48;
exports.HALF_CUT = 2 * exports.LAYER;
/** A reach is half a cut, give or take this share of it; a galaxy fades over the outer `EDGE` of its reach. */
exports.SOFT = 0.6;
exports.EDGE = 0.35;
/** A hole off the first cut pulls at most this share of what would take one of the map's galaxies. */
const SPARE = 0.9;
/** A black hole stopped this much short of the first cut's face. */
const CLEAR = 0.012;
const near = (d, span) => d - span * Math.round(d / span);
const wrapped = (v, span) => v - span * Math.floor(v / span);
/** A number from 0 to 1 for galaxy `i`, by its seed; `k`: which of its numbers. */
const luckOf = (u, n, i, k) => (0, rails_1.hash)(u, n, i, k) / 4294967296;
/** How far from a cut a galaxy still shows, by its number `luck`. */
const reachAt = (luck) => exports.HALF_CUT * (1 + exports.SOFT * (luck - 0.5) * 2);
exports.reachAt = reachAt;
/** Where the map's own galaxy `i` stands: its depth, and its reach, which is farther. */
function standOf(u, n, i) {
    for (let k = 0;; k += 2) {
        const depth = (luckOf(u, n, i, 70 + k) * 2 - 1) * exports.HALF_CUT * (1 + exports.SOFT);
        const reach = (0, exports.reachAt)(luckOf(u, n, i, 71 + k));
        if (Math.abs(depth) < reach)
            return [depth, reach];
    }
}
/** Where each of the map's own ends: x, y, one after another. */
function endsOf(m) {
    const g = (0, cycle_1.growthAt)(cycle_1.STILL_FROM - rails_1.LAG);
    const out = new Float64Array(m.n * 2);
    for (let i = 0; i < m.n; i += 1) {
        const first = Math.min(g, m.d1[i]);
        const along = Math.max(0, Math.min(g, m.d2[i]) - m.d1[i]) * m.slide[i];
        out[i * 2] = m.qx[i] + first * m.px[i] + along * m.ex[i];
        out[i * 2 + 1] = m.qy[i] + first * m.py[i] + along * m.ey[i];
    }
    return out;
}
/** The whole block of a cycle (made at HIGH). */
function makeLife(cycle) {
    const { u, n } = cycle;
    const fields = (0, block_fields_1.makeFields)(cycle);
    const { cols, rows, layers } = exports.LAYOUT;
    const all = cols * rows * layers;
    const m = cycle.matter;
    // Where each starts: one to a box of the lattice, moved about in it.
    const rails = (0, block_fields_1.newRails3)(all);
    const side = new Int8Array(all);
    const reach = new Float32Array(all);
    const places = (0, universe_1.seeded)((0, rails_1.hash)(rails_1.CYCLICAL_SEED, 62, u, n));
    for (let l = 0, i = 0; l < layers; l += 1) {
        for (let r = 0; r < rows; r += 1) {
            for (let c = 0; c < cols; c += 1, i += 1) {
                const z = (l + 0.5 - layers / 2 + 0.9 * (places() - 0.5)) * exports.LAYER;
                const x = ((c + 0.5 + 0.9 * (places() - 0.5)) / cols) * rails_1.W;
                const y = ((r + 0.5 + 0.9 * (places() - 0.5)) / rows) * rails_1.H;
                side[i] = z > 0 ? 1 : -1;
                reach[i] = (0, exports.reachAt)(luckOf(u, n, i + m.n, 66));
                (0, block_fields_1.railAt)(fields, rails, i, x, y, z);
            }
        }
    }
    // The holes: the map's own, then the others, each stopped short of the first cut and held back until it takes none of the map's galaxies
    // (asked of their patches, which are the same at every DETAIL).
    const holes = cycle.holes.map((hole, k) => ({ x: hole.qx, y: hole.qy, z: 0, px: cycle.hx[k * 2 + 1], py: cycle.hy[k * 2 + 1], pz: 0, pull: hole.mass0 + 0.5, born: hole.born, fall: hole.fall, mass0: hole.mass0, known: true }));
    const known = holes.length;
    const patches = (0, rails_1.patchRailsOf)(cycle);
    const ends = endsOf(patches);
    let held = 0;
    let stopped = 0;
    for (const hole of fields.deep) {
        const push = (0, block_fields_1.pushAt)(fields, hole.qx, hole.qy, hole.qz);
        const deep = near(hole.qz, block_fields_1.D);
        const room = Math.abs(deep) - exports.HALF_CUT - CLEAR;
        const way = Math.sign(deep);
        if (push[2] * way < -room) {
            push[2] = -way * room;
            stopped += 1;
        }
        const [ex, ey, ez] = [hole.qx + push[0], hole.qy + push[1], hole.qz + push[2]];
        let pull = hole.mass0 + 0.5;
        for (let i = 0; i < patches.n; i += 1) {
            const own = holes[patches.owner[i]];
            const [x, y] = [ends[i * 2], ends[i * 2 + 1]];
            const theirs = near(own.x + own.px - x, rails_1.W) ** 2 + near(own.y + own.py - y, rails_1.H) ** 2 + 1e-5;
            const its = near(ex - x, rails_1.W) ** 2 + near(ey - y, rails_1.H) ** 2 + near(ez, block_fields_1.D) ** 2 + 1e-5;
            pull = Math.min(pull, (SPARE * own.pull * its) / theirs);
        }
        if (pull < hole.mass0 + 0.5)
            held += 1;
        holes.push({ x: hole.qx, y: hole.qy, z: hole.qz, px: push[0], py: push[1], pz: push[2], pull, born: hole.born, fall: hole.fall, mass0: hole.mass0, known: false });
    }
    // Each galaxy's life: when it lights, which hole takes it and when, and whether its road ever comes into the first cut.
    const ignite = new Float32Array(all);
    const owner = new Int16Array(all);
    const swallow = new Float32Array(all);
    const turned = new Uint8Array(all);
    const luck = new Float32Array(all);
    const kept = new Int32Array(all);
    let count = 0;
    const fates = (0, universe_1.seeded)((0, rails_1.hash)(rails_1.CYCLICAL_SEED, 63, u, n));
    const last = (0, cycle_1.growthAt)(cycle_1.STILL_FROM - rails_1.LAG);
    const many = holes.length;
    const hx = Float64Array.from(holes, (hole) => wrapped(hole.x + hole.px, rails_1.W));
    const hy = Float64Array.from(holes, (hole) => wrapped(hole.y + hole.py, rails_1.H));
    const hz = Float64Array.from(holes, (hole) => wrapped(hole.z + hole.pz, block_fields_1.D));
    const pulls = Float64Array.from(holes, (hole) => hole.pull);
    for (let i = 0; i < all; i += 1) {
        if (Math.abs(rails.q[i * 3 + 2]) < reach[i])
            continue;
        const [a, b] = (0, block_fields_1.foldsOf)(rails, i);
        const r = fates();
        const first = (0, cycle_1.timeOfGrowth)(a) + rails_1.LAG;
        const second = (0, cycle_1.timeOfGrowth)(b) + rails_1.LAG;
        if (second <= cycle_1.STILL_FROM)
            ignite[i] = Math.max(rails_1.IGNITE.from, second + 0.01) + rails_1.IGNITE.knot * r;
        else if (first <= cycle_1.STILL_FROM)
            ignite[i] = Math.max(rails_1.IGNITE.from, first + 0.02) + rails_1.IGNITE.sheet * r;
        else
            ignite[i] = r < 0.3 ? Infinity : rails_1.IGNITE.void + rails_1.IGNITE.voidSpread * fates();
        (0, block_fields_1.webAt3)(rails, i, last);
        const x = wrapped(block_fields_1.P3[0], rails_1.W);
        const y = wrapped(block_fields_1.P3[1], rails_1.H);
        const z = wrapped(block_fields_1.P3[2], block_fields_1.D);
        let best = 0;
        let most = -1;
        let away = 0;
        for (let k = 0; k < many; k += 1) {
            let dx = Math.abs(hx[k] - x);
            let dy = Math.abs(hy[k] - y);
            let dz = Math.abs(hz[k] - z);
            if (dx > rails_1.W / 2)
                dx = rails_1.W - dx;
            if (dy > rails_1.H / 2)
                dy = rails_1.H - dy;
            if (dz > block_fields_1.D / 2)
                dz = block_fields_1.D - dz;
            const d2 = dx * dx + dy * dy + dz * dz;
            const pull = pulls[k] / (d2 + 1e-5);
            if (pull > most) {
                most = pull;
                best = k;
                away = d2;
            }
        }
        owner[i] = best;
        const from = Math.max(0, holes[best].fall + rails_1.FALL);
        swallow[i] = from + (rails_1.LAST_SWALLOW - from) * Math.min(1, 0.1 + 0.9 * Math.pow(Math.min(1, Math.sqrt(away) / fields.spacing), 0.6) * (0.75 + 0.25 * fates()));
        // (Its road is straight between folds, so it is looked at where it folds.)
        luck[i] = luckOf(u, n, i + m.n, 67);
        const crosses = comesIn(rails, i, reach[i], (0, cycle_1.growthAt)(Math.max(0, Math.min(cycle_1.STILL_FROM, swallow[i]) - rails_1.LAG)));
        if (crosses && luckOf(u, n, i + m.n, 65) >= 0.5)
            continue;
        turned[i] = crosses ? 1 : 0;
        kept[count] = i;
        count += 1;
    }
    // The ones left out are dropped.
    for (let k = 0; k < count; k += 1) {
        const i = kept[k];
        if (i === k)
            continue;
        for (let j = 0; j < 3; j += 1) {
            rails.q[k * 3 + j] = rails.q[i * 3 + j];
            rails.folds[k * 3 + j] = rails.folds[i * 3 + j];
        }
        for (let j = 0; j < 9; j += 1)
            rails.steps[k * 9 + j] = rails.steps[i * 9 + j];
        side[k] = side[i];
        reach[k] = reach[i];
        turned[k] = turned[i];
        luck[k] = luck[i];
        ignite[k] = ignite[i];
        owner[k] = owner[i];
        swallow[k] = swallow[i];
    }
    const lists = holes.map(() => []);
    for (let k = 0; k < count; k += 1)
        lists[owner[k]].push(swallow[k]);
    return {
        u,
        n,
        count,
        rails,
        side,
        turned,
        reach,
        luck,
        owner,
        swallow,
        ignite,
        holes,
        takes: lists.map((list) => Float32Array.from(list).sort()),
        unit: (2 * many) / (count + m.n),
        spacing: fields.spacing,
        held,
        stopped: known === many ? 0 : stopped,
        leftOut: all - count,
    };
}
/** Whether galaxy `i` comes within its reach of the first cut before growth `end`. */
function comesIn(rails, i, reach, end) {
    const stops = [0, rails.folds[i * 3], rails.folds[i * 3 + 1], rails.folds[i * 3 + 2]].filter((g) => g < end).sort((a, b) => a - b);
    let was = null;
    for (const g of [...stops, end]) {
        (0, block_fields_1.webAt3)(rails, i, g);
        const z = block_fields_1.P3[2];
        const off = near(z, block_fields_1.D);
        if (Math.abs(off) < reach)
            return true;
        if (was !== null && Math.sign(off) !== Math.sign(near(was, block_fields_1.D)) && Math.abs(z - was) < block_fields_1.D / 2 && Math.abs(off) < block_fields_1.D / 4)
            return true;
        was = z;
    }
    return false;
}
/** At point `f` of the cycle; `share`: only the galaxies whose number is under it. */
function placesAt(life, f, share = 1) {
    const { rails, holes, owner, swallow, side, turned, luck, reach } = life;
    const t = (0, cycle_1.universeTime)(f);
    const g = (0, cycle_1.growthAt)(t);
    const gm = (0, cycle_1.growthAt)(Math.max(0, t - rails_1.LAG));
    const x = new Float32Array(life.count);
    const y = new Float32Array(life.count);
    const z = new Float32Array(life.count);
    const far = new Float32Array(life.count);
    let count = 0;
    for (let i = 0; i < life.count; i += 1) {
        const left = swallow[i] - t;
        if (left <= 0 || luck[i] >= share)
            continue;
        (0, block_fields_1.webAt3)(rails, i, gm);
        let [px, py, pz] = block_fields_1.P3;
        pz = near(pz, block_fields_1.D);
        if (turned[i] === 1) {
            // Turned back at its own reach of the first cut.
            const way = side[i];
            const out = pz * way;
            if (out < reach[i] && Math.abs(rails.q[i * 3 + 2] - block_fields_1.P3[2]) < block_fields_1.D / 2)
                pz = (2 * reach[i] - out) * way;
        }
        if (left < rails_1.FALL) {
            const hole = holes[owner[i]];
            const [hx, hy, hz] = [hole.x + g * hole.px, hole.y + g * hole.py, hole.z + g * hole.pz];
            const v = 1 - left / rails_1.FALL;
            const k = 1 - v * v * (3 - 2 * v);
            const c = Math.cos(v * 2.5);
            const s = Math.sin(v * 2.5);
            const dx = near(px - hx, rails_1.W);
            const dy = near(py - hy, rails_1.H);
            px = hx + (dx * c - dy * s) * k;
            py = hy + (dx * s + dy * c) * k;
            pz = near(hz + near(pz - hz, block_fields_1.D) * k, block_fields_1.D);
        }
        // Within its reach of the first cut on its way to a hole: dark already.
        if (Math.abs(pz) < reach[i])
            continue;
        x[count] = px - Math.floor(px);
        y[count] = ((py % rails_1.H) + rails_1.H) % rails_1.H;
        z[count] = pz;
        far[count] = reach[i];
        count += 1;
    }
    const deep = [];
    holes.forEach((hole, k) => {
        if (hole.known || t < hole.born)
            return;
        const list = life.takes[k];
        let taken = 0;
        while (taken < list.length && list[taken] <= t)
            taken += 1;
        const hx = hole.x + g * hole.px;
        const hy = hole.y + g * hole.py;
        deep.push(hx - Math.floor(hx), ((hy % rails_1.H) + rails_1.H) % rails_1.H, near(hole.z + g * hole.pz, block_fields_1.D), hole.mass0 + taken * life.unit);
    });
    return { count, x: x.slice(0, count), y: y.slice(0, count), z: z.slice(0, count), reach: far.slice(0, count), holes: Float32Array.from(deep) };
}
