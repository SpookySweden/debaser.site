"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LOOK_BOOT_MARK = exports.LOOK_CHOICE_KEY = void 0;
exports.parseLook = parseLook;
exports.storedLook = storedLook;
exports.sameLook = sameLook;
exports.lookChoiceFrom = lookChoiceFrom;
const themes_1 = require("../ui/themes");
const constitution_slot_1 = require("../ui/constitution-slot");
const backdrop_slot_1 = require("../ui/backdrop-slot");
const registry_1 = require("../backdrops/registry");
const knobs_1 = require("../backdrops/knobs");
const known = (list, value) => typeof value === 'string' ? (list.find((entry) => entry.id === value)?.id ?? null) : null;
/** A stored look read back, or `null` when there is nothing in it to wear. Never throws. */
function parseLook(raw) {
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
        return null;
    const held = raw;
    if (held.v !== 1)
        return null;
    const theme = known(themes_1.THEMES, held.theme);
    const constitution = known(constitution_slot_1.CONSTITUTIONS, held.constitution);
    const backdrop = known(backdrop_slot_1.BACKDROPS, held.backdrop);
    const def = backdrop === null ? null : (0, registry_1.backdropDef)(backdrop);
    const values = def !== null && held.values !== undefined ? (0, knobs_1.parseValues)(def, held.values) : null;
    if (theme === null && constitution === null && backdrop === null)
        return null;
    return { theme, constitution, backdrop, values };
}
/** What the LOOK tab saves. Knobs only for a background that has them. */
function storedLook(theme, constitution, backdrop, values) {
    const def = (0, registry_1.backdropDef)(backdrop);
    return def !== null && values !== null
        ? { v: 1, theme, constitution, backdrop, values: (0, knobs_1.parseValues)(def, values) }
        : { v: 1, theme, constitution, backdrop };
}
/** Two looks the same, for the LOOK tab's unsaved-work ask. */
function sameLook(a, b) {
    return JSON.stringify(parseLook(a)) === JSON.stringify(parseLook(b));
}
/*
 * The viewer's one setting (Luke, 2026-12-05: "The owner's look (Recommended)"): THEIR LOOK unless they chose MY LOOK.
 * Follows the account as `profileLook` in `../settings/settings-bus.ts`; a guest's browser keeps its own.
 */
exports.LOOK_CHOICE_KEY = 'debaser.profile.look.v1';
/** On `<html>` while the profile page's first-paint script (`./look-boot.ts`) has put a look on and the page has not yet taken it into its slots. */
exports.LOOK_BOOT_MARK = 'data-look-boot';
/** Missing or anything else is THEIR LOOK, the default. */
function lookChoiceFrom(stored) {
    return stored === 'mine' ? 'mine' : 'theirs';
}
