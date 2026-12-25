"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UNDER = exports.landUnder = void 0;
exports.lieOf = lieOf;
const planet_1 = require("./planet");
/**
 * LAND GROWN BY RAIN (grown/): the ground under a tile's samples, where a world has land of its own making. This is the one place the two meet: whatever draws or stands on the tiles
 * (either look of the ground, the camera, the lights, the weather) has the grown land by reading them, and nothing else asks for it. `read` answers for a place seen with samples so wide apart,
 * into `UNDER`; false: today's ground there. `water`, asked straight after it: the water of that place as who lives there needs it (`grown/banks.ts`), null for none known. Both null (and nothing loaded) while `GROWN.rain` is off. Set by the thread that bakes: the helpers' own (`grown/helper.ts`), and the page's (`grown/live.ts`).
 */
exports.landUnder = { read: null, water: null, ice: null, bed: null, on: false, turn: 0 };
/** Its height; its slope over the ball (x, y, z, heights a radian); how far off a river's middle runs (radians; 9: none near) and half the river's width; how fine it is (2: the finest there is); ICE: how thick it lies (heights), what the place wins or loses, how high a lake stands about here (0: none), and whether that law speaks at all (2: as on a frozen world); a frozen world's tongue of ice (`grown/flow.ts`): how far out from its middle (1: its edge; 9: none), how far from its seam, half its width, how far to its end and from its beginning (radians); 16: in a lake that is paid for, how far in from its shore (0: none; `grown/lakes.ts`); 17: how steep it is without the beds in its rock (`grown/strata.ts`; only while they are on). */
exports.UNDER = new Float64Array(18);
/**
 * THE LIE OF THE LAND at a place that is not the one being baked, for what hangs on it (where sand gathers, which way a slope falls): its height is given back, its slope is in OUT.
 * On grown land it is that land, read `wide` (radians) and no finer than what is sure to be there wherever it is asked; elsewhere the world's own, `fp` fine. Whoever asks keeps OUT and UNDER.
 */
function lieOf(w, x, y, z, fp, wide) {
    if (!exports.landUnder.on || exports.landUnder.read === null || !exports.landUnder.read(w, x, y, z, wide))
        return (0, planet_1.sample)(w, x, y, z, fp, true);
    planet_1.OUT[1] = exports.UNDER[1];
    planet_1.OUT[2] = exports.UNDER[2];
    planet_1.OUT[3] = exports.UNDER[3];
    return exports.UNDER[0];
}
