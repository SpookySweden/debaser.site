"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.floorShare = exports.BY = exports.FALLEN = exports.ON_CUBE = exports.FACES = exports.DRY = exports.FADE = exports.LIP = exports.takesOf = exports.IS = exports.EACH = exports.RIMMED = exports.SEA_NET = exports.CLIMATE_DOOR = exports.canShrink = exports.GROWN = void 0;
exports.onCube = onCube;
exports.seaCell = seaCell;
exports.fallAt = fallAt;
exports.moved = moved;
exports.movedBy = movedBy;
/** The one switch. A world keeps what it was made with (`World.seas`). OFF: Luke sees a film first. */
exports.GROWN = { seas: false };
/** The kinds whose seas are judged: those with land of their own making. */
const KINDS = new Set(['temperate', 'ocean', 'desert']);
const canShrink = (w) => w.hasSea && KINDS.has(w.kind);
exports.canShrink = canShrink;
/** The year's warmth (degrees, at the sea's height) and rain (0 to 1) at a place, by the climate of the OLD seas; and that climate made in small steps. Put here by `biome.ts` as it loads (it reads `planet.ts` while it does, so `planet.ts` can't import it). */
exports.CLIMATE_DOOR = { steps: null, at: null };
/** Cells along a side of a cube's face in the seas' net, and with a rim of one round it. */
exports.SEA_NET = 48;
exports.RIMMED = exports.SEA_NET + 2;
/** What is kept of each sea (`Seas.each`): how far it has fallen (heights; 0: it stands), the share of that way down at which its rim of salt begins, how many times less water it has, whether none is left (1), its greatest depth, its whole surface and what is left of it (radians squared), the place of its deepest cell. */
exports.EACH = 10;
exports.IS = { FELL: 0, SALT: 1, LESS: 2, GONE: 3, DEEP: 4, AREA: 5, LEFT: 6, X: 7, Y: 8, Z: 9 };
/** How much more the sun takes where it is warmer: the one curve set by hand. Nothing under 0 degrees, where water lies frozen. */
const TAKES = { from: 0.3, each: 0.028, least: 0.12, most: 1.6, thaws: 3 };
const takesOf = (heat) => (heat <= 0 ? 0 : (heat >= TAKES.thaws ? 1 : heat / TAKES.thaws) * Math.min(TAKES.most, Math.max(TAKES.least, TAKES.from + TAKES.each * heat)));
exports.takesOf = takesOf;
/** The floor's height at the old shore; and the height from which land isn't moved. */
exports.LIP = 0.012;
exports.FADE = 0.08;
/** Dry ground is never lower than this. */
exports.DRY = 1e-4;
/** The cube's faces, as tiles.ts has them: the way each looks, and its two sides. */
exports.FACES = [
    [1, 0, 0, 0, 0, -1, 0, 1, 0],
    [-1, 0, 0, 0, 0, 1, 0, 1, 0],
    [0, 1, 0, 1, 0, 0, 0, 0, -1],
    [0, -1, 0, 1, 0, 0, 0, 0, 1],
    [0, 0, 1, 1, 0, 0, 0, 1, 0],
    [0, 0, -1, -1, 0, 0, 0, 1, 0],
];
/** Which face a place is on (0), and where on it (1, 2: -1 to 1). */
exports.ON_CUBE = new Float64Array(3);
function onCube(x, y, z) {
    const ax = x < 0 ? -x : x;
    const ay = y < 0 ? -y : y;
    const az = z < 0 ? -z : z;
    const face = ax >= ay && ax >= az ? (x >= 0 ? 0 : 1) : ay >= az ? (y >= 0 ? 2 : 3) : z >= 0 ? 4 : 5;
    const n = face < 2 ? ax : face < 4 ? ay : az;
    const f = exports.FACES[face];
    exports.ON_CUBE[0] = face;
    exports.ON_CUBE[1] = (x * f[3] + y * f[4] + z * f[5]) / n;
    exports.ON_CUBE[2] = (x * f[6] + y * f[7] + z * f[8]) / n;
}
/** The rimmed net's cell a place is in. */
function seaCell(x, y, z) {
    onCube(x, y, z);
    const i = Math.min(exports.SEA_NET - 1, Math.floor(((exports.ON_CUBE[1] + 1) / 2) * exports.SEA_NET));
    const j = Math.min(exports.SEA_NET - 1, Math.floor(((exports.ON_CUBE[2] + 1) / 2) * exports.SEA_NET));
    return (exports.ON_CUBE[0] * exports.RIMMED + j + 1) * exports.RIMMED + i + 1;
}
/** What the last `movedBy` found: 0 how far the sea there has fallen, 1 how much of the move the place has, 2 how much of its last water is gone; 3 to 5 and 6 to 8 how the first two change (x, y, z); 9 the height before the move; 10 the sea it is or lies beside (-1: none). Read straight after `sample`. */
exports.FALLEN = new Float64Array(11);
/** The three fields read at a place by a smooth curve through nine cells (a quadratic spline, so no slope shows the net). False: nothing is moved there. */
function fallAt(s, x, y, z, slope) {
    const cell = seaCell(x, y, z);
    exports.FALLEN[10] = s.of[cell];
    if (s.near[cell] === 0) {
        exports.FALLEN[0] = exports.FALLEN[1] = exports.FALLEN[2] = 0;
        return false;
    }
    const o = exports.ON_CUBE[0] * exports.RIMMED * exports.RIMMED;
    const k = cell - o;
    const i = k % exports.RIMMED;
    const u = ((exports.ON_CUBE[1] + 1) / 2) * exports.SEA_NET + 0.5 - i;
    const v = ((exports.ON_CUBE[2] + 1) / 2) * exports.SEA_NET + 0.5 - (k - i) / exports.RIMMED;
    const a0 = 0.5 * (0.5 - u) * (0.5 - u);
    const a1 = 0.75 - u * u;
    const a2 = 0.5 * (0.5 + u) * (0.5 + u);
    const b = [0.5 * (0.5 - v) * (0.5 - v), 0.75 - v * v, 0.5 * (0.5 + v) * (0.5 + v)];
    const c = [v - 0.5, -2 * v, v + 0.5];
    exports.FALLEN.fill(0, 0, 9);
    let lu = 0;
    let lv = 0;
    let ku = 0;
    let kv = 0;
    for (let r = 0; r < 3; r += 1) {
        const at = cell + (r - 1) * exports.RIMMED;
        const l = s.fell[at - 1] * a0 + s.fell[at] * a1 + s.fell[at + 1] * a2;
        const h = s.has[at - 1] * a0 + s.has[at] * a1 + s.has[at + 1] * a2;
        exports.FALLEN[0] += l * b[r];
        exports.FALLEN[1] += h * b[r];
        exports.FALLEN[2] += (s.gone[at - 1] * a0 + s.gone[at] * a1 + s.gone[at + 1] * a2) * b[r];
        if (!slope)
            continue;
        lu += (s.fell[at - 1] * (u - 0.5) - s.fell[at] * 2 * u + s.fell[at + 1] * (u + 0.5)) * b[r];
        ku += (s.has[at - 1] * (u - 0.5) - s.has[at] * 2 * u + s.has[at + 1] * (u + 0.5)) * b[r];
        lv += l * c[r];
        kv += h * c[r];
    }
    if (slope) {
        // (From the face's plane to the ball: a place on it is (right / outward, up / outward).)
        const f = exports.FACES[exports.ON_CUBE[0]];
        const out = (x * f[0] + y * f[1] + z * f[2]) * (2 / exports.SEA_NET);
        const [a, e] = [exports.ON_CUBE[1], exports.ON_CUBE[2]];
        for (let m = 0; m < 3; m += 1) {
            const right = (f[3 + m] - a * f[m]) / out;
            const up = (f[6 + m] - e * f[m]) / out;
            exports.FALLEN[3 + m] = lu * right + lv * up;
            exports.FALLEN[6 + m] = ku * right + kv * up;
        }
    }
    return exports.FALLEN[1] > 1e-9 && exports.FALLEN[0] > 1e-9;
}
/** How the moved height changes with the height before (0), with how far the sea fell (1) and with how much of the move the place has (2). */
exports.BY = new Float64Array(3);
/** The height moved: `h` before, the sea there fallen by `l`, `k` of the move, `gone` of its last water. */
function moved(h, l, k, gone) {
    exports.BY[1] = 0;
    exports.BY[2] = 0;
    const up = exports.LIP * k;
    if (h >= 0) {
        const t = h >= exports.FADE ? 1 : h / exports.FADE;
        const left = 1 - t * t * (3 - 2 * t);
        exports.BY[0] = 1 - (up * 6 * t * (1 - t)) / exports.FADE;
        exports.BY[2] = exports.LIP * left;
        return h + up * left;
    }
    if (h > -l) {
        const t = 1 + h / l;
        exports.BY[0] = up / l;
        exports.BY[1] = (-up * h) / (l * l);
        exports.BY[2] = exports.LIP * t;
        return up * t;
    }
    exports.BY[0] = 1 - gone;
    exports.BY[1] = 1 - gone;
    return (h + l) * (1 - gone);
}
/** A height `h` from before the move at a unit point, moved; its slope in `OUT` 1 to 3 and that of the noise ground in `RAW` turned with it. */
function movedBy(s, x, y, z, h, slope, OUT, RAW) {
    const is = fallAt(s, x, y, z, slope);
    exports.FALLEN[9] = h;
    if (!is)
        return h;
    const to = moved(h, exports.FALLEN[0], exports.FALLEN[1], exports.FALLEN[2]);
    if (slope) {
        for (let m = 0; m < 3; m += 1) {
            const more = exports.BY[1] * exports.FALLEN[3 + m] + exports.BY[2] * exports.FALLEN[6 + m];
            OUT[1 + m] = OUT[1 + m] * exports.BY[0] + more;
            RAW[m] = RAW[m] * exports.BY[0] + more;
        }
    }
    OUT[0] = to;
    return to;
}
const smooth = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
/** Straight after a world's `sample`: how much the place is the floor of a sea that fell, 0 to 1 (its last water too). What the rain must not lift. */
const floorShare = (w) => {
    if (w.seas === undefined || exports.FALLEN[1] < 0.2)
        return 0;
    // (Rounded: a height's last digit differs between browsers, and the land must not hang on it.)
    return Math.floor(smooth(0.2, 0.6, exports.FALLEN[1]) * smooth(0.012, 0, exports.FALLEN[9]) * 1024 + 0.5) / 1024;
};
exports.floorShare = floorShare;
