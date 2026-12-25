"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DUST_TOLD = exports.FINE = exports.HIGH = exports.newDust = exports.dustLeft = exports.RUNGS = void 0;
exports.faintSheet = faintSheet;
exports.layFaint = layFaint;
exports.dustGrains = dustGrains;
exports.dustInto = dustInto;
exports.levelOf = levelOf;
function faintSheet(kept, w, h, tile = 4) {
    // (The coarse one has a corner for every second of the fine one's, and one over.)
    const across = tile === 4 ? Math.ceil(w / 4) + 1 : (Math.ceil(w / 4) >> 1) + 2;
    const down = tile === 4 ? Math.ceil(h / 4) + 1 : (Math.ceil(h / 4) >> 1) + 2;
    const size = across * down;
    const sheet = kept !== null && kept.across === across && kept.down === down ? kept : { tile, across, down, r: new Float32Array(size), g: new Float32Array(size), b: new Float32Array(size), any: false, ink: 0 };
    if (sheet.any) {
        sheet.r.fill(0);
        sheet.g.fill(0);
        sheet.b.fill(0);
    }
    sheet.any = false;
    sheet.ink = 0;
    return sheet;
}
/** The sixteen cells of four by four in the order they are lit, as the light grows: `place` (down and across), and over what light each is. */
const ORDER = Int32Array.from([0, 10, 2, 8, 5, 15, 7, 13, 1, 11, 3, 9, 4, 14, 6, 12]);
/** The steps of light it is drawn in (of 255): few, so it is dots between two inks, as every glow here is. */
const STEP = 11;
const PART = 65536;
/** How much of a light added comes through what stands there, by how bright that is (of 255), in parts of 256. */
const REST = Int32Array.from({ length: 256 }, (_, n) => Math.round(256 * (1 - n / 255) ** 2));
const INKS = new Int32Array(32);
const inkOf = (r, g, b) => 0xff000000 | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r);
/**
 * The sheet laid as light added to what stands there, the less the brighter that is; never on a world (`kept`: a mark for every cell, or null), nor where something hides it (`hidden`: a sheet, and the mark `by` on it).
 * In whole numbers, four by four cells at a time, those lit first first: where there is little light only the few cells that take any are looked at.
 */
function layFaint(pixels, w, h, sheet, share, kept, hidden = null, by = 0) {
    if (!sheet.any || share <= 0)
        return;
    const { tile, across, r, g, b, ink: only } = sheet, cells = new Int32Array(pixels.buffer, pixels.byteOffset, pixels.length);
    const wide = Math.ceil(w / tile), by16 = (share * PART) / STEP, dim = STEP / 6 / share, small = 1 / tile;
    const top = Math.max(only & 255, (only >>> 8) & 255, (only >>> 16) & 255, 1);
    let hr = ((only & 255) / top) * STEP, hg = (((only >>> 8) & 255) / top) * STEP, hb = (((only >>> 16) & 255) / top) * STEP;
    if (only !== 0)
        for (let k = 0; k < 32; k += 1)
            INKS[k] = inkOf(hr * k, hg * k, hb * k);
    for (let ty = 0; ty * tile < h; ty += 1)
        for (let tx = 0; tx < wide; tx += 1) {
            const p = ty * across + tx, q = p + across;
            let lp = r[p], lp1 = r[p + 1], lq = r[q], lq1 = r[q + 1];
            if (only === 0) {
                lp = Math.max(lp, g[p], b[p]);
                lp1 = Math.max(lp1, g[p + 1], b[p + 1]);
                lq = Math.max(lq, g[q], b[q]);
                lq1 = Math.max(lq1, g[q + 1], b[q + 1]);
            }
            const all = lp + lp1 + lq + lq1;
            if (all < dim)
                continue;
            if (only === 0) {
                hr = ((r[p] + r[p + 1] + r[q] + r[q + 1]) / all) * STEP;
                hg = ((g[p] + g[p + 1] + g[q] + g[q + 1]) / all) * STEP;
                hb = ((b[p] + b[p + 1] + b[q] + b[q + 1]) / all) * STEP;
            }
            const down = (lq - lp) * by16 * small, side = (lp1 - lp) * by16 * small, turn = (lq1 - lq - lp1 + lp) * by16 * small * small, first = lp * by16 + (down + side) * 0.5 + turn * 0.25;
            const ir = (hr * 256) | 0, ig = (hg * 256) | 0, ib = (hb * 256) | 0;
            // (So many steps on black, each made once: for the whole sheet, where it is of one ink.)
            if (only === 0)
                for (let k = 1, end = Math.min(31, ((Math.max(lp, lp1, lq, lq1) * by16) >> 16) + 1); k <= end; k += 1)
                    INKS[k] = inkOf(hr * k, hg * k, hb * k);
            for (let y0 = 0; y0 < tile; y0 += 4)
                for (let x0 = 0; x0 < tile; x0 += 4) {
                    const left = tx * tile + x0, above = ty * tile + y0;
                    if (left >= w || above >= h)
                        continue;
                    // (How bright its first cell is, and by how much more each beside and under it; the brightest is at one of its corners.)
                    const base = (first + down * y0 + side * x0 + turn * (x0 * y0 + (x0 + y0) * 0.5)) | 0, over = (side + turn * (y0 + 0.5)) | 0, under = (down + turn * (x0 + 0.5)) | 0, both = turn | 0;
                    const right = base + over * 3, low = base + under * 3, far = right + under * 3 + both * 9;
                    const most = Math.max(base, right, low, far), whole = left + 4 <= w && above + 4 <= h, start = above * w + left;
                    for (let k = 0, from = 2048; k < 16 && from < most; k += 1, from += 4096) {
                        const x = ORDER[k] & 3, y = ORDER[k] >> 2, on = (base + over * x + (under + both * x) * y - from + 65535) >> 16;
                        if (on <= 0 || (!whole && (left + x >= w || above + y >= h)))
                            continue;
                        const at = start + y * w + x, was = cells[at];
                        if (hidden !== null && (hidden[at] & by) !== 0)
                            continue;
                        if ((was & 0xffffff) === 0) {
                            cells[at] = INKS[on > 31 ? 31 : on];
                            continue;
                        }
                        if (kept !== null && kept[at] === 1)
                            continue;
                        const wr = was & 255, wg = (was >>> 8) & 255, wb = (was >>> 16) & 255;
                        const through = on * REST[wr > wg ? (wr > wb ? wr : wb) : wg > wb ? wg : wb];
                        const nr = wr + ((ir * through) >> 16), ng = wg + ((ig * through) >> 16), nb = wb + ((ib * through) >> 16);
                        cells[at] = 0xff000000 | ((nb > 255 ? 255 : nb) << 16) | ((ng > 255 ? 255 : ng) << 8) | (nr > 255 ? 255 : nr);
                    }
                }
        }
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/**
 * The coarse grains, each a dot at its own fixed place: so many, strewn as the dust is thick (so its lanes are bare of them and they crowd toward the sun), so the smooth light under them can be faint and what one goes
 * through is matter. As many are drawn as the disc has room for: all once its reach is `room` cells wide.
 */
const GRAINS = { many: 6000, room: 230, light: 190 };
exports.RUNGS = 512;
const SOFTER = 5;
/** How much dust a system of so many years (in the book's steps of 42 million) has left: most is ground up and gone in its first few hundred million; what its belts still grind stays, a few hundredths. */
const dustLeft = (steps) => 1 / (1 + Math.max(0, steps) / 3) + 0.012;
exports.dustLeft = dustLeft;
const newDust = () => ({ system: null, gear: 0, much: 0, open: 1, far: 0, thin: new Float32Array(exports.RUNGS + 2), soft: Array.from({ length: SOFTER }, () => new Float32Array(exports.RUNGS + 2)), plane: new Float32Array((exports.RUNGS + 2) * 3), lean: 0, nx: 0, ny: 1, nz: 0, grains: new Float32Array(GRAINS.many * 4) });
exports.newDust = newDust;
/** How thick the dust lies at each distance from its sun (`gear`: how much wider than their rails its worlds' paths are drawn). */
function dustOf(dust, system, gear, left) {
    if (dust.system === system && Math.abs(dust.gear / gear - 1) < 1e-3 && Math.abs(dust.much / left - 1) < 0.02)
        return;
    if (dust.system !== system)
        dust.open = 1;
    Object.assign(dust, { system, gear, much: left });
    const { planets } = system;
    const planes = planets.map(planeOf);
    const sum = [0, 1, 2].map((c) => planes.reduce((q, one) => q + one[c], 0));
    const l = Math.hypot(sum[0], sum[1], sum[2]) || 1;
    [dust.nx, dust.ny, dust.nz] = [sum[0] / l, sum[1] / l, sum[2] / l];
    dust.lean = Math.max(...planes.map(([x, y, z]) => Math.hypot(x - dust.nx, y - dust.ny, z - dust.nz)));
    const last = planets[planets.length - 1];
    const edge = last.a * (1 + last.e) * 1.22;
    dust.far = edge * 1.25 * gear;
    // (The widest gap between two paths is where its belt grinds: `crowd/seed.ts` lays the belt itself there.)
    let [belt, wide] = [edge * 0.94, 0];
    for (let k = 0; k + 1 < planets.length; k += 1) {
        const [lo, hi] = [planets[k].a * (1 + planets[k].e), planets[k + 1].a * (1 - planets[k + 1].e)];
        if (hi - lo > wide)
            [wide, belt] = [hi - lo, (hi + lo) / 2];
    }
    for (let n = 0; n <= exports.RUNGS + 1; n += 1) {
        const r = Math.max(system.radius * 0.6, (n / exports.RUNGS) * edge * 1.25);
        // (A world pulls the dust about it into its own plane: the sheet is a little warped, and each world lies in it.)
        let out = planets.findIndex((one) => one.a > r);
        if (out < 0)
            out = planets.length - 1;
        const within = out > 0 && planets[out].a > r ? out - 1 : out;
        const by = within === out ? 0 : smooth(0, 1, Math.log(r / planets[within].a) / Math.log(planets[out].a / planets[within].a));
        for (let c = 0; c < 3; c += 1)
            dust.plane[n * 3 + c] = planes[within][c] + (planes[out][c] - planes[within][c]) * by;
        // (Close to the sun a grain is gone as smoke: there is a hole in the middle, with the sun alone in it.)
        let much = (r / planets[0].a) ** -0.9 * smooth(0.4, 0.62, r / planets[0].a);
        for (const one of planets) {
            // (A world sweeps a lane some widths of its own pull across, a great one a wide one: nearly bare, with a sharp edge; and what it throws out of it lies heaped along the outer side.)
            const lane = one.a * (0.045 + 0.1 * one.radius);
            const off = (r - one.a) / lane;
            much *= 1 - (0.93 + 0.06 * Math.min(1, one.radius * 1.5)) * (1 - smooth(0.75, 1.25, Math.abs(off)));
            much *= 1 + 0.9 * Math.exp(-(((off - 1.7) / 0.5) ** 2));
        }
        // (What the sun was born with goes in its first few hundred million years; a belt goes on grinding, and what it throws out stays the longer: an old sun has a thin ring left, and hardly more.)
        much *= left + (0.12 * left + 0.16 * Math.sqrt(left)) * 10 * Math.exp(-(((r - belt) / Math.max(0.2, wide * 0.2)) ** 2));
        dust.thin[n] = much * Math.max(0, Math.min(1, (edge * 1.12 - r) / (edge * 0.22)));
    }
    softened(dust);
    strewn(dust);
}
/** A grain's own numbers, the same for everybody: 0 to 1. */
const dealt = (n, salt) => {
    let h = Math.imul(n + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
/** Its grains put where its dust is: as many to a ring as there is of it there. */
function strewn(dust) {
    const { grains, far, plane } = dust;
    const upTo = new Float32Array(exports.RUNGS + 1);
    for (let n = 0; n < exports.RUNGS; n += 1)
        upTo[n + 1] = upTo[n] + dust.thin[n];
    const all = upTo[exports.RUNGS] || 1;
    for (let k = 0; k < GRAINS.many; k += 1) {
        const want = dealt(k, 1) * all;
        let lo = 0, hi = exports.RUNGS;
        while (hi - lo > 1) {
            const mid = (lo + hi) >> 1;
            if (upTo[mid] <= want)
                lo = mid;
            else
                hi = mid;
        }
        const r = ((lo + (want - upTo[lo]) / Math.max(1e-12, upTo[lo + 1] - upTo[lo])) / exports.RUNGS) * far;
        // (Two lines across the plane it lies in there.)
        const [nx, ny, nz] = [plane[lo * 3], plane[lo * 3 + 1], plane[lo * 3 + 2]], l = Math.hypot(nz, nx) || 1;
        const [ax, ay, az] = [nz / l, 0, -nx / l], [bx, by, bz] = [ny * az - nz * ay, nz * ax - nx * az, nx * ay - ny * ax];
        const turn = dealt(k, 2) * Math.PI * 2, u = r * Math.cos(turn), v = r * Math.sin(turn);
        const up = r * exports.HIGH * (dealt(k, 3) + dealt(k, 4) + dealt(k, 5) - 1.5) * 1.6;
        grains[k * 4] = ax * u + bx * v + nx * up;
        grains[k * 4 + 1] = ay * u + by * v + ny * up;
        grains[k * 4 + 2] = az * u + bz * v + nz * up;
        grains[k * 4 + 3] = 0.25 + 0.75 * dealt(k, 6) ** 3;
    }
}
/** Its grains laid on what is behind them (never on a world: `kept`, a mark for every cell): lit by their sun, more by the light they throw on forward. (sx, sy, sz): the sun from the camera. */
function dustGrains(pixels, w, h, dust, camera, sx, sy, sz, ink, share, kept) {
    if (dust.system === null || share <= 0)
        return;
    const { grains, far } = dust;
    const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
    const away = Math.hypot(sx, sy, sz), wide = (far * focal) / Math.max(far * 0.5, away);
    // (By how much of it is left too: an old sun has few.)
    const many = GRAINS.many * Math.min(1, (wide / GRAINS.room) ** 2) * Math.min(1, 0.25 + dust.much);
    const ir = ink & 255, ig = (ink >>> 8) & 255, ib = (ink >>> 16) & 255, least = far * 1e-4;
    for (let k = 0, i = 0; k < many; k += 1, i += 4) {
        const gx = grains[i], gy = grains[i + 1], gz = grains[i + 2];
        const x = sx + gx, y = sy + gy, z = sz + gz;
        const depth = x * fx + y * fy + z * fz;
        if (depth < least)
            continue;
        const by = focal / depth;
        const px = (w / 2 + (x * rx + y * ry + z * rz) * by) | 0;
        if (px <= 0 || px >= w)
            continue;
        const py = (h / 2 - (x * ux + y * uy + z * uz) * by) | 0;
        if (py <= 0 || py >= h)
            continue;
        const at = py * w + px, was = pixels[at];
        if (kept !== null && kept[at] === 1)
            continue;
        const r = Math.sqrt(gx * gx + gy * gy + gz * gz), d = Math.sqrt(x * x + y * y + z * z);
        const on = (gx * x + gy * y + gz * z) / (r * d);
        // (The last few come in one by one, each of them slowly.)
        const light = GRAINS.light * share * grains[i + 3] * Math.min(1, (many - k) * 0.01) * Math.min(1, 0.35 + 0.3 * (far * 0.25) / r) * (0.7 + 0.5 * Math.max(0, on) ** 3);
        const most = Math.max(was & 255, (was >>> 8) & 255, (was >>> 16) & 255), rest = (light * (1 - most / 255)) / 255;
        pixels[at] = (0xff000000 | (Math.min(255, ((was >>> 16) & 255) + ib * rest) << 16) | (Math.min(255, ((was >>> 8) & 255) + ig * rest) << 8) | Math.min(255, (was & 255) + ir * rest)) >>> 0;
    }
}
/** The softer tables: each a mean over so many rungs, twice as many as the last. */
function softened(dust) {
    const last = exports.RUNGS + 1;
    for (let k = 0; k < SOFTER; k += 1) {
        const from = k === 0 ? dust.thin : dust.soft[k - 1], to = dust.soft[k], wide = 1 << k;
        for (let n = 0; n <= last; n += 1)
            to[n] = (from[Math.max(0, n - wide)] + 2 * from[n] + from[Math.min(last, n + wide)]) / 4;
    }
}
/** How high it lies, as a share of how far out; how strongly its grains throw light on forward. */
exports.HIGH = 0.036;
const ON = 0.7;
/** How much a grain throws this way, by the angle (its cosine) between the line of sight and the line from the sun to it: from straight on to straight back, in so many steps for each half. */
const PHASES = 512;
const PHASE = Float32Array.from({ length: PHASES * 2 + 2 }, (_, n) => 0.45 + (1 - ON * ON) / (1 + ON * ON + 2 * ON * ((n + 0.5) / PHASES - 1)) ** 1.5);
/** So many places on a stretch of a line of sight: one for so much of an angle seen from the sun, and `out` for the whole way from it to the disc's edge (or straight out, where that angle is none, a few places stepped over a lane, and it had a seam), `least` for how high the dust lies, `most` where it runs long. (By a set few, the lanes' sharp edges came out inside as a row of scallops: from inside they are read softer too, `within`.) */
const ROUNDS = { angle: 0.08, out: 26, least: 4, most: 30, within: 3 };
/** So many heights over its plane the sheet is done. */
const DEEP = 2.6;
/** A line is a steep one whose slant (squared) is so many times the sheet's own; one lower is read at so many times as many places. */
const STEEP = 16;
const LOW = 2;
/** From so far out (in its own reach) its lanes are read at every fourth cell; nearer, and inside it, all is smooth: every eighth. */
exports.FINE = 1.1;
/** So many steps of light are the brightest dust in view; and so many times at the most the eye opens to it. */
const PLAIN = { out: 3.2, within: 3.2 };
/** How much brighter the thickest is than by that, from outside. */
const THICK = 1.4;
/** (In the dust itself an eye never opens so far: its sun is always near.) */
const DARK = { out: 60, within: 20 };
/** The faintest light an eye sees, in those steps: under it the sky is black. Within there is a little dust whichever way one looks, and it was a brown haze over everything in place of a band. */
const LEAST = { out: 0, within: 0.85 };
/** Four corners whose light is this near alike (in steps of the eye's) have nothing between them. */
const ALIKE = 0.22;
/** For a check: what the last picture's dust was worked from. */
exports.DUST_TOLD = { open: 1, asked: 0, away: 0, far: 0, first: 0, high: 0, gear: 0, much: 0, sum: 0, fine: false };
/**
 * The dust added to the sheet. (sx, sy, sz): its sun from the camera, in the camera's own numbers. `much`: how much there is (a young system's, 1; an old one's, a third). `ink`: its sun's.
 */
function dustInto(fine, coarse, dust, system, gear, camera, w, h, sx, sy, sz, much, ink) {
    exports.DUST_TOLD.asked += 1;
    if (much <= 0 || system.planets.length === 0)
        return;
    dustOf(dust, system, gear, much);
    const { far, nx, ny, nz, plane } = dust;
    const away2 = sx * sx + sy * sy + sz * sz;
    const away = Math.sqrt(away2);
    if (away > far * 60)
        return;
    const sheet = away > far * exports.FINE ? fine : coarse;
    const { tile, across, down, r: red } = sheet;
    // (Of its tables the one as soft as a tile is wide where a line of sight meets the dust; on a line that comes in low a tile covers so much more of the plane. Going over evenly from each to the next. Chosen for all lines
    // alike, as if one looked straight down, the lanes on the near rim were narrower than a tile: a row of dark beads.)
    const tables = [dust.thin, ...dust.soft], least = ROUNDS.within * (1 - smooth(0.7, 1.4, away / far)), foot = (tile / camera.focal) * (exports.RUNGS / far);
    const wideFoot = 2 ** least;
    sheet.any = true;
    sheet.ink = ink;
    const first = system.planets[0].a * gear;
    // (An eye grows used to the light where it is: far out from the sun the thin light there is as plain as the thick light near it.)
    const eye = 26 * dust.open * first * (Math.max(first, Math.min(far, away)) / first) ** 2.4;
    const high = -(sx * nx + sy * ny + sz * nz); // (the camera over the plane)
    const bright = (24 * Math.max(ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255)) / 255;
    const far2 = far * far, up1 = 1 / exports.HIGH, rungs = exports.RUNGS / far, core = (system.radius * 1.5) ** 2, edge2 = (DEEP * exports.HIGH + dust.lean) ** 2, own2 = (DEEP * exports.HIGH * 1.1) ** 2;
    const alike = ALIKE * bright, outside = smooth(0.6, 1.5, away / far), faintest = LEAST.within + (LEAST.out - LEAST.within) * outside;
    // (Of every four by two corners the first is worked out, then those in the midst of four, but where the four are alike; the others are the mean of the ones beside them, more of the two that are more alike: along a lane, not
    // across it; but where those two ways say different things, a narrow lane goes by, and it is worked out too, or the lane was a row of beads. All in one piece, no function called for a line or a place on it: that was a third of what it cost.)
    let told = 0, most = 0;
    for (let pass = 0; pass < 3; pass += 1)
        for (let ty = pass & 1; ty < down; ty += pass === 2 ? 1 : 2) {
            const upward = (h / 2 - ty * tile) / camera.focal, vx = camera.fx + camera.ux * upward, vy = camera.fy + camera.uy * upward, vz = camera.fz + camera.uz * upward;
            for (let tx = pass === 2 ? 1 - (ty & 1) : pass; tx < across; tx += 2) {
                const n = ty * across + tx;
                if (pass === 1 && tx + 1 < across && ty + 1 < down) {
                    const p = red[n - across - 1], q = red[n - across + 1], u = red[n + across - 1], v = red[n + across + 1];
                    if (Math.max(p, q, u, v) - Math.min(p, q, u, v) < alike) {
                        red[n] = (p + q + u + v) / 4;
                        continue;
                    }
                }
                if (pass === 2) {
                    const left = red[tx > 0 ? n - 1 : n + 1], right = red[tx + 1 < across ? n + 1 : n - 1], up = red[ty > 0 ? n - across : n + across], low = red[ty + 1 < down ? n + across : n - across];
                    if (Math.abs(left + right - up - low) < alike * 2) {
                        const side = (left - right) ** 2 + 1e-6, tall = (up - low) ** 2 + 1e-6;
                        red[n] = ((left + right) * tall + (up + low) * side) / (2 * (side + tall));
                        continue;
                    }
                }
                const right = (tx * tile - w / 2) / camera.focal;
                const l = 1 / Math.sqrt(1 + upward * upward + right * right);
                const dx = (vx + camera.rx * right) * l, dy = (vy + camera.ry * right) * l, dz = (vz + camera.rz * right) * l;
                const near = dx * sx + dy * sy + dz * sz;
                const b2 = Math.max(1e-6, away2 - near * near);
                if (b2 > far2 || (near < 0 && away2 > far2))
                    continue;
                const tilt = dx * nx + dy * ny + dz * nz;
                // Where the line lies in the sheet, solved: its height over the plane is under DEEP heights where (high + t tilt)^2 < edge2 (t^2 - 2 t near + away2). Between the two places, when it goes
                // through steeply; before the first and after the second, when it runs along. (Places strewn over the whole line missed the thin sheet, and drew round rings about the sun.)
                const b = Math.sqrt(b2 + core);
                const out = Math.sqrt(far2 - b2);
                const begin = Math.max(0, near - out), end = near + out;
                if (end <= begin)
                    continue;
                const qa = tilt * tilt - edge2, qb = high * tilt + edge2 * near, qc = high * high - edge2 * away2;
                const root2 = qb * qb - qa * qc;
                // (Its one stretch or two in the sheet, how far off it meets the dust, and how steeply.)
                let t0 = begin, t1 = end, t2 = 0, t3 = 0, places = ROUNDS.least, meets = near, slant = 1;
                if (root2 <= 0) {
                    // (Wholly within the sheet: in two halves, as one that leaves it for a while is, or there was a step between the two.)
                    if (qa >= 0)
                        continue;
                    t1 = t2 = Math.max(begin, Math.min(end, near));
                    t3 = end;
                }
                else {
                    const root = Math.sqrt(root2), steep = tilt * tilt > edge2 * STEEP;
                    let one = (-qb - root) / qa, two = (-qb + root) / qa;
                    if (steep) {
                        // (It goes through steeply (a low one, matched so, missed the dust altogether: a row of dark beads along the band): where, by the middle plane first, then by the plane the dust has at that place, and so round again: closely.)
                        let last = -9;
                        for (let n = 0; n < 3; n += 1) {
                            const mid = Math.max(begin, Math.min(end, (one + two) / 2));
                            const m = Math.min(exports.RUNGS, (Math.sqrt(away2 - 2 * mid * near + mid * mid) * rungs) | 0) * 3;
                            // (All but the same place as before: the same answer.)
                            if (Math.abs(m - last) <= 3)
                                break;
                            last = m;
                            const lx = plane[m], ly = plane[m + 1], lz = plane[m + 2];
                            const tilt2 = dx * lx + dy * ly + dz * lz, high2 = -(sx * lx + sy * ly + sz * lz);
                            const a2 = tilt2 * tilt2 - own2, b3 = high2 * tilt2 + own2 * near, c2 = high2 * high2 - own2 * away2;
                            const under = b3 * b3 - a2 * c2;
                            if (a2 > 0 && under > 0) {
                                const by = Math.sqrt(under);
                                one = (-b3 - by) / a2;
                                two = (-b3 + by) / a2;
                            }
                        }
                    }
                    else
                        places *= LOW;
                    // (One of the two is on the line's other half, behind the sun's side of it: then there is one stretch only.)
                    if (qa > 0) {
                        t0 = Math.max(begin, one);
                        t1 = Math.min(end, two);
                        meets = (one + two) / 2;
                        slant = Math.max(0.04, Math.abs(tilt));
                    }
                    else {
                        t1 = Math.min(end, two);
                        t2 = Math.max(begin, one);
                        t3 = end;
                    }
                }
                const covers = (meets * foot) / slant, level = covers <= wideFoot ? least : Math.min(SOFTER, Math.log2(covers)), low = Math.min(SOFTER - 1, Math.floor(level));
                const thin = tables[low], soft = tables[low + 1], over2 = level - low;
                let light = 0;
                for (let half = 0; half < 2; half += 1) {
                    if (half === 1) {
                        t0 = t2;
                        t1 = t3;
                    }
                    if (t1 <= t0)
                        continue;
                    // The light of a stretch of the line: evenly by the angle seen from the sun, where its light is evenly strewn. (By the tangents of the angles, each from the last one's: one such function for a stretch, none for a place.)
                    const from = (t0 - near) / b, upTo = (t1 - near) / b;
                    // (Small angles by the first few of their series: to a ten-thousandth the same.)
                    const one = 1 + from * upTo, slope = (upTo - from) / one, slope2 = slope * slope;
                    const turned = one > 0 && slope2 < 0.09 ? slope * (1 - slope2 * (1 / 3 - slope2 * 0.2)) : Math.atan2(upTo - from, one);
                    const many = Math.max(places, Math.min(ROUNDS.most, Math.ceil(turned / ROUNDS.angle + ((b * Math.abs(Math.sqrt(upTo * upTo + 1) - Math.sqrt(from * from + 1))) / far) * ROUNDS.out)));
                    const step = turned / many, step2 = (step * step) / 4, turn2 = (step / 2) * (1 + step2 * (1 / 3 + step2 * (2 / 15))), turn = (2 * turn2) / (1 - turn2 * turn2);
                    let tan = (from + turn2) / (1 - from * turn2), sum = 0;
                    for (let k = 0; k < many; k += 1) {
                        // (The light one place sends this way: how thick, how near its sun, how forward.)
                        const t = near + b * tan, wider = 1 + tan * tan;
                        tan = (tan + turn) / (1 - tan * turn);
                        const px = dx * t - sx, py = dy * t - sy, pz = dz * t - sz;
                        const r2 = px * px + py * py + pz * pz + 1e-9;
                        if (r2 >= far2)
                            continue;
                        const r = Math.sqrt(r2), per = 1 / r, at = r * rungs, n = at | 0, m = n * 3;
                        const up = (px * plane[m] + py * plane[m + 1] + pz * plane[m + 2]) * per * up1, over = up * up;
                        if (over > 8)
                            continue;
                        const turnedOn = PHASE[(((t - near) * per + 1) * PHASES) | 0];
                        // (Close enough to a bell, and no exponential: (1 - x/8)^8.)
                        let bell = 1 - over / 8;
                        bell *= bell;
                        bell *= bell;
                        bell *= bell;
                        const sharp = thin[n] + (thin[n + 1] - thin[n]) * (at - n), smoothed = soft[n] + (soft[n + 1] - soft[n]) * (at - n);
                        sum += (sharp + (smoothed - sharp) * over2) * bell * turnedOn * per * per * wider;
                    }
                    light += sum * step * b;
                }
                if (light <= 0)
                    continue;
                // (An eye tells shares of light, not amounts: ten times as much is a step more.)
                const lit = Math.log(1 + light * eye);
                if (lit > most)
                    most = lit;
                if (lit <= faintest)
                    continue;
                told += lit - faintest;
                // (From outside the thick of it toward its sun stands out from the thin: by its logarithm alone the lanes were flat bands of one brown.)
                red[n] = (lit - faintest) * bright * (1 + outside * (THICK * Math.min(1, lit / PLAIN.out) ** 0.8 - 1));
            }
        }
    // (In the dark between the lanes the eye opens to what little there is; not farther than an eye can. By the light that comes, not by what is seen of it: or once all was under the faintest it stayed shut.)
    if (most > 0) {
        const plain = PLAIN.within + (PLAIN.out - PLAIN.within) * outside, dark = DARK.within * (DARK.out / DARK.within) ** outside;
        const wanted = Math.max(1, Math.min(dark, (dust.open * (Math.exp(plain) - 1)) / Math.max(1e-6, Math.exp(most) - 1)));
        dust.open *= Math.exp(Math.max(-0.05, Math.min(0.05, Math.log(wanted / dust.open))));
    }
    Object.assign(exports.DUST_TOLD, { open: dust.open, away, far, first, high, gear, much, sum: told, fine: sheet === fine });
}
/** The line of sight nearest to one that runs along the plane the dust about a world lies in, a little over it, on the side one is on. One straight down on it: as it is. */
function levelOf(system, planet, [x, y, z]) {
    const p = system.planets[planet];
    if (p === undefined)
        return [x, y, z];
    const [nx, ny, nz] = planeOf(p);
    const up = x * nx + y * ny + z * nz;
    const flat = Math.sqrt(Math.max(0, 1 - up * up));
    if (flat < 0.03)
        return [x, y, z];
    const side = (up < 0 ? -1 : 1) * Math.sin(OVER), by = Math.cos(OVER) / flat;
    return [(x - nx * up) * by + nx * side, (y - ny * up) * by + ny * side, (z - nz * up) * by + nz * side];
}
/** The line straight up from the plane a world goes round in. */
function planeOf(p) {
    const [x, y, z] = [p.py * p.qz - p.pz * p.qy, p.pz * p.qx - p.px * p.qz, p.px * p.qy - p.py * p.qx];
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
}
const OVER = 0.09;
