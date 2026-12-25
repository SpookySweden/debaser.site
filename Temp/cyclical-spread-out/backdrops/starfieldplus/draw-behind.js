"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RED_AGE = exports.holeAway = void 0;
exports.sunArcs = sunArcs;
exports.holeLight = holeLight;
exports.drawBehind = drawBehind;
const engine_1 = require("../engine");
const body_1 = require("./body");
const galaxy_1 = require("./galaxy");
const jets_1 = require("./jets");
const grand_1 = require("./grand");
const portrait_1 = require("./portrait");
const moments_1 = require("./moments");
const around_1 = require("./around");
const starsky_1 = require("./starsky");
const twinkle_1 = require("./twinkle");
const inside_1 = require("./inside");
const looking_1 = require("../seeing/looking");
const skydial_1 = require("./skydial");
const universe_1 = require("./universe");
const loose_1 = require("./loose");
const powers_1 = require("./powers");
const sun_now_1 = require("./sun-now");
const draw_lists_1 = require("./draw-lists");
const draw_marks_1 = require("./draw-marks");
const hole_far_1 = require("./hole-far");
const faraway_1 = require("./faraway");
const sky_band_1 = require("./sky-band");
const nightsky_1 = require("./nightsky");
const framing_1 = require("./framing");
const state_1 = require("./state");
const whereabouts_1 = require("./whereabouts");
const on_page_1 = require("./on-page");
const in_view_1 = require("./in-view");
const hearth_1 = require("./hearth");
const hearth_live_1 = require("./hearth-live");
const glow_1 = require("../cyclical/glow");
/**
 * Nebulae: great faint clouds of colour among the systems, drawn as a sparse ordered dither every other cell (so even one that
 * fills the screen costs a quarter of the screen), thickest in the middle. NEBULAE sets how thick.
 */
const NEBULA_DYES = ['orchid', 'light-blue', 'brilliant-pink', 'mint', 'salmon', 'royal-blue'];
const NEBULAE = (() => {
    const random = (0, universe_1.seeded)(4242);
    return Array.from({ length: 9 }, () => {
        const turn = random() * Math.PI * 2;
        const out = 120 + random() * 320;
        return { x: out * Math.cos(turn), y: (random() - 0.5) * 120, z: out * Math.sin(turn), r: 90 + random() * 110, dye: NEBULA_DYES[Math.floor(random() * NEBULA_DYES.length)], tone: random() };
    });
})();
const SHADES = 64;
const shades = new Uint32Array(SHADES);
function drawNebulae(state, values, pixels, palette, rush) {
    // (OMEGA's galaxies, in RUSH: as thick as the gas the place has left, the knob's old 60 at the most: no knob there, LIVING SKY.)
    const thick = state.portrait?.clouds !== undefined ? 0.6 * (0, draw_marks_1.shareOf)(values, 'gasShare') : (0, state_1.num)(values, 'nebulae') / 100;
    if (thick <= 0)
        return;
    const { w, h, camera } = state;
    const black = (0, engine_1.pixel)(0, 0, 0);
    // (MIX: nebulae as RAINBOW has them.)
    const chosen = values.colours === 'mix' ? 'rainbow' : values.colours;
    // As wide apart and as big as the galaxy is (its `span`; RUSH's cosmos has none).
    const span = rush ? 1 : state.span;
    if (grand_1.grand.on) {
        bentNebulae(state, pixels, palette, thick, chosen);
        return;
    }
    for (const cloud of NEBULAE) {
        const cloudR = cloud.r * span;
        const cx = rush ? camera.x + (0, state_1.wrap)(cloud.x - camera.x, state_1.REPEAT) : cloud.x * span;
        const cy = rush ? camera.y + (0, state_1.wrap)(cloud.y - camera.y, state_1.REPEAT_UP) : cloud.y * span;
        const cz = rush ? camera.z + (0, state_1.wrap)(cloud.z - camera.z, state_1.REPEAT) : cloud.z * span;
        (0, universe_1.project)(camera, cx, cy, cz, w, h, draw_lists_1.where);
        // Close enough to be inside it: it is drawn as if a little way in front, filling the view thinly.
        const depth = Math.max(draw_lists_1.where.depth, cloudR * 0.6);
        if (draw_lists_1.where.depth < -cloudR)
            continue;
        const sx = draw_lists_1.where.depth < universe_1.NEAR_PLANE ? w / 2 : draw_lists_1.where.sx;
        const sy = draw_lists_1.where.depth < universe_1.NEAR_PLANE ? h / 2 : draw_lists_1.where.sy;
        const r = (cloudR * camera.focal) / depth;
        if (r < 4 || sx < -r || sx > w + r || sy < -r || sy > h + r)
            continue;
        const base = chosen === 'sky' || chosen === 'dyes' ? (0, engine_1.dye)(palette, cloud.dye) : chosen === 'rainbow' ? (0, engine_1.wheel)(cloud.tone) : (0, engine_1.dye)(palette, chosen === 'warm' ? 'tangerine' : 'white');
        // Fainter far off and up close, so it neither pops in nor smothers.
        const near = Math.min(1, Math.max(0, 1 - (draw_lists_1.where.depth - 500 * span) / (600 * span))) * Math.min(1, draw_lists_1.where.depth / cloudR + 0.4);
        const strength = thick * near;
        if (strength <= 0.02)
            continue;
        // Its shades worked out once (in 64 steps, finer than the eye sees through the dither), not mixed again for every dot.
        for (let s = 0; s < SHADES; s += 1)
            shades[s] = (0, on_page_1.overPage)(black, base, 0.1 + ((s + 0.5) / SHADES) * strength * 0.22);
        const y0 = Math.max(0, Math.floor(sy - r)) & ~1;
        const y1 = Math.min(h - 1, Math.ceil(sy + r));
        const rr = r * r;
        for (let y = y0; y <= y1; y += 2) {
            const dy = y - sy;
            // Only the span of this row inside the circle, not the corners of the square round it.
            const half = Math.sqrt(Math.max(0, rr - dy * dy));
            const x0 = Math.max(0, Math.floor(sx - half)) & ~1;
            const x1 = Math.min(w - 1, Math.ceil(sx + half));
            const row = y * w;
            const bayerRow = ((y >> 1) & 3) << 2;
            for (let x = x0 + ((y >> 1) & 1); x <= x1; x += 2) {
                const dx = x - sx;
                const d2 = (dx * dx + dy * dy) / rr;
                if (d2 >= 1)
                    continue;
                const fall = (1 - d2) * (1 - d2);
                const i = row + x;
                if (pixels[i] === 0 && fall * strength > draw_marks_1.BAYER[((x >> 1) & 3) + bayerRow])
                    pixels[i] = shades[Math.min(SHADES - 1, Math.floor(fall * SHADES))];
            }
        }
    }
}
/** The same clouds, bent round GRAND's hole: each cell by the sky it shows (`skyFrom`), so the bend carries their shapes. */
function bentNebulae(state, pixels, palette, thick, chosen) {
    const { w, h, camera, span } = state;
    const black = (0, engine_1.pixel)(0, 0, 0);
    const across = (w + 1) >> 1;
    const down = (h + 1) >> 1;
    for (const cloud of NEBULAE) {
        const r = cloud.r * span;
        const [x, y, z] = [cloud.x * span - camera.x, cloud.y * span - camera.y, cloud.z * span - camera.z];
        const distance = Math.hypot(x, y, z);
        if (distance < 1e-3)
            continue;
        const near = Math.min(1, Math.max(0, 1 - (distance - 500 * span) / (600 * span))) * Math.min(1, distance / r + 0.4);
        const strength = thick * near;
        if (strength <= 0.02)
            continue;
        const base = chosen === 'sky' || chosen === 'dyes' ? (0, engine_1.dye)(palette, cloud.dye) : chosen === 'rainbow' ? (0, engine_1.wheel)(cloud.tone) : (0, engine_1.dye)(palette, chosen === 'warm' ? 'tangerine' : 'white');
        for (let s = 0; s < SHADES; s += 1)
            shades[s] = (0, on_page_1.overPage)(black, base, 0.1 + ((s + 0.5) / SHADES) * strength * 0.22);
        const [dx, dy, dz] = [x / distance, y / distance, z / distance];
        const t = r / Math.max(distance, r * 0.6);
        const least = 1 / Math.sqrt(1 + t * t);
        const inv = 1 / (t * t);
        for (let gy = 0; gy < down; gy += 1) {
            const row = gy * across;
            const out = gy * 2 * w + (gy & 1);
            const bayerRow = (gy & 3) << 2;
            for (let gx = 0; gx < across; gx += 1) {
                const i = row + gx;
                const c = grand_1.skyX[i] * dx + grand_1.skyY[i] * dy + grand_1.skyZ[i] * dz;
                if (c <= least)
                    continue;
                const d2 = (1 / (c * c) - 1) * inv;
                if (d2 >= 1)
                    continue;
                const fall = d2 > 0 ? (1 - d2) * (1 - d2) : 1;
                if (fall * strength <= draw_marks_1.BAYER[(gx & 3) + bayerRow])
                    continue;
                const px = gx * 2 + (gy & 1);
                if (px < w && pixels[out + gx * 2] === 0)
                    pixels[out + gx * 2] = shades[Math.min(SHADES - 1, (fall * SHADES) | 0)];
            }
        }
    }
}
/** A sun behind GRAND's hole: the arc it is drawn out to where it is seen (`sx`, `sy`), and its second picture on the hole's far side. */
function sunArcs(pixels, w, h, camera, x, y, z, sx, sy, spread, colour, black, lit) {
    if (spread > ARC_FROM)
        (0, grand_1.arc)(pixels, w, h, sx, sy, spread, (0, on_page_1.overPage)(black, colour, (0, grand_1.drawnOut)(0.5 * lit, spread)), black);
    const [dx, dy, dz] = [x - camera.x, y - camera.y, z - camera.z];
    const length = Math.hypot(dx, dy, dz);
    const light = (0, grand_1.twinOf)(dx / length, dy / length, dz / length);
    if (light <= 0.05)
        return;
    const depth = grand_1.spot.x * camera.fx + grand_1.spot.y * camera.fy + grand_1.spot.z * camera.fz;
    if (depth < 0.05)
        return;
    const tx = w / 2 + ((grand_1.spot.x * camera.rx + grand_1.spot.y * camera.ry + grand_1.spot.z * camera.rz) / depth) * camera.focal;
    const ty = h / 2 - ((grand_1.spot.x * camera.ux + grand_1.spot.y * camera.uy + grand_1.spot.z * camera.uz) / depth) * camera.focal;
    (0, grand_1.arc)(pixels, w, h, tx, ty, grand_1.spot.spread, (0, on_page_1.overPage)(black, colour, (0, grand_1.drawnOut)(0.6 * light * lit, grand_1.spot.spread)), black);
}
/** Past this spread, a star seen through GRAND's bend is drawn out to an arc. */
const ARC_FROM = 1.4;
/** A far star's second picture, on the far side of GRAND's hole. */
function bentTwin(state, n, pixels, chosen, black, fromSet) {
    const { w, h, camera } = state;
    const light = (0, grand_1.twinOf)(state.stars[n * 3], state.stars[n * 3 + 1], state.stars[n * 3 + 2]);
    if (light <= 0.05)
        return;
    const depth = grand_1.spot.x * camera.fx + grand_1.spot.y * camera.fy + grand_1.spot.z * camera.fz;
    if (depth < 0.05)
        return;
    const sx = w / 2 + ((grand_1.spot.x * camera.rx + grand_1.spot.y * camera.ry + grand_1.spot.z * camera.rz) / depth) * camera.focal;
    const sy = h / 2 - ((grand_1.spot.x * camera.ux + grand_1.spot.y * camera.uy + grand_1.spot.z * camera.uz) / depth) * camera.focal;
    if (sx < 0 || sx >= w || sy < 0 || sy >= h)
        return;
    const tone = state.starTone[n];
    const base = chosen === 'sky' ? draw_marks_1.heatDyes[draw_marks_1.STAR_HEAT_OF[Math.floor(((tone * 7.31) % 1) * draw_marks_1.STAR_HEAT_OF.length)]] : fromSet(tone);
    (0, grand_1.arc)(pixels, w, h, sx, sy, grand_1.spot.spread, (0, on_page_1.overPage)(black, base, (0, grand_1.drawnOut)(light * (0.2 + 0.5 * ((tone * 13) % 1) ** 2.2), grand_1.spot.spread)), black);
}
/** NIGHT SKY (`./faraway.ts`): how far along everything far has drawn away in this picture: by the star the camera is nearest to, for its size. OMEGA's, never in RUSH. */
const SHOWN_ALONG = new WeakMap();
function farAlong(state, camera, still) {
    faraway_1.farNow.nearest = 0;
    const g = (0, whereabouts_1.starsOf)(state);
    if (!faraway_1.AWAY.on || g === 1 || state.rushing || state.portrait === null) {
        SHOWN_ALONG.delete(state);
        return 0;
    }
    const heart = state.holes.find((hole) => hole.giant === true);
    const toHeart = heart === undefined ? Infinity : Math.hypot(heart.x - camera.x, heart.y - camera.y, heart.z - camera.z);
    const room = Math.min(state.w, state.h) / 2;
    const { off } = state.sb;
    let along = 0;
    if (faraway_1.farNow.each.length < state.systems.length)
        faraway_1.farNow.each = new Float32Array(state.systems.length);
    // (One destroyed counts still: the sky over the place does not rush back in.)
    for (let k = 0; k < state.systems.length; k += 1) {
        const s = state.systems[k];
        const arrival = ((s.reach * (0, whereabouts_1.sunIn)(state) * 1.1 + s.radius * 2) * camera.focal) / room / g;
        along = Math.max(along, faraway_1.farNow.each[k] = (0, faraway_1.awayAlong)(Math.hypot(s.x + off[k * 3] - camera.x, s.y + off[k * 3 + 1] - camera.y, s.z + off[k * 3 + 2] - camera.z), arrival, toHeart));
    }
    faraway_1.farNow.nearest = along;
    // (On a flight to the heart it is let go at once: a star passed on the way never draws off the hole you are going to.)
    // (THE HOLE IS FAR: none is drawn off, so the night falls and lifts by where one is alone, and coming back gives it back.)
    const want = state.visit?.heart === undefined || state.visit.heart.truly !== undefined ? along : along * (1 - Math.min(1, state.visit.arrive)) ** 4;
    // (A flight leaves a star, and comes to the next, through all of it in a few pictures: then it follows on at `AWAY.pace`. At rest it
    // is there to the last bit; motion off, at once.)
    const was = still ? undefined : SHOWN_ALONG.get(state);
    // (By the sky's own clock, so it takes as long on a slow machine as on a quick one.)
    const go = was === undefined ? 0 : faraway_1.AWAY.pace * Math.min(3, Math.max(1, Math.round((state.clock - was.clock) * 60)));
    const now = was === undefined ? want : want > was.along ? Math.min(want, was.along + go) : Math.max(want, was.along - go);
    SHOWN_ALONG.set(state, { along: now, clock: state.clock });
    return now;
}
/** How many times farther off than it is a hole is drawn (`./faraway.ts`). */
const holeAway = (hole, camera) => (0, faraway_1.holeOff)(hole, camera);
exports.holeAway = holeAway;
/** How much of a hole drawn away is still drawn (`own`: its dark radius as it is): all of it while that is a cell on the screen, none under a quarter (its bright disc is five times as wide); all of it, always, out in the galaxy. */
function holeLight(hole, own, camera) {
    if (hole.truly !== undefined)
        return (0, hole_far_1.shownAt)((own * camera.focal) / Math.max(1e-30, Math.hypot(hole.x - camera.x, hole.y - camera.y, hole.z - camera.z)));
    const by = (0, exports.holeAway)(hole, camera);
    if (by === 1)
        return 1;
    const cells = ((own / by) * camera.focal) / Math.max(1e-6, Math.hypot(hole.x - camera.x, hole.y - camera.y, hole.z - camera.z));
    const shown = Math.max(0, Math.min(1, (cells - 0.25) / 0.75));
    return 1 - (1 - shown) * Math.min(1, by - 1);
}
/** How much of the galaxy's own body goes as it draws away: of its suns, of their light, of its haze (it is left as the faint river a night sky has). */
const NIGHT_BODY = { count: 0.45, light: 0.4, haze: 1 };
/** How much of its gas's light goes in a galaxy with no sun lit yet. */
const UNLIT_LESS = 0.6;
/** The least share of the river's dots that stays close by a world. */
const RIVER_KEPT = 0.8;
/** By night a far star is up to that much brighter: a hard point, where a galaxy is soft. And the brightest have arms of light up to so many cells long. */
const STAR_MORE = 0.3;
const STAR_ARMS = 7;
/** How many of the small far galaxies there are in the clearest sky, how soon the galaxy's own suns hide them, and their inks (pale, warm and cool). */
const SMALL_SHARE = 0.16;
const SMALL_HID = 2.6;
const YOUNG_DYES = ['light-blue', 'white', 'light-blue', 'candy', 'mint'];
const FAR_DYES = ['vellum', 'salmon', 'light-blue', 'candy', 'coral', 'white', 'light-blue', 'vellum'];
/** The web's galaxies as they are drawn, drawn away (kept: nothing is made a picture; a painted one has no ink of its own, so the last one's is taken off it). */
const drawnFar = [];
function farDrawn(list, by) {
    drawnFar.length = list.length;
    for (let n = 0; n < list.length; n += 1)
        drawnFar[n] = Object.assign(drawnFar[n] ?? {}, list[n], { size: list[n].size / by, ink: list[n].ink });
    return drawnFar;
}
/** The age at which its suns are as old as they get (`cyclical/phase-layer.ts`'s own number). */
exports.RED_AGE = 0.85;
/** How often the far stars' sky has changed (`drawField`), and whose it is. */
const skyAsked = { of: null, times: 0 };
/**
 * THE LONG RED GLOW, for a galaxy's grains at `state.age` (none, as in STARFIELDPLUS: nothing changes). The hot grains are the short-lived
 * suns, so as it ages each place is left with its cooler ones: `cool`, how much cooler its light is at age 1; `fade`, how much of it
 * the hottest place has lost. `heat`: in COLOURS MIX its body goes from every colour to its suns' own between these two ages (the
 * second is where the phase layer turns to SKY, `phase-layer.ts` 0.6 of `RED_AGE`), so it never changes colour at a stroke while you are in it.
 */
const ARMS = { cool: 0.5, fade: 0.55, heat: [0.21, 0.51] };
/** The far stars of `seen`'s words `from` to `to`, `drawn` of them drawn already; says how many are now. (By itself, as `body.ts`'s `someGrains` is and for its reason.) */
function someStars(now, from, to, drawn) {
    const { state, pixels, w, h, camera, focal, chosen, black, fromSet, skyOn, sky, twinkle, gasTwinkle, along, picked, white, nightInk, seen } = now;
    let skyDrawn = drawn;
    for (let word = from; word < to; word += 1)
        for (let bits = seen[word]; bits !== 0; bits &= bits - 1) {
            const n = (word << 5) + 31 - Math.clz32(bits & -bits);
            const lit = skyOn ? (0, starsky_1.lightOf)(sky, n) : 1;
            if (lit <= 0)
                continue;
            let x = state.stars[n * 3], y = state.stars[n * 3 + 1], z = state.stars[n * 3 + 2];
            let spread = 1;
            if (grand_1.grand.on) {
                bentTwin(state, n, pixels, chosen, black, fromSet);
                (0, grand_1.imageOf)(x, y, z);
                [x, y, z, spread] = [grand_1.spot.x, grand_1.spot.y, grand_1.spot.z, grand_1.spot.spread];
            }
            const depth = x * camera.fx + y * camera.fy + z * camera.fz;
            if (depth < 0.05)
                continue;
            const sx = w / 2 + ((x * camera.rx + y * camera.ry + z * camera.rz) / depth) * focal;
            const sy = h / 2 - ((x * camera.ux + y * camera.uy + z * camera.uz) / depth) * focal;
            if (sx < 0 || sx >= w || sy < 0 || sy >= h)
                continue;
            if (skyOn && (skyDrawn += 1) > starsky_1.FARSKY.most)
                continue;
            const tone = state.starTone[n];
            const flicker = (1 - twinkle * 0.7 * (0.5 + 0.5 * Math.sin((state.t + state.heldT) * (3 + tone * 7) + tone * 40))) * lit * (gasTwinkle > 0 ? (0, twinkle_1.twinkleOf)((0, starsky_1.throughOf)(sky, n) * gasTwinkle, n, state.t + state.heldT) : 1);
            const bright = (tone * 13) % 1;
            const heat = draw_marks_1.STAR_HEAT_OF[Math.floor(((tone * 7.31) % 1) * draw_marks_1.STAR_HEAT_OF.length)];
            const base = chosen === 'sky' ? draw_marks_1.heatDyes[skyOn ? Math.max(0, Math.min(draw_marks_1.STAR_HEAT.length - 1, Math.round(heat + (0, starsky_1.tintOf)(sky, n) * (draw_marks_1.STAR_HEAT.length - 1)))) : heat] : along > 0 ? (0, engine_1.mix)(fromSet(tone), nightInk(heat, (0, starsky_1.tintOf)(sky, n)), picked === 'mix' ? along : 0) : fromSet(tone);
            const px = Math.floor(sx);
            const py = Math.floor(sy);
            const i = py * w + px;
            const under = pixels[i];
            pixels[i] = (0, on_page_1.laidOn)(under, (0, on_page_1.overPage)(black, base, Math.min(0.95, 0.14 + STAR_MORE * along * ((tone * 29) % 1) + 0.6 * bright ** 2.2) * flicker));
            if (spread > ARC_FROM) {
                (0, grand_1.arc)(pixels, w, h, sx, sy, spread, (0, on_page_1.overPage)(black, base, (0, grand_1.drawnOut)(0.2 + 0.6 * bright ** 2.2, spread) * flicker), black);
                continue;
            }
            if (bright > draw_marks_1.GLINT && px > 0 && px < w - 1 && py > 0 && py < h - 1) {
                // The glint: the four cells round it, fainter, and its middle nearly white.
                pixels[i] = (0, on_page_1.laidOn)(under, (0, engine_1.mix)(base, white, 0.5 * flicker));
                const arm = (0, on_page_1.overPage)(black, base, 0.35 * flicker);
                pixels[i - 1] = (0, on_page_1.laidOn)(pixels[i - 1], arm);
                pixels[i + 1] = (0, on_page_1.laidOn)(pixels[i + 1], arm);
                pixels[i - w] = (0, on_page_1.laidOn)(pixels[i - w], arm);
                pixels[i + w] = (0, on_page_1.laidOn)(pixels[i + w], arm);
                const long = along > 0 ? along * STAR_ARMS * ((bright - draw_marks_1.GLINT) / (1 - draw_marks_1.GLINT)) ** 1.6 : 0;
                for (let a = 1; a <= long; a += 1) {
                    const ray = (0, on_page_1.overPage)(black, base, 0.75 * (1 - a / (long + 1)) * flicker);
                    if (px - a >= 0)
                        pixels[i - a] = (0, on_page_1.laidOn)(pixels[i - a], ray);
                    if (px + a < w)
                        pixels[i + a] = (0, on_page_1.laidOn)(pixels[i + a], ray);
                    if (py - a >= 0)
                        pixels[i - a * w] = (0, on_page_1.laidOn)(pixels[i - a * w], ray);
                    if (py + a < h)
                        pixels[i + a * w] = (0, on_page_1.laidOn)(pixels[i + a * w], ray);
                }
            }
        }
    return skyDrawn;
}
/** What lies behind every system. */
/** (The pauses are for a picture nobody sees, drawn in pieces: `renderSteps` in `sim.ts`.) */
function* drawBehind(f) {
    const { state, values, pixels, palette, w, h, realCamera, gcam, camera, picked, chosen, fromSet, cool, sunColour, white, size, twinkle, focal, rush, portrait, wave, still, farGround, starless, heartShare, } = f;
    // THE GALAXY behind everything (`./galaxy.ts`): its band, its glow, the far galaxies. GALAXY 0 draws none of it and leaves
    // the far stars as they were.
    const galaxy = (0, state_1.num)(values, 'galaxy') / 100;
    // NIGHT SKY: how far off everything far is drawn (1 out in the galaxy: as it always was).
    faraway_1.farNow.along = farAlong(state, gcam, still || wave > 0.5); // (seen from outside, or just come to: at once, whatever it was when last left)
    const { along } = faraway_1.farNow;
    // (Before its first suns a galaxy has no stars to show anywhere in it: its sky is black, with a little gas.)
    const unlit = starless ? 0 : 1;
    // (A faint dot goes toward the empty sky's own colour there, never darker than it: on a dark violet page black specks showed.)
    const black = along > 0 ? (0, engine_1.mix)(f.black, farGround, along) : f.black;
    // GRAND (`./grand.ts`): OMEGA's giant hole bends the whole sky, each thing as it is drawn.
    grand_1.grand.on = false;
    grand_1.grand.drawn = false;
    // One that is out between the suns does too, when it is near enough to look bigger.
    let grandHole = null;
    let mainHole = null;
    let mainSize = 0;
    // HEARTH (`./hearth-live.ts`): how much of the galaxy is drawn as one seen from outside.
    let hearth = 0;
    let cloudsLeft = 1;
    // (A galaxy of gas too: its hole's look fades by 1 - wave where it is drawn, as a lit one's does.)
    if ((0, framing_1.grandly)(state) && wave < 1) {
        if (heartShare > 0)
            for (const hole of state.holes)
                if (hole.giant === true) {
                    grandHole = hole;
                    break;
                }
        if (grandHole !== null) {
            mainHole = grandHole;
            mainSize = ((0, hole_far_1.darkOf)(grandHole) * heartShare) / (0, exports.holeAway)(grandHole, gcam);
            (0, grand_1.setGrand)(camera, grandHole.x, grandHole.y, grandHole.z, mainSize, w, h);
            Object.assign(draw_lists_1.giantSeen, { hx: grand_1.grand.hx, hy: grand_1.grand.hy, front: grand_1.grand.front, edge: grand_1.grand.edge, distance: grand_1.grand.distance, ahead: grand_1.grand.ex * camera.fx + grand_1.grand.ey * camera.fy + grand_1.grand.ez * camera.fz, reach: (0, grand_1.grandReach)(camera.focal) });
        }
        let biggest = Math.max(draw_lists_1.LOOSE_FROM, (camera.focal * mainSize) / Math.max(1e-6, grandHole === null ? 1 : draw_lists_1.giantSeen.distance));
        let plain = 0;
        for (const hole of state.holes) {
            if (hole.giant === true)
                continue;
            if (plain >= Math.round((universe_1.MOST_HOLES * (0, state_1.num)(values, 'holes')) / 100))
                break;
            plain += 1;
            const by = (0, exports.holeAway)(hole, gcam);
            const rad = ((hole.r / by) * (0.5 + 0.5 * (0, state_1.num)(values, 'size')) * camera.focal) / Math.max(1e-6, Math.hypot(hole.x - camera.x, hole.y - camera.y, hole.z - camera.z));
            if (rad > biggest)
                [biggest, mainHole, mainSize] = [rad, hole, (hole.r / by) * (0.5 + 0.5 * (0, state_1.num)(values, 'size'))];
        }
        if (mainHole !== null) {
            if (mainHole !== grandHole)
                (0, grand_1.setGrand)(camera, mainHole.x, mainHole.y, mainHole.z, mainSize, w, h);
            grand_1.grand.on && (grand_1.grand.on = Math.round((0, state_1.num)(values, 'holes')) > 0 || (starless && mainHole === grandHole));
            if (grand_1.grand.on && (galaxy > 0 || (portrait?.clouds !== undefined ? portrait.clouds.length > 0 : (0, state_1.num)(values, 'nebulae') > 0)))
                (0, grand_1.skyFrom)(camera, w, h);
        }
    }
    const from = grand_1.CARE.now();
    const holed = { is: false };
    /** A hole drawn GRAND, with all it has round it, behind it and in front. */
    // (G1: a hole is the galaxy's: from the galaxy camera, also when drawn in among the systems.)
    const drawWhole = (hole, own, colour, whole) => {
        // (NIGHT SKY: drawn away it is that much smaller, and gone from the picture before it is a speck.)
        const dark = own / (0, exports.holeAway)(hole, gcam);
        const part = whole * holeLight(hole, own, gcam);
        if (part <= 0)
            return;
        const ink = draw_lists_1.laterAt.length > 0 ? draw_lists_1.heartInk : undefined;
        // (One out between the suns, behind you or far aside: nothing of it is worked out. Not where its colours are asked for.)
        const past = hole !== mainHole && ink === undefined ? (0, grand_1.outOfSight)(gcam, hole.x, hole.y, hole.z, dark, w, h) : 0;
        if (past > 0) {
            holed.is = true;
            (0, grand_1.passGrand)(past);
            if (mainHole !== null) {
                const { on } = grand_1.grand;
                (0, grand_1.setGrand)(gcam, mainHole.x, mainHole.y, mainHole.z, mainSize, w, h);
                grand_1.grand.on = on;
            }
            return;
        }
        if (hole !== mainHole)
            (0, grand_1.setGrand)(gcam, hole.x, hole.y, hole.z, dark, w, h);
        const look = { camera: gcam, clock: still ? 0 : (0, state_1.holeTime)(state), colour, white, black: f.black, light: hole.giant === true ? state.heartLight : 0, part, share: still ? 1 : state.care.share, page: on_page_1.PAGE.on ? on_page_1.PAGE.ink : undefined };
        holed.is = true;
        // (C8: an unlit galaxy has no sun yet to light round its heart. By the hole's own size, not the drawn one: its streams keep
        // their places as it draws away, and are worked out once.)
        (0, around_1.setSources)(starless ? draw_lists_1.NO_SUNS : state.systems, (k) => sunColour((0, sun_now_1.heatSeen)(state, k, state.systems[k].heat), (state.systems[k].heat * 7.3) % 1, k), hole.x, hole.y, hole.z, (0, grand_1.radiiOff)(own * (hole.giant === true ? (0, hole_far_1.heartGear)(hole) : 1), 1));
        (0, around_1.drawAround)(pixels, w, h, look, true, ink);
        (0, grand_1.drawGrand)(pixels, w, h, look, ink);
        (0, around_1.drawAround)(pixels, w, h, look, false, ink);
        if (hole !== mainHole && mainHole !== null) {
            const { on } = grand_1.grand;
            (0, grand_1.setGrand)(gcam, mainHole.x, mainHole.y, mainHole.z, mainSize, w, h);
            grand_1.grand.on = on;
        }
    };
    // (WEIGHT: no light comes from behind, so none is worked out; what follows still needs to know the holes.)
    if (looking_1.SEEING.layer === 'weight')
        return { galaxy, grandHole, from, holed, drawWhole, shut: false, hearth, cloudsLeft };
    // INSIDE A STORM: not a cell of what follows would be seen (`inside.ts`): not worked out. (What goes on by itself does.)
    const shut = (0, inside_1.farSkyShut)(state);
    const web = galaxy_1.farSky.list;
    // (A galaxy put back from a saved scene has no list of the web's: the painted ones it falls back to draw off like any.)
    if (along > 0)
        galaxy_1.farSky.list = farDrawn(web ?? (0, galaxy_1.farGalaxies)(), (0, faraway_1.awayBy)(along, Infinity));
    if (!shut)
        (0, galaxy_1.drawGalaxy)(camera, w, h, pixels, galaxy, palette, { sky: chosen === 'sky', set: fromSet }, portrait === null || rush ? 1 : 0, 1 - portrait_1.FAR_DIM * wave);
    galaxy_1.farSky.list = web;
    yield;
    const hour = (0, nightsky_1.skyHour)(galaxy_1.farSky.hour);
    // NIGHT SKY: the far galaxies, small and soft, where the galaxy's own suns do not stand in front (`./nightsky.ts`).
    if (along > 0 && state.sky !== null && !shut)
        (0, nightsky_1.drawSmall)(pixels, w, h, gcam, { seed: portrait?.field?.seed ?? 0, share: along * SMALL_SHARE * (galaxy_1.farSky.share ?? hour.galaxies), real: galaxy_1.farSky.near, shown: along, grow: hour.grow, before: (x, y, z) => SMALL_HID * (0, starsky_1.depthAt)(state.sky, x, y, z), inks: FAR_DYES.map((name, n) => (0, looking_1.farInk)(palette, (0, engine_1.dye)(palette, name), n)), youngInks: YOUNG_DYES.map((name, n) => (0, looking_1.farInk)(palette, (0, engine_1.dye)(palette, name), n)), young: hour.young, black });
    if (portrait !== null && !rush && !shut) {
        // THE GALAXY'S BODY (OMEGA GRAND parts 2 and 9, `./body.ts`): its other suns, in place of the band.
        const suns = Math.min(state.systems.length, Math.round((0, state_1.num)(values, 'systems')));
        const gasBody = starless || (0, portrait_1.gasOnly)(Math.round((0, state_1.num)(values, 'systems')), (0, skydial_1.coreOf)(state.systems), state.age); // SKY
        const old = state.age ?? 0;
        const heated = picked === 'mix' ? Math.min(1, Math.max(0, (old - ARMS.heat[0]) / (ARMS.heat[1] - ARMS.heat[0]))) : 1;
        const band = (heat, tone) => (heated === 0 ? fromSet(tone) : heated === 1 ? sunColour(heat * (1 - ARMS.cool * old), tone) : (0, engine_1.mix)(fromSet(tone), sunColour(heat * (1 - ARMS.cool * old), tone), heated));
        if (gasBody)
            draw_lists_1.grainInks.fill((0, looking_1.coldGas)(palette, (0, engine_1.dye)(palette, portrait_1.GAS_DYE)));
        // (A galaxy's body is its band, not its suns: in MIX, every colour, as V4's grains had it.)
        else if ((0, looking_1.looking)() !== null) {
            (0, looking_1.grainInksInto)((0, looking_1.looking)(), palette, wave, draw_lists_1.grainInks);
            // (An old place's light is that of its cooler suns: the ink they have when young, from the hottest down, so none is read after it is changed.)
            if (old > 0)
                for (let n = 255; n >= 0; n -= 1)
                    draw_lists_1.grainInks[n] = (0, engine_1.mix)(draw_lists_1.grainInks[Math.floor(n * cool * (1 - old))], farGround, ARMS.fade * old * (n / 256));
        }
        else
            for (let n = 0; n < 256; n += 1) {
                const heat = n / 256;
                const ink = (0, engine_1.mix)((0, engine_1.mix)(band(heat, (0, body_1.grainHue)(heat)), white, (0, body_1.grainWhite)(heat) * (1 - old)), band(heat, (0, body_1.farHue)(heat)), wave);
                draw_lists_1.grainInks[n] = old === 0 ? ink : (0, engine_1.mix)(ink, farGround, ARMS.fade * old * heat);
            }
        for (let k = 0; k < state.systems.length; k += 1)
            draw_lists_1.bodySuns[k] = gasBody || (0, sun_now_1.sunHere)(state, k)?.light === 0 || (k >= suns && state.sb.pins[k] !== 1) || (0, loose_1.gone)(state.sb, k) ? 0 : state.sb.how[k] === powers_1.DWARF && (0, sun_now_1.sunHere)(state, k) === null ? white : sunColour((0, sun_now_1.heatSeen)(state, k, state.systems[k].heat), (state.systems[k].heat * 7.3) % 1, k);
        yield;
        const close = (0, body_1.closeShare)((0, whereabouts_1.followedRadii)(state, size, realCamera));
        // HEARTH: seen from outside in its own light, today's body is what is left of it.
        const asked = hearth_1.HEARTH.on && state.features.omega && !gasBody && looking_1.SEEING.lens === null && (looking_1.SEEING.layer === 'natural' || looking_1.SEEING.layer === 'gases' || looking_1.SEEING.layer === 'heat') ? (0, hearth_live_1.hearthNow)(state, portrait, camera, pixels, w, h, { wave, palette, still, ground: farGround, age: old / exports.RED_AGE, gas: (0, draw_marks_1.shareOf)(values, 'gasShare'), young: (0, draw_marks_1.shareOf)(values, 'youngShare'), way: looking_1.SEEING.layer, mist: (0, glow_1.glowIn)(values) }) : null;
        hearth = asked?.by ?? 0;
        cloudsLeft = asked?.clouds ?? 1;
        // (NIGHT SKY: with its haze gone the river is only its dots, so by a world more of them stay than there were.)
        // (HEARTH: as it comes the grains go one by one, each as bright as ever till it goes: dimmer and still there they cost as much, and hung before the disc as a veil.)
        const body = asked?.body ?? 1;
        const kept = Math.max(close, RIVER_KEPT * along) * (1 - NIGHT_BODY.count * along) * body * (1 - 0.85 * (1 - body));
        const shown = gasBody ? 1 : (0, portrait_1.litShare)(suns, (0, skydial_1.coreOf)(state.systems)) /* SKY */;
        if (body > 0)
            (0, body_1.drawBody)(pixels, w, h, camera, portrait, {
                // (NEAR WAYS: the band is this galaxy's own suns, seen from inside: as it comes this body goes, or they are there twice.)
                count: Math.round((1 - sky_band_1.bandNow.share ** 2) * (0, body_1.bodyCount)(portrait, (0, portrait_1.grainCount)(portrait, camera, shown), shown, wave) * kept),
                stands: 1 / kept,
                haze: body * (1 - NIGHT_BODY.haze * along) * (1 - sky_band_1.bandNow.share),
                sun: state.outer.sun,
                light: (asked?.shines ?? 1) * (gasBody ? 1 : 1 - portrait_1.GRAIN_AGE * (state.age ?? 0)) * (1 - NIGHT_BODY.light * along) * (starless ? 1 - UNLIT_LESS * along : 1),
                small: (gasBody ? portrait_1.GAS_GATHER : 1) * (0, portrait_1.settled)(state.outer.p),
                bend: 1 - wave,
                outside: wave,
                heart: grandHole?.r ?? 0,
                near: grandHole?.truly !== undefined,
                gulf: grandHole?.truly?.gulf ?? 0,
                clock: still ? 0 : (0, state_1.holeTime)(state),
                ground: farGround,
                white,
                inks: draw_lists_1.grainInks,
                suns: draw_lists_1.bodySuns,
                tones: gasBody ? body_1.GAS_TONES : undefined,
                care: still ? 1 : state.care.share,
                tints: asked?.tints ?? undefined,
                tinted: hearth,
            });
        asked?.draw();
        const jetsOf = gasBody ? undefined : state.holes.find((hole) => hole.giant === true);
        if (jetsOf !== undefined) {
            const was = jetsOf.truly === undefined ? jetsOf : { ...jetsOf, truly: undefined };
            const jets = { radius: portrait.radius, heart: jetsOf, clock: still ? 0 : (0, state_1.holeTime)(state), ground: farGround, white, gold: (0, looking_1.looking)() !== null ? (0, looking_1.hotInk)((0, looking_1.looking)(), palette) : chosen === 'sky' ? (0, engine_1.dye)(palette, 'tangerine') : fromSet(0.08), light: (1 - 0.55 * (0, portrait_1.settled)(state.outer.p)) * holeLight(was, (0, grand_1.grandRadius)(was.r) * heartShare, gcam), away: (0, exports.holeAway)(was, gcam) }; // (NIGHT SKY: they draw off with their hole, and go when it does.)
            if (jetsOf.truly === undefined)
                (0, jets_1.drawJets)(pixels, w, h, camera, jets);
            else {
                // THE HOLE IS FAR: the galaxy's great jets are seen from outside it, as they were, out of a point (from a sun they would point at a thing too far off to see); and come right to the hole, their foot is, by the hole's own size.
                const beside = holeLight(jetsOf, (0, hole_far_1.darkOf)(jetsOf) * heartShare, gcam);
                (0, jets_1.drawJets)(pixels, w, h, camera, { ...jets, light: jets.light * (1 - beside) * wave, foot: (0, hole_far_1.heartGear)(jetsOf) });
                (0, jets_1.drawJets)(pixels, w, h, camera, { ...jets, light: beside, away: (0, hole_far_1.heartGear)(jetsOf), unit: 1 / (0, hole_far_1.heartGear)(jetsOf) });
            }
        }
        asked?.last();
    }
    yield;
    // The far stars: directions only, so they turn with the camera and never come nearer.
    // LIVING SKY part 3: in a galaxy with a field the sky says which are lit where the camera is (FAR STARS, 360 = as the field says, is then only its share).
    const { sky } = state;
    const skyField = portrait?.skyField;
    // The SKY dial (SPARSE 0 to RICH 100, 50 as designed; OMEGA's knob, so STARFIELDPLUS alone has none: 50) scales the depth, eased over half a second; the governor's last step puts the stars over rank 0.7 out.
    const dialWanted = typeof values.sky === 'number' ? values.sky : 50;
    state.dial = still || state.dial < 0 ? dialWanted : (0, skydial_1.easeDial)(state.dial, dialWanted, 1 / 60);
    if (sky !== null && portrait !== null && skyField !== undefined)
        if ((0, starsky_1.stepSky)(sky, { x: camera.x, y: camera.y, z: camera.z, radius: portrait.radius, field: skyField(state.age), share: ((0, state_1.num)(values, 'stars') / state_1.SKY_KNOB_ONE) * (0, skydial_1.starDepth)(state.dial) * unlit, ceil: (0, skydial_1.shedOf)(state.gov.level).starRank, outside: wave, night: along, snap: still }) || skyAsked.of !== sky)
            Object.assign(skyAsked, { of: sky, times: skyAsked.times + 1 });
    yield;
    const skyOn = sky !== null && skyField !== undefined;
    // LIVING SKY: a far star seen through lit gas twinkles more (`./twinkle.ts`), by the TWINKLE dial; held still, not at all.
    const gasTwinkle = skyOn && !still ? twinkle * (0, draw_marks_1.shareOf)(values, 'gasShare') : 0;
    let skyDrawn = 0;
    const starCount = skyOn ? starsky_1.FARSKY.stars : Math.min(state_1.MOST_STARS, Math.round((0, state_1.num)(values, 'stars')) * state_1.ALL_ROUND);
    // NIGHT SKY: close to a star every other is the colour its heat gives it, as the suns you visit are (MIX's; RAINBOW keeps its own).
    const nightInk = (heat, tint) => draw_marks_1.heatDyes[Math.max(0, Math.min(draw_marks_1.STAR_HEAT.length - 1, Math.round(heat + tint * (draw_marks_1.STAR_HEAT.length - 1))))];
    if (galaxy > 0 && !shut) {
        // With the galaxy: each star its heat's colour (COLOURS SKY), most faint and a few bright, the brightest with a small glint.
        for (let s = 0; s < draw_marks_1.STAR_HEAT.length; s += 1)
            draw_marks_1.heatDyes[s] = (0, engine_1.dye)(palette, draw_marks_1.STAR_HEAT[s]);
        const seen = (0, looking_1.looking)();
        if (seen !== null)
            (0, looking_1.starInks)(seen, palette, draw_marks_1.heatDyes);
        // (Only those that lie where they can be seen, or where they have a twin.)
        const ways = (0, in_view_1.waysOf)(state.stars, starCount);
        if (grand_1.grand.on)
            (0, in_view_1.seenWays)(ways, starCount, camera.fx, camera.fy, camera.fz, grand_1.grand.view, grand_1.grand.ex, grand_1.grand.ey, grand_1.grand.ez, (0, grand_1.twinWithin)());
        else
            (0, in_view_1.seenWays)(ways, starCount, camera.fx, camera.fy, camera.fz, Math.cos(Math.atan(Math.hypot(w / 2, h / 2) / focal) + 0.001), 0, 0, 0, 2);
        const now = { state, pixels, w, h, camera, focal, chosen, black, fromSet, skyOn, sky, twinkle, gasTwinkle, along, picked, white, nightInk, seen: ways.seen };
        for (let word = 0; word < ways.seen.length; word += 16)
            skyDrawn = someStars(now, word, Math.min(ways.seen.length, word + 16), skyDrawn);
    }
    yield;
    // NIGHT SKY: and the very many faint ones behind them, thick along the river.
    if (along > 0 && skyOn && !starless && !shut) {
        for (let s = 0; s < draw_marks_1.STAR_HEAT.length; s += 1)
            draw_marks_1.heatDyes[s] = (0, engine_1.dye)(palette, draw_marks_1.STAR_HEAT[s]);
        const seen = (0, looking_1.looking)();
        if (seen !== null)
            (0, looking_1.starInks)(seen, palette, draw_marks_1.heatDyes);
        (0, nightsky_1.drawField)(pixels, w, h, gcam, { seed: portrait?.field?.seed ?? 0, share: along * Math.min(1, ((0, state_1.num)(values, 'stars') / state_1.SKY_KNOB_ONE) * (0, skydial_1.starDepth)(state.dial)), keep: state.gov.night, sky: skyAsked.times, through: (x, y, z) => (0, starsky_1.depthAt)(sky, x, y, z), inkOf: (heat) => draw_marks_1.heatDyes[draw_marks_1.STAR_HEAT_OF[Math.floor(heat * draw_marks_1.STAR_HEAT_OF.length)]], black });
    }
    for (let n = 0; galaxy <= 0 && n < starCount; n += 1) {
        const lit = skyOn ? (0, starsky_1.lightOf)(sky, n) : 1;
        if (lit <= 0)
            continue;
        let x = state.stars[n * 3], y = state.stars[n * 3 + 1], z = state.stars[n * 3 + 2];
        if (grand_1.grand.on) {
            (0, grand_1.imageOf)(x, y, z);
            [x, y, z] = [grand_1.spot.x, grand_1.spot.y, grand_1.spot.z];
        }
        const depth = x * camera.fx + y * camera.fy + z * camera.fz;
        if (depth < 0.05)
            continue;
        const sx = w / 2 + ((x * camera.rx + y * camera.ry + z * camera.rz) / depth) * focal;
        const sy = h / 2 - ((x * camera.ux + y * camera.uy + z * camera.uz) / depth) * focal;
        if (sx < 0 || sx >= w || sy < 0 || sy >= h)
            continue;
        if (skyOn && (skyDrawn += 1) > starsky_1.FARSKY.most)
            continue;
        const tone = state.starTone[n];
        const flicker = (1 - twinkle * 0.7 * (0.5 + 0.5 * Math.sin((state.t + state.heldT) * (3 + tone * 7) + tone * 40))) * lit * (gasTwinkle > 0 ? (0, twinkle_1.twinkleOf)((0, starsky_1.throughOf)(sky, n) * gasTwinkle, n, state.t + state.heldT) : 1);
        const base = chosen === 'sky' ? (tone < 0.8 ? white : (0, engine_1.dye)(palette, draw_marks_1.SUN_HEAT[Math.floor(tone * 37) % draw_marks_1.SUN_HEAT.length])) : fromSet(tone);
        pixels[Math.floor(sy) * w + Math.floor(sx)] = (0, on_page_1.overPage)(black, base, (0.15 + 0.4 * ((tone * 13) % 1)) * flicker);
    }
    if (portrait?.clouds === undefined || rush)
        drawNebulae(state, values, pixels, palette, rush);
    // MOMENTS (`./moments.ts`): over the clouds, under the systems. MOMENTS 0 has none, nor has a galaxy with no suns.
    if ((0, state_1.num)(values, 'moments') > 0 && !starless && !shut) {
        const bySky = chosen === 'sky';
        const blue = (0, engine_1.dye)(palette, 'light-blue');
        (0, moments_1.drawMoments)(state.moments, camera, w, h, pixels, state.stars, {
            streak: (tone) => (bySky ? (0, engine_1.mix)(white, blue, 0.15) : fromSet(tone)),
            comet: (tone) => (bySky ? (0, engine_1.mix)(blue, white, 0.35) : fromSet(tone)),
            star: (n) => {
                const tone = state.starTone[n];
                return bySky ? (0, engine_1.dye)(palette, draw_marks_1.STAR_HEAT[draw_marks_1.STAR_HEAT_OF[Math.floor(((tone * 7.31) % 1) * draw_marks_1.STAR_HEAT_OF.length)]]) : fromSet(tone);
            },
            lit: (n) => !skyOn || (0, starsky_1.lightOf)(sky, n) > 0,
            white,
        });
    }
    return { galaxy, grandHole, from, holed, drawWhole, shut, hearth, cloudsLeft };
}
