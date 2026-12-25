"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TOLD = exports.EACH = void 0;
exports.mouthsIn = mouthsIn;
exports.fanNeeds = fanNeeds;
exports.fanSteps = fanSteps;
/**
 * HOW A DELTA IS MADE (`deltas.ts` reads it; docs/lanes/deltas/). A river brings soil, by its water and by how high its land stands; the sea carries it off, by how openly the shore
 * lies, and takes more to fill where it is deep. Where the river wins, there is a mouth (`mouthsIn`, once a world, from its coarse land alone). Then, one mouth by itself (`fanSteps`):
 *  1 where the river truly ends: the last place of it that is drawn. On a ragged coast that is a bay a little inland, and the land begins there and fills the bay;
 *  2 the soil goes to the shallowest and the nearest first, straight on more easily than aside, until it is used up: that is the new land;
 *  3 its arms are traced BACK, from places spaced along its edge to the mouth; where two meet they run on as one. So every arm reaches the sea and none crosses another;
 *  4 crumbs of land and water are taken away, and what is too broken to be one land is no delta.
 * It reads the finest grown land by the mouth (the pieces `fanNeeds` names) and the world's own heights, never another delta: the same whoever asks. Only + - * /, floor, sqrt and the
 * world's own noise decide; of two as good the lower number.
 */
const tiles_1 = require("../tiles");
const noise_1 = require("../noise");
const planet_1 = require("../planet");
const ball_1 = require("./ball");
const deltas_1 = require("./deltas");
const grid_1 = require("./grid");
const ask_1 = require("./ask");
const ground_1 = require("./ground");
const pieces_1 = require("./pieces");
const sq = (v) => v * v;
/* ------------------------------------------------------------------ where */
/** What is kept of each mouth: its last cell of land, the sea's cell it runs into, how far the river wins. */
exports.EACH = 3;
const MOST = 7;
/** The least water (radians of ground squared, times rain), how far the river must win, and how far apart two mouths are (squared, over the ball). */
const WATER = 0.0045;
const WINS = 14;
const APART = 0.13 * 0.13;
/** Nothing where it is colder than this (degrees). */
const THAWS = 1;
/** How far one looks over the water from a shore (cells). */
const LOOK = 14;
/** How much rain it takes to carry soil off: little where it is half dry, much under woods and in full desert (Langbein and Schumm 1958). */
const HOLDS = [[0, 2.6], [0.1, 1.5], [0.22, 0.45], [0.34, 0.8], [0.5, 2.2], [0.75, 3.4], [1, 3.6]];
function holdAt(wet) {
    for (let k = 1; k < HOLDS.length; k += 1) {
        const [a, b] = [HOLDS[k - 1], HOLDS[k]];
        if (wet <= b[0])
            return a[1] + ((b[1] - a[1]) * (wet - a[0])) / (b[0] - a[0]);
    }
    return HOLDS[HOLDS.length - 1][1];
}
/** The world's mouths, the strongest first, EACH numbers a mouth. `order` the lowest first, `next` each cell's eight neighbours (-1: none). */
function mouthsIn(own, h, area, rec, wet, heat, at, size, next, order, count, lakes = null) {
    const cells = h.length;
    const soil = new Float64Array(cells);
    for (let k = count - 1; k >= 0; k -= 1) {
        const c = order[k];
        if (h[c] <= 0)
            continue;
        soil[c] += (size[c] * h[c] * (0.08 + wet[c])) / holdAt(wet[c]);
        // (A lake keeps what is carried into it: below it the river runs clear, and builds from what it picks up after.)
        if (lakes !== null && lakes[c] > 0)
            soil[c] = 0;
        if (rec[c] >= 0)
            soil[rec[c]] += soil[c];
    }
    const sea = (c) => own[c] <= 0;
    /** How far one looks over the water there, all round: 1 a straight open coast. */
    const openAt = (c) => {
        let sum = 0;
        for (let d = 0; d < 8; d += 1) {
            let k = c;
            let m = 0;
            for (; m < LOOK; m += 1) {
                k = next[k * 8 + d];
                if (k < 0 || !sea(k))
                    break;
            }
            sum += m / LOOK;
        }
        return sum / 5;
    };
    const found = [];
    for (let c = 0; c < cells; c += 1) {
        const s = rec[c];
        if (h[c] <= 0 || s < 0 || h[s] > 0 || !sea(s) || area[c] < WATER || heat[c] < THAWS)
            continue;
        let open = openAt(s) * 2;
        let ways = 2;
        let deep = 0;
        let n = 0;
        for (let d = 0; d < 8; d += 1) {
            const k = next[s * 8 + d];
            if (k < 0 || !sea(k))
                continue;
            deep -= own[k];
            n += 1;
            open += openAt(k);
            ways += 1;
        }
        open /= ways;
        const wins = ((0, grid_1.smooth)(0.12, 0.3, open) * soil[c]) / (0.25 + 3 * open * open) / (0.3 + (4 * deep) / Math.max(1, n));
        if (wins >= WINS)
            found.push({ c, s, wins });
    }
    found.sort((a, b) => b.wins - a.wins || a.c - b.c);
    const kept = [];
    for (const f of found) {
        if (kept.length >= MOST)
            break;
        if (kept.every((o) => sq(at[o.c * 3] - at[f.c * 3]) + sq(at[o.c * 3 + 1] - at[f.c * 3 + 1]) + sq(at[o.c * 3 + 2] - at[f.c * 3 + 2]) >= APART))
            kept.push(f);
    }
    return Float64Array.from(kept.flatMap((f) => [f.c, f.s, f.wins]));
}
/* ------------------------------------------------------------------ the river's end */
const P = new Float64Array(3);
const sampleOf = (name, x, y) => {
    const p = (0, ball_1.whereIs)(name);
    (0, tiles_1.facePoint)(p.f, p.a0 + ((x - ball_1.EDGE) / ball_1.CORE) * p.side, p.b0 + ((y - ball_1.EDGE) / ball_1.CORE) * p.side, P);
    return [P[0], P[1], P[2]];
};
/** Where a place lies in a kept piece (samples), into `AT`. */
const AT = new Float64Array(2);
function within(name, q) {
    const p = (0, ball_1.whereIs)(name);
    (0, ball_1.onFace)(p.f, q[0], q[1], q[2]);
    AT[0] = ((ball_1.ON[0] - p.a0) / p.side) * ball_1.CORE + ball_1.EDGE;
    AT[1] = ((ball_1.ON[1] - p.b0) / p.side) * ball_1.CORE + ball_1.EDGE;
}
/** The greatest river's last sample of land near a place in a piece, `round` samples about (-1: none with `least` water). */
function endNear(p, q, round, least) {
    within(p.name, q);
    const [x0, y0] = [Math.floor(AT[0] + 0.5), Math.floor(AT[1] + 0.5)];
    let best = -1;
    let top = least;
    for (let y = Math.max(1, y0 - round); y <= Math.min(ball_1.KEEPS - 2, y0 + round); y += 1) {
        for (let x = Math.max(1, x0 - round); x <= Math.min(ball_1.KEEPS - 2, x0 + round); x += 1) {
            const i = y * ball_1.KEEPS + x;
            const d = p.rec[i];
            if (p.h[i] <= 0 || d > 7 || p.area[i] <= top)
                continue;
            // (Into the sea or a bay of it. Its water only grows on its way: from a pool it would run on, and the last such place has the most.)
            if (p.h[i + grid_1.DX[d] + grid_1.DY[d] * ball_1.KEEPS] > 0)
                continue;
            top = p.area[i];
            best = i;
        }
    }
    return best;
}
/** The coarse mouth's river found again: so near in REGION's samples, so near in COUNTRY's; with so much of its water at the least. */
const ROUND = [0, 14, 26];
const AGAIN = 0.35;
/** How far round the mouth the finest land is asked for (radians): the other rivers that end by it are taken in. */
const BY = 0.02;
/** The pieces mouth `k` is worked out from that are not kept yet (none: it can be made), coarse ones first. The mouth as the last fineness has it, into `end` (null: its river is not found again). */
function fanNeeds(land, k, end) {
    const { world, kept } = land;
    if (world === null || world.mouths === null)
        return [];
    const c = world.mouths[k * exports.EACH];
    let q = [world.at[c * 3], world.at[c * 3 + 1], world.at[c * 3 + 2]];
    if (end !== undefined)
        end.is = null;
    for (let l = 1; l <= ball_1.FINEST; l += 1) {
        const name = (0, ball_1.pieceAt)(l, q[0], q[1], q[2]);
        const lacks = [...(0, pieces_1.parentsOf)(name), name].filter((n) => !kept.has(n));
        if (lacks.length > 0)
            return lacks;
        const p = kept.get(name);
        const i = endNear(p, q, ROUND[l], world.area[c] * AGAIN);
        if (i < 0)
            return [];
        q = sampleOf(name, i % ball_1.KEEPS, Math.floor(i / ball_1.KEEPS));
        if (l === ball_1.FINEST && end !== undefined)
            end.is = { p, i, q };
    }
    const round = namesBy(q);
    const lacks = new Set();
    for (const name of [...round].sort((a, b) => a - b)) {
        if (kept.has(name))
            continue;
        for (const p of (0, pieces_1.parentsOf)(name))
            if (!kept.has(p))
                lacks.add(p);
        lacks.add(name);
    }
    return [...lacks].sort((a, b) => (0, ball_1.whereIs)(a).l - (0, ball_1.whereIs)(b).l || a - b);
}
/** Two ways over the ground at a place. */
function sideOf(q) {
    const flat = q[1] > 0.9 || q[1] < -0.9;
    const [a, b, c] = flat ? [1, 0, 0] : [0, 1, 0];
    const e = [b * q[2] - c * q[1], c * q[0] - a * q[2], a * q[1] - b * q[0]];
    const l = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]);
    const u = e.map((v) => v / l);
    return [u, [q[1] * u[2] - q[2] * u[1], q[2] * u[0] - q[0] * u[2], q[0] * u[1] - q[1] * u[0]]];
}
/* ------------------------------------------------------------------ one mouth */
/** How far up its river it is followed (samples of the finest land), and how far up from its end a bay may lie that the new land fills. */
const UP = 90;
const BAY = 50;
/** So much of its bed goes with the arms, so that they are one line with it. */
const TRUNK = 30;
/** The square's middle lies so far out from the mouth (radians). */
const OUT_BY = 0.02;
/** Soil at a mouth that just wins, and at the most (samples of new land). */
const LEAST = 900;
const SOIL_MOST = 4200;
/** How much more it costs to fill deep water: twice at this depth. Low land costs so much, and none higher than LOW is built on. */
const DEEP = 0.05;
const LOW = 0.012;
const OVER_LAND = 4;
/** Arms at the most and at the least, and how far apart their ends lie (samples; nearer where so few would do). */
const ARMS = 9;
const ARMS_LEAST = 4;
const ENDS_APART = [13, 11, 9.5];
/** An arm's half width at the least (samples): it is as wide as its share of the river, and never wider than that. */
const THIN = 0.6;
/** Crumbs of land and water under so many samples go. */
const CRUMB = 24;
/** The new land lies on the old for so many samples: the grown land's shore isn't the world's to the last hair. */
const OVERLAP = 5;
/** A part of it is broad from so many samples to its edge. */
const CORE_FROM = 4;
/** Its arms carry their banks out so far before them (samples), so broad: the lobes of its edge. */
const BEFORE = 10;
const BANKS = 3.2;
const HAIR = 0.3;
const SLOPE = new Float64Array(3);
/** Open sea is a water of so many samples in the square, on whichever side of the new land. */
const OPEN = 1200;
/** Of the 169 places about an arm's end so many at the least are open sea. */
const ROOM = 50;
/** Turned aside by so much, one way and the other (cosine and sine). */
const ASIDE = [[1, 0], [0.8776, 0.4794], [0.8776, -0.4794], [0.5403, 0.8415], [0.5403, -0.8415]];
/** Less new land than this (samples) is no delta; nor one of which so little lies three samples from any edge. */
const NONE_UNDER = 650;
const WHOLE = 0.42;
/** Places by what they cost, the cheapest first, of two alike the lower number. */
function makeHeap() {
    const cost = [];
    const who = [];
    const less = (a, b) => cost[a] < cost[b] || (cost[a] === cost[b] && who[a] < who[b]);
    const swap = (a, b) => {
        [cost[a], cost[b]] = [cost[b], cost[a]];
        [who[a], who[b]] = [who[b], who[a]];
    };
    const heap = {
        at: 0,
        size: () => cost.length,
        push(v, i) {
            let k = cost.push(v) - 1;
            who.push(i);
            while (k > 0 && less(k, (k - 1) >> 1)) {
                swap(k, (k - 1) >> 1);
                k = (k - 1) >> 1;
            }
        },
        pop() {
            heap.at = cost[0];
            const top = who[0];
            const [v, i] = [cost.pop(), who.pop()];
            if (cost.length > 0) {
                cost[0] = v;
                who[0] = i;
                for (let k = 0;;) {
                    let m = 2 * k + 1;
                    if (m >= cost.length)
                        break;
                    if (m + 1 < cost.length && less(m + 1, m))
                        m += 1;
                    if (!less(m, k))
                        break;
                    swap(m, k);
                    k = m;
                }
            }
            return top;
        },
    };
    return heap;
}
/** From `from` over every place that may be: which came from which (-1), in what order. `stop` ends it. */
function* spread(from, cost, may, stop) {
    const rec = new Int32Array(deltas_1.ACROSS * deltas_1.ACROSS).fill(-1);
    const done = new Uint8Array(deltas_1.ACROSS * deltas_1.ACROSS);
    const least = new Float64Array(deltas_1.ACROSS * deltas_1.ACROSS).fill(Infinity);
    const order = [];
    const heap = makeHeap();
    for (const i of from) {
        least[i] = 0;
        heap.push(0, i);
    }
    while (heap.size() > 0) {
        const i = heap.pop();
        if (done[i] === 1)
            continue;
        const v = heap.at;
        done[i] = 1;
        order.push(i);
        if ((order.length & 1023) === 0)
            yield;
        if (stop(i))
            break;
        const x = i % deltas_1.ACROSS;
        const y = (i - x) / deltas_1.ACROSS;
        for (let d = 0; d < 8; d += 1) {
            const [a, b] = [x + grid_1.DX[d], y + grid_1.DY[d]];
            if (a < 4 || b < 4 || a >= deltas_1.ACROSS - 4 || b >= deltas_1.ACROSS - 4)
                continue;
            const j = b * deltas_1.ACROSS + a;
            if (done[j] === 1 || !may(j))
                continue;
            const w = v + cost(j, i) * grid_1.DD[d];
            if (w >= least[j])
                continue;
            least[j] = w;
            rec[j] = i;
            heap.push(w, j);
        }
    }
    return { rec, order, done };
}
/** How far each sample is from the nearest that is `is` (samples, up to `most`): along the rows, then down the columns. */
function awayFrom(is, most) {
    const row = new Float32Array(deltas_1.ACROSS * deltas_1.ACROSS);
    for (let y = 0; y < deltas_1.ACROSS; y += 1) {
        let d = most;
        for (let x = 0; x < deltas_1.ACROSS; x += 1) {
            d = is(y * deltas_1.ACROSS + x) ? 0 : Math.min(most, d + 1);
            row[y * deltas_1.ACROSS + x] = d;
        }
        d = most;
        for (let x = deltas_1.ACROSS - 1; x >= 0; x -= 1) {
            d = is(y * deltas_1.ACROSS + x) ? 0 : Math.min(most, d + 1);
            if (d < row[y * deltas_1.ACROSS + x])
                row[y * deltas_1.ACROSS + x] = d;
        }
    }
    const out = new Float32Array(deltas_1.ACROSS * deltas_1.ACROSS);
    for (let y = 0; y < deltas_1.ACROSS; y += 1)
        for (let x = 0; x < deltas_1.ACROSS; x += 1) {
            const v0 = row[y * deltas_1.ACROSS + x];
            let best = v0 * v0;
            // (Outward from its own row, and no farther than what is found.)
            for (let r = 1; r * r < best; r += 1) {
                if (y >= r)
                    best = Math.min(best, row[(y - r) * deltas_1.ACROSS + x] * row[(y - r) * deltas_1.ACROSS + x] + r * r);
                if (y + r < deltas_1.ACROSS)
                    best = Math.min(best, row[(y + r) * deltas_1.ACROSS + x] * row[(y + r) * deltas_1.ACROSS + x] + r * r);
            }
            out[y * deltas_1.ACROSS + x] = Math.sqrt(best);
        }
    return out;
}
const STACK = { is: new Int32Array(0) };
/** The connected parts of what `is` (side by side, or `corners` too): which each sample is in (-1: none), and how many samples each has. */
function partsOf(is, corners = false, side = deltas_1.ACROSS, first = 0, last = side * side) {
    // (-2: it is, and is in no part yet.)
    const of = new Int32Array(side * side).fill(-1);
    for (let c = first; c < last; c += 1)
        if (is(c))
            of[c] = -2;
    const many = [];
    const steps = [1, side + 1, side, side - 1, -1, -side - 1, -side, 1 - side];
    const by = corners ? 1 : 2;
    if (STACK.is.length < side * side)
        STACK.is = new Int32Array(side * side);
    const list = STACK.is;
    for (let c = first; c < last; c += 1) {
        if (of[c] !== -2)
            continue;
        const n = many.length;
        let count = 0;
        let top = 1;
        list[0] = c;
        of[c] = n;
        while (top > 0) {
            top -= 1;
            const i = list[top];
            count += 1;
            const x = i % side;
            const rim = x === 0 || x === side - 1;
            for (let d = 0; d < 8; d += by) {
                const j = i + steps[d];
                if (j < 0 || j >= side * side || of[j] !== -2 || (rim && (x + grid_1.DX[d] < 0 || x + grid_1.DX[d] >= side)))
                    continue;
                of[j] = n;
                list[top] = j;
                top += 1;
            }
        }
        many.push(count);
    }
    return { of, many };
}
/** How far inside a river a place of a piece is (its LINES), read between its samples. */
function lineAt(p, x, y) {
    const i = Math.floor(x);
    const j = Math.floor(y);
    if (i < 0 || j < 0 || i >= ball_1.KEEPS - 1 || j >= ball_1.KEEPS - 1)
        return -999;
    const [s, t, k] = [x - i, y - j, j * ball_1.KEEPS + i];
    return (p.line[k] * (1 - s) + p.line[k + 1] * s) * (1 - t) + (p.line[k + ball_1.KEEPS] * (1 - s) + p.line[k + ball_1.KEEPS + 1] * s) * t;
}
/** The river from its end up, as it is drawn: places on the ball and half its width (radians), its end first; how many of them lie below the mouth is in `below`. */
function riverUp(land, end) {
    const { p } = end;
    const run = [end.i];
    for (let i = end.i; run.length < UP;) {
        let best = -1;
        const x = i % ball_1.KEEPS;
        const y = Math.floor(i / ball_1.KEEPS);
        if (x < 2 || y < 2 || x > ball_1.KEEPS - 3 || y > ball_1.KEEPS - 3)
            break;
        for (let d = 0; d < 8; d += 1) {
            const j = i + grid_1.DX[d] + grid_1.DY[d] * ball_1.KEEPS;
            if (p.rec[j] === ((d + 4) & 7) && (best < 0 || p.area[j] > p.area[best]))
                best = j;
        }
        if (best < 0)
            break;
        run.push(best);
        i = best;
    }
    // The mouth: the farthest up from which on it is hardly more than bays.
    let below = 0;
    let wet = 0;
    for (let k = 1; k < Math.min(run.length, BAY); k += 1) {
        if (p.h[run[k - 1]] <= 0)
            wet += 1;
        if (p.h[run[k]] > 0 && p.h[run[k - 1]] <= 0 && (wet >= 0.4 * k || k <= 8))
            below = k;
    }
    // Its line is eased and bent aside from the water's own way: the middle of what is drawn, found by it, in whichever piece has the say there.
    const round = namesBy(end.q);
    const line = [];
    for (const i of run.slice(0, below + TRUNK + 4)) {
        const [x0, y0] = [i % ball_1.KEEPS, Math.floor(i / ball_1.KEEPS)];
        const own = sampleOf(p.name, x0, y0);
        const name = (0, ball_1.pieceAt)(ball_1.FINEST, own[0], own[1], own[2]);
        const has = round.has(name) ? land.kept.get(name) : undefined;
        if (has === undefined)
            break;
        within(name, own);
        const [u, v] = [AT[0], AT[1]];
        let [x, y, top] = [u, v, -999];
        for (let b = -8; b <= 8; b += 1)
            for (let a = -8; a <= 8; a += 1) {
                const t = lineAt(has, u + a / 2, v + b / 2) / pieces_1.LINES - 0.12 * Math.sqrt(a * a + b * b);
                if (t > top)
                    [x, y, top] = [u + a / 2, v + b / 2, t];
            }
        line.push({ q: sampleOf(name, x, y), half: (has.broad[Math.floor(y + 0.5) * ball_1.KEEPS + Math.floor(x + 0.5)] / pieces_1.BROADS) * WIDE_AS });
    }
    if (line.length === 0)
        line.push({ q: end.q, half: 0 });
    const eased = line.map((_, k) => {
        const r = Math.min(3, k, line.length - 1 - k);
        const q = [0, 0, 0];
        let half = 0;
        for (let m = k - r; m <= k + r; m += 1) {
            for (let c = 0; c < 3; c += 1)
                q[c] += line[m].q[c];
            half += line[m].half;
        }
        const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]);
        return { q: q.map((c) => c / l), half: half / (2 * r + 1) };
    });
    return { line: eased, below: Math.min(below, eased.length - 1) };
}
/** The places in the lines from `first` on, an arm and its two banks: thinner than this (samples to either side) it would have gaps on this net. */
const WETS = 1.7;
function wetten(wet, arms, first) {
    for (let m = first; m < arms.length; m += deltas_1.LINE) {
        const r = Math.max(WETS, arms[m + 2], arms[m + 5]) + 1;
        for (let y = Math.max(0, Math.floor(Math.min(arms[m + 1], arms[m + 4]) - r)); y <= Math.min(deltas_1.ACROSS - 1, Math.max(arms[m + 1], arms[m + 4]) + r); y += 1)
            for (let x = Math.max(0, Math.floor(Math.min(arms[m], arms[m + 3]) - r)); x <= Math.min(deltas_1.ACROSS - 1, Math.max(arms[m], arms[m + 3]) + r); x += 1) {
                const [lx, ly] = [arms[m + 3] - arms[m], arms[m + 4] - arms[m + 1]];
                const t = (0, grid_1.clamp)(((x - arms[m]) * lx + (y - arms[m + 1]) * ly) / (lx * lx + ly * ly || 1e-9), 0, 1);
                const [ex, ey] = [x - arms[m] - lx * t, y - arms[m + 1] - ly * t];
                const wide = Math.max(WETS, arms[m + 2] + (arms[m + 5] - arms[m + 2]) * t);
                if (ex * ex + ey * ey < wide * wide)
                    wet[y * deltas_1.ACROSS + x] = 1;
            }
    }
}
/** The finest pieces round a mouth (`fanNeeds` had them grown), the lower names first. */
function byMouth(land, q) {
    return [...namesBy(q)].sort((a, b) => a - b).map((n) => land.kept.get(n)).filter((p) => p !== undefined);
}
function namesBy(q) {
    const round = new Set();
    const e = sideOf(q);
    for (let b = -1; b <= 1; b += 1)
        for (let a = -1; a <= 1; a += 1) {
            const r = q.map((v, m) => v + BY * (a * e[0][m] + b * e[1][m]));
            const n = (0, ball_1.whoAt)(ball_1.FINEST, r[0], r[1], r[2]);
            for (let m = 0; m < n; m += 1)
                round.add(ball_1.WHO.name[m]);
        }
    return round;
}
/** Why the last mouth has no delta (for the bench). */
exports.TOLD = { why: '' };
const none = (why) => {
    exports.TOLD.why = why;
    return null;
};
/** What a sample of `broad` is of ground, as the picture draws it (`ground.ts` PER). */
const WIDE_AS = 0.45 * ball_1.SIZE[ball_1.FINEST];
/** A mouth worked out; null where no delta stands after all. The pieces it needs are grown on the way if they are not kept. */
function* fanSteps(land, k) {
    const { w } = land;
    const found = { is: null };
    for (let lacks = fanNeeds(land, k, found); lacks.length > 0; lacks = fanNeeds(land, k, found))
        yield* (0, pieces_1.pieceSteps)(land, lacks[0]);
    yield;
    const end = found.is;
    if (end === null || land.world === null || land.world.mouths === null)
        return none('its river is not found again');
    const wins = land.world.mouths[k * exports.EACH + 2];
    const river = riverUp(land, end);
    const mouth = river.line[river.below].q;
    /* 1. the square, a little out to sea */
    const [e0, n0] = sideOf(mouth);
    let sx = 0;
    let sy = 0;
    for (const r of [0.02, 0.035, 0.05])
        for (let d = 0; d < 16; d += 1) {
            const [a, b] = WAYS[d];
            const q = mouth.map((v, m) => v + r * (a * e0[m] + b * n0[m]));
            const l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2]);
            const v = (0, planet_1.sampleBare)(w, q[0] / l, q[1] / l, q[2] / l, 0.004, false) <= 0 ? 1 : -0.3;
            sx += a * v;
            sy += b * v;
        }
    const sl = Math.sqrt(sx * sx + sy * sy) || 1;
    const mid = mouth.map((v, m) => v + (OUT_BY * (sx * e0[m] + sy * n0[m])) / sl);
    const ml = Math.sqrt(mid[0] * mid[0] + mid[1] * mid[1] + mid[2] * mid[2]);
    const at = Float64Array.from([mid[0] / ml, mid[1] / ml, mid[2] / ml, 0, 0, 0, 0, 0, 0]);
    const [e, n] = sideOf([at[0], at[1], at[2]]);
    at.set(e, 3);
    at.set(n, 6);
    const inIt = (q) => {
        const out = q[0] * at[0] + q[1] * at[1] + q[2] * at[2];
        return [((q[0] * at[3] + q[1] * at[4] + q[2] * at[5]) / out + deltas_1.HALF) * deltas_1.PER_RADIAN - 0.5, ((q[0] * at[6] + q[1] * at[7] + q[2] * at[8]) / out + deltas_1.HALF) * deltas_1.PER_RADIAN - 0.5];
    };
    const on = (x, y) => {
        const [u, v] = [(x + 0.5) / deltas_1.PER_RADIAN - deltas_1.HALF, (y + 0.5) / deltas_1.PER_RADIAN - deltas_1.HALF];
        const l = Math.sqrt(1 + u * u + v * v);
        for (let m = 0; m < 3; m += 1)
            P[m] = (at[m] + u * at[3 + m] + v * at[6 + m]) / l;
    };
    // (The world's own heights, asked for at every second sample.)
    const N2 = deltas_1.ACROSS / 2 + 1;
    const half = new Float32Array(N2 * N2);
    const bend = new Float32Array(N2 * N2);
    for (let y = 0; y < N2; y += 1) {
        for (let x = 0; x < N2; x += 1) {
            on(x * 2, y * 2);
            half[y * N2 + x] = (0, planet_1.sampleBare)(w, P[0], P[1], P[2], 1 / deltas_1.PER_RADIAN, false);
            if ((x & 1) === 1 || (y & 1) === 1)
                continue;
            const f = deltas_1.PER_RADIAN / 17;
            bend[y * N2 + x] = (0, noise_1.snoise)(w.warpNoise, P[0] * f + 3.3, P[1] * f - 7.1, P[2] * f + 1.7) + 0.5 * (0, noise_1.snoise)(w.warpNoise, P[0] * 2.2 * f - 5.3, P[1] * 2.2 * f + 2.9, P[2] * 2.2 * f);
        }
        if ((y & 7) === 7)
            yield;
    }
    // (How the soil spreads and the arms wind goes by a slow noise: asked for at every fourth, and between them the mean of the nearest.)
    for (let y = 0; y < N2; y += 2)
        for (let x = 1; x < N2; x += 2)
            bend[y * N2 + x] = (bend[y * N2 + x - 1] + bend[y * N2 + x + 1]) / 2;
    for (let y = 1; y < N2; y += 2)
        for (let x = 0; x < N2; x += 1)
            bend[y * N2 + x] = (bend[(y - 1) * N2 + x] + bend[(y + 1) * N2 + x]) / 2;
    const h = new Float32Array(deltas_1.ACROSS * deltas_1.ACROSS);
    const soft = new Float32Array(deltas_1.ACROSS * deltas_1.ACROSS);
    for (let y = 0; y < deltas_1.ACROSS; y += 1)
        for (let x = 0; x < deltas_1.ACROSS; x += 1) {
            const [i, j, s, t] = [x >> 1, y >> 1, (x & 1) / 2, (y & 1) / 2];
            const c = j * N2 + i;
            h[y * deltas_1.ACROSS + x] = (half[c] * (1 - s) + half[c + 1] * s) * (1 - t) + (half[c + N2] * (1 - s) + half[c + N2 + 1] * s) * t;
            soft[y * deltas_1.ACROSS + x] = (bend[c] * (1 - s) + bend[c + 1] * s) * (1 - t) + (bend[c + N2] * (1 - s) + bend[c + N2 + 1] * s) * t;
        }
    yield;
    /* 2. the soil */
    const [mx, my] = inIt(mouth);
    const from = Math.floor(my + 0.5) * deltas_1.ACROSS + Math.floor(mx + 0.5);
    // (Seaward: to the middle of the water about.)
    sx = 0;
    sy = 0;
    for (let y = 0; y < deltas_1.ACROSS; y += 3)
        for (let x = 0; x < deltas_1.ACROSS; x += 3) {
            const d = Math.sqrt((x - mx) * (x - mx) + (y - my) * (y - my));
            if (d > 70 || h[y * deltas_1.ACROSS + x] > 0)
                continue;
            sx += (x - mx) / (d + 4);
            sy += (y - my) / (d + 4);
        }
    const l2 = Math.sqrt(sx * sx + sy * sy) || 1;
    const [ax, ay] = [sx / l2, sy / l2];
    const near = (j) => {
        const x = (j % deltas_1.ACROSS) - mx;
        const y = Math.floor(j / deltas_1.ACROSS) - my;
        return Math.sqrt(x * x + y * y);
    };
    // The open sea: the greatest water about.
    yield;
    const waters = partsOf((i) => h[i] <= 0);
    let ocean = -1;
    for (let m = 0; m < waters.many.length; m += 1)
        if (ocean < 0 || waters.many[m] > waters.many[ocean])
            ocean = m;
    if (ocean < 0 || waters.many[ocean] < 3000)
        return none('no room');
    // (The way from the mouth to where its river truly ends is open, whatever stands there.)
    const bay = new Uint8Array(deltas_1.ACROSS * deltas_1.ACROSS);
    for (let m = 0; m <= river.below; m += 1) {
        const [x, y] = inIt(river.line[m].q);
        for (let b = -3; b <= 3; b += 1)
            for (let a = -3; a <= 3; a += 1)
                bay[Math.floor(y + b + 0.5) * deltas_1.ACROSS + Math.floor(x + a + 0.5)] = 1;
    }
    const size = Math.floor((0, grid_1.clamp)(LEAST * Math.sqrt(wins / WINS), LEAST, SOIL_MOST));
    let laid = 0;
    const soil = yield* spread([from], (j) => {
        const d = near(j) + 1e-6;
        const ahead = (((j % deltas_1.ACROSS) - mx) * ax + (Math.floor(j / deltas_1.ACROSS) - my) * ay) / d;
        return (h[j] <= 0 ? 1 - h[j] / DEEP : OVER_LAND) * (1.75 - 0.95 * ahead) * (1 + 0.6 * (0, grid_1.clamp)(soft[j], -1, 1));
    }, (j) => h[j] <= LOW || bay[j] === 1 || near(j) < 4, (j) => {
        if (h[j] <= 0)
            laid += 1;
        return laid >= size;
    });
    yield;
    /** 1: new land, 2: old land it lies on. */
    const is = new Uint8Array(deltas_1.ACROSS * deltas_1.ACROSS);
    for (const j of soil.order)
        is[j] = h[j] <= 0 ? 1 : 2;
    // Its edge is smoothed (a place goes with most of those about it), what it shut in is filled, and what hangs on it by nothing falls away.
    for (let pass = 0; pass < 2; pass += 1) {
        const was = is.slice();
        for (let y = 4; y < deltas_1.ACROSS - 4; y += 1)
            for (let x = 4; x < deltas_1.ACROSS - 4; x += 1) {
                const c = y * deltas_1.ACROSS + x;
                if (h[c] > 0)
                    continue;
                let sum = 0;
                let own = 0;
                for (let b = -2; b <= 2; b += 1)
                    for (let a = -2; a <= 2; a += 1) {
                        if (was[c + b * deltas_1.ACROSS + a] > 0)
                            own += 1;
                        if (was[c + b * deltas_1.ACROSS + a] > 0 || h[c + b * deltas_1.ACROSS + a] > 0)
                            sum += 1;
                    }
                is[c] = sum > 12 && (was[c] > 0 || (sum > 14 && own > 6)) ? 1 : 0;
            }
    }
    const tidy = () => {
        const by = awayFrom((i) => is[i] === 1, 4);
        const sea = partsOf((i) => is[i] === 0 && h[i] <= 0);
        const shut = new Uint8Array(sea.many.length);
        for (let i = 0; i < deltas_1.ACROSS * deltas_1.ACROSS; i += 1)
            if (sea.of[i] >= 0 && by[i] < 2)
                shut[sea.of[i]] = 1;
        let great = 0;
        for (let m = 1; m < sea.many.length; m += 1)
            if (sea.many[m] > sea.many[great])
                great = m;
        for (let i = 0; i < deltas_1.ACROSS * deltas_1.ACROSS; i += 1)
            if (sea.of[i] >= 0 && sea.of[i] !== great && sea.many[sea.of[i]] < 500 && shut[sea.of[i]] === 1)
                is[i] = 1;
    };
    // (No strip of it along a shore: only what lies within reach of a broad part.)
    const inner = awayFrom((i) => is[i] === 0, 6);
    const core = awayFrom((i) => inner[i] >= CORE_FROM, 6);
    for (let i = 0; i < deltas_1.ACROSS * deltas_1.ACROSS; i += 1)
        if (is[i] > 0 && core[i] > CORE_FROM + 0.6)
            is[i] = 0;
    yield;
    const parts = partsOf((i) => is[i] > 0, true);
    let main = 0;
    for (let m = 1; m < parts.many.length; m += 1)
        if (parts.many[m] > parts.many[main])
            main = m;
    for (let i = 0; i < deltas_1.ACROSS * deltas_1.ACROSS; i += 1)
        if (parts.of[i] !== main)
            is[i] = 0;
    yield;
    tidy();
    yield;
    const old = awayFrom((i) => is[i] === 1, OVERLAP + 1);
    for (let i = 0; i < deltas_1.ACROSS * deltas_1.ACROSS; i += 1)
        if (h[i] > 0 && old[i] <= OVERLAP)
            is[i] = 2;
    yield;
    /* 3. its arms */
    const way = yield* spread([from], (j) => (is[j] === 2 && bay[j] === 0 && near(j) > 6 ? 5 : 1) + 1.1 * (0.5 + 0.5 * (0, grid_1.clamp)(soft[j], -1, 1)), (j) => is[j] > 0 || bay[j] === 1, () => false);
    yield;
    const edge = [];
    const firstSea = partsOf((i) => is[i] === 0 && h[i] <= 0);
    const isOpen = (j) => firstSea.of[j] >= 0 && firstSea.many[firstSea.of[j]] >= OPEN;
    for (let c = 0; c < deltas_1.ACROSS * deltas_1.ACROSS; c += 1) {
        if (is[c] !== 1 || way.done[c] === 0 || near(c) < 12 || c % deltas_1.ACROSS < 10 || c % deltas_1.ACROSS > deltas_1.ACROSS - 11 || c < 10 * deltas_1.ACROSS || c > deltas_1.ACROSS * (deltas_1.ACROSS - 10))
            continue;
        let by = false;
        for (let d = 0; d < 8; d += 1) {
            const j = c + grid_1.DX[d] + grid_1.DY[d] * deltas_1.ACROSS;
            if (isOpen(j))
                by = true;
        }
        if (!by)
            continue;
        // (With room before it: an end in a corner of a bay reaches no open sea.)
        let room = 0;
        for (let b = -6; b <= 6; b += 1)
            for (let a = -6; a <= 6; a += 1)
                if (isOpen(c + b * deltas_1.ACROSS + a))
                    room += 1;
        if (room >= ROOM)
            edge.push(c);
    }
    edge.sort((a, b) => near(b) - near(a) || a - b);
    let ends = [];
    for (const apart of ENDS_APART) {
        ends = [];
        for (const j of edge) {
            if (ends.length >= ARMS)
                break;
            if (ends.every((i) => sq((j % deltas_1.ACROSS) - (i % deltas_1.ACROSS)) + sq(Math.floor(j / deltas_1.ACROSS) - Math.floor(i / deltas_1.ACROSS)) > apart * apart))
                ends.push(j);
        }
        if (ends.length > ARMS_LEAST)
            break;
    }
    if (ends.length < ARMS_LEAST)
        return none(`${ends.length} ends of ${edge.length} places on its edge`);
    const nodes = [];
    // (The river's own bed above the mouth, from far up down to it.)
    const top = Math.min(river.line.length - 1, river.below + TRUNK);
    for (let m = top; m >= river.below; m -= 1) {
        const [x, y] = inIt(river.line[m].q);
        nodes.push({ x, y, wide: Math.max(0.5, river.line[m].half * deltas_1.PER_RADIAN), to: nodes.length - 1, ends: 0, held: true });
    }
    const trunk = nodes.length - 1;
    const mine = new Map([[from, trunk]]);
    const tips = [];
    for (const j of ends) {
        const path = [];
        let i = j;
        for (; i >= 0 && !mine.has(i); i = way.rec[i])
            path.push(i);
        if (i < 0)
            continue;
        let last = mine.get(i);
        for (let m = path.length - 1; m >= 0; m -= 1) {
            nodes.push({ x: path[m] % deltas_1.ACROSS, y: Math.floor(path[m] / deltas_1.ACROSS), wide: 0, to: last, ends: 0, held: false });
            last = nodes.length - 1;
            mine.set(path[m], last);
        }
        tips.push(last);
    }
    const broad = Math.max(THIN, nodes[trunk].wide);
    /** Each stretch as wide as the ends it feeds; what feeds none is no arm. */
    const widen = (to) => {
        for (const a of nodes)
            a.ends = 0;
        for (const t of to)
            for (let m = t; m >= 0; m = nodes[m].to)
                nodes[m].ends += 1;
        for (let m = trunk + 1; m < nodes.length; m += 1)
            nodes[m].wide = Math.max(THIN, broad * Math.sqrt(nodes[m].ends / to.length));
    };
    widen(tips);
    for (let pass = 0; pass < 14; pass += 1) {
        const [x, y, many] = [new Float64Array(nodes.length), new Float64Array(nodes.length), new Int32Array(nodes.length)];
        for (const a of nodes)
            if (a.to >= 0) {
                x[a.to] += a.x;
                y[a.to] += a.y;
                many[a.to] += 1;
            }
        const to = nodes.map((a, m) => (a.held || many[m] === 0 ? [a.x, a.y] : [a.x * 0.5 + nodes[a.to].x * 0.25 + (0.25 * x[m]) / many[m], a.y * 0.5 + nodes[a.to].y * 0.25 + (0.25 * y[m]) / many[m]]));
        for (const [m, a] of nodes.entries())
            [a.x, a.y] = to[m];
    }
    // Each runs on into open water, between banks of its own.
    const was = is.slice();
    const out = [];
    for (const t of tips) {
        let b = t;
        for (let m = 0; m < 5 && nodes[b].to > trunk; m += 1)
            b = nodes[b].to;
        const [dx, dy] = [nodes[t].x - nodes[b].x, nodes[t].y - nodes[b].y];
        const l0 = Math.sqrt(dx * dx + dy * dy) || 1;
        // (As far as the way is clear: past its banks there must be open water still.)
        let long = 0;
        let [ex2, ey2] = [dx / l0, dy / l0];
        const wide = nodes[t].wide;
        const clear = (r, ax2, ay2) => {
            const [x, y] = [nodes[t].x + ax2 * r, nodes[t].y + ay2 * r];
            for (let b2 = -4; b2 <= 4; b2 += 1)
                for (let a2 = -4; a2 <= 4; a2 += 1) {
                    const [u, v] = [Math.floor(x + a2 + 0.5), Math.floor(y + b2 + 0.5)];
                    if (u < 4 || v < 4 || u >= deltas_1.ACROSS - 4 || v >= deltas_1.ACROSS - 4 || h[v * deltas_1.ACROSS + u] > 0 || was[v * deltas_1.ACROSS + u] > 0)
                        return false;
                }
            return true;
        };
        // (Straight on, or turned aside a little where the old shore lies before it.)
        for (const [c, s] of ASIDE) {
            const [a2, b2] = [(dx * c - dy * s) / l0, (dx * s + dy * c) / l0];
            let far = BEFORE;
            while (far > 5 && !(clear(far, a2, b2) && clear(far + 3, a2, b2)))
                far -= 1;
            if (far <= long)
                continue;
            [long, ex2, ey2] = [far, a2, b2];
            if (long === BEFORE)
                break;
        }
        for (let r = 0; r <= long - 6; r += 1) {
            const [x, y] = [nodes[t].x + ex2 * r, nodes[t].y + ey2 * r];
            const reach = wide + BANKS - (1.4 * r) / BEFORE;
            for (let b2 = -7; b2 <= 7; b2 += 1)
                for (let a2 = -7; a2 <= 7; a2 += 1) {
                    const c = Math.floor(y + b2 + 0.5) * deltas_1.ACROSS + Math.floor(x + a2 + 0.5);
                    const [ex, ey] = [(c % deltas_1.ACROSS) - x, Math.floor(c / deltas_1.ACROSS) - y];
                    if (ex * ex + ey * ey < reach * reach && h[c] <= 0)
                        is[c] = 1;
                }
        }
        nodes.push({ x: nodes[t].x + ex2 * long, y: nodes[t].y + ey2 * long, wide, to: t, ends: 1, held: true });
        out.push(nodes.length - 1);
    }
    // (One whose end lies in no open sea after all is none.)
    const seas = partsOf((i) => is[i] === 0 && h[i] <= 0);
    const stillOpen = (i) => seas.of[i] >= 0 && seas.many[seas.of[i]] >= OPEN;
    const live = out.filter((t) => {
        for (let b = -1; b <= 1; b += 1)
            for (let a = -1; a <= 1; a += 1)
                if (stillOpen(Math.floor(nodes[t].y + b + 0.5) * deltas_1.ACROSS + Math.floor(nodes[t].x + a + 0.5)))
                    return true;
        return false;
    });
    if (live.length < ARMS_LEAST)
        return none(`${live.length} of ${out.length} ends in the open sea`);
    widen(live);
    yield;
    /* 4. the arms as lines, and by which square each is */
    // (Its main way: from the river to that open sea which it has the shortest way to. It is drawn from as far off as the river is.)
    const long = new Float64Array(nodes.length);
    for (let m = 1; m < nodes.length; m += 1)
        if (nodes[m].to >= 0)
            long[m] = long[nodes[m].to] + Math.sqrt(sq(nodes[m].x - nodes[nodes[m].to].x) + sq(nodes[m].y - nodes[nodes[m].to].y));
    const seenFrom = new Float64Array(nodes.length).fill(deltas_1.ARMS_FROM);
    /** The way from node `m` down to the sea nearest it, drawn from samples `wide` apart. */
    const mainWay = (m, wide) => {
        let best = -1;
        for (const t of live) {
            let j = t;
            while (j > m)
                j = nodes[j].to;
            if (j === m && (best < 0 || long[t] < long[best]))
                best = t;
        }
        for (let j = best; j >= 0 && (j > m || m <= trunk); j = nodes[j].to)
            if (seenFrom[j] < wide)
                seenFrom[j] = wide;
    };
    mainWay(trunk, ground_1.GREAT_FROM * Math.sqrt(Math.max(1, land.world.area[land.world.mouths?.[k * exports.EACH] ?? 0] / ground_1.GREAT)));
    const lines = [];
    const lineOf = new Int32Array(nodes.length).fill(-1);
    for (const [m, a] of nodes.entries()) {
        if (a.to < 0 || a.ends === 0)
            continue;
        const b = nodes[a.to];
        lineOf[m] = lines.length;
        lines.push(b.x, b.y, b.wide, a.x, a.y, a.wide, seenFrom[m]);
    }
    const wet = new Uint8Array(deltas_1.ACROSS * deltas_1.ACROSS);
    wetten(wet, lines, 0);
    // Other rivers that ended where the new land lies now run on over it, to the nearest arm or to the sea.
    yield;
    const wetBy = awayFrom((i) => wet[i] === 1, 5);
    const begin = [];
    for (const p of byMouth(land, end.q))
        for (let j = 2; j < ball_1.KEEPS - 2; j += 1)
            for (let i2 = 2; i2 < ball_1.KEEPS - 2; i2 += 1) {
                const c = j * ball_1.KEEPS + i2;
                const d = p.rec[c];
                if (p.h[c] <= 0 || d > 7 || p.line[c] <= -pieces_1.LINES || p.broad[c] === 0 || p.h[c + grid_1.DX[d] + grid_1.DY[d] * ball_1.KEEPS] > 0)
                    continue;
                const [x, y] = inIt(sampleOf(p.name, i2, j));
                const o = Math.floor(y + 0.5) * deltas_1.ACROSS + Math.floor(x + 0.5);
                if (x < 8 || y < 8 || x > deltas_1.ACROSS - 9 || y > deltas_1.ACROSS - 9 || near(o) < 5 || wetBy[o] < 4)
                    continue;
                const [u, v] = inIt(sampleOf(p.name, i2 + grid_1.DX[d], j + grid_1.DY[d]));
                let covered = false;
                for (let b2 = -1; b2 <= 1; b2 += 1)
                    for (let a2 = -1; a2 <= 1; a2 += 1)
                        if (is[Math.floor(v + b2 + 0.5) * deltas_1.ACROSS + Math.floor(u + a2 + 0.5)] === 1)
                            covered = true;
                if (!covered || begin.some((g) => sq(g.x - x) + sq(g.y - y) < 36))
                    continue;
                begin.push({ x, y, dx: u - x, dy: v - y, wide: Math.max(0.8, (p.broad[c] / pieces_1.BROADS) * WIDE_AS * deltas_1.PER_RADIAN), from: p.great[c] > -pieces_1.LINES ? ask_1.RIVERS_FROM[1] : deltas_1.ARMS_FROM });
            }
    yield;
    if (begin.length > 0) {
        const goal = [];
        for (let i = 0; i < deltas_1.ACROSS * deltas_1.ACROSS; i += 1)
            if (wet[i] === 1 || stillOpen(i))
                goal.push(i);
        const run = yield* spread(goal, (j) => 1 + (is[j] === 2 ? 2 : 0) + 0.5 * (0, grid_1.clamp)(soft[j], -1, 1), (j) => is[j] > 0, () => false);
        for (const g of begin) {
            const path = [[g.x - g.dx * 2, g.y - g.dy * 2], [g.x, g.y]];
            let i = Math.floor(g.y + g.dy + 0.5) * deltas_1.ACROSS + Math.floor(g.x + g.dx + 0.5);
            // (One that comes in by the bank of an arm made before it has only the rest of the way to go.)
            for (; i >= 0 && run.done[i] === 1; i = run.rec[i]) {
                path.push([i % deltas_1.ACROSS, Math.floor(i / deltas_1.ACROSS)]);
                if (wet[i] === 1)
                    break;
            }
            if (path.length < 4)
                continue;
            // (Into the sea it runs on a little, as the arms do.)
            const [last, back] = [path[path.length - 1], path[path.length - 4]];
            if (wet[last[1] * deltas_1.ACROSS + last[0]] === 0) {
                const [dx, dy] = [last[0] - back[0], last[1] - back[1]];
                const l = Math.sqrt(dx * dx + dy * dy) || 1;
                path.push([last[0] + (dx / l) * 1.5, last[1] + (dy / l) * 1.5], [last[0] + (dx / l) * 3, last[1] + (dy / l) * 3]);
            }
            for (let pass = 0; pass < 5; pass += 1)
                for (let m = 1; m < path.length - 1; m += 1)
                    for (let q = 0; q < 2; q += 1)
                        path[m][q] = path[m][q] * 0.5 + (path[m - 1][q] + path[m + 1][q]) * 0.25;
            const first = lines.length;
            for (let m = 1; m < path.length; m += 1)
                lines.push(path[m - 1][0], path[m - 1][1], g.wide, path[m][0], path[m][1], g.wide, g.from);
            // (Where it runs into an arm, that one is drawn on to the sea from as far off as it is.)
            if (g.from > deltas_1.ARMS_FROM) {
                let [by, near2] = [-1, 36];
                for (let m = trunk + 1; m < nodes.length; m += 1) {
                    const d = sq(nodes[m].x - path[path.length - 1][0]) + sq(nodes[m].y - path[path.length - 1][1]);
                    if (nodes[m].ends > 0 && d < near2)
                        [by, near2] = [m, d];
                }
                if (by >= 0)
                    mainWay(by, g.from);
            }
            wetten(wet, lines, first);
        }
    }
    for (const [m, o] of lineOf.entries())
        if (o >= 0)
            lines[o + 6] = seenFrom[m];
    const fan = { k, at, mouth: Float64Array.from([mx, my]), land: new Int16Array(deltas_1.ACROSS * deltas_1.ACROSS), rim: new Int16Array(deltas_1.ACROSS * deltas_1.ACROSS), ...bySquare(lines), ends: live.length };
    yield;
    /* 5. crumbs away; then how far inside each place is */
    for (let pass = 0; pass < 4; pass += 1) {
        yield;
        let changed = 0;
        const by = awayFrom((i) => is[i] === 1, 3);
        const firm = partsOf((i) => (is[i] > 0 || h[i] > 0) && wet[i] === 0);
        const sea = partsOf((i) => !((is[i] > 0 || h[i] > 0) && wet[i] === 0));
        for (let i = 0; i < deltas_1.ACROSS * deltas_1.ACROSS; i += 1) {
            if (firm.of[i] >= 0 && firm.many[firm.of[i]] < CRUMB && is[i] === 1) {
                is[i] = 0;
                changed += 1;
            }
            else if (sea.of[i] >= 0 && sea.many[sea.of[i]] < CRUMB && wet[i] === 0 && by[i] <= 2) {
                is[i] = 1;
                changed += 1;
            }
        }
        if (changed === 0)
            break;
    }
    yield;
    const away = awayFrom((i) => is[i] > 0, deltas_1.OUTSIDE + 1);
    const deep = awayFrom((i) => is[i] === 0, deltas_1.INSIDE);
    yield;
    const rim = awayFrom((i) => is[i] === 0 && h[i] <= 0, deltas_1.INSIDE);
    yield;
    let firm = 0;
    let made = 0;
    for (let i = 0; i < deltas_1.ACROSS * deltas_1.ACROSS; i += 1)
        if (is[i] === 1) {
            made += 1;
            if (rim[i] > 3)
                firm += 1;
        }
    if (made < NONE_UNDER || firm < made * WHOLE)
        return none(`broken: ${firm} of ${made}`);
    const flat = new Float32Array(deltas_1.ACROSS * deltas_1.ACROSS);
    for (let i = 0; i < deltas_1.ACROSS * deltas_1.ACROSS; i += 1)
        flat[i] = is[i] > 0 ? deep[i] - 0.5 : 0.5 - away[i];
    for (let y = 0; y < deltas_1.ACROSS; y += 1)
        for (let x = 0; x < deltas_1.ACROSS; x += 1) {
            const i = y * deltas_1.ACROSS + x;
            if (x === 0 || y === 0 || x === deltas_1.ACROSS - 1 || y === deltas_1.ACROSS - 1) {
                fan.land[i] = -deltas_1.OUTSIDE * deltas_1.STEPS;
                continue;
            }
            const v = (4 * flat[i] + 2 * (flat[i - 1] + flat[i + 1] + flat[i - deltas_1.ACROSS] + flat[i + deltas_1.ACROSS]) + flat[i - deltas_1.ACROSS - 1] + flat[i - deltas_1.ACROSS + 1] + flat[i + deltas_1.ACROSS - 1] + flat[i + deltas_1.ACROSS + 1]) / 16;
            fan.land[i] = Math.floor((0, grid_1.clamp)(v, -deltas_1.OUTSIDE, deltas_1.INSIDE) * deltas_1.STEPS + 0.5);
            fan.rim[i] = Math.floor(rim[i] * deltas_1.STEPS + 0.5);
        }
    yield;
    // The last crumbs, seen twice as finely and as it is read: a scrap between two arms goes under, a drop between banks is filled.
    yield;
    const wetNear = awayFrom((i) => wet[i] === 1, 6);
    // (Only the rows it lies in.)
    let [low, high] = [deltas_1.ACROSS, 0];
    for (let i = 0; i < deltas_1.ACROSS * deltas_1.ACROSS; i += 1)
        if (away[i] <= 8) {
            low = Math.min(low, Math.floor(i / deltas_1.ACROSS));
            high = Math.max(high, Math.floor(i / deltas_1.ACROSS) + 1);
        }
    low = Math.max(8, low * 2);
    high = Math.min(deltas_1.ACROSS * 2 - 8, high * 2);
    const n2 = deltas_1.ACROSS * 2;
    const what = new Uint8Array(n2 * n2);
    /** Where something was changed: only there is it read anew. */
    let again = [[8, n2 - 8, low, high]];
    for (let pass = 0; pass < 4; pass += 1) {
        const boxes = again;
        again = [];
        for (const [x0, x1, y0, y1] of boxes)
            for (let y = y0; y < y1; y += 1)
                for (let x = x0; x < x1; x += 1) {
                    if (x === 8 && (y & 31) === 0)
                        yield;
                    const i = (y >> 1) * deltas_1.ACROSS + (x >> 1);
                    if (away[i] > 8)
                        continue;
                    const [u, v] = [x / 2, y / 2];
                    const old = (h[i] + h[i + (x & 1)] + h[i + (y & 1) * deltas_1.ACROSS] + h[i + (x & 1) + (y & 1) * deltas_1.ACROSS]) / 4;
                    // (Far from an arm and from any edge there is nothing to ask.)
                    if (deep[i] > 3 && wetNear[i] > 2.5) {
                        what[y * n2 + x] = 2;
                        continue;
                    }
                    if (away[i] > 2 && wetNear[i] > 2.5) {
                        what[y * n2 + x] = old > 0 ? 2 : 4;
                        continue;
                    }
                    on(u, v);
                    deltas_1.IN[0] = u;
                    deltas_1.IN[1] = v;
                    const is2 = (0, deltas_1.readFan)(w, fan, P[0], P[1], P[2], 1 / deltas_1.PER_RADIAN) ? (0, deltas_1.landed)(old, SLOPE, 0, false) : old;
                    const arm = (deltas_1.FAN[6] - deltas_1.FAN[5]) * deltas_1.PER_RADIAN;
                    // (A hair's breadth is asked twice: as the one and as the other.)
                    what[y * n2 + x] = is2 <= 0 || arm >= 0 ? (arm >= 0 ? 1 : 4) : (arm > -HAIR && deltas_1.FAN[6] > 0) || (old <= 0 && deltas_1.FAN[0] < HAIR) ? 5 : 2;
                }
        let changed = 0;
        for (const [is2, corners] of [[(i) => what[i] === 2, false], [(i) => what[i] === 2 || what[i] === 5, false], [(i) => what[i] === 1 || what[i] === 4, true], [(i) => what[i] === 1 || what[i] === 4 || what[i] === 5, true]]) {
            yield;
            const all = partsOf(is2, corners, n2, low * n2, high * n2);
            const at2 = all.many.map(() => [0, 0, 0]);
            const near2 = new Uint8Array(all.many.length);
            for (let i = low * n2; i < high * n2; i += 1) {
                const m = all.of[i];
                if (m < 0 || all.many[m] >= CRUMB * 4)
                    continue;
                at2[m][0] += i % n2;
                at2[m][1] += Math.floor(i / n2);
                for (const j of [i - 1, i + 1, i - n2, i + n2])
                    if (what[j] === 0)
                        near2[m] = 1;
            }
            for (const [m, many] of all.many.entries()) {
                if (many >= CRUMB * 4 || near2[m] === 1)
                    continue;
                const [x, y] = [at2[m][0] / many / 2, at2[m][1] / many / 2];
                const r = Math.sqrt(many / 4) * 0.8 + 0.7;
                const [a0, b0, r0] = [Math.floor(x * 2), Math.floor(y * 2), Math.ceil(r * 2 + 10)];
                again.push([Math.max(8, a0 - r0), Math.min(n2 - 8, a0 + r0), Math.max(low, b0 - r0), Math.min(high, b0 + r0)]);
                changed += 1;
                if (!corners)
                    lines.push(x, y, r, x, y, r, deltas_1.ARMS_FROM);
                else
                    for (let b = -3; b <= 3; b += 1)
                        for (let a = -3; a <= 3; a += 1) {
                            const j = Math.floor(y + b + 0.5) * deltas_1.ACROSS + Math.floor(x + a + 0.5);
                            if (a * a + b * b <= (r + 1) * (r + 1))
                                fan.land[j] = Math.max(fan.land[j], deltas_1.STEPS);
                        }
            }
        }
        if (changed === 0)
            break;
        Object.assign(fan, bySquare(lines));
        yield;
    }
    return fan;
}
/** The arms as lines, and by which square each is. */
function bySquare(lines) {
    const arms = Float32Array.from(lines);
    const by = Array.from({ length: deltas_1.SQUARES * deltas_1.SQUARES }, () => []);
    for (let m = 0; m < arms.length / deltas_1.LINE; m += 1) {
        const o = m * deltas_1.LINE;
        const r = (arms[o + 6] > deltas_1.ARMS_FROM ? deltas_1.KNOWN_FAR : deltas_1.KNOWN) + Math.max(arms[o + 2], arms[o + 5]);
        const [x0, x1] = [Math.min(arms[o], arms[o + 3]) - r, Math.max(arms[o], arms[o + 3]) + r];
        const [y0, y1] = [Math.min(arms[o + 1], arms[o + 4]) - r, Math.max(arms[o + 1], arms[o + 4]) + r];
        for (let v = Math.max(0, Math.floor(y0 / deltas_1.SQUARE)); v <= Math.min(deltas_1.SQUARES - 1, Math.floor(y1 / deltas_1.SQUARE)); v += 1)
            for (let u = Math.max(0, Math.floor(x0 / deltas_1.SQUARE)); u <= Math.min(deltas_1.SQUARES - 1, Math.floor(x1 / deltas_1.SQUARE)); u += 1)
                by[v * deltas_1.SQUARES + u].push(m);
    }
    const from = new Int32Array(deltas_1.SQUARES * deltas_1.SQUARES + 1);
    for (let m = 0; m < by.length; m += 1)
        from[m + 1] = from[m] + by[m].length;
    return { arms, from, list: Int16Array.from(by.flat()) };
}
/** Sixteen ways round, without an arc. */
const WAYS = Array.from({ length: 16 }, (_, d) => {
    const [x, y] = [[1, 0], [1, 0.41421356], [1, 1], [0.41421356, 1]][d & 3];
    const l = Math.sqrt(x * x + y * y);
    const [a, b] = [x / l, y / l];
    return [[a, b], [-b, a], [-a, -b], [b, -a]][d >> 2];
});
