"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BACKDROP_DEFS = void 0;
exports.backdropDef = backdropDef;
const settings_1 = require("../aquarium/settings");
const def_1 = require("./cyclical/def");
const def_2 = require("./fluid/def");
const def_3 = require("./mystify/def");
const def_4 = require("./sand/def");
const def_5 = require("./starfield/def");
const def_6 = require("./starfieldplus/def");
const theme_switch_1 = require("./theme-switch");
/**
 * Every background that has settings (SPEC-backgrounds.md), by the id it has in `../ui/backdrop-slot.ts`. TILE has none and is
 * not here. A new background adds its `BackdropDef` to this list, its row to `BACKDROPS`, and its component to `layout.tsx`.
 * Each is given the `[ THEME ]` switch here (`./theme-switch.ts`, Luke 2026-11-16), so no background's own list has to carry it.
 */
exports.BACKDROP_DEFS = [settings_1.AQUARIUM, def_4.SAND_DEF, def_2.FLUID_DEF, def_5.STARFIELD_DEF, def_6.STARFIELD_PLUS_DEF, def_3.MYSTIFY_DEF, def_1.CYCLICAL_DEF].map(theme_switch_1.withThemeSwitch);
function backdropDef(id) {
    return exports.BACKDROP_DEFS.find((def) => def.id === id) ?? null;
}
