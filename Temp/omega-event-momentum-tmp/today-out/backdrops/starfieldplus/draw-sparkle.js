"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sparkleSeen = exports.sparkleIn = void 0;
exports.drawSparkle = drawSparkle;
/**
 * OMEGA's picture, 4b, THE SPARKLE (`cyclical/sparkle.ts` says which suns, where, how hot and how bright): the great suns too many and too short-lived to go to, and
 * now and then the white prick of one's end, over the galaxy's gas and under its suns, so none ever lies on a sun you can go to. Far cells: AFTERGLOW and the eye
 * leave them as they are. A sky nobody has given a sparkle (STARFIELDPLUS's own) is drawn dot for dot as it was.
 */
const engine_1 = require("../engine");
const looking_1 = require("../seeing/looking");
const body_1 = require("./body");
const draw_lists_1 = require("./draw-lists");
const draw_marks_1 = require("./draw-marks");
const faraway_1 = require("./faraway");
const grand_1 = require("./grand");
const live_1 = require("./nebula/live");
const portrait_1 = require("./portrait");
const stages_1 = require("./stages");
const universe_1 = require("./universe");
const SOURCES = new WeakMap();
/** Gives a sky its sparkle. */
const sparkleIn = (state, source) => void SOURCES.set(state, source);
exports.sparkleIn = sparkleIn;
/** How much of a sun's light the four cells beside it have, by how much light it has, and the four at its corners; a prick's; and how long the arms of the brightest are (cells). */
const BESIDE = [0.14, 0.62];
const CORNER = [0, 0.26];
const PRICK = [0.8, 0.4];
const ARMS = { from: 0.5, long: 3 };
/** Gas about one is lit by it: so far round (cells), and so much toward its own colour. */
const LIGHTS = { reach: 5, more: 0.5 };
/** By a star, where the galaxy is a faint river, it goes quiet as the river does. */
const BY_NIGHT = 0.4;
/** From this far out (`StarState.outer.p`) to the far end it goes; and a galaxy with less than so many cells from its middle to its edge has that much fewer points, so they never cover it. */
const GONE_BY = 0.9;
const ROOMY = 80;
/** A place's own number, 0 to 1: the first to go in a small one. */
const own = (x, z) => (Math.imul(Math.round(x * 8) ^ Math.imul(Math.round(z * 8), 0x9e3779b1), 0x85ebca6b) >>> 0) / 4294967296;
/** A hot one's middle is this far on the way from its own colour to white (the eye sees it so), a cool one's much less. */
const WHITER = 0.42;
const where = { sx: 0, sy: 0, depth: 0 };
/** What the last picture drew (read by the check and the film). */
exports.sparkleSeen = { points: 0, pricks: 0 };
function drawSparkle(f) {
    const { state, pixels, palette, w, h, camera, white, rush, wave, still, farGround, starless, clouded } = f;
    exports.sparkleSeen.points = 0;
    exports.sparkleSeen.pricks = 0;
    const source = SOURCES.get(state);
    if (source === undefined || rush || starless || state.portrait === null)
        return;
    const points = source(still);
    // (On the way out to the web it goes over the last stretch, as the galaxy closes up to the web's small oval.)
    const { p } = state.outer;
    const all = Math.min(1, Math.max(0, (1 - p) / (1 - GONE_BY))) * (1 - BY_NIGHT * faraway_1.farNow.along);
    if (points === null || points.n === 0 || all <= 0)
        return;
    const layer = (0, looking_1.looking)();
    const inkOf = (heat) => (layer === null ? (0, engine_1.dye)(palette, draw_marks_1.SUN_HEAT[Math.min(draw_marks_1.SUN_HEAT.length - 1, Math.floor(heat * draw_marks_1.SUN_HEAT.length))]) : (0, looking_1.sunInk)(layer, palette, heat));
    const put = (x, y, ink, light) => {
        if (x < 0 || x >= w || y < 0 || y >= h)
            return;
        const under = pixels[y * w + x];
        (0, stages_1.farCell)(draw_lists_1.farCells, pixels, w, h, x, y, (0, engine_1.mix)(under === 0 ? farGround : under, ink, light));
    };
    // (None nearer than the galaxy's own faint suns are drawn: `drawBody`.)
    const { sun } = state.outer;
    const near = Math.max(body_1.BODY_NEAR, body_1.BODY_SHARE * Math.hypot(sun.x - camera.x, sun.y - camera.y, sun.z - camera.z));
    const whole = Math.max(body_1.BODY_WHOLE, near * 1.25);
    // How many there is room for, and how much of their rims, by how big the galaxy is on the screen.
    const long = (state.portrait.radius * camera.focal) / Math.max(1, Math.hypot(camera.x, camera.y, camera.z));
    const room = Math.min(1, long / ROOMY);
    const rims = 1 - (0, portrait_1.settled)(p);
    for (let i = 0; i < points.n; i += 1) {
        const x = points.x[i];
        const y = points.y[i];
        const z = points.z[i];
        (0, universe_1.project)(camera, x, y, z, w, h, where);
        if (where.depth < universe_1.NEAR_PLANE)
            continue;
        const away = Math.sqrt((x - camera.x) ** 2 + (y - camera.y) ** 2 + (z - camera.z) ** 2);
        if (away <= near)
            continue;
        const bends = grand_1.grand.on && wave < 1 && (0, grand_1.bendPoint)(camera, x, y, z, w, h);
        const sx = Math.floor(bends ? grand_1.spot.x : where.sx);
        const sy = Math.floor(bends ? grand_1.spot.y : where.sy);
        if (sx < 0 || sx >= w || sy < 0 || sy >= h)
            continue;
        const bare = points.light[i] * all * Math.min(1, (away - near) / (whole - near)) * (points.white[i] > 0 || room >= 1 ? 1 : Math.min(1, Math.max(0, (room * 1.15 - own(x, z)) / 0.15)));
        if (bare <= 0)
            continue;
        // (NEBULAE: a cloud before it hides it as it hides a sun.)
        const light = clouded ? bare * (0, live_1.throughNebulae)(state, w, h, where.sx, where.sy, away) : bare;
        if (light <= 0)
            continue;
        const kind = points.white[i] > 0 ? 1 : 0;
        const small = points.size[i] < 0;
        const big = small ? 0 : points.size[i];
        const ink = kind === 1 ? white : inkOf(points.heat[i]);
        const middle = kind === 1 ? white : (0, engine_1.mix)(ink, white, WHITER * points.heat[i]);
        // The gas it stands in is lit by it: what is dark stays dark, what is there comes up.
        const reach = Math.round(LIGHTS.reach * (0.4 + 0.6 * big) * rims);
        if (reach > 1 && !small)
            for (let dy = -reach; dy <= reach; dy += 1)
                for (let dx = -reach; dx <= reach; dx += 1) {
                    const d = Math.sqrt(dx * dx + dy * dy) / (reach + 0.5);
                    const [px, py] = [sx + dx, sy + dy];
                    if (d >= 1 || px < 0 || px >= w || py < 0 || py >= h)
                        continue;
                    const under = pixels[py * w + px];
                    if (under === 0)
                        continue;
                    // (In its own colour, and only as much as there is gas there to take it.)
                    const there = Math.min(1, Math.max(under & 255, (under >>> 8) & 255, (under >>> 16) & 255) / 150);
                    pixels[py * w + px] = (0, engine_1.mix)(under, ink, LIGHTS.more * there * light * (1 - d) ** 2);
                }
        const beside = kind === 1 ? PRICK[0] : small ? 0 : BESIDE[0] + (BESIDE[1] - BESIDE[0]) * big;
        const corner = kind === 1 ? PRICK[1] : CORNER[0] + (CORNER[1] - CORNER[0]) * big;
        for (let dy = -1; dy <= 1; dy += 1)
            for (let dx = -1; dx <= 1; dx += 1) {
                const share = dx === 0 && dy === 0 ? 1 : (dx === 0 || dy === 0 ? beside : corner) * rims;
                if (light * share > 0.03)
                    put(sx + dx, sy + dy, dx === 0 && dy === 0 ? middle : ink, light * share);
            }
        // (Only the brightest have arms, as only the brightest have in a photograph.)
        if (big > ARMS.from && rims > 0.4)
            for (let n = 2; n <= 1 + Math.round(ARMS.long * ((big - ARMS.from) / (1 - ARMS.from))); n += 1) {
                const l = light * rims * 0.5 * (1 - (n - 1) / (ARMS.long + 1));
                put(sx + n, sy, ink, l);
                put(sx - n, sy, ink, l);
                put(sx, sy + n, ink, l);
                put(sx, sy - n, ink, l);
            }
        exports.sparkleSeen.points += 1;
        if (kind === 1)
            exports.sparkleSeen.pricks += 1;
    }
}
