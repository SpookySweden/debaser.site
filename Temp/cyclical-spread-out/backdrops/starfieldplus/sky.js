"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.missileHeight = exports.SKY_FADE = exports.WIND_CELLS = exports.WIND_REF = exports.MISSILE_DOT = exports.MISSILE_LINGER = exports.MISSILE_BURN = exports.MISSILE_RATE = exports.MISSILE_SLOT = exports.TRAIL_STEP = exports.TRAIL_TIME = exports.CROSSERS = exports.SATELLITES = exports.METEOR_RATE = exports.METEOR_SLOT = exports.FLASH_RATE = exports.SPOTS = exports.FLASH_SLOT = exports.STORM_FROM = exports.SKY = void 0;
exports.hash = hash;
exports.missileOf = missileOf;
exports.gridAt = gridAt;
exports.skyHear = skyHear;
exports.skyLights = skyLights;
/**
 * THE SKY (STARFIELD DESCENT push 6, R1204-02, SPEC-starfield-descent.md; Luke, 2026-12-04: "Same + lightning", "Lights and
 * trails only (Recommended)", "Weather needs to be emergent and understandable from the environment"). Down in a planet's air
 * (under SKYLINE, `air.ts`), what moves in its sky, drawn over the sky bands:
 * - LIGHTNING inside storms: flashes in the clouds along the horizon, now and then a bolt, only where the planet's own climate
 *   grid (`climate.ts`, push 5) has a storm at that spot, more often and brighter the stronger the storm; none on a calm world,
 *   none without air.
 * - METEORS: streaks that burn out high in the air, best on the night side; none without air.
 * - With MAN-MADE on: SATELLITES (slow lights high up, glinting now and then, brighter over the night side); lights crossing
 *   lower down with a dotted CONTRAIL behind them that fades and drifts with the climate's wind at your spot; and rarely a
 *   MISSILE: a bright light arcing up from the horizon that burns out, its trail left drifting on the wind.
 * Never the shape of a plane, missile or anything else: only its light and its trail. Everything comes from the sky's steady
 * clock and the planet's seed (nothing random, no wall clock): the same moment over the same planet, the same sky.
 * Gated by `SKY.on` (as AIR.on and WEATHER.on): off, the air is as push 5 left it.
 */
const engine_1 = require("../engine");
const climate_1 = require("./climate");
const on_page_1 = require("./on-page");
/** The gate: off, nothing here happens (the pinned pictures predate it). */
exports.SKY = { on: true };
/** Lightning: a spot's storm must be over this (the grid's 0 to 1) to flash at all. */
exports.STORM_FROM = 0.2;
/** Lightning: each candidate spot is tried this often (seconds); of `SPOTS` spots. */
exports.FLASH_SLOT = 0.25;
exports.SPOTS = 10;
/** Lightning: the chance a spot in the strongest storm flashes in a slot. */
exports.FLASH_RATE = 0.55;
/** Meteors: a slot (seconds), the candidates in it, and the chance of each by night (by day a quarter of it). */
exports.METEOR_SLOT = 0.8;
exports.METEOR_RATE = 0.4;
/** Satellites and crossing lights (MAN-MADE). */
exports.SATELLITES = 4;
exports.CROSSERS = 2;
/** A contrail's length in seconds of the light's flight, and how far apart its dots are (seconds). */
exports.TRAIL_TIME = 14;
exports.TRAIL_STEP = 0.3;
/** Missiles (MAN-MADE): one slot this long (seconds), the chance of one in it, its burn and how long its trail lingers. */
exports.MISSILE_SLOT = 36;
exports.MISSILE_RATE = 0.35;
exports.MISSILE_BURN = 6;
exports.MISSILE_LINGER = 11;
/** A missile's trail is dots this many cells apart along its arc. */
exports.MISSILE_DOT = 2.5;
/** The climate's wind (its east speed) that drifts a trail `WIND_CELLS` of the screen's height a second. */
exports.WIND_REF = 0.6;
exports.WIND_CELLS = 0.012;
/** How far down (as `descentOf`) the lights have faded in fully: no cut at SKYLINE. */
exports.SKY_FADE = 0.2;
/** The share of its light every light gets this frame (the fade-in), set by `skyLights`. */
let veil = 1;
/** While true, `light` writes nothing (`skyHear`: the sky heard, not drawn). */
let quiet = false;
/** A number from 0 to 1 for three whole numbers, the same every time (a stand-in for random that the clock can repeat). */
function hash(a, b, c) {
    let x = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x632be5ab, 0x165667b1) ^ Math.imul((c | 0) + 0x1b873593, 0x9e3779b1);
    x ^= x >>> 15;
    x = Math.imul(x, 0x85ebca6b);
    x ^= x >>> 13;
    x = Math.imul(x, 0xc2b2ae35);
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
}
/** A missile in the sky at `clock` over the planet `seed`: when it went up (`since`, seconds ago), where across the horizon
 * it started (`s0`), how it leans and how high it climbs (a share of the sky's height); null when there is none. */
function missileOf(seed, clock) {
    for (let back = 0; back < 2; back += 1) {
        const k = Math.floor(clock / exports.MISSILE_SLOT) - back;
        if (hash(seed, k, 500) >= exports.MISSILE_RATE)
            continue;
        const since = clock - (k * exports.MISSILE_SLOT + hash(seed, k, 501) * (exports.MISSILE_SLOT - exports.MISSILE_BURN));
        if (since < 0 || since > exports.MISSILE_BURN + exports.MISSILE_LINGER)
            continue;
        return { since, s0: 0.15 + 0.7 * hash(seed, k, 502), lean: (hash(seed, k, 503) - 0.5) * 0.5, peak: 0.5 + 0.4 * hash(seed, k, 504) };
    }
    return null;
}
/** Up from under the horizon, curving over as it climbs (still climbing when it burns out): its height, as a share of its peak. */
const missileHeight = (t) => {
    const f = t / (exports.MISSILE_BURN * 1.4);
    return 2 * f - f * f;
};
exports.missileHeight = missileHeight;
const missileAcross = (m, t) => m.s0 + m.lean * (t / (exports.MISSILE_BURN * 1.4)) ** 2;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
/**
 * A field of the climate grid (`storm`, `east`) at a spot on the disc (`nx`, `ny`: from its middle, in radii), round the
 * tipped axis and turned so the grid's sun is over the lit side: as `closeup.ts` cloudDisc reads it for the clouds.
 */
function gridAt(field, ground, nx, ny) {
    const ct = Math.cos(ground.tilt);
    const st = Math.sin(ground.tilt);
    const turn = ground.grid.sunAt - Math.atan2(ground.lx * ct + ground.ly * st, -ground.lz);
    const ty = ny * ct - nx * st;
    const tx = nx * ct + ny * st;
    const lat = Math.asin(ty < -1 ? -1 : ty > 1 ? 1 : ty);
    const across = Math.sqrt(Math.max(0.0001, 1 - ty * ty));
    const q = tx / across;
    const lon = Math.asin(q < -1 ? -1 : q > 1 ? 1 : q) + turn;
    let row = ((lat + Math.PI / 2) * climate_1.LAT) / Math.PI - 0.5;
    row = row < 0 ? 0 : row > climate_1.LAT - 1 ? climate_1.LAT - 1 : row;
    let col = (lon * climate_1.LON) / (Math.PI * 2) - 0.5;
    col -= Math.floor(col / climate_1.LON) * climate_1.LON;
    if (col >= climate_1.LON)
        col = 0;
    const r0 = row | 0;
    const r1 = r0 + 1 < climate_1.LAT ? r0 + 1 : r0;
    const c0 = col | 0;
    const c1 = c0 + 1 < climate_1.LON ? c0 + 1 : 0;
    const fr = row - r0;
    const fc = col - c0;
    const a = field[r0 * climate_1.LON + c0] * (1 - fc) + field[r0 * climate_1.LON + c1] * fc;
    const b = field[r1 * climate_1.LON + c0] * (1 - fc) + field[r1 * climate_1.LON + c1] * fc;
    return a * (1 - fr) + b * fr;
}
/** A light on a cell: each channel the brighter of what is there and the light (so lights only ever add). */
function light(pixels, w, h, x, y, colour, part) {
    if (quiet)
        return;
    const gx = Math.floor(x);
    const gy = Math.floor(y);
    part *= veil;
    if (gx < 0 || gy < 0 || gx >= w || gy >= h || part <= 0.01)
        return;
    const i = gy * w + gx;
    const was = pixels[i];
    const add = (0, engine_1.mix)((0, engine_1.pixel)(0, 0, 0), colour, part);
    const r = Math.max(was & 255, add & 255);
    const g = Math.max((was >>> 8) & 255, (add >>> 8) & 255);
    const b = Math.max((was >>> 16) & 255, (add >>> 16) & 255);
    pixels[i] = (0, on_page_1.onPage)((0, engine_1.pixel)(r, g, b));
}
/** A line of light from one cell to another, its light going from `p0` to `p1` along it. */
function streak(pixels, w, h, x0, y0, x1, y1, colour, p0, p1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let k = 0; k <= n; k += 1) {
        const t = k / n;
        light(pixels, w, h, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, colour, p0 + (p1 - p0) * t);
    }
}
/**
 * `skyLights` heard and not drawn (TERRAIN's camera, down in the air, where the terrain view is the sky): `heard` filled
 * exactly as it would be, `pixels` untouched. `down` false: heard from the air sky (a giant's), with no floor under it.
 */
function skyHear(pixels, w, h, cx, cy, r, d, air, day, clock, seed, manmade, ground, white, heard, down = true) {
    quiet = true;
    try {
        skyLights(pixels, w, h, cx, cy, r, d, air, day, clock, seed, manmade, ground, white, heard);
    }
    finally {
        quiet = false;
    }
    // Down here the thinnest air still has a voice (coordinator-1206, 2026-12-07): the air's thickness is heard from a floor
    // up, so thin air sounds thinner but never near silent; full air is heard as the air sky hears it.
    if (down && heard.near > 0)
        heard.near = veil * (HEARD_FLOOR + (1 - HEARD_FLOOR) * clamp01(air / 0.017));
}
/**
 * The floor under the terrain camera: the thinnest air is heard at this much of full air. The wind's loudness goes as its
 * level to the 1.2 (`skysound.ts`), so 0.66 keeps even the thinnest at over 0.6 of a full-air world's loudest.
 */
const HEARD_FLOOR = 0.66;
/**
 * What moves in the sky over a planet seen from inside its air (middle cx, cy, radius r, in cells; `d` how far down, as
 * `descentOf`; `air` its thickness, as `airOf`; `day` as `dayOf`; `clock` the sky's steady clock in seconds; `seed` the
 * planet's own number). `ground` is its climate and turn, or null (weather off, or none for it): then no lightning and no wind.
 * Lights are placed along the horizon: `s` across it (0 to 1, the screen's width and a little more) and `e` cells over it.
 * `heard`, when given, is filled with what SKY SOUND hears of this sky (R1205-18): it changes nothing drawn.
 */
function skyLights(pixels, w, h, cx, cy, r, d, air, day, clock, seed, manmade, ground, white, heard) {
    if (heard !== undefined) {
        // Heard nothing unless this sky is drawn (no air, not down in it: silence, never the last frame's wind).
        heard.near = 0;
        heard.wind = 0;
        heard.storm = 0;
        heard.lit = 0;
    }
    if (d <= 0 || air <= 0 || r <= 0)
        return;
    const thick = clamp01(air / 0.017);
    // No cut: the lights fade in over the first stretch of the way down, as the sky bands do.
    veil = clamp01(d / exports.SKY_FADE);
    if (heard !== undefined) {
        heard.near = veil * thick;
        heard.wind = 0;
        heard.storm = 0;
        heard.slot = Math.floor(clock / exports.FLASH_SLOT);
        heard.lit = 0;
        heard.loud = 0;
        heard.far = 1;
    }
    // The horizon's frame: the angle round the planet's middle that points at the middle of the screen, and how much of the
    // horizon the screen holds.
    const a0 = Math.atan2(h / 2 - cy, w / 2 - cx);
    const span = Math.min(Math.PI, (w * 1.3) / r);
    // How high the sky goes over the horizon, held to what the screen shows of it (from the horizon under the middle of the view
    // to the screen's far edge): what is placed by it stays in view.
    const top = Math.min(h * (0.2 + 0.9 * d), Math.max(h * 0.15, Math.hypot(w / 2 - cx, h / 2 - cy) - r + h / 2));
    const at = { x: 0, y: 0 };
    const place = (s, e) => {
        const a = a0 + (s - 0.5) * span;
        at.x = cx + (r + e) * Math.cos(a);
        at.y = cy + (r + e) * Math.sin(a);
        return at;
    };
    // The wind at your spot (the ground under the middle of the view, at the horizon): drifts trails across it.
    const drift = ground === null ? 0 : Math.max(-1, Math.min(1, gridAt(ground.grid.east, ground, Math.cos(a0) * 0.97, Math.sin(a0) * 0.97) / exports.WIND_REF)) * exports.WIND_CELLS * h;
    const driftS = drift / (r * span);
    // SKY SOUND hears the wind and the storm at that same spot (the wind's full speed, east and north).
    if (heard !== undefined && ground !== null) {
        const [sx, sy] = [Math.cos(a0) * 0.97, Math.sin(a0) * 0.97];
        heard.wind = clamp01(Math.hypot(gridAt(ground.grid.east, ground, sx, sy), gridAt(ground.grid.north, ground, sx, sy)) / exports.WIND_REF);
        heard.storm = clamp01(gridAt(ground.grid.storm, ground, sx, sy));
    }
    // ---------------------------------------------------------------- lightning, where the climate has a storm
    if (ground !== null) {
        const slot = Math.floor(clock / exports.FLASH_SLOT);
        const phase = clock / exports.FLASH_SLOT - slot;
        // Flash, dim, flash again, fade: a flicker within the slot.
        const flicker = phase < 0.14 ? 1 : phase < 0.28 ? 0.3 : phase < 0.4 ? 0.85 : Math.max(0, 1 - (phase - 0.4) / 0.45) * 0.45;
        const bolt = (0, engine_1.pixel)(225, 230, 255);
        for (let j = 0; j < exports.SPOTS; j += 1) {
            const s = hash(seed, slot, j * 8 + 1) * 1.1 - 0.05;
            // In the clouds over the ground near the horizon, a few towering just over it.
            const e = -h * 0.28 * hash(seed, slot, j * 8 + 2) ** 2 + h * 0.03 * hash(seed, slot, j * 8 + 3) - h * 0.01;
            const spot = place(s, Math.min(e, -1));
            const fury = gridAt(ground.grid.storm, ground, (spot.x - cx) / r, (spot.y - cy) / r);
            const strength = clamp01((fury - exports.STORM_FROM) / (1 - exports.STORM_FROM));
            if (strength <= 0 || hash(seed, slot, j * 8 + 4) >= strength * exports.FLASH_RATE * (0.4 + 0.6 * thick))
                continue;
            const { x, y } = place(s, e);
            // Nearer the viewer (farther under the horizon), bigger.
            const near = Math.min(3, 1 + Math.max(0, -e) / (h * 0.06));
            if (heard !== undefined) {
                // Each flash lit in this slot: SKY SOUND's thunder (loud as its storm, far as it is small: 1 at the horizon, 0 nearest).
                heard.lit += 1;
                heard.loud = Math.max(heard.loud, strength);
                heard.far = Math.min(heard.far, (3 - near) / 2);
            }
            const radius = (2 + 4 * hash(seed, slot, j * 8 + 5)) * near * (h / 360);
            const glow = flicker * (0.45 + 0.55 * strength);
            const lit = (0, engine_1.mix)(white, bolt, 0.5);
            for (let gy = Math.floor(y - radius); gy <= Math.ceil(y + radius); gy += 1) {
                for (let gx = Math.floor(x - radius); gx <= Math.ceil(x + radius); gx += 1) {
                    const fall = 1 - Math.hypot(gx + 0.5 - x, gy + 0.5 - y) / radius;
                    if (fall <= 0)
                        continue;
                    if (BAYER[(gx & 3) + ((gy & 3) << 2)] > fall * 1.3)
                        continue;
                    light(pixels, w, h, gx, gy, lit, glow * (0.35 + 0.65 * fall));
                }
            }
            // Now and then a bolt to the ground: a jagged line of light down toward the viewer, in the bright parts of the flicker.
            if (hash(seed, slot, j * 8 + 6) < 0.25 + 0.5 * strength && (phase < 0.14 || (phase >= 0.28 && phase < 0.4))) {
                const length = radius * (1.6 + 1.5 * hash(seed, slot, j * 8 + 7));
                const down = { x: (cx - x) / Math.hypot(cx - x, cy - y), y: (cy - y) / Math.hypot(cx - x, cy - y) };
                let [bx, by] = [x, y];
                const legs = 5;
                for (let k = 1; k <= legs; k += 1) {
                    const side = (hash(seed, slot * 7 + k, j) - 0.5) * radius * 0.9;
                    const nx = x + down.x * (length * k) / legs - down.y * side;
                    const ny = y + down.y * (length * k) / legs + down.x * side;
                    streak(pixels, w, h, bx, by, nx, ny, bolt, 0.95, 0.95);
                    [bx, by] = [nx, ny];
                }
            }
        }
    }
    // ---------------------------------------------------------------- meteors, best by night
    {
        const slot = Math.floor(clock / exports.METEOR_SLOT);
        const warm = (0, engine_1.pixel)(255, 236, 200);
        for (let back = 0; back < 2; back += 1) {
            const k = slot - back;
            for (let j = 0; j < 2; j += 1) {
                if (hash(seed, k, 900 + j * 9) >= exports.METEOR_RATE * (0.25 + 0.75 * (1 - day)))
                    continue;
                const life = 0.35 + 0.45 * hash(seed, k, 901 + j * 9);
                const age = clock - (k * exports.METEOR_SLOT + hash(seed, k, 902 + j * 9) * exports.METEOR_SLOT);
                if (age < 0 || age >= life)
                    continue;
                const s0 = hash(seed, k, 903 + j * 9);
                const e0 = top * (0.45 + 0.5 * hash(seed, k, 904 + j * 9));
                const speed = h * (0.5 + 0.6 * hash(seed, k, 905 + j * 9));
                const slant = (hash(seed, k, 906 + j * 9) - 0.5) * 1.6;
                const headAt = (t) => place(s0 + (slant * speed * t) / (r * span), e0 - speed * t);
                // Burns in, brightest past halfway, then out.
                const burn = Math.sin(Math.PI * Math.min(1, age / life) ** 0.7);
                const shine = burn * (1 - 0.6 * day) * (0.5 + 0.5 * thick);
                const { x: hx, y: hy } = headAt(age);
                const { x: tx, y: ty } = headAt(Math.max(0, age - 0.16));
                if (e0 - speed * age < h * 0.04)
                    continue;
                streak(pixels, w, h, tx, ty, hx, hy, warm, 0, shine);
            }
        }
    }
    if (!manmade)
        return;
    // ---------------------------------------------------------------- satellites: slow lights high up, glinting
    for (let i = 0; i < exports.SATELLITES; i += 1) {
        const period = 30 + 40 * hash(seed, 300, i);
        const t = (clock + hash(seed, 301, i) * period) / period;
        const part = t - Math.floor(t);
        if (part > 0.7)
            continue;
        const s = -0.1 + (part / 0.7) * 1.2;
        const e = top * (0.45 + 0.45 * hash(seed, 302, i)) + (part - 0.35) * top * 0.2 * (hash(seed, 303, i) - 0.5);
        const flareSlot = Math.floor(clock / 1.5);
        const flare = hash(seed, flareSlot, 310 + i) < 0.07 && clock - flareSlot * 1.5 < 0.5 ? 1 : 0;
        const shine = (0.3 + 0.7 * flare) * (0.35 + 0.65 * (1 - day));
        const { x, y } = place(s, e);
        light(pixels, w, h, x, y, white, shine);
    }
    // ---------------------------------------------------------------- crossing lights and their contrails, on the wind
    const trailCol = (0, engine_1.mix)(white, (0, engine_1.pixel)(200, 210, 230), 0.3);
    for (let i = 0; i < exports.CROSSERS; i += 1) {
        const period = 45 + 35 * hash(seed, 400, i);
        const offset = hash(seed, 401, i) * period;
        const e = h * (0.05 + 0.22 * hash(seed, 402, i)) * (0.6 + 0.6 * d);
        const way = hash(seed, 403, i) < 0.5 ? 1 : -1;
        const crossing = 0.6 * period;
        // Where the light is at a moment of its flight (s), or NaN out of its crossing.
        const sAt = (when) => {
            const into = (when + offset) - Math.floor((when + offset) / period) * period;
            if (into > crossing)
                return Number.NaN;
            const f = into / crossing;
            return way > 0 ? -0.1 + f * 1.2 : 1.1 - f * 1.2;
        };
        const now = sAt(clock);
        if (!Number.isNaN(now)) {
            const { x, y } = place(now, e);
            const strobe = clock - Math.floor(clock) < 0.12 ? 1 : 0.4;
            light(pixels, w, h, x, y, white, strobe * (0.5 + 0.4 * (1 - day)));
        }
        // The trail: where the light was, each dot drifted by the wind since, fading with age; brighter by day (lit vapour).
        for (let age = exports.TRAIL_STEP; age <= exports.TRAIL_TIME; age += exports.TRAIL_STEP) {
            const was = sAt(clock - age);
            if (Number.isNaN(was))
                continue;
            const fade = (1 - age / exports.TRAIL_TIME) ** 1.4 * (0.3 + 0.5 * day) * (0.5 + 0.5 * thick);
            const { x, y } = place(was + driftS * age, e + age * 0.04 * (h / 360));
            light(pixels, w, h, x, y, trailCol, fade);
            // Older vapour spreads: a second dot, dithered in.
            if (age > exports.TRAIL_TIME * 0.3 && BAYER[(Math.floor(x) & 3) + ((Math.floor(y) & 3) << 2)] < age / exports.TRAIL_TIME)
                light(pixels, w, h, x, y - 1, trailCol, fade * 0.6);
        }
    }
    // ---------------------------------------------------------------- a rare missile, arcing up from the horizon
    {
        const m = missileOf(seed, clock);
        if (m !== null) {
            const flame = (0, engine_1.pixel)(255, 214, 160);
            const smoke = (0, engine_1.mix)(white, (0, engine_1.pixel)(190, 180, 170), 0.4);
            const peak = top * m.peak;
            // A dotted arc: a dot each `MISSILE_DOT` cells along the path flown (never a line, never a shape).
            let lastX = Number.NaN;
            let lastY = Number.NaN;
            for (let t = 0; t <= Math.min(m.since, exports.MISSILE_BURN); t += 0.02) {
                const age = m.since - t;
                const fade = Math.max(0, 1 - age / exports.MISSILE_LINGER) ** 1.2 * (0.35 + 0.45 * day);
                const e = (0, exports.missileHeight)(t) * peak - h * 0.01;
                if (e < 0)
                    continue;
                const { x, y } = place(missileAcross(m, t) + driftS * age, e + age * 0.05 * (h / 360));
                if (Math.hypot(x - lastX, y - lastY) < exports.MISSILE_DOT)
                    continue;
                lastX = x;
                lastY = y;
                light(pixels, w, h, x, y, smoke, fade);
            }
            const e = (0, exports.missileHeight)(m.since) * peak - h * 0.01;
            if (m.since < exports.MISSILE_BURN && e >= 0) {
                const { x, y } = place(missileAcross(m, m.since), e);
                const shine = 0.75 + 0.25 * (1 - day);
                light(pixels, w, h, x, y, flame, shine);
            }
        }
    }
}
