"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.THIN = exports.stampDisc = exports.PRACTICE = exports.LOOSE = exports.SOFT = exports.FELT = exports.spoil = exports.SHARED = exports.FAR_SKY = exports.flashing = exports.clouds = exports.fallOf = exports.LASTS = exports.GAP = exports.SLOT = exports.WORK = exports.INSIDE = void 0;
exports.filterOf = filterOf;
exports.groundSeen = groundSeen;
exports.flashLight = flashLight;
exports.farSkyShut = farSkyShut;
exports.farSkyDrawn = farSkyDrawn;
exports.drawInside = drawInside;
/**
 * INSIDE A STORM (Luke, 2026-12-23: in one it is dark and close, the light going greenish grey, cloud racing past, lightning lighting it from
 * inside; docs/lanes/storm-inside/). A storm of `storms.ts` is a body of cloud standing on its world: as wide as its cells are, `TALL` high, as
 * thick as it is strong, open in the middle when it is strong enough to have an EYE. This looks through it, over the picture already drawn.
 *
 * The one law: a line of sight goes a certain way through that cloud. The farther, the less of what is behind it is left; and the light on the
 * ground is what comes down through the cloud over it. So it comes on and goes off by itself as you go in and out, up and down, or as the storm
 * grows and dies round you; the far land goes first; from the eye the wall stands round you; from outside a storm is a dark bank. Riding switches nothing.
 *
 * - THE LIGHT is dimmed and coloured by what it comes through (`filterOf`): water, ash, dust, or a giant's own gases. Never to black.
 * - CLOUD in three decks at their own heights, blown by the weather's own wind (`climate.ts`), each at its own speed.
 * - RAIN, HAIL, DUST or AMMONIA (`fallOf`) in a few clear strokes, slanting as the wind goes across the view.
 * - LIGHTNING: one flash at a time on a world, `GAP` real seconds apart at the least whatever TIME does. It lights the cloud round it from
 *   within, and, near, the ground, with hard shadows. On the night side it is seen from orbit too. Motion reduced: a slow glow, no flash.
 *
 * All of it goes by the air's clock (`state.ts` airClock), so paused it stands. It reads the ground as TERRAIN last met it (`rayLast`) and changes
 * nothing of TERRAIN's: any ground, old or new, and any light on it, is what is seen through the storm.
 */
const engine_1 = require("../engine");
const climate_1 = require("./climate");
const sky_1 = require("./sky");
const storms_1 = require("./storms");
const heights_1 = require("./terrain/heights");
const globe_1 = require("./terrain/globe");
const raycast_1 = require("./terrain/raycast");
const veil_1 = require("./veil");
/** The one switch, `on`. Off, nothing here happens and every picture is what it was. (`falls` and `flashes`: for the check alone, which measures how steady the rest is.) */
exports.INSIDE = { on: true, falls: true, flashes: true };
/** The work done since it was last set to nothing (for the check: looks along a line of sight, those that found cloud and were worked out whole, reads of the noise, cells inked, places of the ground looked at by lightning). */
exports.WORK = { looks: 0, whole: 0, noise: 0, cells: 0, struck: 0 };
/** How high a storm stands (radii): over ground, and over a gas giant's cloud tops, which are looked at from higher up. */
const TALL = 0.034;
const TALL_GAS = 0.095;
/** The strengths (`storms.ts` top) between which a storm goes from nothing to its worst, and those between which its eye opens; over ground, over gas. */
const WORST = { ground: [0.07, 0.27], gas: [0.1, 0.5] };
const EYE_FROM = { ground: [0.27, 0.35], gas: [0.53, 0.62] };
/** The eye's width, a share of the storm's; and the storm's edge, three steps out (shares of its ring). */
const EYE_WIDE = 0.4;
/** Its wall leans out as it goes up, as a real one does: this much wider at the top. */
const EYE_LEANS = 1.1;
/** How far the wind draws the decks' clouds out along it (a share of their own length taken off as they are read). */
const TORN = 0.62;
const EDGES = [0.7, 1, 1.3];
/** How much a line of sight loses on its way through one storm's height of cloud, at its weakest and what its worst adds. */
const THICK = 0.25;
const THICKER = 0.95;
/** The most that is ever hidden, so the great shapes stay. */
const HIDES = 0.94;
/** The decks: how high (shares of the storm's height), how fast (radii a second at the worst, for a storm TALL high), how much of the sky each covers, how big its clouds are (radii). */
const DECKS = [
    { at: 0.64, speed: 0.0016, cover: 0.62, size: 0.0085, dark: -1.7 },
    { at: 0.47, speed: 0.0034, cover: 0.44, size: 0.0052, dark: 0.7 },
    { at: 0.25, speed: 0.0026, cover: 0.29, size: 0.0044, dark: 0.3 },
];
/** Lightning: a chance every `SLOT` seconds of the air's clock, `GAP` real seconds apart at the least, over in `LASTS` real seconds. */
exports.SLOT = 2.6;
exports.GAP = 2.6;
exports.LASTS = 0.7;
/** Where it will strike is settled this long before it does (real seconds): in those few pictures the shadows it will throw are got ready, a part in each. */
const LEAD = 0.075;
/** The cells between the looks through the storm, and the inks of its cloud (dark to lit), `LIT` of them for lightning alone. */
const STEP = 4;
const TONES = 7;
const LIT = 6;
const STEEPS = 16;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16 - 0.5);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (from, to, v) => {
    const t = clamp01((v - from) / (to - from));
    return t * t * (3 - 2 * t);
};
/** What comes down in a storm: a giant's ammonia; dust where there is no water; hail where it is cold; else rain. */
const fallOf = (kind) => (kind === 'gas' ? 'ammonia' : kind === 'desert' || kind === 'metal' || kind === 'volcanic' ? 'dust' : kind === 'ice' ? 'hail' : 'rain');
exports.fallOf = fallOf;
/** What is left of red, green and blue under the thick of a storm: through water the red goes first; ash and dust keep it; a giant's cloud keeps its own colour. */
function filterOf(kind, colour) {
    if (kind === 'volcanic')
        return [0.42, 0.36, 0.33];
    if (kind === 'desert' || kind === 'metal')
        return [0.56, 0.43, 0.29];
    if (kind !== 'gas')
        return [0.33, 0.39, 0.375];
    const own = [colour & 255, (colour >>> 8) & 255, (colour >>> 16) & 255];
    const most = Math.max(1, ...own);
    return own.map((c) => 0.19 + 0.19 * (c / most));
}
/** The rays of the last picture whose own they were, kept: whose, when, and how tall its ground was stood up (0: flat, or not known). */
const kept = { of: null, world: '', frame: -1, tall: 0, cam: new Float64Array(12), k: 0, us: new Float64Array(0), vs: new Float64Array(0), grid: (0, raycast_1.makeRayGrid)() };
/** For how many pictures they do for another: TERRAIN's small ones out of sight (`terrain/globe.ts` warmUp, a world's first second or two) take the rays every other picture. */
const KEEPS = 4;
/**
 * TERRAIN's ground as the picture just drawn met it, for `InsideView`: its rays, and its height anywhere (read off its own tiles, stood up as much as
 * the rays found it). Nulls where none was met with heights.
 */
function groundSeen(ts, world, clock, camera, frame) {
    const none = { ground: null, height: null };
    const now = (0, globe_1.rayLast)();
    const tiles = ts.seen.get(world)?.tiles;
    if (tiles === undefined)
        return none;
    const read = (x, y, z, wide) => (0, heights_1.heightAt)(tiles, x, y, z, wide, ts.frame, clock, false);
    const facing = (n, x, y, z) => frame[n] * x + frame[n + 3] * y + frame[n + 6] * z;
    let off = now === null ? Infinity : 0;
    const c = now === null ? kept.cam : now.cam;
    const l = Math.hypot(c[0], c[1], c[2]) / Math.hypot(camera.px, camera.py, camera.pz);
    for (let n = 0; n < 3; n += 1)
        off += Math.abs(facing(n, camera.px, camera.py, camera.pz) * l - c[n]) + Math.abs(facing(n, camera.fx, camera.fy, camera.fz) - c[9 + n]);
    if (now !== null && off <= 1e-4) {
        const { grid } = now;
        const size = grid.rows * grid.cols;
        let most = -1;
        for (let k = 0; k < size; k += 7)
            if (grid.hit[k] === 1 && (most < 0 || grid.lift[k] > grid.lift[most]))
                most = k;
        kept.tall = 0;
        if (most >= 0 && grid.lift[most] > 1e-6) {
            const own = (n) => frame[n * 3] * grid.gx[most] + frame[n * 3 + 1] * grid.gy[most] + frame[n * 3 + 2] * grid.gz[most];
            const there = read(own(0), own(1), own(2), 0.0006);
            if (there > 0)
                kept.tall = grid.lift[most] / there;
        }
        if (kept.grid.t.length < size)
            [kept.grid.hit, kept.grid.t] = [new Uint8Array(size), new Float32Array(size)];
        if (kept.grid.top.length < grid.cols)
            kept.grid.top = new Float64Array(grid.cols);
        if (kept.us.length !== now.us.length)
            kept.us = new Float64Array(now.us.length);
        if (kept.vs.length !== now.vs.length)
            kept.vs = new Float64Array(now.vs.length);
        kept.grid.hit.set(grid.hit.subarray(0, size));
        kept.grid.t.set(grid.t.subarray(0, size));
        kept.grid.top.set(grid.top.subarray(0, grid.cols));
        [kept.grid.rows, kept.grid.cols] = [grid.rows, grid.cols];
        kept.cam.set(c);
        kept.us.set(now.us);
        kept.vs.set(now.vs);
        [kept.of, kept.world, kept.frame, kept.k] = [ts, world, ts.frame, now.k];
    }
    else if (kept.of !== ts || kept.world !== world || ts.frame - kept.frame > KEEPS)
        return none;
    const { tall } = kept;
    return { ground: kept, height: tall > 0 ? (x, y, z, wide) => read(x, y, z, wide) * tall : null };
}
/* ================================================================== noise */
/** A block of noise that meets itself on every side: read smoothly, so a cloud has no edge of its own. */
const N = 32;
// (In steps of a 255th: small enough to stay at hand, being asked forty thousand times a picture; read between, no step shows.)
const NOISE = new Uint8Array(N * N * N);
for (let k = 0; k < NOISE.length; k += 1)
    NOISE[k] = Math.round((0, sky_1.hash)(k, 71, 5) * 255);
function noise(x, y, z) {
    const fx = Math.floor(x);
    const fy = Math.floor(y);
    const fz = Math.floor(z);
    let tx = x - fx;
    let ty = y - fy;
    let tz = z - fz;
    tx *= tx * (3 - 2 * tx);
    ty *= ty * (3 - 2 * ty);
    tz *= tz * (3 - 2 * tz);
    const x0 = fx & (N - 1);
    const x1 = (fx + 1) & (N - 1);
    const y0 = (fy & (N - 1)) * N;
    const y1 = ((fy + 1) & (N - 1)) * N;
    const z0 = (fz & (N - 1)) * N * N;
    const z1 = ((fz + 1) & (N - 1)) * N * N;
    const a0 = NOISE[z0 + y0 + x0];
    const b0 = NOISE[z0 + y1 + x0];
    const c0 = NOISE[z1 + y0 + x0];
    const d0 = NOISE[z1 + y1 + x0];
    const a = a0 + (NOISE[z0 + y0 + x1] - a0) * tx;
    const b = b0 + (NOISE[z0 + y1 + x1] - b0) * tx;
    const c = c0 + (NOISE[z1 + y0 + x1] - c0) * tx;
    const d = d0 + (NOISE[z1 + y1 + x1] - d0) * tx;
    const e = a + (b - a) * ty;
    exports.WORK.noise += 1;
    return (e + (c + (d - c) * ty - e) * tz) * (1 / 255);
}
exports.clouds = [];
/** The angle whose cosine this is: `Math.acos` to a hundred-thousandth of it over the width of a storm, in a fraction of its time. */
function angleOf(cos) {
    const q = 2 - 2 * cos;
    if (q <= 0)
        return 0;
    if (q > 1.2)
        return Math.acos(Math.max(-1, cos));
    // (The straight way across, bent back to the round one.)
    return Math.sqrt(q) * (1 + q * (1 / 24 + q * (3 / 640 + (q * 5) / 7168)));
}
/** How much of a storm stands `off` radians from its middle, 0 to 1, `up` (0 to 1) its height: its edge in three steps' room, its eye open. */
function standing(c, off, up = 0) {
    const edge = 1 - smooth(EDGES[0], EDGES[2], off / c.size);
    if (c.eye <= 0)
        return edge;
    return edge * (1 - c.eye * (1 - smooth(0.75, 1.15, off / (c.wide * (1 + EYE_LEANS * up)))));
}
/** How fast a storm glides to where the weather's last step has put it (the share of the way a second of the air's clock). */
const GLIDES = 1.2;
const UNDER_SUN = { sunAt: 0 };
/**
 * The storms of the planet now, seen from over `u` (a unit vector). The weather goes in steps (near the ground half a second apart), and a storm hops at
 * each: here it glides, `gone` seconds on, so its cloud never jumps; paused it stands.
 */
function gather(storms, grid, view, sunX, sunZ, ux, uy, uz, gone) {
    exports.clouds.length = 0;
    const { shown } = storms.inside;
    for (const name of shown.keys())
        if (!storms.list.some((s) => s.name === name))
            shown.delete(name);
    const [cs, sn] = [Math.cos(grid.sunAt), Math.sin(grid.sunAt)];
    const part = Math.abs(gone) < 1 ? 1 - Math.exp(-GLIDES * Math.abs(gone)) : 1;
    const gas = view.kind === 'gas';
    const [w0, w1] = gas ? WORST.gas : WORST.ground;
    const [e0, e1] = gas ? EYE_FROM.gas : EYE_FROM.ground;
    for (const s of storms.list) {
        const to = { x: s.x * cs + s.z * sn, y: s.y, z: s.z * cs - s.x * sn, size: s.size, top: s.top };
        const now = shown.get(s.name) ?? to;
        shown.set(s.name, now);
        for (const key of ['x', 'y', 'z', 'size', 'top'])
            now[key] += (to[key] - now[key]) * part;
        const l = Math.hypot(now.x, now.y, now.z);
        const worst = s.light * clamp01((now.top - w0) / (w1 - w0));
        if (worst <= 0.01)
            continue;
        const at = (0, storms_1.onGround)(now.x / l, now.y / l, now.z / l, UNDER_SUN, sunX, sunZ, view.globe);
        const cos = at.x * ux + at.y * uy + at.z * uz;
        const off = Math.acos(Math.max(-1, Math.min(1, cos)));
        // (The way to its middle along the ground from under you, as long as the way is.)
        const k = off / Math.max(1e-9, Math.sin(off));
        exports.clouds.push({ name: s.name, x: at.x, y: at.y, z: at.z, ox: (at.x - ux * cos) * k, oy: (at.y - uy * cos) * k, oz: (at.z - uz * cos) * k, off, size: now.size, worst, eye: s.light * smooth(e0, e1, now.top), wide: now.size * EYE_WIDE, edge: Math.cos(Math.min(Math.PI, now.size * EDGES[2])) });
    }
}
/** The wind over a point of the ground (the planet's frame), into `wind`: along the ground, radians a second. */
const wind = new Float64Array(3);
function windAt(grid, x, y, z, sunX, sunZ, globe) {
    const from = Math.atan2(z, x) - Math.atan2(sunZ, sunX);
    const way = globe ? 1 : -1;
    const lon = grid.sunAt + way * from;
    const row = Math.max(0, Math.min(climate_1.LAT - 1.001, ((Math.asin(Math.max(-1, Math.min(1, -y))) + Math.PI / 2) * climate_1.LAT) / Math.PI - 0.5));
    const col = (lon * climate_1.LON) / (Math.PI * 2) - 0.5;
    const [r0, c0] = [Math.floor(row), Math.floor(col)];
    const [fr, fc] = [row - r0, col - c0];
    const read = (field) => {
        const cell = (r, c) => field[r * climate_1.LON + (((c % climate_1.LON) + climate_1.LON) % climate_1.LON)];
        return (cell(r0, c0) * (1 - fc) + cell(r0, c0 + 1) * fc) * (1 - fr) + (cell(r0 + 1, c0) * (1 - fc) + cell(r0 + 1, c0 + 1) * fc) * fr;
    };
    const [east, north] = [read(grid.east) * way, read(grid.north)];
    const flat = Math.max(1e-6, Math.hypot(x, z));
    // (East along the ground; the grid's north is the frame's -y.)
    const [ex, ez] = [-z / flat, x / flat];
    wind[0] = east * ex + north * ((x * y) / flat);
    wind[1] = -north * flat;
    wind[2] = east * ez + north * ((z * y) / flat);
}
/* ================================================================== lightning */
/** Whether a flash lights the picture just drawn. */
const flashing = (state) => exports.INSIDE.on && state.storms.inside.age >= 0 && state.storms.inside.age < exports.LASTS;
exports.flashing = flashing;
/** A flash's light, `age` seconds in: up at once, falling, up again a little, gone. */
function flashLight(age) {
    if (age < 0 || age >= exports.LASTS)
        return 0;
    const again = age < 0.2 ? 0 : 0.7 * Math.exp((0.2 - age) / 0.13);
    return Math.max(Math.exp(-age / 0.09), again) * Math.min(1, (exports.LASTS - age) / 0.15);
}
/** Farther off than this (radians) a storm is round the world's side: its lightning is neither seen nor heard from low down. */
const IN_SIGHT = 0.7;
/** The world's one flash now: chosen as its moment comes, from its storms by their strength. Returns its light. */
function flashNow(storms, grid, view, sunX, sunZ, over, gone) {
    const { inside } = storms;
    if (!exports.INSIDE.flashes)
        return 0;
    if (view.still) {
        // (Reduced motion: a slow glow in the worst of them, up and down in eight seconds.)
        const worst = exports.clouds.reduce((a, b) => (a === null || b.worst > a.worst ? b : a), null);
        if (worst === null)
            return 0;
        Object.assign(inside.flash, { slot: -1, x: worst.x, y: worst.y, z: worst.z, bolt: false, power: worst.worst });
        return 0.22 * worst.worst * (0.5 + 0.5 * Math.sin((view.clock * Math.PI) / 4));
    }
    // One struck goes on in the reader's own seconds, however slow the air's clock is (and stands while that does).
    if (gone !== 0) {
        const before = inside.age;
        inside.age += Math.max(0, view.real - inside.real);
        if (before < 0 && inside.age >= 0)
            inside.count += 1;
    }
    inside.real = view.real;
    if (inside.age >= exports.LASTS) {
        const slot = Math.floor(view.clock / exports.SLOT);
        const late = view.clock - (slot + 0.5 * (0, sky_1.hash)(storms.key, slot, 61)) * exports.SLOT;
        // (Each moment once, never long after it, nor too soon after the last by the reader's own time.)
        if (inside.flash.slot === slot || late < 0 || late > 0.12 || Math.abs(view.real - inside.struck) < exports.GAP)
            return 0;
        const live = storms.list.filter((s) => !s.over && s.light > 0.5);
        const [w0, w1] = view.kind === 'gas' ? WORST.gas : WORST.ground;
        const strong = live.map((s) => clamp01((s.top - w0) / (w1 - w0)));
        // (Its strikes are shared out by strength, those in sight of you first: from inside one it is that one you see.)
        const near = live.map((s) => {
            const at = (0, storms_1.onGround)(s.x, s.y, s.z, grid, sunX, sunZ, view.globe);
            return Math.acos(Math.max(-1, Math.min(1, at.x * over[0] + at.y * over[1] + at.z * over[2]))) < IN_SIGHT;
        });
        const some = strong.some((one, n) => near[n] && one > 0.1);
        const weights = strong.map((one, n) => (some && !near[n] ? one * 0.1 : one));
        const most = Math.max(0, ...weights);
        if ((0, sky_1.hash)(storms.key, slot, 62) >= 0.15 + 0.85 * most || most <= 0.02)
            return 0;
        let pick = (0, sky_1.hash)(storms.key, slot, 63) * weights.reduce((a, b) => a + b, 0);
        const n = Math.max(0, weights.findIndex((weight) => (pick -= weight) <= 0));
        const s = live[n];
        // Somewhere in the storm's cloud, out of its eye.
        const at = (0, storms_1.onGround)(s.x, s.y, s.z, grid, sunX, sunZ, view.globe);
        const flat = Math.max(1e-6, Math.hypot(at.x, at.z));
        const [ax, az] = [-at.z / flat, at.x / flat];
        const [bx, by, bz] = [at.y * az, at.z * ax - at.x * az, -at.y * ax];
        const [turn, out] = [(0, sky_1.hash)(storms.key, slot, 64) * Math.PI * 2, s.size * (0.12 + 0.75 * (0, sky_1.hash)(storms.key, slot, 65))];
        const [c, d] = [Math.cos(turn) * out, Math.sin(turn) * out];
        const [x, y, z] = [at.x + ax * c + bx * d, at.y + by * d, at.z + az * c + bz * d];
        const l = Math.hypot(x, y, z);
        inside.flash = { slot, x: x / l, y: y / l, z: z / l, bolt: (0, sky_1.hash)(storms.key, slot, 66) < 0.6, power: 0.55 + 0.45 * strong[n] };
        inside.struck = view.real;
        inside.age = -LEAD;
    }
    return flashLight(inside.age) * inside.flash.power;
}
/* ================================================================== the sky far behind it */
/**
 * THE SKY FAR BEHIND (the galaxy's body, its stars, its clouds of gas) is a fifth of a picture's work, and in the thick of a storm, or by day down in the air, not a
 * cell of it is seen. So it is not worked out while that is so: every `AGAIN` pictures it is drawn all the same and looked for in what is left of the picture
 * (`farSkyLeft`; by day, or where the storm hides all but nothing of the sky: by night it shines through the air in ways of its own), and it comes back at once when the storm opens, or is out of sight.
 */
exports.FAR_SKY = { on: true, again: 40, wait: 12, day: -0.09, open: 0.07 };
/** A cell of it counts as seen from this many steps of 255 on, and so many of them may be. */
const FAR_SEEN = { by: 3, cells: 6 };
/** ...or, where the storm's cloud is all over the sky (it leaves at most this share of it open), a few specks of it, no brighter than this, may go (a share of the picture's cells): they were its stars, seen as grains in the cloud. */
const FAR_SPECKS = { open: 0.4, by: 12, share: 0.00035 };
/** Whether this picture goes without it. Asked once a picture, before any of it is drawn. */
function farSkyShut(state) {
    if (!exports.INSIDE.on || !state.features.omega)
        return false;
    const { far } = state.storms.inside;
    // (Only where the picture just before this was looked at through a storm.)
    if (!(Math.abs(state.clock - far.at) < 0.1))
        [far.shut, far.was] = [0, false];
    far.drawn = far.shut <= 0;
    if (!far.drawn)
        far.shut -= 1;
    return !far.drawn;
}
let farWas = new Uint32Array(0);
let farKept = null;
/** The picture with nothing on it yet but the sky far behind, kept to look for it later, when it is time to. */
function farSkyDrawn(state, pixels) {
    farKept = null;
    const { far } = state.storms.inside;
    if (!exports.INSIDE.on || !exports.FAR_SKY.on || !far.drawn || !(Math.abs(state.clock - far.at) < 0.1) || (far.wait -= 1) > 0)
        return;
    if (farWas.length !== pixels.length)
        farWas = new Uint32Array(pixels.length);
    farWas.set(pixels);
    farKept = state.storms;
}
/** How many of its cells can still be told, the planet and its air over it, and the storm (read off the grid) over them. */
function farSkyLeft(pixels, w, h, cols, by) {
    let seenOf = 0;
    for (let y = 0; y < h; y += 1) {
        const row = Math.round(y / STEP) * cols;
        for (let x = 0; x < w; x += 1) {
            const c = farWas[y * w + x];
            if (c === 0 || (c & 0xffffff) === 0 || c !== pixels[y * w + x])
                continue;
            const i = Math.round(x / STEP);
            const g = row + i;
            const [H, M] = todo[0][g] === TODO.done ? [hides[0][g], dims[0][g]] : [0, 0];
            const left = (1 - H) * DIM[Math.round(M * STEEPS) * 768 + 256 + 255] / 255;
            if (Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255) * left > by)
                seenOf += 1;
        }
    }
    return seenOf;
}
const makeNet = (n) => {
    const two = () => [new Float32Array(n), new Float32Array(n)];
    const wide = () => [new Float64Array(n), new Float64Array(n)];
    const small = () => [new Uint8Array(n), new Uint8Array(n)];
    const three = () => new Float64Array(3);
    return { room: n, hides: two(), tones: two(), dims: two(), bills: two(), deeps: wide(), froms: wide(), fars: new Float64Array(n), todo: small(), fines: two(), lows: two(), softs: small(), eye: three(), at: three(), across: three(), down: three() };
};
/** The four there are: the one shown before, the one shown next, the one in the making, and what is laid between the first two for this picture. */
let nets = [makeNet(0), makeNet(0), makeNet(0), makeNet(0)];
// The net at hand (`take`): being made, or shown.
let { hides, tones, dims, bills, deeps, froms, fars, todo, fines, lows, softs, eye, at, across, down } = nets[0];
function take(net) {
    ({ hides, tones, dims, bills, deeps, froms, fars, todo, fines, lows, softs, eye, at, across, down } = net);
}
/** The view of the picture being drawn: what is shown is looked at from here. */
const VIEW = { eye: new Float64Array(3), at: new Float64Array(3), across: new Float64Array(3), down: new Float64Array(3) };
const takeView = () => {
    ({ eye, at, across, down } = VIEW);
};
/** This picture's own: the lightning in the cloud, the ground lit by a near flash (over a half, lit), the skyline. */
let glows = [new Float32Array(0), new Float32Array(0)];
let struck = new Float32Array(0);
let skyline = new Float64Array(0);
/** A place on the grid: not needed; to be looked at; no storm's cloud near its line; beside one that has (its tone is read with it); cloud, found; cloud, done. */
const TODO = { none: 0, wanted: 1, clear: 2, beside: 3, cloud: 4, done: 5 };
function room(n, cols) {
    if (skyline.length < cols)
        skyline = new Float64Array(cols);
    if (nets[0].room >= n)
        return;
    nets = nets.map(() => makeNet(n));
    KEPT.of = null;
    [glows, struck] = [[new Float32Array(n), new Float32Array(n)], new Float32Array(n)];
}
/** Whose nets are kept, how many of its pictures have gone by between the two shown, over how many, and the one in the making; how much work the last was; and the view it was all last looked at from. */
const KEPT = {
    of: null, w: 0, h: 0, real: NaN,
    part: 0, parts: 1, /** Only one of the two is there yet. */ single: true, /** The cloud races by, picture after picture of this same sky. */ raced: false, making: null, work: 0, spent: 0, quota: Infinity,
    mid: new Float64Array(3), offs: new Float64Array(9),
};
/**
 * How many pictures a net is made and shown over, by how fast the cloud goes by (cells a picture, where it is nearest): drifting, four; quicker, two. Racing by,
 * every picture has its own: between two that far apart it would come and go, not move.
 */
exports.SHARED = { most: 4, slow: 1.8, fast: 12 };
/** The lightning's shadows on the ground: whose flash, and which rows are looked at again next. */
const LIT_GROUND = { of: null, slot: NaN, turn: 0 };
/** For the check: the grid spoiled, so a cell read off a place no look has filled since shows (as black). */
const spoil = () => {
    KEPT.of = LIT_GROUND.of = null;
    for (const net of nets)
        for (const field of [...net.hides, ...net.tones, ...net.dims, ...net.bills])
            field.fill(NaN);
    for (const field of [...glows, struck])
        field.fill(NaN);
};
exports.spoil = spoil;
const INK = new Uint32Array(TONES + LIT);
const DIM = new Uint8Array((STEEPS + 1) * 3 * 256);
let dimAs = '';
/** (As the last picture had it: the checks and the films read it.) */
exports.FELT = { round: 0, storm: 0, lit: 0, far: 1 };
/**
 * The storms of the planet just drawn, looked through (from low down) and flashing on its night side (from high up). Goes over the planet, its
 * ground and its sky, under the storms' rings and names. Answers what it is like where you are.
 */
function drawInside(storms, grid, pixels, w, h, view) {
    const { inside } = storms;
    exports.FELT.round = exports.FELT.storm = exports.FELT.lit = 0;
    exports.FELT.far = 1;
    const f = view.frame;
    const sunX = f[0] * view.lx + f[1] * view.ly + f[2] * view.lz;
    const sunY = f[3] * view.lx + f[4] * view.ly + f[5] * view.lz;
    const sunZ = f[6] * view.lx + f[7] * view.ly + f[8] * view.lz;
    const gas = view.kind === 'gas';
    const tall = gas ? TALL_GAS : TALL;
    // THE VIEW: where the eye is and where each cell looks, in the planet's frame.
    takeView();
    const b = view.camera;
    const low = b !== null || view.rays !== null;
    if (b !== null) {
        // (Your flight's own height, not TERRAIN's over the hill under you: that steps as finer ground is made, and all the cloud would jump with it.)
        eye.set([b.px, b.py, b.pz]);
        const k = Math.tan(view.fovHalf) / (h / 2);
        across.set([b.rx * k, b.ry * k, b.rz * k]);
        down.set([b.dx * k, b.dy * k, b.dz * k]);
        at.set([b.fx, b.fy, b.fz]);
        for (let n = 0; n < 3; n += 1)
            at[n] -= across[n] * (w / 2) + down[n] * (h / 2);
    }
    else if (view.rays !== null) {
        eye.set(view.rays.eye);
        across.set(view.rays.across);
        down.set(view.rays.down);
        at.set(view.rays.at);
    }
    else
        eye.set([-f[2] * 9, -f[5] * 9, -f[8] * 9]);
    const D = Math.hypot(eye[0], eye[1], eye[2]);
    const [ux, uy, uz] = [eye[0] / D, eye[1] / D, eye[2] / D];
    const gone = view.clock - inside.clock;
    inside.clock = view.clock;
    gather(storms, grid, view, sunX, sunZ, ux, uy, uz, gone);
    const light = flashNow(storms, grid, view, sunX, sunZ, [ux, uy, uz], gone);
    // THE WIND carries the cloud on: what it has blown since the picture before, however TIME goes (a jump of the clock carries nothing).
    windAt(grid, ux, uy, uz, sunX, sunZ, view.globe);
    const speed = Math.hypot(wind[0], wind[1], wind[2]);
    const ease = Number.isNaN(inside.way[0]) ? 1 : Math.min(1, Math.abs(gone) * 0.5) || 0;
    if (speed > 1e-4)
        for (let n = 0; n < 3; n += 1)
            inside.way[n] = Number.isNaN(inside.way[n]) ? wind[n] / speed : inside.way[n] + (wind[n] / speed - inside.way[n]) * ease;
    const high = D - 1;
    const under = low ? 1 - smooth(0.72, 1.12, high / tall) : 0;
    let round = 0;
    for (const c of exports.clouds)
        round = Math.max(round, c.worst * standing(c, c.off));
    // THE CLOUD GOES WITH ITS STORM over the ground (the one most round you), and the wind blows it on from there: else, riding one across a turning world, all of it would stream past.
    let mine = null;
    for (const c of exports.clouds)
        if (mine === null || c.worst * (1.5 - c.off) > mine.worst * (1.5 - mine.off))
            mine = c;
    if (mine !== null) {
        const now = [mine.x, mine.y, mine.z];
        if (inside.whose === mine.name)
            for (let n = 0; n < 3; n += 1)
                inside.carried[n] += now[n] - inside.stood[n];
        inside.whose = mine.name;
        inside.stood = [...now];
    }
    let storm = 0;
    for (const c of exports.clouds)
        storm = Math.max(storm, c.worst * (1 - smooth(EDGES[0], EDGES[2], c.off / c.size)));
    if (Math.abs(gone) < 1)
        for (let n = 0; n < 3; n += 1)
            inside.blown[n] += Number.isNaN(inside.way[n]) ? 0 : inside.way[n] * gone * (0.35 + 0.35 * storm + 0.5 * Math.min(1, speed / 0.3));
    if (light > 0) {
        const flash = inside.flash;
        const off = Math.acos(Math.max(-1, Math.min(1, flash.x * ux + flash.y * uy + flash.z * uz)));
        exports.FELT.lit = off < IN_SIGHT ? light : 0;
        exports.FELT.far = clamp01(off / (tall * 9));
    }
    exports.FELT.round = round * under;
    exports.FELT.storm = storm * under;
    if (light > 0.02 && under < 1)
        flashFromAbove(storms, pixels, w, h, view, light * (1 - under), sunX, sunY, sunZ);
    if (under <= 0 || exports.clouds.length === 0 || !low) {
        // (Not the first pictures of a page: they have enough to make ready.)
        if (exports.PRACTICE.left > 0 && storms.list.length > 0 && exports.clouds.length > 0 && (exports.PRACTICE.left -= 1) < exports.PRACTICE.times)
            practise(view, w, h);
        return exports.FELT;
    }
    look(storms, pixels, w, h, view, { tall, D, ux, uy, uz, high, under, light, sun: sunX * ux + sunY * uy + sunZ * uz });
    fall(storms, pixels, w, h, view, exports.FELT.round, { ux, uy, uz, sun: sunX * ux + sunY * uy + sunZ * uz });
    return exports.FELT;
}
/** The farthest a storm's ragged edge can reach (shares of its size), with room to spare for the round of the world. */
const REACH = EDGES[2] * 1.26 * 1.1;
/** How much of a line of sight (`near` to `far` along the ground) lies within `r` of a storm's middle, which it passes `aside` (squared) off, `along` on. */
function chord(r, aside, along, near, far, flat) {
    const q = r * r - aside;
    if (q <= 0)
        return 0;
    const s = Math.sqrt(q);
    // (Thin at its very edge: a bank of cloud, not the side of a drum.)
    return (Math.max(0, Math.min(far, along + s) - Math.max(near, along - s)) / flat) * smooth(0, 0.9, q / (r * r));
}
/** How fine the cloud may be between two places of the wide grid, and how far those about a place may differ (in tones; in shares hidden, dimmed, lit), for it to be read off them. */
exports.SOFT = { fine: 0.5, tone: 1.5, share: 0.16, far: 0.12 };
/** ...and how many times that where nobody could tell: the cloud is racing by, or these are the first pictures a page draws of any, on a storm's faint edge. */
exports.LOOSE = { racing: 3, first: 30, pictures: 12 };
const EASE = { by: 1, made: 0 };
/** Whether the cloud is soft, and all but the same, over a square of the wide grid, its corner `g`: then its four corners say all there is to say of it. */
function isSoft(k, g, cols) {
    const what = todo[k];
    const b = g + 2;
    const c = g + 2 * cols;
    const d = c + 2;
    if (what[g] !== TODO.done || what[b] !== TODO.done || what[c] !== TODO.done || what[d] !== TODO.done)
        return false;
    const F = fines[k];
    if (Math.max(F[g], F[b], F[c], F[d]) > exports.SOFT.fine * EASE.by)
        return false;
    if (apart(tones[k], g, b, c, d) > exports.SOFT.tone * EASE.by || apart(hides[k], g, b, c, d) > exports.SOFT.share * EASE.by || apart(dims[k], g, b, c, d) > exports.SOFT.share * EASE.by)
        return false;
    if (k === 0)
        return true;
    // (A hill between them, or a valley: looked at itself. And all of it land, to its last cell.)
    const mean = (fars[g] + fars[b] + fars[c] + fars[d]) / 4;
    // (A giant's round is as smooth between them as at them.)
    const by = Number.isNaN(fars[g + 1]) ? 2 : 1;
    for (let j = 0; j <= 2; j += by)
        for (let i = 0; i <= 2; i += by)
            if (!(Math.abs(fars[g + j * cols + i] - mean) <= exports.SOFT.far * mean))
                return false;
    return true;
}
function apart(F, a, b, c, d) {
    let low = F[a];
    let high = low;
    if (F[b] < low)
        low = F[b];
    else if (F[b] > high)
        high = F[b];
    if (F[c] < low)
        low = F[c];
    else if (F[c] > high)
        high = F[c];
    if (F[d] < low)
        low = F[d];
    else if (F[d] > high)
        high = F[d];
    return high - low;
}
/** How far two places of the wide grid may differ in how deep the cloud is there (as a share of what it hides), where the eye's wall is, how dim it is, for one between them to be read off them. */
const EASY = { deep: 0.35, from: 0.004, dim: 0.12, far: 0.12 };
/** A place between two of the wide grid (or in the middle of four, then two across it): how deep the cloud is, where the wall is, how dim: read off them if they are near enough the same. */
function eased(k, g, a, b, thickness) {
    if (todo[k][a] !== TODO.done || todo[k][b] !== TODO.done)
        return false;
    const [D, F, M] = [deeps[k], froms[k], dims[k]];
    if (Math.abs(D[a] - D[b]) * thickness > EASY.deep || Math.abs(F[a] - F[b]) > EASY.from || Math.abs(M[a] - M[b]) > EASY.dim)
        return false;
    if (k === 1) {
        const mean = (fars[a] + fars[b]) / 2;
        if (Number.isNaN(fars[g]))
            fars[g] = mean;
        if (!(Math.abs(fars[a] - fars[b]) <= EASY.far * mean && Math.abs(fars[g] - mean) <= EASY.far * mean))
            return false;
    }
    D[g] = (D[a] + D[b]) / 2;
    F[g] = (F[a] + F[b]) / 2;
    M[g] = (M[a] + M[b]) / 2;
    lows[k][g] = (lows[k][a] + lows[k][b]) / 2;
    todo[k][g] = TODO.cloud;
    return true;
}
/** A place half way between two of the wide grid, on the side of a soft square: read off them, so that the squares on both its sides meet there. */
function halfWay(k, g, a, b) {
    if (todo[k][g] !== TODO.wanted)
        return;
    hides[k][g] = (hides[k][a] + hides[k][b]) / 2;
    dims[k][g] = (dims[k][a] + dims[k][b]) / 2;
    tones[k][g] = (tones[k][a] + tones[k][b]) / 2;
    bills[k][g] = (bills[k][a] + bills[k][b]) / 2;
    // (A giant's way to the ground is known only where it was looked along.)
    if (k === 1 && Number.isNaN(fars[g]))
        fars[g] = (fars[a] + fars[b]) / 2;
    todo[k][g] = TODO.done;
}
/** What a lit cloud's ink is as a flash lights the ground (this picture's). */
const FLASH = { is: 0 };
/** ...and how bright it is just now. */
const STRIKE = { light: 0 };
/** Whether a square of the grid, its corner `g`, has anything to show: less than this and the picture is left as it is. */
const LEAST = 0.02;
/** The dither's share of each reading, in whole numbers (`ONE` to a step): of how much is hidden or dimmed, of the tone, of a flash's light. */
const ONE = 1 << 16;
const BAYER_STEP = Int32Array.from(BAYER, (b) => Math.round((b * 0.9 + 0.5) * ONE));
const BAYER_TONE = Int32Array.from(BAYER, (b) => Math.round((b * 0.3 + 0.5) * ONE));
const BAYER_LIT = Int32Array.from(BAYER, (b) => Math.round(b * ONE));
/** How much of the flash's ink the ground takes at each step of its light (1024ths), and from how much light on. */
const HITS = 8;
const HIT_PART = Int32Array.from({ length: HITS + 1 }, (_, n) => Math.round(Math.min(0.26, (n / 8) * 0.36) * 1024));
const HIT_LEAST = Math.round(0.06 * 8 * ONE);
const LEAST_STEP = Math.round(LEAST * STEEPS * ONE);
/** The inks for `square`, of every tone, as red and blue together and green alone, by how many sixteenths of them are laid on. */
const INK_RB = new Int32Array((TONES + LIT) * (STEEPS + 1));
const INK_G = new Int32Array((TONES + LIT) * (STEEPS + 1));
/**
 * One square of the grid's cells, `side` wide, from the sky's field (0) or the ground's (1), read off its corners (`g`, `gb` beside it, `gc` below). `lineA`, `lineB`:
 * the skyline at its two sides, where it goes through it (NaN: it doesn't). In whole numbers, by steps along and down: this is done for every cell of a stormy picture.
 */
function square(pixels, w, k, g, gb, gc, side, x0, x1, y0, y1, lineA, lineB, glowOn, struckNow) {
    const gd = gc + gb - g;
    const H = hides[k];
    const M = dims[k];
    const [ha, hb, hc, hd] = [H[g], H[gb], H[gc], H[gd]];
    const [ma, mb, mc, md] = [M[g], M[gb], M[gc], M[gd]];
    // (With nothing of the storm at its corners it is left as it is.)
    if (ha < LEAST && hb < LEAST && hc < LEAST && hd < LEAST && ma < LEAST && mb < LEAST && mc < LEAST && md < LEAST)
        return;
    const T = tones[k];
    const per = 1 / side;
    const both = per * per;
    const many = STEEPS * ONE;
    // How each goes along, down, and along as it goes down; and the first cell's, half a cell in.
    let hBy = (hb - ha) * per * many;
    const hDown = (hc - ha) * per * many;
    const hTurn = ((ha - hb - hc + hd) * both * many) | 0;
    let hRow = (ha * many + (hBy + hDown) / 2 + hTurn / 4) | 0;
    hBy = (hBy + hTurn / 2) | 0;
    const hNext = (hDown + hTurn / 2) | 0;
    let mBy = (mb - ma) * per * many;
    const mDown = (mc - ma) * per * many;
    const mTurn = ((ma - mb - mc + md) * both * many) | 0;
    let mRow = (ma * many + (mBy + mDown) / 2 + mTurn / 4) | 0;
    mBy = (mBy + mTurn / 2) | 0;
    const mNext = (mDown + mTurn / 2) | 0;
    let tBy = (T[gb] - T[g]) * per * ONE;
    const tDown = (T[gc] - T[g]) * per * ONE;
    const tTurn = ((T[g] - T[gb] - T[gc] + T[gd]) * both * ONE) | 0;
    let tRow = (T[g] * ONE + (tBy + tDown) / 2 + tTurn / 4) | 0;
    tBy = (tBy + tTurn / 2) | 0;
    const tNext = (tDown + tTurn / 2) | 0;
    const split = !Number.isNaN(lineA);
    const G = glows[k];
    // (Nor is there more to do than in any other where the flash adds nothing.)
    const strikes = struckNow && Math.max(struck[g], struck[gb], struck[gc], struck[gd]) * STRIKE.light > 0.06;
    if (split || strikes) {
        const lit = glowOn ? (TONES + LIT) * ONE : 0;
        const flash = FLASH.is;
        for (let y = y0; y < y1; y += 1, hRow += hNext, hBy += hTurn, mRow += mNext, mBy += mTurn, tRow += tNext, tBy += tTurn) {
            const ty = (y - y0 + 0.5) * per;
            const la = G[g] + (G[gc] - G[g]) * ty;
            const lb = G[gb] + (G[gd] - G[gb]) * ty - la;
            const sa = strikes ? struck[g] + (struck[gc] - struck[g]) * ty : 0;
            const sBy = strikes ? (struck[gb] + (struck[gd] - struck[gb]) * ty - sa) * per * 8 * ONE * STRIKE.light : 0;
            const sRow = sa * 8 * ONE * STRIKE.light + sBy / 2;
            const by = (y & 3) << 2;
            for (let x = x0, o = y * w + x0; x < x1; x += 1, o += 1) {
                const tx = (x - x0 + 0.5) * per;
                if (split && (y + 0.5 >= lineA + (lineB - lineA) * tx) !== (k === 1))
                    continue;
                const hid = hRow + hBy * (x - x0);
                const dim = mRow + mBy * (x - x0);
                if (hid < LEAST_STEP && dim < LEAST_STEP)
                    continue;
                const b = (x & 3) + by;
                const c = pixels[o];
                const ds = ((dim + BAYER_STEP[b]) >> 16) * 768;
                let r = DIM[ds + (c & 255)];
                let gr = DIM[ds + 256 + ((c >>> 8) & 255)];
                let bl = DIM[ds + 512 + ((c >>> 16) & 255)];
                if (strikes) {
                    // The ground by lightning: lit or in shadow, with nothing between.
                    const hit = (sRow + sBy * (x - x0)) | 0;
                    if (hit > HIT_LEAST) {
                        const level = (hit + BAYER_STEP[b]) >> 16;
                        const part = level > HITS ? HIT_PART[HITS] : HIT_PART[level];
                        r += (((flash & 255) - r) * part) >> 10;
                        gr += ((((flash >>> 8) & 255) - gr) * part) >> 10;
                        bl += ((((flash >>> 16) & 255) - bl) * part) >> 10;
                    }
                }
                let n = (tRow + tBy * (x - x0) + BAYER_TONE[b]) >> 16;
                n = n < 0 ? 0 : n >= TONES ? TONES - 1 : n;
                const glow = ((la + lb * tx) * lit) | 0;
                if (glow > GLOW_LEAST) {
                    const more = (glow + BAYER_LIT[b]) >> 16;
                    if (more > 0)
                        n = n + more < TONES + LIT ? n + more : TONES + LIT - 1;
                }
                // (Red and blue at once, then green: sixteenths, `STEEPS`.)
                const steps = (hid + BAYER_STEP[b]) >> 16;
                const less = STEEPS - steps;
                const ink = n * (STEEPS + 1) + steps;
                pixels[o] = 0xff000000 | ((((r | (bl << 16)) * less + INK_RB[ink]) >>> 4) & 0xff00ff) | (((gr * less + INK_G[ink]) << 4) & 0xff00);
            }
        }
    }
    else if (glowOn && (G[g] > 0.03 || G[gb] > 0.03 || G[gc] > 0.03 || G[gd] > 0.03)) {
        const lit = (TONES + LIT) * ONE;
        let lBy = (G[gb] - G[g]) * per * lit;
        const lDown = (G[gc] - G[g]) * per * lit;
        const lTurn = ((G[g] - G[gb] - G[gc] + G[gd]) * both * lit) | 0;
        let lRow = (G[g] * lit + (lBy + lDown) / 2 + lTurn / 4) | 0;
        lBy = (lBy + lTurn / 2) | 0;
        const lNext = (lDown + lTurn / 2) | 0;
        for (let y = y0; y < y1; y += 1, hRow += hNext, hBy += hTurn, mRow += mNext, mBy += mTurn, tRow += tNext, tBy += tTurn, lRow += lNext, lBy += lTurn) {
            // (Cloud lit from inside: as below, with the flash's own steps.)
            let hid = hRow;
            let dim = mRow;
            let tone = tRow;
            let glow = lRow;
            const by = (y & 3) << 2;
            for (let x = x0, o = y * w + x0; x < x1; x += 1, o += 1, hid += hBy, dim += mBy, tone += tBy, glow += lBy) {
                if (hid < LEAST_STEP && dim < LEAST_STEP)
                    continue;
                const b = (x & 3) + by;
                const c = pixels[o];
                const step = BAYER_STEP[b];
                const ds = ((dim + step) >> 16) * 768;
                let n = (tone + BAYER_TONE[b]) >> 16;
                n = n < 0 ? 0 : n >= TONES ? TONES - 1 : n;
                if (glow > GLOW_LEAST) {
                    const more = (glow + BAYER_LIT[b]) >> 16;
                    if (more > 0)
                        n = n + more < TONES + LIT ? n + more : TONES + LIT - 1;
                }
                const steps = (hid + step) >> 16;
                const less = STEEPS - steps;
                const ink = n * (STEEPS + 1) + steps;
                pixels[o] = 0xff000000 | ((((DIM[ds + (c & 255)] | (DIM[ds + 512 + ((c >>> 16) & 255)] << 16)) * less + INK_RB[ink]) >>> 4) & 0xff00ff) | (((DIM[ds + 256 + ((c >>> 8) & 255)] * less + INK_G[ink]) << 4) & 0xff00);
            }
        }
    }
    else
        for (let y = y0; y < y1; y += 1, hRow += hNext, hBy += hTurn, mRow += mNext, mBy += mTurn, tRow += tNext, tBy += tTurn) {
            // (The same, with no flash and no skyline to ask after: nearly all of them.)
            let hid = hRow;
            let dim = mRow;
            let tone = tRow;
            const by = (y & 3) << 2;
            for (let x = x0, o = y * w + x0; x < x1; x += 1, o += 1, hid += hBy, dim += mBy, tone += tBy) {
                if (hid < LEAST_STEP && dim < LEAST_STEP)
                    continue;
                const b = (x & 3) + by;
                const c = pixels[o];
                const step = BAYER_STEP[b];
                const ds = ((dim + step) >> 16) * 768;
                let n = (tone + BAYER_TONE[b]) >> 16;
                n = n < 0 ? 0 : n >= TONES ? TONES - 1 : n;
                const steps = (hid + step) >> 16;
                const less = STEEPS - steps;
                const ink = n * (STEEPS + 1) + steps;
                pixels[o] = 0xff000000 | ((((DIM[ds + (c & 255)] | (DIM[ds + 512 + ((c >>> 16) & 255)] << 16)) * less + INK_RB[ink]) >>> 4) & 0xff00ff) | (((DIM[ds + 256 + ((c >>> 8) & 255)] * less + INK_G[ink]) << 4) & 0xff00);
            }
        }
    exports.WORK.cells += (x1 - x0) * (y1 - y0);
}
const GLOW_LEAST = Math.round(0.03 * (TONES + LIT) * ONE);
/** How many pictures the next net is shared among: see `SHARED`. One: there is none to go on from, or it goes by too fast. None: this very moment has been drawn. */
function partsOf(inside, w, h, real, tall, high, cell) {
    const same = KEPT.of === inside && KEPT.w === w && KEPT.h === h && Math.abs(real - KEPT.real) < 0.1;
    let most = 0;
    for (let n = 0; n < 3; n += 1) {
        const mid = at[n] + (across[n] * w) / 2 + (down[n] * h) / 2;
        most += (mid - KEPT.mid[n]) ** 2;
        KEPT.mid[n] = mid;
    }
    most = Math.sqrt(most) / cell;
    for (let d = 0; d < DECKS.length; d += 1) {
        let moved = 0;
        for (let n = 0; n < 3; n += 1) {
            const off = eye[n] - inside.carried[n] - inside.blown[n] * DECKS[d].speed * (tall / TALL);
            moved += (off - KEPT.offs[d * 3 + n]) ** 2;
            KEPT.offs[d * 3 + n] = off;
        }
        // (At the height of a deck you are in it, and it is not drawn.)
        const over = Math.abs(high / tall - DECKS[d].at);
        if (over > 0.04)
            most = Math.max(most, Math.sqrt(moved) / (Math.max(over * tall * 2.5, 0.004) * cell));
    }
    const was = KEPT.real;
    [KEPT.w, KEPT.h, KEPT.real] = [w, h, real];
    const parts = !same ? 1 : most === 0 && real === was ? 0 : most <= exports.SHARED.slow ? exports.SHARED.most : most <= exports.SHARED.fast ? Math.min(2, exports.SHARED.most) : 1;
    KEPT.raced = parts === 1 && real > was && real - was < 0.1;
    if (parts === 1)
        KEPT.making = null;
    return parts;
}
/** What lies `part` of the way from one net to the next, into `out`. A place only one of them has is as that one has it. */
function between(from, to, part, out, size) {
    for (let k = 0; k < 2; k += 1) {
        const [a, b, o] = [from.todo[k], to.todo[k], out.todo[k]];
        const [ha, hb, ho] = [from.hides[k], to.hides[k], out.hides[k]];
        const [ma, mb, mo] = [from.dims[k], to.dims[k], out.dims[k]];
        const [ta, tb, tone] = [from.tones[k], to.tones[k], out.tones[k]];
        const [ba, bb, bo] = [from.bills[k], to.bills[k], out.bills[k]];
        const [sa, sb, so] = [from.softs[k], to.softs[k], out.softs[k]];
        for (let g = 0; g < size; g += 1) {
            const [is, was] = [b[g], a[g]];
            so[g] = sa[g] & sb[g];
            if (is === TODO.none && was === TODO.none) {
                o[g] = TODO.none;
                continue;
            }
            // (Where one of them has no cloud, it comes or goes; its tone is the other's.)
            const t = is === TODO.none ? 0 : was === TODO.none ? 1 : part;
            const tinted = is !== TODO.done ? 0 : was !== TODO.done ? 1 : t;
            ho[g] = t === 1 ? hb[g] : t === 0 ? ha[g] : ha[g] + (hb[g] - ha[g]) * t;
            mo[g] = t === 1 ? mb[g] : t === 0 ? ma[g] : ma[g] + (mb[g] - ma[g]) * t;
            tone[g] = tinted === 1 ? tb[g] : tinted === 0 ? ta[g] : ta[g] + (tb[g] - ta[g]) * tinted;
            bo[g] = tinted === 1 ? bb[g] : tinted === 0 ? ba[g] : ba[g] + (bb[g] - ba[g]) * tinted;
            o[g] = is === TODO.done || was === TODO.done ? TODO.done : TODO.clear;
        }
    }
    for (let g = 0; g < size; g += 1)
        out.fars[g] = to.todo[1][g] !== TODO.none ? to.fars[g] : from.fars[g];
}
/** The net at hand carried on to this picture's skyline, where that has moved past what was looked at: as the nearest place above it (the sky) or below (the land). */
function upToSkyline(cols, rows) {
    for (let i = 0; i < cols; i += 1) {
        const line = Math.min(skyline[i], skyline[Math.max(0, i - 1)], skyline[Math.min(cols - 1, i + 1)]);
        const foot = Math.max(skyline[i], skyline[Math.max(0, i - 1)], skyline[Math.min(cols - 1, i + 1)]);
        let good = -1;
        for (let j = 0, g = i; j < rows && j * STEP < foot + STEP; j += 1, g += cols)
            good = asBeside(0, g, good);
        good = -1;
        for (let j = rows - 1, g = j * cols + i; j >= 0 && j * STEP > line - STEP; j -= 1, g -= cols)
            good = asBeside(1, g, good);
    }
}
function asBeside(k, g, good) {
    if (todo[k][g] !== TODO.none)
        return g;
    hides[k][g] = good < 0 ? 0 : hides[k][good];
    dims[k][g] = good < 0 ? 0 : dims[k][good];
    tones[k][g] = good < 0 ? 3 : tones[k][good];
    bills[k][g] = good < 0 ? 0 : bills[k][good];
    if (k === 1)
        fars[g] = good < 0 ? 1 : fars[good];
    todo[k][g] = good < 0 ? TODO.clear : todo[k][good];
    return good;
}
/**
 * LIGHTNING FROM INSIDE, over the net at hand: the nearer a look passes it the brighter, its billows showing. The cloud is as it was: only what lights it is new.
 * How near is asked on the wide grid and read between.
 */
function lightning(cols, rows, L, s, from, goesIn, goesOut) {
    const [sx, sy, sz] = s;
    for (let k = 0; k < 2; k += 1) {
        const what = todo[k];
        const G = glows[k];
        const B = bills[k];
        const shape = (i, j, g) => {
            const [x, y] = [i * STEP, j * STEP];
            let nx = at[0] + across[0] * x + down[0] * y;
            let ny = at[1] + across[1] * x + down[1] * y;
            let nz = at[2] + across[2] * x + down[2] * y;
            const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
            nx *= l;
            ny *= l;
            nz *= l;
            const bb = (nx * L.ux + ny * L.uy + nz * L.uz) * L.D;
            const start = goesIn(bb);
            if (start < 0)
                return 0;
            const toward = Math.max(0, Math.min(goesOut(k, bb, k === 1 ? fars[g] : Infinity, start), sx * nx + sy * ny + sz * nz));
            const miss = ((sx - nx * toward) ** 2 + (sy - ny * toward) ** 2 + (sz - nz * toward) ** 2) / (L.tall * L.tall);
            return from * (0.8 / (1 + miss * 3.2) + 0.12);
        };
        for (let j = 0; j < rows; j += 2)
            for (let i = 0, g = j * cols; i < cols; i += 2, g += 2)
                if (what[g] === TODO.done)
                    G[g] = shape(i, j, g);
        for (let j = 0; j < rows; j += 1)
            for (let i = 1 - (j & 1), g = j * cols + i, by = 1 + ((j + 1) & 1); i < cols; i += by, g += by) {
                if (what[g] !== TODO.done)
                    continue;
                const off = (i & 1) + (j & 1) * cols;
                G[g] = i + 1 < cols && j + 1 < rows && what[g - off] === TODO.done && what[g + off] === TODO.done ? (G[g - off] + G[g + off]) / 2 : shape(i, j, g);
            }
        for (let g = 0; g < cols * rows; g += 1)
            if (what[g] === TODO.done)
                G[g] = Math.max(0, G[g] * (0.75 + 1.5 * B[g])) * L.under;
            else if (what[g] !== TODO.none)
                G[g] = 0;
    }
}
function look(storms, pixels, w, h, view, L) {
    const { inside } = storms;
    const { tall, D, ux, uy, uz, high, under, light } = L;
    // Whether any of it can be in sight at all: a storm past the horizon is not.
    const sight = Math.sqrt(2 * Math.max(0, high)) + Math.sqrt(2 * tall);
    const list = exports.clouds.filter((c) => c.off < c.size * EDGES[2] + sight);
    if (list.length === 0)
        return;
    // THE INKS: cloud lit by the day that comes through it, faint blue-grey by night; and lit from inside.
    const day = 0.24 + 0.76 * smooth(-0.1, 0.3, L.sun);
    const filter = filterOf(view.kind, view.colour);
    const pale = [view.white & 255, (view.white >>> 8) & 255, (view.white >>> 16) & 255];
    const night = [0.8, 0.95, 1.15];
    const nightly = 1 - smooth(-0.1, 0.12, L.sun);
    const inkOf = (part) => {
        const c = pale.map((p, n) => Math.min(255, p * filter[n] * (1 + (night[n] - 1) * nightly) * day * part));
        return (0, engine_1.pixel)(c[0] | 0, c[1] | 0, c[2] | 0);
    };
    const darkest = 0.36;
    for (let n = 0; n < TONES; n += 1)
        INK[n] = inkOf(darkest + (0.86 * n) / (TONES - 1));
    // (Never white: at its brightest a flash is under what the same sky is on a clear day.)
    const flash = (0, engine_1.mix)(inkOf(1.8 / day), (0, engine_1.pixel)(198, 210, 218), 0.46);
    FLASH.is = flash;
    for (let n = 0; n < LIT; n += 1)
        INK[TONES + n] = (0, engine_1.mix)(INK[TONES - 1], flash, (n + 1) / LIT);
    for (let n = 0; n < TONES + LIT; n += 1)
        for (let s = 0; s <= STEEPS; s += 1) {
            INK_RB[n * (STEEPS + 1) + s] = (INK[n] & 0xff00ff) * s;
            INK_G[n * (STEEPS + 1) + s] = ((INK[n] >>> 8) & 255) * s;
        }
    // (The hour and the storm change it slowly: made again only when it would be another.)
    const hour = Math.round(nightly * 256) / 256;
    const as = `${hour} ${filter[0]} ${filter[1]} ${filter[2]}`;
    for (let s = 0; s <= STEEPS && as !== dimAs; s += 1)
        for (let c = 0; c < 3; c += 1) {
            const left = 1 - (s / STEEPS) * (1 - Math.min(1, filter[c] * 1.25)) * (1 - 0.6 * hour);
            for (let v = 0; v < 256; v += 1)
                DIM[(s * 3 + c) * 256 + v] = Math.round(v * left);
        }
    dimAs = as;
    const cols = Math.ceil(w / STEP) + 1;
    const rows = Math.ceil(h / STEP) + 1;
    room(cols * rows, cols);
    const cc = D * D - 1;
    const ground = view.ground;
    const perCol = ground === null ? 1 : ((ground.us[1] - ground.us[0]) * h) / 2;
    const perRow = ground === null ? 1 : ((ground.vs[1] - ground.vs[0]) * h) / 2;
    const meets = (x, y) => {
        const dx = at[0] + across[0] * x + down[0] * y;
        const dy = at[1] + across[1] * x + down[1] * y;
        const dz = at[2] + across[2] * x + down[2] * y;
        const bb = eye[0] * dx + eye[1] * dy + eye[2] * dz;
        return bb < 0 && bb * bb >= cc * (dx * dx + dy * dy + dz * dz);
    };
    // THE SKYLINE, column by column: TERRAIN's own, hills and all, else the round of the world.
    for (let i = 0; i < cols; i += 1) {
        const x = i * STEP;
        if (ground !== null) {
            const c = Math.max(0, Math.min(ground.grid.cols - 1.001, x / perCol));
            const [a, z] = [ground.grid.top[c | 0], ground.grid.top[(c | 0) + 1]];
            const top = a === Infinity ? z : z === Infinity ? a : a + (z - a) * (c - (c | 0));
            skyline[i] = top === Infinity ? h + STEP * 2 : top * (h / 2) + h / 2 - 0.5;
            continue;
        }
        if (!meets(x, h - 0.5))
            skyline[i] = h + STEP * 2;
        else if (meets(x, 0))
            skyline[i] = -1;
        else {
            let [up, dn] = [0, h - 0.5];
            for (let n = 0; n < 12; n += 1) {
                const mid = (up + dn) / 2;
                if (meets(x, mid))
                    dn = mid;
                else
                    up = mid;
            }
            skyline[i] = dn;
        }
    }
    /** How far TERRAIN's ground is through a place on the screen; NaN: it met none there. */
    const groundFar = (x, y) => {
        if (ground === null)
            return NaN;
        const g = ground.grid;
        const r = Math.max(0, Math.min(g.rows - 1, Math.round(y / perRow)));
        const c = Math.max(0, Math.min(g.cols - 1.001, x / perCol));
        const k = r * g.cols + (c | 0);
        const [a, z] = [g.hit[k] === 1, g.hit[k + 1] === 1];
        return a && z && Math.abs(g.t[k + 1] - g.t[k]) < 0.25 * g.t[k] ? g.t[k] + (g.t[k + 1] - g.t[k]) * (c - (c | 0)) : a ? g.t[k] : z ? g.t[k + 1] : NaN;
    };
    const worst = list.reduce((most, c) => Math.max(most, c.worst), 0);
    // (Over a giant you look down from higher: thinner, so its belts can still be told.)
    // (Where you are, and all else, as the cloud has it: less what its storm has carried it.)
    const [cx, cy, cz] = inside.carried;
    const [ox, oy, oz] = [eye[0] - cx, eye[1] - cy, eye[2] - cz];
    const thickness = (THICK + THICKER * worst) / (tall * (view.kind === 'gas' ? 2 : 1));
    const gust = tall / TALL;
    const wide = Math.hypot(across[0], across[1], across[2]) * STEP;
    const top2 = (1 + tall) * (1 + tall);
    const glowOn = light > 0.01;
    const blown = [...inside.blown];
    const way = inside.way.map((v) => (Number.isNaN(v) ? 0 : v));
    const spark = inside.flash;
    const sh = 1 + tall * 0.5;
    const [sx, sy, sz] = [spark.x * sh - eye[0], spark.y * sh - eye[1], spark.z * sh - eye[2]];
    const soon = inside.age < 0;
    const near = glowOn || soon ? Math.hypot(sx, sy, sz) : Infinity;
    const strikes = glowOn && !view.still && near < tall * 5;
    const ready = soon && !view.still && near < tall * 5;
    const size = cols * rows;
    const cTop = D * D - top2;
    /** Where a line of sight goes into the storm's height from over it; -1: it never does. */
    const goesIn = (bb) => {
        if (cTop < 0)
            return 0;
        const q = bb * bb - cTop;
        return bb >= 0 || q <= 0 ? -1 : -bb - Math.sqrt(q);
    };
    // Where it leaves it by the top, or meets the ground.
    const goesOut = (k, bb, far, start) => (k === 1 ? far : Math.max(cTop < 0 ? -bb + Math.sqrt(bb * bb - cTop) : 0, start));
    /**
     * THE FIRST LOOK, at every place on the grid, `far` to the ground (Infinity: the sky), into field `k`, place `g`: whether any storm's cloud is near the line at
     * all, and how much. Most of the picture is often none: from outside a storm, or over the horizon from it, that is all there is to do.
     */
    const first = (k, g, nx, ny, nz, far) => {
        exports.WORK.looks += 1;
        KEPT.spent += 1;
        if (k === 1)
            fars[g] = far;
        const rise = nx * ux + ny * uy + nz * uz;
        const flat = Math.max(1e-6, Math.sqrt(Math.max(0, 1 - rise * rise)));
        const bb = rise * D;
        hides[k][g] = dims[k][g] = 0;
        todo[k][g] = TODO.clear;
        const start = goesIn(bb);
        if (start < 0) {
            clearAny = true;
            return;
        }
        const last = goesOut(k, bb, far, start);
        const [near0, far0] = [start * flat, last * flat];
        let deep = 0;
        let dim = 0;
        let from = 0;
        let any = false;
        for (let n = 0; n < list.length; n += 1) {
            const c = list[n];
            const along = (nx * c.ox + ny * c.oy + nz * c.oz) / flat;
            const aside = c.off * c.off - along * along;
            // (Past the farthest its ragged edge can reach, or the line ends before it or begins after: nothing of it.)
            const most = c.size * REACH;
            const room = most * most - aside;
            if (room <= 0)
                continue;
            const half = Math.sqrt(room);
            if (along + half <= near0 || along - half >= far0)
                continue;
            any = true;
            // (Its edge is ragged, and stays where it is: the cloud's own shape where the look would leave it, not a circle.)
            const by = Math.max(0, along + Math.sqrt(Math.max(0, c.size * c.size - aside))) * 14;
            const ex = ox * 14 + nx * by + c.size * 0.5;
            const ey = oy * 14 + ny * by;
            const ez = oz * 14 + nz * by;
            const rag = 0.72 + 0.4 * noise(ex, ey, ez) + 0.14 * noise(ex * 5.3, ey * 5.3, ez * 5.3);
            let path = (chord(c.size * EDGES[0] * rag, aside, along, near0, far0, flat) + chord(c.size * EDGES[1] * rag, aside, along, near0, far0, flat) + chord(c.size * EDGES[2] * rag, aside, along, near0, far0, flat)) / 3;
            if (c.eye > 0) {
                // (As wide as it is at the height where the look comes nearest its middle, then between that and where it goes out of it.)
                const nearest = Math.max(0, Math.min(last, along / flat));
                const r0 = c.wide * (1 + EYE_LEANS * clamp01((high + nearest * rise + (nearest * nearest) / 2) / tall));
                const q0 = r0 * r0 - aside;
                let hole = 0;
                if (q0 > 0) {
                    const t = Math.max(nearest, Math.min(last, (along + Math.sqrt(q0)) / flat));
                    const r1 = c.wide * (1 + EYE_LEANS * clamp01((high + t * rise + (t * t) / 2) / tall));
                    hole = chord(Math.max(r0, r1) * 0.5 + r0 * 0.5, aside, along, near0, far0, flat) * smooth(0, 0.4, q0 / (r0 * r0));
                }
                path = Math.max(0, path - hole * c.eye);
                // From inside the eye, the wall is where the ray leaves it.
                if (c.off < c.wide)
                    from = Math.max(from, hole * c.eye);
            }
            deep += path * c.worst;
            // What is behind is lit by what comes down through the cloud over it: over the ground it meets, or over you for the sky.
            let over = c.off;
            if (k === 1) {
                const px = eye[0] + nx * last;
                const py = eye[1] + ny * last;
                const pz = eye[2] + nz * last;
                over = angleOf((px * c.x + py * c.y + pz * c.z) / Math.sqrt(px * px + py * py + pz * pz));
            }
            dim = Math.max(dim, Math.sqrt(c.worst) * standing(c, over));
        }
        if (!any) {
            clearAny = true;
            return;
        }
        seenAny = true;
        todo[k][g] = TODO.cloud;
        deeps[k][g] = deep;
        froms[k][g] = from;
        dims[k][g] = dim * under;
    };
    const big = 1 / (tall * 0.42);
    const drift = 0.0011 * gust;
    /** THE SECOND, where there is cloud: its tone, the torn cloud of the decks, the lightning in it. */
    const second = (k, g, nx, ny, nz, between) => {
        exports.WORK.whole += 1;
        KEPT.spent += 2;
        const far = k === 1 ? fars[g] : Infinity;
        const rise = nx * ux + ny * uy + nz * uz;
        const bb = rise * D;
        const start = goesIn(bb);
        const beside = todo[k][g] === TODO.beside;
        todo[k][g] = TODO.done;
        fines[k][g] = 0;
        if (start < 0) {
            bills[k][g] = 0;
            tones[k][g] = 3;
            return;
        }
        const last = goesOut(k, bb, far, start);
        const [deep, from] = beside ? [0, 0] : [deeps[k][g], froms[k][g]];
        let left = Math.exp(-deep * thickness);
        // THE CLOUD'S TONE: its own billows where the look is lost in it (the eye's wall, else a little way in); darker overhead, paler low down where the light comes in under it.
        const lost = Math.min(last, from + 0.6 / (thickness * Math.max(0.3, worst)));
        const qx = (ox + nx * lost - blown[0] * drift) * big;
        const qy = (oy + ny * lost - blown[1] * drift) * big;
        const qz = (oz + nz * lost - blown[2] * drift) * big;
        // (The two greater ones are broad: between two places that have them, read off those, unless you look a long way in.)
        let low = beside || !between ? NaN : lows[k][g];
        if (Number.isNaN(low) || lost * wide * big > 0.12)
            low = noise(qx, qy, qz) - 0.5 + 0.6 * (noise(qx * 2.6 + 7, qy * 2.6, qz * 2.6) - 0.5);
        lows[k][g] = low;
        const billow = low + 0.35 * (noise(qx * 6.1, qy * 6.1 + 3, qz * 6.1) - 0.5);
        // (How much of its smallest billow, or of a deck's cloud below, there is between one place on the grid and the next.)
        let fine = lost * wide * big * 6.1;
        let tone = 3.5 + billow * 4.2 - 2.6 * clamp01(rise * 2) + (from > 0 ? 2.4 * Math.min(1, from / (tall * 1.5)) : 0);
        // THE DECKS, the farthest first: each where the ray meets its height, before the ground.
        for (let n = 0; n < DECKS.length && !beside; n += 1) {
            const deck = DECKS[n];
            const r = 1 + deck.at * tall;
            const cd = D * D - r * r;
            const q = bb * bb - cd;
            if (q <= 0)
                continue;
            const t = cd < 0 ? -bb + Math.sqrt(q) : bb < 0 ? -bb - Math.sqrt(q) : -1;
            if (t <= 0 || t >= far)
                continue;
            const size = deck.size * gust;
            // (Seen from too far to be told apart, a deck is only the grey of the storm.)
            const seenAs = clamp01(1.5 - (t * wide * 1.6) / size) * clamp01(Math.abs(high - deck.at * tall) / (0.05 * tall));
            if (seenAs <= 0)
                continue;
            const px = eye[0] + nx * t;
            const py = eye[1] + ny * t;
            const pz = eye[2] + nz * t;
            let here = 0;
            for (let m = 0; m < list.length; m += 1) {
                const c = list[m];
                const cos = (px * c.x + py * c.y + pz * c.z) / r;
                if (cos > c.edge)
                    here = Math.max(here, c.worst * standing(c, angleOf(cos), deck.at));
            }
            if (here <= 0.02)
                continue;
            const go = (deck.speed * gust) / size;
            let ax = (px - cx) / size - blown[0] * go;
            let ay = (py - cy) / size - blown[1] * go;
            let az = (pz - cz) / size - blown[2] * go;
            // (Torn out along the wind.)
            const by = (ax * way[0] + ay * way[1] + az * way[2]) * TORN;
            ax -= way[0] * by;
            ay -= way[1] * by;
            az -= way[2] * by;
            // (Its cloud in three sizes, each asked for only where it could still make any: most of a deck is the gaps in it.)
            const gap = 1 - deck.cover * (0.45 + 0.75 * here);
            let cloud = noise(ax, ay, az);
            if (cloud + 0.31 + (1.5 * t * wide) / size > gap)
                fine = Math.max(fine, (t * wide * 6.3) / size);
            if (cloud + 0.31 <= gap)
                continue;
            cloud += 0.42 * (noise(ax * 2.7 + 11, ay * 2.7, az * 2.7) - 0.5);
            if (cloud + 0.1 <= gap)
                continue;
            cloud += 0.2 * (noise(ax * 6.3, ay * 6.3 + 5, az * 6.3) - 0.5);
            const part = clamp01((cloud - gap) / 0.09) * seenAs * Math.min(1, here * 2.2) * Math.exp(-(t - start) * thickness * here * 0.8);
            if (part <= 0)
                continue;
            // (Torn cloud: its thick darker than its edge.)
            const own = 3.4 + deck.dark + billow * 2.6 - 1.4 * clamp01((cloud - 0.62) * 2.4);
            const shown = 1 - left * (1 - part);
            tone += ((own - tone) * part) / Math.max(1e-6, shown);
            left *= 1 - part;
        }
        hides[k][g] = Math.min(HIDES, 1 - left) * under;
        tones[k][g] = tone;
        fines[k][g] = fine;
        bills[k][g] = billow;
    };
    // THE GRID, twice as wide first; then the places between, read off those about them where the cloud there is soft and they agree, else looked at themselves.
    let seenAny = false;
    let clearAny = false;
    const looked = (i, j, k, g, far, both) => {
        const x = i * STEP;
        const y = j * STEP;
        let nx = at[0] + across[0] * x + down[0] * y;
        let ny = at[1] + across[1] * x + down[1] * y;
        let nz = at[2] + across[2] * x + down[2] * y;
        const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
        nx *= l;
        ny *= l;
        nz *= l;
        if (k === 1 && Number.isNaN(far)) {
            const bb = eye[0] * nx + eye[1] * ny + eye[2] * nz;
            far = bb < 0 && bb * bb > cc ? -bb - Math.sqrt(bb * bb - cc) : Math.sqrt(cc);
            fars[g] = far;
        }
        first(k, g, nx, ny, nz, far);
        if (both && todo[k][g] === TODO.cloud)
            second(k, g, nx, ny, nz, false);
    };
    // What each place is of: the sky, the land, or both, near the skyline; and how far the land is there.
    const place = (every, from, spare) => {
        for (let i = 0; i < cols; i += 1) {
            const x = i * STEP;
            // (A cell between two columns is read off both: each has what either side of it needs, however steep the skyline.)
            const line = Math.min(skyline[i], skyline[Math.max(0, i - 1)], skyline[Math.min(cols - 1, i + 1)]);
            const foot = Math.max(skyline[i], skyline[Math.max(0, i - 1)], skyline[Math.min(cols - 1, i + 1)]);
            let lastFar = NaN;
            for (let j = rows - 1 - ((rows - 1 - from) % every); j >= 0; j -= every) {
                const y = j * STEP;
                const g = j * cols + i;
                if (y < foot + STEP * spare)
                    todo[0][g] = TODO.wanted;
                if (y <= line - STEP * spare)
                    continue;
                todo[1][g] = TODO.wanted;
                // (Up to a step over the skyline too, as far as the land there: its cells are read off it.)
                const far = groundFar(x, y);
                if (!Number.isNaN(far))
                    lastFar = far;
                fars[g] = lastFar;
            }
        }
    };
    // None of any storm in sight the picture before: one row in four is looked along, another four each picture, till there is some again.
    if (inside.none > 0) {
        KEPT.of = null;
        take(nets[2]);
        takeView();
        todo[0].fill(TODO.none, 0, size);
        todo[1].fill(TODO.none, 0, size);
        place(4, inside.none % 4, 1);
        for (let j = inside.none % 4; j < rows; j += 4)
            for (let i = 0; i < cols; i += 1) {
                const g = j * cols + i;
                if (todo[0][g] === TODO.wanted)
                    looked(i, j, 0, g, Infinity, false);
                if (todo[1][g] === TODO.wanted)
                    looked(i, j, 1, g, fars[g], false);
            }
        if (!seenAny) {
            inside.none += 1;
            return;
        }
    }
    /** Makes a net of this picture's view into the one at hand, stopping whenever it has done its share (`KEPT.quota`) for a picture; answers whether there is anything of a storm in it. `spare`: how far past the skyline each side goes on, for a skyline that has moved on by the time it is shown. */
    const make = function* (spare) {
        seenAny = clearAny = false;
        todo[0].fill(TODO.none, 0, size);
        todo[1].fill(TODO.none, 0, size);
        place(1, 0, spare);
        for (let j = 0; j < rows; j += 2) {
            for (let i = 0; i < cols; i += 2) {
                const g = j * cols + i;
                if (todo[0][g] === TODO.wanted)
                    looked(i, j, 0, g, Infinity, true);
                if (todo[1][g] === TODO.wanted)
                    looked(i, j, 1, g, fars[g], true);
            }
            if (KEPT.spent >= KEPT.quota)
                yield;
        }
        for (let k = 0; k < 2; k += 1) {
            const soft = softs[k];
            soft.fill(0, 0, size);
            for (let j = 0; j + 2 < rows; j += 2)
                for (let i = 0, g = j * cols; i + 2 < cols; i += 2, g += 2)
                    if (todo[k][g] === TODO.done && isSoft(k, g, cols)) {
                        soft[g] = 1;
                        halfWay(k, g + 1, g, g + 2);
                        halfWay(k, g + cols, g, g + 2 * cols);
                        halfWay(k, g + cols + 2, g + 2, g + 2 * cols + 2);
                        halfWay(k, g + 2 * cols + 1, g + 2 * cols, g + 2 * cols + 2);
                        halfWay(k, g + cols + 1, g + cols, g + cols + 2);
                    }
            for (let j = 0; j < rows; j += 1) {
                for (let i = 1 - (j & 1), g = j * cols + i, by = 1 + ((j + 1) & 1); i < cols; i += by, g += by) {
                    if (todo[k][g] !== TODO.wanted)
                        continue;
                    // (Beside, above or aslant: the two of the wide grid it stands between.)
                    const off = (i & 1) + (j & 1) * cols;
                    if (i + 1 < cols && j + 1 < rows && eased(k, g, g - off, g + off, thickness))
                        continue;
                    lows[k][g] = NaN;
                    looked(i, j, k, g, k === 1 ? fars[g] : Infinity, false);
                }
                if (KEPT.spent >= KEPT.quota)
                    yield;
            }
        }
        // Nothing of any storm in sight: done.
        if (!seenAny)
            return false;
        for (let k = 0; k < 2 && clearAny; k += 1) {
            const what = todo[k];
            for (let j = 0, g = 0; j < rows; j += 1)
                for (let i = 0; i < cols; i += 1, g += 1) {
                    if (what[g] < TODO.cloud)
                        continue;
                    for (let dj = j > 0 ? -1 : 0; dj <= (j < rows - 1 ? 1 : 0); dj += 1)
                        for (let di = i > 0 ? -1 : 0; di <= (i < cols - 1 ? 1 : 0); di += 1)
                            if (what[g + dj * cols + di] === TODO.clear)
                                what[g + dj * cols + di] = TODO.beside;
                }
        }
        for (let j = 0, g = 0; j < rows; j += 1) {
            for (let i = 0; i < cols; i += 1, g += 1) {
                const sky = todo[0][g] === TODO.beside || todo[0][g] === TODO.cloud;
                const land = todo[1][g] === TODO.beside || todo[1][g] === TODO.cloud;
                if (!sky && !land)
                    continue;
                const x = i * STEP;
                const y = j * STEP;
                let nx = at[0] + across[0] * x + down[0] * y;
                let ny = at[1] + across[1] * x + down[1] * y;
                let nz = at[2] + across[2] * x + down[2] * y;
                const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
                nx *= l;
                ny *= l;
                nz *= l;
                if (sky)
                    second(0, g, nx, ny, nz, true);
                if (land)
                    second(1, g, nx, ny, nz, true);
            }
            if (KEPT.spent >= KEPT.quota)
                yield;
        }
        return true;
    };
    // WHAT IS SHOWN: a net of its own for this picture, or the way from one kept to the next (`SHARED`).
    const parts = partsOf(inside, w, h, view.real, tall, high, wide / STEP);
    const run = (quota) => {
        KEPT.quota = quota;
        take(nets[2]);
        const got = KEPT.making?.next();
        KEPT.quota = Infinity;
        return got === undefined || got.done !== true ? null : got.value;
    };
    const begin = (spare) => {
        for (const key of ['eye', 'at', 'across', 'down'])
            nets[2][key].set(VIEW[key]);
        take(nets[2]);
        KEPT.spent = 0;
        KEPT.making = make(spare);
    };
    let shown = 1;
    if (storms !== stampStorms)
        EASE.made += 1;
    // (The very same moment drawn once more: as it was.)
    if (parts === 0)
        shown = -1;
    else if (parts === 1) {
        EASE.by = EASE.made < exports.LOOSE.pictures && storms !== stampStorms ? exports.LOOSE.first : KEPT.raced ? exports.LOOSE.racing : 1;
        begin(1);
        const some = run(Infinity) === true;
        EASE.by = 1;
        KEPT.making = null;
        inside.none = some ? 0 : 1;
        if (!some) {
            KEPT.of = null;
            return;
        }
        nets = [nets[1], nets[2], nets[0], nets[3]];
        [KEPT.of, KEPT.part, KEPT.parts, KEPT.work, KEPT.single] = [inside, 0, 1, KEPT.spent, true];
    }
    else {
        if (KEPT.making === null) {
            begin(3);
            KEPT.part = 0;
            KEPT.parts = parts;
        }
        KEPT.part += 1;
        const last = KEPT.part >= KEPT.parts;
        const done = run(last ? Infinity : (KEPT.work * KEPT.part) / KEPT.parts);
        shown = KEPT.part / KEPT.parts;
        if (done !== null)
            KEPT.work = KEPT.spent;
        if (last) {
            KEPT.making = null;
            if (done !== true) {
                // (None of it left in sight.)
                inside.none = 1;
                KEPT.of = null;
                return;
            }
        }
    }
    if (KEPT.single)
        take(nets[1]);
    else if (shown < 0)
        take(nets[3]);
    else {
        between(nets[0], nets[1], shown, nets[3], size);
        take(nets[3]);
    }
    takeView();
    upToSkyline(cols, rows);
    // (The one made is the next to go to, from the next picture on.)
    if (parts > 1 && KEPT.making === null)
        [nets, KEPT.single] = [[nets[1], nets[2], nets[0], nets[3]], false];
    if (glowOn)
        lightning(cols, rows, L, [sx, sy, sz], light * Math.exp(-near * thickness * 0.1), goesIn, goesOut);
    // THE GROUND BY LIGHTNING, on the wide grid first: between places alike lit, or alike in shadow, it is as they are; where they differ a shadow's edge runs, and it is looked for.
    if (strikes || ready) {
        const strike = (i, j, g) => {
            const [x, y] = [i * STEP, j * STEP];
            const nx = at[0] + across[0] * x + down[0] * y;
            const ny = at[1] + across[1] * x + down[1] * y;
            const nz = at[2] + across[2] * x + down[2] * y;
            const l = fars[g] / Math.sqrt(nx * nx + ny * ny + nz * nz);
            exports.WORK.struck += 1;
            // (Under thick cloud a shadow could not be told: none is looked for.)
            return lightOnGround(hides[1][g] > HIDES * 0.9 ? { height: null } : view, eye[0] + nx * l, eye[1] + ny * l, eye[2] + nz * l, spark, tall);
        };
        // (A quarter of it in each picture before it strikes; from then on it is the same light on the same hills, and a quarter is looked at again as you go on over them.)
        if (LIT_GROUND.of !== inside || LIT_GROUND.slot !== spark.slot) {
            struck.fill(0, 0, size);
            [LIT_GROUND.of, LIT_GROUND.slot, LIT_GROUND.turn] = [inside, spark.slot, -1];
        }
        // (Struck before all of it was ready, the first picture through a storm say: what is left of it, now.)
        const from = LIT_GROUND.turn + 1;
        LIT_GROUND.turn = strikes && from < 3 ? 3 : from;
        const due = (j) => LIT_GROUND.turn - (((LIT_GROUND.turn & 3) - ((j >> 1) & 3) + 4) & 3) >= from;
        STRIKE.light = light;
        for (let j = 0; j < rows; j += 2)
            if (due(j))
                for (let i = 0, g = j * cols; i < cols; i += 2, g += 2)
                    struck[g] = todo[1][g] >= TODO.beside ? strike(i, j, g) : 0;
        for (let j = 0; j < rows; j += 1)
            if (due(j))
                for (let i = 1 - (j & 1), g = j * cols + i, by = 1 + ((j + 1) & 1); i < cols; i += by, g += by) {
                    if (todo[1][g] < TODO.beside)
                        continue;
                    const [a, b] = [i & 1, (j & 1) * cols];
                    if (i + a < cols && (b === 0 || j + 1 < rows)) {
                        const [p, q, r, t] = [g - a - b, g + a - b, g - a + b, g + a + b];
                        const [low, high] = [Math.min(struck[p], struck[q], struck[r], struck[t]), Math.max(struck[p], struck[q], struck[r], struck[t])];
                        const known = todo[1][p] >= TODO.beside && todo[1][q] >= TODO.beside && todo[1][r] >= TODO.beside && todo[1][t] >= TODO.beside;
                        // (Alike: all in shadow, or all lit and nearly the same; and no hill between.)
                        if (known && (high === 0 || (low > 0 && high - low < 0.15)) && Math.abs(fars[p] - fars[t]) + Math.abs(fars[q] - fars[r]) < 0.3 * fars[g]) {
                            struck[g] = (struck[p] + struck[q] + struck[r] + struck[t]) / 4;
                            continue;
                        }
                    }
                    struck[g] = strike(i, j, g);
                }
    }
    // THE SKY FAR BEHIND: is any of it to be seen? (`farSkyShut`)
    const { far: sky } = inside;
    let open = 0;
    for (let g = 0; g < size; g += 1)
        if (todo[0][g] === TODO.done || todo[0][g] === TODO.clear)
            open = Math.max(open, todo[0][g] === TODO.done ? 1 - hides[0][g] : 1);
    sky.at = view.real;
    if (farKept === storms) {
        farKept = null;
        const shut = (L.sun > exports.FAR_SKY.day || open < exports.FAR_SKY.open) && (farSkyLeft(pixels, w, h, cols, FAR_SEEN.by) <= FAR_SEEN.cells || (open < FAR_SPECKS.open && farSkyLeft(pixels, w, h, cols, FAR_SPECKS.by) <= FAR_SPECKS.share * w * h * (sky.was ? 2 : 1)));
        // (Once left out it is let be a little longer: specks that come and go would be worse than either.)
        sky.was = shut;
        // (This picture too is as those to come: what was looked for does not blink in it.)
        if (shut)
            for (let o = 0; o < pixels.length; o += 1)
                if (farWas[o] !== 0 && farWas[o] === pixels[o])
                    pixels[o] = 0;
        [sky.shut, sky.wait, sky.open] = shut ? [exports.FAR_SKY.again, 0, open] : [0, exports.FAR_SKY.wait, open];
    }
    else if (open > sky.open + 0.06)
        [sky.shut, sky.was] = [0, false];
    // THE CELLS, read off the grid: what is behind, dimmed; the storm's ink over it, in steps, so a cell changes only as a step is crossed.
    // A square of the grid at a time: one with nothing of the storm at its corners is left as it is.
    for (let j = 0; j < rows - 1; j += 1) {
        const y0 = j * STEP;
        const y1 = Math.min(h, y0 + STEP);
        for (let i = 0; i < cols - 1; i += 1) {
            const g = j * cols + i;
            const x0 = i * STEP;
            // (A soft square of the wide grid all at once, from its corner; all of it sky, or all of it land.)
            const corner = g - (j & 1) * cols - (i & 1);
            const wide = softs[0][corner] === 1 ? 0 : softs[1][corner] === 1 && !strikes ? 1 : -1;
            if (wide >= 0 && !(glowOn && apart(glows[wide], corner, corner + 2, corner + 2 * cols, corner + 2 * cols + 2) > exports.SOFT.share) && x0 - (i & 1) * STEP + 2 * STEP <= w && y0 - (j & 1) * STEP + 2 * STEP <= h) {
                const c = corner % cols;
                const low = Math.min(skyline[c], skyline[c + 1], skyline[c + 2]);
                const high = Math.max(skyline[c], skyline[c + 1], skyline[c + 2]);
                const top = (j - (j & 1)) * STEP;
                if (wide === 0 ? top + 2 * STEP - 0.5 < low : top + 0.5 >= high) {
                    if (corner === g)
                        square(pixels, w, wide, g, g + 2, g + 2 * cols, STEP * 2, x0, x0 + STEP * 2, y0, y0 + STEP * 2, NaN, NaN, glowOn, false);
                    i += 1 - (i & 1);
                    continue;
                }
            }
            const lineA = skyline[i];
            const lineB = skyline[i + 1];
            const land = y1 - 0.5 >= Math.min(lineA, lineB);
            const sky = y0 + 0.5 < Math.max(lineA, lineB);
            const x1 = Math.min(w, x0 + STEP);
            const split = land && sky;
            // (On the skyline a cell is the sky's or the land's: both are read there.)
            if (sky)
                square(pixels, w, 0, g, g + 1, g + cols, STEP, x0, x1, y0, y1, split ? lineA : NaN, lineB, glowOn, false);
            if (land)
                square(pixels, w, 1, g, g + 1, g + cols, STEP, x0, x1, y0, y1, split ? lineA : NaN, lineB, glowOn, strikes);
        }
    }
    // UNDER THICK CLOUD so little of a giant's disc is left that its next picture draws a row in eight of it there (`veil.ts`).
    if (view.kind === 'gas' && exports.THIN.on)
        veilOver(storms, w, h, cols, view.real, Math.max(...filter), hour);
    if (light > 0.45 && spark.bolt)
        bolt(storms, pixels, w, h, thickness, near, L, flash);
}
/**
 * PRACTICE: the first time a page looks through a storm the browser has all this still to make ready, and one picture took a tenth of a second for it. So on the way
 * to a world with storms it is gone through on a picture the size of a stamp, once a picture, till it is quick; nothing of it is shown, and nothing of the sky's is changed.
 */
exports.PRACTICE = { times: 150, left: 170 };
/** ...and for the giant's disc, a row in eight of it: the stamp and its squares, while there is still to practise. */
const stampDisc = () => (exports.PRACTICE.left > 0 && exports.PRACTICE.left < exports.PRACTICE.times ? STAMP_DISC : null);
exports.stampDisc = stampDisc;
const STAMP = { pixels: new Uint32Array(128 * 72), grid: (0, raycast_1.makeRayGrid)(), real: 0 };
// (A storm list like any: made where they all are, so it is the same kind of thing to the browser.)
const stampStorms = (0, storms_1.makeStorms)();
Object.assign(stampStorms.inside, { clock: 0.1, way: [0.98, 0.1, 0.17], flash: { slot: 0, x: 0.01, y: 0.9998, z: 0.02, bolt: true, power: 0.9 } });
const STAMP_DISC = { pixels: STAMP.pixels, w: 128, h: 72, veil: { cols: 16, mask: Uint8Array.from({ length: 16 * 9 }, (_, n) => (n % 3 === 0 ? 0 : 1)) } };
function practise(view, wide, long) {
    const { pixels, grid } = STAMP;
    const [was, work, felt] = [[...exports.clouds], { ...exports.WORK }, veil_1.VEIL.any];
    // (In the nets' own size, so that they are not made twice.)
    room((Math.ceil(wide / STEP) + 1) * (Math.ceil(long / STEP) + 1), Math.ceil(wide / STEP) + 1);
    const n = exports.PRACTICE.left;
    // (Twice as wide once it has the feel of it.)
    const [w, h] = n > 100 ? [64, 40] : [128, 72];
    const cell = 1.92 / w;
    const kind = (n >> 2) % 3 === 0 ? 'gas' : 'ocean';
    // In the thick of one; from over it; from beside it; in its eye; under a weak one.
    const [high, worst, off, size, eyed] = [[0.42, 0.9, 0.022, 0.16, 0.01], [1.06, 0.9, 0.022, 0.16, 0.3], [0.38, 0.8, 0.27, 0.16, 0.01], [0.4, 0.95, 0.011, 0.2, 0.97], [0.7, 0.12, 0.15, 0.21, 0.01]][n % 5];
    const tall = kind === 'gas' ? TALL_GAS : TALL;
    const D = 1 + tall * high;
    exports.clouds.length = 0;
    const [sn, cs] = [Math.sin(off), Math.cos(off)];
    exports.clouds.push({ name: 'stamp', x: sn * 0.3, y: cs, z: sn * 0.954, ox: off * 0.3, oy: 1e-9, oz: off * 0.954, off, size, worst, eye: eyed, wide: size * EYE_WIDE, edge: Math.cos(size * EDGES[2]) });
    VIEW.eye.set([0, D, 0]);
    VIEW.across.set([cell, 0, 0]);
    VIEW.down.set([0, -cell, 0]);
    VIEW.at.set([-0.96, n % 2 === 0 ? 0.4 : 0.1, 1]);
    if (grid.hit.length < 200)
        Object.assign(grid, { hit: new Uint8Array(200).fill(1), t: new Float32Array(200).fill(0.04), top: new Float64Array(17).fill(-0.3), rows: 11, cols: 17 });
    const steps = Float64Array.from({ length: 17 }, (_, k) => (k * 8) / h);
    const ground = kind === 'gas' ? null : { grid, us: steps, vs: steps, cam: new Float64Array(12), k: 0 };
    const { inside } = stampStorms;
    // (Now drifting, now racing by, now by lightning: each way it goes.)
    inside.blown[0] += n % 24 < 12 ? 0.0001 : 0.5;
    inside.flash.slot = n >> 3;
    STAMP.real += 1 / 60;
    pixels.fill(0xff607080);
    const L = { tall, D, ux: 0, uy: 1, uz: 0, high: tall * high, under: 0.999, light: n % 4 < 2 ? 0.8 : 0, sun: 0.5 };
    inside.none = 0;
    look(stampStorms, pixels, w, h, { ...view, kind, camera: null, ground, height: ground === null ? null : (x, y, z) => 0.0005 + 0.0003 * x * z * y, real: STAMP.real, still: false }, L);
    exports.clouds.length = 0;
    exports.clouds.push(...was);
    Object.assign(exports.WORK, work);
    KEPT.of = LIT_GROUND.of = null;
    veil_1.VEIL.any = felt;
}
/** So much of a giant's disc may be left, in all, where it is drawn a row in eight. */
exports.THIN = { on: true, left: 0.12 };
/** Marks those squares, all of them ground, on the net just shown. */
function veilOver(storms, w, h, cols, real, filter, hour) {
    const [wide, tall] = [Math.floor(w / veil_1.SIDE), Math.floor(h / veil_1.SIDE)];
    if (veil_1.VEIL.is.cols !== wide || veil_1.VEIL.is.mask.length !== wide * tall)
        veil_1.VEIL.is = { cols: wide, mask: new Uint8Array(wide * tall) };
    const { mask } = veil_1.VEIL.is;
    const dimmer = (1 - Math.min(1, filter * 1.25)) * (1 - 0.6 * hour);
    let any = false;
    for (let y = 0, b = 0; y < tall; y += 1)
        for (let x = 0; x < wide; x += 1, b += 1) {
            // (Its middle and its corners; and below the skyline by a square, which may move before the next picture.)
            const [i, j] = [x * 2, y * 2];
            let ok = (y - 1) * veil_1.SIDE >= Math.max(skyline[i], skyline[i + 1], skyline[i + 2]);
            for (let dj = 0; dj <= 2 && ok; dj += 1)
                for (let di = 0; di <= 2 && ok; di += 1) {
                    const g = (j + dj) * cols + i + di;
                    ok = todo[1][g] === TODO.done && (1 - hides[1][g]) * (1 - dims[1][g] * dimmer) <= exports.THIN.left;
                }
            mask[b] = ok ? 1 : 0;
            any || (any = ok);
        }
    Object.assign(veil_1.VEIL, { of: storms, w, h, at: real, any });
}
/** How much a near flash lights a place of the ground: none behind a hill, or on a slope turned from it. */
function lightOnGround(view, px, py, pz, spark, tall) {
    const from = 1 + tall * 0.42;
    const [dx, dy, dz] = [spark.x * from - px, spark.y * from - py, spark.z * from - pz];
    const far = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const reach = 1 - far / (tall * 3.6);
    if (reach <= 0)
        return 0;
    const { height } = view;
    if (height !== null) {
        const l = Math.sqrt(px * px + py * py + pz * pz);
        const mine = height(px / l, py / l, pz / l, 0.0006);
        // Up the way to it, wider steps farther on, till it is over the tallest hill.
        for (let n = 1, t = 0.0012; n <= 9 && t < far; n += 1, t *= 1.5) {
            const x = px + (dx / far) * t;
            const y = py + (dy / far) * t;
            const z = pz + (dz / far) * t;
            const r = Math.sqrt(x * x + y * y + z * z);
            const over = r - 1;
            if (over - mine > 0.02)
                break;
            if (height(x / r, y / r, z / r, 0.0006) > over + 0.0001 + (mine - (l - 1)))
                return 0;
        }
    }
    return reach * (2 - reach);
}
/** Now and then the flash comes to the ground: a jagged line of light from the cloud, fainter the more cloud is between. */
function bolt(storms, pixels, w, h, thickness, near, L, ink) {
    const { flash } = storms.inside;
    const shown = Math.exp(-near * thickness * 0.28);
    if (shown < 0.12)
        return;
    const focal = 1 / Math.hypot(across[0], across[1], across[2]);
    const [fx, fy, fz] = [at[0] + across[0] * (w / 2) + down[0] * (h / 2), at[1] + across[1] * (w / 2) + down[1] * (h / 2), at[2] + across[2] * (w / 2) + down[2] * (h / 2)];
    const LEGS = 9;
    let [lastX, lastY] = [NaN, NaN];
    // (Two ways along the ground, to stray by.)
    const flat = Math.max(1e-6, Math.hypot(flash.x, flash.z));
    const [ax, az] = [-flash.z / flat, flash.x / flat];
    for (let n = 0; n <= LEGS; n += 1) {
        const r = 1 + L.tall * 0.62 * (1 - n / LEGS);
        const stray = ((0, sky_1.hash)(flash.slot, n, 67) - 0.5) * L.tall * 0.16;
        const [x, y, z] = [flash.x * r + ax * stray - eye[0], flash.y * r - eye[1], flash.z * r + az * stray - eye[2]];
        const ahead = (x * fx + y * fy + z * fz) / (fx * fx + fy * fy + fz * fz);
        if (ahead <= 1e-6)
            return;
        const sx = w / 2 + ((x * across[0] + y * across[1] + z * across[2]) * focal * focal) / ahead;
        const sy = h / 2 + ((x * down[0] + y * down[1] + z * down[2]) * focal * focal) / ahead;
        if (!Number.isNaN(lastX)) {
            const steps = Math.min(400, Math.ceil(Math.max(Math.abs(sx - lastX), Math.abs(sy - lastY), 1)));
            for (let k = 0; k <= steps; k += 1) {
                const [cx, cy] = [Math.floor(lastX + ((sx - lastX) * k) / steps), Math.floor(lastY + ((sy - lastY) * k) / steps)];
                if (cx < 0 || cy < 0 || cx >= w || cy >= h)
                    continue;
                // (Its foot goes behind whatever land stands before it.)
                if (cy > skyline[Math.min(skyline.length - 1, (cx / STEP) | 0)] && near > Math.sqrt(2 * L.high) + 0.002)
                    continue;
                pixels[cy * w + cx] = (0, engine_1.mix)(pixels[cy * w + cx], ink, 0.35 + 0.65 * shown);
            }
        }
        [lastX, lastY] = [sx, sy];
    }
}
/* ================================================================== what falls */
/** How many strokes at the worst, how long (cells at 323 high), how fast (screens a second), how hard the wind leans on it, how bright. */
const FALLS = {
    rain: { many: 110, long: 19, fast: 1.7, lean: 0.9, ink: [205, 222, 218], part: 0.4 },
    hail: { many: 60, long: 3, fast: 2.1, lean: 0.45, ink: [232, 240, 244], part: 0.8 },
    dust: { many: 70, long: 13, fast: 0.9, lean: 2.6, ink: [226, 192, 140], part: 0.42 },
    ammonia: { many: 60, long: 7, fast: 0.95, lean: 0.8, ink: [238, 232, 205], part: 0.5 },
};
/** Rain, hail, dust or ammonia: a few strokes at three depths, the near ones long and quick, all leaning as the wind goes across the view. */
function fall(storms, pixels, w, h, view, round, up) {
    const kind = FALLS[(0, exports.fallOf)(view.kind)];
    const { inside } = storms;
    const count = !exports.INSIDE.falls ? 0 : kind.many * smooth(0.12, 0.9, round) * (w / 600);
    if (count < 0.5)
        return;
    const k = 1 / Math.hypot(across[0], across[1], across[2]);
    const side = Number.isNaN(inside.way[0]) ? 0 : (inside.way[0] * across[0] + inside.way[1] * across[1] + inside.way[2] * across[2]) * k;
    // (Down on the screen is down to the ground, however the view is held.)
    let [gx, gy] = [-(up.ux * across[0] + up.uy * across[1] + up.uz * across[2]), -(up.ux * down[0] + up.uy * down[1] + up.uz * down[2])];
    const l = Math.hypot(gx, gy);
    [gx, gy] = l < 1e-9 ? [0, 1] : [gx / l, gy / l];
    const lean = Math.max(-1, Math.min(1, side * 1.8)) * kind.lean * (0.45 + 0.55 * round);
    let [dx, dy] = [gx + gy * lean, gy - gx * lean];
    const d = Math.hypot(dx, dy);
    [dx, dy] = [dx / d, dy / d];
    const scale = h / 323;
    const day = 0.45 + 0.55 * smooth(-0.1, 0.3, up.sun);
    const reach = Math.hypot(w, h) / 2;
    for (let n = 0; n < count; n += 1) {
        const depth = n % 3;
        const nearer = 1 - depth * 0.3;
        const long = kind.long * nearer * scale;
        const pace = kind.fast * h * nearer * (0.85 + 0.3 * (0, sky_1.hash)(n, 3, 1));
        const way = 2 * reach + long;
        const t = (view.clock * pace) / way + (0, sky_1.hash)(n, 5, 2);
        const turn = Math.floor(t);
        const along = (t - turn) * way - reach;
        const aside = ((0, sky_1.hash)(n, turn, 81) - 0.5) * 2 * reach;
        const [x, y] = [w / 2 + dx * along - dy * aside, h / 2 + dy * along + dx * aside];
        // (The last stroke comes in by its light, so the number never jumps.)
        const part = kind.part * nearer * day * Math.min(1, count - n);
        const cells = Math.max(1, Math.round(long));
        for (let m = 0; m < cells; m += 1) {
            const [cx, cy] = [Math.floor(x - dx * m), Math.floor(y - dy * m)];
            if (cx < 0 || cy < 0 || cx >= w || cy >= h)
                continue;
            const o = cy * w + cx;
            pixels[o] = (0, engine_1.mix)(pixels[o], (0, engine_1.pixel)(kind.ink[0], kind.ink[1], kind.ink[2]), part);
        }
    }
}
/* ================================================================== from orbit */
/** A flash seen from over the storms: a patch of cloud lit for an instant, where it is night there. */
function flashFromAbove(storms, pixels, w, h, view, light, sunX, sunY, sunZ) {
    const { flash } = storms.inside;
    const sun = flash.x * sunX + flash.y * sunY + flash.z * sunZ;
    const dark = 1 - smooth(-0.12, 0.02, sun);
    if (dark <= 0 || !(0, storms_1.project)(view, w, h, flash.x, flash.y, flash.z))
        return;
    const [cx, cy] = [storms_1.seen.x, storms_1.seen.y];
    // How big a patch of it is there: a step along the ground, on the screen.
    const flat = Math.max(1e-6, Math.hypot(flash.x, flash.z));
    const [bx, bz] = [-flash.z / flat, flash.x / flat];
    const [c, s] = [Math.cos(0.055), Math.sin(0.055)];
    if (!(0, storms_1.project)(view, w, h, flash.x * c + bx * s, flash.y * c, flash.z * c + bz * s))
        return;
    const r = Math.max(1.5, Math.min(h / 6, Math.hypot(storms_1.seen.x - cx, storms_1.seen.y - cy)));
    const ink = (0, engine_1.pixel)(214, 224, 240);
    for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(h - 1, Math.ceil(cy + r)); y += 1) {
        for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(w - 1, Math.ceil(cx + r)); x += 1) {
            const out = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / r;
            // (On the planet only.)
            if (out >= 1 || (view.camera === null && Math.hypot(x + 0.5 - view.cx, y + 0.5 - view.cy) >= view.r - 1))
                continue;
            const billow = 0.55 + 0.9 * noise(((x - cx) / r) * 2.4 + flash.slot * 3.1, ((y - cy) / r) * 2.4, 4.5);
            const part = light * dark * (1 - out * out) * billow;
            const steps = Math.floor(part * 6 + BAYER[(x & 3) + ((y & 3) << 2)] + 0.5);
            if (steps > 0)
                pixels[y * w + x] = (0, engine_1.mix)(pixels[y * w + x], ink, Math.min(0.8, steps / 7));
        }
    }
}
