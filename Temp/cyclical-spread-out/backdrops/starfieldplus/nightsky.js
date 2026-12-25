"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SMALL = exports.FIELD = exports.HOURS = void 0;
exports.skyHour = skyHour;
exports.drawGlow = drawGlow;
exports.fillGlow = fillGlow;
exports.laySky = laySky;
exports.fieldSteps = fieldSteps;
exports.drawField = drawField;
exports.drawSmall = drawSmall;
/**
 * NIGHT SKY, THE PLACE'S OWN SKY (Luke, 2026-12-22: "it should look more like a night sky by the time we get that close, with some
 * exceptions for nebulas"): what comes up as everything far draws away (`./faraway.ts`).
 *
 * - THE FAR GALAXIES (`drawSmall`): in all the sky at most four with a shape, a faint soft smudge up to six cells long, the map's nearest; every other one faint cell. Never one you can make out
 *   the arms of (Luke, 2026-12-22, at a planet: "the outer universe shouldnt be so visible or look so close"), at any hour; only where
 *   the galaxy's own suns and dust do not stand in front of them, so there are few along its disc and many over it, at its rim, in a small galaxy.
 * - HOW DARK IT IS (`skyHour`), by the universe's own hour: a glow all over before the sky clears, black through the long middle, a faint ember
 *   warmth everywhere as the universe draws in, and black again once it stands still.
 *
 * Seeded and pure: no clock of its own (the hour is handed to it). The site's own dots and dyes; nothing is loaded, traced or copied.
 */
const slices_1 = require("../shared/slices");
const in_view_1 = require("./in-view");
const engine_1 = require("../engine");
const cosmology_1 = require("../cyclical/cosmology");
const universe_1 = require("./universe");
const on_page_1 = require("./on-page");
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
};
/** Shares of a cycle: the sky has cleared by here; the first suns; every galaxy lit. The numbers of how dark it is are all here. */
exports.HOURS = { cleared: 0.09, suns: 0.25, lit: 0.38, cooling: 0.78, still: 0.85, warm: 0.2, first: 0.5 };
/** The sky at this share of a cycle (none given: the long middle). */
function skyHour(hour) {
    if (hour === undefined)
        return { glow: 0, first: false, galaxies: 1, grow: 1, young: 0 };
    const at = Math.min(hour, exports.HOURS.still);
    const first = at < exports.HOURS.cleared;
    // (How far it has drawn in from its widest, 0 to 1, whole when it stands still.)
    const drawnIn = at < cosmology_1.WIDTH.turn ? 0 : Math.max(0, Math.min(1, (cosmology_1.WIDTH.widest / Math.max(1, (0, cosmology_1.widthAt)(at - 1e-9)) - 1) / (cosmology_1.WIDTH.widest - 1)));
    return {
        glow: first ? exports.HOURS.first * (1 - smooth(0.02, exports.HOURS.cleared, at)) : exports.HOURS.warm * drawnIn * (1 - smooth(exports.HOURS.cooling, exports.HOURS.still, at)),
        first,
        // (None left by the time all is drawn in: nor for one who stays on in an old galaxy when the next universe begins, whose hour is past the end.)
        galaxies: smooth(exports.HOURS.suns, exports.HOURS.lit, at) * (1 - smooth(0.5, 1, drawnIn)),
        grow: 1 + 0.25 * drawnIn,
        young: 1 - smooth(exports.HOURS.suns, 0.5, at),
    };
}
/** The brighter of two inks in each of red, green and blue. */
const brighter = (a, b) => (0xff000000 | Math.max(a & 0xff0000, b & 0xff0000) | Math.max(a & 0xff00, b & 0xff00) | Math.max(a & 0xff, b & 0xff)) >>> 0;
/** The empty sky's own light, put on every empty cell in the site's dots between two of its steps. `ink` at `glow` over `ground`.
 * `through`: it shines through what is faint too, so that no grain is a dark speck on it. A hole's own black (no brighter than `ground`, two
 * more of it beside, above or below) stays black. */
function drawGlow(pixels, w, h, ground, ink, glow, through = false) {
    if (glow <= 0.004)
        return;
    const STEP = 0.03;
    const level = glow / STEP;
    const low = (0, engine_1.mix)(ground, ink, Math.floor(level) * STEP);
    const high = (0, engine_1.mix)(ground, ink, (Math.floor(level) + 1) * STEP);
    const part = level - Math.floor(level);
    const [red, green, blue] = [ground & 0xff, ground & 0xff00, ground & 0xff0000];
    const solid = ground >>> 24 === 255;
    const dark = (c) => solid && c !== 0 && (c & 0xff) <= red && (c & 0xff00) <= green && (c & 0xff0000) <= blue;
    const black = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : dark(pixels[y * w + x]) ? 1 : 0);
    for (let y = 0; y < h; y += 1) {
        const row = y * w;
        for (let x = 0; x < w; x += 1) {
            const was = pixels[row + x];
            if (was !== 0 && (!through || (dark(was) && black(x - 1, y) + black(x + 1, y) + black(x, y - 1) + black(x, y + 1) >= 2)))
                continue;
            const light = BAYER[(x & 3) + ((y & 3) << 2)] < part ? high : low;
            pixels[row + x] = was === 0 ? light : brighter(was, light);
        }
    }
}
/** `drawGlow` over a sky with nothing in it yet (its dots come again every four cells, both ways). */
function fillGlow(sky, w, h, ground, ink, glow) {
    const rows = Math.min(4, h);
    sky.fill(0, 0, rows * w);
    drawGlow(sky, w, rows, ground, ink, glow);
    for (let y = 4; y < h; y += 1)
        sky.copyWithin(y * w, (y & 3) * w, ((y & 3) + 1) * w);
}
/** A whole sky's light (`sky`, a cell each) laid behind all that is drawn, and through what is faint, as `drawGlow` does with one ink. */
function laySky(pixels, sky, w, h, ground) {
    if (blacks.length !== pixels.length)
        blacks = new Uint8Array(pixels.length);
    // (In whole numbers a loop can hold.)
    const on = new Int32Array(pixels.buffer, pixels.byteOffset, pixels.length);
    const from = new Int32Array(sky.buffer, sky.byteOffset, sky.length);
    const [red, green, blue] = [ground & 0xff, ground & 0xff00, ground & 0xff0000];
    // (A hole's own black stays: judged before any of it is laid. `brighter` than the ground in nothing, on a ground that is solid.)
    const solid = ground >>> 24 === 255;
    for (let i = 0; i < on.length; i += 1) {
        const c = on[i];
        blacks[i] = c !== 0 && solid && (c & 0xff) <= red && (c & 0xff00) <= green && (c & 0xff0000) <= blue ? 1 : 0;
    }
    for (let y = 0, i = 0; y < h; y += 1)
        for (let x = 0; x < w; x += 1, i += 1) {
            const light = from[i];
            if (light === 0)
                continue;
            const was = on[i];
            if (was === 0) {
                on[i] = light;
                continue;
            }
            if (blacks[i] === 1 && (x > 0 ? blacks[i - 1] : 0) + (x < w - 1 ? blacks[i + 1] : 0) + (y > 0 ? blacks[i - w] : 0) + (y < h - 1 ? blacks[i + w] : 0) >= 2)
                continue;
            on[i] = 0xff000000 | Math.max(was & 0xff0000, light & 0xff0000) | Math.max(was & 0xff00, light & 0xff00) | Math.max(was & 0xff, light & 0xff);
        }
}
let blacks = new Uint8Array(0);
/**
 * AUTO's step (`cyclical/auto-near.ts`), the faint field's: the first `keep` of a list dealt in no order, so what goes is
 * thinned evenly all over and the loop is that much shorter. The last few of those kept are part faded, so a list growing or shrinking
 * comes and goes softly. All kept: 1. (The far galaxies are never thinned: few as they are, three in four of them gone saved 0.1 to 0.2 ms.)
 */
const keptOf = (n, keep = 1) => Math.ceil(n * Math.max(0, Math.min(1, keep)));
const edgeOf = (k, kept, n) => (kept >= n ? 1 : Math.min(1, (kept - k) / (0.04 * n)));
/* ------------------------------------------------------------------ the faint field */
/** The very many stars too faint to know one by one: single cells, thick where the galaxy is, hardly any out of it. */
exports.FIELD = { count: 30000, light: 0.66 };
let field = null;
const fieldOf = (seed) => (field?.seed === seed ? field : (0, slices_1.allOf)(dealField(seed)));
/** The faint field of galaxy `seed`, and the small far galaxies, ahead of their first picture (NO HITCH). */
function* fieldSteps(seed) {
    if (field?.seed !== seed)
        yield* dealField(seed);
    if (field !== null)
        yield* (0, in_view_1.waySteps)(field.way, exports.FIELD.count);
    smallOf(seed);
}
function* dealField(seed) {
    const random = (0, universe_1.seeded)((seed ^ 0x1f83d9ab) >>> 0);
    const n = exports.FIELD.count;
    const made = { seed, way: new Float32Array(n * 3), rank: new Float32Array(n), bright: new Float32Array(n), heat: new Float32Array(n), behind: new Float32Array(n), asked: new Float64Array(n) };
    for (let k = 0; k < n; k += 1) {
        if (k % 4000 === 3999)
            yield;
        const y = random() * 2 - 1;
        const turn = random() * Math.PI * 2;
        const r = Math.sqrt(1 - y * y);
        made.way[k * 3] = r * Math.cos(turn);
        made.way[k * 3 + 1] = y;
        made.way[k * 3 + 2] = r * Math.sin(turn);
        made.rank[k] = random();
        // (Each step fainter there are more of them.)
        made.bright[k] = 0.22 + 0.78 * random() ** 3;
        made.heat[k] = random();
    }
    field = made;
    return made;
}
/** `sky`: a number that changes whenever `through` would answer differently (while you stand still it does not, and each star keeps its answer).
 * `through`: how much of the galaxy lies that way (0 to 1); `inkOf`: a star's ink by its own number. On empty cells only. */
function drawField(pixels, w, h, camera, look) {
    if (look.share <= 0)
        return;
    const stars = fieldOf(look.seed);
    const { fx, fy, fz, rx, ry, rz, ux, uy, uz, focal } = camera;
    const { way, rank, behind, asked } = stars;
    // (Nothing nearer the edge of sight than the screen's corner: most are turned away with one sum.)
    const corner = focal / Math.sqrt(focal * focal + (w * w + h * h) / 4) - 1e-3;
    const kept = keptOf(exports.FIELD.count, look.keep);
    const ways = (0, in_view_1.waysOf)(way, exports.FIELD.count);
    (0, in_view_1.seenWays)(ways, exports.FIELD.count, fx, fy, fz, corner, 0, 0, 0, 2);
    for (let word = 0; word << 5 < kept; word += 1)
        for (let bits = ways.seen[word]; bits !== 0; bits &= bits - 1) {
            const k = (word << 5) + 31 - Math.clz32(bits & -bits);
            if (k >= kept)
                break;
            const x = way[k * 3];
            const y = way[k * 3 + 1];
            const z = way[k * 3 + 2];
            const depth = x * fx + y * fy + z * fz;
            if (depth < corner || rank[k] >= look.share)
                continue;
            const sx = Math.floor(w / 2 + ((x * rx + y * ry + z * rz) / depth) * focal);
            if (sx < 0 || sx >= w)
                continue;
            const sy = Math.floor(h / 2 - ((x * ux + y * uy + z * uz) / depth) * focal);
            if (sy < 0 || sy >= h || pixels[sy * w + sx] !== 0)
                continue;
            if (asked[k] !== look.sky) {
                behind[k] = look.through(x, y, z);
                asked[k] = look.sky;
            }
            const lit = smooth(0, 0.1, (0.05 + 0.95 * behind[k]) * look.share - rank[k]) * edgeOf(k, kept, exports.FIELD.count);
            if (lit > 0)
                pixels[sy * w + sx] = (0, on_page_1.overPage)(look.black, look.inkOf(stars.heat[k]), exports.FIELD.light * stars.bright[k] * lit);
        }
}
/* ------------------------------------------------------------------ the far galaxies */
exports.SMALL = {
    /** How many are painted in all round, behind the map's own. */
    count: 3400,
    /** The half length of one near enough to have a shape, the least and the most, in cells (the map's nearest few alone: `nightmap.ts` `shapes`). Every other is one cell. */
    least: 1.2,
    cells: 3,
    /** How bright the brightest is at its middle, and how bright a single one: a faint star's light. */
    light: 0.5,
    dot: 0.34,
};
let small = null;
function smallOf(seed) {
    if (small?.seed === seed)
        return small.list;
    const random = (0, universe_1.seeded)((seed ^ 0x3c6ef372) >>> 0);
    const list = Array.from({ length: exports.SMALL.count }, () => {
        const y = random() * 2 - 1;
        const turn = random() * Math.PI * 2;
        const r = Math.sqrt(1 - y * y);
        return { x: r * Math.cos(turn), y, z: r * Math.sin(turn), rank: random(), ink: random() };
    });
    small = { seed, list };
    return list;
}
/** Draws them on the empty cells, the map's own first; says how many. */
function drawSmall(pixels, w, h, camera, look) {
    let drawn = 0;
    const { focal } = camera;
    /** Where one is on the screen: its cell's number (-1: off it, or behind), and its middle in `at`. */
    const at = { x: 0, y: 0 };
    const cellOf = (g) => {
        const depth = g.x * camera.fx + g.y * camera.fy + g.z * camera.fz;
        if (depth < 0.2)
            return -1;
        at.x = w / 2 + ((g.x * camera.rx + g.y * camera.ry + g.z * camera.rz) / depth) * focal;
        at.y = h / 2 - ((g.x * camera.ux + g.y * camera.uy + g.z * camera.uz) / depth) * focal;
        return at.x < 0 || at.x >= w || at.y < 0 || at.y >= h ? -1 : Math.floor(at.y) * w + Math.floor(at.x);
    };
    for (const g of look.real ?? []) {
        const cell = cellOf(g);
        if (cell < 0)
            continue;
        const lit = g.lit * (look.shown ?? 1) * smooth(0, 0.5, 1 - Math.min(1, look.before(g.x, g.y, g.z)));
        if (lit <= 0.02)
            continue;
        drawn += 1;
        if (g.shape > 0) {
            const long = Math.min(exports.SMALL.cells, (exports.SMALL.least + (exports.SMALL.cells - exports.SMALL.least) * g.shape) * look.grow);
            smudge(pixels, w, h, at.x, at.y, long, Math.max(0.75, long * g.flat), g.lean, g.ink, exports.SMALL.light * lit, look.black);
        }
        else if (pixels[cell] === 0)
            pixels[cell] = (0, on_page_1.overPage)(look.black, g.ink, exports.SMALL.dot * lit);
    }
    if (look.share <= 0)
        return drawn;
    for (const g of smallOf(look.seed)) {
        if (g.rank >= look.share)
            continue;
        const cell = cellOf(g);
        if (cell < 0 || pixels[cell] !== 0)
            continue;
        const lit = smooth(0, 0.05, look.share * (1 - Math.min(1, look.before(g.x, g.y, g.z))) - g.rank);
        if (lit <= 0)
            continue;
        drawn += 1;
        // (Each goes over to its later colour in its own time.)
        const inks = look.young > (g.ink * 7.31) % 1 ? look.youngInks : look.inks;
        pixels[cell] = (0, on_page_1.overPage)(look.black, inks[Math.floor(g.ink * inks.length)], exports.SMALL.dot * lit * (0.5 + 0.5 * ((g.ink * 3.7) % 1)));
    }
    return drawn;
}
/** One of them: a soft tilted oval on the empty cells, its half lengths in cells. */
function smudge(pixels, w, h, cx, cy, long, short, lean, ink, light, black) {
    const [c, s] = [Math.cos(lean), Math.sin(lean)];
    const reach = Math.ceil(long);
    for (let y = Math.max(0, Math.floor(cy) - reach); y <= Math.min(h - 1, Math.floor(cy) + reach); y += 1) {
        for (let x = Math.max(0, Math.floor(cx) - reach); x <= Math.min(w - 1, Math.floor(cx) + reach); x += 1) {
            const [dx, dy] = [x + 0.5 - cx, y + 0.5 - cy];
            const u = (dx * c + dy * s) / long;
            const v = (dy * c - dx * s) / short;
            const q = u * u + v * v;
            if (q >= 1)
                continue;
            const i = y * w + x;
            if (pixels[i] !== 0)
                continue;
            const k = light * (1 - Math.sqrt(q)) ** 0.8;
            // (Its edge goes in dots, its middle whole: soft, with no hard point.)
            if (k < 0.3 && k * 3.4 <= BAYER[(x & 3) + ((y & 3) << 2)])
                continue;
            pixels[i] = (0, on_page_1.overPage)(black, ink, Math.max(0.12, k));
        }
    }
}
