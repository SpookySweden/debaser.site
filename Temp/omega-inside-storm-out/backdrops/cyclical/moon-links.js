"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.heldMoons = exports.moonLinkOf = void 0;
exports.linkMoon = linkMoon;
const LINKS = new WeakMap();
const HELD = new WeakMap();
/** `moon` held by `link.planet` in sandbox `sb`, from now on. */
function linkMoon(sb, moon, link) {
    LINKS.set(moon, link);
    HELD.set(sb, (HELD.get(sb) ?? new Set()).add(moon));
}
/** The moon's link, if it is a held moon. */
const moonLinkOf = (f) => LINKS.get(f);
exports.moonLinkOf = moonLinkOf;
/** The held moons of a sandbox (undefined: none ever). */
const heldMoons = (sb) => HELD.get(sb);
exports.heldMoons = heldMoons;
