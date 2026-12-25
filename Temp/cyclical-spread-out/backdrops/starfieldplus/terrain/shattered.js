"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FILLED = exports.RIFT = exports.seenEdge = exports.TILT = exports.YOUNG_BEND = exports.ROUGH = exports.STANDS = exports.TALLER = exports.isShattered = exports.SHATTER = void 0;
exports.canPart = canPart;
exports.calm = calm;
exports.tear = tear;
exports.apartOf = apartOf;
exports.tearSlope = tearSlope;
exports.tilt = tilt;
exports.overGround = overGround;
exports.fillSeam = fillSeam;
exports.seamAt = seamAt;
exports.isBare = isBare;
/**
 * SHATTERED WORLDS (Luke, 2026-12-12, to "Which new kinds of world should be drawn for you to judge?": "EYE worlds
 * (Recommended),SHATTERED (Recommended),DROWNED worlds,SALT worlds"): a very young, warm world whose crust has not settled.
 * Its own plates (planet.ts) are great tilted slabs, one edge high and the other sunk, with glowing seams where they part.
 *
 * WHICH WORLDS: a rocky world with air, not locked to its sun, in the first tenth of its life, with at least four fifths of an
 * Earth's light, that would have been a temperate or a desert world. Ocean and volcanic worlds stay what they are. No dice of its
 * own: the age is the hue rule's (hue.ts `hueAge`), the light the world's.
 *
 * THE SHAPE, all of it worked out from the plates the world already has:
 * - TORN: a plate's edge is no straight line. Each plate's closeness is moved by two noises, in shares of its own, so every pair's
 *   edge wanders at every scale (bays, splinters, outliers) and three plates still meet in one point; and by a number of its own,
 *   so some plates are far bigger than others.
 * - TILTED: each plate leans its own way by its own amount, and the drop at its edge is a tall scarp: a cliff at its foot of the long broken wall that is seen from orbit, lit or in shade.
 * - SEAMS: where two plates part, the crack is filled with lava to just over the sea, so no water stands in it.
 * Every one gives back its own slope, so the light on the ground is the ground's.
 */
const noise_1 = require("./noise");
/** The first tenth of a life (hueAge's scale), and the least light (1 a middling planet's). */
exports.SHATTER = { age: 0.1, light: 0.8, lava: 0.0008, seam: 0.0017, burnt: 0.0075 };
/** Whether a world that would otherwise be a `settled` one has a crust that never set. */
const isShattered = (age, light, settled) => {
    if (age >= exports.SHATTER.age || light < exports.SHATTER.light)
        return false;
    const kind = settled();
    return kind === 'temperate' || kind === 'desert';
};
exports.isShattered = isShattered;
const smooth = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
};
const smoothSlope = (edge0, edge1, x) => {
    const t = (x - edge0) / (edge1 - edge0);
    return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (edge1 - edge0);
};
const fadeOf = (f, fp) => {
    const k = f * fp;
    return k <= 1 ? 1 : k >= 2 ? 0 : 2 - k;
};
/* ------------------------------------------------------------------ each plate's own numbers */
/** Per plate: 0-1 its shares of the two tearing noises, 2 how much closer it counts (its size), 3-5 which way it leans (heights per unit), 6 its own height, 7 the share of the world it covers. */
const EACH = 8;
const kept = new WeakMap();
function slabsOf(w) {
    let s = kept.get(w.plates);
    if (s !== undefined)
        return s;
    s = new Float64Array(w.plateCount * EACH);
    const roll = (n, k) => (0, noise_1.hash32)(w.seed, n, 0x5a77e0 + k) / 4294967296;
    for (let n = 0; n < w.plateCount; n += 1) {
        const [x, y, z] = [w.plates[n * 3], w.plates[n * 3 + 1], w.plates[n * 3 + 2]];
        // Its shares, as an angle: of so many, the one furthest from its neighbours', the nearer the plate the more it counts. (Two plates
        // with like shares tear alike, and the edge between them is a ruler's line across the world: seen in a browser, 2026-12-22.)
        let a = 0;
        let most = -Infinity;
        for (let c = 0; c < SHARES; c += 1) {
            const angle = (Math.PI * 2 * (c + roll(n, 0))) / SHARES;
            let least = 4;
            for (let m = 0; m < n; m += 1) {
                const near = x * w.plates[m * 3] + y * w.plates[m * 3 + 1] + z * w.plates[m * 3 + 2];
                if (near < 0.1)
                    continue;
                const [dx, dy] = [Math.cos(angle) - s[m * EACH], Math.sin(angle) - s[m * EACH + 1]];
                least = Math.min(least, Math.sqrt(dx * dx + dy * dy) + 1.4 * (1 - near));
            }
            if (least > most)
                [most, a] = [least, angle];
        }
        s[n * EACH] = Math.cos(a);
        s[n * EACH + 1] = Math.sin(a);
        s[n * EACH + 2] = SIZES * (roll(n, 1) - 0.5);
        // Any direction, laid along the ground at the plate's middle.
        let [tx, ty, tz] = [roll(n, 2) - 0.5, roll(n, 3) - 0.5, roll(n, 4) - 0.5];
        const l2 = x * x + y * y + z * z;
        const out = (tx * x + ty * y + tz * z) / l2;
        tx -= out * x;
        ty -= out * y;
        tz -= out * z;
        const k = (LEAN_LEAST + LEAN_MORE * roll(n, 5)) / Math.max(0.05, Math.sqrt(tx * tx + ty * ty + tz * tz));
        s[n * EACH + 3] = tx * k;
        s[n * EACH + 4] = ty * k;
        s[n * EACH + 5] = tz * k;
        s[n * EACH + 6] = 0.16 * (roll(n, 6) - 0.5);
    }
    // (How much each covers, counted at evenly spread places, by its middle and its size alone.)
    for (let q = 0; q < COUNTED; q += 1) {
        const y = 1 - (2 * (q + 0.5)) / COUNTED;
        const r = Math.sqrt(1 - y * y);
        const a = q * 2.399963229728653;
        let best = 0;
        let most = -9;
        for (let n = 0; n < w.plateCount; n += 1) {
            const d = r * Math.cos(a) * w.plates[n * 3] + y * w.plates[n * 3 + 1] + r * Math.sin(a) * w.plates[n * 3 + 2] + s[n * EACH + 2];
            if (d > most)
                [most, best] = [d, n];
        }
        s[best * EACH + 7] += 1 / COUNTED;
    }
    kept.set(w.plates, s);
    return s;
}
const COUNTED = 900;
/**
 * Whether plates i and j may part: only two of the world's larger plates, whose middles lie well apart, do. Few long seams, not many
 * short ones (the coordinator, 2026-12-22: "Fewer, longer seams read better than many short ones"); every other edge meets.
 */
function canPart(w, i, j) {
    const s = slabsOf(w);
    const least = LARGE / w.plateCount;
    if (s[i * EACH + 7] < least || s[j * EACH + 7] < least)
        return false;
    const p = w.plates;
    return Math.hypot(p[i * 3] - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], p[i * 3 + 2] - p[j * 3 + 2]) > 0.62;
}
/** A plate counts as large from this share of an even one. */
const LARGE = 0.65;
/** How many angles a plate's shares are chosen from. */
const SHARES = 24;
const SIZES = 0.18;
/** How far a plate leans, in raw heights per radian (a plate is about 0.8 across). */
const LEAN_LEAST = 1;
const LEAN_MORE = 1.2;
/** The rest of the ground made young: the old continents and ranges low, so the plates' lean is what the land goes by; fewer edges meeting, so the seams are a net; the hills rough. */
function calm(w) {
    w.meeting *= 0.4;
    w.contAmp *= 0.3;
    w.rangeAmp *= 0.3;
    // (A seam is a trench: narrow, its walls the broken edges of the plates, its floor the lava.)
    w.rangeWidth *= 0.3;
    w.riftDepth *= 2;
    w.hillAmp *= 0.38;
    for (let n = 0; n < w.plateCount; n += 1)
        w.lift[n] *= 0.4;
}
/** How much taller than another world's its land stands: the scarps read from orbit as light and shade (the coordinator, 2026-12-22: "NO TILT IS SEEN"). */
exports.TALLER = 4.6;
/**
 * ...and how much of that stands up in front of a camera near the ground (globe.ts draws every world's relief five times taller there):
 * at all of it a scarp was so sheer that from its foot some columns of the picture met no ground at all, and the wall ended in a
 * ruled line down the screen.
 */
exports.STANDS = 0.52;
/* ------------------------------------------------------------------ torn edges */
/** The tearing noise: its first waves, its size (in the closeness the plates are told apart by), how each finer one falls. */
const TEAR_FREQ = 3.2;
const TEAR = 0.027;
const TEAR_FALL = 0.56;
/** The first so many octaves fall by that: the bays and capes seen from orbit, without which a seam ran straight along a tile. The finer ones fall faster: close to, a seam is one crack with ragged banks, not shreds. */
const TEAR_BAYS = 4;
const TEAR_FINE = 0.42;
const TEAR_OCTAVES = 12;
/** The furthest two plates' closeness can move against each other. */
const TEAR_MOST = (2 * Math.SQRT2 * TEAR) / (1 - TEAR_FALL);
/** The two noises at the point (0, 4) and their slopes (1-3, 5-7). */
const TORN = new Float64Array(8);
/** Moves every plate's closeness in `dot` to its torn one, at the warped point q. `reach` is how near an edge anything reads. */
function tear(w, dot, qx, qy, qz, fp, reach, slope) {
    const s = slabsOf(w);
    let first = -9;
    let second = -9;
    for (let n = 0; n < w.plateCount; n += 1) {
        const d = (dot[n] += s[n * EACH + 2]);
        if (d > first) {
            second = first;
            first = d;
        }
        else if (d > second)
            second = d;
    }
    TORN.fill(0);
    // (Deep inside a plate no tear can bring an edge near: nothing to work out.)
    if (first - second > reach + TEAR_MOST)
        return;
    let amp = TEAR;
    let f = TEAR_FREQ;
    for (let o = 0; o < TEAR_OCTAVES; o += 1) {
        const fade = fadeOf(f, fp);
        if (fade <= 0)
            break;
        for (let k = 0; k < 8; k += 4) {
            const off = k === 0 ? 13.7 : -27.1;
            TORN[k] += amp * fade * (0, noise_1.snoise)(w.ridgeNoise, qx * f + off, qy * f - off, qz * f + off * 0.6, slope);
            if (!slope)
                continue;
            TORN[k + 1] += amp * fade * f * noise_1.GRAD[0];
            TORN[k + 2] += amp * fade * f * noise_1.GRAD[1];
            TORN[k + 3] += amp * fade * f * noise_1.GRAD[2];
        }
        amp *= o < TEAR_BAYS - 1 ? TEAR_FALL : TEAR_FINE;
        f *= 2.07;
    }
    for (let n = 0; n < w.plateCount; n += 1)
        dot[n] += s[n * EACH] * TORN[0] + s[n * EACH + 1] * TORN[4];
}
/** How differently plates a and n tear (0 alike: a straight edge between them; 2 the most), for the check. */
function apartOf(w, a, n) {
    const s = slabsOf(w);
    return Math.hypot(s[a * EACH] - s[n * EACH], s[a * EACH + 1] - s[n * EACH + 1]);
}
/** ...and the tear's part in how the edge distance between plates a and n changes, added to `de` at `at`. */
function tearSlope(w, a, n, de, at) {
    const s = slabsOf(w);
    const k0 = s[a * EACH] - s[n * EACH];
    const k1 = s[a * EACH + 1] - s[n * EACH + 1];
    for (let c = 0; c < 3; c += 1)
        de[at + c] += k0 * TORN[1 + c] + k1 * TORN[5 + c];
}
/* ------------------------------------------------------------------ tilted plates */
/** How wide (in closeness) the cliff at a plate's edge is, and the broken slope beside it. */
const CLIFF = 0.007;
const SLOPE = 0.04;
/** How many times rougher the hills are at a plate's edge, and how far in (in closeness) the broken country reaches. */
const ROUGHER = 1.4;
const BROKEN = 0.085;
/** ...as the last `tilt` left it: 0 the times, 1-3 its slope. */
exports.ROUGH = new Float64Array(4);
/** The land's bend toward the sea (planet.ts's LAND_BEND: 1.7 presses old lowlands flat): a young world's slabs run down to the water. */
exports.YOUNG_BEND = 1.2;
/** What the last `tilt` found: 0 the height, 1-3 its slope. */
exports.TILT = new Float64Array(4);
/** The plates' lean at the unit point u (the warped point, `ql` from the middle), blended over the `near` plates by their edge distances. */
function tilt(w, nearest, ux, uy, uz, ql, near, which, edge, de, slope) {
    const s = slabsOf(w);
    let weights = 0;
    let sum = 0;
    for (let i = 0; i < near; i += 1) {
        const k = which[i] * EACH;
        const wt = 1 - 0.4 * smooth(0, CLIFF, edge[i]) - 0.6 * smooth(0, SLOPE, edge[i]);
        if (wt <= 0)
            continue;
        weights += wt;
        sum += wt * (s[k + 6] + ux * s[k + 3] + uy * s[k + 4] + uz * s[k + 5]);
    }
    const height = sum / weights;
    exports.TILT[0] = height;
    let whole = 1;
    for (let i = 0; i < near; i += 1)
        if (edge[i] > 0)
            whole *= smooth(0, BROKEN, edge[i]);
        else if (which[i] !== nearest)
            whole = 0;
    exports.ROUGH[0] = 1 + ROUGHER * (1 - whole);
    if (!slope)
        return;
    exports.TILT[1] = exports.TILT[2] = exports.TILT[3] = 0;
    exports.ROUGH[1] = exports.ROUGH[2] = exports.ROUGH[3] = 0;
    if (whole > 0)
        for (let i = 0; i < near; i += 1) {
            const d = edge[i] > 0 ? (-ROUGHER * whole * smoothSlope(0, BROKEN, edge[i])) / smooth(0, BROKEN, edge[i]) : 0;
            for (let c = 0; c < 3; c += 1)
                exports.ROUGH[1 + c] += d * de[i * 3 + c];
        }
    for (let i = 0; i < near; i += 1) {
        const k = which[i] * EACH;
        const wt = 1 - 0.4 * smooth(0, CLIFF, edge[i]) - 0.6 * smooth(0, SLOPE, edge[i]);
        if (wt <= 0)
            continue;
        const lean = ux * s[k + 3] + uy * s[k + 4] + uz * s[k + 5];
        const dw = (-(0.4 * smoothSlope(0, CLIFF, edge[i]) + 0.6 * smoothSlope(0, SLOPE, edge[i])) * (s[k + 6] + lean - height)) / weights;
        const g = wt / weights / ql;
        exports.TILT[1] += dw * de[i * 3] + g * (s[k + 3] - lean * ux);
        exports.TILT[2] += dw * de[i * 3 + 1] + g * (s[k + 4] - lean * uy);
        exports.TILT[3] += dw * de[i * 3 + 2] + g * (s[k + 5] - lean * uz);
    }
}
/* ------------------------------------------------------------------ the seams */
/**
 * How far the seam between the nearest plate and plate b truly is over the ground (as the closeness of two plates a usual way apart):
 * their closeness alone changes slowly between small or slanting plates, and their seam swelled to a lake seen from orbit.
 */
function overGround(edge, b, near, which, de) {
    for (let i = 0; i < near; i += 1)
        if (which[i] === b)
            return (edge * 0.75) / Math.max(0.15, Math.sqrt(de[i * 3] * de[i * 3] + de[i * 3 + 1] * de[i * 3 + 1] + de[i * 3 + 2] * de[i * 3 + 2]));
    return edge;
}
/**
 * How near a seam's middle a place counts as: by how fast plates a and b part (some seams are wide, some thin), and never so thin that
 * the lava is lost between two dots: seen with footprint `fp` a seam is one whole line from orbit. Close to, it is as it is.
 */
const seenEdge = (w, a, b, edge, fp) => (edge * exports.SHATTER.lava) / Math.max(exports.SHATTER.lava * (0.65 + (0.9 * (0, noise_1.hash32)(a < b ? a : b, a < b ? b : a, w.seed ^ 0x5ea3)) / 4294967296), 0.45 * fp);
exports.seenEdge = seenEdge;
/** How much of a parting edge's rift is over the last point (0 to 1), and its slope there: planet.ts leaves it, `fillSeam` reads it. */
exports.RIFT = new Float64Array(4);
/** The lava stands this high over the sea (before the land's bend) in a crack that would else be under it. */
const LAVA_LEVEL = 0.03;
/** The share of the rift from which the crack starts to fill, and from which it is full. */
const FILL_FROM = 0.3;
const FILL_FULL = 0.6;
/** After `fillSeam`: 0 what the slope of the height before it is multiplied by, 1 what is added for each unit of RIFT's slope. */
exports.FILLED = new Float64Array(2);
/** The height `lin` (0 the sea) with the seam's lava in it: what was under LAVA_LEVEL is filled to it, with no step anywhere. */
function fillSeam(lin) {
    exports.FILLED[0] = 1;
    exports.FILLED[1] = 0;
    const k = smooth(FILL_FROM, FILL_FULL, exports.RIFT[0]);
    if (k <= 0 || lin >= 2 * LAVA_LEVEL)
        return lin;
    const g = lin <= 0 ? LAVA_LEVEL : LAVA_LEVEL + (lin * lin) / (4 * LAVA_LEVEL);
    exports.FILLED[0] = 1 + k * ((lin <= 0 ? 0 : lin / (2 * LAVA_LEVEL)) - 1);
    exports.FILLED[1] = smoothSlope(FILL_FROM, FILL_FULL, exports.RIFT[0]) * (g - lin);
    return lin + k * (g - lin);
}
/**
 * What a seam leaves on the ground at a point whose nearest edge is `edge` away and parts: 3 open lava, 2 its cooling crust (dull red),
 * 1 rock burnt black beside it, 0 neither. Whole along the middle; its banks wander and rafts of crust lie toward them.
 */
function seamAt(w, x, y, z, edge, parts, jitter) {
    if (!parts || edge > exports.SHATTER.burnt * 1.7)
        return 0;
    if (edge < exports.SHATTER.lava * 0.5)
        return 3;
    const n = 0.6 * (0, noise_1.snoise)(w.hillNoise, x * 34 + 3.1, y * 34 - 7.7, z * 34 + 1.9) + 0.4 * (0, noise_1.snoise)(w.contNoise, x * 150 - 2.3, y * 150 + 5.9, z * 150 - 8.1);
    const raft = (0, noise_1.snoise)(w.warpNoise, x * 620 + 6.6, y * 620 - 1.2, z * 620 + 4.4) + 0.5 * (0, noise_1.snoise)(w.hillNoise, x * 2300 - 3.7, y * 2300 + 8.2, z * 2300 - 0.6);
    if (edge < exports.SHATTER.lava * (1 + 0.15 * n + 0.2 * raft))
        return 3;
    if (edge < exports.SHATTER.seam * (1 + 0.3 * n + 0.2 * raft))
        return 2;
    return edge < exports.SHATTER.burnt * (1 + 0.6 * n + 0.3 * (jitter - 0.5)) ? 1 : 0;
}
/**
 * Whether a place is high up its plate's lean: pale bare rock there, black young rock lower down, so every plate runs from dark at its
 * sunk edge to pale at its raised one and ends at its scarp. Where the one gives way to the other is broken by the ground's own noise;
 * the plates that ride highest (`lift`, the plate's own) are pale further down, the sunk ones less far.
 */
function isBare(w, x, y, z, h, lift, jitter) {
    const from = lift < 0 ? BARE_FROM + 0.2 : lift > RIDES_HIGH ? BARE_FROM - 0.28 : BARE_FROM;
    if (h < from - 0.5)
        return false;
    const n = 0.6 * (0, noise_1.snoise)(w.hillNoise, x * 9 - 4.4, y * 9 + 2.6, z * 9 + 7.1) + 0.4 * (0, noise_1.snoise)(w.contNoise, x * 41 + 1.3, y * 41 - 6.8, z * 41 + 3.5);
    return h > from + 0.22 * n + 0.36 * (jitter - 0.5);
}
const BARE_FROM = 1.4;
/** A raised plate's lift (after `calm`: 0.064 to 0.12) from which it rides high. */
const RIDES_HIGH = 0.088;
