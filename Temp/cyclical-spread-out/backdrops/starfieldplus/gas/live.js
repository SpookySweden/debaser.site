"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SHARE_LEAST = exports.goesIn = void 0;
exports.gasKnown = gasKnown;
exports.gasDistance = gasDistance;
exports.gasSaid = gasSaid;
exports.drawGasWorld = drawGasWorld;
const looking_1 = require("../../seeing/looking");
const giants_1 = require("../giants");
const draw_lists_1 = require("../draw-lists");
const draw_1 = require("./draw");
const looks_1 = require("./looks");
const helper_1 = require("./helper");
const way_1 = require("./way");
Object.defineProperty(exports, "SHARE_LEAST", { enumerable: true, get: function () { return way_1.SHARE_LEAST; } });
const known = new WeakMap();
/** What the book says of system `k`'s planet `p`: its look and what its air is grown from; null where it is no gas world. */
function gasKnown(systems, k, p) {
    let list = known.get(systems);
    if (list === undefined)
        known.set(systems, (list = new Map()));
    let one = list.get(k * 16 + p);
    const radius = systems[k]?.planets[p]?.radius ?? 0;
    // (Made another size on the EDIT card, it is asked again.)
    if (one === undefined || (one !== null && one.radius !== radius)) {
        one = null;
        if (k >= 0 && (0, giants_1.deckOf)(systems, k, p) === giants_1.GAS_DECK) {
            const made = (0, looks_1.gasOf)(systems, k, p);
            one = { ...made, radius, key: `${made.seed}:${made.turn.toFixed(4)}` };
        }
        list.set(k * 16 + p, one);
    }
    return one;
}
/** Whether the way goes down into this world (for the camera and the wheel: it doesn't wait for the air to be grown). */
const goesIn = (state, k, p) => way_1.GAS_WAY.on && state.features.omega && gasKnown(state.systems, k, p) !== null;
exports.goesIn = goesIn;
/** The camera's distance from its middle on the way in, for `plain` (where the zoom alone would put it): the page's, and the true height over its clouds. */
function gasDistance(plain, radius) {
    const skyline = 1.1 * radius;
    if (plain >= skyline)
        return { distance: plain, height: plain / radius - 1 };
    const height = (0, way_1.heightAt)(plain / skyline);
    return { distance: radius * Math.max(way_1.PAGE_LEAST, 1 + height), height };
}
/**
 * What the corner says of the way in (`cyclical/readout.ts` gasLine): which deck one is in, how far over the clouds (0 under their tops), how much air lies over one and how warm it is.
 * Null farther out than SKYLINE, off, and anywhere else. (Jupiter's own ladder: 0.7 bar at the tops, 2 at the second deck, 6 at the water, 12 where the light ends.)
 */
function gasSaid(state) {
    const visit = state.visit, low = visit?.under;
    if (visit === null || low === undefined || low >= 0.1 || visit.planet < 0)
        return null;
    const one = (0, exports.goesIn)(state, visit.system, visit.planet) ? gasKnown(state.systems, visit.system, visit.planet) : null;
    if (one === null)
        return null;
    const dep = Math.max(0, -low / way_1.DEEP), over = low / way_1.DEEP - 0.35;
    const bar = 0.7 * 17 ** dep;
    // (Air pressed together warms as its pressure to the 0.29.)
    return { deck: over > 0 ? 0 : dep < 0.3 ? 1 : dep < 0.62 ? 2 : dep < 0.82 ? 3 : dep < 0.96 ? 4 : 5, km: over > 0 ? low * 71000 * (one.radius / 0.7) : 0, bar, celsius: one.look.warm * 17 ** (0.29 * dep) - 273 };
}
const rgb = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
/** A world's look in its own colour, kept while it has that colour. */
const dyed = new WeakMap();
function ownLook(look, ink) {
    let has = dyed.get(look);
    if (has === undefined || has.ink !== ink)
        dyed.set(look, (has = { ink, look: (0, looks_1.dyedBy)(look, rgb(ink)) }));
    return has.look;
}
/**
 * The first pictures of anything are slow, till the browser has learned the code: so before a world's air is shown it is gone down into on a sheet nobody sees, a small one a picture.
 * Says whether it still is.
 */
const PRACTICE = { left: 120, sheet: new Uint32Array(0) };
function practise(skin, look) {
    if (PRACTICE.left <= 0)
        return false;
    PRACTICE.left -= 1;
    const [w, h] = [150, 81];
    if (PRACTICE.sheet.length === 0)
        PRACTICE.sheet = new Uint32Array(w * h);
    const height = [2, 0.4, 0.05, 0.004, 0.0025, 0.0008, -0.0015, -0.004][7 - Math.floor(PRACTICE.left / 15)] * (1 + (PRACTICE.left % 15) * 0.012), focal = w * 0.55, r = focal / Math.sqrt(Math.max(4e-5, (1 + height) ** 2 - 1));
    (0, draw_1.drawGas)(PRACTICE.sheet, w, h, { cx: w / 2, cy: height > 1 ? h / 2 : h / 3 + r, r, height, focal, lx: -0.5, ly: -0.4, lz: -0.75, frame: [1, 0, 0, 0, -1, 0, 0, 0, -1], sun: [1, 1, 1], black: 0xff000000, clock: PRACTICE.left * 0.3, goes: height * 0.8 }, look, skin, 48);
    if (PRACTICE.left <= 0)
        PRACTICE.sheet = new Uint32Array(0);
    return PRACTICE.left > 0;
}
/** When each world's air came, so that it comes in over a moment and not at a blow. */
const came = new WeakMap();
const COMES = 0.9;
let under = new Uint32Array(0);
/** Body `n` of the picture, if it is a gas world whose air is grown; `old` draws it as it always was, under one that is just coming. Says whether it did. */
function drawGasWorld(pixels, w, h, state, here, old) {
    if (!way_1.GAS_WAY.on || !state.features.omega)
        return false;
    const s = draw_lists_1.scratch, { n } = here;
    const k = s.system[n], p = (s.which[n] - 1) % 16;
    const one = gasKnown(state.systems, k, p);
    if (one === null)
        return false;
    const skin = (0, helper_1.skinOf)(one);
    if (skin === null)
        return false;
    if (!here.still && practise(skin, one.look))
        return false;
    const v = viewOf(w, h, state, here), look = ownLook(one.look, s.colour[n]);
    let since = came.get(skin);
    if (since === undefined)
        came.set(skin, (since = here.still ? -Infinity : state.clock));
    const part = Math.min(1, Math.max(0, (state.clock - since) / COMES));
    if (part < 1) {
        old();
        if (under.length < pixels.length)
            under = new Uint32Array(pixels.length);
        under.set(pixels);
    }
    const ringed = v.ring === undefined || v.height < 0 ? 0 : (0, way_1.ringPart)(v.r); // (Under the tops the air hides it.)
    if (ringed > 0)
        (0, draw_1.drawGasRing)(pixels, w, h, v, look, s.which[n], ringed);
    (0, draw_1.drawGas)(pixels, w, h, v, look, skin, here.mine ? (v.height > 0.05 ? 80 : 32) : 16);
    if (ringed > 0 && v.height > 0.4)
        (0, draw_1.drawGasRing)(pixels, w, h, v, look, s.which[n], ringed, true);
    if (part < 1)
        for (let y = 0; y < h; y += 1)
            for (let x = 0; x < w; x += 1)
                if (((x * 7 + y * 11 + ((x * y) & 5)) & 15) / 16 >= part)
                    pixels[y * w + x] = under[y * w + x];
    return true;
}
function viewOf(w, h, state, here) {
    const s = draw_lists_1.scratch, { n, mine, focal } = here;
    let [cx, cy, r] = [s.sx[n], s.sy[n], s.rad[n]];
    let height = Math.sqrt(1 + (focal / r) ** 2) - 1, goes;
    const low = mine ? state.visit?.under : undefined;
    if (low !== undefined && low < 0.1) {
        // Nearer than SKYLINE: the height is the way's own, and the disc's top edge stays where the page has it.
        height = low;
        // (`heightAt` turned round, the wheel's share of the way taken, and back.)
        const visit = state.visit;
        if (visit !== null)
            goes = (0, way_1.heightAt)((0, way_1.shareAt)(low) * (visit.zoom / Math.max(1e-9, visit.shown)));
        const true_ = focal / Math.sqrt(Math.max(4e-5, (1 + low) ** 2 - 1));
        let [ex, ey] = [w / 2 - cx, h / 2 - cy];
        const el = Math.hypot(ex, ey) || 1;
        [ex, ey] = [ex / el, ey / el];
        [cx, cy, r] = [cx + ex * (r - true_), cy + ey * (r - true_), true_];
    }
    const planet = state.systems[s.system[n]].planets[(s.which[n] - 1) % 16];
    const layer = (0, looking_1.looking)();
    // (Through GASES, HEAT and the free colours: its own ink from dark to pale, as every world there.)
    let dye;
    if (layer !== 'natural') {
        const [a, b, c] = rgb(s.colour[n]), [x, y, z] = rgb(here.pale), at = (m, t) => [(a + (x - a) * t) * m, (b + (y - b) * t) * m, (c + (z - c) * t) * m];
        dye = [at(0, 0), at(0.2, 0), at(0.4, 0), at(0.58, 0), at(0.76, 0), at(0.92, 0), at(1, 0.15), at(1, 0.38), at(1, 0.6)];
    }
    const [sr, sg, sb] = rgb(here.sun), most = Math.max(1, sr, sg, sb), tint = 0.22;
    // Its moons that stand in the picture, as it has them: their shadows fall on the clouds.
    const moons = [];
    if (planet.moons.length > 0 && r > 24) {
        const f = here.facing, m = here.frame, unit = 1 / (planet.radius * here.size);
        for (let q = 0; q < s.order.length && moons.length < 4; q += 1) {
            const i = s.order[q];
            if (s.kind[i] !== 2 || s.system[i] !== s.system[n] || Math.floor(s.which[i]) < 0)
                continue;
            const dx = (s.wx[i] - s.wx[n]) * unit, dy = (s.wy[i] - s.wy[n]) * unit, dz = (s.wz[i] - s.wz[n]) * unit;
            const far = Math.hypot(dx, dy, dz);
            if (far < 1.05 || far > 60)
                continue;
            const a = dx * f.rx + dy * f.ry + dz * f.rz, b = -(dx * f.ux + dy * f.uy + dz * f.uz), c = dx * f.fx + dy * f.fy + dz * f.fz;
            const size = (s.rad[i] * s.depth[i]) / (focal * planet.radius * here.size);
            if (size > 0.01 && size < 0.5)
                moons.push({ x: m[0] * a + m[1] * b + m[2] * c, y: m[3] * a + m[4] * b + m[5] * c, z: m[6] * a + m[7] * b + m[8] * c, r: size });
        }
    }
    const two = here.second;
    return {
        cx, cy, r, height, focal, ...(goes === undefined ? {} : { goes }), lx: s.lx[n], ly: s.ly[n], lz: s.lz[n], frame: here.frame, black: here.black, clock: here.clock, still: here.still,
        sun: [1 - tint + (tint * sr) / most, 1 - tint + (tint * sg) / most, 1 - tint + (tint * sb) / most],
        ...(two === undefined ? {} : { two: { x: two.x, y: two.y, z: two.z, lit: two.lit2, sun: rgb(two.ink).map((c) => 0.5 + (0.5 * c) / 255) } }),
        ...(planet.ring ? { ring: [1.45, 2.3], ringOf: s.which[n], sunWide: Math.min(0.05, Math.max(0.01, state.systems[s.system[n]].radius / planet.a)) } : {}), ...(moons.length > 0 ? { moons } : {}), ...(dye === undefined ? {} : { dye }),
    };
}
