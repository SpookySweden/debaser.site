"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.highPlaceAt = exports.lifePatchOf = exports.keepPatchRails = exports.HOLES = exports.TAU_REF = exports.LAST_SWALLOW = exports.FALL = exports.LAG = exports.SPREAD_NOISE = exports.BUMP = exports.nearsOf = exports.carriedAt = exports.movesAt = exports.gentleFrom = exports.GENTLE = exports.GENTLE_FROM = exports.SCARS = exports.IGNITE = exports.AMP = exports.SPECTRUM = exports.LATTICES = exports.GH = exports.GW = exports.H = exports.W = exports.CYCLICAL_SEED = exports.RAILS = void 0;
exports.hash = hash;
exports.holesOf = holesOf;
exports.constantsOf = constantsOf;
exports.power = power;
exports.oldHolesOf = oldHolesOf;
exports.foldsAt = foldsAt;
exports.matterAt = matterAt;
exports.latticeOf = latticeOf;
exports.makeCycle = makeCycle;
exports.newState = newState;
exports.stateAt = stateAt;
exports.advance = advance;
exports.rippleAt = rippleAt;
exports.patchAt = patchAt;
exports.webPlaceAt = webPlaceAt;
exports.patchRailsOf = patchRailsOf;
exports.evenRailsOf = evenRailsOf;
exports.patchesAt = patchesAt;
exports.highStarts = highStarts;
const universe_1 = require("../starfieldplus/universe");
const fft_1 = require("./fft");
const cycle_1 = require("./cycle");
const fate_1 = require("./fate");
const home_switch_1 = require("./home-switch");
const drawing_in_1 = require("./drawing-in");
exports.RAILS = { gooAtPointB: 'swallowed' };
/** The one seed every visitor's universe comes from. */
exports.CYCLICAL_SEED = 1205;
/** The universe is periodic, `W` across and `H` down (its own units), on a ripple grid of `GW` by `GH` (powers of two). */
exports.W = 1;
exports.H = 0.5;
exports.GW = 256;
exports.GH = 128;
/**
 * The dots, as lattices of columns by rows (twice as many columns as rows, as the universe is twice as wide). Goo and
 * matter are 85 / 15 to within a fraction of a per cent at every detail.
 */
exports.LATTICES = {
    high: { goo: [452, 226], matter: [190, 95] },
    medium: { goo: [320, 160], matter: [134, 67] },
    low: { goo: [226, 113], matter: [94, 47] },
};
/** The ripples' shape: rising with size up to a turnover (`k0`, in waves across the universe), falling past it. */
exports.SPECTRUM = { k0: 6, smooth: 1.4 };
/**
 * How strongly the web grows: by POINT B about two dots in three have collapsed at least one way, most of them during DARK
 * MATTER (a flat web saturates near 70%, so stronger only sharpens it).
 */
exports.AMP = { base: 3.5 };
/**
 * When matter ignites (shares of the cycle): nothing before FRICTION starts (`from`), knots spread over `knot` after their
 * collapse, sheets over `sheet`, voids from `void` over `voidSpread`. Tuned so burning peaks about a third of the way
 * through (SPEC: "Burning peaks about a third of the way through and then dies down").
 */
exports.IGNITE = { from: 0.25, knot: 0.03, sheet: 0.08, void: 0.3, voidSpread: 0.12 };
/**
 * C7, THE SCARS (COSMOLOGY.md; his "each web grows along the last"): from cycle `from` on, the random part of a cycle's ripples
 * is its own fresh field and the fields of the `ages - 1` cycles before it, weighted `keep ^ age` (the same memory the holes and
 * the constants of nature have), set back to spread 1 before the one transform: each web shares about 0.65 of its pattern with
 * the last (half from the fields, the rest from the old holes' bumps, which it always shared: about 0.28 alone). `from` is the first hour of 2026-12-13 at the default hour's count (`CYCLE_EPOCH`), after it went live, so the web
 * people are in did not change under them (a reader with a shorter cycle has a higher count: theirs changes at their next load).
 */
exports.SCARS = { from: 192, keep: 0.5, ages: 8 };
/**
 * THE ONE NUMBER TO SET AS THE MAP THAT GATHERS GENTLY LANDS: the first cycle that goes by it (as `SCARS.from`), counted in hours from `CYCLE_EPOCH`, 5 December 00:00 UTC. It has to
 * begin at least an hour after the site has it, so that nobody's universe changes under them: `node Temp/check-omega-gentle-from.cjs` says which that is now, and is red if this one is too soon.
 * 478: 24 December, 22:00 UTC. Once it has begun it is history: leave it.
 * That is at CYCLE 60, which everybody has who chose nothing. A cycle's number goes by its own length (`cycleAt`): whoever has a shorter CYCLE is past this number already and has the
 * new map with the next load, in the middle of a universe (Luke, at 10, is about number 2,850); a longer one comes to it later (at 180: 2 February). One number cannot suit them all.
 */
exports.GENTLE_FROM = 478;
/**
 * THE MAP GATHERS GENTLY (docs/lanes/gentle-map/BRIEF.md): where everything stands, so that the galaxies come to stand in their threads and stay
 * there. WHEN each lights is not touched: the folds are still read against `growthAt`. Off: cell for cell as before.
 * - `from`: the first cycle that goes by it (`GENTLE_FROM`).
 * - `share`: how much of the web's growth the holes, and the threads they stand on, are moved by; `open` of that is there as the cycle opens (`movesAt`).
 * - `far`: how far the loose ones are carried on, each until it comes to a thread at least `thick` (the average is 1) and stays (`landInto`): so the
 *   hollows empty as they always did (Luke, 2026-12-24: "i dont necessarily want to lose our current view, and its style"). As `share`: none are.
 * - `loose`, `crowd`, `widest`: how loosely they stand about it, in squares of the ripples' grid: `loose` and `crowd` times how thick it is there, to `widest`.
 * - `drift`: how much of its way along the thread each still goes, once it has come to it: nothing ever quite stands.
 * - `nears`: how a hole's taking goes by how near a thing ends (`nearsOf`).
 */
exports.GENTLE = { on: true, from: exports.GENTLE_FROM, share: 0.2, open: 0.4, far: 0.6, thick: 1.6, loose: 0.8, crowd: 0.5, widest: 8, drift: 0.3, nears: 0.41 };
/** Whether cycle `n` gathers gently. */
const gentleFrom = (n) => exports.GENTLE.on && n >= exports.GENTLE.from;
exports.gentleFrom = gentleFrom;
/** How far along its way everything of cycle `n` is at universe time `t` (1: the whole push). */
const movesAt = (n, t) => ((0, exports.gentleFrom)(n) ? exports.GENTLE.share * (exports.GENTLE.open + (1 - exports.GENTLE.open) * (0, cycle_1.growthAt)(t)) : (0, cycle_1.growthAt)(t));
exports.movesAt = movesAt;
/** Whether the loose ones are carried on past `share`, each until it comes to a thread (`landings`). */
const carried = (n) => (0, exports.gentleFrom)(n) && exports.GENTLE.far > exports.GENTLE.share;
/** How far along its way a galaxy or a grain is at `t`, if nothing has stopped it: as `movesAt`, but the loose ones are carried on to `far`. */
const carriedAt = (n, t) => {
    if (!carried(n))
        return (0, exports.movesAt)(n, t);
    const from = exports.GENTLE.share * exports.GENTLE.open;
    return from + (exports.GENTLE.far - from) * (0, cycle_1.growthAt)(t);
};
exports.carriedAt = carriedAt;
/** How a hole's taking goes by how near a thing ends (the lower, the longer the near ones are left): gently, the holes stand on the knots, with far more beside them. */
const nearsOf = (n) => ((0, exports.gentleFrom)(n) ? exports.GENTLE.nears : 0.6);
exports.nearsOf = nearsOf;
/** The bump each black hole puts in the next cycle's ripples: height (in the ripples' own spread) and width. */
exports.BUMP = { height: 2.4, width: 0.018 };
/** How much small-scale ripple a wide PBH SPREAD adds. */
exports.SPREAD_NOISE = 0.45;
/** Matter follows the goo this far behind (a share of the cycle). */
exports.LAG = 0.015;
/** How long a dot takes to fall into its black hole (a share of the cycle). */
exports.FALL = 0.012;
/** Everything that is swallowed is inside by here, just before POINT B. */
exports.LAST_SWALLOW = 0.845;
/** Where the goo starts and finishes evening out ('even'). */
const EVEN_FROM = 0.62;
const EVEN_TO = 0.84;
/** The burn time friction is measured against (a share of the cycle). */
exports.TAU_REF = 0.05;
/** How the black holes are born and how long they last. */
exports.HOLES = { born: 5, bornSpread: 6, longest: 8, lifePace: 2.6 };
/** A small hash of whole numbers (for seeds). */
function hash(...parts) {
    let h = 0x811c9dc5;
    for (const part of parts) {
        h = Math.imul(h ^ (part | 0), 0x01000193);
        h ^= h >>> 13;
        h = Math.imul(h, 0x5bd1e995);
        h ^= h >>> 15;
    }
    return h >>> 0;
}
/** A normal random number (mean 0, spread 1). */
function gauss(random) {
    const a = Math.max(1e-12, random());
    return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * random());
}
const wrapX = (x) => ((x % exports.W) + exports.W) % exports.W;
const wrapY = (y) => ((y % exports.H) + exports.H) % exports.H;
/** The shortest way from one point to another across the periodic universe. */
const nearX = (d) => d - exports.W * Math.round(d / exports.W);
const nearY = (d) => d - exports.H * Math.round(d / exports.H);
/** The black holes born in cycle `m` of universe `u`. */
function birthsOf(u, m, spread) {
    const random = (0, universe_1.seeded)(hash(exports.CYCLICAL_SEED, 1, u, m));
    const count = Math.round(exports.HOLES.born + exports.HOLES.bornSpread * spread);
    const sigma = 0.25 + spread;
    const out = [];
    for (let j = 0; j < count; j += 1) {
        const x = random() * exports.W;
        const y = random() * exports.H;
        const life = Math.min(exports.HOLES.longest, 1 + Math.floor(-Math.log(1 - random() * 0.999999) * exports.HOLES.lifePace));
        const mass0 = Math.exp(sigma * gauss(random));
        out.push({ id: hash(u, m, j), x, y, life, mass0 });
    }
    return out;
}
/** How a black hole's place shifts from one cycle to the next (the same in every universe). */
function drift(m, id) {
    const random = (0, universe_1.seeded)(hash(exports.CYCLICAL_SEED, 2, m, id));
    return { dx: (random() - 0.5) * 0.012, dy: (random() - 0.5) * 0.012 };
}
/**
 * The black holes of cycle `n` in universe `u`: the ones it was born with, and every hole of the cycles before that still
 * lives (each lives a seeded number of cycles, at most `HOLES.longest`), shifted a little each cycle. So cycle n's holes
 * come from seeds n-7..n alone, and "grows where old holes were" holds exactly with no endless chain back to cycle 0.
 * A sibling universe (u > 0) inherits the main timeline's holes, its parent's, and is born with its own.
 */
function holesOf(u, n, spread) {
    const out = [];
    for (let age = 0; age < exports.HOLES.longest; age += 1) {
        const m = n - age;
        const births = birthsOf(age === 0 ? u : 0, m, spread);
        for (const birth of births) {
            if (age >= birth.life)
                continue;
            let x = birth.x;
            let y = birth.y;
            for (let j = m + 1; j <= n; j += 1) {
                const step = drift(j, birth.id);
                x += step.dx;
                y += step.dy;
            }
            const draw = (0, universe_1.seeded)(hash(exports.CYCLICAL_SEED, 6, birth.id, n))();
            out.push({
                id: birth.id,
                qx: wrapX(x),
                qy: wrapY(y),
                mass0: birth.mass0 * (1 + age),
                // A carried hole is complete by 18 to 100 million years (`cosmology.ts`'s clock: f 0.2126 to 0.25), before any sun:
                // DIRECT collapse, no star phase (COSMOLOGY.md C6). The same draw as before (0.22 + 0.06 x it), so their order holds.
                born: age > 0 ? 0.2126 + 0.0374 * draw : 0.3 + 0.15 * draw,
                fall: age > 0 ? 0.22 + 0.06 * draw : 0.3 + 0.15 * draw,
                age,
                inherited: age > 0,
            });
        }
    }
    return out;
}
/** A cycle's constants of nature, as multiples of the usual: a slow seeded walk with the same memory as the holes (B9). */
function constantsOf(u, n) {
    let gravity = 0;
    let burn = 0;
    for (let age = 0; age < exports.HOLES.longest; age += 1) {
        const random = (0, universe_1.seeded)(hash(exports.CYCLICAL_SEED, 3, age === 0 ? u : 0, n - age));
        const weight = 1 - age / exports.HOLES.longest;
        gravity += weight * gauss(random) * 0.035;
        burn += weight * gauss(random) * 0.035;
    }
    const clamp = (v) => Math.max(0.75, Math.min(1.25, 1 + v));
    return { gravity: clamp(gravity), burn: clamp(burn) };
}
/** The ripples' power at wavenumber `k` (radians per unit). */
function power(k) {
    const k0 = 2 * Math.PI * exports.SPECTRUM.k0;
    const r = k / k0;
    return k / ((1 + r * r) * (1 + r * r));
}
/** A field sampled between grid points (periodic). */
function sample(field, x, y) {
    const gx = (wrapX(x) / exports.W) * exports.GW;
    const gy = (wrapY(y) / exports.H) * exports.GH;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = gx - x0;
    const fy = gy - y0;
    const xa = x0 % exports.GW;
    const xb = (x0 + 1) % exports.GW;
    const ya = (y0 % exports.GH) * exports.GW;
    const yb = ((y0 + 1) % exports.GH) * exports.GW;
    return (field[ya + xa] * (1 - fx) + field[ya + xb] * fx) * (1 - fy) + (field[yb + xa] * (1 - fx) + field[yb + xb] * fx) * fy;
}
/**
 * The four grid points and weights around one place, worked out once and read for several fields (`prepare`, then
 * `read`): the build samples five fields at every dot, so this saves the index work four times over. Module scratch, so
 * nothing is allocated per dot.
 */
let ia = 0;
let ib = 0;
let ic = 0;
let id = 0;
let wa = 0;
let wb = 0;
let wc = 0;
let wd = 0;
function prepare(x, y) {
    const gx = (wrapX(x) / exports.W) * exports.GW;
    const gy = (wrapY(y) / exports.H) * exports.GH;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const fx = gx - x0;
    const fy = gy - y0;
    const xa = x0 % exports.GW;
    const xb = (x0 + 1) % exports.GW;
    const ya = (y0 % exports.GH) * exports.GW;
    const yb = ((y0 + 1) % exports.GH) * exports.GW;
    ia = ya + xa;
    ib = ya + xb;
    ic = yb + xa;
    id = yb + xb;
    wa = (1 - fx) * (1 - fy);
    wb = fx * (1 - fy);
    wc = (1 - fx) * fy;
    wd = fx * fy;
}
const read = (field) => field[ia] * wa + field[ib] * wb + field[ic] * wc + field[id] * wd;
/** Sets a field's mean to 0 and its spread to 1. */
function normalise(field) {
    let sum = 0;
    for (let i = 0; i < field.length; i += 1)
        sum += field[i];
    const mean = sum / field.length;
    let sq = 0;
    for (let i = 0; i < field.length; i += 1) {
        field[i] -= mean;
        sq += field[i] * field[i];
    }
    const rms = Math.sqrt(sq / field.length) || 1;
    for (let i = 0; i < field.length; i += 1)
        field[i] /= rms;
}
/**
 * Where every black hole of the cycle before was, as this cycle's ripples see it: the ones carried on are this cycle's own
 * inherited holes; the ones whose lives ended still leave their mark (their place, drifted one cycle, and their mass), so
 * this universe grows where EVERY old hole was ("Grows where old holes were (Recommended)"). A sibling's cycle before is
 * its parent's, the main timeline's.
 */
function oldHolesOf(n, spread, holes) {
    const out = holes.filter((hole) => hole.inherited);
    for (const hole of holesOf(0, n - 1, spread)) {
        if (holes.some((other) => other.id === hole.id))
            continue;
        const step = drift(n, hole.id);
        out.push({ qx: wrapX(hole.qx + step.dx), qy: wrapY(hole.qy + step.dy), mass0: hole.mass0 });
    }
    return out;
}
/**
 * The ripples of one cycle: the web's random ripples, PBH SPREAD's small ones, and a bump at every black hole of the
 * cycle before (`oldHolesOf`) and at every new one (black holes sit on the ripples' peaks).
 */
function makeRipples(u, n, spread, holes) {
    const count = exports.GW * exports.GH;
    const re = new Float64Array(count);
    const im = new Float64Array(count);
    const random = (0, universe_1.seeded)(hash(exports.CYCLICAL_SEED, 4, u, n));
    for (let i = 0; i < count; i += 1)
        re[i] = gauss(random);
    if (n >= exports.SCARS.from) {
        // C7: the fields of the cycles before, each as it was made in its own cycle, fainter with age.
        let spread2 = 1;
        for (let age = 1; age < exports.SCARS.ages; age += 1) {
            const weight = exports.SCARS.keep ** age;
            const before = (0, universe_1.seeded)(hash(exports.CYCLICAL_SEED, 4, u, n - age));
            for (let i = 0; i < count; i += 1)
                re[i] += weight * gauss(before);
            spread2 += weight * weight;
        }
        const back = 1 / Math.sqrt(spread2);
        for (let i = 0; i < count; i += 1)
            re[i] *= back;
    }
    (0, fft_1.fft2)(re, im, exports.GW, exports.GH);
    const smooth = exports.SPECTRUM.smooth / exports.GW;
    for (let iy = 0; iy < exports.GH; iy += 1) {
        const l = iy < exports.GH / 2 ? iy : iy - exports.GH;
        const ky = (2 * Math.PI * l) / exports.H;
        for (let ix = 0; ix < exports.GW; ix += 1) {
            const m = ix < exports.GW / 2 ? ix : ix - exports.GW;
            const kx = (2 * Math.PI * m) / exports.W;
            const k2 = kx * kx + ky * ky;
            const i = iy * exports.GW + ix;
            const gain = k2 === 0 ? 0 : Math.sqrt(power(Math.sqrt(k2))) * Math.exp((-k2 * smooth * smooth) / 2);
            re[i] *= gain;
            im[i] *= gain;
        }
    }
    (0, fft_1.fft2)(re, im, exports.GW, exports.GH, true);
    const field = new Float64Array(re);
    normalise(field);
    if (spread > 0) {
        // Small ripples: white noise blurred twice over 3 x 3 cells (across, then down), then scaled.
        const noise = (0, universe_1.seeded)(hash(exports.CYCLICAL_SEED, 7, u, n));
        const a = new Float64Array(count);
        const b = new Float64Array(count);
        for (let i = 0; i < count; i += 1)
            a[i] = gauss(noise);
        for (let pass = 0; pass < 2; pass += 1) {
            for (let y = 0; y < exports.GH; y += 1) {
                const row = y * exports.GW;
                for (let x = 0; x < exports.GW; x += 1)
                    b[row + x] = a[row + ((x + exports.GW - 1) & (exports.GW - 1))] + a[row + x] + a[row + ((x + 1) & (exports.GW - 1))];
            }
            for (let y = 0; y < exports.GH; y += 1) {
                const up = ((y + exports.GH - 1) & (exports.GH - 1)) * exports.GW;
                const row = y * exports.GW;
                const down = ((y + 1) & (exports.GH - 1)) * exports.GW;
                for (let x = 0; x < exports.GW; x += 1)
                    a[row + x] = (b[up + x] + b[row + x] + b[down + x]) / 9;
            }
        }
        normalise(a);
        for (let i = 0; i < count; i += 1)
            field[i] += exports.SPREAD_NOISE * spread * a[i];
    }
    const reach = Math.ceil((4 * exports.BUMP.width * exports.GW) / exports.W);
    const bumps = [...oldHolesOf(n, spread, holes), ...holes.filter((hole) => !hole.inherited)];
    for (const hole of bumps) {
        const height = exports.BUMP.height * (1 + 0.5 * Math.log(1 + hole.mass0));
        const cx = (hole.qx / exports.W) * exports.GW;
        const cy = (hole.qy / exports.H) * exports.GH;
        const sigma = (exports.BUMP.width / exports.W) * exports.GW;
        for (let dy = -reach; dy <= reach; dy += 1) {
            const gy = Math.floor(cy) + dy;
            const y = ((gy % exports.GH) + exports.GH) % exports.GH;
            for (let dx = -reach; dx <= reach; dx += 1) {
                const gx = Math.floor(cx) + dx;
                const x = ((gx % exports.GW) + exports.GW) % exports.GW;
                const ddx = gx - cx;
                const ddy = gy - cy;
                field[y * exports.GW + x] += height * Math.exp(-(ddx * ddx + ddy * ddy) / (2 * sigma * sigma));
            }
        }
    }
    return field;
}
/** The push and the stretching (Zel'dovich displacement and its gradient) of a field, on the grid. */
function makePush(field) {
    const count = exports.GW * exports.GH;
    const a = new Float64Array(field);
    const b = new Float64Array(count);
    (0, fft_1.fft2)(a, b, exports.GW, exports.GH);
    // Packed pairs: (px + i py), (txx + i tyy), and txy alone; each pair is two real fields in one inverse transform.
    const pr = new Float64Array(count);
    const pi = new Float64Array(count);
    const tr = new Float64Array(count);
    const ti = new Float64Array(count);
    const xr = new Float64Array(count);
    const xi = new Float64Array(count);
    for (let iy = 0; iy < exports.GH; iy += 1) {
        const l = iy < exports.GH / 2 ? iy : iy - exports.GH;
        const ky = (2 * Math.PI * l) / exports.H;
        for (let ix = 0; ix < exports.GW; ix += 1) {
            const i = iy * exports.GW + ix;
            if (ix === exports.GW / 2 || iy === exports.GH / 2)
                continue; // Nyquist: no real derivative there.
            const m = ix < exports.GW / 2 ? ix : ix - exports.GW;
            const kx = (2 * Math.PI * m) / exports.W;
            const k2 = kx * kx + ky * ky;
            if (k2 === 0)
                continue;
            const re = a[i] / k2;
            const im = b[i] / k2;
            // psi_k = i k delta_k / k^2 (so the divergence of the push is minus the ripples).
            pr[i] = -kx * im - ky * re;
            pi[i] = kx * re - ky * im;
            // T_ij = -k_i k_j delta_k / k^2.
            tr[i] = -kx * kx * re + ky * ky * im;
            ti[i] = -kx * kx * im - ky * ky * re;
            xr[i] = -kx * ky * re;
            xi[i] = -kx * ky * im;
        }
    }
    (0, fft_1.fft2)(pr, pi, exports.GW, exports.GH, true);
    (0, fft_1.fft2)(tr, ti, exports.GW, exports.GH, true);
    (0, fft_1.fft2)(xr, xi, exports.GW, exports.GH, true);
    return { px: pr, py: pi, txx: tr, txy: xr, tyy: ti };
}
/** Lays out one kind of dot on a jittered lattice and puts each on its rails. */
function makeSpecies(cols, rows, seed, push, amp, threads, grain = false) {
    const count = cols * rows;
    const s = {
        n: count,
        cols,
        rows,
        qx: new Float32Array(count),
        qy: new Float32Array(count),
        px: new Float32Array(count),
        py: new Float32Array(count),
        d1: new Float32Array(count),
        d2: new Float32Array(count),
        ex: new Float32Array(count),
        ey: new Float32Array(count),
        slide: new Float32Array(count),
    };
    const random = (0, universe_1.seeded)(seed);
    for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
            const i = r * cols + c;
            const x = ((c + 0.5 + 0.9 * (random() - 0.5)) / cols) * exports.W;
            const y = ((r + 0.5 + 0.9 * (random() - 0.5)) / rows) * exports.H;
            railInto(s, i, x, y, push, amp);
            if (threads !== null)
                landInto(s, i, threads, grain);
        }
    }
    return s;
}
/** One dot's rails at its starting place (`makeSpecies`; GL1's patches, `patchRailsOf`, the same way at a patch's middle). */
function railInto(s, i, x, y, push, amp) {
    s.qx[i] = x;
    s.qy[i] = y;
    prepare(x, y);
    const px = amp * read(push.px);
    const py = amp * read(push.py);
    const a = amp * read(push.txx);
    const b = amp * read(push.txy);
    const d = amp * read(push.tyy);
    const mean = (a + d) / 2;
    const spread = Math.sqrt(((a - d) / 2) * ((a - d) / 2) + b * b);
    const l1 = mean - spread;
    const l2 = mean + spread;
    let ex;
    let ey;
    if (Math.abs(b) > 1e-12) {
        ex = b;
        ey = l2 - a;
        const len = Math.hypot(ex, ey);
        ex /= len;
        ey /= len;
    }
    else if (a >= d) {
        ex = 1;
        ey = 0;
    }
    else {
        ex = 0;
        ey = 1;
    }
    s.px[i] = px;
    s.py[i] = py;
    s.d1[i] = l1 < 0 ? -1 / l1 : Infinity;
    s.d2[i] = l2 < 0 ? -1 / l2 : Infinity;
    s.ex[i] = ex;
    s.ey[i] = ey;
    s.slide[i] = px * ex + py * ey;
}
const TW = exports.GW * 2;
const TH = exports.GH * 2;
const THREADS = new WeakMap();
/**
 * Where cycle's threads stand, as how thick it is there (1: the average), on the ripples' own grid: everything put down where `share` of its
 * way has it, one from each square (so it goes by no DETAIL), then softened. null: nothing is carried on to them.
 */
function threadsOf(cycle) {
    if (!carried(cycle.n))
        return null;
    const kept = THREADS.get(cycle.ripples);
    if (kept)
        return kept;
    const push = pushOf(cycle);
    const far = exports.GENTLE.share * exports.AMP.base * cycle.constants.gravity;
    const thick = new Float64Array(exports.GW * exports.GH);
    for (let y = 0; y < exports.GH; y += 1)
        for (let x = 0; x < exports.GW; x += 1) {
            const i = y * exports.GW + x;
            const gx = x + (far * push.px[i] * exports.GW) / exports.W;
            const gy = y + (far * push.py[i] * exports.GH) / exports.H;
            const x0 = Math.floor(gx);
            const y0 = Math.floor(gy);
            const fx = gx - x0;
            const fy = gy - y0;
            const xa = x0 & (exports.GW - 1);
            const xb = (x0 + 1) & (exports.GW - 1);
            const ya = (y0 & (exports.GH - 1)) * exports.GW;
            const yb = ((y0 + 1) & (exports.GH - 1)) * exports.GW;
            thick[ya + xa] += (1 - fx) * (1 - fy);
            thick[ya + xb] += fx * (1 - fy);
            thick[yb + xa] += (1 - fx) * fy;
            thick[yb + xb] += fx * fy;
        }
    const soft = new Float64Array(exports.GW * exports.GH);
    for (let y = 0; y < exports.GH; y += 1)
        for (let x = 0; x < exports.GW; x += 1)
            soft[y * exports.GW + x] = (thick[y * exports.GW + ((x - 1) & (exports.GW - 1))] + 2 * thick[y * exports.GW + x] + thick[y * exports.GW + ((x + 1) & (exports.GW - 1))]) / 4;
    for (let y = 0; y < exports.GH; y += 1)
        for (let x = 0; x < exports.GW; x += 1)
            thick[y * exports.GW + x] = (soft[((y - 1) & (exports.GH - 1)) * exports.GW + x] + 2 * soft[y * exports.GW + x] + soft[((y + 1) & (exports.GH - 1)) * exports.GW + x]) / 4;
    // (Twice as fine, so that it can be looked up a square at a time.)
    const fine = new Float32Array(TW * TH);
    for (let y = 0; y < TH; y += 1)
        for (let x = 0; x < TW; x += 1)
            fine[y * TW + x] = sample(thick, ((x + 0.5) / TW) * exports.W, ((y + 0.5) / TH) * exports.H);
    THREADS.set(cycle.ripples, fine);
    return fine;
}
/** How many steps of its way are looked at for the thread a thing comes to. */
const LAND_STEPS = 20;
/**
 * Where on its way dot `i` comes to a thread: the first place from which it would go down into thinner again, where it is `thick`. There it stays,
 * but for the `drift` along it: written into its rails as if it folded there, so finding where it is costs what it always did. (So its `d1` and
 * `d2` are then of its WAY: when it lights is read from its folds before this, `evenRailsOf`.)
 */
function landInto(s, i, threads, grain = false) {
    const from = exports.GENTLE.share * exports.GENTLE.open;
    const step = (exports.GENTLE.far - from) / LAND_STEPS;
    const d1 = s.d1[i];
    const d2 = s.d2[i];
    // (As `webAt` goes, a step at a time, in squares; kept above 0, so that cutting off the fraction is the square it is in.)
    const px = step * s.px[i] * (TW / exports.W);
    const py = step * s.py[i] * (TH / exports.H);
    const ex = step * s.slide[i] * s.ex[i] * (TW / exports.W);
    const ey = step * s.slide[i] * s.ey[i] * (TH / exports.H);
    webAt(s, i, from);
    let x = atX * (TW / exports.W) + 8 * TW;
    let y = atY * (TH / exports.H) + 8 * TH;
    let was = threads[((y | 0) & (TH - 1)) * TW + ((x | 0) & (TW - 1))];
    for (let k = 1; k <= LAND_STEPS; k += 1) {
        const at = from + (k - 0.5) * step;
        if (at < d1) {
            x += px;
            y += py;
        }
        else if (at < d2) {
            x += ex;
            y += ey;
        }
        else
            return;
        const now = threads[((y | 0) & (TH - 1)) * TW + ((x | 0) & (TW - 1))];
        if (was > exports.GENTLE.thick && now < was) {
            // Not all on one line, or the web is a net of wire: each stays a little short of it or a little past it, the farther the thicker it is
            // there, so a knot is a crowd. (A galaxy's luck is its patch's, so its dot stands as its patch does, at every DETAIL, and two that meet by
            // their patches are drawn together; a grain's is its own.)
            const roll = hash(grain ? i : patchAt(s.qx[i], s.qy[i]), grain ? 32 : 31);
            const luck = ((roll & 1023) + ((roll >>> 10) & 1023) + ((roll >>> 20) & 1023)) / 511.5 - 3;
            const off = Math.min(exports.GENTLE.widest, exports.GENTLE.loose + exports.GENTLE.crowd * was) * (exports.W / exports.GW) * luck;
            const land = Math.max(from, from + (k - 1) * step + off / Math.max(1e-6, Math.hypot(s.px[i], s.py[i])));
            if (land < d1) {
                s.d1[i] = land;
                s.d2[i] = Infinity;
                s.slide[i] *= exports.GENTLE.drift;
            }
            else
                s.d2[i] = Math.min(d2, land);
            return;
        }
        was = now;
    }
}
/** The pushes of cycles whose folds were asked for (`foldsAt`), by the cycle's ripples: made once, on the first question. */
const PUSHES = new WeakMap();
/**
 * At what growth the web first folds at a place, the way `makeSpecies` works it out for a dot: `d1` once it reaches a sheet,
 * `d2` once it folds the other way too (a thread or a knot); Infinity: never. OMEGA's PLACES read it at a galaxy's patch,
 * not at a dot, so a patch's place is the same on every machine at every DETAIL (the ripples do not depend on it).
 */
function foldsAt(cycle, x, y) {
    let push = PUSHES.get(cycle.ripples);
    if (!push) {
        push = makePush(cycle.ripples);
        PUSHES.set(cycle.ripples, push);
    }
    const amp = exports.AMP.base * cycle.constants.gravity;
    prepare(x, y);
    const a = amp * read(push.txx);
    const b = amp * read(push.txy);
    const d = amp * read(push.tyy);
    const mean = (a + d) / 2;
    const spread = Math.sqrt(((a - d) / 2) * ((a - d) / 2) + b * b);
    const l1 = mean - spread;
    const l2 = mean + spread;
    return { d1: l1 < 0 ? -1 / l1 : Infinity, d2: l2 < 0 ? -1 / l2 : Infinity };
}
/** Where `webAt` and `fallInto` put their answer (module scratch, so the per-frame loops allocate nothing). */
let atX = 0;
let atY = 0;
/** Where dot `i` of a species is at growth `g` (sticky Zel'dovich), unwrapped, into `atX`, `atY`. */
function webAt(s, i, g) {
    const d1 = s.d1[i];
    if (g <= d1) {
        atX = s.qx[i] + g * s.px[i];
        atY = s.qy[i] + g * s.py[i];
        return;
    }
    const d2 = s.d2[i];
    const along = ((g < d2 ? g : d2) - d1) * s.slide[i];
    atX = s.qx[i] + d1 * s.px[i] + along * s.ex[i];
    atY = s.qy[i] + d1 * s.py[i] + along * s.ey[i];
}
/** Where galaxy `i` stands on the web at share `f` of the cycle, if nothing has it yet: as `place` has it, for one alone. */
function matterAt(cycle, i, f) {
    webAt(cycle.matter, i, (0, exports.carriedAt)(cycle.n, Math.max(0, (0, cycle_1.universeTime)(f) - exports.LAG)));
    return { x: wrapX(atX), y: wrapY(atY) };
}
/** Where a black hole is at growth `g`: on the web at its own place in the ripples. */
function holeAt(push, amp, hole, g) {
    return { x: hole.qx + g * amp * sample(push.px, hole.qx, hole.qy), y: hole.qy + g * amp * sample(push.py, hole.qx, hole.qy) };
}
/**
 * A detail's lattices with `share` of their dots: the rows scaled by its square root (rounded down, so the panes together never
 * have more dots than one), the columns twice the rows, so goo and matter stay 85 / 15 (to within a per cent).
 */
function latticeOf(detail, share = 1) {
    const base = exports.LATTICES[detail];
    if (!(share < 1))
        return base;
    const k = Math.sqrt(Math.max(0.05, share));
    const scaled = (rows) => {
        const r = Math.max(8, Math.floor(rows * k + 1e-9));
        return [2 * r, r];
    };
    return { goo: scaled(base.goo[1]), matter: scaled(base.matter[1]) };
}
/**
 * Makes cycle `n` of universe `u`: its ripples, every dot on its rails, every fate. Pure: the same arguments give the same
 * cycle on every machine. Costs well under 150 ms at HIGH (the check measures it).
 */
function makeCycle(u, n, options = {}) {
    const detail = options.detail ?? 'high';
    const spread = Math.max(0, Math.min(1, options.spread ?? 0.5));
    const gooAtPointB = options.gooAtPointB ?? exports.RAILS.gooAtPointB;
    const holes = holesOf(u, n, spread);
    const constants = constantsOf(u, n);
    const ripples = makeRipples(u, n, spread, holes);
    const push = makePush(ripples);
    const amp = exports.AMP.base * constants.gravity;
    const lattice = latticeOf(detail, options.share ?? 1);
    PUSHES.set(ripples, push);
    const threads = threadsOf({ n, ripples, constants });
    const goo = makeSpecies(lattice.goo[0], lattice.goo[1], hash(exports.CYCLICAL_SEED, 8, u, n), push, amp, threads, true);
    const matter = makeSpecies(lattice.matter[0], lattice.matter[1], hash(exports.CYCLICAL_SEED, 9, u, n), push, amp, threads);
    // Each hole's place in its ripples, as an unscaled push (the picture and the swallowing both read it).
    const hx = new Float32Array(holes.length * 2);
    const hy = new Float32Array(holes.length * 2);
    for (let h = 0; h < holes.length; h += 1) {
        hx[h * 2] = holes[h].qx;
        hy[h * 2] = holes[h].qy;
        hx[h * 2 + 1] = amp * sample(push.px, holes[h].qx, holes[h].qy);
        hy[h * 2 + 1] = amp * sample(push.py, holes[h].qx, holes[h].qy);
    }
    const holeCount = holes.length;
    const endX = new Float64Array(holeCount);
    const endY = new Float64Array(holeCount);
    const weight = new Float64Array(holeCount);
    for (let h = 0; h < holeCount; h += 1) {
        const end = holeAt(push, amp, holes[h], (0, exports.movesAt)(n, cycle_1.STILL_FROM));
        endX[h] = wrapX(end.x);
        endY[h] = wrapY(end.y);
        weight[h] = holes[h].mass0 + 0.5;
    }
    const spacing = Math.sqrt((exports.W * exports.H) / Math.max(1, holeCount));
    /** The hole that pulls hardest on a point at the end (`picked`). */
    let picked = 0;
    const pick = (px, py) => {
        const x = wrapX(px);
        const y = wrapY(py);
        let bestPull = -1;
        picked = 0;
        for (let h = 0; h < holeCount; h += 1) {
            let dx = endX[h] - x;
            let dy = endY[h] - y;
            dx = dx > exports.W / 2 ? dx - exports.W : dx < -exports.W / 2 ? dx + exports.W : dx;
            dy = dy > exports.H / 2 ? dy - exports.H : dy < -exports.H / 2 ? dy + exports.H : dy;
            const d2 = dx * dx + dy * dy;
            const pull = weight[h] / (d2 + 1e-5);
            if (pull > bestPull) {
                bestPull = pull;
                picked = h;
            }
        }
    };
    /** How far a point is from hole `h` at the end. */
    const distanceTo = (h, px, py) => {
        let dx = endX[h] - wrapX(px);
        let dy = endY[h] - wrapY(py);
        dx = dx > exports.W / 2 ? dx - exports.W : dx < -exports.W / 2 ? dx + exports.W : dx;
        dy = dy > exports.H / 2 ? dy - exports.H : dy < -exports.H / 2 ? dy + exports.H : dy;
        return Math.sqrt(dx * dx + dy * dy);
    };
    /** When a dot this far from its hole is taken: near ones first, the last just before POINT B. From when it may be, and how much of the way from there it has. */
    const startOf = (owner, from) => Math.max(from, holes[owner].fall + exports.FALL);
    const shareOf = (distance, r) => Math.min(1, 0.1 + 0.9 * Math.pow(Math.min(1, distance / spacing), (0, exports.nearsOf)(n)) * (0.75 + 0.25 * r));
    // A dot lives the life of the galaxy it holds, its patch's: one life for one galaxy at every DETAIL, on the web, in the words and inside.
    const lives = patchRailsOf({ u, n, ripples, constants, holes, hx, hy });
    const ignite = new Float32Array(matter.n);
    const tau = new Float32Array(matter.n);
    const owner = new Int16Array(matter.n);
    const swallow = new Float32Array(matter.n);
    const by = new Uint8Array(matter.n);
    const drawn = lives.drawn;
    for (let i = 0; i < matter.n; i += 1) {
        const patch = patchAt(matter.qx[i], matter.qy[i]);
        ignite[i] = lives.ignite[patch];
        tau[i] = lives.tau[patch];
        owner[i] = lives.owner[patch];
        swallow[i] = lives.swallow[patch];
        by[i] = lives.by[patch];
    }
    // (The goo is taken by the law it always was; its seeded spread is dealt anew, as the galaxies no longer draw from this stream before it.)
    const fates = (0, universe_1.seeded)(hash(exports.CYCLICAL_SEED, 5, u, n));
    const gooOwner = new Int16Array(gooAtPointB === 'swallowed' ? goo.n : 0);
    const gooSwallow = new Float32Array(gooAtPointB === 'swallowed' ? goo.n : 0);
    const gooBy = new Uint8Array(gooSwallow.length);
    if (gooAtPointB === 'swallowed') {
        // The goo's hole is read from a coarse map of which hole pulls hardest at each cell's middle (the goo is drawn as
        // density, so a dot right on a border going to the other hole shows nothing), then its distance is measured exactly.
        const OWN_W = 128;
        const OWN_H = 64;
        const map = new Int16Array(OWN_W * OWN_H);
        for (let r = 0; r < OWN_H; r += 1) {
            for (let c = 0; c < OWN_W; c += 1) {
                pick(((c + 0.5) / OWN_W) * exports.W, ((r + 0.5) / OWN_H) * exports.H);
                map[r * OWN_W + c] = picked;
            }
        }
        for (let i = 0; i < goo.n; i += 1) {
            webAt(goo, i, (0, exports.carriedAt)(n, cycle_1.STILL_FROM));
            const c = Math.min(OWN_W - 1, Math.floor((wrapX(atX) / exports.W) * OWN_W));
            const r = Math.min(OWN_H - 1, Math.floor((wrapY(atY) / exports.H) * OWN_H));
            const h = map[r * OWN_W + c];
            gooOwner[i] = h;
            const start = startOf(h, 0.6);
            const distance = distanceTo(h, atX, atY);
            const s = shareOf(distance, fates());
            if (drawn === null)
                gooSwallow[i] = start + (exports.LAST_SWALLOW - start) * s;
            else {
                const [date, how] = (0, drawing_in_1.byEdgeOrHole)(drawn, h, wrapX(atX), wrapY(atY), distance, start, s);
                gooSwallow[i] = date;
                gooBy[i] = how;
            }
        }
    }
    const joins = drawn?.joins ?? new Float32Array(holeCount).fill(Infinity);
    const takes = listsOf(holeCount, [[owner, swallow, by], [gooOwner, gooSwallow, gooBy]], joins, false);
    const feeds = drawn === null ? takes : listsOf(holeCount, [[owner, swallow, by], [gooOwner, gooSwallow, gooBy]], joins, true);
    const cycle = {
        u,
        n,
        spread,
        goo,
        matter,
        gooAtPointB,
        holes,
        constants,
        ripples,
        ignite,
        tau,
        owner,
        swallow,
        gooOwner,
        gooSwallow,
        by,
        gooBy,
        joins,
        takes,
        feeds,
        unit: (2 * holes.length) / matter.n,
        frictionMost: 1,
        hx,
        hy,
    };
    // FRICTION's top: the cycle's own highest, sampled through it.
    // Every dot adds to each sample time its burn, one dot at a time (one pass over the dots, no allocation per sample).
    const SAMPLES = METER_SAMPLES;
    const frictionAt = new Float64Array(SAMPLES + 1);
    const step = cycle_1.STILL_FROM / SAMPLES;
    for (let i = 0; i < matter.n; i += 1) {
        const from = ignite[i];
        if (!(from < cycle_1.STILL_FROM))
            continue;
        const until = swallow[i];
        const rate = 1 / tau[i];
        for (let k = Math.max(0, Math.ceil(from / step)); k <= SAMPLES; k += 1) {
            const t = k * step;
            if (until <= t)
                break;
            frictionAt[k] += (0, fate_1.burnAt)((t - from) * rate) * exports.TAU_REF * rate;
        }
    }
    let frictionMost = 0;
    for (let k = 0; k <= SAMPLES; k += 1)
        if (frictionAt[k] > frictionMost)
            frictionMost = frictionAt[k];
    cycle.frictionMost = frictionMost || 1;
    return cycle;
}
/**
 * Each hole's swallowing times, sorted: counted per hole first, then filled into one typed array (no growing lists). What the edge takes
 * is its hole's from the hole's own joining on, so every hole ends as heavy as it ever did; `fed`: only what falls into a hole.
 */
function listsOf(holes, kinds, joins, fed) {
    const counts = new Int32Array(holes);
    let most = 0;
    for (const [owner, , by] of kinds)
        for (let i = 0; i < owner.length; i += 1)
            if (!fed || by[i] === drawing_in_1.BY_HOLE) {
                counts[owner[i]] += 1;
                most += 1;
            }
    const all = new Float32Array(most);
    const lists = [];
    const fill = new Int32Array(holes);
    for (let h = 0, start = 0; h < holes; start += counts[h], h += 1)
        lists.push(all.subarray(start, start + counts[h]));
    for (const [owner, swallow, by] of kinds)
        for (let i = 0; i < owner.length; i += 1)
            if (!fed || by[i] === drawing_in_1.BY_HOLE) {
                const h = owner[i];
                lists[h][fill[h]++] = by[i] === drawing_in_1.BY_HOLE ? swallow[i] : weighedAt(swallow[i], joins[h]);
            }
    for (const list of lists)
        list.sort();
    return lists;
}
/** When what the edge takes at `date` comes to the weight of its hole, which joins at `joins` (the heaviest never does: the edge is its own). */
const weighedAt = (date, joins) => (joins < Infinity ? Math.max(date, joins) : date);
/** How many times through the cycle FRICTION's top is sampled (every 1% of it). */
const METER_SAMPLES = 85;
function newState(cycle) {
    return {
        f: -1,
        t: -1,
        gooX: new Float32Array(cycle.goo.n),
        gooY: new Float32Array(cycle.goo.n),
        gooIn: new Uint8Array(cycle.goo.n),
        matterX: new Float32Array(cycle.matter.n),
        matterY: new Float32Array(cycle.matter.n),
        matterIn: new Uint8Array(cycle.matter.n),
        potential: new Float32Array(cycle.matter.n),
        friction: new Float32Array(cycle.matter.n),
        holeX: new Float32Array(cycle.holes.length),
        holeY: new Float32Array(cycle.holes.length),
        holeMass: new Float64Array(cycle.holes.length),
        holeCounted: new Int32Array(cycle.holes.length),
        entropy: 0,
        potentialLeft: 1,
        frictionNow: 0,
        settled: -1,
        movedPart: 0,
        movedParts: 0,
    };
}
/** How many of a sorted list are at or before `t`. */
function countUpTo(list, t) {
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (list[mid] <= t)
            lo = mid + 1;
        else
            hi = mid;
    }
    return lo;
}
/** A dot falling into its hole: from its place on the web, spiralling in over FALL; into `atX`, `atY`. */
function fallInto(webX, webY, holeX, holeY, left) {
    const u = 1 - left / exports.FALL;
    const dx = nearX(webX - holeX);
    const dy = nearY(webY - holeY);
    const k = 1 - u * u * (3 - 2 * u);
    const turn = u * 2.5;
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    atX = holeX + (dx * c - dy * s) * k;
    atY = holeY + (dx * s + dy * c) * k;
}
/** Places every dot and hole at universe time `t` (positions are formulas of time). Masses are left to the caller. */
// With `parts` over 1 only every `parts`-th goo dot from `part` is moved: the picture's slice. The goo creeps far less than a
// cell a step, so a quarter of it a step is not seen, and the frame keeps its budget. Matter and holes always move, all of them.
function place(cycle, state, t, part = 0, parts = 1) {
    const g = (0, exports.movesAt)(cycle.n, t);
    const gg = (0, exports.carriedAt)(cycle.n, t);
    const gm = (0, exports.carriedAt)(cycle.n, Math.max(0, t - exports.LAG));
    for (let h = 0; h < cycle.holes.length; h += 1) {
        state.holeX[h] = wrapX(cycle.hx[h * 2] + g * cycle.hx[h * 2 + 1]);
        state.holeY[h] = wrapY(cycle.hy[h * 2] + g * cycle.hy[h * 2 + 1]);
    }
    const goo = cycle.goo;
    const evenBy = cycle.gooAtPointB === 'even' ? smooth((t - EVEN_FROM) / (EVEN_TO - EVEN_FROM)) : 0;
    const swallowed = cycle.gooAtPointB === 'swallowed';
    const gooX = state.gooX;
    const gooY = state.gooY;
    for (let i = part; i < goo.n; i += parts) {
        // A dot already taken sits at its hole (the holes' places are wrapped already): no need to find its place on the web.
        if (swallowed && cycle.gooSwallow[i] <= t && cycle.gooBy[i] === drawing_in_1.BY_HOLE) {
            const h = cycle.gooOwner[i];
            gooX[i] = state.holeX[h];
            gooY[i] = state.holeY[h];
            state.gooIn[i] = 1;
            continue;
        }
        webAt(goo, i, gg);
        let x = atX;
        let y = atY;
        if (evenBy > 0) {
            const c = i % goo.cols;
            const r = (i - c) / goo.cols;
            x += nearX(((c + 0.5) / goo.cols) * exports.W - x) * evenBy;
            y += nearY(((r + 0.5) / goo.rows) * exports.H - y) * evenBy;
        }
        let inside = 0;
        if (swallowed) {
            const left = cycle.gooSwallow[i] - t;
            const h = cycle.gooOwner[i];
            // (What the edge takes goes where it stands: nothing of it falls.)
            if (left <= 0)
                inside = 1;
            else if (left < exports.FALL && cycle.gooBy[i] === drawing_in_1.BY_HOLE) {
                fallInto(x, y, state.holeX[h], state.holeY[h], left);
                x = atX;
                y = atY;
            }
        }
        // Wrapped into the universe: dots move far less than one width, so one fold either way is enough.
        x = x < 0 ? x + exports.W : x >= exports.W ? x - exports.W : x;
        y = y < 0 ? y + exports.H : y >= exports.H ? y - exports.H : y;
        gooX[i] = x < 0 || x >= exports.W ? wrapX(x) : x;
        gooY[i] = y < 0 || y >= exports.H ? wrapY(y) : y;
        state.gooIn[i] = inside;
    }
    const matter = cycle.matter;
    let potential = 0;
    let friction = 0;
    for (let i = 0; i < matter.n; i += 1) {
        const left = cycle.swallow[i] - t;
        const h = cycle.owner[i];
        const falls = cycle.by[i] === drawing_in_1.BY_HOLE;
        if (left <= 0) {
            // Taken: it sits at its hole, all of it hidden, so it adds nothing to what is left outside. Its potential and burn are still worked out for the arrays.
            const since = t - cycle.ignite[i];
            const inverse = 1 / cycle.tau[i];
            state.potential[i] = since >= 0 ? (0, fate_1.leftAt)(since * inverse) : 1;
            state.friction[i] = since >= 0 ? (0, fate_1.burnAt)(since * inverse) * exports.TAU_REF * inverse : 0;
            state.matterIn[i] = 1;
            if (falls) {
                state.matterX[i] = state.holeX[h];
                state.matterY[i] = state.holeY[h];
            }
            else {
                // (By the edge: it goes where it stands.)
                webAt(matter, i, gm);
                state.matterX[i] = wrapX(atX);
                state.matterY[i] = wrapY(atY);
            }
            continue;
        }
        webAt(matter, i, gm);
        let x = atX;
        let y = atY;
        const since = t - cycle.ignite[i];
        let p = 1;
        let rate = 0;
        if (since >= 0) {
            const inverse = 1 / cycle.tau[i];
            p = (0, fate_1.leftAt)(since * inverse);
            rate = (0, fate_1.burnAt)(since * inverse) * exports.TAU_REF * inverse;
        }
        state.potential[i] = p;
        state.friction[i] = rate;
        state.matterIn[i] = 0;
        if (left < exports.FALL && falls) {
            fallInto(x, y, state.holeX[h], state.holeY[h], left);
            x = atX;
            y = atY;
        }
        potential += p;
        friction += rate;
        x = x < 0 ? x + exports.W : x >= exports.W ? x - exports.W : x;
        y = y < 0 ? y + exports.H : y >= exports.H ? y - exports.H : y;
        state.matterX[i] = x < 0 || x >= exports.W ? wrapX(x) : x;
        state.matterY[i] = y < 0 || y >= exports.H ? wrapY(y) : y;
    }
    state.potentialLeft = potential / matter.n;
    // A dot outside hides the share it has burned, a dot inside a hole all of it: what is not left.
    state.entropy = 1 - state.potentialLeft;
    state.frictionNow = Math.min(1, friction / cycle.frictionMost);
}
const smooth = (u) => {
    const v = Math.min(1, Math.max(0, u));
    return v * v * (3 - 2 * v);
};
/** The whole cycle at point `f`, worked out straight from the seed and the time. */
function stateAt(cycle, f, state = newState(cycle)) {
    const t = (0, cycle_1.universeTime)(f);
    place(cycle, state, t);
    for (let h = 0; h < cycle.holes.length; h += 1) {
        const counted = countUpTo(cycle.takes[h], t);
        state.holeCounted[h] = counted;
        state.holeMass[h] = t < cycle.holes[h].born ? 0 : cycle.holes[h].mass0 + counted * cycle.unit;
    }
    state.f = f;
    state.t = t;
    state.settled = t;
    state.movedPart = 0;
    state.movedParts = 1;
    return state;
}
/**
 * The cycle moved on to point `f` from where `state` was: the same answer as `stateAt`, but each hole's mass is counted on
 * from where it was, not again from the start (what the picture does every frame). Going back starts afresh. `slice` moves
 * only that share of the goo this time (see `place`); left out, all of it, and the answer is exactly `stateAt`'s.
 */
function advance(cycle, state, f, slice) {
    if (state.f < 0 || f < state.f)
        return stateAt(cycle, f, state);
    const t = (0, cycle_1.universeTime)(f);
    if (t === state.t) {
        // The universe's time has not moved (POINT B and the zoom hold it still): place everything once, then nothing to do.
        state.movedPart = 0;
        state.movedParts = 0;
        if (state.settled !== t) {
            place(cycle, state, t);
            state.settled = t;
            state.movedParts = 1;
        }
        state.f = f;
        return state;
    }
    const parts = slice === undefined ? 1 : Math.max(1, Math.floor(slice.parts));
    const part = slice === undefined ? 0 : ((Math.floor(slice.part) % parts) + parts) % parts;
    place(cycle, state, t, part, parts);
    state.settled = parts === 1 ? t : -1;
    state.movedPart = part;
    state.movedParts = parts;
    for (let h = 0; h < cycle.holes.length; h += 1) {
        const list = cycle.takes[h];
        let counted = state.holeCounted[h];
        while (counted < list.length && list[counted] <= t)
            counted += 1;
        state.holeCounted[h] = counted;
        state.holeMass[h] = t < cycle.holes[h].born ? 0 : cycle.holes[h].mass0 + counted * cycle.unit;
    }
    state.f = f;
    state.t = t;
    return state;
}
/** The ripples' value at a point (spread 1 for the web's part): for the checks and the picture's first ripples. */
function rippleAt(cycle, x, y) {
    return sample(cycle.ripples, x, y);
}
/** The index (row * columns + column) of the patch a starting place falls in. */
function patchAt(qx, qy) {
    const [cols, rows] = exports.LATTICES.high.matter;
    const c = Math.floor(((((qx / exports.W) % 1) + 1) % 1) * cols);
    const r = Math.floor(((((qy / exports.H) % 1) + 1) % 1) * rows);
    return Math.min(rows - 1, r) * cols + Math.min(cols - 1, c);
}
const PATCH_RAILS = new WeakMap();
const EVEN_RAILS = new WeakMap();
/** The lives of a cycle that is one cut of THE BLOCK (`block-cut.ts`), by its ripples: what `patchRailsOf` says of it. */
const keepPatchRails = (ripples, lives) => void PATCH_RAILS.set(ripples, lives);
exports.keepPatchRails = keepPatchRails;
/**
 * HOME's patches (the few whose middle lies in LOW's middle patch: `galaxies.ts` isHomePatch, by the same rule) hold one galaxy, so they
 * live one life, that of the one nearest the middle: `HOME_LIFE[0]`. (The web's dot for HOME sits in another of them at each DETAIL.)
 * With HOME switched off (`home-switch.ts`) they are galaxies like the rest, each with a life of its own.
 */
const HOME_LIFE = (() => {
    const [cols, rows] = exports.LATTICES.high.matter;
    const [c0, r0] = exports.LATTICES.low.matter;
    const off = (i) => Math.hypot((((i % cols) + 0.5) / cols - 0.5) * exports.W, ((Math.floor(i / cols) + 0.5) / rows - 0.5) * exports.H);
    const all = Array.from({ length: cols * rows }, (_, i) => i).filter((i) => Math.floor((((i % cols) + 0.5) / cols) * c0) === Math.floor(c0 / 2) && Math.floor(((Math.floor(i / cols) + 0.5) / rows) * r0) === Math.floor(r0 / 2));
    return all.sort((a, b) => off(a) - off(b) || a - b);
})();
/** The patch whose life patch `patch`'s galaxy lives: its own, but HOME's. */
const lifePatchOf = (patch) => (home_switch_1.HOME.on && HOME_LIFE.includes(patch) ? HOME_LIFE[0] : patch);
exports.lifePatchOf = lifePatchOf;
function pushOf(cycle) {
    let push = PUSHES.get(cycle.ripples);
    if (!push) {
        push = makePush(cycle.ripples);
        PUSHES.set(cycle.ripples, push);
    }
    return push;
}
/** Where what started at (`x`, `y`) stands on the web at universe time `t`: the same at every DETAIL (a dot there is not). */
function webPlaceAt(cycle, x, y, t) {
    const one = () => new Float32Array(1);
    const s = { n: 1, cols: 1, rows: 1, qx: one(), qy: one(), px: one(), py: one(), d1: one(), d2: one(), ex: one(), ey: one(), slide: one() };
    railInto(s, 0, x, y, pushOf(cycle), exports.AMP.base * cycle.constants.gravity);
    const threads = threadsOf(cycle);
    if (threads !== null)
        landInto(s, 0, threads);
    webAt(s, 0, (0, exports.carriedAt)(cycle.n, t));
    return { x: wrapX(atX), y: wrapY(atY) };
}
function patchRailsOf(cycle) {
    const kept = PATCH_RAILS.get(cycle.ripples);
    if (kept)
        return kept;
    let rails = evenRailsOf(cycle);
    if ((0, drawing_in_1.drawnFrom)(cycle.n) && cycle.holes.length > 0) {
        const drawn = (0, drawing_in_1.drawnIn)(cycle);
        rails = { ...rails, swallow: drawn.date.slice(), by: drawn.by.slice(), drawn };
        if (home_switch_1.HOME.on)
            for (const i of HOME_LIFE)
                for (const life of [rails.swallow, rails.by])
                    life[i] = life[HOME_LIFE[0]];
    }
    PATCH_RAILS.set(cycle.ripples, rails);
    return rails;
}
/** The galaxies' lives with every hole taking them at an even pace, as all cycles were until THE DRAWING IN: what its law reads each galaxy's share of the way from. */
function evenRailsOf(cycle) {
    const kept = EVEN_RAILS.get(cycle.ripples);
    if (kept)
        return kept;
    const push = pushOf(cycle);
    const amp = exports.AMP.base * cycle.constants.gravity;
    const [cols, rows] = exports.LATTICES.high.matter;
    const n = cols * rows;
    const holes = cycle.holes;
    const s = {
        n,
        cols,
        rows,
        qx: new Float32Array(n),
        qy: new Float32Array(n),
        px: new Float32Array(n),
        py: new Float32Array(n),
        d1: new Float32Array(n),
        d2: new Float32Array(n),
        ex: new Float32Array(n),
        ey: new Float32Array(n),
        slide: new Float32Array(n),
        owner: new Int16Array(n),
        swallow: new Float32Array(n).fill(Infinity),
        unit: (2 * holes.length) / n,
        ignite: new Float32Array(n),
        tau: new Float32Array(n),
        by: new Uint8Array(n),
        drawn: null,
    };
    for (let r = 0; r < rows; r += 1)
        for (let c = 0; c < cols; c += 1)
            railInto(s, r * cols + c, ((c + 0.5) / cols) * exports.W, ((r + 0.5) / rows) * exports.H, push, amp);
    const threads = threadsOf(cycle);
    // GL2a: when each patch's galaxy lights and how long it burns: a knot or thread first, fast and bright; a sheet a little later,
    // slower; a void late and slow, and some never. On streams of their own by patch, so the same at every DETAIL.
    const lights = (0, universe_1.seeded)(hash(exports.CYCLICAL_SEED, 13, cycle.u, cycle.n));
    const fates = (0, universe_1.seeded)(hash(exports.CYCLICAL_SEED, 14, cycle.u, cycle.n));
    for (let i = 0; i < n; i += 1) {
        const r = lights();
        const second = (0, cycle_1.timeOfGrowth)(s.d2[i]) + exports.LAG;
        const first = (0, cycle_1.timeOfGrowth)(s.d1[i]) + exports.LAG;
        s.ignite[i] = second <= cycle_1.STILL_FROM ? Math.max(exports.IGNITE.from, second + 0.01) + exports.IGNITE.knot * r
            : first <= cycle_1.STILL_FROM ? Math.max(exports.IGNITE.from, first + 0.02) + exports.IGNITE.sheet * r
                : r < 0.3 ? Infinity : exports.IGNITE.void + exports.IGNITE.voidSpread * lights();
        const long = fates();
        s.tau[i] = (second <= cycle_1.STILL_FROM ? 0.035 + 0.025 * long : first <= cycle_1.STILL_FROM ? 0.07 + 0.05 * long : 0.12 + 0.08 * long) / cycle.constants.burn;
    }
    if (threads !== null)
        for (let i = 0; i < n; i += 1)
            landInto(s, i, threads);
    if (holes.length === 0) {
        EVEN_RAILS.set(cycle.ripples, s);
        return s;
    }
    const spacing = Math.sqrt((exports.W * exports.H) / holes.length);
    const ends = (0, exports.carriedAt)(cycle.n, cycle_1.STILL_FROM - exports.LAG);
    const holesEnd = (0, exports.movesAt)(cycle.n, cycle_1.STILL_FROM);
    // (Where each hole ends, worked out once and not for every galaxy again.)
    const endX = Float64Array.from(holes, (_, h) => wrapX(cycle.hx[h * 2] + holesEnd * cycle.hx[h * 2 + 1]));
    const endY = Float64Array.from(holes, (_, h) => wrapY(cycle.hy[h * 2] + holesEnd * cycle.hy[h * 2 + 1]));
    const pulls = Float64Array.from(holes, (hole) => hole.mass0 + 0.5);
    for (let i = 0; i < n; i += 1) {
        webAt(s, i, ends);
        const x = wrapX(atX);
        const y = wrapY(atY);
        let best = 0;
        let bestPull = -1;
        let bestD2 = 0;
        for (let h = 0; h < holes.length; h += 1) {
            const dx = nearX(endX[h] - x);
            const dy = nearY(endY[h] - y);
            const d2 = dx * dx + dy * dy;
            const pull = pulls[h] / (d2 + 1e-5);
            if (pull > bestPull) {
                bestPull = pull;
                best = h;
                bestD2 = d2;
            }
        }
        const start = Math.max(0, holes[best].fall + exports.FALL);
        // (Near ones first, the last just before POINT B, as `makeCycle` has the goo.)
        const share = Math.min(1, 0.1 + 0.9 * Math.pow(Math.min(1, Math.sqrt(bestD2) / spacing), (0, exports.nearsOf)(cycle.n)) * (0.75 + 0.25 * fates()));
        s.owner[i] = best;
        s.swallow[i] = start + (exports.LAST_SWALLOW - start) * share;
    }
    if (home_switch_1.HOME.on)
        for (const i of HOME_LIFE)
            for (const life of [s.ignite, s.tau, s.owner, s.swallow])
                life[i] = life[HOME_LIFE[0]];
    EVEN_RAILS.set(cycle.ripples, s);
    return s;
}
function patchesAt(cycle, rails, f) {
    const t = (0, cycle_1.universeTime)(f);
    const g = (0, exports.movesAt)(cycle.n, t);
    const gm = (0, exports.carriedAt)(cycle.n, Math.max(0, t - exports.LAG));
    const holes = cycle.holes;
    const out = {
        f,
        x: new Float32Array(rails.n),
        y: new Float32Array(rails.n),
        gone: new Uint8Array(rails.n),
        holeX: new Float32Array(holes.length),
        holeY: new Float32Array(holes.length),
        holeMass: new Float64Array(holes.length),
    };
    for (let h = 0; h < holes.length; h += 1) {
        out.holeX[h] = wrapX(cycle.hx[h * 2] + g * cycle.hx[h * 2 + 1]);
        out.holeY[h] = wrapY(cycle.hy[h * 2] + g * cycle.hy[h * 2 + 1]);
    }
    const taken = new Int32Array(holes.length);
    for (let i = 0; i < rails.n; i += 1) {
        const left = rails.swallow[i] - t;
        const h = rails.owner[i];
        const falls = rails.by[i] === drawing_in_1.BY_HOLE;
        if (left <= 0) {
            out.gone[i] = 1;
            if (falls || t >= weighedAt(rails.swallow[i], rails.drawn?.joins[h] ?? Infinity))
                taken[h] += 1;
            if (falls) {
                out.x[i] = out.holeX[h];
                out.y[i] = out.holeY[h];
                continue;
            }
        }
        webAt(rails, i, gm);
        let x = atX;
        let y = atY;
        if (falls && left < exports.FALL) {
            fallInto(x, y, out.holeX[h], out.holeY[h], left);
            x = atX;
            y = atY;
        }
        out.x[i] = wrapX(x);
        out.y[i] = wrapY(y);
    }
    for (let h = 0; h < holes.length; h += 1)
        out.holeMass[h] = t < holes[h].born ? 0 : holes[h].mass0 + taken[h] * rails.unit;
    return out;
}
/**
 * GALAXIES MEET: where HIGH's dot of a patch starts (HIGH has one a patch, each a little off its patch's middle). The same dice as
 * `makeCycle`'s for its matter, so at MEDIUM and LOW a meeting is where HIGH draws it. `webPlaceAt` says where it stands later.
 */
function highStarts(cycle, patches) {
    const [cols, rows] = exports.LATTICES.high.matter;
    const wanted = new Set(patches);
    const last = Math.max(-1, ...wanted);
    const out = new Map();
    const random = (0, universe_1.seeded)(hash(exports.CYCLICAL_SEED, 9, cycle.u, cycle.n));
    for (let i = 0; i <= last; i += 1) {
        const x = (((i % cols) + 0.5 + 0.9 * (random() - 0.5)) / cols) * exports.W;
        const y = ((Math.floor(i / cols) + 0.5 + 0.9 * (random() - 0.5)) / rows) * exports.H;
        if (wanted.has(i))
            out.set(i, { x, y });
    }
    return out;
}
/** Where such a dot stands at the universe's time `t`, as `place` has it (a dot runs a little behind the web, `LAG`). */
const highPlaceAt = (cycle, start, t) => webPlaceAt(cycle, start.x, start.y, Math.max(0, t - exports.LAG));
exports.highPlaceAt = highPlaceAt;
