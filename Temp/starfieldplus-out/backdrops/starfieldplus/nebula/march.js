"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NEAR = exports.LOOK = exports.newTold = exports.SLABS = void 0;
exports.grainTable = grainTable;
exports.look = look;
/**
 * NEBULAE, LOOKED AT (`./volume.ts` made them): what one line of sight goes through in one nebula, from anywhere, outside it or in
 * it: WHAT IS THERE, in slabs from the nearest to the farthest, in the words every layer reads (`../../seeing/matter.ts`). No colour
 * is chosen here and no layer is asked for: `seeing/layers.ts` does the looking (Luke, 2026-12-22: "switchable layers to view
 * everything through").
 *
 * What is told, and why it is there:
 * - `glow`: gas the front has torn apart, joining up again; as the square of how thick it is, so its lumps and threads stand out,
 *   and thickest where it streams off the skin; only with a sun near that strips gas, or in a blast's sheet;
 * - `hard`: which gas shows: oxygen near a very hot sun (round a dying one it outshines hydrogen, in a star-birth cloud hardly ever) or at the front of a blast, hydrogen further off, sulphur at the skin;
 * - `dust`: what is still cold; `lit` and `by`: the starlight that reaches it through the dust before it, and from how hot a sun;
 * - `hot`: inside a young blast.
 *
 * NEAR GAS IS THIN (`NEAR`; Luke's rule: what would a person truly see from that spot): a cloud's light and its dust add up along the line of
 * sight, and what lies close before your eye counts for little. So from outside all of it counts, and in it you see its far walls, faintly,
 * through next to nothing. One law of how far off each bit of gas is: no switch as you fly in.
 */
const variety_1 = require("../../cyclical/variety");
const matter_1 = require("../../seeing/matter");
const volume_1 = require("./volume");
/** The most slabs a line is told in. */
exports.SLABS = 14;
const newTold = () => ({ n: 0, slab: Array.from({ length: exports.SLABS }, matter_1.nothing) });
exports.newTold = newTold;
exports.LOOK = {
    /** Steps through a whole block. */
    steps: 96,
    /** How bright torn gas is, the skin being eaten, a blast's sheet, and a dying sun's shell. */
    glow: 4.6,
    skin: 0.3,
    sheet: 0.012,
    shell: 2.4,
    /** Starlight on a place half a block from a sun of full power (`matter.ts`: 1 is an ordinary place in a disc). */
    light: 600,
};
/** Gas this far off (half a cloud's block) counts for half of what it does from afar; nearer, less, as the square of how near. */
exports.NEAR = 0.5;
/** How far the front's fine grain (finer than the block is kept) moves it. */
const GRAIN = 0.17;
/** A slab is closed when this much dust is in it (magnitudes), so what is behind it is dimmed by it. */
const CLOSE = 0.6;
const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
/* The front's own grain in a cloud: folds and creases at every size (a creased noise laid over itself, each layer 2.17 times finer and 0.6 as
 * strong as the last), a sixth of the block down to a hundredth. It is the same in every cloud, so its three broadest layers are kept in a
 * table, made once, and only the finest are worked out where they are asked for. */
const FIRST = 6;
const FINER = 2.17;
const LESS = 0.6;
const KEPT = 3;
const GRAIN_SIDE = 128;
let broad = null;
/** The sum of the layers' weights up to `layers`. */
const WEIGHS = Array.from({ length: 7 }, (_, layers) => (1 - LESS ** layers) / (1 - LESS));
/** Where each layer from `KEPT` on looks in the noise, from a place in the block: a turn and a step (nine numbers and three a layer), and how strong it is. */
const deeper = (() => {
    // (Of a place x: layer 0 looks at 6x + (3, 7, 1); each next at 2.17 T x + t.)
    let m = [FIRST, 0, 0, 0, FIRST, 0, 0, 0, FIRST];
    let t = [3, 7, 1];
    const turn = [0.36, 0.48, -0.8, -0.8, 0.6, 0, 0.48, 0.64, 0.6].map((q) => q * FINER);
    const step = [7.9, 13.3, 3.1];
    const made = [];
    for (let layer = 0; layer < 6; layer += 1) {
        made.push({ m, t, weight: LESS ** layer });
        const was = m;
        const at = t;
        m = [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => turn[r * 3] * was[c] + turn[r * 3 + 1] * was[3 + c] + turn[r * 3 + 2] * was[6 + c]));
        t = [0, 1, 2].map((r) => turn[r * 3] * at[0] + turn[r * 3 + 1] * at[1] + turn[r * 3 + 2] * at[2] + step[r]);
    }
    return made;
})();
const layerAt = (n, x, y, z) => {
    const { m, t, weight } = deeper[n];
    const v = (0, volume_1.noise)(m[0] * x + m[1] * y + m[2] * z + t[0], m[3] * x + m[4] * y + m[5] * z + t[1], m[6] * x + m[7] * y + m[8] * z + t[2]);
    return weight * (n === 0 ? v : 1 - Math.abs(2 * v - 1));
};
/** The table made (a tenth of a second, once: the helper makes it before it is needed). */
function grainTable() {
    if (broad !== null)
        return broad;
    const n = GRAIN_SIDE;
    const made = new Uint8Array(n ** 3);
    for (let k = 0, at = 0; k < n; k += 1)
        for (let j = 0; j < n; j += 1)
            for (let i = 0; i < n; i += 1, at += 1) {
                const [x, y, z] = [(i / (n - 1)) * 2 - 1, (j / (n - 1)) * 2 - 1, (k / (n - 1)) * 2 - 1];
                made[at] = Math.round((255 * (layerAt(0, x, y, z) + layerAt(1, x, y, z) + layerAt(2, x, y, z))) / WEIGHS[KEPT]);
            }
    return (broad = made);
}
const GRAIN_BY = WEIGHS[KEPT] / 255;
function broadAt(x, y, z) {
    const t = broad ?? grainTable();
    const n = GRAIN_SIDE;
    const most = n - 1.001;
    const gx = Math.max(0, Math.min(most, (x + 1) * 0.5 * (n - 1)));
    const gy = Math.max(0, Math.min(most, (y + 1) * 0.5 * (n - 1)));
    const gz = Math.max(0, Math.min(most, (z + 1) * 0.5 * (n - 1)));
    const ix = gx | 0;
    const iy = gy | 0;
    const iz = gz | 0;
    const fx = gx - ix;
    const fy = gy - iy;
    const fz = gz - iz;
    const o = (iz * n + iy) * n + ix;
    const p = o + n * n;
    const a = t[o] + (t[o + 1] - t[o]) * fx;
    const b = t[o + n] + (t[o + n + 1] - t[o + n]) * fx;
    const c = t[p] + (t[p + 1] - t[p]) * fx;
    const d = t[p + n] + (t[p + n + 1] - t[p + n]) * fx;
    const e = a + (b - a) * fy;
    return (e + (c + (d - c) * fy - e) * fz) * GRAIN_BY;
}
/** The grain at a place, `layers` of it. */
function grainAt(kind, x, y, z, layers) {
    if (kind === 'planetary' || kind === 'remnant')
        return (0, volume_1.many)(x * 8 + 3, y * 8 + 7, z * 8 + 1, layers) - 0.5;
    let sum = broadAt(x, y, z);
    for (let n = KEPT; n < layers; n += 1)
        sum += layerAt(n, x, y, z);
    return sum / WEIGHS[layers] - 0.55;
}
let burning = [];
let burnt = { v: null, on: null };
function burningOf(v, on) {
    if (burnt.v === v && burnt.on === on)
        return burning;
    burnt = { v, on };
    burning = [];
    v.lamps.forEach((m, k) => {
        const strip = on[k] ? (0, matter_1.strips)(v.kind === 'planetary' ? 14080 : (0, variety_1.kelvinOf)(m.heat) + 700) : 0;
        if (strip > 0)
            burning.push({ x: m.x, y: m.y, z: m.z, much: m.power * strip, hard: m.power * strip * strip });
    });
    return burning;
}
/** How much torn gas is near its suns, place by place, `sunnyIn` samples a side: what strips it (two numbers a sample: how much, and how hard), worked out once for a cloud and the suns that burn in it. */
const sunnyIn = (v) => (v.n > 64 ? 48 : 24);
const sunny = new WeakMap();
function sunnyOf(v, on) {
    const word = on.join();
    const known = sunny.get(v);
    if (known !== undefined && known.on === word)
        return known.field;
    const field = known?.field ?? new Float32Array(sunnyIn(v) ** 3 * 2);
    const SUNNY = sunnyIn(v);
    const suns = burningOf(v, on);
    for (let k = 0, at = 0; k < SUNNY; k += 1)
        for (let j = 0; j < SUNNY; j += 1)
            for (let i = 0; i < SUNNY; i += 1, at += 2) {
                const [x, y, z] = [((i + 0.5) / SUNNY) * 2 - 1, ((j + 0.5) / SUNNY) * 2 - 1, ((k + 0.5) / SUNNY) * 2 - 1];
                let [near, hard] = [0, 0];
                for (const m of suns) {
                    const r2 = (x - m.x) ** 2 + (y - m.y) ** 2 + (z - m.z) ** 2;
                    near += m.much / (r2 + 0.05);
                    hard += m.hard * Math.exp(-r2 / 0.16);
                }
                field[at] = near;
                field[at + 1] = hard;
            }
    sunny.set(v, { on: word, field });
    return field;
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
    const { n, cells, lit, m: side, age, dust, kind, bare, cubes } = v;
    const suns = sunnyOf(v, on);
    const sunSide = sunnyIn(v);
    const short = (2 / exports.LOOK.steps) * long;
    let ds = short;
    // (Little cubes across the block, a step.)
    const wide = n / volume_1.CUBE / 2;
    const strides = (volume_1.CUBE * 2) / n / short;
    const blast = kind === 'remnant';
    const ember = kind === 'planetary';
    let before = -1;
    let deep = 0;
    // The slab being filled: sums, made into shares as it is closed.
    let [sDust, sGlow, sHard, sLit, sBy, sHot] = [0, 0, 0, 0, 0, 0];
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
        [sDust, sGlow, sHard, sLit, sBy, sHot] = [0, 0, 0, 0, 0, 0];
    };
    /** How much the gas at this step counts for, by how far off it is (`NEAR`). */
    let counts = 1;
    const glows = (much, hard) => {
        sGlow += much * counts;
        sHard += much * counts * hard;
    };
    for (let s = from + aside * ds; s < to; s += ds) {
        const x = ox + dx * s;
        const y = oy + dy * s;
        const z = oz + dz * s;
        const g = gasHere(cells, n, x, y, z);
        if (g < volume_1.LEAST_GAS) {
            before = -1;
            // (Nothing here: on, in whole steps, to where there might be something.)
            const [cx, cy, cz] = [((x + 1) * wide) | 0, ((y + 1) * wide) | 0, ((z + 1) * wide) | 0];
            if (cx >= 0 && cy >= 0 && cz >= 0 && cx < cubes && cy < cubes && cz < cubes) {
                const off = bare[(cz * cubes + cy) * cubes + cx];
                ds = short;
                if (off > 1)
                    s += ds * Math.floor((off - 1) * strides);
            }
            continue;
        }
        counts = (s * s) / (s * s + exports.NEAR * exports.NEAR);
        let f = frontHere;
        let fine = 0;
        if (blast || ember)
            fine = grainAt(kind, x, y, z, 4);
        else {
            // (Its finest layer only where the front is near: elsewhere what that layer is on the whole will do.)
            const three = broadAt(x, y, z);
            const by = f + GRAIN * (three / WEIGHS[4] - 0.48) - age;
            // (Far from the front, where little changes from place to place, it goes twice as fast.)
            ds = by > 0.2 || by < -0.24 ? short * 2 : short;
            fine = (three + (by < 0.06 && by > -0.09 ? layerAt(KEPT, x, y, z) : LESS ** KEPT * 0.7)) / WEIGHS[4] - 0.55;
        }
        if (blast) {
            f += 0.16 * ((0, volume_1.many)(x * 5 + 31, y * 5 + 2, z * 5 + 13, 3) - 0.5) + 0.05 * fine;
            if (before >= 0) {
                // The sheet is thin: what it adds goes by how slowly the line crosses it.
                const at = (f + before) / 2 - age;
                const wide = 0.017;
                const thin = Math.min(3.4, wide / (Math.abs(f - before) + 0.004)) ** 2.3 * exports.LOOK.sheet * smooth(0.05, 0.8, g);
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
        const thick = Math.max(0, g * (1 + 1.9 * fine));
        if (cold < 1) {
            const near = light2(suns, sunSide, x, y, z);
            const hard = second;
            if (near > 0 && ember) {
                // (Its fast thin wind has swept the middle clear: what glows is the shell between, oxygen inside, sulphur at the rim.)
                const way = f / age;
                glows(exports.LOOK.shell * smooth(0.3, 0.62, way) * (1 - cold) * Math.min(1, near * 4) * Math.min(2.2, 0.25 + near * 0.16) * Math.sqrt(g) * (0.35 + 1.3 * (fine + 0.5)) * ds, 1 - 0.62 * smooth(0.58, 0.88, way) - 0.3 * smooth(0.9, 1, way));
            }
            else if (near > 0) {
                const stream = f >= age ? 1 : THINS[Math.min(1024, ((age - f) * (128 / 0.06)) | 0)];
                const lumps = STANDS[Math.min(1024, (thick * (1024 / 1.5)) | 0)];
                glows(exports.LOOK.glow * (1 - cold) * Math.min(1.5, near * 0.33) * (0.06 + 0.94 * stream) * lumps * ds, 0.4 + 0.35 * Math.min(1, hard * 1.2) * (1 - 0.7 * stream) - 0.15 * stream);
            }
        }
        // The skin being eaten: the line goes through it at one place between two steps, worked out.
        if (before >= 0 && before > age !== f > age) {
            const back = ds * (1 - (age - before) / (f - before));
            const skin = exports.LOOK.skin * (ember ? 0.3 : 1) * skinAt(v, on, x - dx * back, y - dy * back, z - dz * back, g, dx, dy, dz);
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
        const stops = (thick * cold * (ember ? 0.05 : dust) * ds * counts) / 0.921;
        if (stops > 0) {
            const shine = light2(lit, side, x, y, z);
            sDust += stops;
            sLit += stops * shine * exports.LOOK.light;
            sBy += stops * second * exports.LOOK.light;
            deep += stops;
            if (sDust > CLOSE)
                close();
            if (deep > 6)
                break;
        }
    }
    close();
    return out;
}
/** How bright the skin is at a place on it: by the light that gets there straight, how its bumps face the sun it comes from, and how much of it is on the line. */
function skinAt(v, on, x, y, z, g, dx, dy, dz) {
    const { n, cells, straight } = v;
    const grain = (px, py, pz) => (gasHere(cells, n, px, py, pz), frontHere) + GRAIN * grainAt(v.kind, px, py, pz, 6);
    // Which way it faces, by its own bumps: toward where the front came from.
    const by = 0.007;
    const here = grain(x, y, z);
    let [ax, ay, az] = [here - grain(x + by, y, z), here - grain(x, y + by, z), here - grain(x, y, z + by)];
    const long = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
    [ax, ay, az] = [ax / long, ay / long, az / long];
    let sum = 0;
    for (const m of burningOf(v, on)) {
        const [tx, ty, tz] = [m.x - x, m.y - y, m.z - z];
        const r2 = tx * tx + ty * ty + tz * tz;
        const faces = Math.max(0, (ax * tx + ay * ty + az * tz) / Math.sqrt(r2 + 1e-9));
        sum += (0.03 + 1.2 * faces * faces) * Math.min(1.7, (0.3 * m.much) / (r2 + 0.05));
    }
    // (It is thin and clear: seen edge on there is more of it on the line, so ridges burn and broad faces are dim.)
    const edge = Math.min(4, 0.4 / (Math.abs(ax * dx + ay * dy + az * dz) + 0.06));
    return sum * edge * smooth(0.45, 0.95, (0, volume_1.sample)(straight, n, x, y, z) / 255) * smooth(0, 0.35, g);
}
/** The gas at a place, and (`frontHere`) when the front reaches it: the two lie side by side, so they are read as one. */
let frontHere = 0;
function gasHere(cells, n, x, y, z) {
    const gx = (x + 1) * 0.5 * n - 0.5;
    const gy = (y + 1) * 0.5 * n - 0.5;
    const gz = (z + 1) * 0.5 * n - 0.5;
    if (gx < 0 || gy < 0 || gz < 0 || gx >= n - 1 || gy >= n - 1 || gz >= n - 1) {
        frontHere = 0;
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
    frontHere = (cells[o + 1] * wa + cells[o + 3] * wb + cells[q + 1] * wc + cells[q + 3] * wd + cells[p + 1] * we + cells[p + 3] * wf + cells[r + 1] * wg + cells[r + 3] * wh) * volume_1.FRONT_BY;
    return (cells[o] * wa + cells[o + 2] * wb + cells[q] * wc + cells[q + 2] * wd + cells[p] * we + cells[p + 2] * wf + cells[r] * wg + cells[r + 2] * wh) * volume_1.GAS_BY;
}
let second = 0;
/** The first of the two numbers a field has at a place, and the other in `second`: starlight (against one half a block from a sun of full power) and the same times its suns' heat; or `sunnyOf`'s. */
function light2(field, n, x, y, z) {
    const gx = Math.max(0, Math.min(n - 1.001, (x + 1) * 0.5 * n - 0.5));
    const gy = Math.max(0, Math.min(n - 1.001, (y + 1) * 0.5 * n - 0.5));
    const gz = Math.max(0, Math.min(n - 1.001, (z + 1) * 0.5 * n - 0.5));
    const ix = gx | 0;
    const iy = gy | 0;
    const iz = gz | 0;
    const fx = gx - ix;
    const fy = gy - iy;
    const fz = gz - iz;
    const o = ((iz * n + iy) * n + ix) * 2;
    const ty = n * 2;
    const tz = n * n * 2;
    let first = 0;
    for (let q = 0; q < 2; q += 1) {
        const p = o + q;
        const a = field[p] + (field[p + 2] - field[p]) * fx;
        const b = field[p + ty] + (field[p + ty + 2] - field[p + ty]) * fx;
        const c = field[p + tz] + (field[p + tz + 2] - field[p + tz]) * fx;
        const d = field[p + ty + tz] + (field[p + ty + tz + 2] - field[p + ty + tz]) * fx;
        const e = a + (b - a) * fy;
        const s = e + (c + (d - c) * fy - e) * fz;
        if (q === 0)
            first = s;
        else
            second = s;
    }
    return first;
}
