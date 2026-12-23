"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.laidOn = exports.overPage = exports.PAGE = void 0;
exports.onPage = onPage;
/**
 * NEVER DARKER THAN THE PAGE (2026-12-22): light adds to the sky, it never takes from it. The empty sky is the theme's own dark colour (`farGround`), so a light
 * dimmed toward pure black ends as a black speck on it. Every star, grain, arc, orbit, spark and trail of OMEGA's is laid with `overPage`: in each of red, green and
 * blue no less than the page.
 * Not for what is truly dark: a hole, a world's night side, a cloud of dust in front of the light behind it.
 * A star fading out in front of something lit (`laidOn`) does not darken that either.
 * `PAGE.on` false (STARFIELDPLUS): every colour is what it was.
 */
const engine_1 = require("../engine");
exports.PAGE = { ink: 0, on: false, /** The rule's one switch, as `AWAY.on`: off, OMEGA's lights are laid as STARFIELDPLUS's are. */ rule: true };
const brighter = (a, b) => (0xff000000 | Math.max(a & 0xff0000, b & 0xff0000) | Math.max(a & 0xff00, b & 0xff00) | Math.max(a & 0xff, b & 0xff)) >>> 0;
/** `c`, no darker than the page in any of its three colours. */
function onPage(c, page = exports.PAGE.ink) {
    return page === 0 ? c : brighter(c, page);
}
/** `mix`, for a light over the empty sky. */
const overPage = (from, to, part) => onPage((0, engine_1.mix)(from, to, part));
exports.overPage = overPage;
/** The far light `c` on a cell that holds `under`: the brighter of the two, so a faint one leaves what shines there as it was; on an empty one (0), no darker than the page. */
const laidOn = (under, c) => (!exports.PAGE.on ? c : under === 0 ? onPage(c) : brighter(under, c));
exports.laidOn = laidOn;
