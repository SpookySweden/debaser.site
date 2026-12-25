"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onNet = exports.SHARE = exports.FOUR = exports.WHO = exports.ON = exports.faceIn = exports.nameOf = exports.SIZE = exports.ACROSS = exports.DEEPEST = exports.FINEST = exports.NAMES = exports.BAND = exports.KEEPS = exports.GROWS = exports.EDGE = exports.PAD = exports.CORE = exports.NET = void 0;
exports.whereIs = whereIs;
exports.onFace = onFace;
exports.cellAt = cellAt;
exports.pieceAt = pieceAt;
exports.whoAt = whoAt;
exports.netAt = netAt;
/**
 * The ball cut in pieces: three finenesses, each four times finer or more than the one before (WORLD the whole ball as one net, then REGION and
 * COUNTRY pieces), and who has a say at a place. Only where things are: no land is read here.
 * WORLD LADDER: and five more under them, each four times finer (`deep.ts`, `docs/lanes/world-ladder/PIECE.md`).
 */
const tiles_1 = require("../tiles");
const grid_1 = require("./grid");
/** Cells along a side of a cube's face in the whole world's net. */
exports.NET = 96;
/** Samples along a piece's side; how many more are grown all round it and thrown away; how many of those are kept for its neighbours' and children's sake. */
exports.CORE = 128;
exports.PAD = 24;
exports.EDGE = 16;
/** A piece as it is grown, and as it is kept. */
exports.GROWS = exports.CORE + 2 * exports.PAD;
exports.KEEPS = exports.CORE + 2 * exports.EDGE;
/** Neighbours are blended over this many samples to either side of their joint. */
exports.BAND = 10;
exports.NAMES = ['WORLD', 'REGION', 'COUNTRY', 'DISTRICT', 'VALE', 'PARISH', 'FARM', 'FIELD', 'METRE'];
/** COUNTRY, the finest the rain itself makes. Under it lies the world's own fine noise; with `GROWN.deep` the ladder's land, down to `DEEPEST`. */
exports.FINEST = 2;
exports.DEEPEST = 7;
/** (METRE, 1.5 m a sample, has its name and its place here; its land is another's to make.) */
/** Pieces along a face's side at each fineness. */
exports.ACROSS = [1, 4, 16, 64, 256, 1024, 4096, 16384, 65536];
/** A sample's size at each (radians, at a face's middle). */
exports.SIZE = exports.ACROSS.map((n, l) => (l === 0 ? 2 / exports.NET : 2 / n / exports.CORE));
/** A piece's name: its fineness, face and place there, in one whole number. REGION and COUNTRY have the small numbers they always had; the ladder's are greater than any int32 and under 2^38 (no bit sums on them). */
const PLACES = 65536;
const OLD = (exports.FINEST + 1) * 6 * 64 * 64;
const nameOf = (l, f, i, j) => (l <= exports.FINEST ? ((l * 6 + f) * 64 + i) * 64 + j : ((l * 6 + f) * PLACES + i) * PLACES + j);
exports.nameOf = nameOf;
const faceIn = (name) => Math.floor(name < OLD ? name / 4096 : name / (PLACES * PLACES)) % 6;
exports.faceIn = faceIn;
function whereIs(name) {
    const places = name < OLD ? 64 : PLACES;
    const j = name % places;
    const i = Math.floor(name / places) % places;
    const lf = Math.floor(name / (places * places));
    const l = Math.floor(lf / 6);
    const side = 2 / exports.ACROSS[l];
    return { l, f: lf % 6, i, j, a0: -1 + i * side, b0: -1 + j * side, side };
}
/** Each face's outward, right and up. */
const AXES = Array.from({ length: 6 }, (_, f) => {
    const P = new Float64Array(3);
    const at = (a, b) => {
        (0, tiles_1.facePoint)(f, a, b, P);
        return [...P];
    };
    const out = at(0, 0);
    return [out, at(1, 0).map((v, k) => Math.round(v * Math.SQRT2 - out[k])), at(0, 1).map((v, k) => Math.round(v * Math.SQRT2 - out[k]))].flat();
});
/** Where a place lies on a face's own plane, though it be past that face's edge: into `ON`. */
exports.ON = new Float64Array(2);
function onFace(f, x, y, z) {
    const e = AXES[f];
    const d = x * e[0] + y * e[1] + z * e[2];
    exports.ON[0] = (x * e[3] + y * e[4] + z * e[5]) / d;
    exports.ON[1] = (x * e[6] + y * e[7] + z * e[8]) / d;
}
const inRow = (v, t) => {
    const i = Math.floor(((v + 1) / 2) * t);
    return i < 0 ? 0 : i >= t ? t - 1 : i;
};
/** The net's cell a place is in; the piece of a fineness it is in. */
function cellAt(x, y, z) {
    (0, tiles_1.faceOf)(x, y, z);
    return (tiles_1.FA[0] * exports.NET + inRow(tiles_1.FA[2], exports.NET)) * exports.NET + inRow(tiles_1.FA[1], exports.NET);
}
function pieceAt(l, x, y, z) {
    (0, tiles_1.faceOf)(x, y, z);
    return (0, exports.nameOf)(l, tiles_1.FA[0], inRow(tiles_1.FA[1], exports.ACROSS[l]), inRow(tiles_1.FA[2], exports.ACROSS[l]));
}
/** Who has a say at a place: up to four pieces, where in each (samples of a KEPT piece), and how much. Read straight after `whoAt`. */
exports.WHO = { name: new Float64Array(4), x: new Float64Array(4), y: new Float64Array(4), k: new Float64Array(4) };
const P = new Float64Array(3);
let many = 0;
function ask(l, f, a, b, k, x, y, z) {
    if (k <= 0)
        return;
    (0, tiles_1.facePoint)(f, a, b, P);
    (0, tiles_1.faceOf)(P[0], P[1], P[2]);
    const g = tiles_1.FA[0];
    const i = inRow(tiles_1.FA[1], exports.ACROSS[l]);
    const j = inRow(tiles_1.FA[2], exports.ACROSS[l]);
    const name = (0, exports.nameOf)(l, g, i, j);
    const side = 2 / exports.ACROSS[l];
    onFace(g, x, y, z);
    const u = ((exports.ON[0] + 1 - i * side) / side) * exports.CORE + exports.EDGE;
    const v = ((exports.ON[1] + 1 - j * side) / side) * exports.CORE + exports.EDGE;
    if (name === exports.WHO.name[0] || u < 0 || v < 0 || u > exports.KEEPS - 1 || v > exports.KEEPS - 1) {
        exports.WHO.k[0] += k;
        return;
    }
    exports.WHO.name[many] = name;
    exports.WHO.x[many] = u;
    exports.WHO.y[many] = v;
    exports.WHO.k[many] = k;
    many += 1;
}
/** One piece, but near a joint two, at a corner up to four: how many. Its own piece is the first. */
function whoAt(l, x, y, z) {
    (0, tiles_1.faceOf)(x, y, z);
    const f = tiles_1.FA[0];
    const a = tiles_1.FA[1];
    const b = tiles_1.FA[2];
    const t = exports.ACROSS[l];
    const side = 2 / t;
    const i = inRow(a, t);
    const j = inRow(b, t);
    const u = ((a + 1 - i * side) / side) * exports.CORE;
    const v = ((b + 1 - j * side) / side) * exports.CORE;
    exports.WHO.name[0] = (0, exports.nameOf)(l, f, i, j);
    exports.WHO.x[0] = u + exports.EDGE;
    exports.WHO.y[0] = v + exports.EDGE;
    exports.WHO.k[0] = 1;
    many = 1;
    const dx = u < exports.BAND ? -1 : u > exports.CORE - exports.BAND ? 1 : 0;
    const dy = v < exports.BAND ? -1 : v > exports.CORE - exports.BAND ? 1 : 0;
    if (dx === 0 && dy === 0)
        return 1;
    const inX = dx === 0 ? 1 : (0, grid_1.smooth)(-exports.BAND, exports.BAND, dx < 0 ? u : exports.CORE - u);
    const inY = dy === 0 ? 1 : (0, grid_1.smooth)(-exports.BAND, exports.BAND, dy < 0 ? v : exports.CORE - v);
    exports.WHO.k[0] = inX * inY;
    const step = side * 0.02;
    const pa = dx < 0 ? -1 + i * side - step : -1 + (i + 1) * side + step;
    const pb = dy < 0 ? -1 + j * side - step : -1 + (j + 1) * side + step;
    if (dx !== 0)
        ask(l, f, pa, b, (1 - inX) * inY, x, y, z);
    if (dy !== 0)
        ask(l, f, a, pb, inX * (1 - inY), x, y, z);
    if (dx !== 0 && dy !== 0)
        ask(l, f, pa, pb, (1 - inX) * (1 - inY), x, y, z);
    return many;
}
/** The net read smoothly at a place: its four cells and their shares, read straight after `netAt`. */
exports.FOUR = new Int32Array(4);
exports.SHARE = new Float64Array(4);
function netAt(x, y, z) {
    (0, tiles_1.faceOf)(x, y, z);
    const f = tiles_1.FA[0];
    const u = ((tiles_1.FA[1] + 1) / 2) * exports.NET - 0.5;
    const v = ((tiles_1.FA[2] + 1) / 2) * exports.NET - 0.5;
    const i = Math.floor(u);
    const j = Math.floor(v);
    for (let k = 0; k < 4; k += 1) {
        const a = i + (k & 1);
        const b = j + (k >> 1);
        if (a >= 0 && b >= 0 && a < exports.NET && b < exports.NET)
            exports.FOUR[k] = (f * exports.NET + b) * exports.NET + a;
        else {
            (0, tiles_1.facePoint)(f, ((a + 0.5) / exports.NET) * 2 - 1, ((b + 0.5) / exports.NET) * 2 - 1, P);
            exports.FOUR[k] = cellAt(P[0], P[1], P[2]);
        }
        exports.SHARE[k] = ((k & 1) === 1 ? u - i : 1 - u + i) * (k >> 1 === 1 ? v - j : 1 - v + j);
    }
}
const onNet = (g) => g[exports.FOUR[0]] * exports.SHARE[0] + g[exports.FOUR[1]] * exports.SHARE[1] + g[exports.FOUR[2]] * exports.SHARE[2] + g[exports.FOUR[3]] * exports.SHARE[3];
exports.onNet = onNet;
