"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.costOf = exports.lookOf = exports.STAMPS = void 0;
exports.makeStamp = makeStamp;
exports.stampable = stampable;
exports.stampAt = stampAt;
exports.makeCache = makeCache;
const layout_1 = require("./layout");
/**
 * UV1a GALAXIES IN THEIR OWN GRAINS (GALAXY-LIFE 15.2, 16.5): a galaxy's shape at one size worked out once into a small tone map, the
 * STAMP, and put down each frame through the live ink, so colour and brightness still change every frame and the stamp holds none.
 * Pure: nothing here reads the screen, the palette or the clock. `sim.ts` hooks it later, behind the same cap `SMUDGE.cells` keeps
 * (it asks `stampable`, which says no for the plain oval's four cases).
 *
 * The one rule: the picture on the web is the galaxy you would enter. A spiral's stamp is read from the same dealt arms the inside is
 * made from (`armsOf`, `armAngle`), so the count, the turn, the bar and the line of each arm are the dealt ones. The oval's own size,
 * flatness and tilt are the caller's (`shapeAt`'s): the stamp is made in that oval and lies inside it.
 */
exports.STAMPS = {
    on: true,
    /** The least long half (cells) a galaxy is stamped at: smaller, arms cannot be told apart and the plain oval stays. */
    least: 4,
    /** The most a stamp is made at (a 41 by 41 map); a larger galaxy is stamped scaled up from it. */
    half: 20,
    /** A disc flatter than this (short over long) is seen nearly edge-on: it stays a plain oval. */
    edgeOn: 0.3,
    /** How many stamps the cache keeps. */
    cache: 600,
};
/** What a galaxy of this kind looks like from middle distance. (A galaxy in a collision, a ragged dwarf: UV1d.) */
const lookOf = (kind) => (kind === 'spiral' ? 'spiral' : kind === 'giant' ? 'elliptical' : 'dwarf');
exports.lookOf = lookOf;
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smoothstep = (a, b, x) => {
    const t = clamp01((x - a) / (b - a));
    return t * t * (3 - 2 * t);
};
const ANGLE_SIGMA = 0.28;
/**
 * Galaxy `seed`'s stamp of look `look` (kind `kind` deals its arms) for an oval of long half `cells` cells (made at that, at most
 * `STAMPS.half`), short over long `flat`, turned `tilt` radians.
 */
function makeStamp(look, kind, seed, cells, flat, tilt) {
    const half = Math.max(exports.STAMPS.least, Math.min(exports.STAMPS.half, Math.round(cells)));
    const n = half * 2 + 1;
    const dens = new Uint8Array(n * n);
    const shift = new Int8Array(n * n);
    const arms = (0, layout_1.armsOf)(kind, seed);
    const a = half;
    const b = half * flat;
    const cos = Math.cos(tilt);
    const sin = Math.sin(tilt);
    const spiral = look === 'spiral';
    const from = (arms.bar > 0 ? arms.bar * layout_1.RADIUS.spiral : 400) / layout_1.RADIUS.spiral;
    const turnCos = Math.cos(arms.turn);
    const turnSin = Math.sin(arms.turn);
    const barLong = layout_1.BAR.length;
    const barShort = layout_1.BAR.length / layout_1.BAR.stretch;
    for (let j = 0; j < n; j += 1) {
        for (let i = 0; i < n; i += 1) {
            const dx = i - half;
            const dy = j - half;
            const u = (dx * cos + dy * sin) / a;
            const v = (dy * cos - dx * sin) / b;
            const rho = Math.sqrt(u * u + v * v);
            if (rho >= 1)
                continue;
            let d = 0;
            let s = 0;
            if (spiral) {
                const rr = rho * layout_1.RADIUS.spiral;
                const into = smoothstep(from * 0.9, from, rho);
                let arm = 0;
                if (into > 0) {
                    const phi = Math.atan2(v, u);
                    for (let k = 0; k < arms.arms; k += 1) {
                        const look = arms.each[k];
                        let off = phi - (0, layout_1.armAngle)(arms, k, rr, 1);
                        off -= Math.PI * 2 * Math.round(off / (Math.PI * 2));
                        arm += look.bright * Math.exp(-(off * off) / (2 * ANGLE_SIGMA * ANGLE_SIGMA)) * (1 - smoothstep(look.reach * 0.85, look.reach, rho));
                    }
                    arm *= into;
                }
                const bulge = rho < 0.5 ? Math.exp(-rho / 0.07) : 0;
                let bar = 0;
                if (arms.bar > 0) {
                    const along = u * turnCos + v * turnSin;
                    const across = -u * turnSin + v * turnCos;
                    bar = Math.exp(-((along * along) / (barLong * barLong) + (across * across) / (barShort * barShort)));
                }
                const disc = Math.pow(1 - rho, 0.8);
                d = clamp01(1.5 * (disc * (0.28 + 0.9 * arm) + 0.75 * bulge + 1.2 * bar) * Math.sqrt(1 - rho));
                // Older toward the middle: the core two steps, the swell and the bar's middle one; young grains on the arms out in the disc.
                s = rho < 0.14 ? 2 : rho < 0.28 || bar > 0.5 ? 1 : arm > 0.5 ? -1 : 0;
            }
            else if (look === 'elliptical') {
                d = Math.pow(1 - rho, 2.2) * (0.15 + 0.85 * Math.exp(-rho / 0.14));
                s = 1;
            }
            else {
                d = 0.45 * (1 - rho) * (1 - rho);
                s = 0;
            }
            const at = j * n + i;
            dens[at] = Math.round(d * 255);
            shift[at] = dens[at] === 0 ? 0 : s;
        }
    }
    const sense = (0, layout_1.armAngle)(arms, 0, 0.8 * layout_1.RADIUS.spiral, 1) - (0, layout_1.armAngle)(arms, 0, 0.4 * layout_1.RADIUS.spiral, 1) >= 0 ? 1 : -1;
    return { look, seed, n, half, flat, tilt, arms: spiral ? arms.arms : 0, bar: spiral && arms.bar > 0, sense: spiral ? sense : 0, dens, shift };
}
/** The cells a galaxy's oval takes (what it spends of the frame's budget of shaped cells). */
const costOf = (cells, flat) => Math.ceil(Math.PI * cells * cells * flat);
exports.costOf = costOf;
/**
 * Whether a galaxy of look `look`, `cells` long in its long half and `flat` short over long, is stamped or stays a plain oval: not
 * when stamps are off, not edge-on, not too small to read, not while the view is gliding, and not past the frame's budget (`left`,
 * the shaped cells still to spend this frame).
 */
function stampable(look, cells, flat, now) {
    if (!exports.STAMPS.on || now.gliding)
        return false;
    if (!(cells >= exports.STAMPS.least))
        return false;
    if (look === 'spiral' && flat < exports.STAMPS.edgeOn)
        return false;
    return now.left >= (0, exports.costOf)(cells, flat);
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((q) => (q + 0.5) / 16);
function grainOf(i, j, seed) {
    let n = Math.imul(i + 91, 374761393) + Math.imul(j + 91, 668265263) + Math.imul(seed + 1, 1274126177);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
/**
 * Put `stamp` down on `pixels` (`w` by `h`) round (`cx`, `cy`), the oval `cells` long in its long half (the stamp is read scaled to that),
 * each lit cell coloured by `ink(tone, shift)` (tone 1 an edge, 2 a middle, 3 a bright cell; shift as the stamp holds it). Dithered
 * as the oval is: a cell is lit where its thickness beats the Bayer tone of its place. Young arm grains (shift -1) show only where the
 * galaxy's own chance of one is under `young` (0 to 1), else the cell is read at shift 0. `part` (0 to 1, CYCLICAL's hook): only that
 * share of its cells, by a grain's luck that stays put, so a galaxy coming near turns into its stamp grain by grain. Returns the cells it lit.
 */
function stampAt(pixels, w, h, cx, cy, stamp, cells, ink, young, part = 1) {
    const scale = stamp.half / cells;
    const cos = Math.cos(stamp.tilt);
    const sin = Math.sin(stamp.tilt);
    const a = cells;
    const b = cells * stamp.flat;
    const ex = Math.sqrt(a * a * cos * cos + b * b * sin * sin) + 1;
    const ey = Math.sqrt(a * a * sin * sin + b * b * cos * cos) + 1;
    const x0 = Math.max(0, Math.floor(cx - ex));
    const x1 = Math.min(w - 1, Math.ceil(cx + ex));
    const y0 = Math.max(0, Math.floor(cy - ey));
    const y1 = Math.min(h - 1, Math.ceil(cy + ey));
    const { n, half, dens, shift, seed } = stamp;
    const loose = stamp.loose === true;
    const [gx, gy] = [Math.floor(cx), Math.floor(cy)];
    let lit = 0;
    for (let y = y0; y <= y1; y += 1) {
        const dy = (y + 0.5 - cy) * scale;
        const row = (y & 3) << 2;
        const j = Math.round(half + dy);
        if (j < 0 || j >= n)
            continue;
        for (let x = x0; x <= x1; x += 1) {
            // (`loose`, drawn larger than its map: each cell reads the map up to half a step aside, so that no step of it shows as a square.)
            const i = Math.round(half + (x + 0.5 - cx) * scale + (loose ? grainOf(x - gx, y - gy, seed + 21) - 0.5 : 0));
            const row2 = loose ? Math.round(half + dy + grainOf(x - gx, y - gy, seed + 22) - 0.5) : j;
            if (i < 0 || i >= n || row2 < 0 || row2 >= n)
                continue;
            const at = row2 * n + i;
            const d = dens[at];
            if (d === 0 || d / 255 <= (loose ? grainOf(x - gx, y - gy, seed + 11) : BAYER[row + (x & 3)]))
                continue;
            if (part < 1 && (loose ? grainOf(x - gx, y - gy, seed + 3) : grainOf(i, j, seed + 3)) >= part)
                continue;
            let s = shift[at];
            if (s < 0 && grainOf(i, j, seed) >= young)
                s = 0;
            pixels[y * w + x] = ink(d >= 180 ? 3 : d >= 90 ? 2 : 1, s);
            lit += 1;
        }
    }
    return lit;
}
/** A cache of stamps by what makes one (look, seed, size, tilt step, flatness step): at most `STAMPS.cache`, the oldest used let go first. */
function makeCache() {
    const kept = new Map();
    return {
        get(look, kind, seed, cells, flat, tilt) {
            const half = Math.max(exports.STAMPS.least, Math.min(exports.STAMPS.half, Math.round(cells)));
            const tiltStep = ((Math.round((tilt * 32) / Math.PI) % 32) + 32) % 32;
            const flatStep = Math.round(flat * 20);
            const key = `${look}|${kind}|${seed}|${half}|${tiltStep}|${flatStep}`;
            const had = kept.get(key);
            if (had !== undefined) {
                kept.delete(key);
                kept.set(key, had);
                return had;
            }
            const made = makeStamp(look, kind, seed, half, flatStep / 20, (tiltStep * Math.PI) / 32);
            kept.set(key, made);
            if (kept.size > exports.STAMPS.cache)
                kept.delete(kept.keys().next().value);
            return made;
        },
        size: () => kept.size,
    };
}
