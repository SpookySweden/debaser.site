"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.placeIn = exports.WATER_STEPS = exports.PER = void 0;
exports.readPaper = readPaper;
exports.coursesBy = coursesBy;
exports.readShares = readShares;
/**
 * THE RECORD, ALIVE (docs/lanes/record-alive/BRIEF.md, 1): the prepared world's two coarsest levels as files of the site's own. Levels 0 and 1 are sums over the whole ball (50 seconds on four cores, and 35 more for its great rivers), so for that one
 * world they are made beforehand (`Temp/record-alive/pack.cjs`) and fetched, only with the key. Two files, for two readers:
 *   `paper.bin`   for whoever draws: each sample's ink (`Square.paper`) and the great rivers (`Square.courses`) of the 102 squares of levels 0 and 1
 *   `shares.bin`  for the helper alone: what level 1 holds of each kind, which level 2 is dealt from. To the last part, for sixteen children must add up to their parent.
 * Each is laid as the land's other files are: a number (how long its head is), the head as text, a gzipped body. Here only the body's numbers are read: no fetching, no page.
 */
const squares_1 = require("../round/squares");
const shares_1 = require("./shares");
/** Squares along a face of level 1; samples along it with the rim of its outermost ones; a square's samples. */
const FOUR = 4;
const ALONG = FOUR * squares_1.CORE + 2 * squares_1.EDGE;
const N = squares_1.SIDE * squares_1.SIDE;
/** A river's places are kept to a sixteenth of COUNTRY's sample (a 64th of level 1's), its water to an eighth of a doubling. */
exports.PER = 16;
exports.WATER_STEPS = 8;
/** The order squares lie in: level 0's six, then level 1's by face, across, up. */
const placeIn = (l, f, i, j) => (l === 0 ? f : 6 + (f * FOUR + i) * FOUR + j);
exports.placeIn = placeIn;
/** `body`: inks (afar times sixteen, and near: as `paperOf` has them), a square after another; then the rivers. Gives a square of level 0 or 1 what it needs to be drawn as a map. */
function readPaper(head, body) {
    const b = new Uint8Array(body), { stretches: n, starts: m } = head;
    let at = 102 * N;
    const take = (many) => { const a = b.subarray(at, at + many); at += many; return a; };
    const begins = take(n), dx = take(n), dy = take(n), more = take(n), face = take(m), x0 = take(m), x1 = take(m), y0 = take(m), y1 = take(m), water = take(m);
    // Six numbers a stretch: face, from, to (COUNTRY's samples along the whole face), the land it drains.
    const all = new Float32Array(n * 6);
    for (let k = 0, s = -1, x = 0, y = 0, w = 0; k < n; k += 1) {
        if (begins[k] === 1) {
            s += 1;
            x = x0[s] + x1[s] * 256 - 64;
            y = y0[s] + y1[s] * 256 - 64;
            w = water[s];
        }
        all[k * 6] = face[s];
        all[k * 6 + 1] = x / exports.PER;
        all[k * 6 + 2] = y / exports.PER;
        x += dx[k] - 128;
        y += dy[k] - 128;
        w += more[k] - 128;
        all[k * 6 + 3] = x / exports.PER;
        all[k * 6 + 4] = y / exports.PER;
        all[k * 6 + 5] = 2 ** (w / exports.WATER_STEPS);
    }
    const of = coursesBy(all);
    return (l, f, i, j) => { const o = (0, exports.placeIn)(l, f, i, j) * N; return { paper: b.slice(o, o + N), courses: of(l, f, i, j) }; };
}
/** Past a square's edge its rivers are still told, so many of its samples. */
const OVER = 5;
/** Level 0 draws no river that drains less (square metres: `paper.ts` RIVERS.from, an eighth of it in samples of 99.5 km); all the others would be handed over for nothing. */
const GREATEST = (((2 * squares_1.RADIUS) / squares_1.CORE) * 2) ** 2;
/** The whole ball's rivers (six numbers a stretch, as above) sorted by square once, so that a square's are found without looking through all: x0, y0, x1, y1 (its own samples), water. */
function coursesBy(all) {
    const lists = Array.from({ length: 102 }, () => []), inside = (v) => Math.min(FOUR - 1, Math.max(0, Math.floor(v)));
    for (let k = 0; k < all.length; k += 6)
        for (let l = 0; l < 2; l += 1) {
            const e = 4 ** (2 - l) * squares_1.CORE, m = (OVER + 0.1) / squares_1.CORE, a = Math.min(all[k + 1], all[k + 3]) / e - m, b = Math.max(all[k + 1], all[k + 3]) / e + m, c = Math.min(all[k + 2], all[k + 4]) / e - m, d = Math.max(all[k + 2], all[k + 4]) / e + m;
            if (l === 0) {
                if (all[k + 5] >= GREATEST)
                    lists[all[k]].push(k);
                continue;
            }
            for (let i = inside(a); i <= inside(b); i += 1)
                for (let j = inside(c); j <= inside(d); j += 1)
                    lists[(0, exports.placeIn)(1, all[k], i, j)].push(k);
        }
    return (l, f, i, j) => {
        const e = 4 ** (2 - l), x = i * squares_1.CORE, y = j * squares_1.CORE, out = [];
        for (const k of lists[(0, exports.placeIn)(l, f, i, j)]) {
            const a = all[k + 1] / e - x, b = all[k + 2] / e - y, c = all[k + 3] / e - x, d = all[k + 4] / e - y;
            if (Math.max(a, c) < -OVER || Math.max(b, d) < -OVER || Math.min(a, c) > squares_1.CORE + OVER || Math.min(b, d) > squares_1.CORE + OVER)
                continue;
            out.push(a, b, c, d, all[k + 5]);
        }
        return Float32Array.from(out);
    };
}
/**
 * `body`: for every sample of the six faces (ALONG a side, the outer rim with them), then for every odd one, whether it is land (0), lake (1) or sea (2); for each dry one which kinds it holds (two bytes, their lower halves first); for each kind
 * how much, but for a sample's last kind, which is what is left of the whole. Gives level 1's shares as `shares.ts` deals from them.
 */
function readShares(head, body) {
    const b = new Uint8Array(body), all = 6 * ALONG * ALONG + head.odd, rows = 6 * ALONG + 1, each = 1 + shares_1.LAND_KINDS;
    let at = 0;
    const take = (many) => { const a = b.subarray(at, at + many); at += many; return a; };
    const odd = take(head.odd * 3), wet = take(all), low = take(head.dry), high = take(head.dry), own = head.many.map((m) => take(m));
    // (Kept as it came, 3 MB; laid out it would be 24. For every row, where its numbers begin: how many dry samples lie before it, and how many numbers of each kind.)
    const begins = new Int32Array(rows * each);
    for (let r = 0, d = 0; r < rows; r += 1) {
        begins[r * each] = d;
        if (r === rows - 1)
            break;
        const next = begins.subarray(r * each + 1, (r + 1) * each), then = begins.subarray((r + 1) * each + 1, (r + 2) * each);
        then.set(next);
        for (let k = r * ALONG; k < (r + 1) * ALONG; k += 1)
            if (wet[k] === 0) {
                for (let left = low[d] + high[d] * 256, q = 0; left > 1; q += 1, left >>= 1)
                    if ((left & 1) === 1)
                        then[q] += 1;
                d += 1;
            }
    }
    /** Samples `from` to `to` of a row (the odd ones are the row after all), each laid where `where` says (-1: not wanted). */
    const next = new Int32Array(shares_1.LAND_KINDS);
    const row = (r, to, out, where) => {
        let d = begins[r * each];
        next.set(begins.subarray(r * each + 1, (r + 1) * each));
        for (let x = 0; x < to; x += 1) {
            const k = r * ALONG + x, o = where(x) * shares_1.MANY;
            if (wet[k] !== 0) {
                if (o >= 0) {
                    out.fill(0, o, o + shares_1.MANY);
                    out[o + (wet[k] === 1 ? shares_1.K.FRESH : shares_1.K.SEA)] = shares_1.WHOLE;
                }
                continue;
            }
            let rest = shares_1.WHOLE;
            if (o >= 0)
                out.fill(0, o, o + shares_1.MANY);
            for (let left = low[d] + high[d] * 256, q = 0; left > 0; q += 1, left >>= 1)
                if ((left & 1) === 1) {
                    const v = left === 1 ? rest : own[q][next[q]++];
                    if (o >= 0)
                        out[o + q] = v;
                    rest -= v;
                }
            d += 1;
        }
    };
    return (f, i, j) => {
        const out = new Uint8Array(N * shares_1.MANY), mine = (f * FOUR + i) * FOUR + j, x0 = i * squares_1.CORE;
        for (let y = 0; y < squares_1.SIDE; y += 1)
            row(f * ALONG + j * squares_1.CORE + y, x0 + squares_1.SIDE, out, (x) => (x >= x0 ? y * squares_1.SIDE + x - x0 : -1));
        // (Of the rim between two squares either has its own; the file holds the first one's, and where the other's is another it stands here.)
        row(rows - 1, head.odd, out, (k) => (odd[k * 3] === mine ? odd[k * 3 + 1] + odd[k * 3 + 2] * 256 : -1));
        return out;
    };
}
