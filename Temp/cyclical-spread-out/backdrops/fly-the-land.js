"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LAND = exports.LAND_HOUR = void 0;
exports.landAsked = landAsked;
/**
 * FLY THE LAND (docs/lanes/fly-the-land/BRIEF.md): the one switch, and all of it that is there while it is off. With `?land=1` in the
 * address the page's worlds are drawn by `starfieldplus/terrain/round/` over the graphics card, in the page's own sky. Without it nobody
 * makes a hand: nothing is fetched, nothing is made, and the page asks `LAND.hand === null` a few times a picture.
 *
 * `land=1`: with a real card. `land=soft`: with one the processor imitates too (slow; for the checks and films, whose machines have no other).
 */
/** The hour of OMEGA's clock the page opens in with the key, always the same one: its suns alight, half an hour left of it. (The universe is another every hour, and in some none is.) */
exports.LAND_HOUR = 503.45;
function landAsked(search) {
    const said = new URLSearchParams(search).get('land');
    return said === '1' ? 'card' : said === 'soft' ? 'soft' : null;
}
exports.LAND = { hand: null };
