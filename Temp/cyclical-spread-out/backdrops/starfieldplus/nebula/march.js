"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AIR = exports.grainTable = exports.NEAR = exports.strengthOf = exports.lentBy = exports.OWN = exports.paleAt = exports.SKYLIT = exports.LOOK = exports.newTold = exports.SLABS = void 0;
exports.relit = relit;
exports.grainBySlices = grainBySlices;
exports.look = look;
/**
 * NEBULAE, LOOKED AT (`./volume.ts` made them): what one line of sight goes through in one nebula, from anywhere, outside it or in
 * it: WHAT IS THERE, in slabs from the nearest to the farthest, in the words every layer reads (`../../seeing/matter.ts`). No colour
 * is chosen here and no layer is asked for: `seeing/layers.ts` does the looking (Luke, 2026-12-22: "switchable layers to view
 * everything through").
 *
 * What is told, and why it is there:
 * - `glow`: gas the front has torn apart, joining up again; as the square of how thick it is, so its lumps and threads stand out:
 *   thickest where it streams off the skin, and all through the hollow it has spread into (`volume.ts` `torn`), till a sun's wind has
 *   blown it away; only with a sun near that strips gas, or in a blast's sheet;
 * - `hard`: which gas shows: oxygen near a very hot sun (round a dying one it outshines hydrogen, in a star-birth cloud hardly ever) or at the front of a blast, hydrogen further off, sulphur at the skin;
 * - `dust`: what is still cold, and a little in the torn gas; `lit` and `by`: the starlight that reaches it through the dust before it
 *   (its threads bright on the side that faces the sun), and how hot it looks by then: dust takes the blue out;
 * - `hot`: inside a young blast.
 *
 * NEAR GAS IS THIN (`NEAR`; Luke's rule: what would a person truly see from that spot): a cloud's light and its dust add up along the line of
 * sight, and what lies close before your eye counts for little. So from outside all of it counts, and in it you see its far walls, faintly,
 * through next to nothing. One law of how far off each bit of gas is: no switch as you fly in.
 */
const matter_1 = require("../../seeing/matter");
const folds_1 = require("./folds");
const makers_1 = require("./makers");
const volume_1 = require("./volume");
/** The most slabs a line is told in. */
exports.SLABS = 14;
const newTold = () => ({ n: 0, slab: Array.from({ length: exports.SLABS }, matter_1.nothing), at: new Float64Array(exports.SLABS), own: new Float64Array(exports.SLABS).fill(1), stays: new Float64Array(exports.SLABS).fill(1), warm: new Float64Array(exports.SLABS), rest: new Float64Array(exports.SLABS).fill(1) });
exports.newTold = newTold;
/**
 * The same line at another hour, its guests' light `times` as strong: in a dark cloud with a dead sun by it and no hot sun of its own (all that glows there is lent), where nothing else changes. What the sky and its own suns throw on it stays.
 * (Its light and its glow go up and down with the lamp; that its hard light also reaches less far is left to the next look.)
 */
function relit(t, times) {
    for (let k = 0; k < t.n; k += 1) {
        const s = t.slab[k];
        const sum = t.stays[k] + times * (1 - t.stays[k]);
        s.by = sum > 0 ? (t.warm[k] + times * (s.by - t.warm[k])) / sum : 0;
        s.lit *= sum;
        s.glow *= times;
        const rest = t.rest[k] + times * (1 - t.rest[k]);
        t.own[k] = rest > 0 ? t.own[k] / rest : 1;
    }
}
exports.LOOK = {
    /** Steps through a whole block. */
    steps: 96,
    /** How bright torn gas is, the skin being eaten, a blast's sheet, and a dying sun's shell. */
    glow: 4.6,
    skin: 0.9,
    /** ...and what fills the hollows: torn gas that has not blown away yet. It glows as the square of how thick it is, so its folds stand out (`folds`: how much thicker a thread is than what lies between). */
    hollow: 0.2,
    folds: 7,
    /** How much harder the light is that glows where a sun strips oxygen too, against where it strips hydrogen alone. */
    oxygen: 0.42,
    /** How much of a cloud's grain is in its great folds. */
    great: 0.6,
    /** ...and how strong the smallest threads are to one right before them; and how far off (half blocks) they are too small to see. */
    close: 0.32,
    far: 0.8,
    /** How far the small eddies push a wall to and fro along the light that ate it (half blocks, for a whole fold): a front eats unevenly, and what it leaves stands out in fingers toward its sun. */
    fingers: 0.2,
    /** Dust that is left in torn gas, against cold. */
    haze: 0.005,
    /** How much thicker cold gas is in its threads than between them, in the same way. */
    threads: 4.2,
    /** How much later than now (a share of the cloud's gas) the front must be due at a place for its dust to lie there whole: nearer its turn the gas is warmed through already and drifts off, so a wall's edge and a small lump are smoke. */
    smoke: 0.06,
    /**
     * A FRONT SWEEPS UP what lies before it into a dense wall, and only the wall is black: so far on from the front (`swept`, a share of the cloud's gas) its dust is by so much thinner (the power of e), down to `left` of it, and there the cloud is as thin and veiled as any
     * dark one. (Till 2026-12-24 all of it was as thick as the wall: from outside a star-birth cloud was a solid brown ball with a glow let into it, and at its rim the ball it is worked out in showed.) As seen from outside; from within all of it stays: those are the walls round you.
     */
    swept: 0.1,
    left: 0.09,
    sheet: 0.012,
    shell: 3,
    /** How a dying sun's puffs are folded, and a blast's sheet: how far its threads stand off it, and how much brighter they are. */
    puffs: 8,
    torn: 0.3,
    strands: 2.4,
    /** How much a thread of cold gas is brighter on the side that faces its sun than on the other. */
    faces: 6,
    /** ...and how much of the light a wall has whichever way it faces, thrown about in the cloud. */
    thrown: 0.52,
    /** How warm the light is that a side in the sun throws back (a share of how hot the sun looks from there), and how much bluer it is in the shade. */
    warm: 0.5,
    shade: 0.4,
    /** Starlight on a place half a block from a sun of full power (`matter.ts`: 1 is an ordinary place in a disc). */
    light: 600,
};
/**
 * A BLAST SWEEPS UP what it runs through: its sheet is the thicker the farther it has come (`grows`, by the power of e, from the age `from`), till it has spent itself (`tired`) and goes out (`out`: nothing is left).
 */
const SWEPT = { from: 0.29, grows: 5.6, tired: 0.58, out: 0.95 };
const sweptAt = (age) => Math.exp(SWEPT.grows * Math.max(0, Math.min(SWEPT.tired, age) - SWEPT.from)) * (1 - smooth(SWEPT.tired, SWEPT.out, age));
/**
 * A DARK CLOUD IS SOMETHING IN FRONT OF LIGHT, not a hole in it: the starlight of the whole galaxy falls on its dust from every side, faint (`much`, in the measure of `LOOK.light`), and creeps round its thin rim and through its veils, while
 * its heart keeps `heart` of it (by all the dust on a line: from `rim` magnitudes on, `thick`: how soon), and its thick lumps less than what lies between them (`lumps`); where suns are born all of it has `born`. More on the side most of it comes from (`side`), and reddened by what it came through, but for what blue suns near by give it
 * (`warm`, and `blue` from 7500 to 11500 kelvin). From far off (`far`, in its own sizes: from the one on, from the other altogether) all its dust has the same light, `plain`, and more of it the farther it lies toward where most of the starlight comes from (`sided`), never less: on a small one the bright rim was a pale line drawn round a flat patch, and with one light for all of it (till 2026-12-24) a flat patch still.
 */
exports.SKYLIT = { much: 2000, heart: 0.28, born: 0.34, rim: 0.7, thick: 0.8, lumps: 1.1, side: 0.45, warm: 0.3, blue: 0.66, far: [2.5, 5.5], plain: 0.38, sided: 1.6 };
/** How dark a dark cloud is, by how far off you are (its own sizes): what you stand close to you see into, so a large near one is paler than a small far one. */
const paleAt = (off) => {
    const t = Math.max(0, Math.min(1, (off - 1) / 4));
    return 0.62 + 0.38 * t * t * (3 - 2 * t);
};
exports.paleAt = paleAt;
/** A dark one's own light is its dust's and goes with it as you come near, more than the dust does: by this power of it. */
exports.OWN = 2.6;
/** ...but what a dead sun beside it throws on that dust goes only as the dust itself does. How much of a cloud's light can be so: none without a guest, all by a strong one. */
const lentBy = (guests, times = 1) => Math.min(1, ((guests ?? []).reduce((sum, g) => sum + g.power, 0) * times) / 0.5);
exports.lentBy = lentBy;
/** The power a picture of it is laid with (`live.ts`); its own light is taken down by the rest dot by dot (`kept.ts` `sight`), for one power goes for all of a picture. */
const strengthOf = (lent) => exports.OWN - (exports.OWN - 1) * lent;
exports.strengthOf = strengthOf;
/** Gas this far off (half a cloud's block) counts for half of what it does from afar; nearer, less, as the square of how near. */
exports.NEAR = 0.62;
/** How far the front's fine grain (finer than the block is kept) moves it. */
const GRAIN = 0.2;
/** A slab is closed when this much dust is in it (magnitudes), so what is behind it is dimmed by it. */
const CLOSE = 0.6;
const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
/* The folds its gas lies in (`folds.ts`), read twice: threads as long as half the cloud, and those a fourth as long, turned, hanging in them. */
let folded = null;
/** The folds made (once: the helper makes them before they are needed). */
const grainTable = () => (folded ?? (folded = (0, folds_1.foldsTable)()));
exports.grainTable = grainTable;
/** ...the same, a piece at a time. */
function* grainBySlices() {
    folded ?? (folded = yield* (0, folds_1.foldsBySlices)());
}
/** Its great folds alone, at the place `grainAt` was last asked for. (The small ones are lost in a wall's outline: a line of sight goes by many of them, and what is left is as smooth as if there were none.) */
const greatest = new Float64Array(1);
/** The gas's own grain at a place, about -0.5 to 0.5; `all`: with its small threads (0 to 1: a cloud so far off that they are smaller than a dot has none); `close`: and with the smallest, a fourth of those again, which only one near by sees (0 to 1). */
function grainAt(x, y, z, all, close = 0) {
    const t = folded ?? (0, exports.grainTable)();
    const great = (0, folds_1.foldsAt)(t, x * 0.52 + 0.31, y * 0.52 + 0.77, z * 0.52 + 0.13) - 0.5;
    greatest[0] = great;
    if (all <= 0)
        return great * exports.LOOK.great;
    const small = (0, folds_1.foldsAt)(t, (0.36 * x + 0.48 * y - 0.8 * z) * 2.1, (-0.8 * x + 0.6 * y) * 2.1 + 0.4, (0.48 * x + 0.64 * y + 0.6 * z) * 2.1 + 0.2) - 0.5;
    if (close <= 0)
        return great * exports.LOOK.great + small * (1 - exports.LOOK.great) * all;
    const least = (0, folds_1.foldsAt)(t, (0.6 * x + 0.8 * z) * 7.7 + 0.5, y * 7.7 + 0.1, (0.6 * z - 0.8 * x) * 7.7 + 0.8) - 0.5;
    return great * exports.LOOK.great + small * (1 - exports.LOOK.great) * all + least * exports.LOOK.close * close;
}
/**
 * What the light and the torn gas are at each place of a block, side by side, for a look asks for them together (`AIR` numbers a place, `m` places a side): the starlight that arrives, and
 * that times its suns' heat; how much of the gas hard light keeps stripped, and of its oxygen; how much torn gas has spread there; how much hard light falls there. All carried from each sun (`lightVolume`).
 */
exports.AIR = 6;
const airs = new WeakMap();
function airOf(v, on) {
    // (And which lighting of it this is: its guests change its light at the same age.)
    const word = `${v.age}/${on.join()}/${v.lightings ?? 0}`;
    const known = airs.get(v);
    if (known !== undefined && known.word === word)
        return known.air;
    const { m, lit, torn, hard } = v;
    const air = known?.air ?? new Float32Array(m ** 3 * exports.AIR);
    for (let at = 0, from = 0; from < m ** 3; from += 1, at += exports.AIR) {
        air[at] = lit[from * 2];
        air[at + 1] = lit[from * 2 + 1];
        air[at + 2] = hard[from * 3];
        air[at + 3] = hard[from * 3 + 1];
        air[at + 4] = torn[from];
        air[at + 5] = hard[from * 3 + 2];
    }
    airs.set(v, { word, air });
    return air;
}
/** The way the starlight goes at a place, into `way`: a unit way from the sun, and how much of one mind the suns are there (0: from every side alike). */
const way = new Float64Array(4);
function wayAt(v, x, y, z) {
    const { m, ways } = v;
    const i = Math.max(0, Math.min(m - 1, ((x + 1) * 0.5 * m) | 0));
    const j = Math.max(0, Math.min(m - 1, ((y + 1) * 0.5 * m) | 0));
    const k = Math.max(0, Math.min(m - 1, ((z + 1) * 0.5 * m) | 0));
    const o = ((k * m + j) * m + i) * 3;
    const [a, b, c] = [ways[o], ways[o + 1], ways[o + 2]];
    const long = Math.sqrt(a * a + b * b + c * c);
    way[3] = long;
    const by = long > 1e-9 ? 1 / long : 0;
    way[0] = a * by;
    way[1] = b * by;
    way[2] = c * by;
}
/** What `airAt` last read: its `AIR` numbers, in their order. (An array and not names of their own: those would be made anew at every step.) */
const here = new Float64Array(exports.AIR);
function airAt(air, n, x, y, z) {
    const most = n - 1.001;
    let gx = (x + 1) * 0.5 * n - 0.5;
    let gy = (y + 1) * 0.5 * n - 0.5;
    let gz = (z + 1) * 0.5 * n - 0.5;
    gx = gx < 0 ? 0 : gx > most ? most : gx;
    gy = gy < 0 ? 0 : gy > most ? most : gy;
    gz = gz < 0 ? 0 : gz > most ? most : gz;
    const ix = gx | 0;
    const iy = gy | 0;
    const iz = gz | 0;
    const fx = gx - ix;
    const fy = gy - iy;
    const fz = gz - iz;
    const o = ((iz * n + iy) * n + ix) * exports.AIR;
    const q = o + n * exports.AIR;
    const p = o + n * n * exports.AIR;
    const r = p + n * exports.AIR;
    const wa = (1 - fx) * (1 - fy) * (1 - fz);
    const wb = fx * (1 - fy) * (1 - fz);
    const wc = (1 - fx) * fy * (1 - fz);
    const wd = fx * fy * (1 - fz);
    const we = (1 - fx) * (1 - fy) * fz;
    const wf = fx * (1 - fy) * fz;
    const wg = (1 - fx) * fy * fz;
    const wh = fx * fy * fz;
    for (let c = 0; c < exports.AIR; c += 1)
        here[c] = air[o + c] * wa + air[o + c + exports.AIR] * wb + air[q + c] * wc + air[q + c + exports.AIR] * wd + air[p + c] * we + air[p + c + exports.AIR] * wf + air[r + c] * wg + air[r + c + exports.AIR] * wh;
}
/** The suns that ate a cloud's hollows, whether or not they burn now: where a wall stands is what they left, and does not move when one goes out. */
const eaters = new WeakMap();
/** The way a wall at a place was eaten, into `finger`: from its suns, the nearer and the stronger the more; less than a whole way where they ate it from two sides at once, and none in a cloud no sun has eaten. */
const finger = new Float64Array(3);
function fingerAt(v, x, y, z) {
    let mine = eaters.get(v);
    if (mine === undefined)
        eaters.set(v, (mine = v.lamps.filter((l) => l.heat >= makers_1.HOT)));
    let [a, b, c] = [0, 0, 0];
    for (let k = 0; k < mine.length; k += 1) {
        const l = mine[k];
        const [p, q, r] = [x - l.x, y - l.y, z - l.z];
        const r2 = p * p + q * q + r * r + 0.02;
        const much = l.power / (r2 * Math.sqrt(r2));
        a += p * much;
        b += q * much;
        c += r * much;
    }
    const by = 1 / Math.sqrt(a * a + b * b + c * c + 0.1);
    finger[0] = a * by;
    finger[1] = b * by;
    finger[2] = c * by;
}
/** Two curves asked for at every step, kept in tables: how fast the stream off the skin thins, and how lumps stand out. */
const THINS = Float32Array.from({ length: 1025 }, (_, n) => Math.exp(-n / 128));
const STANDS = Float32Array.from({ length: 1025 }, (_, n) => ((n / 1024) * 1.5) ** 1.35);
/**
 * Looks from (ox, oy, oz) along the unit way (dx, dy, dz), all in the block's own places; `on`: which of its lamps burn; `aside`:
 * 0 to 1, how far into its first step this line begins (each cell its own, so no steps show); `long`: how
 * many times longer its steps are than they need be (a picture whose dots are wider than a cell).
 */
function look(v, on, ox, oy, oz, dx, dy, dz, aside, out, long = 1) {
    out.n = 0;
    // Where the line goes in and out of the ball the gas is in.
    const b = ox * dx + oy * dy + oz * dz;
    const c = ox * ox + oy * oy + oz * oz - 0.96;
    const root = b * b - c;
    if (root <= 0)
        return out;
    const half = Math.sqrt(root);
    const from = Math.max(0, -b - half);
    const to = -b + half;
    if (to <= from)
        return out;
    const { n, cells, m: side, age, dust, kind, bare, cubes, sky } = v;
    const air = airOf(v, on);
    // (A cloud made from so few numbers is far off: its small threads would be finer than a dot.)
    const threads = n > 40 ? 1 : 0;
    // (A blast's sheet is thin: it takes shorter steps not to be stepped over.)
    const short = ((kind === 'remnant' ? 1.3 : 2) / exports.LOOK.steps) * long;
    let ds = short;
    // (Little cubes across the block, a step.)
    const wide = n / volume_1.CUBE / 2;
    // (A finger may stand this many cubes out from where its gas lay.)
    const reach = 1 + Math.floor(exports.LOOK.fingers * 0.5 * wide);
    const strides = (volume_1.CUBE * 2) / n / short;
    const blast = kind === 'remnant';
    const swept = blast ? exports.LOOK.sheet * sweptAt(age) : 0;
    const ember = kind === 'planetary';
    // (How far outside you are: 0 in it, 1 from here on.)
    const outside = kind !== 'birth' ? 0 : smooth(0.98, 1.4, Math.sqrt(ox * ox + oy * oy + oz * oz));
    // (A dark one so far off that it is small: 0 near, 1 from there on; and the way to most of the starlight, as long as one over its own length.)
    const small = kind === 'dark' && sky !== undefined ? smooth(exports.SKYLIT.far[0], exports.SKYLIT.far[1], Math.sqrt(ox * ox + oy * oy + oz * oz)) : 0;
    const leans = small > 0 && sky !== undefined ? (small * exports.SKYLIT.sided) / Math.max(0.05, Math.sqrt(sky[0] * sky[0] + sky[1] * sky[1] + sky[2] * sky[2])) : 0;
    for (const s of out.slab)
        s.rich = ember ? 1 : 0;
    let before = -1;
    let deep = 0;
    // The slab being filled: sums, made into shares as it is closed.
    let [sDust, sGlow, sHard, sLit, sBy, sHot] = [0, 0, 0, 0, 0, 0];
    let [sAt, sMuch, now] = [0, 0, 0];
    // (And how much of its light is what the whole sky throws on it: the rest is some sun's.)
    let [sSky, sStays, sWarm] = [0, 0, 0];
    const { lent } = v;
    const close = () => {
        if (sDust < 0.004 && sGlow < 0.0008)
            return;
        const s = out.slab[Math.min(out.n, exports.SLABS - 1)];
        if (out.n < exports.SLABS)
            out.n += 1;
        else
            return;
        s.dust = sDust;
        s.glow = sGlow;
        s.hard = sGlow > 0 ? sHard / sGlow : 0;
        s.lit = sDust > 0 ? sLit / sDust : 0;
        s.by = sLit > 0 ? sBy / sLit : 0;
        s.hot = sHot;
        out.at[out.n - 1] = sMuch > 0 ? sAt / sMuch : now;
        out.own[out.n - 1] = sLit + sGlow > 0 ? sSky / (sLit + sGlow) : 1;
        out.stays[out.n - 1] = sLit > 0 ? sStays / sLit : 1;
        out.rest[out.n - 1] = sLit + sGlow > 0 ? sStays / (sLit + sGlow) : 1;
        out.warm[out.n - 1] = sLit > 0 ? sWarm / sLit : 0;
        sAt = sMuch = sSky = sStays = sWarm = 0;
        [sDust, sGlow, sHard, sLit, sBy, sHot] = [0, 0, 0, 0, 0, 0];
    };
    /** How much the gas at this step counts for, by how far off it is (`NEAR`). */
    let counts = 1;
    const glows = (much, hard) => {
        sGlow += much * counts;
        sAt += much * counts * now;
        sMuch += much * counts;
        sHard += much * counts * hard;
    };
    for (let s = from + aside * ds; s < to; s += ds) {
        now = s;
        const x = ox + dx * s;
        const y = oy + dy * s;
        const z = oz + dz * s;
        const cx = ((x + 1) * wide) | 0;
        const cy = ((y + 1) * wide) | 0;
        const cz = ((z + 1) * wide) | 0;
        if (cx >= 0 && cy >= 0 && cz >= 0 && cx < cubes && cy < cubes && cz < cubes) {
            // (Nothing here: on, in whole steps, to where there might be something.)
            const off = bare[(cz * cubes + cy) * cubes + cx];
            // (Next to gas a finger of it may stand here.)
            if (off > reach) {
                before = -1;
                ds = short;
                s += ds * Math.floor((off - 1 - reach) * strides);
                continue;
            }
        }
        airAt(air, side, x, y, z);
        const fine = blast && gasHere(cells, n, x, y, z) < volume_1.LEAST_GAS ? 0 : grainAt(x, y, z, blast ? threads * 0.25 : threads);
        let g = 0;
        if (blast || ember)
            g = gasHere(cells, n, x, y, z);
        else {
            fingerAt(v, x, y, z);
            const out = exports.LOOK.fingers * greatest[0];
            g = gasHere(cells, n, x + finger[0] * out, y + finger[1] * out, z + finger[2] * out);
        }
        const spread = blast || ember ? 0 : here[4];
        if (g < volume_1.LEAST_GAS && spread < volume_1.LEAST_TORN) {
            before = -1;
            continue;
        }
        counts = (s * s) / (s * s + exports.NEAR * exports.NEAR);
        let f = there[0];
        if (blast) {
            f += exports.LOOK.torn * fine;
            if (before >= 0) {
                // The sheet is thin: what it adds goes by how slowly the line crosses it.
                const at = (f + before) / 2 - age;
                const wide = 0.017;
                const thin = Math.min(3.4, wide / (Math.abs(f - before) + 0.004)) ** 2.3 * swept * smooth(0.05, 0.8, g) * Math.exp(exports.LOOK.strands * fine);
                glows(thin * Math.exp(-((at / wide) ** 2)), 1);
                glows(thin * (1.2 * Math.exp(-(((at + 0.045) / (wide * 1.4)) ** 2)) + (at < -0.05 ? 0.22 * Math.exp((at + 0.05) * 14) : 0)), 0.38);
                if (at < -0.03)
                    sHot = Math.max(sHot, 8 * Math.exp(-age * 6));
            }
            before = f;
            continue;
        }
        f += GRAIN * fine;
        const cold = (0, volume_1.coldOf)(f, age);
        let dusty = cold > 0 && !ember ? cold * (0.12 + 0.88 * smooth(0, exports.LOOK.smoke, f - age)) : cold;
        if (outside > 0 && dusty > 0)
            dusty *= 1 - outside * (1 - exports.LOOK.left) * (1 - Math.exp(-Math.max(0, f - age) / exports.LOOK.swept));
        // (The smallest threads only on a wall right before you: what glows is seen through and through, and of so many so small nothing would be left but grain.)
        const beside = cold > 0.2 && s < exports.LOOK.far && !ember ? threads * (1 - s / exports.LOOK.far) : 0;
        const walled = beside > 0 ? grainAt(x, y, z, threads, beside) : fine;
        const thick = g * Math.exp(exports.LOOK.threads * walled);
        if (ds > short * 0.35 && thick * dusty * ds * counts * dust > 0.35 && !ember) {
            // (Into a wall it goes by short steps, from the last place that was clear: all that is seen of it is its skin, and one long step would come down in it now here, now there: grain.)
            s -= ds;
            ds = short * 0.3;
            continue;
        }
        let haze = 0;
        if (cold < 1) {
            const near = Math.max(0, Math.min(1, here[2]));
            const pale = Math.max(0, Math.min(1, here[3]));
            if (near > 0 && ember) {
                // (Its fast thin wind has swept the middle clear: what glows is the shell between, in the order of its heat: the hardest light is spent first, so oxygen's blue inside, then hydrogen, and deep red at the rim.)
                const way = f / age;
                glows(exports.LOOK.shell * (0.22 + 0.78 * smooth(0.3, 0.62, way)) * (1 - cold) * near * Math.sqrt(g) * Math.exp(exports.LOOK.puffs * fine) * ds, 0.14 + 0.86 * (1 - smooth(0.5, 1, way)) * (0.4 + 0.6 * pale));
            }
            else if (near > 0) {
                const stream = f >= age ? 1 : THINS[Math.min(1024, ((age - f) * (128 / 0.06)) | 0)];
                const lumps = STANDS[Math.min(1024, (thick * (1024 / 1.5)) | 0)];
                const share = (1 - cold) * ds;
                // (Eaten a moment ago it still stands off the skin, thick; then it spreads and fills the hollow, till it is blown away.)
                const hollow = spread * Math.exp(exports.LOOK.folds * fine);
                // (What streams off the skin and the skin itself share what light is left there; the hollow's own glow is the light it spends.)
                const [skins, fills] = [exports.LOOK.glow * stream * lumps * share * here[5], exports.LOOK.hollow * hollow * hollow * share * near];
                glows(skins, 0.32 + 0.1 * pale);
                glows(fills, 0.38 + exports.LOOK.oxygen * pale);
                haze = exports.LOOK.haze * hollow * (1 - cold);
            }
        }
        // The skin being eaten: the line goes through it at one place between two steps, worked out.
        if (before >= 0 && before > age !== f > age) {
            const back = ds * (1 - (age - before) / (f - before));
            const skin = exports.LOOK.skin * (ember ? 0.3 : 1) * skinAt(v, air, x - dx * back, y - dy * back, z - dz * back, g, dx, dy, dz);
            // (Seen from the open side the skin is before the dust, from behind after it.)
            if (f > age) {
                glows(skin, 0.16);
                close();
            }
            else {
                close();
                glows(skin, 0.16);
            }
        }
        before = f;
        const stops = ((thick * dusty + haze) * (ember ? 0.05 : dust) * ds * counts) / 0.921;
        // How far the next step goes. (Long since eaten, the gas changes only as slowly as its folds do: the farther. Close by, where a dot is small: less far.)
        const stepped = ds;
        ds = cold === 0 && age - f > 0.25 ? short * 1.6 : short;
        if (s < 0.4)
            ds *= 0.4 + 1.5 * s;
        if (stops > 0) {
            let all = here[0];
            if (cold > 0.3 && all > 0.004) {
                // (The side of a thread that faces the sun has the light, and its back is in its own shade: less gas a little way toward the sun is more light here.)
                wayAt(v, x, y, z);
                const by = 0.025 - 0.014 * beside;
                const less = walled - grainAt(x - way[0] * by, y - way[1] * by, z - way[2] * by, threads, beside);
                // (By how much of it comes from that way, and not by the way alone: so each sun lights its own side, and one put out takes only its own with it.)
                // (No sun takes more away than it gives: or putting one out would brighten a wall.)
                all = Math.max(0.03 * all, Math.min(all, exports.LOOK.thrown * all + Math.max(-exports.LOOK.thrown, exports.LOOK.faces * less) * way[3]));
            }
            sDust += stops;
            sAt += stops * s;
            sMuch += stops;
            sLit += stops * all * exports.LOOK.light;
            // (Not by how much of it faces the sun: what gets to a thread's shaded side was thrown there by other dust, and blue light is thrown the most. So the side in the sun is warm and the shade is blue, as on the ground.)
            const byWas = sBy;
            if (here[0] > 0)
                sBy += (exports.LOOK.warm + exports.LOOK.shade * (1 - all / here[0])) * stops * all * (here[1] / here[0]) * exports.LOOK.light;
            // (Its own suns' part, where a guest shines beside them.)
            if (lent != null) {
                const edge = 1 - 1.001 / side;
                const own = 1 - (0, volume_1.sample)(lent, side, Math.max(-edge, Math.min(edge, x)), Math.max(-edge, Math.min(edge, y)), Math.max(-edge, Math.min(edge, z)));
                sStays += own * stops * all * exports.LOOK.light;
                sWarm += own * (sBy - byWas);
            }
            if (sky !== undefined) {
                // (In a cloud where suns are born only on what is cold still, and as faint as in a dark one's heart: what they light and what glows has its own. In both its thick lumps have less than what lies between them, so it has folds and is no flat patch.)
                const falls = stops * exports.SKYLIT.much * sky[4] * (0.55 + 0.9 * Math.exp(-exports.SKYLIT.lumps * thick)) * (kind === 'dark' ? 1 : exports.SKYLIT.born * cold) * (1 + exports.SKYLIT.side * (x * sky[0] + y * sky[1] + z * sky[2]) + leans * Math.max(0, x * sky[0] + y * sky[1] + z * sky[2]));
                sLit += falls;
                sSky += falls;
                sStays += falls;
                const warm = falls * sky[3] * (exports.SKYLIT.warm + (exports.SKYLIT.blue - exports.SKYLIT.warm) * smooth(7500, 11500, sky[3]));
                sBy += warm;
                sWarm += warm;
            }
            deep += stops;
            if (sDust > CLOSE)
                close();
            if (deep > 5)
                break;
            ds = Math.max(short * 0.3, Math.min(ds, (0.35 * stepped) / stops));
        }
    }
    close();
    if (sky !== undefined && kind === 'dark') {
        const near = exports.SKYLIT.heart + (1 - exports.SKYLIT.heart) * Math.exp(-exports.SKYLIT.thick * Math.max(0, deep - exports.SKYLIT.rim));
        const left = near + (exports.SKYLIT.plain - near) * small;
        for (let k = 0; k < out.n; k += 1)
            out.slab[k].lit *= left;
    }
    return out;
}
/** How bright the skin is at a place on it: the hard light that is left when it gets there, by how squarely its bumps face the way it comes, and how much of it is on the line. */
function skinAt(v, air, x, y, z, g, dx, dy, dz) {
    const { n, cells, m } = v;
    fingerAt(v, x, y, z);
    const [ux, uy, uz] = finger;
    const grain = (px, py, pz) => {
        const fine = grainAt(px, py, pz, 1);
        const out = v.kind === 'planetary' ? 0 : exports.LOOK.fingers * greatest[0];
        gasHere(cells, n, px + ux * out, py + uy * out, pz + uz * out);
        return there[0] + GRAIN * fine;
    };
    // Which way it faces, by its own bumps: toward where the front came from.
    const by = 0.007;
    const own = grain(x, y, z);
    let [ax, ay, az] = [own - grain(x + by, y, z), own - grain(x, y + by, z), own - grain(x, y, z + by)];
    const long = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
    [ax, ay, az] = [ax / long, ay / long, az / long];
    // (The light is asked for a little before the wall, where none of it is spent yet.)
    const off = 0.045;
    airAt(air, m, x + ax * off, y + ay * off, z + az * off);
    if (here[5] <= 0)
        return 0;
    // (Each sun by itself: two that light a thin wall from both sides must not undo each other.)
    let falls = 0;
    for (let k = 0; k < v.strong.length; k += 1) {
        const l = v.lamps[v.strong[k]];
        const [tx, ty, tz] = [l.x - x, l.y - y, l.z - z];
        const faces = (ax * tx + ay * ty + az * tz) / Math.sqrt(tx * tx + ty * ty + tz * tz + 1e-6);
        if (faces > 0)
            falls += faces * sampleOf(v.falls, k * m ** 3, m, x + ax * off, y + ay * off, z + az * off);
    }
    // (It is thin and clear: seen edge on there is more of it on the line, so ridges burn and broad faces are dim.)
    const edge = Math.min(6, 1 / (Math.abs(ax * dx + ay * dy + az * dz) + 0.1));
    return falls * edge * smooth(0, 0.35, g);
}
/** What lies between the samples round a place, in the block that begins at `from`. */
function sampleOf(field, from, n, x, y, z) {
    const most = n - 1.001;
    const gx = Math.max(0, Math.min(most, (x + 1) * 0.5 * n - 0.5));
    const gy = Math.max(0, Math.min(most, (y + 1) * 0.5 * n - 0.5));
    const gz = Math.max(0, Math.min(most, (z + 1) * 0.5 * n - 0.5));
    const [ix, iy, iz] = [gx | 0, gy | 0, gz | 0];
    const [fx, fy, fz] = [gx - ix, gy - iy, gz - iz];
    const o = from + (iz * n + iy) * n + ix;
    const row = (at) => (field[at] * (1 - fx) + field[at + 1] * fx) * (1 - fy) + (field[at + n] * (1 - fx) + field[at + n + 1] * fx) * fy;
    return row(o) * (1 - fz) + row(o + n * n) * fz;
}
/** The gas at a place, and (`there`) when the front reaches it: the two lie side by side, so they are read as one. */
const there = new Float64Array(1);
function gasHere(cells, n, x, y, z) {
    const gx = (x + 1) * 0.5 * n - 0.5;
    const gy = (y + 1) * 0.5 * n - 0.5;
    const gz = (z + 1) * 0.5 * n - 0.5;
    if (gx < 0 || gy < 0 || gz < 0 || gx >= n - 1 || gy >= n - 1 || gz >= n - 1) {
        there[0] = 0;
        return 0;
    }
    const ix = gx | 0;
    const iy = gy | 0;
    const iz = gz | 0;
    const fx = gx - ix;
    const fy = gy - iy;
    const fz = gz - iz;
    const o = ((iz * n + iy) * n + ix) * 2;
    const q = o + n * 2;
    const p = o + n * n * 2;
    const r = p + n * 2;
    const wa = (1 - fx) * (1 - fy) * (1 - fz);
    const wb = fx * (1 - fy) * (1 - fz);
    const wc = (1 - fx) * fy * (1 - fz);
    const wd = fx * fy * (1 - fz);
    const we = (1 - fx) * (1 - fy) * fz;
    const wf = fx * (1 - fy) * fz;
    const wg = (1 - fx) * fy * fz;
    const wh = fx * fy * fz;
    there[0] = (cells[o + 1] * wa + cells[o + 3] * wb + cells[q + 1] * wc + cells[q + 3] * wd + cells[p + 1] * we + cells[p + 3] * wf + cells[r + 1] * wg + cells[r + 3] * wh) * volume_1.FRONT_BY;
    return (cells[o] * wa + cells[o + 2] * wb + cells[q] * wc + cells[q + 2] * wd + cells[p] * we + cells[p + 2] * wf + cells[r] * wg + cells[r + 2] * wh) * volume_1.GAS_BY;
}
