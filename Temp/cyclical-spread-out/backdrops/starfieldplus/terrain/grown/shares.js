"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.toldNothing = exports.ALL_OUTRIGHT = exports.BOUND = exports.WIDE = exports.REACH = exports.SIDE = exports.EDGE = exports.WHOLE = exports.LAND_KINDS = exports.MANY = exports.K = exports.KINDS = void 0;
exports.countOut = countOut;
exports.wholeOf = wholeOf;
exports.deal = deal;
exports.living = living;
exports.mixed = mixed;
exports.overlapped = overlapped;
exports.leadsOfParts = leadsOfParts;
exports.first = first;
exports.leader = leader;
exports.happened = happened;
/**
 * THE LAND'S RECORD (docs/lanes/land-record/BRIEF.md): what lies on a sample of land, told as HOW MUCH of each kind, in whole parts that add up to `WHOLE`; and how a parent's sample is dealt out among the sixteen samples under it.
 *
 * THE PARENT SAYS HOW MUCH, THE CHILD SAYS WHERE. A child's own causes (how steep, how cold, how wet: its LEADS) only ever put children in order; how much there is of a kind was said above. The moved nought that makes the share
 * come out is worked out once for a parent's sample and goes evenly to the next, so no square of the parent shows. Then the parts are counted out one by one, and the sixteen children add up to their parent to the last of them.
 * A WALL IS NOT DEALT either: ground steeper than soil can lie on is bare because of its own height. It comes off the parent's share before the rest is dealt; where the parent had said too little (a gorge its own slope couldn't show) the wall
 * stays, the other kinds make room for it, and it is counted (`Told.walls`).
 * Wood hangs on such ground by the same law, where the land lives: it is too steep to be grazed or to burn, and the far land, which sees no slope there, would have it all grass.
 * WATER IS NOT DEALT. Shores and lakes are where the height says; they take their places first, and the land's kinds share what is left as the parent said.
 *
 * Plain sums, no page, no state. A sample (x, y) lies ON the parent's (x / 4, y / 4): so a parent's sample X has the children 4X - 2 to 4X + 1, and that is a BLOCK. Nothing on the site reads this yet.
 */
exports.KINDS = ['ROCK', 'SCREE', 'SAND', 'SOIL', 'STRAW', 'MEADOW', 'MARSH', 'MOSS', 'BROAD', 'NEEDLE', 'CRUST', 'SNOW', 'ICE', 'FRESH', 'SEA'];
exports.K = Object.fromEntries(exports.KINDS.map((k, n) => [k, n]));
exports.MANY = exports.KINDS.length;
/** The kinds that are dealt: all before the waters. */
exports.LAND_KINDS = exports.K.FRESH;
/**
 * A sample is counted in 240 parts, fifteen to a sixteenth. In sixteenths alone what is less than one of them was lost for good: of a 6 km sample that holds two parts in a hundred of rock nothing was left, and then no level under it
 * may have any, so a gorge lost its walls. The bytes and the sums are the same: whole numbers, sixteen children adding up to their parent to the last of them. (16 works as well, everywhere.)
 */
exports.WHOLE = 240;
/** Samples along a square, and how many past it on every side its shares are right for: a block and a bit. */
const CORE = 128;
exports.EDGE = 4;
exports.SIDE = CORE + 2 * exports.EDGE;
/** How far past the square a child's causes must be known: three blocks (one for its rim, one for each round of the nought). */
exports.REACH = 14;
exports.WIDE = CORE + 2 * exports.REACH;
/** Blocks along that, the first being block -3. */
const FIRST = -3;
const BLOCKS = exports.WIDE / 4;
/** How far a nought may be moved (as a logarithm: some 1 to 50). Where that isn't enough the parent was wrong: counted, never hidden. */
exports.BOUND = 4;
/** Told outright: how much of a sample is rock, broken stone or snow its own land says (as odds), so the parent can be found wrong. All other kinds only lean, and their nought may go as far as it must. */
const OUTRIGHT = new Uint8Array(exports.MANY);
for (const q of [exports.K.ROCK, exports.K.SCREE, exports.K.SOIL, exports.K.SNOW])
    OUTRIGHT[q] = 1;
/** Every kind told outright: for the levels whose parts were counted before the parent's were (0 to 2). */
exports.ALL_OUTRIGHT = new Uint8Array(exports.MANY).fill(1);
const toldNothing = () => ({ blocks: 0, bound: 0, water: 0, walls: 0, more: 0 });
exports.toldNothing = toldNothing;
/**
 * WHOLE PARTS OUT OF BROKEN ONES. `want[c * many + q]`: how much of kind q child c would have (broken); every child is to have `full[c]` of them and every kind `total[q]`. Largest remainder first, and what still lacks goes where most is
 * lacking: both sums always come out. Sums of `full` and `total` must be the same.
 */
function countOut(want, children, many, full, total, out) {
    const row = new Int32Array(children), col = new Int32Array(many);
    let left = 0;
    for (let q = 0; q < many; q += 1)
        col[q] = total[q];
    for (let c = 0; c < children; c += 1) {
        row[c] = full[c];
        left += full[c];
        for (let q = 0; q < many; q += 1) {
            const v = Math.min(row[c], col[q], Math.floor(want[c * many + q] + 1e-9));
            out[c * many + q] = v;
            row[c] -= v;
            col[q] -= v;
            left -= v;
        }
    }
    while (left > 0) {
        let best = -Infinity, at = -1;
        for (let c = 0; c < children; c += 1) {
            if (row[c] === 0)
                continue;
            for (let q = 0; q < many; q += 1) {
                if (col[q] === 0)
                    continue;
                const v = Math.round((want[c * many + q] - out[c * many + q]) * 65536); // (rounded: a tie is a tie for both neighbours)
                if (v > best) {
                    best = v;
                    at = c * many + q;
                }
            }
        }
        const c = Math.floor(at / many), q = at % many;
        out[at] += 1;
        row[c] -= 1;
        col[q] -= 1;
        left -= 1;
    }
}
/** So many whole parts of `parts` (any measure) as make `sum`, the largest remainders first. */
function wholeOf(parts, sum, out) {
    let all = 0, have = 0;
    const n = parts.length, rest = new Float64Array(n);
    for (let q = 0; q < n; q += 1)
        all += parts[q];
    if (!(all > 0)) {
        out.fill(0);
        return out;
    }
    for (let q = 0; q < n; q += 1) {
        const v = (parts[q] / all) * sum;
        out[q] = Math.floor(v + 1e-9);
        rest[q] = v - out[q];
        have += out[q];
    }
    while (have < sum) {
        let best = -1;
        for (let q = 0; q < n; q += 1)
            if (parts[q] > 0 && (best < 0 || rest[q] > rest[best]))
                best = q;
        out[best] += 1;
        rest[best] -= 1;
        have += 1;
    }
    return out;
}
/**
 * DEALT OUT. `parent`: its shares (SIDE by SIDE by MANY); (px, py): the parent's sample on which this square's sample 0 lies. `leads`: WIDE by WIDE by LAND_KINDS, the first sample being -REACH: how far each kind leads there by the child's own causes, as a
 * logarithm (nought: no better and no worse than elsewhere). `water`: WIDE by WIDE, 0 land, or the kind of water (FRESH, SEA) that fills the sample. `walls`: four times WIDE by WIDE, how many parts of a sample are rock, bare soil, broadleaf and needle wood by its own height (nought: not a wall). Out come SIDE by SIDE by MANY parts, the same whichever of two neighbours asks.
 */
function deal(parent, px, py, leads, water, told = (0, exports.toldNothing)(), outright = OUTRIGHT, walls = null) {
    // (Most kinds are nowhere near: only those the parent has round here are reckoned with. `act`: which they are; rock, stones, soil and meadow by their place among them, -1 where they aren't.)
    const here = new Uint8Array(exports.LAND_KINDS);
    here[exports.K.MEADOW] = 1;
    if (walls !== null) {
        here[exports.K.ROCK] = 1;
        here[exports.K.SOIL] = 1;
        here[exports.K.BROAD] = 1;
        here[exports.K.NEEDLE] = 1;
    }
    for (let y = Math.max(0, py); y < Math.min(exports.SIDE, py + 41); y += 1)
        for (let x = Math.max(0, px); x < Math.min(exports.SIDE, px + 41); x += 1)
            for (let q = 0, o = (y * exports.SIDE + x) * exports.MANY; q < exports.LAND_KINDS; q += 1)
                if (parent[o + q] > 0)
                    here[q] = 1;
    const act = [];
    for (let q = 0; q < exports.LAND_KINDS; q += 1)
        if (here[q] === 1)
            act.push(q);
    const iRock = act.indexOf(exports.K.ROCK), iScree = act.indexOf(exports.K.SCREE), iSoil = act.indexOf(exports.K.SOIL), iMeadow = act.indexOf(exports.K.MEADOW), iBroad = act.indexOf(exports.K.BROAD), iNeedle = act.indexOf(exports.K.NEEDLE), own = act.map((q) => outright[q]);
    const L = act.length, out = new Uint8Array(exports.SIDE * exports.SIDE * exports.MANY), weight = new Float64Array(exports.WIDE * exports.WIDE * L), nought = new Float64Array(BLOCKS * BLOCKS * L), sum = new Float64Array(L);
    const W2 = exports.WIDE * exports.WIDE, isWall = (w) => walls !== null && walls[w] + walls[W2 + w] > 0, hung = (w) => (walls === null ? 0 : walls[2 * W2 + w] + walls[3 * W2 + w]), roomOf = (w) => (walls === null ? exports.WHOLE : exports.WHOLE - walls[w] - walls[W2 + w] - hung(w));
    const above = (bx, by) => ((py + by + exports.EDGE) * exports.SIDE + px + bx + exports.EDGE) * exports.MANY;
    // What the parent says, gone over evenly, times how the child's causes lean. (`alone`: the one kind there is at a sample, and 1: nothing to weigh there.)
    const alone = new Uint8Array(W2);
    for (let y = 0; y < exports.WIDE; y += 1)
        for (let x = 0; x < exports.WIDE; x += 1) {
            const k = (y * exports.WIDE + x) * L, k0 = (y * exports.WIDE + x) * exports.LAND_KINDS;
            if (water[y * exports.WIDE + x] !== 0)
                continue;
            const u = Math.min(exports.SIDE - 1 - exports.EDGE - px, (x - exports.REACH) / 4), v = Math.min(exports.SIDE - 1 - exports.EDGE - py, (y - exports.REACH) / 4), a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b;
            const p = above(a, b), p1 = s > 0 ? p + exports.MANY : p, r = t > 0 ? p + exports.SIDE * exports.MANY : p, r1 = s > 0 ? r + exports.MANY : r;
            for (let q = 0; q < L; q += 1) {
                const e = act[q], said = (parent[p + e] * (1 - s) + parent[p1 + e] * s) * (1 - t) + (parent[r + e] * (1 - s) + parent[r1 + e] * s) * t;
                weight[k + q] = said > 0 ? (own[q] === 1 ? exports.WHOLE : said) * Math.exp(leads[k0 + e]) : 0;
            }
            if (isWall(y * exports.WIDE + x)) {
                weight[k + iRock] = 0;
                if (iScree >= 0)
                    weight[k + iScree] = 0;
                weight[k + iSoil] = 0;
            }
            if (hung(y * exports.WIDE + x) > 0) {
                weight[k + iBroad] = 0;
                weight[k + iNeedle] = 0;
            }
            let many = 0, last = 0;
            for (let q = 0; q < L; q += 1)
                if (weight[k + q] > 0) {
                    many += 1;
                    last = q;
                }
            if (many === 1)
                alone[y * exports.WIDE + x] = last + 1;
        }
    /** A child's parts at a sample, with the nought moved, adding up to the whole; false on water or where nothing is. */
    const one = new Float64Array(L);
    const partsAt = (x, y, moved) => {
        const k = (y * exports.WIDE + x) * L;
        if (water[y * exports.WIDE + x] !== 0)
            return false;
        if (alone[y * exports.WIDE + x] > 0) {
            one.fill(0);
            one[alone[y * exports.WIDE + x] - 1] = roomOf(y * exports.WIDE + x);
            return true;
        }
        let all = 0;
        if (moved) {
            const u = Math.min(BLOCKS - 1, Math.max(0, (x - exports.REACH + 0.5) / 4 - FIRST)), v = Math.min(BLOCKS - 1, Math.max(0, (y - exports.REACH + 0.5) / 4 - FIRST)), a = Math.min(BLOCKS - 2, Math.floor(u)), b = Math.min(BLOCKS - 2, Math.floor(v)), s = u - a, t = v - b, /* (a block's middle lies half a sample before its parent's place) */ n = (b * BLOCKS + a) * L, d = BLOCKS * L;
            for (let q = 0; q < L; q += 1) {
                const w = weight[k + q];
                one[q] = w === 0 ? 0 : w * Math.exp((nought[n + q] * (1 - s) + nought[n + L + q] * s) * (1 - t) + (nought[n + d + q] * (1 - s) + nought[n + d + L + q] * s) * t);
                all += one[q];
            }
        }
        else
            for (let q = 0; q < L; q += 1) {
                one[q] = weight[k + q];
                all += one[q];
            }
        if (!(all > 0))
            return false;
        for (let q = 0; q < L; q += 1)
            one[q] *= roomOf(y * exports.WIDE + x) / all;
        return true;
    };
    // THE NOUGHT, in two rounds, each a block farther in: so what stands in the end asks nothing past the causes that are known.
    for (let round = 0; round < 2; round += 1) {
        const next = Float64Array.from(nought);
        for (let by = round; by < BLOCKS - round; by += 1)
            for (let bx = round; bx < BLOCKS - round; bx += 1) {
                sum.fill(0);
                let places = 0, land = 0, rock = 0, soil = 0, broad = 0, needle = 0;
                for (let j = 0; j < 4; j += 1)
                    for (let i = 0; i < 4; i += 1)
                        if (partsAt(bx * 4 + i, by * 4 + j, round > 0)) {
                            places += 1;
                            if (walls !== null) {
                                const w = (by * 4 + j) * exports.WIDE + bx * 4 + i;
                                rock += walls[w];
                                soil += walls[W2 + w];
                                broad += walls[2 * W2 + w];
                                needle += walls[3 * W2 + w];
                            }
                            for (let q = 0; q < L; q += 1)
                                sum[q] += one[q];
                        }
                const p = above(bx + FIRST, by + FIRST), n = (by * BLOCKS + bx) * L;
                for (let q = 0; q < L; q += 1)
                    land += parent[p + act[q]];
                if (places === 0 || land === 0)
                    continue;
                for (let q = 0; q < L; q += 1) {
                    const to = Math.max(0, (parent[p + act[q]] / land) * exports.WHOLE * places - (q === iRock ? rock : q === iSoil ? soil : q === iBroad ? broad : q === iNeedle ? needle : 0));
                    const most = own[q] === 1 ? exports.BOUND : 12;
                    next[n + q] = Math.min(most, Math.max(-most, nought[n + q] + Math.log((to + 0.001 * exports.WHOLE) / (sum[q] + 0.001 * exports.WHOLE))));
                }
            }
        nought.set(next);
    }
    // COUNTED OUT, block by block: what the even nought left over is put right among the sixteen themselves.
    const want = new Float64Array(16 * L), full = new Int32Array(16), dry = new Uint8Array(16), total = new Int32Array(L), units = new Uint8Array(16 * L), share = new Float64Array(L);
    for (let by = 2; by < BLOCKS - 2; by += 1)
        for (let bx = 2; bx < BLOCKS - 2; bx += 1) {
            let places = 0, land = 0, hit = false, rock = 0, soil = 0, broad = 0, needle = 0, room = 0;
            const p = above(bx + FIRST, by + FIRST), n = (by * BLOCKS + bx) * L;
            for (let q = 0; q < L; q += 1)
                land += parent[p + act[q]];
            want.fill(0);
            for (let c = 0; c < 16; c += 1) {
                const x = bx * 4 + (c & 3), y = by * 4 + (c >> 2);
                dry[c] = water[y * exports.WIDE + x] !== 0 ? 0 : 1;
                full[c] = dry[c] === 0 ? 0 : roomOf(y * exports.WIDE + x);
                if (dry[c] === 0)
                    continue;
                places += 1;
                room += full[c];
                if (walls !== null) {
                    rock += walls[y * exports.WIDE + x];
                    soil += walls[W2 + y * exports.WIDE + x];
                    broad += walls[2 * W2 + y * exports.WIDE + x];
                    needle += walls[3 * W2 + y * exports.WIDE + x];
                }
                if (partsAt(x, y, true))
                    want.set(one, c * L);
            }
            const inside = bx >= 3 && by >= 3 && bx < BLOCKS - 4 && by < BLOCKS - 4;
            // (Land the parent didn't know of: it takes what lies round it; where nothing does, meadow.)
            for (let q = 0; q < L; q += 1) {
                if (land > 0)
                    share[q] = parent[p + act[q]];
                else {
                    share[q] = 0;
                    for (let c = 0; c < 16; c += 1)
                        share[q] += want[c * L + q];
                }
                if (own[q] === 1 && nought[n + q] >= exports.BOUND && parent[p + act[q]] > 0)
                    hit = true;
            }
            if (places > 0 && land === 0 && !share.some((v) => v > 0))
                share[iMeadow] = 1;
            // (Off the parent's share first: what its walls hold by themselves.)
            if (rock + soil + broad + needle > 0 && places > 0) {
                let all = 0, more = 0;
                for (let q = 0; q < L; q += 1)
                    all += share[q];
                for (let q = 0; q < L; q += 1)
                    share[q] *= (exports.WHOLE * places) / all;
                // (Of the two woods either makes up for the other: the parent's needle wood may hang as broadleaf lower down.)
                const wood = share[iBroad] + share[iNeedle], hangs = broad + needle, stays = wood > 0 ? Math.max(0, wood - hangs) / wood : 0;
                more = Math.max(0, rock - share[iRock]) + Math.max(0, soil - share[iSoil]) + Math.max(0, hangs - wood);
                share[iRock] = Math.max(0, share[iRock] - rock);
                share[iSoil] = Math.max(0, share[iSoil] - soil);
                share[iBroad] *= stays;
                share[iNeedle] *= stays;
                if (inside && more > 0) {
                    told.walls += 1;
                    told.more += more;
                }
                if (!share.some((v) => v > 0))
                    share[iMeadow] = 1;
            }
            if (inside) {
                told.blocks += 1;
                if (hit)
                    told.bound += 1;
                if (places !== land)
                    told.water += 1;
            }
            let sole = -1;
            for (let q = 0; q < L; q += 1)
                if (share[q] > 0)
                    sole = sole === -1 ? q : -2;
            if (places > 0 && sole >= 0) {
                units.fill(0);
                for (let c = 0; c < 16; c += 1)
                    units[c * L + sole] = full[c];
            }
            else if (places > 0) {
                wholeOf(share, room, total);
                for (let turn = 0; turn < 6; turn += 1) {
                    for (let c = 0; c < 16; c += 1) {
                        let all = 0;
                        for (let q = 0; q < L; q += 1) {
                            if (total[q] === 0)
                                want[c * L + q] = 0;
                            all += want[c * L + q];
                        }
                        if (full[c] > 0)
                            for (let q = 0; q < L; q += 1)
                                want[c * L + q] = all > 0 ? (want[c * L + q] * full[c]) / all : (total[q] * full[c]) / room;
                    }
                    for (let q = 0; q < L; q += 1) {
                        let all = 0;
                        for (let c = 0; c < 16; c += 1)
                            all += want[c * L + q];
                        for (let c = 0; c < 16; c += 1)
                            if (full[c] > 0)
                                want[c * L + q] = all > 0 ? (want[c * L + q] * total[q]) / all : (total[q] * full[c]) / room;
                    }
                }
                countOut(want, 16, L, full, total, units);
            }
            for (let c = 0; c < 16; c += 1) {
                const x = bx * 4 + (c & 3) - exports.REACH + exports.EDGE, y = by * 4 + (c >> 2) - exports.REACH + exports.EDGE;
                if (x < 0 || y < 0 || x >= exports.SIDE || y >= exports.SIDE)
                    continue;
                const o = (y * exports.SIDE + x) * exports.MANY;
                const w = (by * 4 + (c >> 2)) * exports.WIDE + bx * 4 + (c & 3);
                if (dry[c] === 0)
                    out[o + water[w]] = exports.WHOLE;
                else {
                    for (let q = 0; q < L; q += 1)
                        out[o + act[q]] = units[c * L + q];
                    if (walls !== null) {
                        out[o + exports.K.ROCK] += walls[w];
                        out[o + exports.K.SOIL] += walls[W2 + w];
                        out[o + exports.K.BROAD] += walls[2 * W2 + w];
                        out[o + exports.K.NEEDLE] += walls[3 * W2 + w];
                    }
                }
            }
        }
    return out;
}
/** How much of the land round a sample lives, by the parent: grass, wood or marsh, 0 to 1; WIDE by WIDE. */
function living(parent, px, py) {
    const own = new Float32Array(exports.SIDE * exports.SIDE), out = new Float32Array(exports.WIDE * exports.WIDE);
    for (let k = 0; k < exports.SIDE * exports.SIDE; k += 1)
        own[k] = (parent[k * exports.MANY + exports.K.MEADOW] + parent[k * exports.MANY + exports.K.MARSH] + parent[k * exports.MANY + exports.K.BROAD] + parent[k * exports.MANY + exports.K.NEEDLE] + parent[k * exports.MANY + exports.K.ROCK] + parent[k * exports.MANY + exports.K.SOIL]) / exports.WHOLE;
    for (let y = 0; y < exports.WIDE; y += 1)
        for (let x = 0; x < exports.WIDE; x += 1) {
            const u = Math.min(exports.SIDE - 1.001, Math.max(0, (x - exports.REACH) / 4 + px + exports.EDGE)), v = Math.min(exports.SIDE - 1.001, Math.max(0, (y - exports.REACH) / 4 + py + exports.EDGE)), a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b, k = b * exports.SIDE + a;
            out[y * exports.WIDE + x] = Math.round(((own[k] * (1 - s) + own[k + 1] * s) * (1 - t) + (own[k + exports.SIDE] * (1 - s) + own[k + exports.SIDE + 1] * s) * t) * 256) / 256;
        }
    return out;
}
/** Where there is anything to weigh: WIDE by WIDE, 1 where the parent has more than one kind of land round about. Elsewhere no lead is asked for, and none needs working out. */
function mixed(parent, px, py) {
    const sole = new Uint8Array(exports.SIDE * exports.SIDE), out = new Uint8Array(exports.WIDE * exports.WIDE), at = (v) => Math.min(exports.SIDE - 1, Math.max(0, v));
    for (let k = 0; k < exports.SIDE * exports.SIDE; k += 1) {
        let one = 0;
        for (let q = 0; q < exports.LAND_KINDS; q += 1)
            if (parent[k * exports.MANY + q] > 0)
                one = one === 0 ? q + 1 : 99;
        sole[k] = one;
    }
    for (let y = 0; y < exports.WIDE; y += 1)
        for (let x = 0; x < exports.WIDE; x += 1) {
            const X = Math.floor((x - exports.REACH) / 4) + px + exports.EDGE, Y = Math.floor((y - exports.REACH) / 4) + py + exports.EDGE;
            let one = 0, many = 0;
            for (let b = -1; b <= 2 && many === 0; b += 1)
                for (let a = -1; a <= 2; a += 1) {
                    const s = sole[at(Y + b) * exports.SIDE + at(X + a)];
                    if (s === 99 || (s > 0 && one > 0 && s !== one)) {
                        many = 1;
                        break;
                    }
                    if (s > 0)
                        one = s;
                }
            out[y * exports.WIDE + x] = many;
        }
    return out;
}
/** WHERE ONE CLIMATE ENDS and the next begins, a sample holds some of both: each takes a part from those beside it. (WIDE by WIDE by LAND_KINDS; the outermost samples are left empty.) */
function overlapped(sharp, water) {
    const L = exports.LAND_KINDS, parts = new Float32Array(sharp.length);
    for (let y = 1; y < exports.WIDE - 1; y += 1)
        for (let x = 1; x < exports.WIDE - 1; x += 1) {
            const k = y * exports.WIDE + x;
            let all = 0;
            if (water[k] !== 0)
                continue;
            for (let b = -1; b <= 1; b += 1)
                for (let a = -1; a <= 1; a += 1) {
                    const n = k + b * exports.WIDE + a, much = (2 - Math.abs(a)) * (2 - Math.abs(b));
                    if (water[n] !== 0)
                        continue;
                    all += much;
                    for (let q = 0; q < L; q += 1)
                        parts[k * L + q] += much * sharp[n * L + q];
                }
            if (all > 0)
                for (let q = 0; q < L; q += 1)
                    parts[k * L + q] /= all;
        }
    return parts;
}
/** Parts already counted, as leads told outright. */
function leadsOfParts(parts) { const out = new Float32Array(parts.length); for (let k = 0; k < parts.length; k += 1)
    out[k] = Math.round(Math.log(parts[k] + 1e-6) * 512) / 512; return out; }
/**
 * THE FIRST TO SAY. The coarsest level has no parent: `parts` (WIDE by WIDE by LAND_KINDS, any measure) is how much of each kind the finer land it is the sum of has. Counted out sixteen samples at a time as well, so a kind of which there
 * is less than one part everywhere is still there, on the samples that have most of it.
 */
function first(parts, water) {
    const L = exports.LAND_KINDS, out = new Uint8Array(exports.SIDE * exports.SIDE * exports.MANY), want = new Float64Array(16 * L), full = new Int32Array(16), total = new Int32Array(L), units = new Uint8Array(16 * L), share = new Float64Array(L);
    for (let by = 2; by < BLOCKS - 2; by += 1)
        for (let bx = 2; bx < BLOCKS - 2; bx += 1) {
            want.fill(0);
            share.fill(0);
            let places = 0;
            for (let c = 0; c < 16; c += 1) {
                const k = (by * 4 + (c >> 2)) * exports.WIDE + bx * 4 + (c & 3);
                full[c] = water[k] !== 0 ? 0 : exports.WHOLE;
                if (full[c] === 0)
                    continue;
                places += 1;
                let all = 0;
                for (let q = 0; q < L; q += 1)
                    all += parts[k * L + q];
                for (let q = 0; q < L; q += 1) {
                    want[c * L + q] = all > 0 ? (parts[k * L + q] / all) * exports.WHOLE : q === exports.K.MEADOW ? exports.WHOLE : 0;
                    share[q] += want[c * L + q];
                }
            }
            if (places > 0) {
                wholeOf(share, places * exports.WHOLE, total);
                countOut(want, 16, L, full, total, units);
            }
            for (let c = 0; c < 16; c += 1) {
                const x = bx * 4 + (c & 3), y = by * 4 + (c >> 2), i = x - exports.REACH + exports.EDGE, j = y - exports.REACH + exports.EDGE;
                if (i < 0 || j < 0 || i >= exports.SIDE || j >= exports.SIDE)
                    continue;
                const o = (j * exports.SIDE + i) * exports.MANY;
                if (full[c] === 0)
                    out[o + water[y * exports.WIDE + x]] = exports.WHOLE;
                else
                    for (let q = 0; q < L; q += 1)
                        out[o + q] = units[c * L + q];
            }
        }
    return out;
}
/** THE LEADER of a sample: its woods count as one (they are told apart after that). Gives the kind; of water, that water. */
function leader(u, o) {
    if (u[o + exports.K.SEA] > 0)
        return exports.K.SEA;
    if (u[o + exports.K.FRESH] > 0)
        return exports.K.FRESH;
    const wood = u[o + exports.K.BROAD] + u[o + exports.K.NEEDLE];
    let best = -1, most = -1;
    for (let q = 0; q < exports.LAND_KINDS; q += 1)
        if (q !== exports.K.BROAD && q !== exports.K.NEEDLE && u[o + q] > most) {
            most = u[o + q];
            best = q;
        }
    return wood >= most ? (u[o + exports.K.NEEDLE] > u[o + exports.K.BROAD] ? exports.K.NEEDLE : exports.K.BROAD) : best;
}
/** A sample's parent along one way, counted along the whole face; and its parent's, and so on. */
const upFrom = (s, levels) => { let v = s; for (let k = 0; k < levels; k += 1)
    v = Math.floor((v + 2) / 4); return v; };
/**
 * EVENTS COME AFTER THE SHARES, and then the sums go up again. `dealt`: the square (l, f, i, j) as the causes dealt it, which never learns of an event: so what was felled in one place isn't dealt to the next. `ask`: any square as it was dealt.
 * On the event's own level and under it the ground is changed as told; above it a sample loses just what the samples under it have lost. A new array where anything happened, else the one given. (Two events on the same ground are taken in their order where they are told on one level.)
 */
function happened(dealt, l, f, i, j, events, ask) {
    let out = null;
    const lost = new Map(), told = new Map();
    for (const e of events) {
        if (e.f !== f)
            continue;
        const goes = (q) => q !== e.to && (e.from.length === 0 ? q < exports.LAND_KINDS : e.from.includes(q));
        if (e.l <= l) {
            // Under it, or its own level: every sample whose forefather there lies in it.
            const up = l - e.l;
            for (let y = 0; y < exports.SIDE; y += 1)
                for (let x = 0; x < exports.SIDE; x += 1) {
                    const X = upFrom(i * CORE + x - exports.EDGE, up) - e.i * CORE, Y = upFrom(j * CORE + y - exports.EDGE, up) - e.j * CORE;
                    if (X < e.x0 || Y < e.y0 || X >= e.x1 || Y >= e.y1)
                        continue;
                    out ?? (out = dealt.slice());
                    const o = (y * exports.SIDE + x) * exports.MANY;
                    for (let q = 0; q < exports.MANY; q += 1)
                        if (goes(q)) {
                            out[o + e.to] += out[o + q];
                            out[o + q] = 0;
                        }
                }
            continue;
        }
        // Above it: what its samples lose is told upward, each a sixteenth of a parent, a two hundred and fifty-sixth of that one's.
        const up = e.l - l, name = `${e.l}/${e.i}/${e.j}`;
        let own = told.get(name);
        if (own === undefined) {
            own = ask(e.l, f, e.i, e.j).slice();
            told.set(name, own);
        }
        for (let y = e.y0; y < e.y1; y += 1)
            for (let x = e.x0; x < e.x1; x += 1) {
                const X = upFrom(e.i * CORE + x, up) - i * CORE + exports.EDGE, Y = upFrom(e.j * CORE + y, up) - j * CORE + exports.EDGE;
                const o = ((y + exports.EDGE) * exports.SIDE + x + exports.EDGE) * exports.MANY, here = X >= 0 && Y >= 0 && X < exports.SIDE && Y < exports.SIDE;
                const at = Y * exports.SIDE + X;
                let l2 = here ? lost.get(at) : undefined;
                if (here && l2 === undefined)
                    lost.set(at, (l2 = new Float64Array(exports.MANY)));
                for (let q = 0; q < exports.MANY; q += 1)
                    if (goes(q) && own[o + q] > 0) {
                        if (l2 !== undefined) {
                            l2[q] -= own[o + q] / 16 ** up;
                            l2[e.to] += own[o + q] / 16 ** up;
                        }
                        own[o + e.to] += own[o + q];
                        own[o + q] = 0;
                    }
            }
    }
    for (const [at, by] of lost) {
        out ?? (out = dealt.slice());
        const o = at * exports.MANY, now = new Float64Array(exports.MANY), whole = new Int32Array(exports.MANY);
        for (let q = 0; q < exports.MANY; q += 1)
            now[q] = Math.max(0, out[o + q] + by[q]);
        wholeOf(now, exports.WHOLE, whole);
        for (let q = 0; q < exports.MANY; q += 1)
            out[o + q] = whole[q];
    }
    return out ?? dealt;
}
