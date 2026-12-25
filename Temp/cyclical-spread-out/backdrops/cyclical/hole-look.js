"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BUBBLE_FADE = exports.BUBBLE_UNEVEN = exports.BUBBLE_LONGEST = exports.tiltOfHole = exports.QUIET_LOOK = exports.BLAZING = exports.FEEDING = exports.QUIET = exports.JET_LONGEST = exports.GLARE_REACH = exports.RING_OUT = exports.FLAT = exports.CLEAR = exports.BLAZE_AT = exports.LEVEL_AT = exports.LIT_FROM = exports.WINDOW = void 0;
exports.holeLookOf = holeLookOf;
exports.nextTakeIn = nextTakeIn;
exports.drawHoleLight = drawHoleLight;
exports.bubbleOf = bubbleOf;
exports.drawBubbles = drawBubbles;
const engine_1 = require("../engine");
const cycle_1 = require("./cycle");
const drawing_in_1 = require("./drawing-in");
const fate_1 = require("./fate");
const rails_1 = require("./rails");
/**
 * UV3a THE HOLE'S STATES (GALAXY-LIFE.md sections 15.3 and 17; Luke chose "The web answers" on the u2b sheet). A great hole
 * is dark: everything that shows it is something else's light, standing clear of the disc.
 *
 *  - QUIET: nothing taken in the last WINDOW of the cycle (36 seconds of a 60-minute one). Nothing is drawn but today's disc and ring.
 *  - FEEDING: it has taken something in the window: a tilted ring of lit matter, white inside and, outward, the colour of what it
 *    is eating (a galaxy's own colour by what it had left when it went in; the goo's own tone for goo). Brighter in four steps with
 *    how much it took.
 *  - BLAZING: it took a great deal: the ring white-hot, a dithered glare of the meal over about four discs, and two dotted jets out of
 *    the ring's plane, up to twelve discs long, knotted and uneven, thinning to nothing.
 *
 * Every state is read from the rails' own record of what each hole takes (`cycle.owner`, `swallow`, `by`,
 * `feeds`: what falls into it, not what the edge of the dark takes, `drawing-in.ts`), so it is the same for every visitor at the same moment. None before COSMIC DAWN (nothing lit to eat), and from POINT B on
 * every hole is quiet, dark and still. PORTABLE: pure, no clock, no browser, no `Math.random`.
 */
/** The window a take counts in: a share of the cycle (36 seconds of 60 minutes). */
exports.WINDOW = 0.01;
/** Nothing is lit before COSMIC DAWN (`cosmology.ts` ACTS: the first suns light at 0.25). */
exports.LIT_FROM = 0.25;
/** Takes in the window for each step of brightness (1 to 4), and for BLAZING. */
exports.LEVEL_AT = [1, 3, 8, 20];
exports.BLAZE_AT = 20;
/** One cell of sky between the disc and any light of the hole's. */
exports.CLEAR = 1;
/** The ring's flatness (its short axis over its long), and its reach in discs outward at the first and last step. */
exports.FLAT = 0.4;
exports.RING_OUT = [1.7, 2.9];
/** The glare's reach in discs, and the longest a jet goes in discs. */
exports.GLARE_REACH = 4;
exports.JET_LONGEST = 6;
exports.QUIET = 0;
exports.FEEDING = 1;
exports.BLAZING = 2;
exports.QUIET_LOOK = { state: 0, level: 0, taken: 0, galaxies: 0, gooShare: 0, left: 0, tilt: 0 };
const lowerBound = (list, t) => {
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
};
/** The ring's lean for hole `id`, seeded: 0 to a half turn. */
const tiltOfHole = (id) => ((0, rails_1.hash)(0x7011, id) / 4294967296) * Math.PI;
exports.tiltOfHole = tiltOfHole;
const CACHE = new WeakMap();
/** One bucket is a fifth of the window: a look is worked out once for each, for each hole. */
const BUCKET = exports.WINDOW / 5;
/**
 * What hole `k` is doing at universe time `now` (the cycle at share `f`). At most one scan of the cycle's dots a hole a bucket, and only for a
 * hole that took something (a quiet one costs two searches).
 */
function holeLookOf(cycle, k, now, f) {
    // (From its joining on, once the edge has reached it, a hole is quiet.)
    if (f >= cycle_1.STILL_FROM || f < exports.LIT_FROM || f >= cycle.joins[k])
        return exports.QUIET_LOOK;
    // SAME FOR ALL: as its bucket began, not as whoever looks came in the middle of it.
    const bucket = Math.floor(now / BUCKET);
    const t = bucket * BUCKET;
    const list = cycle.feeds[k];
    const upTo = lowerBound(list, t);
    const from = lowerBound(list, t - exports.WINDOW);
    const taken = upTo - from;
    if (taken <= 0)
        return exports.QUIET_LOOK;
    let cache = CACHE.get(cycle);
    if (cache === undefined)
        CACHE.set(cycle, (cache = new Map()));
    const hit = cache.get(k);
    if (hit !== undefined && hit.key === bucket)
        return hit.look;
    const lo = t - exports.WINDOW;
    let galaxies = 0;
    let left = 0;
    for (let i = 0; i < cycle.matter.n; i += 1) {
        if (cycle.owner[i] !== k || cycle.by[i] !== drawing_in_1.BY_HOLE)
            continue;
        const when = cycle.swallow[i];
        if (when <= lo || when > t)
            continue;
        galaxies += 1;
        const since = when - cycle.ignite[i];
        left += since >= 0 ? (0, fate_1.leftAt)(since / cycle.tau[i]) : 1;
    }
    let level = 0;
    for (let j = 0; j < exports.LEVEL_AT.length; j += 1)
        if (taken >= exports.LEVEL_AT[j])
            level = j + 1;
    const look = {
        state: taken >= exports.BLAZE_AT ? exports.BLAZING : exports.FEEDING,
        level,
        taken,
        galaxies,
        gooShare: taken > 0 ? (taken - galaxies) / taken : 0,
        left: galaxies > 0 ? left / galaxies : 0,
        tilt: (0, exports.tiltOfHole)(cycle.holes[k].id),
    };
    cache.set(k, { key: bucket, look });
    return look;
}
/** The share of the cycle until hole `k`'s next take after `t` (Infinity: no more), for the hover words. */
function nextTakeIn(cycle, k, t) {
    const list = cycle.feeds[k];
    const at = lowerBound(list, t);
    return at < list.length ? list[at] - t : Infinity;
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const smooth = (u) => {
    const v = Math.min(1, Math.max(0, u));
    return v * v * (3 - 2 * v);
};
const luck = (a, b) => (0, rails_1.hash)(a, b) / 4294967296;
/**
 * A hole's light, drawn over its disc's own drawing (`drawHole`): `r` the disc's radius in cells at (`cx`, `cy`); `phase` a slow count that
 * carries the jets' knots outward (from the cycle's share, so it is the same for everyone). Nothing is drawn within CLEAR of the disc,
 * and a quiet hole draws nothing at all.
 *
 * The ring is a thin tilted band of fine grains (never solid), uneven along its length, brighter and whiter on the side coming toward
 * you (a Doppler lean). A blazing hole's ring is hotter and denser, with a dithered glare of the meal falling off to about four discs.
 */
function drawHoleLight(pixels, w, h, cx, cy, r, look, ink, id, phase) {
    if (look.state === exports.QUIET || !(r >= 0.5))
        return;
    const blazing = look.state === exports.BLAZING;
    const inner = (r + exports.CLEAR + 2) / exports.FLAT;
    const out = inner + Math.max(4, r * (0.25 + 0.1 * look.level));
    const cos = Math.cos(look.tilt);
    const sin = Math.sin(look.tilt);
    const dens = Math.min(0.95, (0.3 + 0.14 * look.level) * (blazing ? 1.25 : 1) * (r < 6 ? 3.5 : 1));
    const clear2 = (r + exports.CLEAR) * (r + exports.CLEAR);
    const reach = blazing ? Math.max(out, r * exports.GLARE_REACH) : out;
    const x0 = Math.max(0, Math.floor(cx - reach));
    const x1 = Math.min(w - 1, Math.ceil(cx + reach));
    const y0 = Math.max(0, Math.floor(cy - reach));
    const y1 = Math.min(h - 1, Math.ceil(cy + reach));
    const BUCKETS = 24;
    for (let y = y0; y <= y1; y += 1) {
        const dy = y + 0.5 - cy;
        for (let x = x0; x <= x1; x += 1) {
            const dx = x + 0.5 - cx;
            const d2 = dx * dx + dy * dy;
            if (d2 <= clear2)
                continue;
            const u = dx * cos + dy * sin;
            const v = (dy * cos - dx * sin) / exports.FLAT;
            const rho = Math.sqrt(u * u + v * v);
            const here = pixels[y * w + x] === 0 ? ink.floor : pixels[y * w + x];
            if (rho >= inner && rho <= out) {
                const along = (rho - inner) / Math.max(out - inner, 1);
                const lean = 0.5 + (0.5 * v) / rho;
                const spot = ((Math.atan2(v, u) / (2 * Math.PI) + 1) % 1) * BUCKETS;
                const a = Math.floor(spot);
                const blend = spot - a;
                const uneven = 0.5 + 0.5 * (luck(id * 13, a) * (1 - blend) + luck(id * 13, (a + 1) % BUCKETS) * blend);
                const keep = dens * uneven * (0.4 + 0.6 * lean) * Math.pow(1 - along, 1.2);
                if (luck(Math.round(dx) * 7919 + id, Math.round(dy)) < keep) {
                    const hot = (blazing ? 0.55 : 0.35) * (1 - along) + 0.4 * lean * lean;
                    pixels[y * w + x] = (0, engine_1.mix)(ink.meal, ink.white, Math.min(1, hot));
                    continue;
                }
            }
            if (blazing) {
                const k = 1 - Math.sqrt(d2) / (r * exports.GLARE_REACH);
                if (k > 0 && k * k * 0.4 > BAYER[((Math.round(dy) & 3) << 2) + (Math.round(dx) & 3)])
                    pixels[y * w + x] = (0, engine_1.mix)(here, ink.meal, 0.3 * k);
            }
        }
    }
    if (blazing)
        drawJets(pixels, w, h, cx, cy, r, look, ink, id, phase);
}
/** UV3b: a bubble's length in discs: 6 for a hole just blazing, 12 at its fullest (his "up to twelve discs long"); and how wide it is at its widest, of its length. */
exports.BUBBLE_LONGEST = 12;
const BUBBLE_WIDE = 0.39;
/** Each side's length may run this much longer than its nominal (an uneven tip). */
exports.BUBBLE_UNEVEN = 1.2;
/** A bubble never runs longer than this much of the screen's height, so it stays in proportion at a high zoom. */
const BUBBLE_FRAME = 0.5;
/** How long a bubble takes to fade once the hole goes quiet: this many windows (8 of 36 s at a 60-minute cycle: about 5 minutes). */
exports.BUBBLE_FADE = 8;
/**
 * UV3b: the bubbles hole `k` has at universe time `t` (share `f` of the cycle), or null. Blazing now: strength 1. Blazed up to BUBBLE_FADE
 * windows ago (looking back a window at a time): the strength left, so the bubbles fade over a few minutes. From POINT B on, and before dawn,
 * none (everything is still and dark there).
 */
function bubbleOf(cycle, k, t, f) {
    if (f >= cycle_1.STILL_FROM || f < exports.LIT_FROM || f >= cycle.joins[k])
        return null;
    const list = cycle.feeds[k];
    if (list.length < exports.BLAZE_AT)
        return null;
    for (let j = 0; j <= exports.BUBBLE_FADE; j += 1) {
        const at = t - j * exports.WINDOW;
        const taken = lowerBound(list, at) - lowerBound(list, at - exports.WINDOW);
        if (taken < exports.BLAZE_AT)
            continue;
        let level = 0;
        for (let q = 0; q < exports.LEVEL_AT.length; q += 1)
            if (taken >= exports.LEVEL_AT[q])
                level = q + 1;
        return { strength: 1 - j / (exports.BUBBLE_FADE + 1), level, tilt: (0, exports.tiltOfHole)(cycle.holes[k].id), id: cycle.holes[k].id };
    }
    return null;
}
/** Smooth value noise, 0 to 1, along `x` for seed `a` and strand `b` (the same for everyone). */
function strand(a, b, x) {
    const i = Math.floor(x);
    const u = smooth(x - i);
    return luck(a * 131 + b, i) * (1 - u) + luck(a * 131 + b, i + 1) * u;
}
/** Where a cell falls in a bubble (set by `inBubble`, read straight after: no allocation a frame), and the two sides' shapes worked out once a bubble. */
const SPOT = { q: 0, t: 0, side: 1, u: 0, across: 0 };
const STEPS = 64;
const EDGE = new Float32Array(2 * (STEPS + 1));
const FULL = new Float32Array(2);
/**
 * A bubble's two sides' shapes, tabulated: a cone that widens away from the hole and closes in a rounded lobe, its width and the length of
 * each side varied by noise along it (no ellipse): `FULL` the length of each side, `EDGE` its half-width at `STEPS` steps along it.
 */
function shapeOf(length, wide, id) {
    for (let side = 0; side < 2; side += 1) {
        const sign = side === 0 ? -1 : 1;
        FULL[side] = length * (1 + (exports.BUBBLE_UNEVEN - 1) * strand(id, sign * 5, 0.5));
        for (let k = 0; k <= STEPS; k += 1) {
            const t = k / STEPS;
            EDGE[side * (STEPS + 1) + k] = wide * (0.22 + 0.78 * t) * Math.sqrt(Math.max(0, 1 - t * t * t * t)) * (0.72 + 0.56 * strand(id + 3, sign, t * 7));
        }
    }
}
/**
 * Whether cell offset (`dx`, `dy`) from the hole falls in a bubble (or just round it, to `out` times the rim's own width): its `q` is 0 on
 * the axis and 1 on the rim, `t` how far along (0 to 1).
 */
function inBubble(dx, dy, ax, ay, lead, out) {
    const along = dx * ax + dy * ay;
    const side = along < 0 ? 0 : 1;
    const u = Math.abs(along) - lead;
    if (u < 0)
        return false;
    const t = u / FULL[side];
    if (t >= 1)
        return false;
    const at = t * STEPS;
    const k = Math.floor(at);
    const edge = EDGE[side * (STEPS + 1) + k] * (1 - (at - k)) + EDGE[side * (STEPS + 1) + k + 1] * (at - k);
    if (edge < 0.8)
        return false;
    const across = dx * ay - dy * ax;
    const q = Math.abs(across) / edge;
    if (q > out)
        return false;
    SPOT.q = q;
    SPOT.t = t;
    SPOT.side = side === 0 ? -1 : 1;
    SPOT.u = along;
    SPOT.across = across;
    return true;
}
/**
 * UV3b, THE WEB ANSWERS: the two bubbles a blazing hole's jets blow in the web, drawn out of the web itself (before the hole's own light).
 * Inside, the web is thinned (half its goo cells, in a fixed pattern, gone: its structure still shows faintly, nothing is filled). The goo
 * pushed out piles up at the rim: there the goo's own tones step up and lean toward the meal's colour, broken where the web was thin and
 * uneven along the rim: no outline. As it fades (`strength` under 1) the hollow refills and the wall disperses, wider and sparser. `goo`
 * is the goo's own tones, so matter is left as it is. Keyed to the hole's own offsets, so it holds still as the hole is moved. Nothing is
 * drawn within CLEAR of the disc. At most half the screen's height long.
 */
function drawBubbles(pixels, w, h, cx, cy, r, bubble, ink, goo) {
    if (!(bubble.strength > 0) || !(r >= 0.5))
        return;
    const s = bubble.strength;
    const id = bubble.id;
    const length = Math.min(r * Math.min(exports.BUBBLE_LONGEST, 6 + 2 * (bubble.level - 1)) * (0.6 + 0.4 * s), BUBBLE_FRAME * h);
    const wide = length * BUBBLE_WIDE;
    const ax = -Math.sin(bubble.tilt);
    const ay = Math.cos(bubble.tilt);
    const lead = r + exports.CLEAR + 1;
    shapeOf(length, wide, id);
    // The box the bubble falls in, turned to its axis: along it the longer side, across it the widest rim with the wall past it.
    let widest = 0;
    for (let i = 0; i < EDGE.length; i += 1)
        if (EDGE[i] > widest)
            widest = EDGE[i];
    const along = lead + Math.max(FULL[0], FULL[1]) + 2;
    const across = widest * 2.0 + 3;
    const hx = Math.abs(ax) * along + Math.abs(ay) * across;
    const hy = Math.abs(ay) * along + Math.abs(ax) * across;
    const x0 = Math.max(0, Math.floor(cx - hx));
    const x1 = Math.min(w - 1, Math.ceil(cx + hx));
    const y0 = Math.max(0, Math.floor(cy - hy));
    const y1 = Math.min(h - 1, Math.ceil(cy + hy));
    const clear2 = (r + exports.CLEAR) * (r + exports.CLEAR);
    const top = goo.length - 1;
    // The wall: from just inside the rim to a little past it; as the bubble fades it spreads (wider, sparser).
    const wallIn = 0.85;
    const wallOut = 1.25 + 0.6 * (1 - s);
    const pile = 0.35 + 0.65 * s;
    const gooAt = (c) => {
        for (let i = 0; i <= top; i += 1)
            if (goo[i] === c)
                return i;
        return -1;
    };
    // First the wall, which reads the web as it was (the pile is made of what was there); then the thinning inside.
    for (let y = y0; y <= y1; y += 1) {
        const dy = y + 0.5 - cy;
        for (let x = x0; x <= x1; x += 1) {
            const dx = x + 0.5 - cx;
            if (dx * dx + dy * dy <= clear2)
                continue;
            if (!inBubble(dx, dy, ax, ay, lead, wallOut))
                continue;
            const q = SPOT.q;
            if (q < wallIn)
                continue;
            const here = q <= 1 ? (q - wallIn) / (1 - wallIn) : 1 - (q - 1) / (wallOut - 1);
            // The goo a little way in is what was pushed out: where there was little, the wall is broken.
            const px = Math.floor(cx + ax * SPOT.u + ay * SPOT.across * 0.55);
            const py = Math.floor(cy + ay * SPOT.u - ax * SPOT.across * 0.55);
            const inner = px >= 0 && py >= 0 && px < w && py < h ? pixels[py * w + px] : 0;
            const thick = gooAt(inner) >= 0 ? 1 : 0.12;
            const broken = 0.5 + 0.5 * strand(id + 17, SPOT.side, SPOT.t * 9 + 3);
            if (luck(Math.round(dx) * 7919 + id, Math.round(dy)) >= here * thick * broken * pile * 0.8)
                continue;
            const cell = pixels[y * w + x];
            const tone = cell === 0 ? Math.max(0, top - 1) : gooAt(cell);
            if (tone < 0)
                continue;
            pixels[y * w + x] = (0, engine_1.mix)(goo[Math.min(top, tone + 1)], ink.meal, 0.3 * s);
        }
    }
    for (let y = y0; y <= y1; y += 1) {
        const dy = y + 0.5 - cy;
        for (let x = x0; x <= x1; x += 1) {
            const cell = pixels[y * w + x];
            if (cell === 0)
                continue;
            const dx = x + 0.5 - cx;
            if (dx * dx + dy * dy <= clear2)
                continue;
            if (!inBubble(dx, dy, ax, ay, lead, wallIn) || SPOT.q >= wallIn)
                continue;
            if (gooAt(cell) >= 0 && BAYER[((Math.round(dy) & 3) << 2) + (Math.round(dx) & 3)] < 0.55 * s)
                pixels[y * w + x] = 0;
        }
    }
}
/**
 * Two jets out along the ring's short axis (square to its tilt): knotted and uneven, blobs with gaps between, slightly widening, thinning
 * and fading with distance, 3 to 6 discs long, starting clear of the disc.
 */
function drawJets(pixels, w, h, cx, cy, r, look, ink, id, phase) {
    const length = r * (3 + (3 * (look.level - 1)) / 3);
    const ax = -Math.sin(look.tilt);
    const ay = Math.cos(look.tilt);
    const start = r + exports.CLEAR + 2;
    const seg = Math.max(3, r * 0.7);
    for (const side of [-1, 1]) {
        for (let i = 0; i < length; i += 1) {
            const u = i / length;
            const along = start + i;
            const shifted = i - phase * 0.35 * side + 1000 * seg;
            const k = Math.floor(shifted / seg);
            const inKnot = luck(id * 7 + side, k) < 0.6;
            if (!inKnot)
                continue;
            const within = (shifted - k * seg) / seg;
            const swell = Math.sin(Math.PI * within);
            const half = (0.8 + r * 0.16 * (0.4 + u)) * (0.4 + 0.6 * swell);
            const wob = (luck(id + side * 3, k) - 0.5) * 1.6 * u * Math.min(r, 6) * 0.5;
            for (let q = -Math.ceil(half); q <= Math.ceil(half); q += 1) {
                const fall = 1 - Math.abs(q) / (half + 1);
                if (luck(along * 31 + q * 17 + side, id) > (1 - u) * fall * 1.15)
                    continue;
                const px = Math.round(cx + ax * along * side - ay * (wob + q));
                const py = Math.round(cy + ay * along * side + ax * (wob + q));
                if (px < 0 || py < 0 || px >= w || py >= h)
                    continue;
                pixels[py * w + px] = (0, engine_1.mix)(ink.white, ink.meal, Math.min(1, 0.2 + u * 0.8));
            }
        }
    }
}
