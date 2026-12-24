"use strict";
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.cellsOf = exports.wholes = exports.alike = exports.WALL2 = exports.WALL = exports.SOFT = exports.SHARP = exports.WORKED = exports.BAYER = exports.halfIm = exports.halfRe = exports.quarterK2 = exports.quarter = exports.lawB = exports.lawA = exports.QH = exports.QW = exports.HALF = exports.HH = exports.HW = exports.wrap = exports.along = exports.through = exports.clamp01 = exports.TAU = exports.SIZE = exports.SH = exports.SW = void 0;
exports.dealt = dealt;
exports.patches = patches;
exports.longOf = longOf;
exports.doubled = doubled;
exports.look = look;
exports.aim = aim;
exports.aimRow = aimRow;
exports.rowOf = rowOf;
exports.aimRound = aimRound;
exports.readRound = readRound;
exports.rowRound = rowRound;
exports.meld = meld;
exports.blend = blend;
exports.slopesOf = slopesOf;
exports.seenAs = seenAs;
const engine_1 = require("../engine");
const layers_1 = require("../seeing/layers");
const cycle_1 = require("./cycle");
/** CYCLICAL OMEGA's hot soup, the grid it is worked out on (`soup.ts`, and its end, `clearing.ts`): 256 by 128 squares over the universe, going round both ways. */
exports.SW = 256;
exports.SH = 128;
exports.SIZE = exports.SW * exports.SH;
exports.TAU = Math.PI * 2;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
exports.clamp01 = clamp01;
/** How far through a stretch, eased. */
const through = (f, [a, b]) => (0, cycle_1.ease)((0, exports.clamp01)((f - a) / (b - a)));
exports.through = through;
/** The same, even. */
const along = (f, [a, b]) => (0, exports.clamp01)((f - a) / (b - a));
exports.along = along;
const wrap = (v, span) => v - span * Math.round(v / span);
exports.wrap = wrap;
function dealt(a, b, c) {
    let v = Math.imul(a ^ 0x51ed270b, 0x9e3779b1) ^ Math.imul(b + 0x2545f491, 0x85ebca6b) ^ Math.imul(c + 0x3ad8025f, 0xc2b2ae35);
    v = Math.imul(v ^ (v >>> 15), 0x2c1b3c6d);
    v = Math.imul(v ^ (v >>> 12), 0x297a2d39);
    return ((v ^ (v >>> 15)) >>> 0) / 4294967296;
}
/** Smooth noise that goes round, `cols` by `rows` patches over the universe, 0 to 1. */
function patches(cols, rows, seed) {
    const at = Float32Array.from({ length: cols * rows }, (_, i) => dealt(i % cols, Math.floor(i / cols), seed));
    return (x, y) => {
        const [gx, gy] = [(x / exports.SW) * cols, (y / exports.SH) * rows];
        const [ix, iy] = [Math.floor(gx), Math.floor(gy)];
        const [tx, ty] = [(0, cycle_1.ease)(gx - ix), (0, cycle_1.ease)(gy - iy)];
        const get = (a, b) => at[((((iy + b) % rows) + rows) % rows) * cols + ((((ix + a) % cols) + cols) % cols)];
        const a = get(0, 0) + (get(1, 0) - get(0, 0)) * tx;
        const b = get(0, 1) + (get(1, 1) - get(0, 1)) * tx;
        return a + (b - a) * ty;
    };
}
/**
 * The waves are put back together on a grid of half the squares each way (nothing it carries is smaller than two of them, and it is a
 * fifth of the work), then doubled. Two laws by a wave's size, worked out for a quarter of the waves: the rest mirror them.
 */
exports.HW = exports.SW / 2;
exports.HH = exports.SH / 2;
exports.HALF = exports.HW * exports.HH;
exports.QW = exports.HW / 2 + 1;
exports.QH = exports.HH / 2 + 1;
exports.lawA = new Float64Array(exports.QW * exports.QH);
exports.lawB = new Float64Array(exports.QW * exports.QH);
exports.quarter = Uint16Array.from({ length: exports.HALF }, (_, i) => Math.min(Math.floor(i / exports.HW), exports.HH - Math.floor(i / exports.HW)) * exports.QW + Math.min(i % exports.HW, exports.HW - (i % exports.HW)));
exports.quarterK2 = Float64Array.from({ length: exports.QW * exports.QH }, (_, q) => ((exports.TAU * (q % exports.QW)) / exports.SW) ** 2 + ((exports.TAU * Math.floor(q / exports.QW)) / exports.SH) ** 2);
exports.halfRe = new Float64Array(exports.HALF);
exports.halfIm = new Float64Array(exports.HALF);
/** The long waves alone of a whole grid's (its values come out as the whole grid's own). */
function longOf(all) {
    return Float64Array.from({ length: exports.HALF }, (_, i) => {
        const [x, y] = [i % exports.HW, Math.floor(i / exports.HW)];
        if (x === exports.HW / 2 || y === exports.HH / 2)
            return 0;
        return all[(y < exports.HH / 2 ? y : y + exports.HH) * exports.SW + (x < exports.HW / 2 ? x : x + exports.HW)] / 4;
    });
}
/** A half grid doubled, each square between by the four about it, first along and then down. */
function doubled(from, by, to) {
    for (let y = 0; y < exports.HH; y += 1) {
        const r = y * exports.HW;
        const out = y * 2 * exports.SW;
        for (let x = 0; x < exports.HW; x += 1) {
            const here = from[r + x];
            to[out + x * 2] = here * by;
            to[out + x * 2 + 1] = ((here + from[r + ((x + 1) & (exports.HW - 1))]) * 0.5625 - (from[r + ((x - 1) & (exports.HW - 1))] + from[r + ((x + 2) & (exports.HW - 1))]) * 0.0625) * by;
        }
    }
    for (let y = 0; y < exports.HH; y += 1) {
        const b = y * 2 * exports.SW;
        const a = ((y * 2 - 2) & (exports.SH - 1)) * exports.SW;
        const c = ((y * 2 + 2) & (exports.SH - 1)) * exports.SW;
        const d = ((y * 2 + 4) & (exports.SH - 1)) * exports.SW;
        const out = b + exports.SW;
        for (let x = 0; x < exports.SW; x += 1)
            to[out + x] = (to[b + x] + to[c + x]) * 0.5625 - (to[a + x] + to[d + x]) * 0.0625;
    }
}
exports.BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
/** What has been worked out since it was last set to nought (`Temp/SOUP-FAST/work.cjs` counts it): places a look was aimed at, places a field was read at, and times the fields themselves were made. */
exports.WORKED = { aimed: 0, read: 0, made: 0 };
/** On the map: which squares the cells of a row lie between, and how far along; and the two rows of squares a row of cells lies between. */
const newAims = (w) => ({ w, h: 0, a: new Int32Array(w), b: new Int32Array(w), t: new Float32Array(w), ra: 0, rb: 0, ty: 0 });
/** Two looks at once can be aimed: the one after `look(n)`. */
const looks = [newAims(0), newAims(0)];
let looking = 0;
let aims = looks[0];
function look(n) {
    looking = n;
    aims = looks[n];
}
const along256 = new Float32Array(exports.SW);
/** Says which picture the rows after it are of (the map; from inside: `aimRound`). */
function aim(view, w, h) {
    if (aims.w !== w)
        aims = looks[looking] = newAims(w);
    aims.h = h;
    const { a, b, t } = aims;
    for (let x = 0; x < w; x += 1) {
        const u = view.cx + (x + 0.5 - w / 2) / view.s;
        const gx = (u - Math.floor(u)) * exports.SW - 0.5;
        const x0 = Math.floor(gx);
        a[x] = x0 & (exports.SW - 1);
        b[x] = (x0 + 1) & (exports.SW - 1);
        t[x] = gx - x0;
    }
    exports.WORKED.aimed += w;
}
/** The row after `aim`. */
function aimRow(view, y) {
    const v = (view.cy + (y + 0.5 - aims.h / 2) / view.s) * 2;
    const gy = (v - Math.floor(v)) * exports.SH - 0.5;
    const y0 = Math.floor(gy);
    aims.ra = (y0 & (exports.SH - 1)) * exports.SW;
    aims.rb = ((y0 + 1) & (exports.SH - 1)) * exports.SW;
    aims.ty = gy - y0;
}
/** A field along that row, between its squares, a cell each (or every `every`th alone). */
function rowOf(field, out, every = 1) {
    const { w, a, b, t, ra, rb, ty } = aims;
    // (The screen's row has its own row of the squares first, then only goes along it.)
    for (let x = 0; x < exports.SW; x += 1) {
        const top = field[ra + x];
        along256[x] = top + (field[rb + x] - top) * ty;
    }
    for (let x = 0; x < w; x += every) {
        const v = along256[a[x]];
        out[x] = v + (along256[b[x]] - v) * t[x];
    }
    exports.WORKED.read += exports.SW + Math.ceil(w / every);
}
/* ---------------------------------------------------------------- from inside: a coarse net of looks */
/** Squares a radian, both ways; from how high (the sine) the poles' own lie takes over, and by where it has. */
const ROUND = (2 * exports.SW) / exports.TAU;
const CAPS = [0.62, 0.86];
/** From inside, which way a cell looks is worked out every this many cells, both ways (and only when the head turns), and runs straight between. */
const EVERY = 8;
const newLooks = (w, h) => {
    // (From a net's first knot, before the picture, to its last, past it.)
    const wide = Math.ceil((w + 4 * EVERY) / EVERY) + 1;
    const tall = Math.ceil((h + 4 * EVERY) / EVERY) + 1;
    const make = (n = wide * tall) => new Float64Array(n);
    return { key: '', w, h, wide, tall, yaw: make(), high: make(), capX: make(), capY: make(), much: make(), line: [0, 1, 2, 3, 4].map(() => make(wide)) };
};
let round = newLooks(0, 0);
/** An arrow's way, -PI to PI, to a hundred-thousandth: many times as quick as the exact one. */
function wayTo(y, x) {
    const ax = x < 0 ? -x : x;
    const ay = y < 0 ? -y : y;
    const r = ax > ay ? ay / ax : ax / (ay + 1e-30);
    const r2 = r * r;
    const q = r * (0.999866 + r2 * (-0.3302995 + r2 * (0.180141 + r2 * (-0.085133 + r2 * 0.0208351))));
    const up = ax > ay ? q : Math.PI / 2 - q;
    const way = x < 0 ? Math.PI - up : up;
    return y < 0 ? -way : way;
}
/** Which way each eighth cell looks: turn, height, where it lies over a pole, and how much of that it takes. */
function lookRound(view, w, h) {
    const { focal, fx, fy, fz, rx, ry, rz, ux, uy, uz } = view.eye;
    if (round.w !== w || round.h !== h)
        round = newLooks(w, h);
    const key = `${focal} ${fx} ${fy} ${fz} ${rx} ${ry} ${rz} ${ux} ${uy} ${uz}`;
    if (round.key === key)
        return;
    round.key = key;
    const { wide, tall, yaw, high, capX, capY, much } = round;
    for (let j = 0, n = 0; j < tall; j += 1) {
        const up = (h / 2 - (j - 1) * EVERY - 0.5) / focal;
        for (let i = 0; i < wide; i += 1, n += 1) {
            const right = ((i - 1) * EVERY + 0.5 - w / 2) / focal;
            const dx = fx + rx * right + ux * up;
            const dy = fy + ry * right + uy * up;
            const dz = fz + rz * right + uz * up;
            const flat = Math.sqrt(dx * dx + dz * dz);
            yaw[n] = wayTo(dx, dz);
            high[n] = wayTo(dy, flat);
            // (Over a pole: as far from its middle as it is from straight up.)
            const out = (Math.PI / 2 - Math.abs(high[n])) / (flat + 1e-9);
            capX[n] = dx * out;
            capY[n] = dz * out;
            much[n] = (0, cycle_1.ease)((0, exports.clamp01)((Math.abs(dy) / Math.sqrt(flat * flat + dy * dy) - CAPS[0]) / (CAPS[1] - CAPS[0])));
        }
    }
    exports.WORKED.aimed += wide * tall;
}
const newNet = (w, h, step) => {
    const [wide, tall] = [Math.floor((w - 1) / step) + 4, Math.floor((h - 1) / step) + 4];
    const floats = () => new Float32Array(wide * tall);
    return { step, w, h, wide, tall, band: new Uint16Array(wide * tall), bandX: floats(), bandY: floats(), cap: new Uint16Array(wide * tall), capX: floats(), capY: floats(), much: floats(), capped: false, reads: [], line: new Float64Array(wide) };
};
/** The nets a picture can need at once: what is sharp about you; what is soft (`SOFT`); the far wall, whose lumps are finer, at two sizes. */
_a = [0, 1, 2, 3], exports.SHARP = _a[0], exports.SOFT = _a[1], exports.WALL = _a[2], exports.WALL2 = _a[3];
const nets = [];
/** How many cells there are to a knot, each way, by how many cells wide a square is seen there: never so few knots that a lump or a thread is lost between them (but the wall, at its finest and by then dim, never more than every other cell). */
const stepOf = (net, cells) => (net === exports.SOFT ? Math.max(1, Math.min(EVERY, Math.floor(cells * 2.5))) : net === exports.SHARP ? Math.max(1, Math.min(EVERY, Math.floor(cells * 0.8))) : Math.max(2, Math.min(EVERY, Math.ceil(cells))));
/** Says how one looks, from inside, on one of the nets. */
function aimRound(net, view, w, h) {
    lookRound(view, w, h);
    const by = ROUND * (view.turns ?? 1);
    const step = stepOf(net, view.eye.focal / by);
    let to = nets[net];
    if (to === undefined || to.w !== w || to.h !== h || to.step !== step)
        nets[net] = to = newNet(w, h, step);
    to.capped = false;
    const { wide, tall, band, bandX, bandY, cap, capX, capY, much } = to;
    const { yaw, high, line } = round;
    const [yaws, highs, capXs, capYs, muches] = line;
    // (So many times round again that nothing is under nought, and a whole number is only cut short.)
    const fromX = (view.cx - Math.floor(view.cx)) * exports.SW - 0.5 + exports.SW * 64;
    const fromY = (view.cy * 2 - Math.floor(view.cy * 2)) * exports.SH - 0.5 + exports.SH * 64;
    for (let j = 0, n = 0; j < tall; j += 1) {
        const down = (j - 1) * step + EVERY;
        const r = Math.floor(down / EVERY);
        const t = down / EVERY - r;
        const a = r * round.wide;
        const b = a + round.wide;
        let polar = false;
        for (let i = 0; i < round.wide; i += 1) {
            yaws[i] = yaw[a + i] + (0, exports.wrap)(yaw[b + i] - yaw[a + i], exports.TAU) * t;
            highs[i] = high[a + i] + (high[b + i] - high[a + i]) * t;
            muches[i] = round.much[a + i] + (round.much[b + i] - round.much[a + i]) * t;
            if (muches[i] > 0)
                polar = true;
        }
        if (polar)
            for (let i = 0; i < round.wide; i += 1) {
                capXs[i] = round.capX[a + i] + (round.capX[b + i] - round.capX[a + i]) * t;
                capYs[i] = round.capY[a + i] + (round.capY[b + i] - round.capY[a + i]) * t;
            }
        if (polar)
            to.capped = true;
        for (let i = 0; i < wide; i += 1, n += 1) {
            const on = (i - 1) * step + EVERY;
            const k = (on / EVERY) | 0;
            const s = on / EVERY - k;
            const turn = yaws[k + 1] - yaws[k];
            const gx = fromX + (yaws[k] + (turn > Math.PI ? turn - exports.TAU : turn < -Math.PI ? turn + exports.TAU : turn) * s) * by;
            const lift = highs[k] + (highs[k + 1] - highs[k]) * s;
            const gy = fromY - lift * by;
            const ix = gx | 0;
            const iy = gy | 0;
            band[n] = (iy & (exports.SH - 1)) * exports.SW + (ix & (exports.SW - 1));
            bandX[n] = gx - ix;
            bandY[n] = gy - iy;
            if (!polar) {
                much[n] = 0;
                continue;
            }
            much[n] = muches[k] + (muches[k + 1] - muches[k]) * s;
            // (The two poles look at two places.)
            const px = fromX + (capXs[k] + (capXs[k + 1] - capXs[k]) * s) * by + (lift < 0 ? exports.SW / 2 : 0);
            const py = fromY + (capYs[k] + (capYs[k + 1] - capYs[k]) * s) * by;
            const jx = px | 0;
            const jy = py | 0;
            cap[n] = (jy & (exports.SH - 1)) * exports.SW + (jx & (exports.SW - 1));
            capX[n] = px - jx;
            capY[n] = py - jy;
        }
    }
}
/** A field between its squares. */
function between(field, at, tx, ty) {
    const next = (at & ~(exports.SW - 1)) | ((at + 1) & (exports.SW - 1));
    const a = field[at];
    const c = field[(at + exports.SW) & (exports.SIZE - 1)];
    const top = a + (field[next] - a) * tx;
    return top + (c + (field[(next + exports.SW) & (exports.SIZE - 1)] - c) * tx - top) * ty;
}
/** A field read at a net's knots, kept as its `slot`th. */
function readRound(net, slot, field) {
    var _a;
    const from = nets[net];
    const { band, bandX, bandY, cap, capX, capY, much, capped } = from;
    const out = ((_a = from.reads)[slot] ?? (_a[slot] = new Float32Array(band.length)));
    if (!capped)
        for (let n = 0; n < out.length; n += 1)
            out[n] = between(field, band[n], bandX[n], bandY[n]);
    else
        for (let n = 0; n < out.length; n += 1) {
            const part = much[n];
            if (part >= 1)
                out[n] = between(field, cap[n], capX[n], capY[n]);
            else {
                const v = between(field, band[n], bandX[n], bandY[n]);
                out[n] = part > 0 ? v + (between(field, cap[n], capX[n], capY[n]) - v) * part : v;
            }
        }
    exports.WORKED.read += out.length;
}
/** What was read there along row `y` of the picture, a cell each: a curve through the knots (straight lines from one to the next would show as creases). */
function rowRound(net, slot, y, out) {
    const { step, w, wide, reads, line } = nets[net];
    const from = reads[slot];
    const j = Math.floor(y / step);
    const v = y / step - j;
    const r = (j + 1) * wide;
    if (v === 0)
        for (let i = 0; i < wide; i += 1)
            line[i] = from[r + i];
    else {
        const a = v * (-0.5 + v * (1 - 0.5 * v));
        const b = 1 + v * v * (-2.5 + 1.5 * v);
        const c = v * (0.5 + v * (2 - 1.5 * v));
        const d = v * v * (-0.5 + 0.5 * v);
        for (let i = 0; i < wide; i += 1)
            line[i] = from[r - wide + i] * a + from[r + i] * b + from[r + wide + i] * c + from[r + 2 * wide + i] * d;
    }
    if (step === 1)
        for (let x = 0; x < w; x += 1)
            out[x] = line[x + 1];
    else if (step === 2) {
        const pairs = w >> 1;
        for (let i = 0; i < pairs; i += 1) {
            out[2 * i] = line[i + 1];
            out[2 * i + 1] = (line[i + 1] + line[i + 2]) * 0.5625 - (line[i] + line[i + 3]) * 0.0625;
        }
        if (w & 1)
            out[w - 1] = line[pairs + 1];
    }
    else {
        // (Along each stretch by sums alone: how much it goes up a cell, how much that does, and that.)
        const e = 1 / step;
        for (let i = 0, x = 0; x < w; i += 1) {
            const p = line[i];
            const q = line[i + 1];
            const s = line[i + 2];
            const t = line[i + 3];
            const c1 = 0.5 * (s - p) * e;
            const c2 = (p - 2.5 * q + 2 * s - 0.5 * t) * e * e;
            const c3 = (1.5 * (q - s) + 0.5 * (t - p)) * e * e * e;
            let now = q;
            let goes = c1 + c2 + c3;
            let bends = 2 * c2 + 6 * c3;
            for (const end = Math.min(w, x + step); x < end; x += 1) {
                out[x] = now;
                now += goes;
                goes += bends;
                bends += 6 * c3;
            }
        }
    }
}
/** Whether two nets have their knots in the same cells; then what was read first on one can be made part of the way to the other's there, not cell by cell. */
const alike = (a, b) => nets[a]?.step === nets[b]?.step;
exports.alike = alike;
function meld(net, other, part) {
    const [a, b] = [nets[net].reads[0], nets[other].reads[0]];
    for (let n = 0; n < a.length; n += 1)
        a[n] += (b[n] - a[n]) * part;
}
/** Part of the way (0 to 256) from one ink to another, in whole numbers: a cell's share of what `mix` costs is a fifth. */
function blend(from, to, part) {
    const rest = 256 - part;
    const red = (Math.imul(from & 0xff00ff, rest) + Math.imul(to & 0xff00ff, part) + 0x800080) >>> 8;
    const green = (Math.imul((from >>> 8) & 0xff, rest) + Math.imul((to >>> 8) & 0xff, part) + 0x80) & 0xff00;
    return (red & 0xff00ff) | green | 0xff000000;
}
/** The same cells, as numbers a loop can hold without a box for each. */
const wholes = (pixels) => new Int32Array(pixels.buffer, pixels.byteOffset, pixels.length);
exports.wholes = wholes;
/** Which way a field rises along that row, every other cell (over two squares). */
function slopesOf(field, across, down) {
    const { a, ra, rb } = aims;
    const [up, low] = [(ra - exports.SW + exports.SIZE) % exports.SIZE, (rb + exports.SW) % exports.SIZE];
    for (let x = 0; x < aims.w; x += 2) {
        const g = a[x];
        across[x] = (field[ra + ((g + 2) & (exports.SW - 1))] - field[ra + ((g - 2) & (exports.SW - 1))]) / 4;
        down[x] = (field[low + g] - field[up + g]) / 3;
    }
}
/** How many cells wide a square is seen on the map. */
const cellsOf = (view) => view.s / exports.SW;
exports.cellsOf = cellsOf;
/**
 * FOUR WAYS OF SEEING: what a layer makes of the soup's light (an ink, seen through it). NATURAL: as it is. GASES: its filters let through one narrow
 * line of hydrogen and little else, so all of it is a dim gold. HEAT: as it is, but cooling later (`soup.ts`, `LAGS`): infrared goes on seeing
 * what has gone orange to the eye. (WEIGHT asks nothing here: `seeing/weigh-web.ts` puts light on its own scale.)
 */
function seenAs(ink, palette, ground) {
    if (layers_1.SEEING.layer !== 'gases')
        return ink;
    const light = (0.2126 * (ink & 255) + 0.7152 * ((ink >>> 8) & 255) + 0.0722 * ((ink >>> 16) & 255)) / 255;
    return (0, engine_1.mix)(ground, (0, engine_1.mix)((0, engine_1.dye)(palette, 'tangerine'), (0, engine_1.dye)(palette, 'daffodil'), 0.5), 0.62 * light * light);
}
