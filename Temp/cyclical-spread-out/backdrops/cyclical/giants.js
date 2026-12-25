"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readyGiants = exports.GIANT = void 0;
exports.giantOf = giantOf;
exports.sunAt = sunAt;
exports.dwarfSunAt = dwarfSunAt;
exports.giantSwarm = giantSwarm;
exports.dwarfSwarm = dwarfSwarm;
exports.swarmAt = swarmAt;
const grains_1 = require("./grains");
const layout_1 = require("./layout");
const places_1 = require("./places");
const rails_1 = require("./rails");
const surroundings_1 = require("./surroundings");
exports.GIANT = {
    /** The one switch. Off: every one the same round stamp. */
    on: true,
    /** The flattest. Estimated from what is seen of giants in the real sky: hardly any is flatter than 1 to 0.4. */
    flattest: 0.4,
    /** The share of the cycle its neighbours are asked at: once for all its life, before any hole has taken one. */
    asked: 0.12,
    /** How long shells show after a meeting, and a second heart (shares of the cycle; the hour's sixtieth is a minute at CYCLE 60). */
    shells: 0.12,
    heart: 0.05,
};
const near = (d, span) => d - span * Math.round(d / span);
const PLACED = new WeakMap();
function placed(cycle) {
    const known = PLACED.get(cycle.ripples);
    if (known !== undefined)
        return known;
    const at = (0, rails_1.patchesAt)(cycle, (0, rails_1.patchRailsOf)(cycle), exports.GIANT.asked);
    const count = at.x.length;
    const reach = (surroundings_1.SURROUND.reach * rails_1.W) / Math.sqrt((count * rails_1.W) / rails_1.H);
    const [cols, rows] = [Math.floor(rails_1.W / reach), Math.floor(rails_1.H / reach)];
    const from = new Int32Array(cols * rows + 1);
    const square = (i) => Math.min(rows - 1, Math.floor((at.y[i] / rails_1.H) * rows)) * cols + Math.min(cols - 1, Math.floor((at.x[i] / rails_1.W) * cols));
    for (let i = 0; i < count; i += 1)
        from[square(i) + 1] += 1;
    for (let k = 0; k < cols * rows; k += 1)
        from[k + 1] += from[k];
    const next = from.slice();
    const who = new Int32Array(count);
    for (let i = 0; i < count; i += 1)
        who[next[square(i)]++] = i;
    const out = { at, reach, cols, rows, from, who };
    PLACED.set(cycle.ripples, out);
    return out;
}
const LAID = new WeakMap();
/** Where they all stand, worked out before the first giant asks (it would be one long picture: `sim.ts`, once the cycle's meetings are known). */
const readyGiants = (cycle) => void placed(cycle);
exports.readyGiants = readyGiants;
/** How it lies, by who stands round it. */
function laid(cycle, patch) {
    let all = LAID.get(cycle.ripples);
    if (all === undefined)
        LAID.set(cycle.ripples, (all = new Map()));
    const known = all.get(patch);
    if (known !== undefined)
        return known;
    const { at, reach, cols, rows, from, who } = placed(cycle);
    const { kind } = (0, places_1.placesOf)(cycle);
    const [col, row] = [Math.min(cols - 1, Math.floor((at.x[patch] / rails_1.W) * cols)), Math.min(rows - 1, Math.floor((at.y[patch] / rails_1.H) * rows))];
    let [xx, xy, yy, sx, sy, sum] = [0, 0, 0, 0, 0, 0];
    for (let k = 0; k < 9; k += 1)
        for (let q = ((row + ((k / 3) | 0) - 1 + rows) % rows) * cols + ((col + (k % 3) - 1 + cols) % cols), n = from[q]; n < from[q + 1]; n += 1) {
            const i = who[n];
            if (i === patch || at.gone[i] === 1)
                continue;
            const dx = near(at.x[i] - at.x[patch], rails_1.W);
            const dy = near(at.y[i] - at.y[patch], rails_1.H);
            const d2 = dx * dx + dy * dy;
            if (d2 > reach * reach || d2 <= 0)
                continue;
            // (By how heavy it is, the nearer the more: that is what falls in first.)
            const much = surroundings_1.SURROUND.weights[places_1.KIND_IDS[kind[i]]] * (1 - d2 / (reach * reach));
            const d = Math.sqrt(d2);
            xx += (much * dx * dx) / d2;
            xy += (much * dx * dy) / d2;
            yy += (much * dy * dy) / d2;
            sx += (much * dx) / d;
            sy += (much * dy) / d;
            sum += much;
        }
    // (0: they stand all round it; 1: all in one line.)
    const lined = sum > 0 ? Math.sqrt((xx - yy) ** 2 + 4 * xy * xy) / sum : 0;
    const more = sum > 0 ? Math.hypot(sx, sy) / sum : 0;
    const own = { flat: Math.max(exports.GIANT.flattest, 1 - lined), lean: 0.5 * Math.atan2(2 * xy, xx - yy), over: Math.min(0.3, 0.6 * Math.max(0, more - 0.25)), side: Math.atan2(sy, sx) };
    all.set(patch, own);
    return own;
}
/** What giant `patch` looks like at the moment `f`. `meetings`: all of the cycle's, or null while they are not known (then it has eaten nobody yet). */
function giantOf(cycle, patch, f, meetings) {
    const own = laid(cycle, patch);
    let [shells, second, apart] = [0, 0, 0];
    for (const m of ofPatch(meetings, patch)) {
        const since = f - (m.start + m.len);
        if (since < 0)
            continue;
        if (m.lighter === 2) {
            const left = 1 - since / exports.GIANT.heart;
            if (left > 0)
                [second, apart] = [Math.max(second, 0.35 * Math.min(1, 3 * left)), 0.32 * left];
        }
        else
            shells = Math.max(shells, Math.min(1, since / 0.004) * Math.max(0, 1 - since / exports.GIANT.shells));
    }
    return { ...own, shells, second, apart };
}
const BY_PATCH = new WeakMap();
const NONE = [];
function ofPatch(meetings, patch) {
    if (meetings === null)
        return NONE;
    let by = BY_PATCH.get(meetings);
    if (by === undefined) {
        by = new Map();
        for (const m of meetings)
            for (const p of [m.i, m.j]) {
                const list = by.get(p);
                if (list === undefined)
                    by.set(p, [m]);
                else
                    list.push(m);
            }
        BY_PATCH.set(meetings, by);
    }
    return by.get(patch) ?? NONE;
}
/** How far out (of its half) the sun is that has the share q of them nearer in than itself: denser and denser inward, nothing at its edge. */
const OUT = (() => {
    const n = 2048;
    const sum = new Float64Array(n + 1);
    for (let k = 1; k <= n; k += 1) {
        const r = (k - 0.5) / n;
        // (As the light of real giants falls: by the fourth root of how far out, and none past its edge.)
        sum[k] = sum[k - 1] + r * Math.exp(-7.67 * (Math.sqrt(Math.sqrt(r / 0.42)) - 1)) * (1 - r * r) ** 2;
    }
    const out = new Float32Array(1025);
    for (let q = 0, k = 0; q <= 1024; q += 1) {
        while (k < n && sum[k + 1] < (q / 1024) * sum[n])
            k += 1;
        out[q] = q === 1024 ? 1 : k / n;
    }
    return out;
})();
const SHELLS = [0.46, 0.66, 0.86];
/** Sun `n` of galaxy `seed`'s own lucks, one after another. */
let dealt = 0;
function dealFor(seed, n) {
    dealt = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) ^ Math.imul(n + 1, 0x9e3779b1 | 0);
}
function luck() {
    dealt = (dealt + 0x6d2b79f5) | 0;
    let a = Math.imul(dealt ^ (dealt >>> 15), dealt | 1);
    a ^= a + Math.imul(a ^ (a >>> 7), a | 61);
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
}
/** Where sun `n` of galaxy `seed` stands, into `into`: over and down from its middle (of its half), how far out it is, and how soon coming nearer shows its own warmth (0 to 1). */
function sunAt(giant, seed, n, into) {
    dealFor(seed, n);
    const [q, turn, which] = [luck(), luck() * 2 * Math.PI, luck()];
    let out = OUT[(q * 1024) | 0];
    let x;
    let y;
    if (which < 0.3 * giant.shells) {
        // One of its shells: a sharp arc across its long way, the next one beyond it on the other side.
        const k = Math.min(2, (luck() * 3) | 0);
        const wide = (luck() - 0.5) * 1.7;
        out = SHELLS[k] * (1 - 0.06 * q * q);
        x = (k % 2 === 0 ? 1 : -1) * out * Math.cos(wide);
        y = out * Math.sin(wide);
    }
    else if (which > 1 - giant.second) {
        out *= 0.45;
        x = giant.apart + out * Math.cos(turn);
        y = out * Math.sin(turn);
    }
    else {
        x = out * Math.cos(turn);
        y = out * Math.sin(turn);
    }
    y *= giant.flat;
    const [c, s] = [Math.cos(giant.lean), Math.sin(giant.lean)];
    // (The farther out, the more it hangs over.)
    into[0] = x * c - y * s + giant.over * out * Math.cos(giant.side);
    into[1] = x * s + y * c + giant.over * out * Math.sin(giant.side);
    into[2] = out;
    into[3] = luck();
}
/** The same of a dwarf: in its own heaps, as its suns near by are laid (`grains.ts` `heapsOf`). The map looks down on it with its x to the right and its z up. None there (past its ragged edge): how far out it is, is under 0. */
function dwarfSunAt({ clumps, wide, edge }, seed, n, into) {
    dealFor(seed, n);
    const heap = Math.floor(luck() * clumps.length) % clumps.length;
    const way = 1.3 * Math.sqrt(luck());
    const high = 2 * luck() - 1;
    const turn = 2 * Math.PI * luck();
    const out = Math.sqrt(1 - high * high) * way * (wide / layout_1.RADIUS.dwarf);
    const there = (1 - way / edge(heap, turn)) / grains_1.THIN;
    into[0] = clumps[heap][0] / layout_1.RADIUS.dwarf + Math.cos(turn) * out;
    into[1] = -(clumps[heap][1] / layout_1.RADIUS.dwarf + Math.sin(turn) * out);
    into[2] = there >= 1 || (there > 0 && luck() < there * Math.sqrt(there)) ? 1 : -1;
    into[3] = luck();
}
/** How much of the round about it a dwarf's heaps cover. */
const HEAPS = 0.85;
/** How many of a galaxy's suns are kept where they stand, and how many galaxies: they never move in it, and hundreds of galaxies are drawn in every picture. */
const KEEPS = 384;
const GALAXIES = 1200;
function keeping(place) {
    const at = new Float32Array(KEEPS * 4);
    let have = 0;
    return (n, into) => {
        if (n >= KEEPS)
            return place(n, into);
        for (; have <= n; have += 1) {
            place(have, into);
            at.set(into, have * 4);
        }
        // (Read from what is kept the first time too: a picture drawn twice is the same twice.)
        for (let k = 0; k < 4; k += 1)
            into[k] = at[n * 4 + k];
    };
}
const KEPT = new Map();
function kept(seed, make) {
    const known = KEPT.get(seed);
    if (known !== undefined)
        return known;
    const made = make();
    const swarm = { place: keeping(made.place), fills: made.fills };
    if (KEPT.size >= GALAXIES)
        KEPT.delete(KEPT.keys().next().value);
    KEPT.set(seed, swarm);
    return swarm;
}
/** (One that has just eaten changes as one looks: its suns are asked for each time.) */
function giantSwarm(giant, seed) {
    const make = () => ({ place: (n, into) => sunAt(giant, seed, n, into), fills: giant.flat });
    return giant.shells > 0 || giant.second > 0 ? make() : kept(seed, make);
}
function dwarfSwarm(seed) {
    return kept(seed, () => {
        const heaps = (0, grains_1.heapsOf)(seed);
        return { place: (n, into) => dwarfSunAt(heaps, seed, n, into), fills: HEAPS };
    });
}
/** A cell one of its suns has already, for the picture's one galaxy being drawn. */
let taken = new Uint32Array(0);
let round = 0;
/**
 * A swarm put down round (`cx`, `cy`), its half `cells` long: one sun after another, each a cell, till they have `want` of light (as `lightOf` has it) or fill `most` of its cells. `ink(tone, older)`: its colours,
 * the brightest in its heart (3) to its plain one (1), of its older suns and of the rest, and `shines` the light of each (the rest's three, then the older's). `older`: how many are the older ones' so far: from afar all have the one
 * colour of the whole, and coming nearer one after another shows its own. `part`: only that share of them, the first ones. Returns how many it lit.
 */
function swarmAt(pixels, w, h, cx, cy, cells, swarm, want, most, ink, shines, older, part = 1) {
    if (taken.length < pixels.length)
        taken = new Uint32Array(pixels.length);
    round = (round + 1) >>> 0;
    if (round === 0) {
        taken.fill(0);
        round = 1;
    }
    let has = 0;
    let lit = 0;
    const enough = want * part;
    const full = most * Math.PI * cells * cells * swarm.fills * part;
    for (let n = 0; has < enough && lit < full && n < 4 * full + 40; n += 1) {
        swarm.place(n, spot);
        if (spot[2] < 0)
            continue;
        const x = Math.floor(cx + spot[0] * cells);
        const y = Math.floor(cy + spot[1] * cells);
        const tone = spot[2] < 0.05 ? 3 : spot[2] < 0.12 ? 2 : 1;
        const old = spot[3] < older;
        if (x >= 0 && x < w && y >= 0 && y < h) {
            const at = y * w + x;
            // (Two in one cell are one: the light is what is seen.)
            if (taken[at] === round)
                continue;
            taken[at] = round;
            pixels[at] = ink(tone, old);
        }
        has += shines[tone - 1 + (old ? 3 : 0)];
        lit += 1;
    }
    return lit;
}
const spot = new Float64Array(4);
