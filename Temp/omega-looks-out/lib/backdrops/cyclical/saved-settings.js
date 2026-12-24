"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.matchesSaved = exports.cleanName = exports.defaultName = exports.dyeVar = exports.SAVED_DYES = exports.SAVED_NAME_MAX = exports.SAVED_MAX = void 0;
exports.randomDye = randomDye;
exports.addSaved = addSaved;
exports.savedObject = savedObject;
exports.parseSaved = parseSaved;
const knobs_1 = require("../knobs");
const theme_switch_1 = require("../theme-switch");
/** How many an account keeps: eight whole sets of settings is well inside the row's 4 KB beside every background's own. */
exports.SAVED_MAX = 8;
exports.SAVED_NAME_MAX = 20;
/**
 * The colours a saved setting's words can be: the site's own dyes (`--dye-<id>` in tokens.css, `DYES` in themes.ts) that are
 * readable (4.5:1) on Black, which is what the list is drawn on in every theme. `Temp/check-omega-looks.cjs` holds the 4.5:1.
 */
exports.SAVED_DYES = [
    { id: 'daffodil', label: 'DAFFODIL' },
    { id: 'flavine', label: 'FLAVINE' },
    { id: 'lime', label: 'LIME' },
    { id: 'mint', label: 'MINT' },
    { id: 'emerald', label: 'EMERALD' },
    { id: 'candy', label: 'CANDY' },
    { id: 'carnation', label: 'CARNATION' },
    { id: 'salmon', label: 'SALMON' },
    { id: 'coral', label: 'CORAL' },
    { id: 'tangerine', label: 'TANGERINE' },
    { id: 'brilliant-pink', label: 'BRILLIANT PINK' },
    { id: 'light-red', label: 'LIGHT RED' },
    { id: 'light-blue', label: 'LIGHT BLUE' },
    { id: 'white', label: 'WHITE' },
];
/** The dye as a CSS value for a text colour: the token, never a colour written out. */
const dyeVar = (id) => `var(--dye-${id})`;
exports.dyeVar = dyeVar;
/** What a new entry is called: its number in the list. */
const defaultName = (place) => `SETTING (${place})`;
exports.defaultName = defaultName;
/** A colour from the dyes, at random. */
function randomDye(random) {
    return exports.SAVED_DYES[Math.min(exports.SAVED_DYES.length - 1, Math.floor(random() * exports.SAVED_DYES.length))].id;
}
/** A name as it is kept: upper case like every other word of the window, trimmed, no longer than the key can hold. */
const cleanName = (typed, place) => {
    const name = typed.replace(/\s+/g, ' ').trim().toUpperCase().slice(0, exports.SAVED_NAME_MAX).trim();
    return name === '' ? (0, exports.defaultName)(place) : name;
};
exports.cleanName = cleanName;
/** The list with one more entry: every setting as it is now. Null when the list is full. */
function addSaved(list, values, random) {
    if (list.length >= exports.SAVED_MAX)
        return null;
    return [...list, { name: (0, exports.defaultName)(list.length + 1), colour: randomDye(random), values: { ...values } }];
}
/** The same rule as a look's: pressed (filled) while every setting that is not locked is the entry's. */
const matchesSaved = (def, entry, values, locks) => def.knobs.every((knob) => knob.key === theme_switch_1.THEME_KEY || locks.includes(knob.key) || values[knob.key] === entry.values[knob.key]);
exports.matchesSaved = matchesSaved;
/** The list as it is stored: each entry's name, colour and the settings that are not the frozen `base`'s. THEME is not a setting of an entry. */
function savedObject(list, def, base) {
    return list.slice(0, exports.SAVED_MAX).map((entry) => {
        const v = {};
        for (const knob of def.knobs)
            if (knob.key !== theme_switch_1.THEME_KEY && entry.values[knob.key] !== base[knob.key])
                v[knob.key] = entry.values[knob.key];
        return { n: entry.name, c: entry.colour, v };
    });
}
/** A stored list read back through the knobs' own checks: a damaged entry is mended or left out, never trusted. */
function parseSaved(def, raw, base) {
    if (!Array.isArray(raw))
        return [];
    const list = [];
    for (const item of raw.slice(0, exports.SAVED_MAX)) {
        if (typeof item !== 'object' || item === null)
            continue;
        const held = item;
        const place = list.length + 1;
        const colour = typeof held.c === 'string' && exports.SAVED_DYES.some((dye) => dye.id === held.c) ? held.c : exports.SAVED_DYES[place % exports.SAVED_DYES.length].id;
        const v = typeof held.v === 'object' && held.v !== null && !Array.isArray(held.v) ? held.v : {};
        list.push({ name: (0, exports.cleanName)(typeof held.n === 'string' ? held.n : '', place), colour, values: (0, knobs_1.parseValues)(def, { ...base, ...v }) });
    }
    return list;
}
