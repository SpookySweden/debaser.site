"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dustSpecks = dustSpecks;
/**
 * THE NEAR WAYS, 3: FROM INSIDE THE DUST IS GRAINS. So many fixed ways round the sky, each with its own turn at being lit: as many are lit each way as there is light there, so it is thick toward the sun and thins out to single ones;
 * what is left of the even light under them is a part. (An even light behind a world was a plain pale beam.) Pure: no clock, no chance.
 */
const band_make_1 = require("./band-make");
const sky_band_1 = require("./sky-band");
const system_dust_1 = require("./system-dust");
const SPECKS = 150000;
/** So many dealt a picture, till all are there. */
const A_PICTURE = 6000;
/** The light (of 255) at which every one is lit; and how much of the even light is left under them. */
const FULL = 48;
const EVEN = 0.33;
const specks = { next: 0, filling: null, all: null };
function specksReady(all) {
    if (specks.all !== null)
        return specks.all;
    const filling = (specks.filling ?? (specks.filling = Array.from({ length: 6 * band_make_1.BINS * band_make_1.BINS }, () => [])));
    for (let end = all ? SPECKS : Math.min(SPECKS, specks.next + A_PICTURE); specks.next < end; specks.next += 1) {
        const k = specks.next, y = 2 * (0, sky_band_1.dealt)(k, 11) - 1, turn = (0, sky_band_1.dealt)(k, 12) * Math.PI * 2, flat = Math.sqrt(1 - y * y), x = flat * Math.cos(turn), z = flat * Math.sin(turn);
        const ax = Math.abs(x), ay = Math.abs(y), az = Math.abs(z), face = ax >= ay && ax >= az ? (x > 0 ? 0 : 1) : ay >= az ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5;
        const [u, v] = face < 2 ? [z / ax, y / ax] : face < 4 ? [x / ay, z / ay] : [x / az, y / az];
        filling[(face * band_make_1.BINS + Math.min(band_make_1.BINS - 1, (((v + 1) / 2) * band_make_1.BINS) | 0)) * band_make_1.BINS + Math.min(band_make_1.BINS - 1, (((u + 1) / 2) * band_make_1.BINS) | 0)].push(x, y, z, 70 + 150 * (0, sky_band_1.dealt)(k, 14) ** 3, (0, sky_band_1.dealt)(k, 13), 0);
    }
    if (specks.next >= SPECKS)
        Object.assign(specks, { all: { grains: filling.map((one) => Float32Array.from(one)) }, filling: null });
    return specks.all;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The dust's light on the sheet turned into its grains, by how far inside it one is (`away`: from its sun). To be laid before the sheet is: its even light is less by then. */
function dustSpecks(pixels, w, h, sheet, dust, camera, away, share, still, ink, kept) {
    const inside = dust.far <= 0 ? 0 : 1 - smooth(0.6, system_dust_1.FINE, away / dust.far);
    if (inside <= 0 || share <= 0 || !sheet.any)
        return;
    const ready = specksReady(still);
    if (ready === null)
        return;
    const { across, tile, r, g, b } = sheet, { many, cells, told } = (0, sky_band_1.fallenOf)(ready, w, h, camera);
    const top = Math.max(ink & 255, (ink >>> 8) & 255, (ink >>> 16) & 255, 1), ir = (ink & 255) / top, ig = ((ink >>> 8) & 255) / top, ib = ((ink >>> 16) & 255) / top;
    for (let k = 0, i = 0; k < many; k += 1, i += 3) {
        const at = cells[k], x = at % w, y = (at - x) / w, tu = (x + 0.5) / tile, tv = (y + 0.5) / tile, p = (tv | 0) * across + (tu | 0), du = tu - (tu | 0), dv = tv - (tv | 0), q = p + across;
        const much = ((r[p] * (1 - du) + r[p + 1] * du) * (1 - dv) + (r[q] * (1 - du) + r[q + 1] * du) * dv);
        // (Each comes up from nothing as the light on it grows.)
        const up = (much / FULL - told[i + 1]) * 8;
        if (up <= 0 || (kept !== null && kept[at] === 1))
            continue;
        const light = told[i] * inside * share * (up < 1 ? up : 1), was = pixels[at];
        pixels[at] = (0xff000000 | (Math.max((was >>> 16) & 255, ib * light) << 16) | (Math.max((was >>> 8) & 255, ig * light) << 8) | Math.max(was & 255, ir * light)) >>> 0;
    }
    const left = 1 - (1 - EVEN) * inside;
    for (let n = 0; n < r.length; n += 1) {
        r[n] *= left;
        g[n] *= left;
        b[n] *= left;
    }
}
