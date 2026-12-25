"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DRY = exports.eyeWet = exports.eyeRing = exports.eyeHeat = exports.EYE = exports.isEyeBody = exports.isEyed = exports.HELD = exports.eyeMu = void 0;
exports.twilightOf = twilightOf;
exports.dryMiddle = dryMiddle;
exports.eyeSky = eyeSky;
/**
 * EYE WORLDS (Luke, 2026-12-12, to "Which new kinds of world should be drawn for you to judge?": "EYE worlds (Recommended),
 * SHATTERED (Recommended),DROWNED worlds,SALT worlds"; design: TERRAIN-LOOK.md 2c): a world with air that always shows its sun
 * one face (`turns.ts`'s lock) is no desert or temperate world but an EYE: burnt rock under the sun, sand and the white pans of
 * its dried seas round it, a green ring with rivers and clouds where the sun stands low, tundra, then ice over all its back.
 *
 * No dice of its own: the seed says which worlds are locked and which have air, so the same world is an EYE every visit.
 *
 * WHERE THE EYE IS. A locked world's longitude 0 lies on the line from its sun out through it, turned by where it truly is on
 * its orbit (`turns.ts` `turnedBy`), so in the planet's own frame its sun is ALWAYS toward (-1, 0, 0): with TIME fast, stopped
 * or backwards, near or far on a stretched orbit. The rings are ground, fixed there, and nothing has to follow anything.
 * - TWO SUNS: the eye is under the sun it goes round; the other lights the land as it passes and moves no ring.
 * - A SUN GONE OR DEAD: the rings are land, and stay as they were (the sky sets such a world loose, and draws no ground on it).
 * - EDIT sets it turning (SPIN, AXIS): the eye closes, `isEyed` false: belts and poles on the same land, till RESET. What KIND
 *   of world it is goes by how the universe made it (HELD), so another edit, or a page loaded with one, never makes it a desert.
 *
 * Everything goes by `mu`, the height of the sun for ever at a place: 1 under it, 0 on the twilight line, -1 at the back.
 */
const noise_1 = require("./noise");
/** How high its sun stands at a point of the unit sphere (its x), as the sine of its height: 1 overhead, 0 on the horizon. */
const eyeMu = (x) => -x;
exports.eyeMu = eyeMu;
/** The bodies the universe made with one face to their sun that EDIT has set turning since (`turns.ts` `setTurning`). */
exports.HELD = new WeakSet();
/** Whether a world has its eye open: an EYE world still keeping one face to its sun. */
const isEyed = (w) => w.kind === 'eye' && w.locked === true;
exports.isEyed = isEyed;
/** ...the same of a body, before any world is made of it (`planet.ts` `kindOf`). */
const isEyeBody = (body) => body !== undefined && body.kind === 'rocky' && body.air > 0 && body.locked === true;
exports.isEyeBody = isEyeBody;
/** The middle's thresholds, degrees: sand from `sand`, burnt rock from `burnt`; and `pan`, the height under which the deeps of its dried seas lie white (`burntPan` under the burnt rock's heat: only the very deepest). */
exports.EYE = { sand: 31, burnt: 48, pan: 0.0075, burntPan: 0.0055 };
const smooth = (edge0, edge1, x) => {
    const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
};
/** Mean degrees on the twilight line: just cold enough for ice (so the ice's edge is seen, lit by the last of the sun, beyond the green), warmer the more light it gets, and its own by the seed (so one world's ring sits nearer the dark than another's). */
function twilightOf(w) {
    return -11 + Math.min(4, Math.max(-4, 3 * Math.log2(w.light))) + 5 * ((0, noise_1.hash32)(w.seed, 0xe7e) / 4294967296 - 0.5);
}
/** Degrees from the twilight line to right under the sun, and how fast it falls behind the line, to the back's own cold. */
const TO_NOON = 70;
const TO_NIGHT = 95;
const COLDEST = -62;
/** The mean degrees at sea level where the sun stands at `mu`, on a world whose twilight line is at `twilight` degrees. */
const eyeHeat = (twilight, mu) => (mu >= 0 ? twilight + TO_NOON * mu : Math.max(COLDEST, twilight + TO_NIGHT * mu));
exports.eyeHeat = eyeHeat;
/** How much of the living ring a place is in, 0 to 1. */
const eyeRing = (mu) => smooth(-0.08, 0.14, mu) * (1 - smooth(0.42, 0.62, mu));
exports.eyeRing = eyeRing;
/** How wet the land is, 0 to 1: bone dry under the sun, wet in the ring, a little snow behind it. */
const eyeWet = (mu) => 0.02 + 0.2 * (1 - smooth(-0.1, 0.1, mu)) + 0.52 * (0, exports.eyeRing)(mu);
exports.eyeWet = eyeWet;
/* ------------------------------------------------------------------ the dried seas */
/** The seas are whole up to this high a sun, and dried away from this one. */
const SEA_WHOLE = 0.42;
const SEA_GONE = 0.68;
/** A dried basin's floor (as `sampleRaw`'s height before the land's bend), and how much of its own shape it keeps. */
const FLOOR = 0.07;
const KEPT = 0.03;
/** After `dryMiddle`: 0 what the slope of the height before it is multiplied by, 1 what is added for each unit of `mu`. */
exports.DRY = new Float64Array(2);
/**
 * The height `lin` (0 the sea) where the sun stands at `mu`: under a high sun what was under the sea is filled to pans just over
 * it, so the shore draws back from the middle as the sun climbs, with no step anywhere (its slope is whole too: DRY).
 */
function dryMiddle(lin, mu) {
    exports.DRY[0] = 1;
    exports.DRY[1] = 0;
    if (mu <= SEA_WHOLE || lin >= 2 * FLOOR)
        return lin;
    // (Flat under 0, meeting the land as it was at 2 FLOOR, with its slope.)
    const g = lin <= 0 ? FLOOR : FLOOR + (lin * lin) / (4 * FLOOR);
    const dg = lin <= 0 ? 0 : lin / (2 * FLOOR);
    const to = KEPT * lin + (1 - KEPT) * g;
    const k = smooth(SEA_WHOLE, SEA_GONE, mu);
    const t = (mu - SEA_WHOLE) / (SEA_GONE - SEA_WHOLE);
    exports.DRY[0] = 1 + k * (KEPT + (1 - KEPT) * dg - 1);
    exports.DRY[1] = t >= 1 ? 0 : ((6 * t * (1 - t)) / (SEA_GONE - SEA_WHOLE)) * (to - lin);
    return lin + k * (to - lin);
}
let SKY = { cloud: new Float32Array(0), storm: new Float32Array(0), rows: 0, cols: 0, sunAt: 0 };
/** The least cloud the ring has, and the shares of the climate's own left over the middle and the back. */
const RING_CLOUD = 0.34;
const NOON_CLOUD = 0.05;
const BACK_CLOUD = 0.3;
/**
 * The plain disc (closeup.ts `cloudDisc`) paints a grid's cloud nearly solid from a third of cover up; the ground breaks the same cover into
 * clouds with clear air between. For the disc the cover is brought down to what shows as much cloud as the ground does.
 */
const DISC_FROM = 0.13;
const DISC_SHARE = 0.17;
/**
 * The climate's cloud and storm as an EYE world has them: gathered over the living ring, where the hot side's wet air meets the
 * cold; none to speak of under the sun, thin over the ice. The grid's columns are turned as the climate's are (its sun at
 * `sunAt`). One grid, kept and filled again (a few microseconds a frame).
 */
function eyeSky(g, disc = false) {
    const cells = g.rows * g.cols;
    if (SKY.cloud.length !== cells)
        SKY = { ...SKY, cloud: new Float32Array(cells), storm: new Float32Array(cells) };
    SKY.rows = g.rows;
    SKY.cols = g.cols;
    SKY.sunAt = g.sunAt;
    for (let j = 0; j < g.rows; j += 1) {
        const cosLat = Math.sin(((j + 0.5) * Math.PI) / g.rows);
        for (let i = 0; i < g.cols; i += 1) {
            const k = j * g.cols + i;
            const mu = cosLat * Math.cos(((i + 0.5) * Math.PI * 2) / g.cols - g.sunAt);
            const ring = (0, exports.eyeRing)(mu);
            const away = mu > 0 ? NOON_CLOUD : BACK_CLOUD;
            const cover = Math.min(1, g.cloud[k] * (away + (0.75 - away) * ring) + RING_CLOUD * ring);
            SKY.cloud[k] = disc ? Math.min(cover, DISC_FROM + DISC_SHARE * cover) : cover;
            SKY.storm[k] = g.storm[k] * ring;
        }
    }
    return SKY;
}
