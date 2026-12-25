"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.makeWay = makeWay;
exports.wayOver = wayOver;
exports.share = share;
exports.wayRound = wayRound;
exports.likesRound = likesRound;
exports.downhill = downhill;
/**
 * WATER'S WAY: from every outlet (the sea, and a piece's rim where it is open) uphill, lowest first, so that no hollow keeps it (Barnes's priority flood),
 * then each place to its steepest way down, and all the rain added up on the way. Two forms of one law: a square piece, and the whole ball's net.
 * Where two ways are as good as each other, water goes by a number fixed to the places (`id`), never by which was looked at first.
 */
const grid_1 = require("./grid");
/** How far a place's own mind can turn it from the steepest way: no rivers in straight rows. */
const WANDER = 0.35;
/** A drowned hollow's surface rises by this from sample to sample away from its way out. */
const RISE = 1e-6;
function makeWay(n, cells = n * n) {
    return {
        n, filled: new Float32Array(cells), rec: new Int32Array(cells), order: new Int32Array(cells), count: 0, area: new Float64Array(cells), spread: new Float64Array(cells), like: new Float32Array(n === 0 ? cells * 8 : 0),
        id: new Int32Array(cells), place: new Int32Array(cells), done: new Uint8Array(cells), heap: new Int32Array(cells + 1), key: new Float32Array(cells + 1), size: 0,
    };
}
function push(w, i, k) {
    const { heap, key, id } = w;
    const own = id[i];
    let c = w.size;
    w.size += 1;
    while (c > 0) {
        const p = (c - 1) >> 1;
        if (key[p] < k || (key[p] === k && id[heap[p]] <= own))
            break;
        heap[c] = heap[p];
        key[c] = key[p];
        c = p;
    }
    heap[c] = i;
    key[c] = k;
}
function pop(w) {
    const { heap, key, id } = w;
    const top = heap[0];
    w.size -= 1;
    const size = w.size;
    const i = heap[size];
    const k = key[size];
    const own = id[i];
    let c = 0;
    for (;;) {
        let m = 2 * c + 1;
        if (m >= size)
            break;
        if (m + 1 < size && (key[m + 1] < key[m] || (key[m + 1] === key[m] && id[heap[m + 1]] < id[heap[m]])))
            m += 1;
        if (key[m] > k || (key[m] === k && id[heap[m]] >= own))
            break;
        heap[c] = heap[m];
        key[c] = key[m];
        c = m;
    }
    heap[c] = i;
    key[c] = k;
    return top;
}
/** Rows of places that wait, by height: so many to one of height (the same in every piece), the last for all that is higher. */
const ROWS = 6144;
const TO_ONE = 3000;
const first = new Int32Array(ROWS);
const last = new Int32Array(ROWS);
/** The way of all water over a square piece `h`: out where `out` says (its open rim and the sea), `rain` falling and `inflow` let in at each sample. Water that is not the sea, a pond under its height, is run through. */
function wayOver(w, h, out, rain, inflow) {
    const { n, filled, rec, order, area, id, place, done, heap: next } = w;
    const cells = n * n;
    // Lowest first, without a heap: a place waits in its height's row, first come first served in each.
    first.fill(-1);
    const wait = (i, v, from) => {
        let k = v <= 0 ? 0 : 1 + ((v * TO_ONE) | 0);
        if (k < from)
            k = from;
        if (k >= ROWS)
            k = ROWS - 1;
        next[i] = -1;
        if (first[k] < 0)
            first[k] = i;
        else
            next[last[k]] = i;
        last[k] = i;
    };
    for (let i = 0; i < cells; i += 1) {
        rec[i] = -1;
        done[i] = 0;
        if (out[i] > 0) {
            done[i] = 1;
            filled[i] = h[i];
            wait(i, h[i], 0);
        }
    }
    let at = 0;
    for (let k = 0; k < ROWS; k += 1) {
        while (first[k] >= 0) {
            const i = first[k];
            first[k] = next[i];
            place[i] = at;
            order[at] = i;
            at += 1;
            const x = i % n;
            const rim = x === 0 || x === n - 1 || i < n || i >= cells - n;
            const over = filled[i] + RISE;
            for (let d = 0; d < 8; d += 1) {
                if (rim) {
                    const a = x + grid_1.DX[d];
                    const b = (i - x) / n + grid_1.DY[d];
                    if (a < 0 || b < 0 || a >= n || b >= n)
                        continue;
                }
                const j = i + grid_1.DX[d] + grid_1.DY[d] * n;
                if (done[j] === 1)
                    continue;
                done[j] = 1;
                rec[j] = i;
                filled[j] = h[j] > over ? h[j] : over;
                wait(j, filled[j], k);
            }
        }
    }
    w.count = at;
    // Then each place's own way: down the true fall. Of the eight triangles about it, each between a straight neighbour and a slanting one, the steepest; and to one of those two, by a number
    // fixed to the place, as often as the fall leans to it (Fairfield and Leymarie, 1991).
    for (let k = 0; k < at; k += 1) {
        const i = order[k];
        if (rec[i] < 0)
            continue;
        const x = i % n;
        if (x === 0 || x === n - 1 || i < n || i >= cells - n)
            continue;
        const z = filled[i];
        if (h[i] < z) {
            // (Over a drowned hollow, by its lowest floor: an old bed under it is kept to.)
            let low = h[rec[i]];
            for (let d = 0; d < 8; d += 1) {
                const j = i + grid_1.DX[d] + grid_1.DY[d] * n;
                if (place[j] >= k || h[j] > low || (h[j] === low && id[j] >= id[rec[i]]))
                    continue;
                low = h[j];
                rec[i] = j;
            }
            // (Its surface goes by the way it now takes: over the place it drains to, by a hair.)
            filled[i] = filled[rec[i]] + RISE;
            continue;
        }
        let best = 0;
        let c0 = -1;
        let c1 = -1;
        let lean = 0;
        for (let d = 0; d < 8; d += 2) {
            const c = i + grid_1.DX[d] + grid_1.DY[d] * n;
            const a = z - filled[c];
            for (let e = 1; e <= 7; e += 6) {
                const s = i + grid_1.DX[(d + e) & 7] + grid_1.DY[(d + e) & 7] * n;
                const b = filled[c] - filled[s];
                if (a <= 0 && b <= 0)
                    continue;
                const t = b <= 0 ? 0 : b >= a ? 1 : b / a;
                const v = t === 0 ? a * a : t === 1 ? ((a + b) * (a + b)) / 2 : a * a + b * b;
                if (v > best) {
                    best = v;
                    c0 = c;
                    c1 = s;
                    lean = t;
                }
            }
        }
        if (c0 < 0)
            continue;
        const slant = (0, grid_1.between)(id[i], 77) < lean;
        let j = slant ? c1 : c0;
        if (place[j] >= k || filled[j] >= z)
            j = slant ? c0 : c1;
        if (place[j] < k && filled[j] < z)
            rec[i] = j;
    }
    // (No surface stands lower than the one it drains to, by whatever way it was given.)
    for (let k = 0; k < at; k += 1) {
        const i = order[k];
        if (rec[i] >= 0 && filled[i] <= filled[rec[i]])
            filled[i] = filled[rec[i]] + RISE;
    }
    for (let i = 0; i < cells; i += 1)
        area[i] = rain[i] + inflow[i];
    for (let k = at - 1; k >= 0; k -= 1) {
        const i = order[k];
        if (rec[i] >= 0)
            area[rec[i]] += area[i];
    }
}
/** After `wayOver`: `spread`. The way of the fall over a sample's four neighbours lies between a straight way and a slanting one; each has its share by how near it lies. */
function share(w, rain, inflow) {
    const { n, filled, rec, order, count, spread, place } = w;
    const cells = n * n;
    for (let i = 0; i < cells; i += 1)
        spread[i] = rain[i] + inflow[i];
    for (let k = count - 1; k >= 0; k -= 1) {
        const i = order[k];
        if (rec[i] < 0)
            continue;
        const x = i % n;
        if (x === 0 || x === n - 1 || i < n || i >= cells - n) {
            spread[rec[i]] += spread[i];
            continue;
        }
        const gx = filled[i - 1] - filled[i + 1];
        const gy = filled[i - n] - filled[i + n];
        const ax = gx < 0 ? -gx : gx;
        const ay = gy < 0 ? -gy : gy;
        const sx = gx < 0 ? -1 : 1;
        const sy = gy < 0 ? -n : n;
        const straight = i + (ax > ay ? sx : sy);
        const slant = i + sx + sy;
        const can = place[straight] < k;
        const may = place[slant] < k;
        // (No fall to speak of, or uphill either way: where the water goes by its way.)
        if ((!can && !may) || ax + ay < 1e-9) {
            spread[rec[i]] += spread[i];
            continue;
        }
        const t = !can ? 1 : !may ? 0 : ax > ay ? ay / ax : ax / ay;
        spread[straight] += spread[i] * (1 - t);
        spread[slant] += spread[i] * t;
    }
}
/** The same over the whole ball's net: `next` each cell's eight neighbours (-1: none), `far` how far each is, in cells. */
function wayRound(w, h, next, far, rain) {
    const { filled, rec, order, area, like, place, done } = w;
    const cells = h.length;
    w.size = 0;
    for (let i = 0; i < cells; i += 1) {
        rec[i] = -1;
        done[i] = 0;
        if (h[i] <= 0) {
            done[i] = 1;
            filled[i] = h[i];
            push(w, i, h[i]);
        }
    }
    let at = 0;
    while (w.size > 0) {
        const i = pop(w);
        place[i] = at;
        order[at] = i;
        at += 1;
        for (let d = 0; d < 8; d += 1) {
            const j = next[i * 8 + d];
            if (j < 0 || done[j] === 1)
                continue;
            done[j] = 1;
            rec[j] = i;
            const over = filled[i] + RISE;
            filled[j] = h[j] > filled[i] ? h[j] : over;
            push(w, j, filled[j]);
        }
    }
    w.count = at;
    for (let k = 0; k < at; k += 1) {
        const i = order[k];
        if (rec[i] < 0 || h[i] < filled[i])
            continue;
        let best = 0;
        for (let d = 0; d < 8; d += 1) {
            const j = next[i * 8 + d];
            if (j < 0 || place[j] >= k)
                continue;
            const s = ((filled[i] - filled[j]) / far[i * 8 + d]) * like[i * 8 + d];
            if (s > best) {
                best = s;
                rec[i] = j;
            }
        }
    }
    for (let i = 0; i < cells; i += 1)
        area[i] = rain[i];
    for (let k = at - 1; k >= 0; k -= 1) {
        const i = order[k];
        if (rec[i] >= 0)
            area[rec[i]] += area[i];
    }
}
/** The ball's own: each cell's liking for its eight ways, without the length of the way (`far` has it). */
function likesRound(w, next) {
    for (let i = 0; i < w.id.length; i += 1)
        for (let d = 0; d < 8; d += 1)
            w.like[i * 8 + d] = next[i * 8 + d] < 0 ? 0 : 1 + WANDER * ((0, grid_1.between)(w.id[i], w.id[next[i * 8 + d]]) - 0.5);
}
/** Every bed falls by this much a sample at the least. */
const FALL = 2e-6;
const LOW = 1e-4;
/** No bed runs uphill: where a hollow's way out stands over its floor, the way out is cut down to it, highest first. (Soil that crept into a bed between two rounds is swept out of it.) A pond's way out is cut to no higher than the beds that run into it. */
function downhill(w, h) {
    const { rec, order, count, key } = w;
    // (`key`, done with by now: how high the water stands that has come so far.)
    for (let i = 0; i < h.length; i += 1)
        key[i] = h[i] > 0 ? h[i] : 9;
    for (let k = count - 1; k >= 0; k -= 1) {
        const i = order[k];
        const j = rec[i];
        // (Hard over the sea's height by so small a share of what is left instead, or a long bed on flat ground came to the sea's height before the sea and ran up the rest of its way.)
        const to = key[i] >= LOW ? key[i] - FALL : key[i] * (1 - FALL / LOW);
        if (j < 0 || key[j] <= to)
            continue;
        key[j] = to;
        if (h[j] > 0)
            h[j] = key[j];
    }
}
