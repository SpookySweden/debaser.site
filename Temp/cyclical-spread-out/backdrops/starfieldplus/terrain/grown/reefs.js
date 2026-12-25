"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onIsle = exports.onRim = exports.LIES = exports.LAID = exports.STRIDE = exports.FIELDS = exports.lit = exports.GROWN = void 0;
exports.seaWarmth = seaWarmth;
exports.reefSteps = reefSteps;
exports.nearIsle = nearIsle;
exports.reefsAt = reefsAt;
/**
 * REEFS AND RINGS (Luke, 2026-12-23, of ten lands, the seventh "reefs on sinking islands": "i like all"; docs/lanes/reefs/): strings of islands across the
 * open sea, from a green peak to an empty ring, and a pale line of reef along warm coasts.
 *
 * ONE CAUSE makes a string: a hot place under a floor that drifts over it. It makes one island after another, and each sinks as it is carried off. Coral
 * grows up to the light where the shore lay when the island was young, and stays there (Darwin, 1842): so a young peak has a fringe, an older one a
 * lagoon round a smaller hill, the oldest only the ring. Along a string only the AGE changes; size, height and outline are each island's own.
 * Coral lives in warm water only. How warm it is, is asked ONCE for an island, at its middle: asked place by place it sliced rings off straight.
 *
 * THE SHAPE is laid over the ground (`reefsAt`, asked by planet.ts's `sampleRaw`): the higher of the ground, the hill and what the coral built. So no land
 * goes under for it. The slope is the height's own. Everything thin sinks with the footprint before it is thinner than two samples.
 *
 * What decides land uses only `+ - * /`, `floor`, `sqrt` and the world's own noise; `cos` and `sin` lay the islands once, rounded to millionths.
 */
const drowned_1 = require("../drowned");
const eye_1 = require("../eye");
const noise_1 = require("../noise");
const seas_1 = require("./seas");
/** The one switch. A world keeps what it was when it was made (`World.reefs`). */
exports.GROWN = { reefs: false };
const smooth = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
};
const smoothSlope = (edge0, edge1, x) => {
    const t = (x - edge0) / (edge1 - edge0);
    return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (edge1 - edge0);
};
const fixed = (v) => Math.round(v * 1e6) / 1e6;
/* ------------------------------------------------------------------ how warm the water is */
/** Coral lives from this many degrees, and everywhere over that many. */
const CORAL_FROM = 19;
const CORAL_FULL = 23;
const lit = (heat) => smooth(CORAL_FROM, CORAL_FULL, heat);
exports.lit = lit;
/** Under this share of full life an island's coral never kept up at all; from it on it is low and thin, never a ring with a dark moat. */
const KEEPS_UP = 0.3;
/** (The numbers biome.ts makes a world's climate of: asked here before there is a climate, which is made from the heights. The check holds the two together: WARMTH.) */
const HELD_BETWEEN = { ocean: [10, 22], temperate: [8, 20], drowned: [20, 28] };
const POLE_EXTRA = 6;
const HEAT = new Float64Array(4);
/** The year's mean warmth of the sea at a place (biome.ts `climateAt` at a height under 0), into HEAT with its slope. */
function seaWarmth(w, R, x, y, z, slope) {
    const n = (0, noise_1.snoise)(w.warpNoise, x * 6 + 11.1, y * 6 - 4.4, z * 6 + 2.7, slope);
    HEAT[1] = 18 * noise_1.GRAD[0];
    HEAT[2] = 18 * noise_1.GRAD[1];
    HEAT[3] = 18 * noise_1.GRAD[2];
    const slow = (0, noise_1.snoise)(w.contNoise, x * 2.2 - 7.7, y * 2.2 + 3.1, z * 2.2 + 5.5, slope);
    for (let m = 0; m < 3; m += 1)
        HEAT[m + 1] += 7 * 2.2 * noise_1.GRAD[m];
    const mid = (0, noise_1.snoise)(w.hillNoise, x * 4.5 + 1.9, y * 4.5 - 6.2, z * 4.5 + 3.3, slope);
    for (let m = 0; m < 3; m += 1)
        HEAT[m + 1] += 18 * noise_1.GRAD[m];
    const fine = (0, noise_1.snoise)(w.ridgeNoise, x * 15 - 3.3, y * 15 + 9.9, z * 15 - 1.4, slope);
    for (let m = 0; m < 3; m += 1)
        HEAT[m + 1] = 0.75 * (HEAT[m + 1] + 37.5 * noise_1.GRAD[m]);
    let t = 3 * n + 7 * slow + 4 * mid + 2.5 * fine;
    if (R.eyed) {
        const mu = (0, eye_1.eyeMu)(x);
        t += (0, eye_1.eyeHeat)(R.mean, mu);
        HEAT[1] += 0.75 * ((0, eye_1.eyeHeat)(R.mean, (0, eye_1.eyeMu)(x + 1e-4)) - (0, eye_1.eyeHeat)(R.mean, (0, eye_1.eyeMu)(x - 1e-4))) * 5000;
    }
    else {
        const y2 = y * y;
        t += R.base - R.fall * y2 - POLE_EXTRA * y2 * y2 * y2;
        HEAT[2] -= 0.75 * (2 * R.fall * y + 6 * POLE_EXTRA * y2 * y2 * y);
    }
    HEAT[0] = 0.75 * t + 0.25 * R.mean;
    return HEAT[0];
}
/* ------------------------------------------------------------------ the strings, laid once */
/** An island's numbers: its middle, its size (radians), what its age has taken of its height, its height when young, how well its coral lives (0 none), where its first shore was (in its sizes), how wide its rim is (so too), its crest and how much higher its banks lie, its lagoon's floor, how ragged it is, the way it is drawn in and by how much, its own number, its age, the square of its reach, and what its outline's noise is on the whole (taken off again, so an island is as large as its size says). */
exports.FIELDS = { x: 0, y: 1, z: 2, r: 3, gone: 4, tall: 5, coral: 6, shore: 7, wide: 8, crest: 9, banks: 10, lagoon: 11, ragged: 12, ax: 13, ay: 14, az: 15, squeeze: 16, own: 17, age: 18, reach: 19, even: 20 };
exports.STRIDE = 21;
const F = exports.FIELDS;
/** Strings a world has at most; tries for each; islands in one, least and how many more. */
const STRINGS = { ocean: 5, temperate: 2 };
const TRIES = 26;
const ISLES_LEAST = 6;
const ISLES_MORE = 4;
/** An island's size, least and how much more (radians). */
const SIZE = 0.026;
const SIZE_MORE = 0.03;
/** The floor an island is built up from, and how high over it the ground may lie where one stands: elsewhere the string ends. */
const FLOOR = -0.3;
const OVER_FLOOR = 0.1;
/** How fast an island goes down (heights an age). */
const SINKS = 0.135;
/** The hill as it was born, by the square `s` of how far out one is: steep in the middle, long at the foot. */
const BORN_A = 1.1;
const BORN_B = 2.2;
/** An outline wanders by this share of the size at most (`ragged` times what its noise sums to); from here to there (squares) an island's foot falls away under any floor. */
const WANDERS = 0.5;
const FOOT_FROM = 2.4;
const FOOT_TO = 5;
const FOOT_FALLS = 3;
/** Where on the sphere, going from `p` toward `t` by `way`, and `aside` from it. */
function along(p, t, way, aside) {
    const c = fixed(Math.cos(way));
    const s = fixed(Math.sin(way));
    const v = [p[1] * t[2] - p[2] * t[1], p[2] * t[0] - p[0] * t[2], p[0] * t[1] - p[1] * t[0]].map((o, m) => p[m] * c + t[m] * s + o * aside);
    const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    return v.map((o) => o / l);
}
/**
 * A world's strings and its warmth, in small steps. `ask`: the ground's own height at a place (planet.ts, with nothing of this on it).
 * Nothing where no water is warm enough and no string stands.
 */
function* reefSteps(w, ask) {
    const none = new Float64Array(0);
    const eyed = w.kind === 'eye';
    if (!w.hasSea || (HELD_BETWEEN[w.kind] === undefined && !eyed))
        return undefined;
    const [least, most] = HELD_BETWEEN[w.kind] ?? [0, 0];
    const physics = 14 + 38 * Math.log2(w.light) + 10 * (w.thick - 0.5);
    const mean = fixed((eyed ? (0, eye_1.twilightOf)(w) : Math.min(most, Math.max(least, physics))) - (w.age > 0.85 ? (w.age - 0.85) * 200 : 0));
    const sa = Math.sin(w.axis);
    const k = (0.6 - 0.75 * sa * sa) * 0.5 * 50 * (1 + 0.3 * (1 - w.thick));
    const R = { isles: none, strings: [], coasts: w.kind !== 'drowned', mean, base: fixed(mean + k), fall: fixed(3 * k), eyed };
    // (DROWNED worlds are the end of this story: their rings stand already. Only what lies on them is new.)
    if (w.kind === 'drowned')
        return R;
    const out = [];
    const many = STRINGS[w.kind] ?? 0;
    let tried = 0;
    for (let n = 0; n < many * TRIES && R.strings.length < many; n += 1) {
        if ((n & 3) === 3)
            yield;
        const at = (j) => (0, noise_1.hash32)((0, noise_1.hash32)(w.seed, 0x2eef, n), j) / 4294967296;
        const y = fixed(1.3 * at(1) - 0.65);
        const q = Math.sqrt(1 - y * y);
        const a = 6.283185 * at(2);
        const p = [q * fixed(Math.cos(a)), y, q * fixed(Math.sin(a))];
        const e = [p[2] / q, 0, -p[0] / q];
        const u = [p[1] * e[2], p[2] * e[0] - p[0] * e[2], -p[1] * e[0]];
        const d = 6.283185 * at(3);
        const t = e.map((v, m) => v * fixed(Math.cos(d)) + u[m] * fixed(Math.sin(d)));
        const string = stringFrom(w, R, n, p, t, ISLES_LEAST + Math.floor(ISLES_MORE * at(4)), ask, out);
        tried += 1;
        if (string === null)
            continue;
        // (The first string of a world lies in warm water if the world has any with room for one: there the whole story shows.)
        if (R.strings.length === 0 && tried < TRIES * 2 && string.warm < 0.8)
            continue;
        out.push(...string.isles);
        R.strings.push(string.isles.length / exports.STRIDE);
    }
    R.isles = Float64Array.from(out);
    // (The warmest any place of it could be.)
    if (out.length === 0 && !eyed && 0.75 * (Math.max(R.base, R.base - R.fall) + 16.5) + 0.25 * mean <= CORAL_FROM)
        return undefined;
    return R;
}
/** One string from `p` toward `t`, as far as the sea stays deep; null where fewer than ISLES_LEAST have room. `warm`: how well coral lives along it. */
function stringFrom(w, R, n, p, t, count, ask, others) {
    const isles = [];
    let way = 0;
    let before = 0;
    let sunk = 0;
    let warm = 0;
    const turn = (0, noise_1.hash32)(w.seed, 0x7e2d, n) & 1 ? 1 : -1;
    for (let k = 0; k < count; k += 1) {
        const own = (0, noise_1.hash32)((0, noise_1.hash32)(w.seed, 0x2eef, n), 0x15e, k);
        const at = (j) => (0, noise_1.hash32)(own, j) / 4294967296;
        const u = at(1);
        const r = fixed(SIZE + SIZE_MORE * u * u);
        if (k > 0)
            way += (r + before) * (1.12 + 0.55 * at(3));
        before = r;
        const c = along(p, t, way, turn * 0.16 * way * way + 0.05 * (at(4) - 0.5));
        // Over deep sea only, its middle and the place where its shore will be.
        const reach = 1.25 * r * (Math.sqrt(FOOT_TO) + 0.05) * (1 + WANDERS);
        let deep = true;
        for (let j = 0; j < 19 && deep; j += 1) {
            const b = 1.0472 * j + (j > 5 && j < 12 ? 0.5236 : 0);
            const s = along(c, tangent(c, fixed(Math.cos(b)), fixed(Math.sin(b))), j === 18 ? 0 : (j < 6 ? 1.15 : j < 12 ? 0.75 : 0.35) * r, 0);
            deep = ask(s[0], s[1], s[2], 0.02) <= FLOOR + OVER_FLOOR;
        }
        for (let j = 0; j < others.length && deep; j += exports.STRIDE) {
            const [dx, dy, dz] = [others[j] - c[0], others[j + 1] - c[1], others[j + 2] - c[2]];
            if (Math.sqrt(dx * dx + dy * dy + dz * dz) < 1.6 * (r + others[j + F.r]))
                deep = false;
        }
        if (!deep)
            break;
        const age = k + 0.4 * at(5);
        const gone = SINKS * age;
        // What is left over the sea goes by age alone: its height is its own, but never so great that more of it stands than of the younger one before it.
        let tall = 0.52 + 0.33 * at(2);
        const under = (gone - FLOOR) / (tall - FLOOR);
        if (k > 0 && under < sunk + LOWER)
            tall = FLOOR + (gone - FLOOR) / (sunk + LOWER);
        sunk = (gone - FLOOR) / (tall - FLOOR);
        const alive = (0, exports.lit)(seaWarmth(w, R, c[0], c[1], c[2], false));
        const coral = alive < KEEPS_UP ? 0 : (alive - KEEPS_UP) / (1 - KEEPS_UP);
        warm += (alive < KEEPS_UP ? 0 : 0.4 + 0.6 * coral) / count;
        const shore = outTo((tall - FLOOR) / -FLOOR);
        const old = smooth(0.15, 1.1, age);
        const wide = (0.085 + 0.05 * old) * (0.75 + 0.5 * at(6)) * (0.6 + 0.4 * coral);
        const lagoon = -0.03 - 0.022 * smooth(0, 3, age);
        const lean = 6.283185 * at(7);
        const isle = new Array(exports.STRIDE).fill(0);
        [isle[F.x], isle[F.y], isle[F.z]] = c;
        isle[F.r] = r;
        isle[F.gone] = gone;
        isle[F.tall] = tall;
        isle[F.coral] = coral;
        isle[F.shore] = shore;
        isle[F.wide] = wide;
        // (Where the water is only half warm: low, thin, and its lagoon as pale as its rim, or a dark moat stood round the hill.)
        isle[F.crest] = -0.004 - 0.041 * (1 - coral);
        isle[F.banks] = 0.024 * old * Math.max(0, 2 * coral - 1);
        isle[F.lagoon] = lagoon + (-0.062 - lagoon) * (1 - coral);
        isle[F.ragged] = 0.13 + 0.17 * at(8);
        [isle[F.ax], isle[F.ay], isle[F.az]] = tangent(c, fixed(Math.cos(lean)), fixed(Math.sin(lean)));
        isle[F.squeeze] = 1.3 * at(9) * at(9);
        isle[F.own] = own & 255;
        isle[F.age] = age;
        isle[F.reach] = reach * reach;
        for (let j = 0; j < ROUND; j += 1) {
            const b = (6.283185 / ROUND) * j;
            const s = along(c, tangent(c, fixed(Math.cos(b)), fixed(Math.sin(b))), Math.max(0.3, sunk < 1 ? outTo(1 / sunk) : 0) * r, 0);
            outline(w, isle, 0, s[0] - c[0], s[1] - c[1], s[2] - c[2], 0.2 * r, false);
            isle[F.even] += drowned_1.FB[0] / ROUND;
        }
        isle[F.even] = fixed(isle[F.even]);
        for (const v of isle)
            isles.push(v);
    }
    return isles.length < ISLES_LEAST * exports.STRIDE ? null : { isles, warm };
}
/** How far out (in an island's sizes) the hill as it was born stood 1 / `over` of its whole height over the floor. */
const outTo = (over) => Math.sqrt((Math.sqrt(BORN_A * BORN_A + 4 * BORN_B * (over - 1)) - BORN_A) / (2 * BORN_B));
/** Ways out from its middle, at its shore of today, an outline is asked at, for its mean. */
const ROUND = 24;
/** The noise an island's outline wanders by, (dx, dy, dz) from its middle, into FB. */
function outline(w, I, o, dx, dy, dz, fp, slope) {
    const r = I[o + F.r];
    const own = I[o + F.own];
    (0, drowned_1.octaves)(w.hillNoise, dx + own * r, dy - 0.37 * own * r, dz + 0.61 * own * r, 1.05 / r, 9, 0.39, fp, false, slope);
    drowned_1.FB[0] -= I[o + F.even];
}
/** Each island is this much further gone (of its height over the floor) than the one before it, at least. */
const LOWER = 0.12;
/** A way along the ground at `c`. */
function tangent(c, a, b) {
    const q = Math.sqrt(c[0] * c[0] + c[2] * c[2]);
    const e = [c[2] / q, 0, -c[0] / q];
    return e.map((v, m) => v * a + (m === 0 ? c[1] * e[2] : m === 1 ? c[2] * e[0] - c[0] * e[2] : -c[1] * e[0]) * b);
}
/* ------------------------------------------------------------------ one island */
/** What lies where the ground was last asked for (planet.ts's `sample` sets it ready; the finish's further readings of the ground leave it): 0 nothing of this, or one of LIES. */
exports.LAID = new Uint8Array(2);
exports.LIES = { hill: 1, rim: 2, lagoon: 3, coast: 4 };
/** ...and whether it is the rim of one: sand lying low, no rock to be cut in planes (finish.ts). */
const onRim = (w) => w.reefs !== undefined && exports.LAID[0] === exports.LIES.rim;
exports.onRim = onRim;
const onIsle = (w) => w.reefs !== undefined && exports.LAID[0] !== 0 && exports.LAID[0] !== exports.LIES.coast;
exports.onIsle = onIsle;
/** The cube round a world in this many boxes a side: which of them any island reaches into. Most places are far from all of them, and learn it from one look. */
const BOXES = 24;
const BOXED = new WeakMap();
let boxedFor = null;
let boxes = new Uint8Array(0);
const boxOf = (v) => Math.min(BOXES - 1, Math.max(0, Math.floor((v + 1) * (BOXES / 2))));
function boxesOf(isles) {
    let out = BOXED.get(isles);
    if (out === undefined) {
        out = new Uint8Array(BOXES * BOXES * BOXES);
        for (let o = 0; o < isles.length; o += exports.STRIDE) {
            const r = Math.sqrt(isles[o + F.reach]) + 1e-6;
            for (let k = boxOf(isles[o + 2] - r); k <= boxOf(isles[o + 2] + r); k += 1) {
                for (let j = boxOf(isles[o + 1] - r); j <= boxOf(isles[o + 1] + r); j += 1)
                    out.fill(1, (k * BOXES + j) * BOXES + boxOf(isles[o] - r), (k * BOXES + j) * BOXES + boxOf(isles[o] + r) + 1);
            }
        }
        BOXED.set(isles, out);
    }
    boxedFor = isles;
    boxes = out;
}
/** Whether any island may be near a place at all. */
function mayBeNear(isles, x, y, z) {
    if (isles.length === 0)
        return false;
    if (isles !== boxedFor)
        boxesOf(isles);
    return boxes[(boxOf(z) * BOXES + boxOf(y)) * BOXES + boxOf(x)] === 1;
}
/** Whether a place is near enough to a string's island to be part of it. */
function nearIsle(R, x, y, z) {
    const I = R.isles;
    if (!mayBeNear(I, x, y, z))
        return false;
    for (let o = 0; o < I.length; o += exports.STRIDE) {
        const dx = x - I[o];
        const dy = y - I[o + 1];
        const dz = z - I[o + 2];
        if (dx * dx + dy * dy + dz * dz < I[o + F.reach])
            return true;
    }
    return false;
}
/** The highest so far at the place, its slope, and what it is. */
const T = new Float64Array(4);
let what = 0;
/** A line is drawn from this many samples wide, and has its whole height from that many. */
const SEEN_FROM = 2.4;
const SEEN_FULL = 3.6;
/** What of a rim is its reef (each side of its crest, of its width), and what of that its banks are wide. */
const REEF_WIDE = 0.72;
const BANK_WIDE = 0.55;
/** A rim whose crest lies lower than this is no reef to the eye, but pale water like its lagoon. */
const RIM_SEEN = -0.022;
/** An island sinks from sight between these footprints (in its sizes). */
const ISLE_SINKS = 0.35;
const ISLE_SUNK = 0.9;
/** How deep a hill's valleys are cut, at most. */
const CUT = 0.13;
const STANDS = 0.4;
function isleAt(w, I, o, x, y, z, fp, slope) {
    const dx = x - I[o];
    const dy = y - I[o + 1];
    const dz = z - I[o + 2];
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > I[o + F.reach])
        return;
    const r = I[o + F.r];
    const under = FOOT_FALLS * smooth(ISLE_SINKS * r, ISLE_SUNK * r, fp);
    if (under >= FOOT_FALLS)
        return;
    const f = 1 / r;
    const own = I[o + F.own];
    // How far out it is, `s` the square of it in the island's sizes: drawn in one way, its outline wandering.
    const lean = dx * I[o + F.ax] + dy * I[o + F.ay] + dz * I[o + F.az];
    const e = I[o + F.squeeze];
    const f2 = (f * f) / Math.sqrt(1 + e);
    const s0 = (d2 + e * lean * lean) * f2;
    const px = dx + own * r;
    const py = dy - 0.37 * own * r;
    const pz = dz + 0.61 * own * r;
    outline(w, I, o, dx, dy, dz, fp, slope);
    const ragged = I[o + F.ragged];
    const bound = WANDERS / ragged;
    const g0 = drowned_1.FB[0] / (1 + (drowned_1.FB[0] * drowned_1.FB[0]) / (bound * bound));
    const out = 1 + ragged * g0;
    const s = s0 / (out * out);
    if (s >= FOOT_TO)
        return;
    let sx = 0;
    let sy = 0;
    let sz = 0;
    if (slope) {
        const a = (2 * f2) / (out * out);
        const m = 1 + (drowned_1.FB[0] * drowned_1.FB[0]) / (bound * bound);
        const b = ((-2 * s) / out) * ragged * ((2 - m) / (m * m));
        sx = a * (dx + e * lean * I[o + F.ax]) + b * drowned_1.FB[1];
        sy = a * (dy + e * lean * I[o + F.ay]) + b * drowned_1.FB[2];
        sz = a * (dz + e * lean * I[o + F.az]) + b * drowned_1.FB[3];
    }
    const foot = FOOT_FALLS * smooth(FOOT_FROM, FOOT_TO, s) + under;
    const footBy = FOOT_FALLS * smoothSlope(FOOT_FROM, FOOT_TO, s);
    // THE HILL: as it was born, less what it has sunk, its valleys cut deeper with age.
    const tall = I[o + F.tall] - FLOOR;
    const p = 1 / (1 + BORN_A * s + BORN_B * s * s);
    const born = tall * p + FLOOR;
    let hill = born - I[o + F.gone] - foot;
    if (hill > T[0]) {
        const age = I[o + F.age];
        const deep = CUT * Math.min(1, 0.45 + 0.25 * age);
        // (By what still stands over the sea: a valley cut by how the hill was born went under it, and lay as a pool in the hillside.)
        const mask = smooth(0, STANDS, hill);
        if (mask > 0)
            (0, drowned_1.octaves)(w.ridgeNoise, px, py, pz, 2.6 * f, 10, 0.5, fp, true, slope);
        else
            drowned_1.FB[0] = drowned_1.FB[1] = drowned_1.FB[2] = drowned_1.FB[3] = 0;
        const whole = hill;
        hill -= deep * mask * drowned_1.FB[0];
        if (hill > T[0]) {
            T[0] = hill;
            what = exports.LIES.hill;
            const by = -tall * (BORN_A + 2 * BORN_B * s) * p * p;
            const k = (by - footBy) * (1 - deep * drowned_1.FB[0] * smoothSlope(0, STANDS, whole));
            T[1] = k * sx - deep * mask * drowned_1.FB[1];
            T[2] = k * sy - deep * mask * drowned_1.FB[2];
            T[3] = k * sz - deep * mask * drowned_1.FB[3];
        }
    }
    // WHAT THE CORAL BUILT, where the first shore was: a rim with banks on it and a few ways through, and the lagoon it filled behind.
    if (I[o + F.coral] <= 0)
        return;
    const wide = I[o + F.wide];
    const far = Math.sqrt(s);
    const t = (far - I[o + F.shore]) / wide;
    const floor = I[o + F.lagoon];
    const past = t > 0 ? t : 0;
    let h = floor - 0.05 * past * past - foot;
    let by = far > 1e-9 ? (-0.1 * past) / (2 * far * wide) - footBy : 0;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    let lies = exports.LIES.lagoon;
    const across = (2 * REEF_WIDE * wide * r) / fp;
    if (t > -1 && t < 1 && across > SEEN_FROM) {
        const banks = (0, noise_1.snoise)(w.contNoise, px * 2.3 * f, py * 2.3 * f, pz * 2.3 * f, slope);
        const [b1, b2, b3] = noise_1.GRAD;
        const ways = (0, noise_1.snoise)(w.warpNoise, px * 1.5 * f, py * 1.5 * f, pz * 1.5 * f, slope);
        const shown = smooth(SEEN_FROM, SEEN_FULL, across);
        const dry = I[o + F.banks] * smooth(SEEN_FROM, SEEN_FULL, across * BANK_WIDE);
        const top = I[o + F.crest] + dry * smooth(-0.35, 0.25, banks) - floor;
        const open = smooth(0.42, 0.58, ways);
        const bump = (1 - t * t) * (1 - t * t);
        h += shown * bump * top * (1 - open);
        if (slope) {
            by += far > 1e-9 ? (shown * -4 * t * (1 - t * t) * top * (1 - open)) / (2 * far * wide) : 0;
            const a = shown * bump * (1 - open) * dry * smoothSlope(-0.35, 0.25, banks) * 2.3 * f;
            const b = -shown * bump * top * smoothSlope(0.42, 0.58, ways) * 1.5 * f;
            nx = a * b1 + b * noise_1.GRAD[0];
            ny = a * b2 + b * noise_1.GRAD[1];
            nz = a * b3 + b * noise_1.GRAD[2];
        }
        // (The reef by where it stands, not by a depth: so it keeps its width at every fineness.)
        // (Behind a bank its sand goes straight down into the lagoon: the strip of reef between the two was a row of dots.)
        if (t > -REEF_WIDE && t < REEF_WIDE && open < 0.5 && I[o + F.crest] > RIM_SEEN && (t > 0 || h > 0 || top + floor < 0))
            lies = exports.LIES.rim;
    }
    if (h <= T[0])
        return;
    T[0] = h;
    what = lies;
    T[1] = by * sx + nx;
    T[2] = by * sy + ny;
    T[3] = by * sz + nz;
}
/* ------------------------------------------------------------------ a reef along a warm coast */
/** Coral stands off a coast where the floor lies this deep (heights), give or take this much; its crest stays under the sea by TOP: no coast moves, no water becomes land. */
const DEEP = 0.075;
const DEEP_GIVE = 0.022;
const TOP = -0.004;
/** Only ground no deeper than this is asked, and the reef is whole from there. */
const COAST_FROM = -0.2;
const COAST_WHOLE = -0.15;
/** Its crest sinks between these footprints; what is left is the tint of the shallows. */
const COAST_SINKS = 0.0025;
const COAST_SUNK = 0.006;
/** What is seen of it is a line, this far to each side of where the floor lies DEEP (radians): by the depth alone a flat shelf was a field of blotches. */
const LINE = 0.0028;
/** ...its edges frayed by this much, in waves of this many to a radian and finer. */
const FRAYED = 0.0012;
const FRAYS = 90;
/** It is drawn from this many samples wide: thinner, its ends and corners broke up into dots. */
const COAST_SEEN = 3.4;
/** ...where the open sea lies before it: this far out the floor is deeper than the first of these, or the line would run about inside a bay and over a shelf; and no deeper than the second: down a cliff there is no room for one. */
const OUT_AT = 0.018;
const OUT_DEEP = -0.115;
const OUT_CLIFF = -0.42;
/** The least part of a whole reef that is drawn as one. */
const ALIVE = 0.4;
/**
 * The depth a reef goes by: the ground's own height, read coarse at the corners of a lattice in space and run smoothly between them (a quadratic
 * B-spline: its slope has no break), the same from every height and every thread. By the fine height the reef was a scatter of dots, and by a
 * coarse one still: the ground has creases where its plates and ridges meet, and the line broke on each.
 */
const GRID = 0.02;
const GRID_READ = 0.03;
/** Cells kept a world; past this many all are let go and made again as they are asked for. */
const CELLS_KEPT = 40000;
const KEPT = new WeakMap();
const SOFT = new Float64Array(4);
const WX = new Float64Array(6);
const WY = new Float64Array(6);
const WZ = new Float64Array(6);
function weights(W, f) {
    W[0] = 0.5 * (0.5 - f) * (0.5 - f);
    W[1] = 0.75 - f * f;
    W[2] = 0.5 * (0.5 + f) * (0.5 + f);
    W[3] = f - 0.5;
    W[4] = -2 * f;
    W[5] = f + 0.5;
}
function softAt(w, R, x, y, z, ask) {
    let kept = KEPT.get(R);
    if (kept === undefined)
        KEPT.set(R, (kept = { corners: new Map(), cells: new Map() }));
    const ix = Math.floor(x / GRID + 0.5);
    const iy = Math.floor(y / GRID + 0.5);
    const iz = Math.floor(z / GRID + 0.5);
    const key = ((ix + 64) * 128 + iy + 64) * 128 + iz + 64;
    let cell = kept.cells.get(key);
    if (cell === undefined) {
        if (kept.cells.size > CELLS_KEPT) {
            kept.cells.clear();
            kept.corners.clear();
        }
        cell = new Float64Array(27);
        for (let n = 0; n < 27; n += 1) {
            const cx = ix - 1 + Math.floor(n / 9);
            const cy = iy - 1 + (Math.floor(n / 3) % 3);
            const cz = iz - 1 + (n % 3);
            const at = ((cx + 64) * 128 + cy + 64) * 128 + cz + 64;
            let h = kept.corners.get(at);
            if (h === undefined) {
                const l = Math.sqrt(cx * cx + cy * cy + cz * cz);
                h = Math.min(LAND_TOP, ask(w, cx / l, cy / l, cz / l, GRID_READ));
                kept.corners.set(at, h);
            }
            cell[n] = h;
        }
        kept.cells.set(key, cell);
    }
    weights(WX, x / GRID - ix);
    weights(WY, y / GRID - iy);
    weights(WZ, z / GRID - iz);
    let [h, gx, gy, gz] = [0, 0, 0, 0];
    for (let n = 0; n < 27; n += 1) {
        const a = Math.floor(n / 9);
        const b = Math.floor(n / 3) % 3;
        const c = n % 3;
        const v = cell[n];
        h += v * WX[a] * WY[b] * WZ[c];
        gx += v * WX[a + 3] * WY[b] * WZ[c];
        gy += v * WX[a] * WY[b + 3] * WZ[c];
        gz += v * WX[a] * WY[b] * WZ[c + 3];
    }
    // (Along the sphere.)
    const up = gx * x + gy * y + gz * z;
    SOFT[0] = h;
    SOFT[1] = (gx - up * x) / GRID;
    SOFT[2] = (gy - up * y) / GRID;
    SOFT[3] = (gz - up * z) / GRID;
    return h;
}
/** A mountain by the shore counts as no higher than this: it pushed the line far out. */
const LAND_TOP = 0.12;
/**
 * The sea floor by a coast, `h` its height: a crest where it lies DEEP under warm water, quiet water behind it. Whether it is drawn as a reef goes to `coastal`.
 * Reads and writes the slope in `OUT` as `reefsAt` does.
 */
let coastal = 0;
const ROOM = new Float64Array(3);
function coastAt(w, R, h, x, y, z, fp, slope, OUT, ask) {
    const soft = softAt(w, R, x, y, z, ask);
    const [, s1, s2, s3] = SOFT;
    const off = (soft + DEEP) / DEEP_GIVE;
    const crest = TOP - 0.05 * off * off;
    const rise = Math.max(0, crest - h);
    // (A reef of under two samples is the shallows' tint and no more.)
    const steep = Math.sqrt(s1 * s1 + s2 * s2 + s3 * s3);
    let from = 9;
    let line = 2 * LINE > COAST_SEEN * fp && Math.abs(soft + DEEP) < (LINE + 2 * FRAYED) * steep;
    if (line) {
        (0, drowned_1.octaves)(w.ridgeNoise, x, y, z, FRAYS, 9, 0.45, fp, false, false);
        from = Math.abs((soft + DEEP) / steep + FRAYED * drowned_1.FB[0]);
        line = from < LINE;
    }
    const show = 1 - smooth(COAST_SINKS, COAST_SUNK, fp);
    if (show <= 0 || (rise <= 0 && !line))
        return h;
    const heat = seaWarmth(w, R, x, y, z, slope);
    const warm = (0, exports.lit)(heat);
    if (warm <= 0)
        return h;
    // (Here and there along a coast, where rivers and waves leave it room.)
    const room = (0, noise_1.snoise)(w.warpNoise, x * 9 + 3.1, y * 9 - 8.2, z * 9 + 5.7, slope);
    ROOM.set(noise_1.GRAD);
    const k = smooth(-0.35, 0.1, room);
    const deep = smooth(COAST_FROM, COAST_WHOLE, h);
    const much = show * warm * k * deep;
    if (much <= 0)
        return h;
    if (line && warm * k > ALIVE) {
        const [ox, oy, oz] = [x - (OUT_AT * s1) / steep, y - (OUT_AT * s2) / steep, z - (OUT_AT * s3) / steep];
        const l = Math.sqrt(ox * ox + oy * oy + oz * oz);
        const out = softAt(w, R, ox / l, oy / l, oz / l, ask);
        // (It runs out to a rounded end, not cut off square.)
        const left = Math.min(1, (warm * k - ALIVE) / 0.15, (OUT_DEEP - out) / 0.03, (out - OUT_CLIFF) / 0.06);
        if (left > 0 && from * from < LINE * LINE * left)
            coastal = 1;
    }
    if (rise <= 0)
        return h;
    if (slope) {
        const a = show * k * deep * smoothSlope(CORAL_FROM, CORAL_FULL, heat);
        const b = show * warm * deep * smoothSlope(-0.35, 0.1, room) * 9;
        const c = 1 - much + rise * show * warm * k * smoothSlope(COAST_FROM, COAST_WHOLE, h);
        const d = (much * -0.1 * off) / DEEP_GIVE;
        const [g1, g2, g3] = ROOM;
        const gx = rise * (a * HEAT[1] + b * g1);
        const gy = rise * (a * HEAT[2] + b * g2);
        const gz = rise * (a * HEAT[3] + b * g3);
        const up = gx * x + gy * y + gz * z;
        OUT[1] = OUT[1] * c + d * s1 + gx - up * x;
        OUT[2] = OUT[2] * c + d * s2 + gy - up * y;
        OUT[3] = OUT[3] * c + d * s3 + gz - up * z;
    }
    OUT[0] = h + much * rise;
    return OUT[0];
}
/** What stands this high of an island hides all of the deep sea's floor under it: that need not be asked at all. */
const HIDES = -0.05;
/**
 * The height at a place of a world with something of this on it, and its slope along the sphere into `OUT` 1-3 (planet.ts's). `ground` reads the
 * world's own ground there into `OUT`; `ask` its height at another place, `OUT` left as it was.
 */
function reefsAt(w, R, x, y, z, fp, slope, OUT, ground, ask) {
    T[0] = -9;
    what = 0;
    const { isles } = R;
    if (mayBeNear(isles, x, y, z))
        for (let o = 0; o < isles.length; o += exports.STRIDE)
            isleAt(w, isles, o, x, y, z, fp, slope);
    coastal = 0;
    let h = -9;
    if (T[0] < HIDES) {
        h = ground(w, x, y, z, fp, slope);
        // (DROWNED worlds: the rim of a ring that stands already, its warmth asked once too, at the ring's middle.)
        if (w.kind === 'drowned')
            coastal = drowned_1.RIM[0] === 1 && (0, exports.lit)(seaWarmth(w, R, drowned_1.RIM[1], drowned_1.RIM[2], drowned_1.RIM[3], false)) >= KEEPS_UP ? 1 : 0;
        // (None in a sea that fell: its water is what is left of it, too salt for coral, and its old shore lies dry.)
        if (R.coasts && h < 0 && h > COAST_FROM && !(w.seas !== undefined && (0, seas_1.fallAt)(w.seas, x, y, z, false)))
            h = coastAt(w, R, h, x, y, z, fp, slope, OUT, ask);
        if (h >= T[0])
            what = 0;
    }
    if (exports.LAID[1] === 1) {
        exports.LAID[0] = what === 0 && coastal === 1 ? exports.LIES.coast : what;
        exports.LAID[1] = 0;
    }
    if (what === 0)
        return h;
    OUT[0] = T[0];
    if (slope) {
        const up = T[1] * x + T[2] * y + T[3] * z;
        OUT[1] = T[1] - up * x;
        OUT[2] = T[2] - up * y;
        OUT[3] = T[3] - up * z;
    }
    return T[0];
}
