"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.newSheet = exports.LEADS = exports.MAP = void 0;
exports.thicknessOf = thicknessOf;
exports.layingSheet = layingSheet;
const rails_1 = require("./rails");
/** The shortest way round a thing that goes round. */
const near = (d, span) => d - span * Math.round(d / span);
const fold = (v, span) => v - span * Math.floor(v / span);
/**
 * THE MAP (Luke's own reference for "more artistically", 2026-12-22): the web as the sheet it really is. Its dots set out on an even
 * lattice, so the square between four neighbours is a patch of one sheet; as the web gathers, each patch is stretched thin across
 * a void or folded down to a line. Each is laid down whole, with the same weight however it is stretched, so what is thick
 * is where the sheet has folded on itself: threads that fork and thin to hairs, and hairs across the voids, none of them drawn by hand.
 * The colour is how thick it is and nothing else. `fine`: samples a cell of a patch's side. `thin`, `full`: the thicknesses the scale runs between (doublings against even). `crisp`: how far a hair is picked out from what lies about it. `faint`: a patch thinner than this is left out, and one a little over it is on its way.
 */
exports.MAP = { fine: 1.15, thin: -1, full: 6, crisp: 0.9, faint: 0.3 };
/**
 * HOW STRONGLY EACH PLACE SHOWS (the coordinator for Luke, 2026-12-22, of the map as it first was, every thread of nearly one strength: "let the strength follow
 * the weight more steeply, so that light threads sink into the dark and heavy ones and the knots stand out"). A thread is as strong as all that weighs about it,
 * within `about` of it each way (a share of the universe across): from nothing where that is `least` to all of its own where it is `most` (doublings against even), and then `gain` times
 * its thickness to the power `steep`. So a hair alone in a void sinks, however thin it is folded, and one that runs into a knot comes up. Nothing is moved or added.
 */
exports.LEADS = { about: 0.0046, least: -1.4, most: 3, steep: 1.15, gain: 1.25 };
/** `a` run together over a square of `of` cells each way, into `out`. */
function* boxed(a, out, tmp, w, h, of) {
    const n = of * 2 + 1;
    for (let y = 0; y < h; y += 1) {
        if (y % 128 === 127)
            yield;
        const r = y * w;
        let sum = a[r] * (of + 1);
        for (let x = 1; x <= of; x += 1)
            sum += a[r + x];
        for (let x = 0; x < w; x += 1) {
            tmp[r + x] = sum / n;
            sum += a[r + Math.min(w - 1, x + of + 1)] - a[r + Math.max(0, x - of)];
        }
    }
    // Down the columns, a row at a time (across the memory it is far slower).
    const sums = new Float32Array(w);
    for (let x = 0; x < w; x += 1) {
        sums[x] = tmp[x] * (of + 1);
        for (let y = 1; y <= of; y += 1)
            sums[x] += tmp[y * w + x];
    }
    for (let y = 0; y < h; y += 1) {
        if (y % 128 === 127)
            yield;
        const [r, low, high] = [y * w, Math.min(h - 1, y + of + 1) * w, Math.max(0, y - of) * w];
        for (let x = 0; x < w; x += 1) {
            out[r + x] = sums[x] / n;
            sums[x] += tmp[low + x] - tmp[high + x];
        }
    }
}
/**
 * How strongly the web shows at every cell of a view, 0 to 1 along the map's scale (`LEADS`): the thing itself, with no
 * colour. Whatever shows the web in its own way (another view of the same sky) starts from this. The buffer is lent until the next call.
 */
function thicknessOf(w, h, view, cycle, rails) {
    const making = layingSheet(MAIN, w, h, view.s, view.s, view.cx * view.s - w / 2, view.cy * view.s - h / 2, cycle, rails, false);
    while (making.next().done !== true)
        ;
    return MAIN.sheet;
}
/** One sample's share of the four cells about it, where some of them are off the grid. */
function atSide(sheet, w, h, x, y, each, whole) {
    const [ix, iy] = [Math.floor(x), Math.floor(y)];
    for (let j = 0; j < 2; j += 1)
        for (let i = 0; i < 2; i += 1) {
            let [u, v] = [ix + i, iy + j];
            if (whole)
                [u, v] = [(u + w) % w, (v + h) % h];
            else if (u < 0 || v < 0 || u >= w || v >= h)
                continue;
            sheet[v * w + u] += each * (i === 1 ? x - ix : 1 - x + ix) * (j === 1 ? y - iy : 1 - y + iy);
        }
}
const newSheet = () => ({ sheet: new Float32Array(0), about: new Float32Array(0), work: new Float32Array(0) });
exports.newSheet = newSheet;
const MAIN = (0, exports.newSheet)();
/** The sheet laid on a grid of `w` by `h`, `sx` and `sy` cells a unit, its corner at `left`, `top`; `whole`: the grid is the universe itself and goes round. A slice at a time. */
function* layingSheet(into, w, h, sx, sy, left, top, cycle, rails, whole) {
    const { cols, rows } = cycle.goo;
    const { gooX, gooY, gooIn } = rails;
    if (into.sheet.length !== w * h)
        Object.assign(into, { sheet: new Float32Array(w * h), about: new Float32Array(w * h), work: new Float32Array(w * h) });
    else
        into.sheet.fill(0);
    const { sheet, about, work } = into;
    const [ws, hs] = [rails_1.W * sx, rails_1.H * sy];
    const { qx, qy } = cycle.goo;
    const [halfW, halfH] = whole ? [0, 0] : [ws / 2 - w / 2, hs / 2 - h / 2];
    for (let r = 0; r < rows; r += 1) {
        if (r % 12 === 11)
            yield;
        const under = ((r + 1) % rows) * cols;
        for (let c = 0; c < cols; c += 1) {
            const a = r * cols + c;
            const b = c + 1 < cols ? a + 1 : a + 1 - cols;
            const d = under + c;
            const e = c + 1 < cols ? d + 1 : d + 1 - cols;
            if (gooIn[a] + gooIn[b] + gooIn[d] + gooIn[e] > 0)
                continue;
            const bx = near(gooX[b] - gooX[a], rails_1.W) * sx;
            const by = near(gooY[b] - gooY[a], rails_1.H) * sy;
            const dx = near(gooX[d] - gooX[a], rails_1.W) * sx;
            const dy = near(gooY[d] - gooY[a], rails_1.H) * sy;
            const ex = near(gooX[e] - gooX[a], rails_1.W) * sx;
            const ey = near(gooY[e] - gooY[a], rails_1.H) * sy;
            const ax = fold(gooX[a] * sx - left + halfW, ws) - halfW;
            const ay = fold(gooY[a] * sy - top + halfH, hs) - halfH;
            if (!whole && (ax + Math.max(0, bx, dx, ex) < 0 || ax + Math.min(0, bx, dx, ex) >= w || ay + Math.max(0, by, dy, ey) < 0 || ay + Math.min(0, by, dy, ey) >= h))
                continue;
            // Its weight: what it covered when the sheet was flat, so that an even sheet is 1 a cell.
            const weight = 0.5 * Math.abs(near(qx[e] - qx[a], rails_1.W) * near(qy[d] - qy[b], rails_1.H) - near(qx[d] - qx[b], rails_1.W) * near(qy[e] - qy[a], rails_1.H)) * sx * sy;
            // What it covers now. Stretched so thin that it would hardly tint the dark, it is left out: that is a void.
            const covers = 0.5 * Math.abs(ex * (dy - by) - ey * (dx - bx));
            const dense = weight / Math.max(covers, 1e-3);
            if (dense < exports.MAP.faint)
                continue;
            const there = Math.min(1, (dense - exports.MAP.faint) / 0.4);
            const fine = dense < 0.6 ? exports.MAP.fine * 0.6 : exports.MAP.fine;
            // Laid down as many times as it is long, by as many as it is wide: one folded to a line is a line, not a square.
            const across = Math.max(Math.abs(bx) + Math.abs(by), Math.abs(ex - dx) + Math.abs(ey - dy));
            const down = Math.max(Math.abs(dx) + Math.abs(dy), Math.abs(ex - bx) + Math.abs(ey - by));
            const long = Math.max(across, down, 0.5);
            const most = Math.min(96, Math.ceil(long * fine));
            const least = Math.min(16, Math.max(Math.min(3, Math.ceil(Math.min(across, down) * fine)), Math.ceil((covers / long) * fine)), 96);
            const nu = across >= down ? most : least;
            const nv = across >= down ? least : most;
            const each = (weight * there) / (nu * nv);
            for (let j = 0; j < nv; j += 1) {
                const v = (j + 0.5) / nv;
                const fromX = ax + dx * v - 0.5;
                const fromY = ay + dy * v - 0.5;
                const stepX = (bx * (1 - v) + (ex - dx) * v) / nu;
                const stepY = (by * (1 - v) + (ey - dy) * v) / nu;
                for (let i = 0; i < nu; i += 1) {
                    let x = fromX + stepX * (i + 0.5);
                    let y = fromY + stepY * (i + 0.5);
                    if (whole) {
                        x -= w * Math.floor(x / w);
                        y -= h * Math.floor(y / h);
                    }
                    if (x < 0 || y < 0 || x >= w - 1 || y >= h - 1) {
                        // (At its sides: what falls half off goes round, or is lost; the rest counts, or the outermost row would be a dim line.)
                        if (x > -1 && y > -1 && x < w && y < h)
                            atSide(sheet, w, h, x, y, each, whole);
                        continue;
                    }
                    const ix = x | 0;
                    const iy = y | 0;
                    const fx = x - ix;
                    const at = iy * w + ix;
                    const low = each * (y - iy);
                    const high = each - low;
                    sheet[at] += high * (1 - fx);
                    sheet[at + 1] += high * fx;
                    sheet[at + w] += low * (1 - fx);
                    sheet[at + w + 1] += low * fx;
                }
            }
        }
    }
    // What weighs about each place; and all in doublings, each hair picked out from what lies about it.
    yield;
    yield* boxed(sheet, about, work, w, h, Math.max(1, Math.min((Math.min(w, h) >> 1) - 1, Math.round(exports.LEADS.about * sx))));
    yield;
    const span = exports.MAP.full - exports.MAP.thin;
    const rises = 1 / (exports.LEADS.most - exports.LEADS.least);
    // (Under this much about it nothing shows, whatever its own: most of the sky, so no more is worked out there.)
    const none = 2 ** exports.LEADS.least;
    for (let y = 0; y < h; y += 1) {
        if (y % 64 === 63)
            yield;
        for (let i = y * w, end = i + w; i < end; i += 1) {
            const all = about[i];
            const own = sheet[i];
            sheet[i] = 0;
            if (all <= none || own <= 0.02)
                continue;
            const weighs = Math.log2(all);
            const thick = Math.log2(own);
            const t = (thick + exports.MAP.crisp * Math.max(0, thick - weighs) - exports.MAP.thin) / span;
            if (t <= 0)
                continue;
            const up = Math.min(1, (weighs - exports.LEADS.least) * rises);
            sheet[i] = exports.LEADS.gain * t ** exports.LEADS.steep * up * up * (3 - 2 * up);
        }
    }
}
