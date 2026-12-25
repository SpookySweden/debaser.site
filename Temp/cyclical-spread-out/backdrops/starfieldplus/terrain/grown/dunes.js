"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.COVER = exports.WIND = void 0;
exports.windAt = windAt;
exports.combedAt = combedAt;
exports.groundUnder = groundUnder;
/**
 * DUNES COMBED BY THE WORLD'S OWN WIND (Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures"; of the ten lands, 4, WIND COMBS
 * THE SAND: "i like all"). A law of one place, in the stead of `../dunes.ts` `dunesAt`; where sand lies at all is still its `sandOf`. First tried in
 * `Temp/living-ground/dunes.cjs` (branch claude/laughing-tesla-a81b0e).
 *
 * 1 THE WIND is the climate's own (`../biome.ts` `beltsOf`, `beltWind`). A dune's steep side lies down it, so it turns round from belt to belt. About a belt's
 *   edge one wind passes into the other: the ridges' crest goes over with it, and midway they are the same on both sides. On an EYE world the wind blows from
 *   the dark side to the noon for ever, and the ridges stand in rings round it.
 * 2 HOW MUCH SAND there is decides the shape. Much: ridges across the wind, small ones on great ones. Little: horned dunes alone on bare ground, larger where
 *   there is more of it. None: bare ground.
 * 3 A HORNED DUNE is one curve: long and gentle up the wind, steep down it, its middle held back and its sides run on: the horns come of themselves.
 * 4 WHAT LIES THERE comes out of the same numbers as the height (`COVER`, `groundUnder`), so ink and shape can't disagree.
 *
 * ONE LAND AT EVERY HEIGHT: what is too small to be drawn from a height is a tint there (`COVER` is then the share of the ground it covers), and each dune
 * comes up out of that tint whole, by its own size, over two doublings of the fineness.
 *
 * Not built: star dunes where two winds meet (there the horned ones sink and the ridges go on); dunes that wander; sand piled up before a mountain.
 * Nothing here draws from a world's own dice, and nothing is there or not there by a last digit: every "whether" is a height going to nothing.
 */
const biome_1 = require("../biome");
const dunes_1 = require("../dunes");
const eye_1 = require("../eye");
const finish_1 = require("../finish");
const noise_1 = require("../noise");
const planet_1 = require("../planet");
const under_1 = require("../under");
const TAU = Math.PI * 2;
const smooth = (a, b, x) => {
    const t = (x - a) / (b - a);
    return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
};
const smoothSlope = (a, b, x) => {
    const t = (x - a) / (b - a);
    return t <= 0 || t >= 1 ? 0 : (6 * t * (1 - t)) / (b - a);
};
/** Whole up to 1, gone from 2 (as `planet.ts` has it for its waves). */
const fade = (k) => (k <= 1 ? 1 : k >= 2 ? 0 : 2 - k);
/** The same over two doublings: what one sees coming up out of its own tint. */
const grow = (k) => (k <= 1 ? 1 : k >= 4 ? 0 : (4 - k) / 3);
/* ------------------------------------------------------------------ the wind */
/** How far either side of a belt's edge the two winds share the year (of a belt). */
const PASSING = 1 / 6;
/**
 * The last `windAt`: 0 how far along the wind's line a place lies (radians round the axis; on an EYE world from its noon), 1 how far across it (latitude; round
 * the noon), 2 which way it blows along the first (1 or -1, between them about a belt's edge), 3 how fast that changes across, 4 and 5 how long a radian of the
 * first and of the second is on the ground there, 6-8 and 9-11 the way each grows.
 */
exports.WIND = new Float64Array(12);
function windAt(w, x, y, z) {
    if ((0, eye_1.isEyed)(w)) {
        const out = Math.sqrt(Math.max(1e-12, y * y + z * z));
        exports.WIND[0] = Math.PI / 2 + Math.asin(x < -1 ? -1 : x > 1 ? 1 : x);
        exports.WIND[1] = Math.atan2(z, y);
        exports.WIND[2] = -1;
        exports.WIND[3] = 0;
        exports.WIND[4] = 1;
        exports.WIND[5] = out;
        exports.WIND[6] = 1 / out;
        exports.WIND[7] = 0;
        exports.WIND[8] = 0;
        exports.WIND[9] = 0;
        exports.WIND[10] = -z / (out * out);
        exports.WIND[11] = y / (out * out);
        return;
    }
    const out = Math.sqrt(Math.max(1e-12, x * x + z * z));
    const lat = Math.asin(y < -1 ? -1 : y > 1 ? 1 : y);
    const belts = (0, biome_1.beltsOf)(w.spin);
    const t = (Math.abs(lat) * 2 * belts) / Math.PI;
    const edge = Math.floor(t + 0.5);
    exports.WIND[0] = Math.atan2(z, x);
    exports.WIND[1] = lat;
    exports.WIND[2] = (0, biome_1.beltWind)(Math.min(belts - 1, Math.floor(t)));
    exports.WIND[3] = 0;
    if (edge > 0 && edge < belts) {
        const was = (0, biome_1.beltWind)(edge - 1);
        const next = (0, biome_1.beltWind)(edge);
        exports.WIND[2] = was + (next - was) * smooth(-PASSING, PASSING, t - edge);
        exports.WIND[3] = ((next - was) * smoothSlope(-PASSING, PASSING, t - edge) * 2 * belts * (lat < 0 ? -1 : 1)) / Math.PI;
    }
    exports.WIND[4] = out;
    exports.WIND[5] = 1;
    exports.WIND[6] = -z / (out * out);
    exports.WIND[7] = 0;
    exports.WIND[8] = x / (out * out);
    exports.WIND[9] = 0;
    exports.WIND[10] = 1 / out;
    exports.WIND[11] = 0;
}
/** Which way it blows at a latitude, by itself. */
function windOf(w, lat) {
    const belts = (0, biome_1.beltsOf)(w.spin);
    const t = (Math.abs(lat) * 2 * belts) / Math.PI;
    const edge = Math.floor(t + 0.5);
    if (edge <= 0 || edge >= belts)
        return (0, biome_1.beltWind)(Math.min(belts - 1, Math.floor(t)));
    return (0, biome_1.beltWind)(edge - 1) + ((0, biome_1.beltWind)(edge) - (0, biome_1.beltWind)(edge - 1)) * smooth(-PASSING, PASSING, t - edge);
}
/** The sand seas end toward a pole, where the waves crowd (`../dunes.ts` has the same). An EYE world has no poles, but its rings end before its noon. */
const polar = (x, y, z, eyed) => smooth(0.25, 0.5, Math.sqrt(eyed ? y * y + z * z : x * x + z * z));
/* ------------------------------------------------------------------ how much sand */
/** The sand's own unevenness, three waves: how many to a radian, how much of each. */
const SEAS = dunes_1.DRAA_F / 90;
const WAVES = [[1, 1, 0], [2.9, 0.3, 17], [7.3, 0.14, 41]];
/** Seas and the gaps in them are drawn out along the wind: so much slower along it, so much quicker across. */
const ALONG = 0.6;
const ACROSS = 1.6;
/** A wave of it is drawn whole while it is this many samples long, and is gone at a quarter of that. */
const SEA_SAMPLES = 6;
/** Its slope (after `heaped` asked for one). */
const HEAP = new Float64Array(3);
/** How much of a place's sand (`sandOf`) has stayed there, 0 to 1, seen `fp` fine: by chance, and by the lie of the land (`gathered`). The place's `windAt` is still in WIND. */
function heaped(w, x, y, z, fp, slope, eyed) {
    gathered(w, eyed);
    let sum = GATHER[0];
    let along = GATHER[1];
    let across = GATHER[2];
    const out = exports.WIND[5];
    // (Round a noon a radian of the way round is taken as long everywhere: the gaps run out from it like spokes.)
    const px = x;
    const py = eyed ? (0.7 * y) / out : y;
    const pz = eyed ? (0.7 * z) / out : z;
    const fx = ALONG;
    const fy = ACROSS;
    const fz = eyed ? ACROSS : ALONG;
    for (let n = 0; n < 3; n += 1) {
        const f = SEAS * WAVES[n][0];
        // (The longest goes whole or not at all: from where it is too short to be seen `combedAt` passes over to the mean of all seas.)
        const k = WAVES[n][1] * (n === 0 ? 1 : grow(f * fp * SEA_SAMPLES));
        if (k <= 0)
            break;
        const o = WAVES[n][2];
        sum += k * (0, noise_1.snoise)(w.ridgeNoise, px * f * fx - 412.5 + o, py * f * fy + 126.9, pz * f * fz + 317.3 - o, slope);
        if (slope) {
            const gx = k * f * fx * noise_1.GRAD[0];
            const gy = k * f * fy * noise_1.GRAD[1];
            const gz = k * f * fz * noise_1.GRAD[2];
            if (eyed) {
                along += gx * out;
                across += gz * py - gy * pz;
            }
            else {
                along += gz * x - gx * z;
                across += gy * exports.WIND[4] - ((gx * x + gz * z) * y) / exports.WIND[4];
            }
        }
    }
    if (slope) {
        const d = smoothSlope(-0.5, 0.5, sum);
        for (let n = 0; n < 3; n += 1)
            HEAP[n] = d * (along * exports.WIND[6 + n] + across * exports.WIND[9 + n]);
    }
    return smooth(-0.5, 0.5, sum);
}
/**
 * THE LIE OF THE LAND: sand gathers in hollows and in the lee of heights, and is swept off rises. Asked at the corners of a wide net laid along the wind (a corner
 * is some five great ridges from the next), from the world's own broad heights, and passed over smoothly between them; so a tile asks for a corner or two.
 */
const CORNERS = 300;
const EYE_CORNERS = 240;
const APART = TAU / CORNERS;
/** The fineness the heights are read at, what a height of 1 lower than its surroundings and what 1 in the lee of a height count, and the most both can do. */
const BROAD = 0.012;
const HOLLOW = 22;
const LEE = 8;
const GATHERS = 0.55;
/** What `gathered` found: how much more sand, and how that changes along the wind's line and across it (a radian of WIND's). */
const GATHER = new Float64Array(3);
const HELD = 4096;
const highKeys = new Int32Array(HELD);
const highs = new Float64Array(HELD);
const landKeys = new Int32Array(HELD);
const lands = new Float64Array(HELD);
/** The broad height at a corner. */
function highAt(w, i, j, eyed) {
    const c = ((i % CORNERS) + CORNERS) % CORNERS;
    const d = eyed ? ((j % EYE_CORNERS) + EYE_CORNERS) % EYE_CORNERS : j + 100;
    const slot = ((d & 63) << 6) | (c & 63);
    const key = d * CORNERS + c + 1;
    if (highKeys[slot] === key)
        return highs[slot];
    highKeys[slot] = key;
    placeOf(c * APART, eyed ? (d * TAU) / EYE_CORNERS : j * APART, eyed);
    const h = readThere(w, PLACE[0], PLACE[1], PLACE[2], false);
    return (highs[slot] = h > 0 ? h : 0);
}
/** How the land at a corner lies for sand, -GATHERS to GATHERS. */
function landAt(w, i, j, eyed) {
    const c = ((i % CORNERS) + CORNERS) % CORNERS;
    const d = eyed ? ((j % EYE_CORNERS) + EYE_CORNERS) % EYE_CORNERS : j + 100;
    const slot = ((d & 63) << 6) | (c & 63);
    const key = d * CORNERS + c + 1;
    if (landKeys[slot] === key)
        return lands[slot];
    landKeys[slot] = key;
    const own = highAt(w, i, j, eyed);
    const before = highAt(w, i - 2, j, eyed);
    const after = highAt(w, i + 2, j, eyed);
    const hollow = (before + after + highAt(w, i, j - 2, eyed) + highAt(w, i, j + 2, eyed)) / 4 - own;
    const dir = eyed ? -1 : windOf(w, j * APART);
    const lee = Math.max(0, ((1 + dir) / 2) * before + ((1 - dir) / 2) * after - own);
    const much = HOLLOW * hollow + LEE * lee;
    return (lands[slot] = (GATHERS * much) / (1 + Math.abs(much)));
}
function gathered(w, eyed) {
    const wide = eyed ? TAU / EYE_CORNERS : APART;
    const a = exports.WIND[0] / APART;
    const b = exports.WIND[1] / wide;
    const i = Math.floor(a);
    const j = Math.floor(b);
    const p = a - i;
    const q = b - j;
    const s = p * p * (3 - 2 * p);
    const t = q * q * (3 - 2 * q);
    const g00 = landAt(w, i, j, eyed);
    const g10 = landAt(w, i + 1, j, eyed);
    const g01 = landAt(w, i, j + 1, eyed);
    const g11 = landAt(w, i + 1, j + 1, eyed);
    const low = g00 + (g10 - g00) * s;
    const high = g01 + (g11 - g01) * s;
    GATHER[0] = low + (high - low) * t;
    GATHER[1] = ((6 * p * (1 - p)) / APART) * ((g10 - g00) * (1 - t) + (g11 - g01) * t);
    GATHER[2] = ((6 * q * (1 - q)) / wide) * (high - low);
}
/** From how much sand there are ridges, and from how much they are whole; the horned dunes end a little over where the ridges are whole. */
const RIDGES_FROM = 0.42;
const RIDGES_FULL = 0.7;
const HORNS_END = 0.72;
const HORNS_GONE = 0.8;
/* ------------------------------------------------------------------ the ridges */
/** How far the slow bend moves a great crest, in waves. (Today's whole wave folds one crest in nine back over itself, and a folded ridge has its steep side up the wind.) */
const BEND = 0.4;
/** The small ridges go with the great ones, and a little their own way: half of what they had. */
const OWN_BEND = 0.2;
/** They are few, three to a great one, low enough that their steep sides are a half tone and never a black line, and lie on its long side only: its crest and its shade stay one clean curve. */
const SMALL_F = dunes_1.DRAA_F * 3;
const SMALL_TALL = dunes_1.DUNE_TALL * 0.55;
/** The small ones are whole once their steep side is about five samples wide, the great ones at four and over: at three, as today's have it, the farthest drew as rows of dots. */
const SMALL_CLEAR = dunes_1.DUNE_CLEAR * 1.6;
const GREAT_CLEAR = dunes_1.DUNE_CLEAR * 1.4;
/** One wave's side view, `s` 0 to 1 along it, up to its crest at `a` and down after it: into SIDE its height, its slope in `s` and in `a`. */
const SIDE = new Float64Array(3);
function side(s, a) {
    const up = s < a;
    const t = up ? s / a : (1 - s) / (1 - a);
    const d = 6 * t * (1 - t);
    SIDE[0] = t * t * (3 - 2 * t);
    SIDE[1] = up ? d / a : -d / (1 - a);
    SIDE[2] = up ? (-d * t) / a : (d * t) / (1 - a);
}
/* ------------------------------------------------------------------ the horned dunes */
/** The net they stand in: this many cells along the wind's line round the world, and so many rows across it (round an EYE's noon a whole, even number: it closes). */
const CELLS = 2400;
const CELL = TAU / CELLS;
const EYE_ROWS = 1500;
/** The tallest a horned dune can be (`planet.ts`'s heights). */
const HORNED_TALL = 0.1;
/** Its size (half its width, of a cell): the least, what more sand adds, what chance adds. The least is over a third of the greatest. */
const LEAST = 0.26;
const BY_SAND = 0.28;
const BY_CHANCE = 0.08;
/** Up the wind it is this long (of its size), down it this; and its sides run on by this. */
const GENTLE = 1.35;
const STEEP = 0.28;
const HORNS = 1.05;
/** Seen with this many samples across half its width a dune is whole, and with this few it is only a tint. */
const WHOLE_AT = 1 / 10;
const TINT_AT = 0.55;
/** The cells last worked out: one row each of where its dune's middle is (along, across), its size, how whole it is, its lean, which way it looks, its cell's shape (along, across), its rank; and how whole it is once its neighbours have had their say. */
const KEPT = 2048;
const EACH = 10;
const keys = new Int32Array(KEPT);
const cells = new Float64Array(KEPT * EACH);
let of = null;
let ofSpin = 0;
let ofLocked;
/** (Sines without `Math.sin`: the same on every machine.) `a` in -PI to PI. */
const sine = (a) => {
    const b = a > Math.PI / 2 ? Math.PI - a : a < -Math.PI / 2 ? -Math.PI - a : a;
    const q = b * b;
    return b * (1 - (q / 6) * (1 - (q / 20) * (1 - (q / 42) * (1 - (q / 72) * (1 - (q / 110) * (1 - q / 156))))));
};
const turn = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);
/** The place `u` along the wind's line and `v` across it, on the unit sphere: into PLACE. */
const PLACE = new Float64Array(3);
function placeOf(u, v, eyed) {
    const cu = sine(turn(u + Math.PI / 2));
    const su = sine(turn(u));
    const cv = sine(turn(v + Math.PI / 2));
    const sv = sine(turn(v));
    PLACE[0] = eyed ? -cu : cv * cu;
    PLACE[1] = eyed ? su * cv : sv;
    PLACE[2] = eyed ? su * sv : cv * su;
}
/**
 * LANDS TOGETHER: whether what is kept here was read off land grown by rain (`landUnder.on`). The lie of the land, and whether sand lies where a horned dune would stand, are then
 * read off the grown land: always the whole world's, coarsely, never a piece of it that may or may not be here yet, so a dune hangs on nothing but its place.
 */
let onGrown = false;
const COARSE = 0.02;
const KEEP = new Float64Array(planet_1.OUT.length + 6 + under_1.UNDER.length);
/** `sandOf` a place that is not the one being baked, or its broad height (what that one's reading left behind is put back). */
function readThere(w, x, y, z, asSand) {
    const n = planet_1.OUT.length;
    KEEP.set(planet_1.OUT);
    KEEP.set(finish_1.RAW, n);
    KEEP[n + 3] = finish_1.BRUSH_ROCK[0];
    KEEP[n + 4] = biome_1.CLIMATE[0];
    KEEP[n + 5] = biome_1.CLIMATE[1];
    KEEP.set(under_1.UNDER, n + 6);
    let found = (0, under_1.lieOf)(w, x, y, z, asSand ? biome_1.BIOME_FOOTPRINT : BROAD, COARSE);
    if (asSand) {
        const slope = (0, biome_1.slopeOfOut)() * (w.eight ? 3 : 1);
        if (w.kind !== 'salt')
            (0, biome_1.climateAt)(w, x, y, z, found);
        found = (0, dunes_1.sandOf)(w, found, slope);
    }
    for (let k = 0; k < n; k += 1)
        planet_1.OUT[k] = KEEP[k];
    for (let k = 0; k < 3; k += 1)
        finish_1.RAW[k] = KEEP[n + k];
    finish_1.BRUSH_ROCK[0] = KEEP[n + 3];
    biome_1.CLIMATE[0] = KEEP[n + 4];
    biome_1.CLIMATE[1] = KEEP[n + 5];
    for (let k = 0; k < under_1.UNDER.length; k += 1)
        under_1.UNDER[k] = KEEP[n + 6 + k];
    return found;
}
/** How likely a cell with this much sand has a dune, and how large that is (of a cell), before chance has added its own. */
const likely = (s) => 1.1 * smooth(0.04, 0.4, s) * (1 - smooth(HORNS_END, HORNS_GONE, s));
const sizeBy = (s) => LEAST + BY_SAND * smooth(0.05, 0.6, s);
const MINE = new Float64Array(12);
/** The dune of a cell by itself: `along` counted on past a whole turn, `row` as it is. Where in `cells` it is. */
function cellAt(w, along, row, eyed) {
    const i = ((along % CELLS) + CELLS) % CELLS;
    const j = eyed ? ((row % EYE_ROWS) + EYE_ROWS) % EYE_ROWS : row + 800;
    const slot = ((j & 31) << 6) | (i & 63);
    const at = slot * EACH;
    const key = j * CELLS + i + 1;
    if (keys[slot] === key)
        return at;
    keys[slot] = key;
    const seed = (w.seed ^ 0x5a17) | 0;
    const roll = (n) => (0, noise_1.hash32)(seed, j * CELLS + i, n) / 4294967296;
    const wide = eyed ? TAU / EYE_ROWS : CELL;
    const u = (i - 0.5 * (j & 1) + 0.12 + 0.76 * roll(1)) * CELL;
    const v = ((eyed ? j : row) + 0.12 + 0.76 * roll(2)) * wide;
    placeOf(u, v, eyed);
    const x = PLACE[0];
    const y = PLACE[1];
    const z = PLACE[2];
    cells[at] = u;
    cells[at + 1] = v;
    cells[at + 3] = 0;
    cells[at + 9] = -1;
    const far = Math.abs(eyed ? u - Math.PI / 2 : v);
    if (far > 1.3)
        return at;
    // (The place that asked still needs its own wind.)
    MINE.set(exports.WIND);
    windAt(w, x, y, z);
    const s0 = heaped(w, x, y, z, 0, false, eyed);
    const across = exports.WIND[5];
    const alongs = exports.WIND[4];
    const blows = exports.WIND[2];
    exports.WIND.set(MINE);
    if (likely(s0) <= 0 && s0 < 0.1)
        return at;
    const s = s0 * polar(x, y, z, eyed) * readThere(w, x, y, z, true);
    const there = Math.min(1, Math.max(0, (likely(s) - roll(3)) / 0.12)) * smooth(0.6, 0.85, Math.abs(blows));
    cells[at + 2] = Math.min(CELL * alongs, wide * across) * (sizeBy(s) + BY_CHANCE * roll(4)) * (0.8 + 0.2 * there);
    cells[at + 3] = there;
    cells[at + 4] = 0.25 * (roll(5) - 0.5);
    cells[at + 5] = blows > 0 ? 1 : -1;
    cells[at + 6] = alongs;
    cells[at + 7] = across;
    cells[at + 8] = roll(6);
    return at;
}
/** ...and how whole it is among its neighbours: where two would stand in each other, the one of lower rank sinks. */
function standing(w, along, row, eyed) {
    const at = cellAt(w, along, row, eyed);
    if (cells[at + 9] >= 0)
        return at;
    let whole = cells[at + 3];
    const shift = row & 1;
    for (let b = -1; b <= 1 && whole > 0; b += 1) {
        const move = b === 0 ? 0 : shift === 1 ? -1 : 0;
        for (let a = -1; a <= (b === 0 ? 1 : 2) && whole > 0; a += 1) {
            if (a === 0 && b === 0)
                continue;
            const o = cellAt(w, along + a + move, row + b, eyed);
            if (cells[o + 3] <= 0 || cells[o + 8] < cells[at + 8])
                continue;
            const du = turn(cells[o] - cells[at]) * cells[at + 6];
            const dv = turn(cells[o + 1] - cells[at + 1]) * cells[at + 7];
            const apart = Math.sqrt(du * du + dv * dv) / (cells[o + 2] + cells[at + 2]);
            whole *= 1 - cells[o + 3] * (1 - smooth(0.8, 1.05, apart));
        }
    }
    cells[at + 9] = whole;
    return at;
}
/* ------------------------------------------------------------------ the law */
/** How much of the ground is under sand at the place `combedAt` was last asked about: 1 or 0 on a dune or beside it seen from near, the share of it all from afar. */
exports.COVER = new Float64Array(1);
/** The ridges' share: at a sea's ragged edge the sand draws back out of the troughs first. `p`: how high up the great ridge the place is, 0 to 1. */
const seaCover = (much, p) => smooth(0.05, 0.45, much - 0.45 * (1 - much) * (1 - p));
/** ...and the horned dunes' mean share where there is this much sand (measured: `Temp/dunes/try.cjs`). */
const hornCover = (s) => {
    const size = sizeBy(s) + BY_CHANCE / 2;
    return Math.max(0, Math.min(1, likely(s)) - 0.06) * size * size * HORN_AREA;
};
const HORN_AREA = 1.5;
/** Between a sea and bare ground lies a thin sheet that lets the ground through, from this much sand and whole from this, and at the most this much of the ground's tone. */
const SHEET_FROM = 0.2;
const SHEET_FULL = 0.5;
const SHEET = 0.62;
/** It reaches so far down the wind from where the sand is (radians), and draws back as far up it. */
const TRAIL = 0.014;
const TRAIL_MOST = 0.16;
/** Bare ground is scoured in broad pale streaks along the wind: how many to a radian across it, how slow along it, how much paler. */
const STREAKS = 260;
const STREAK_LONG = 0.12;
const STREAK = 0.3;
const STREAK_SAMPLES = 6;
/** Evenly spread, what `heaped` is over a world: the mean of a sea too small to be seen is taken over these. */
const HEAPS = [0.02, 0.12, 0.27, 0.43, 0.58, 0.74, 0.89, 0.985];
/** The dunes at a place seen `fp` fine, `sand` its share (`sandOf`): their height and slope into DUNE, as `dunesAt` leaves them, and COVER. */
function combedAt(w, x, y, z, fp, sand) {
    dunes_1.DUNE[0] = 0;
    dunes_1.DUNE[1] = 0;
    dunes_1.DUNE[2] = 0;
    dunes_1.DUNE[3] = 0;
    exports.COVER[0] = 0;
    if (sand <= 0)
        return;
    if (of !== w || ofSpin !== w.spin || ofLocked !== w.locked || onGrown !== under_1.landUnder.on) {
        onGrown = under_1.landUnder.on;
        of = w;
        ofSpin = w.spin;
        ofLocked = w.locked;
        keys.fill(0);
        highKeys.fill(0);
        landKeys.fill(0);
    }
    const eyed = (0, eye_1.isEyed)(w);
    // From so high that the seas themselves are too small: the mean of them all.
    const seen = grow(SEAS * fp * SEA_SAMPLES);
    const ends = polar(x, y, z, eyed);
    let mean = 0;
    if (seen < 1) {
        for (const heap of HEAPS) {
            const s = sand * ends * heap;
            const sheet = SHEET * smooth(SHEET_FROM, SHEET_FULL, s);
            mean += Math.max(seaCover(smooth(RIDGES_FROM, RIDGES_FULL, s), 0.5), sheet + (1 - sheet) * hornCover(s)) / HEAPS.length;
        }
        if (seen <= 0) {
            exports.COVER[0] = mean;
            return;
        }
    }
    windAt(w, x, y, z);
    const s = sand * ends * heaped(w, x, y, z, fp, true, eyed);
    const sx = sand * ends * HEAP[0];
    const sy = sand * ends * HEAP[1];
    const sz = sand * ends * HEAP[2];
    const u = exports.WIND[0];
    const v = exports.WIND[1];
    const along = exports.WIND[4];
    const across = exports.WIND[5];
    const much = smooth(RIDGES_FROM, RIDGES_FULL, s);
    // (Down the wind from much sand there is a little more of the thin sheet, up the wind a little less: by the sand's own slope along the wind.)
    const downwind = ((sx * exports.WIND[6] + sy * exports.WIND[7] + sz * exports.WIND[8]) * along * exports.WIND[2] * TRAIL);
    const sheet = SHEET * smooth(SHEET_FROM, SHEET_FULL, s - Math.min(TRAIL_MOST, Math.max(-TRAIL_MOST, downwind)) * smooth(0, 0.1, s));
    let cover = sheet;
    if (sheet < 0.4) {
        const k = fade(STREAKS * fp * STREAK_SAMPLES);
        if (k > 0) {
            const low = STREAKS * STREAK_LONG;
            const n = eyed ? (0, noise_1.snoise)(w.hillNoise, x * low + 9.1, (0.7 * y * STREAKS) / across, (0.7 * z * STREAKS) / across) : (0, noise_1.snoise)(w.hillNoise, x * low + 9.1, y * STREAKS, z * low - 3.3);
            cover += STREAK * k * smooth(0.1, 0.7, n);
        }
    }
    if (much > 0) {
        const great = grow(((dunes_1.DRAA_F * 3) / (TAU * along)) * GREAT_CLEAR * fp);
        const small = fade(((SMALL_F * 3) / (TAU * along)) * SMALL_CLEAR * fp);
        let p = 0.5;
        if (great > 0) {
            const a = 0.5 + 0.25 * exports.WIND[2];
            const aAcross = 0.25 * exports.WIND[3];
            const fb = dunes_1.DRAA_F / dunes_1.DUNE_BEND;
            const bend = BEND * (0, noise_1.snoise)(w.warpNoise, x * fb + 317.3, y * fb - 317.3, z * fb + 222.1, true);
            const gx = BEND * fb * noise_1.GRAD[0];
            const gy = BEND * fb * noise_1.GRAD[1];
            const gz = BEND * fb * noise_1.GRAD[2];
            const f = dunes_1.DRAA_F / TAU;
            const at = f * u + bend;
            side(at - Math.floor(at), a);
            p = SIDE[0];
            let h = dunes_1.DRAA_TALL * great * SIDE[0];
            let k = dunes_1.DRAA_TALL * great * SIDE[1];
            let ka = dunes_1.DRAA_TALL * great * SIDE[2];
            let hx = k * (f * exports.WIND[6] + gx);
            let hy = k * (f * exports.WIND[7] + gy);
            let hz = k * (f * exports.WIND[8] + gz);
            if (small > 0) {
                // How much of them the place has: most halfway up the long side, none on the steep one, both sides alike where the winds meet.
                const s0 = at - Math.floor(at);
                const up = s0 < a;
                const t = up ? s0 / a : (1 - s0) / (1 - a);
                const wide = up ? a : 1 - a;
                const share = 2 * wide - 0.5;
                const hump = 4 * t * (1 - t);
                const lean = 4 * (1 - 2 * t);
                const on = share * hump;
                const onS = ((up ? 1 : -1) * share * lean) / wide;
                const onA = (up ? 1 : -1) * (2 * hump - (share * lean * t) / wide);
                const fo = SMALL_F / dunes_1.DUNE_BEND;
                const times = SMALL_F / dunes_1.DRAA_F;
                const own = OWN_BEND * (0, noise_1.snoise)(w.warpNoise, x * fo - 911.7, y * fo + 911.7, z * fo - 638.2, true);
                const atS = times * at + own;
                side(atS - Math.floor(atS), a);
                const tall = SMALL_TALL * small;
                h += tall * on * SIDE[0];
                k = tall * (on * SIDE[1] * times + onS * SIDE[0]);
                ka += tall * (on * SIDE[2] + onA * SIDE[0]);
                const kOwn = tall * on * SIDE[1] * OWN_BEND * fo;
                hx += k * (f * exports.WIND[6] + gx) + kOwn * noise_1.GRAD[0];
                hy += k * (f * exports.WIND[7] + gy) + kOwn * noise_1.GRAD[1];
                hz += k * (f * exports.WIND[8] + gz) + kOwn * noise_1.GRAD[2];
            }
            const dm = smoothSlope(RIDGES_FROM, RIDGES_FULL, s);
            dunes_1.DUNE[0] = much * h;
            dunes_1.DUNE[1] = much * (hx + ka * aAcross * exports.WIND[9]) + dm * h * sx;
            dunes_1.DUNE[2] = much * (hy + ka * aAcross * exports.WIND[10]) + dm * h * sy;
            dunes_1.DUNE[3] = much * (hz + ka * aAcross * exports.WIND[11]) + dm * h * sz;
            p = 0.5 + great * (p - 0.5);
        }
        cover = Math.max(cover, seaCover(much, p));
    }
    // The horned dunes: each from its own cell's middle, the same from every tile and every fineness.
    if (s < 0.95 && Math.abs(exports.WIND[2]) > 0.5) {
        const unit = Math.min(CELL * along, (eyed ? TAU / EYE_ROWS : CELL) * across);
        const typical = (sizeBy(s) + BY_CHANCE / 2) * unit;
        const tint = 1 - Math.min(1, Math.max(0, (TINT_AT - fp / typical) / (TINT_AT - WHOLE_AT)));
        if (tint > 0)
            cover += (1 - cover) * hornCover(s) * tint;
        const most = (LEAST + BY_SAND + BY_CHANCE) * unit;
        if (fp < TINT_AT * most) {
            const wide = eyed ? TAU / EYE_ROWS : CELL;
            const row = Math.floor(v / wide);
            // (No dune reaches farther than this from its middle, and none stands in the outer eighth of its cell: of the nine cells round a place five can matter.)
            const high = v / wide - row;
            const far = (most / (wide * across)) * 1.02;
            const long = ((GENTLE > STEEP + HORNS + 0.125 ? GENTLE : STEEP + HORNS + 0.125) * most * 1.02) / (CELL * along);
            for (let b = high < far - 0.12 ? -1 : 0; b <= (high > 1.12 - far ? 1 : 0); b += 1) {
                const run = u / CELL + 0.5 * ((row + b) & 1);
                const first = Math.floor(run);
                const in1 = run - first;
                for (let c = in1 < long - 0.12 ? -1 : 0; c <= (in1 > 1.12 - long ? 1 : 0); c += 1) {
                    const at = standing(w, first + c, row + b, eyed);
                    const whole = cells[at + 9];
                    if (whole <= 0)
                        continue;
                    const size = cells[at + 2];
                    const q = (turn(v - cells[at + 1]) * cells[at + 7]) / size;
                    if (q <= -1 || q >= 1)
                        continue;
                    const look = cells[at + 5];
                    const lean = cells[at + 4];
                    const r = (turn(u - cells[at]) * cells[at + 6] * look) / size - HORNS * q * q - lean * q;
                    if (r <= -GENTLE || r >= STEEP)
                        continue;
                    const up = r < 0 ? 1 - (r * r) / (GENTLE * GENTLE) : 1 - r / STEEP;
                    const sides = 1 - q * q;
                    const near = Math.min(1, Math.max(0, (TINT_AT - fp / size) / (TINT_AT - WHOLE_AT)));
                    if (near <= 0)
                        continue;
                    // (The least of the three, not all of them at once: a dune half there would be a speck, its very top.)
                    cover = Math.max(cover, Math.min(near, smooth(0, 0.5, whole), smooth(0, r < 0 ? 0.1 + 0.4 * Math.min(1, r * -2) : 0.1, up * sides)));
                    const tall = (HORNED_TALL * whole * near * size) / unit;
                    const h = tall * up * sides;
                    if (h <= dunes_1.DUNE[0])
                        continue;
                    dunes_1.DUNE[0] = h;
                    const dr = tall * sides * (r < 0 ? (-2 * r) / (GENTLE * GENTLE) : -1 / STEEP);
                    const du = (dr * cells[at + 6] * look) / size;
                    const dv = ((tall * up * -2 * q - dr * (2 * HORNS * q + lean)) * cells[at + 7]) / size;
                    dunes_1.DUNE[1] = du * exports.WIND[6] + dv * exports.WIND[9];
                    dunes_1.DUNE[2] = du * exports.WIND[7] + dv * exports.WIND[10];
                    dunes_1.DUNE[3] = du * exports.WIND[8] + dv * exports.WIND[11];
                }
            }
        }
    }
    exports.COVER[0] = mean * (1 - seen) + cover * seen;
    // Along the ground only.
    const out = dunes_1.DUNE[1] * x + dunes_1.DUNE[2] * y + dunes_1.DUNE[3] * z;
    dunes_1.DUNE[1] -= out * x;
    dunes_1.DUNE[2] -= out * y;
    dunes_1.DUNE[3] -= out * z;
}
/** From how little sand (`sandOf`) the ground is the desert's own again, as it is where no sand can lie: no edge is drawn along the end of the sand's country. */
const COUNTRY = 0.3;
/** What sand buries: grass, thin or whole, and moss. (Woods stand only where it is wet.) */
const SPARSE = new Set([biome_1.BIOME.GRASS, biome_1.BIOME.SAVANNA, biome_1.BIOME.TUNDRA, ...biome_1.BELTS.map(([kind]) => kind)]);
/** What lies at the place last asked, `given` the ground `biome.ts` has for it (its climate still in CLIMATE): sand, bare ground, or from afar the two tints between them. */
function groundUnder(w, given, h, sand) {
    // (Where the seas shrink a pan is the floor of one that dried, and no other is: grown/seas.ts.)
    // (A desert's pans end where they end: `biome.ts` strews that edge with dots, which beside brown ground are loud.)
    const was = w.kind === 'desert' && (given === biome_1.BIOME.SALT || given === biome_1.BIOME.DUNES) ? (w.seas === undefined && h < 0.06 && biome_1.CLIMATE[1] < 0.25 ? biome_1.BIOME.SALT : biome_1.BIOME.DUNES) : given;
    // (LANDS TOGETHER: where who lives there was asked, loose sand comes first: grass stands beside a dune and not on it.)
    if (w.grown && SPARSE.has(was)) {
        const lies = exports.COVER[0] * smooth(0, COUNTRY, sand);
        return lies < 1 / 2 ? was : lies < 5 / 6 ? biome_1.BIOME.HALF_SAND : biome_1.BIOME.LOOSE_SAND;
    }
    if (was !== biome_1.BIOME.DUNES && was !== biome_1.BIOME.HOT_DESERT && was !== biome_1.BIOME.COLD_DESERT && was !== biome_1.BIOME.SALT)
        return was;
    const inside = smooth(0, COUNTRY, sand);
    if (was === biome_1.BIOME.SALT) {
        const lies = exports.COVER[0] * inside;
        return lies < 1 / 3 ? was : lies < 2 / 3 ? biome_1.BIOME.SALT_SAND : biome_1.BIOME.LOOSE_SAND;
    }
    if (inside <= 0)
        return was;
    // (Cold desert is as brown as bare ground: there the sand thins out into it, elsewhere the bare ground does.)
    const cold = was === biome_1.BIOME.COLD_DESERT;
    const lies = cold ? exports.COVER[0] * inside : 1 - (1 - exports.COVER[0]) * inside;
    return lies < 1 / 6 ? (cold ? was : biome_1.BIOME.BARE) : lies < 1 / 2 ? biome_1.BIOME.THIN_SAND : lies < 5 / 6 ? biome_1.BIOME.HALF_SAND : exports.COVER[0] < 0.5 ? was : biome_1.BIOME.LOOSE_SAND;
}
