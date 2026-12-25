"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lot = exports.HEADS_FROM = exports.TOWER_GRID = exports.LEVELS = exports.WINDOW = void 0;
exports.wholeOf = wholeOf;
exports.makeSkin = makeSkin;
exports.tend = tend;
exports.calm = calm;
exports.ready = ready;
/**
 * INTO A GAS WORLD: its air at every nearness. Level 0 is the whole ball, the grown map (`grow.ts`); each level over it is a window of 512 squares a side round the place under the
 * camera, twice as fine as the one below, made from the same map with finer curls (`curls.ts`) bending its edges. They are filled a few rows a picture, and only where the camera
 * has come to; a place without its fine level yet is read from the coarser one, so nothing ever waits. Four numbers a square:
 *   0 how high the cloud stands (0 a gap, 255 a head), 1 its dust, 2 the deck under it, 3 how strong a thunder tower stands there.
 */
const curls_1 = require("./curls");
const streets_1 = require("./streets");
exports.WINDOW = 512;
exports.LEVELS = 10;
/** The whole ball with its curls, level 0 (a twentieth of a second's work: the helper does it). */
function wholeOf(air, curls) {
    const whole = new Uint8Array(air.w * air.h * 4);
    for (let j = 0; j < air.h; j += 1)
        fillRow(air, curls, 0, 0, j, air.w, whole, j * air.w * 4, air.w - 1);
    return whole;
}
/**
 * How high the tops stand, 0 to 255 (255: a depth of the decks, `DEEP`): the sheets only as much as their tone says, and softly; on them the great towers' heads, over 100. From far off none
 * can be told (stamped there all the same they were hard white pimples); nearer the greatest, and then the more the nearer (`GREAT`: how strong one must be), till every one stands that one meets among them.
 */
const GREAT = [255, 255, 255, 255, 255, 255, 214, 120, 40, 40, 40];
const headOf = (tower) => 100 + Math.round(155 * ((tower - 40) / 215));
function makeSkin(air, curls, whole = wholeOf(air, curls)) {
    return { air, curls, levels: [{ cells: whole, tops: new Uint8Array(0), high: new Uint8Array(0), lit: new Uint8Array(0), sun: 0, next: exports.WINDOW, dim: new Uint8Array(0), x: 0, y: 0, rowX: new Int32Array(0), rowY: new Int32Array(0), done: true, tile: 0, row: new Uint8Array(0), stands: new Uint8Array(0) }], fine: 0 };
}
/** Thunder towers stand on a loose lattice, one to so many of the map's squares: the same ones from above (here, from level `HEADS_FROM` up) and among them (`near.ts`). */
exports.TOWER_GRID = 1.15, exports.HEADS_FROM = 1;
const lot = (a, b, c) => {
    let x = (Math.imul(a + 1013, 374761393) + Math.imul(b + 77, 668265263) + Math.imul(c + 5, 1440662683)) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
exports.lot = lot;
/** What is known of each place of the lattice, one more than its strength (0: not asked yet); the camera's own longitude may be up to a turn and a half from the map's middle. */
const strengths = new WeakMap();
const ACROSS = 3200, FIRST_I = 1600, FIRST_J = 8;
function strengthsOf(air) {
    let known = strengths.get(air);
    if (known === undefined)
        strengths.set(air, (known = new Uint8Array(ACROSS * (Math.ceil(air.h / exports.TOWER_GRID) + FIRST_J * 2))));
    return known;
}
/** How strong a tower stands at place (`i`, `j`) of the lattice (0: none, to 255): where the air is torn open and whirls with the ball (a belt), in clumps; none in calm zones. */
function towerAt(air, curls, known, i, j) {
    const key = (j + FIRST_J) * ACROSS + i + FIRST_I;
    if (key < 0 || key >= known.length)
        return 0;
    if (known[key] !== 0)
        return known[key] - 1;
    const { w, h, cells } = air, A = curls[0], B = curls[3], b = curls_1.CURL >> 3, a1 = curls_1.CURL / 64, b1 = b / 8;
    const x = (i + 0.15 + 0.7 * (0, exports.lot)(i, j, 81)) * exports.TOWER_GRID, y = (j + 0.15 + 0.7 * (0, exports.lot)(i, j, 82)) * exports.TOWER_GRID;
    const yi = Math.max(0, Math.min(h - 1, Math.floor(y))), o = (yi * w + (Math.floor(x) & (w - 1))) * 4, ice = cells[o], whirl = cells[o + 2];
    const wall = whirl > 146 ? Math.max(0, 1 - Math.abs(whirl - 166) / 20) : 0;
    const pd = ((Math.floor(y * a1 * 3.1 + curls_1.CURL * 0.37) & (curls_1.CURL - 1)) * curls_1.CURL + (Math.floor(x * a1 + curls_1.CURL * 0.5) & (curls_1.CURL - 1))) * 2, pe = ((Math.floor(y * b1 * 1.2 + b * 0.61) & (b - 1)) * b + (Math.floor(x * b1 + b * 0.25) & (b - 1))) * 2;
    const tower = (B[pe] - 128) * 1.5 + (A[pd + 1] - 128) * 1.3 - 118 - Math.max(0, whirl - 176) * 0.8 - Math.max(0, ice - 170) * 0.35 + wall * 105;
    // (Not at every place there is air for one, and few rise all the way.)
    const luck = (0, exports.lot)(i, j, 87), strong = tower <= 0 || luck < 0.4 ? 0 : Math.floor((tower > 100 ? 254 : tower * 2.54) * (0.35 + 0.65 * luck));
    known[key] = strong + 1;
    return strong;
}
/** The towers' heads across one row of a level, seen from above: each a heap of round lumps, as high at its middle as it is strong. */
function stampHeads(air, curls, l, from, row, many, out, at, mask) {
    const k = 1 / (1 << l), y = (row + 0.5) * k - 0.5, x0 = (from + 0.5) * k - 0.5, x1 = x0 + many * k, fine = curls[1], n1 = (curls_1.CURL >> 1) - 1, known = strengthsOf(air);
    const j0 = Math.floor((y - 1.2) / exports.TOWER_GRID - 0.85), j1 = Math.ceil((y + 1.2) / exports.TOWER_GRID), i0 = Math.floor((x0 - 1.4) / exports.TOWER_GRID - 0.85), i1 = Math.ceil((x1 + 1.4) / exports.TOWER_GRID);
    for (let j = j0; j <= j1; j += 1)
        for (let i = i0; i <= i1; i += 1) {
            const strong = towerAt(air, curls, known, i, j);
            if (strong <= 40)
                continue;
            const cx = (i + 0.15 + 0.7 * (0, exports.lot)(i, j, 81)) * exports.TOWER_GRID, cy = (j + 0.15 + 0.7 * (0, exports.lot)(i, j, 82)) * exports.TOWER_GRID, size = (0, exports.lot)(i, j, 84), r0 = 0.16 + strong * 0.0008 + 0.24 * size * size, long = 1 + 0.5 * (0, exports.lot)(i, j, 86);
            // (One great lump and six round it, drawn out along the wind.)
            for (let q = 0; q < 7; q += 1) {
                const way = q * 0.167 + (0, exports.lot)(i, j, 110 + q) * 0.16, r = q === 0 ? r0 : r0 * (0.28 + 0.42 * (0, exports.lot)(i, j, 150 + q)), off = q === 0 ? 0 : r0 * (0.6 + 0.5 * (0, exports.lot)(i, j, 170 + q)), turn = (way - Math.floor(way)) * 4;
                // (Round without a sine: along a diamond, near enough.)
                const ax = turn < 2 ? 1 - turn : turn - 3, ay = turn < 1 ? turn : turn < 3 ? 2 - turn : turn - 4, al = Math.sqrt(ax * ax + ay * ay), bx = cx + (ax / al) * off * long, dy = (y - (cy + (ay / al) * off)) / r;
                if (dy * dy > 1.2)
                    continue;
                const wide = r * 1.12, n0 = Math.max(0, Math.ceil((bx - wide - x0) / k)), n2 = Math.min(many - 1, Math.floor((bx + wide - x0) / k)), high = strong * (q === 0 ? 1 : 0.45 + 0.45 * (0, exports.lot)(i, j, 190 + q));
                const ty = (Math.floor(y * 58) & n1) * (n1 + 1);
                for (let n = n0; n <= n2; n += 1) {
                    const x = x0 + n * k, dx = (x - bx) / r, p = (ty + (Math.floor(x * 58) & n1)) * 2;
                    const d = 1 + (fine[p] - 128) * 0.0034 - dx * dx - dy * dy;
                    if (d <= 0)
                        continue;
                    const v = high * (0.42 + 0.58 * Math.sqrt(d > 1 ? 1 : d)) + (fine[p + 1] - 128) * 0.12, o = at + (((from + n) & mask) << 2) + 3;
                    if (v > out[o])
                        out[o] = v > 255 ? 255 : v;
                }
            }
        }
}
/** How much of a level's tone is by its streets: from the whole ball (none: the grown air as it is) to near by. */
const OWN = [0, 0.4, 0.75, 1];
/**
 * What tone the tops are at a place, seen from over them: a low sheet and a high one, each in streets along the wind (`streets.ts`), the high one closing evenly from a belt, where but a few
 * streets of it lie, to a calm zone, where but a few gaps are left. No step and no crust: a belt's edge is where the streets thin out. The streets are bent as the grown ice lies.
 * (`s0`: the whole fields, `fieldAt`.)
 */
function topOver(l, x, y, ice, thread, s0) {
    const { lie, heaps } = (0, streets_1.streets)(), wy = y + (ice - 128) * 0.014;
    // (Three sizes, each from the halving that fits this level: whole fields where the high sheet closes or opens, a street some ten squares long, and the swellings it is heaped of.)
    const s1 = street(lie, Math.max(0, 3 - l), x * 9, wy * 12) - 128, s2 = street(heaps, Math.max(0, 5 - l), x * 34 + 91, wy * 56 + 37) - 128;
    const c = Math.min(1, Math.max(0, ((ice - 122) * 0.95 + s0 * 0.75 + s1 * 0.8 + s2 * 0.3 + (thread - 128) * 0.5) / 170 + 0.5)), high = c * c * (3 - 2 * c);
    const low = 50 + ice * 0.2 + s0 * 0.16 + s1 * 0.2, top = 136 + ice * 0.3 + s2 * 0.3;
    const tone = low + (top - low) * high, own = OWN[Math.min(3, l)], out = tone * own + (ice * 0.86 + 14 + (thread - 128) * 0.42) * (1 - own);
    return out < 0 ? 0 : out > 255 ? 255 : out;
}
/** How far the high sheet closes over a whole field (128: neither way). Broad enough to be asked at every eighth square of a level. */
const fieldAt = (x, y) => street((0, streets_1.streets)().lie, 0, x * 2.3 + 170, y * 3.1 + 60) - 128;
/** The streets at a place of their square (in its finest cells), from its halving `mip`, evenly between four of its cells. */
function street(all, mip, x, y) {
    const m = all[mip], n = streets_1.STREET >> mip, k = 1 / (1 << mip), px = x * k - 0.5, py = y * k - 0.5, xi = Math.floor(px), yi = Math.floor(py), fx = px - xi, fy = py - yi, a = (yi & (n - 1)) * n, b = ((yi + 1) & (n - 1)) * n, l = xi & (n - 1), r = (xi + 1) & (n - 1);
    const t = m[a + l] + (m[a + r] - m[a + l]) * fx, u = m[b + l] + (m[b + r] - m[b + l]) * fx;
    return t + (u - t) * fy;
}
/** One row of level `l`: `many` squares from column `from`, at row `row`, put at `at` (columns rolled round by `mask`). */
function fillRow(air, curls, l, from, row, many, out, at, mask, tops = null) {
    const { w, h, cells } = air;
    const k = 1 / (1 << l);
    const y = (row + 0.5) * k - 0.5;
    const polar = Math.min(1, Math.max(0, Math.min(y, h - 1 - y) / 40));
    // The three sizes: a square of curls every 64, 8 and 1 of the map's squares; each read at the halving that matches this level.
    const mipA = Math.max(0, 3 - l), mipB = Math.max(0, 6 - l), mipC = Math.max(0, 9 - l);
    const A = curls[mipA], B = curls[mipB], C = curls[mipC], a = curls_1.CURL >> mipA, b = curls_1.CURL >> mipB, c = curls_1.CURL >> mipC;
    const a1 = a / 64, b1 = b / 8, c1 = c;
    const ja = (Math.floor(y * a1 * 2.2) & (a - 1)) * a, jb = (Math.floor(y * b1 * 1.7 + 77) & (b - 1)) * b, jc = (Math.floor(y * c1 * 1.3 + 31) & (c - 1)) * c;
    const ja2 = (Math.floor(y * a1 * 3.1 + a * 0.37) & (a - 1)) * a, jb2 = (Math.floor(y * b1 * 1.2 + b * 0.61) & (b - 1)) * b;
    // (Its ice is grained as seen from afar; from near a deck is smooth, and only its edge curls.)
    const rough = l < 1 ? 0.24 : l < 2 ? 0.19 : 0.13;
    let field = 0, fields = 0;
    for (let n = 0; n < many; n += 1) {
        const col = from + n;
        const x = (col + 0.5) * k - 0.5;
        const pa = (ja + (Math.floor(x * a1) & (a - 1))) * 2, ax = A[pa] - 128, ay = A[pa + 1] - 128;
        // (Each size is pushed aside by the one over it, so none is seen to come again and again.)
        const pb = (((jb + ((Math.floor(ay * b * 0.011) & (b - 1)) * b)) & (b * b - 1)) + (Math.floor(x * b1 + ax * b * 0.012) & (b - 1))) * 2;
        const bx = B[pb] - 128, by = B[pb + 1] - 128;
        const pc = (((jc + ((Math.floor(by * c * 0.008) & (c - 1)) * c)) & (c * c - 1)) + (Math.floor(x * c1 + bx * c * 0.009) & (c - 1))) * 2;
        const cx = C[pc] - 128, cy = C[pc + 1] - 128;
        const mx = x + (ax * 0.017 + bx * 0.0062 + cx * 0.0011) * polar;
        let my = y + (ay * 0.0085 + by * 0.0036 + cy * 0.0008) * polar;
        if (my < 0)
            my = 0;
        else if (my > h - 1.001)
            my = h - 1.001;
        const xi = Math.floor(mx), yi = Math.floor(my), fx = mx - xi, fy = my - yi;
        const p = (yi * w + (xi & (w - 1))) * 4, q = (yi * w + ((xi + 1) & (w - 1))) * 4, down = w * 4;
        const w0 = (1 - fx) * (1 - fy), w1 = fx * (1 - fy), w2 = (1 - fx) * fy, w3 = fx * fy;
        const ice = cells[p] * w0 + cells[q] * w1 + cells[p + down] * w2 + cells[q + down] * w3;
        const dust = cells[p + 1] * w0 + cells[q + 1] * w1 + cells[p + down + 1] * w2 + cells[q + down + 1] * w3;
        const whirl = cells[p + 2] * w0 + cells[q + 2] * w1 + cells[p + down + 2] * w2 + cells[q + down + 2] * w3;
        const thread = cells[p + 3] * w0 + cells[q + 3] * w1 + cells[p + down + 3] * w2 + cells[q + down + 3] * w3;
        if (tops !== null) {
            if (n === 0 || (col & 7) === 0) {
                const c = col & ~7;
                field = fieldAt((c + 0.5) * k - 0.5, y);
                fields = (fieldAt((c + 8.5) * k - 0.5, y) - field) / 8;
            }
            tops[(at >> 2) + (col & mask)] = topOver(l, x, y, ice, thread, field + fields * (col & 7));
        }
        // (The finer the curl, the lower it stands; and calm ice is smoother than a belt that is torn open.)
        const torn = 0.55 + 0.45 * Math.max(0, 1 - Math.abs(ice - 120) / 130);
        // (And the great curls come in clumps, not all over.)
        const wild = 0.35 + 1.3 * Math.max(0, Math.min(1, (whirl2(cells, w, xi, yi) - 4) / 26));
        // (A great storm's edge is a wall: the air it turns away rises round it.)
        const wall = whirl > 146 ? Math.max(0, 1 - Math.abs(whirl - 166) / 20) : 0;
        const high = ice * 0.86 + 14 + wall * 46 + (thread - 128) * 0.42 + (ay * 0.1 * wild + bx * rough + cy * rough * rough * 2.1) * torn;
        const o = at + ((col & mask) << 2);
        out[o] = high < 0 ? 0 : high > 255 ? 255 : high;
        const dirt = dust + (ax * 0.1 + by * 0.1) * wild + (thread - 128) * 0.2;
        out[o + 1] = dirt < 0 ? 0 : dirt > 255 ? 255 : dirt;
        const pd = (ja2 + (Math.floor(x * a1 + a * 0.5) & (a - 1))) * 2, pe = (jb2 + (Math.floor(x * b1 + b * 0.25) & (b - 1))) * 2;
        // (Gaps lie in streets, along the wind.)
        const under = 128 + (A[pd] - 128) * 0.85 + (B[pe + 1] - 128) * 0.45 + cx * 0.15;
        out[o + 2] = under < 0 ? 0 : under > 255 ? 255 : under;
        // (Nearer, the towers' own heads: `stampHeads`.)
        if (l >= exports.HEADS_FROM) {
            out[o + 3] = 0;
            continue;
        }
        const tower = (B[pe] - 128) * 1.5 + (A[pd + 1] - 128) * 1.3 + cy * 0.1 - 118 - Math.max(0, whirl - 176) * 0.8 - Math.max(0, ice - 170) * 0.35 + wall * 105;
        out[o + 3] = tower < 0 ? 0 : tower > 100 ? 255 : tower * 2.55;
    }
    if (l >= exports.HEADS_FROM)
        stampHeads(air, curls, l, from, row, many, out, at, mask);
}
/**
 * The windows brought round the place (`x`, `y`, in the map's squares) as far as level `want`, at most `rows` rows made; says how many it made. Coarse levels first: what is far is
 * wanted before what is near.
 */
function tend(skin, x, y, want, rows, sun) {
    let left = rows, lamp = Math.max(12, rows / 4);
    const top = Math.min(exports.LEVELS, Math.ceil(want));
    for (let l = 1; l <= top; l += 1) {
        if (skin.levels[l] === undefined)
            skin.levels[l] = { cells: new Uint8Array(exports.WINDOW * exports.WINDOW * 4), tops: new Uint8Array(exports.WINDOW * exports.WINDOW), high: new Uint8Array(exports.WINDOW * exports.WINDOW), lit: new Uint8Array(exports.WINDOW * exports.WINDOW).fill(128), sun: -1, next: 0, dim: new Uint8Array(exports.WINDOW * (exports.WINDOW >> 5)), x: 0, y: 0, rowX: new Int32Array(exports.WINDOW).fill(-(1 << 30)), rowY: new Int32Array(exports.WINDOW).fill(-(1 << 30)), done: false, tile: Math.min(5, Math.max(2, l - 1)), row: new Uint8Array(exports.WINDOW * (exports.WINDOW >> 2)), stands: new Uint8Array((exports.WINDOW >> 2) ** 2) };
        const level = skin.levels[l];
        // (The corner goes in hops, so a slow drift asks for nothing most pictures.)
        const cx = Math.round((x * (1 << l) - exports.WINDOW / 2) / 32) * 32, cy = Math.round((y * (1 << l) - exports.WINDOW / 2) / 16) * 16;
        let came = null;
        if (cx !== level.x || cy !== level.y) {
            // (A whole window stands where it is till there is time to bring it on, unless the camera has all but left it.)
            const far = Math.max(Math.abs(cx - level.x), Math.abs(cy - level.y));
            const costs = Math.abs(cx - level.x) + Math.abs(cy - level.y) + 6;
            if (level.done && far <= 160 && costs > left && left < rows)
                continue;
            const hop = level.done && far <= 160;
            if (hop)
                came = [level.x, level.y];
            else
                level.next = 0;
            [level.x, level.y] = [cx, cy];
            level.done = false;
            // (Begun, a hop is done in one go: half brought on it could not be read.)
            if (hop)
                left = Math.max(left, costs + 8);
        }
        if (!level.done) {
            let whole = true;
            for (let n = 0; n < exports.WINDOW; n += 1) {
                const row = cy + n, r = row & (exports.WINDOW - 1);
                const same = level.rowY[r] === row;
                if (same && level.rowX[r] === cx)
                    continue;
                if (left <= 0) {
                    whole = false;
                    break;
                }
                const moved = same ? cx - level.rowX[r] : exports.WINDOW;
                // (Only the columns that came in.)
                if (moved > 0 && moved < exports.WINDOW)
                    fillRow(skin.air, skin.curls, l, level.rowX[r] + exports.WINDOW, row, moved, level.cells, r * exports.WINDOW * 4, exports.WINDOW - 1, level.tops);
                else if (moved < 0 && moved > -exports.WINDOW)
                    fillRow(skin.air, skin.curls, l, cx, row, -moved, level.cells, r * exports.WINDOW * 4, exports.WINDOW - 1, level.tops);
                else
                    fillRow(skin.air, skin.curls, l, cx, row, exports.WINDOW, level.cells, r * exports.WINDOW * 4, exports.WINDOW - 1, level.tops);
                if (moved > 0)
                    marks(level, l, r, moved < exports.WINDOW ? level.rowX[r] + exports.WINDOW : cx, Math.min(moved, exports.WINDOW));
                else
                    marks(level, l, r, cx, moved > -exports.WINDOW ? -moved : exports.WINDOW);
                level.rowX[r] = cx;
                level.rowY[r] = row;
                left -= Math.min(1, 0.01 + Math.abs(moved) / exports.WINDOW);
            }
            if (whole)
                standing(level);
            if (whole && came !== null) {
                // (What came in lies as on a level place till its own light is worked out, below, some rows a picture.)
                // (So does what a shadow from there may fall on: whose line toward the sun leaves the old window.)
                const x0 = came[0], y0 = came[1], x1 = x0 + exports.WINDOW, y1 = y0 + exports.WINDOW, ex = sun.x * sun.far * (1 << l), ey = sun.y * sun.far * (1 << l);
                for (let row = cy; row < cy + exports.WINDOW; row += 1) {
                    const r = row & (exports.WINDOW - 1), fresh = row < y0 || row >= y1, over = row + ey < y0 || row + ey >= y1;
                    for (let x = cx; x < cx + exports.WINDOW; x += 32) {
                        const c = x & (exports.WINDOW - 1), here = fresh || x < x0 || x >= x1;
                        if (here)
                            level.lit.fill(128, r * exports.WINDOW + c, r * exports.WINDOW + c + 32);
                        if (here || over || x + ex < x0 || x + 31 + ex >= x1)
                            level.dim[r * (exports.WINDOW >> 5) + (c >> 5)] = 1;
                    }
                }
                level.next = 0;
                level.done = true;
            }
            else if (whole) {
                if (level.next === 0) {
                    level.sun = sun.key;
                    level.dim.fill(1);
                }
                while (level.next < exports.WINDOW && left > 0) {
                    left -= 0.3 * lightDim(level, 1 << l, sun, cy + level.next, cx);
                    level.next += 1;
                }
                level.done = level.next >= exports.WINDOW;
            }
        }
        if (level.done && (level.sun !== sun.key || level.next < exports.WINDOW)) {
            // (The sun has gone a little way, or new ground has come in: the light follows, some rows a picture.)
            if (level.sun !== sun.key) {
                level.sun = sun.key;
                level.next = 0;
                level.dim.fill(1);
            }
            while (level.next < exports.WINDOW && lamp > 0) {
                lamp -= lightDim(level, 1 << l, sun, level.y + level.next, level.x);
                level.next += 1;
            }
        }
        if (!level.done)
            break;
    }
    return rows - left;
}
/** A row just made: how high each square stands, and how high the head is that stands in each tile (0: none). */
function marks(level, l, r, from, many) {
    const { cells, tops, high, row, tile } = level, wide = 1 << tile, great = GREAT[l];
    for (let n = 0; n < many; n += wide) {
        const c = (from + n) & (exports.WINDOW - 1);
        let most = 0;
        for (let k = 0; k < wide; k += 1) {
            const q = r * exports.WINDOW + c + k, t = cells[(q << 2) + 3];
            if (t > great) {
                const z = headOf(t);
                high[q] = z;
                tops[q] = Math.min(255, 138 + t * 0.44);
                if (z > most)
                    most = z;
            }
            else
                high[q] = tops[q] * 0.36;
        }
        row[r * (exports.WINDOW >> 2) + (c >> tile)] = most;
    }
}
function standing(level) {
    const { row, stands, tile } = level, many = exports.WINDOW >> tile;
    stands.fill(0);
    const own = new Uint8Array(many * many);
    for (let r = 0; r < exports.WINDOW; r += 1)
        for (let c = 0; c < many; c += 1) {
            const z = row[r * (exports.WINDOW >> 2) + c], q = (r >> tile) * many + c;
            if (z > own[q])
                own[q] = z;
        }
    for (let t = 0; t < many; t += 1)
        for (let c = 0; c < many; c += 1) {
            const z = own[t * many + c];
            if (z > 0)
                for (let b = -1; b <= 1; b += 1)
                    for (let a = -1; a <= 1; a += 1) {
                        const q = ((t + b) & (many - 1)) * many + ((c + a) & (many - 1));
                        if (stands[q] < z)
                            stands[q] = z;
                    }
        }
}
/** The light of what still wants it in a row; says how much of a row that was. */
function lightDim(level, s, sun, row, from) {
    const { dim } = level, base = (row & (exports.WINDOW - 1)) * (exports.WINDOW >> 5);
    let many = 0;
    for (let x = from; x < from + exports.WINDOW; x += 32) {
        const q = base + ((x & (exports.WINDOW - 1)) >> 5);
        if (dim[q] === 0)
            continue;
        dim[q] = 0;
        many += 1;
        lightRow(level, s, sun, row, x, x + 32);
    }
    return many / (exports.WINDOW >> 5) + 0.01;
}
/** How high a square of a window stands (0 past its edge). */
function highAt(high, x, y, x0, x1, y0, y1) {
    const nx = Math.floor(x + 0.5), ny = Math.floor(y + 0.5);
    return nx < x0 || nx >= x1 || ny < y0 || ny >= y1 ? 0 : high[(ny & (exports.WINDOW - 1)) * exports.WINDOW + (nx & (exports.WINDOW - 1))];
}
/** How far off toward the sun a sheet's height is asked, in the map's squares, how much a step down that way lights it, and the most of it (128: as light again). Soft: cloud, not a crust. */
const LEANS = 0.16, LEAN = 0.6, MOST = 15;
/**
 * How the sun falls on the squares `from` to `to` of a row: a lit side and a dim one by how the tops rise toward it, and the shadow of whatever stands between, looked for at six places along
 * the sun's line, soft at its end.
 */
function lightRow(level, s, sun, row, from, to) {
    const { high, lit, tile } = level, wide = 1 << tile, edge = exports.WINDOW - 1, base = (row & edge) * exports.WINDOW, lx = sun.x * s, ly = sun.y * s, reach = sun.far, yFrom = level.y, xFrom = level.x, yEnd = yFrom + exports.WINDOW, xEnd = xFrom + exports.WINDOW;
    for (let c = (Math.floor(from) >> tile) << tile; c < to; c += wide) {
        if (calm(level, s, c / s, (c + wide - 1) / s, row / s, row / s, sun.x * reach, sun.y * reach, 255)) {
            // (Nothing stands there: how the sheet leans toward the sun is all its light and shade.)
            let ax = Math.round(lx * LEANS), ay = row + Math.round(ly * LEANS);
            if (c + ax < xFrom || c + wide + ax > xEnd)
                ax = 0;
            if (ay < yFrom || ay >= yEnd)
                ay = row;
            const at = base + (c & edge), there = (ay & edge) * exports.WINDOW;
            for (let k = 0; k < wide; k += 1) {
                const d = (high[at + k] - high[there + ((c + ax + k) & edge)]) * LEAN;
                lit[at + k] = 128 + (d > MOST ? MOST : d < -MOST ? -MOST : d);
            }
            continue;
        }
        for (let x = c; x < c + wide; x += 1) {
            const q = base + (x & edge), here = high[q], head = here > 100;
            let by = head ? 0.12 : LEANS;
            if (by * s < 1.5)
                by = 1.5 / s;
            const rise = (here - highAt(high, x + lx * by, row + ly * by, xFrom, xEnd, yFrom, yEnd)) / (255 * by);
            let li = head ? (rise < -1.3 ? 0.62 : rise > 0.8 ? 1.24 : 1 + rise * 0.3) : 1 + Math.max(-MOST, Math.min(MOST, (here - highAt(high, Math.round(x + lx * LEANS), row + Math.round(ly * LEANS), xFrom, xEnd, yFrom, yEnd)) * LEAN)) / 128;
            if (here < 230) {
                let over = 0;
                for (let k = 0; k < 6; k += 1) {
                    const d = reach * (0.05 + k * 0.17), z = d * sun.falls * 255 + here;
                    if (z > 250)
                        break;
                    const o = highAt(high, x + lx * d, row + ly * d, xFrom, xEnd, yFrom, yEnd) - z;
                    if (o > over)
                        over = o;
                }
                if (over > 0)
                    li *= 1 - 0.55 * Math.min(1, over / 28);
            }
            lit[q] = li * 128;
        }
    }
}
/** Whether nothing stands in a stretch of a level (`x0` to `x1`, `y0` to `y1`, the map's squares), nor, on the way from there by `dx`, `dy`, as high as a line that rises to `top` over it: a calm sheet, that needs no more than its colour. */
function calm(level, s, x0, x1, y0, y1, dx, dy, top) {
    const { stands, tile } = level, many = exports.WINDOW >> tile, k = s / (1 << tile), wide = (x1 - x0) * k, high = (y1 - y0) * k;
    if (stands.length === 0 || wide > 5 || high > 5)
        return false;
    const steps = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * k);
    for (let n = 0; n <= steps; n += 1) {
        const u = steps === 0 ? 0 : n / steps, over = Math.max(0, u - 1 / steps) * top, ax = Math.floor((x0 + dx * u) * k), bx = Math.floor((x1 + dx * u) * k), ay = Math.floor((y0 + dy * u) * k), by = Math.floor((y1 + dy * u) * k);
        for (let b = ay; b <= by; b += 1)
            for (let a = ax; a <= bx; a += 1)
                if (stands[(b & (many - 1)) * many + (a & (many - 1))] > over)
                    return false;
    }
    return true;
}
/** The finest level whose window is whole round the camera now. */
function ready(skin, want) {
    let l = 0;
    while (l < Math.min(exports.LEVELS, Math.ceil(want)) && skin.levels[l + 1]?.done === true)
        l += 1;
    return l;
}
/** How torn the grown air is round a square of the map: how much its ice changes within a few squares. */
function whirl2(cells, w, x, y) {
    const at = y * w, l = cells[(at + ((x - 5) & (w - 1))) * 4], r = cells[(at + ((x + 6) & (w - 1))) * 4], h = cells.length / (w * 4);
    const u = cells[(Math.max(0, y - 3) * w + (x & (w - 1))) * 4], d = cells[(Math.min(h - 1, y + 4) * w + (x & (w - 1))) * 4];
    return Math.abs(l - r) * 1.6 + Math.abs(u - d) * 0.5;
}
