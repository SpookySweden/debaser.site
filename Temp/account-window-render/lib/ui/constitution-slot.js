"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONTRAST_QUERY = exports.MIX_PROBE = exports.constitutionState = exports.PLAIN_CONSTITUTION = exports.DEFAULT_CONSTITUTION = exports.CONSTITUTIONS = void 0;
exports.subscribeToConstitution = subscribeToConstitution;
exports.wearConstitution = wearConstitution;
exports.constitutionFallback = constitutionFallback;
exports.subscribeToConstitutionFallback = subscribeToConstitutionFallback;
exports.wornConstitution = wornConstitution;
exports.initConstitution = initConstitution;
exports.setConstitution = setConstitution;
exports.constitutionBootScript = constitutionBootScript;
/**
 * CONSTITUTION: what the site's surfaces are made of (SPEC-constitution.md; Luke, 2026-11-30: "New setting in preferences
 * above themes. Called constitution, with different styles for the site such as liquid glass and dithered look into at
 * least 7 unique options. Themes apply to these as well as backgrounds.").
 *
 * A theme picks the colours; a constitution picks the material (outline, depth, see-through, texture, corners). It is the
 * cursor's arrangement (`./cursor-slot.ts`) exactly: a store outside React, one `data-constitution` attribute on `<html>`,
 * a `<head>` boot script so the first paint already has it, remembered in this browser and following the account
 * (`SYNCED_KEYS.constitution`, no database change). The materials themselves are `app/theme/constitution.css`, every
 * rule under `html[data-constitution='<id>']`; ORIGINAL has no rule at all, so it is today's site to the pixel.
 */
const settings_bus_1 = require("../settings/settings-bus");
const window_slot_1 = require("./window-slot");
/** In the order the setting lists them. A style joins this list in the step that builds it (SPEC-constitution.md). */
exports.CONSTITUTIONS = [
    { id: 'original', label: 'ORIGINAL', note: 'THE SITE AS IT WAS MADE: FLAT PAPER SURFACES, THE NOTCHED INK OUTLINE' },
    { id: 'glass', label: 'LIQUID GLASS', note: 'CLEAR GLASS: THE BACKGROUND SHOWS THROUGH FAINTLY; ROUNDED CORNERS, A SHEEN AND A LIGHT RIM' },
    { id: 'dithered', label: 'DITHERED', note: 'A 1-BIT SCREEN: CHECKERED BARS, SQUARE OUTLINES, A HARD SHADOW; THE PAGE STAYS SOLID' },
    { id: 'bevel', label: 'BEVEL', note: 'A 90S DESKTOP: WINDOWS AND KEYS RAISED, LIT ALONG THE TOP AND LEFT; FIELDS AND PRESSED KEYS SINK IN' },
    { id: 'phosphor', label: 'PHOSPHOR', note: "A CRT MONITOR: FAINT SCANLINES, OUTLINES AND WORDS GLOWING SOFTLY IN THE THEME'S COLOURS" },
    { id: 'blueprint', label: 'BLUEPRINT', note: "DRAUGHTSMAN'S PAPER: DASHED OUTLINES AND A FAINT MEASURING GRID UNDER THE PAGE" },
    { id: 'riso', label: 'RISOGRAPH', note: 'PRINTED ON A RISO: A SOFT GRAIN, AND A SECOND INK A HAIR OFF REGISTER ALONG EVERY OUTLINE' },
    { id: 'plastic', label: 'SOFT PLASTIC', note: 'MOULDED PLASTIC: ROUND CORNERS, NO HARD OUTLINE, SOFT SHADOWS; KEYS ARE RUBBER BUTTONS' },
];
/**
 * What a browser with no choice stored gets, and what an unknown stored id falls back to: LIQUID GLASS since 2026-12-01 (R1201-34;
 * Luke, of his own settings: "default them for all users", "The look only", "Everyone once"). ORIGINAL before.
 */
exports.DEFAULT_CONSTITUTION = 'glass';
/** What a browser that can't wear a material shows whatever is chosen (`constitutionFallback`): the site as it was made. */
exports.PLAIN_CONSTITUTION = 'original';
/**
 * `.v2` (2026-12-01, R1201-34, "Everyone once"): the `.v1` choice is left behind on purpose, so every browser lands on LIQUID
 * GLASS once and can then choose again. The account follows under a new name too (`SYNCED_KEYS.constitution2`).
 */
const STORAGE_KEY = 'debaser.site.constitution.v2';
const slot = (0, window_slot_1.createWindowSlot)({ id: exports.DEFAULT_CONSTITUTION });
/** The constitution as it is now, for `useSyncExternalStore`. */
exports.constitutionState = slot.state;
/*
 * WORN, NOT SAVED (SPEC-profile-pages.md, part 2): a profile's owner's material, on the document while the profile is open,
 * never stored; `constitutionState()` still says the reader's own. A choice of the reader's own ends it.
 */
let worn = null;
const wornListeners = new Set();
/** Draws from the constitution: the listener fires when it changes, or when a worn one goes on or off. */
function subscribeToConstitution(listener) {
    const unsubscribe = slot.subscribe(listener);
    wornListeners.add(listener);
    return () => {
        unsubscribe();
        wornListeners.delete(listener);
    };
}
/** Wears a material on the document without saving it; `null` puts the reader's own back. */
function wearConstitution(id) {
    if (worn === id)
        return;
    worn = id;
    for (const listener of wornListeners)
        listener();
}
/** A stored id that is no longer offered falls back to the default rather than throwing. */
function constitutionId(stored) {
    return exports.CONSTITUTIONS.find((constitution) => constitution.id === stored)?.id ?? exports.DEFAULT_CONSTITUTION;
}
function readStored() {
    try {
        return constitutionId(window.localStorage.getItem(STORAGE_KEY));
    }
    catch {
        // No storage (private mode, blocked cookies): the default stands.
        return exports.DEFAULT_CONSTITUTION;
    }
}
/** The colour mix every material leans on, as the browser is asked whether it understands it. */
exports.MIX_PROBE = 'color-mix(in srgb, red 50%, transparent)';
exports.CONTRAST_QUERY = '(forced-colors: active)';
function constitutionFallback() {
    try {
        if (window.matchMedia?.(exports.CONTRAST_QUERY).matches)
            return 'contrast';
        if (!window.CSS?.supports?.('color', exports.MIX_PROBE))
            return 'colours';
        return null;
    }
    catch {
        return 'colours';
    }
}
/** Draws from `constitutionFallback`: the listener fires when a contrast theme is switched on or off. */
function subscribeToConstitutionFallback(listener) {
    let query = null;
    try {
        query = window.matchMedia?.(exports.CONTRAST_QUERY) ?? null;
    }
    catch {
        query = null;
    }
    query?.addEventListener?.('change', listener);
    return () => query?.removeEventListener?.('change', listener);
}
/** A material pressed that this browser would not keep (storage blocked or full): it still counts for this visit. */
let unkept = null;
/**
 * Whether the reader has chosen LIQUID GLASS themselves (a press, or their account holds it). It is also the default, worn
 * without being chosen, and EDITORIAL draws that default solid (Luke, 2026-12-22): `<html data-constitution-chosen>` is
 * how the stylesheet tells the two apart. Another material chosen is not this one: a borrowed glass (a profile's look)
 * stays solid for that reader.
 */
function choseGlass() {
    if (unkept !== null)
        return unkept === 'glass';
    try {
        return window.localStorage.getItem(STORAGE_KEY) === 'glass';
    }
    catch {
        return false;
    }
}
/** Whether any material is stored: a press on the one already worn changes nothing only then. */
function hasChoice() {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        return exports.CONSTITUTIONS.some((constitution) => constitution.id === stored);
    }
    catch {
        return false;
    }
}
/** What `<html>` wears for a choice: the choice, or ORIGINAL where this browser can't wear it. */
function wornConstitution(id) {
    return constitutionFallback() === null ? id : exports.PLAIN_CONSTITUTION;
}
/** Puts the stored constitution on the document and applies every later write, as `initCursor` does. */
function initConstitution(root = document.documentElement) {
    const apply = () => {
        root.dataset.constitution = wornConstitution(worn ?? slot.state().id);
        if (choseGlass())
            root.dataset.constitutionChosen = '';
        else
            delete root.dataset.constitutionChosen;
    };
    apply();
    const unsubscribe = subscribeToConstitution(apply);
    // A contrast theme switched on or off while the page is open.
    let contrast = null;
    try {
        contrast = window.matchMedia?.(exports.CONTRAST_QUERY) ?? null;
    }
    catch {
        contrast = null;
    }
    contrast?.addEventListener?.('change', apply);
    // The account's choice, written into storage on sign-in (as the cursor's and the theme's are).
    const unsubscribeAccount = (0, settings_bus_1.subscribeToAccountSettings)(() => {
        slot.set({ id: readStored() });
        // The account may hold the very material already worn: then only the choice is new.
        apply();
    });
    slot.set({ id: readStored() });
    return () => {
        unsubscribe();
        unsubscribeAccount();
        contrast?.removeEventListener?.('change', apply);
    };
}
/** Switches the constitution and remembers it. */
function setConstitution(id) {
    // The reader's own choice ends a worn material.
    const wasWorn = worn !== null;
    worn = null;
    const same = slot.state().id === id;
    // Pressing the default that is already worn is still a choice: it is kept the first time.
    if (same && hasChoice()) {
        if (wasWorn)
            for (const listener of wornListeners)
                listener();
        return;
    }
    // Kept before anything is told, so what draws from it reads the choice.
    try {
        window.localStorage.setItem(STORAGE_KEY, id);
        unkept = null;
    }
    catch {
        // It still applies for this visit; it just will not be remembered.
        unkept = id;
    }
    if (same)
        for (const listener of wornListeners)
            listener();
    else
        slot.set({ id });
    (0, settings_bus_1.noteSettingChanged)('constitution2');
}
/**
 * The stored constitution, as JavaScript for `<head>`, so the first paint is already made of it (a glass window that
 * flashed paper first would read as a glitch). An unknown or missing choice writes the default; a browser that can't wear
 * a material (`constitutionFallback`, a failed question counting as can't) writes ORIGINAL, whatever is chosen or default.
 */
function constitutionBootScript() {
    return [
        '(function(){var b=',
        JSON.stringify(exports.DEFAULT_CONSTITUTION),
        ';try{',
        `var c=localStorage.getItem(${JSON.stringify(STORAGE_KEY)});`,
        `if(${JSON.stringify(exports.CONSTITUTIONS.map((constitution) => constitution.id))}.indexOf(c)>=0)b=c;if(c==="glass")document.documentElement.setAttribute("data-constitution-chosen","");`,
        '}catch(e){}',
        'try{',
        `if((window.matchMedia&&matchMedia(${JSON.stringify(exports.CONTRAST_QUERY)}).matches)`,
        `||!(window.CSS&&CSS.supports&&CSS.supports("color",${JSON.stringify(exports.MIX_PROBE)})))b=${JSON.stringify(exports.PLAIN_CONSTITUTION)};`,
        `}catch(e){b=${JSON.stringify(exports.PLAIN_CONSTITUTION)}}`,
        'document.documentElement.setAttribute("data-constitution",b);',
        '})();',
    ].join('');
}
