"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeToBackdropWindow = exports.backdropWindowState = exports.serverBackdropSaveFailed = exports.subscribeToBackdropSaveFailed = exports.backdropSaveFailed = exports.backdropKnobsWorn = exports.ROW_ROOM = exports.NO_EXTRAS = void 0;
exports.parseSavedBackdrops = parseSavedBackdrops;
exports.rowObject = rowObject;
exports.subscribeToBackdropScenes = subscribeToBackdropScenes;
exports.wearBackdropValues = wearBackdropValues;
exports.easeBackdropValues = easeBackdropValues;
exports.backdropUntouched = backdropUntouched;
exports.backdropValues = backdropValues;
exports.savedBackdropValues = savedBackdropValues;
exports.backdropExtras = backdropExtras;
exports.flushBackdropSave = flushBackdropSave;
exports.setBackdropAccount = setBackdropAccount;
exports.setBackdropValues = setBackdropValues;
exports.setBackdropLock = setBackdropLock;
exports.setBackdropSway = setBackdropSway;
exports.setBackdropSaved = setBackdropSaved;
exports.openBackdropWindow = openBackdropWindow;
exports.closeBackdropWindow = closeBackdropWindow;
exports.toggleBackdropWindow = toggleBackdropWindow;
exports.toggleBackdropSeeThrough = toggleBackdropSeeThrough;
const auth_repository_1 = require("../auth/auth-repository");
const client_1 = require("../supabase/client");
const backdrop_slot_1 = require("../ui/backdrop-slot");
const window_slot_1 = require("../ui/window-slot");
const looks_1 = require("./cyclical/looks");
const saved_settings_1 = require("./cyclical/saved-settings");
const knobs_1 = require("./knobs");
const registry_1 = require("./registry");
const theme_pref_1 = require("./theme-pref");
const theme_switch_1 = require("./theme-switch");
const seen_in_1 = require("./seeing/seen-in");
const show_view_1 = require("./show-view");
const def_1 = require("./starfieldplus/def");
/** What OMEGA is seen in, among its values (`withWay`). Up here because the browser's copies are written back while this file is still loading. */
const WAY_KEY = 'layer';
exports.NO_EXTRAS = { locks: [], sway: {} };
/**
 * The backgrounds whose defaults have moved since settings were first saved lean (R1201-34, 2026-12-02: STARFIELDPLUS now
 * comes as POP on a 3 px grid), with what they came as before. A stored copy leaves out every value that was the default
 * when it was written, so each copy written since carries the stamp `_d: 2`: a copy without it, holding knobs, is filled out
 * from the old defaults, and the knobs its owner never moved stay as they had them. A copy without the stamp and without
 * knobs (nothing moved, or nothing saved) starts on the new defaults. The limit: somebody who chose exactly the old defaults
 * saved nothing, so they move to POP too.
 */
// CYCLICAL OMEGA (ONE LOOK, Luke, 2026-12-12: one default, UNSEEN's): DETAIL now comes HIGH where it came AUTO. Somebody who had moved
// anything keeps the DETAIL they had; somebody who had moved nothing starts on the one default.
// D5 (Luke, 2026-12-18): DETAIL comes AUTO again. A copy stamped `_d: 2` was written while it came HIGH, and keeps HIGH; OMEGA's
// copies written since carry `_d: 3`. Each background has its own stamp (STARFIELDPLUS's stays 2), and what a copy holding knobs
// was written against, by the stamp it carries (`other`: no stamp, or any but these).
// NATURAL FIRST (Luke, 2026-12-22): COLOURS comes TRUE where it came MIX, and copies written since carry `_d: 4`. This one is not kept for
// those who moved something else (`LET_GO`): he wants OMEGA to open in it for everybody who picked no colours of their own.
const DEFAULTS_STAMPS = { starfieldplus: 2, cyclical: 4 };
const MOVED_DEFAULTS = {
    starfieldplus: { other: def_1.STARFIELD_PLUS_OLD_DEFAULTS },
    cyclical: { other: looks_1.OMEGA_OLD_DEFAULTS, 2: looks_1.OMEGA_ONE_LOOK_DEFAULTS, 3: {} },
};
/** Values that were a default and, in a copy written before today's defaults, read as today's instead. */
const LET_GO = { cyclical: looks_1.OMEGA_LET_GO };
/** What a stored copy holding knobs was written lean against, where it differs from the def's defaults now; none for one up to date. */
function movedFor(id, held) {
    const moved = MOVED_DEFAULTS[id];
    if (moved === undefined || held._d === DEFAULTS_STAMPS[id])
        return undefined;
    return (typeof held._d === 'number' ? moved[held._d] : undefined) ?? moved.other;
}
/**
 * The backgrounds that keep a list of SAVED SETTINGS beside their knobs (`_saved`), each entry stored lean against this frozen set of
 * values and not against the def's defaults, so a default that moves later moves nothing the person saved.
 * ONE LOOK (2026-12-12): the frozen set is now the one default. A list written before it (no `_sb` stamp) was stored lean against
 * CLASSIC, and is read against that: every entry loads with exactly the values it had. A list written from then carried `_sb: 2`,
 * read against the one default as it was until D5 (2026-12-18, DETAIL HIGH); one written since carries `_sb: 3`.
 * NATURAL (2026-12-22) moved the default and not this: the base stays the default with COLOURS MIX, so an entry in TRUE says so itself, and a
 * page still open from before that day reads every entry as it was.
 */
const SAVED_BASES = { cyclical: looks_1.OMEGA_D5_BASE };
/** By the stamp a list carries, what it was stored lean against, where that is not today's. */
const STAMPED_SAVED_BASES = { cyclical: { 2: looks_1.OMEGA_ONE_LOOK_BASE } };
const LEGACY_SAVED_BASES = { cyclical: looks_1.OMEGA_OLD_SAVED_BASE };
const SAVED_BASE_STAMP = 3;
/** A background's stored object read back: its values, and its locks and sways. */
function parseScene(def, raw) {
    const held = typeof raw === 'object' && raw !== null ? raw : {};
    const old = movedFor(def.id, held);
    const before = old !== undefined && def.knobs.some((knob) => knob.key in held);
    // Over the registry's defaults, which carry what every background is given beside its own knobs ([ THEME ]).
    const stamped = typeof held._sb === 'number' ? STAMPED_SAVED_BASES[def.id]?.[held._sb] : undefined;
    const base = held._sb === SAVED_BASE_STAMP ? SAVED_BASES[def.id] : (stamped ?? LEGACY_SAVED_BASES[def.id] ?? SAVED_BASES[def.id]);
    const saved = base === undefined ? [] : (0, saved_settings_1.parseSaved)(def, held._saved, base);
    const parsed = (0, knobs_1.parseValues)(before ? { ...def, defaults: { ...def.defaults, ...old } } : def, raw);
    // THEME is the one preference's now (`./theme-pref.ts`), whatever a stored copy says: it reads as the default, so "untouched" holds.
    const values = parsed[theme_switch_1.THEME_KEY] === def.defaults[theme_switch_1.THEME_KEY] ? { ...parsed } : { ...parsed, [theme_switch_1.THEME_KEY]: def.defaults[theme_switch_1.THEME_KEY] };
    if (old !== undefined)
        for (const [key, was] of Object.entries(LET_GO[def.id] ?? {}))
            if (values[key] === was)
                values[key] = def.defaults[key];
    return {
        values,
        extras: { locks: (0, knobs_1.parseLocks)(def, held._locks), sway: (0, knobs_1.parseSway)(def, held._sway), ...(saved.length > 0 ? { saved } : {}) },
    };
}
/**
 * A background's settings as they are stored: the values, with the locks and sways beside them when there are any. `lean`
 * leaves out every value that is as the background comes (reading it back fills them in), which is how the account's row is
 * written: five backgrounds of every knob would be most of the 4 KB the database allows it.
 */
function sceneObject(scene, lean, keepSaved = saved_settings_1.SAVED_MAX) {
    const stored = {};
    // THEME is never stored with a background: it is the one preference's (`./theme-pref.ts`).
    for (const [key, value] of Object.entries(scene.values))
        if (key !== theme_switch_1.THEME_KEY && key !== WAY_KEY && (lean === undefined || lean.defaults[key] !== value))
            stored[key] = value;
    if (scene.extras.locks.length > 0)
        stored._locks = scene.extras.locks;
    if (Object.keys(scene.extras.sway).length > 0)
        stored._sway = scene.extras.sway;
    // The saved settings, lean against their frozen base; as many as the account's row has room for (see `rowObject`).
    const base = lean === undefined ? undefined : SAVED_BASES[lean.id];
    if (lean !== undefined && base !== undefined && scene.extras.saved !== undefined && scene.extras.saved.length > 0 && keepSaved > 0) {
        stored._saved = (0, saved_settings_1.savedObject)(scene.extras.saved.slice(0, keepSaved), lean, base);
        stored._sb = SAVED_BASE_STAMP;
    }
    // Written against the new defaults (see MOVED_DEFAULTS), so it is never read against the old ones. A copy holding no knob
    // needs no stamp: it reads as the new defaults either way, and the row of somebody who moved nothing stays two words.
    if (lean !== undefined && MOVED_DEFAULTS[lean.id] !== undefined && lean.knobs.some((knob) => knob.key in stored))
        stored._d = DEFAULTS_STAMPS[lean.id];
    return stored;
}
/** An account's row read back through the same checks as everything else. */
function parseSavedBackdrops(raw) {
    const held = typeof raw === 'object' && raw !== null ? raw : {};
    const nested = typeof held.scenes === 'object' && held.scenes !== null ? held.scenes : {};
    const scenes = {};
    for (const def of registry_1.BACKDROP_DEFS)
        scenes[def.id] = parseScene(def, def.id === 'aquarium' ? raw : nested[def.id]);
    // The choice is read only from a row written since the starting look moved (`v: 2`, R1201-34, "Everyone once"): an older
    // row's choice is left as it lies, so a signed-in visitor lands on the starting look once. Its numbers (`scenes`) are always read.
    const fresh = typeof held.v === 'number' && held.v >= 2;
    const backdrop = (fresh ? backdrop_slot_1.BACKDROPS.find((option) => option.id === held.backdrop)?.id : undefined) ?? (0, backdrop_slot_1.savedBackdropState)().id;
    return { scenes, backdrop };
}
/** The most the account's row is let grow to, as text: well inside the 4096 bytes the table's check allows. */
exports.ROW_ROOM = 3400;
/**
 * The row as it is saved: lean (see `sceneObject`), and if somebody has swayed and locked so much that it would still be too
 * big for the table, the sways and then the locks of the backgrounds that are not on are left out, so a save is never refused.
 */
function rowObject(saved) {
    const build = (skip, keepSaved = saved_settings_1.SAVED_MAX) => {
        const scenes = {};
        let top = {};
        for (const def of registry_1.BACKDROP_DEFS) {
            const scene = saved.scenes[def.id];
            if (scene === undefined)
                continue;
            const stored = sceneObject(scene, def, keepSaved);
            if (skip(def.id, '_sway'))
                delete stored._sway;
            if (skip(def.id, '_locks'))
                delete stored._locks;
            if (def.id === 'aquarium')
                top = stored;
            else if (Object.keys(stored).length > 0)
                scenes[def.id] = stored;
        }
        return { v: 2, ...top, backdrop: saved.backdrop, ...(Object.keys(scenes).length > 0 ? { scenes } : {}) };
    };
    const fits = (row) => JSON.stringify(row).length <= exports.ROW_ROOM;
    const off = (id) => id !== saved.backdrop;
    const tries = [() => false, (id, what) => off(id) && what === '_sway', (id) => off(id), (_id, what) => what === '_sway', () => true];
    for (const skip of tries) {
        const row = build(skip);
        if (fits(row))
            return row;
    }
    // Still too big: the saved settings the row has no room for are left out of the ACCOUNT's copy, the last first (this browser's
    // copy keeps them all). Nothing else is left out for them: the sways and locks went first, above.
    for (let keep = saved_settings_1.SAVED_MAX - 1; keep >= 0; keep -= 1) {
        const row = build(() => true, keep);
        if (fits(row))
            return row;
    }
    return build(() => true, 0);
}
const MOCK_KEY = 'debaser.aquarium.mock.v1';
function readMock() {
    try {
        const raw = window.localStorage.getItem(MOCK_KEY);
        const parsed = raw === null ? {} : JSON.parse(raw);
        return typeof parsed === 'object' && parsed !== null ? parsed : {};
    }
    catch {
        return {};
    }
}
const MOCK_STORE = {
    read: async (person) => {
        const held = readMock()[person];
        return held === undefined ? null : parseSavedBackdrops(held);
    },
    save: async (person, saved) => {
        window.localStorage.setItem(MOCK_KEY, JSON.stringify({ ...readMock(), [person]: rowObject(saved) }));
    },
};
const SUPABASE_STORE = {
    read: async (person) => {
        const client = (0, client_1.getSupabaseBrowserClient)();
        if (client === null)
            throw new Error('No database.');
        const { data, error } = await client.from('user_aquarium').select('settings').eq('person', person).maybeSingle();
        if (error)
            throw new Error('Your backgrounds could not be read.');
        return data === null ? null : parseSavedBackdrops(data.settings);
    },
    save: async (person, saved) => {
        const client = (0, client_1.getSupabaseBrowserClient)();
        if (client === null)
            throw new Error('No database.');
        const { error } = await client.from('user_aquarium').upsert({ person, settings: rowObject(saved) });
        if (error)
            throw new Error('Your backgrounds could not be saved.');
    },
};
/** Where accounts' settings are kept; null while accounts aren't being saved to (see the note at the top). */
function store() {
    if (auth_repository_1.USING_MOCK_AUTH)
        return MOCK_STORE;
    return process.env.NEXT_PUBLIC_AQUARIUM_DATA_SOURCE === 'supabase' ? SUPABASE_STORE : null;
}
/** The aquarium keeps the key it had when it was the only background. */
const browserKey = (id) => (id === 'aquarium' ? 'debaser.site.aquarium.v1' : `debaser.site.backdrop.${id}.v1`);
/** Whose account this browser's copies last came from or went to; absent while they are only ever a visitor's. */
const OWNER_KEY = 'debaser.site.aquarium.owner.v1';
function browserOwner() {
    try {
        return window.localStorage.getItem(OWNER_KEY);
    }
    catch {
        return null;
    }
}
function setBrowserOwner(person) {
    try {
        window.localStorage.setItem(OWNER_KEY, person);
    }
    catch {
        // Without storage there is no copy to mix up either.
    }
}
/**
 * STARFIELD's AFTERGLOW came at 30 until R1201-31 (2026-12-01, Luke: "lets do 10 percent default"), and this browser's copy kept
 * every value whole, so a 30 here is the old default, not a choice. Read once, it becomes the new 10 and the copy is written
 * back lean; the marker means a 30 somebody sets after that stays.
 */
const GLOW_10_KEY = 'debaser.site.backdrop.starfieldplus.afterglow10.v1';
/** Marks this browser as past the change the first time STARFIELD is read here, stored copy or none. */
function oldGlowDropped(def, raw) {
    if (def.id !== 'starfieldplus' || window.localStorage.getItem(GLOW_10_KEY) !== null)
        return false;
    window.localStorage.setItem(GLOW_10_KEY, '1');
    if (typeof raw !== 'object' || raw === null)
        return false;
    const held = raw;
    if (held.afterglow !== 30)
        return false;
    delete held.afterglow;
    return true;
}
function readBrowser(def) {
    if (typeof window === 'undefined')
        return { values: def.defaults, extras: exports.NO_EXTRAS };
    try {
        const stored = window.localStorage.getItem(browserKey(def.id));
        const raw = stored === null ? null : JSON.parse(stored);
        const dropped = oldGlowDropped(def, raw);
        if (stored === null)
            return { values: def.defaults, extras: exports.NO_EXTRAS };
        const scene = parseScene(def, raw);
        if (dropped)
            writeBrowser(def.id, scene);
        // The default itself, when that is what was stored: "is it the default?" is then one comparison.
        return (0, knobs_1.sameValues)(def, scene.values, def.defaults) ? { ...scene, values: def.defaults } : scene;
    }
    catch {
        return { values: def.defaults, extras: exports.NO_EXTRAS };
    }
}
/** This browser's copy, lean like the account's row (R1201-31): a default changed later reaches knobs nobody moved. */
function writeBrowser(id, scene) {
    try {
        window.localStorage.setItem(browserKey(id), JSON.stringify(sceneObject(scene, (0, registry_1.backdropDef)(id) ?? undefined)));
    }
    catch {
        // Private windows and full storage: the background still follows for this visit.
    }
}
const scenesSlot = (0, window_slot_1.createWindowSlot)(Object.fromEntries(registry_1.BACKDROP_DEFS.map((def) => [def.id, readBrowser(def)])));
const failedSlot = (0, window_slot_1.createWindowSlot)(false);
/*
 * WORN, NOT SAVED (SPEC-profile-pages.md, part 2): a profile's owner's knobs for their background, drawn while the profile
 * is open. `backdropValues` (what the renderers read) gives them ahead of the reader's own; the store, this browser's
 * copy and the account's copy never see them. A knob of the reader's own ends the wearing.
 */
let wornScene = null;
const wornSceneListeners = new Set();
/** Hears a knob change, or worn knobs going on or off, or APPLY THEME TO BACKDROPS turned over. */
function subscribeToBackdropScenes(listener) {
    const unsubscribe = scenesSlot.subscribe(listener);
    const stopTheme = (0, theme_pref_1.subscribeToApplyTheme)(listener);
    const stopWay = (0, seen_in_1.subscribeToSeenIn)(listener);
    const stopShow = (0, show_view_1.subscribeToShow)(listener);
    wornSceneListeners.add(listener);
    return () => {
        unsubscribe();
        stopTheme();
        stopWay();
        stopShow();
        wornSceneListeners.delete(listener);
    };
}
/**
 * APPLY THEME TO BACKDROPS (ONE LOOK, `./theme-pref.ts`): every background's `[ THEME ]` is the one preference, whatever a stored,
 * worn or eased copy says. The same object back while it already says so; otherwise one copy kept per set of values and answer, so
 * "the same object until a knob changes" still holds.
 */
const THEMED = new WeakMap();
const UNTHEMED = new WeakMap();
/** What OMEGA is seen in, laid over its values whoever's they are (`./seeing/seen-in.ts`): the reader's own choice, never stored with them. */
const SEEN = new Map();
function withWay(id, values) {
    if (id !== 'cyclical')
        return values;
    const way = (0, seen_in_1.seenInNow)();
    if (values[WAY_KEY] === way)
        return values;
    let cache = SEEN.get(way);
    if (cache === undefined)
        SEEN.set(way, (cache = new WeakMap()));
    const kept = cache.get(values);
    if (kept !== undefined)
        return kept;
    const next = { ...values, [WAY_KEY]: way };
    cache.set(values, next);
    return next;
}
/**
 * SHOW VIEW (`./show-view.ts`), laid over OMEGA's values while it is up: `showing` (the drawing leaves dropped holes out, and a press drops none) and MAN-MADE off. Never stored: with it
 * down the same object comes back.
 */
const SHOWN = new WeakMap();
function withShow(id, values) {
    if (id !== 'cyclical' || !(0, show_view_1.showingNow)())
        return values;
    const kept = SHOWN.get(values);
    if (kept !== undefined)
        return kept;
    const next = { ...values, showing: true, manmade: false };
    SHOWN.set(values, next);
    return next;
}
function withApplyTheme(values) {
    const on = (0, theme_pref_1.applyThemeToBackdrops)();
    if (values[theme_switch_1.THEME_KEY] === on)
        return values;
    const cache = on ? THEMED : UNTHEMED;
    const kept = cache.get(values);
    if (kept !== undefined)
        return kept;
    const next = { ...values, [theme_switch_1.THEME_KEY]: on };
    cache.set(values, next);
    return next;
}
/** Wears one background's knobs without saving them (checked by the caller, `../profile/look.ts`); `null` takes them off. */
function wearBackdropValues(id, values) {
    const next = id === null || values === null ? null : { id, values };
    if (next === null && wornScene === null)
        return;
    wornScene = next;
    for (const listener of wornSceneListeners)
        listener();
}
/** The worn knobs for a background, only while that background is the one worn: a choice of the reader's own background (`setBackdrop`) ends it. */
function wornKnobs(id) {
    return wornScene !== null && wornScene.id === id && (0, backdrop_slot_1.backdropState)() !== (0, backdrop_slot_1.savedBackdropState)() ? wornScene.values : null;
}
/*
 * EASED, NOT SAVED (R1201-14 step 5, `../ui/sky-ease.ts`): a slow machine's STARFIELDPLUS steps down once, quietly (fewer
 * systems, then a bigger dot), for this page only. Drawn under a profile's worn knobs and over the reader's own; never saved
 * anywhere. A knob of the reader's own ends it (they are in charge from then on).
 */
let eased = null;
/** Eases some of a background's knobs for this page (`null` ends it). The rest stay the reader's own. */
function easeBackdropValues(id, changes) {
    if (changes === null && eased === null)
        return;
    eased = changes === null ? null : { id, values: { ...savedBackdropValues(id), ...changes } };
    for (const listener of wornSceneListeners)
        listener();
}
function easedKnobs(id) {
    return eased !== null && eased.id === id ? eased.values : null;
}
/** Whether the reader's own knobs for a background are its defaults: nobody has moved one. */
function backdropUntouched(id) {
    const def = (0, registry_1.backdropDef)(id);
    return def !== null && (0, knobs_1.sameValues)(def, scenesSlot.state()[id]?.values ?? def.defaults, def.defaults);
}
/** Whether a profile's knobs are being worn now. */
const backdropKnobsWorn = () => wornScene !== null;
exports.backdropKnobsWorn = backdropKnobsWorn;
/** A background's settings as drawn: worn knobs ahead of eased ones ahead of the reader's own. The same object until one of its knobs changes. */
function backdropValues(id) {
    return withShow(id, withWay(id, withApplyTheme(wornKnobs(id) ?? easedKnobs(id) ?? scenesSlot.state()[id]?.values ?? (0, registry_1.backdropDef)(id)?.defaults ?? {})));
}
/** The reader's own settings for a background, whatever is worn: what is saved, and what the LOOK tab copies. */
function savedBackdropValues(id) {
    return withApplyTheme(scenesSlot.state()[id]?.values ?? (0, registry_1.backdropDef)(id)?.defaults ?? {});
}
/** What is locked and what sways, for a background. */
function backdropExtras(id) {
    return scenesSlot.state()[id]?.extras ?? exports.NO_EXTRAS;
}
exports.backdropSaveFailed = failedSlot.state;
exports.subscribeToBackdropSaveFailed = failedSlot.subscribe;
const serverBackdropSaveFailed = () => false;
exports.serverBackdropSaveFailed = serverBackdropSaveFailed;
let account = null;
/** Bumped by every change, so an answer that was already on its way can't overwrite what somebody has just set. */
let changes = 0;
/** Which backgrounds have been changed here since the account began to be read (`'backdrop'` for the choice itself). */
const touched = new Set();
let saveTimer = null;
/** Set while the account's own copy is being put on, so that doing so isn't taken for a change to save back. */
let applying = false;
/** How long after the last change the account is written: a slider drag is one save, not one a pixel. */
const SAVE_AFTER_MS = 700;
function saveNow() {
    if (saveTimer !== null)
        clearTimeout(saveTimer);
    saveTimer = null;
    const keeper = store();
    if (account === null || keeper === null)
        return;
    keeper
        .save(account, { scenes: scenesSlot.state(), backdrop: (0, backdrop_slot_1.savedBackdropState)().id })
        .then(() => failedSlot.set(false))
        .catch(() => failedSlot.set(true));
}
function saveSoon() {
    if (account === null || store() === null)
        return;
    if (saveTimer !== null)
        clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, SAVE_AFTER_MS);
}
/** Anything still waiting to be saved goes now: the window closing, the tab being put away. */
function flushBackdropSave() {
    if (saveTimer !== null)
        saveNow();
}
/** Every background put on as given, in this browser too, without that counting as a change to save. */
function applyScenes(scenes, backdrop) {
    applying = true;
    try {
        const held = scenesSlot.state();
        const next = {};
        for (const def of registry_1.BACKDROP_DEFS) {
            const scene = scenes[def.id] ?? { values: def.defaults, extras: exports.NO_EXTRAS };
            const same = (0, knobs_1.sameValues)(def, scene.values, held[def.id].values) && JSON.stringify(scene.extras) === JSON.stringify(held[def.id].extras);
            next[def.id] = same ? held[def.id] : scene;
            writeBrowser(def.id, scene);
        }
        if (registry_1.BACKDROP_DEFS.some((def) => next[def.id] !== held[def.id]))
            scenesSlot.set(next);
        // The account's choice, not a press: a profile's look being worn stays on (SPEC-profile-pages.md, part 2).
        (0, backdrop_slot_1.setBackdrop)(backdrop, 'account');
    }
    finally {
        applying = false;
    }
}
/** True when this browser holds nothing but what it came with. */
function untouched() {
    const held = scenesSlot.state();
    return ((0, backdrop_slot_1.savedBackdropState)().id === backdrop_slot_1.DEFAULT_BACKDROP &&
        registry_1.BACKDROP_DEFS.every((def) => (0, knobs_1.sameValues)(def, held[def.id].values, def.defaults) && held[def.id].extras.locks.length === 0 && Object.keys(held[def.id].extras.sway).length === 0));
}
/**
 * Who is signed in, from the settings window's host. Their account's settings and background replace the browser's; an account
 * with none takes the browser's, if the browser has anything worth keeping.
 */
async function setBackdropAccount(person) {
    if (person === account)
        return;
    flushBackdropSave();
    account = person;
    if (failedSlot.state())
        failedSlot.set(false);
    const keeper = store();
    if (person === null || keeper === null)
        return;
    const before = changes;
    touched.clear();
    try {
        const saved = await keeper.read(person);
        if (account !== person)
            return;
        const owner = browserOwner();
        setBrowserOwner(person);
        if (changes !== before) {
            // Somebody changed a knob while the account was being read. What they touched stays as they set it; every other
            // background is the account's, so a quick hand on one slider can't wipe the rest of what the account held.
            if (saved !== null) {
                const held = scenesSlot.state();
                const merged = {};
                for (const def of registry_1.BACKDROP_DEFS)
                    merged[def.id] = touched.has(def.id) ? held[def.id] : (saved.scenes[def.id] ?? held[def.id]);
                applyScenes(merged, touched.has('backdrop') ? (0, backdrop_slot_1.savedBackdropState)().id : saved.backdrop);
                saveSoon();
            }
            return;
        }
        if (saved !== null) {
            applyScenes(saved.scenes, saved.backdrop);
            return;
        }
        if (owner !== null && owner !== person) {
            // A second person on this browser, with nothing saved: they start on the defaults, not on the last person's.
            applyScenes({}, backdrop_slot_1.DEFAULT_BACKDROP);
            return;
        }
        if (!untouched())
            await keeper.save(person, { scenes: scenesSlot.state(), backdrop: (0, backdrop_slot_1.savedBackdropState)().id });
    }
    catch {
        // The background keeps the browser's copy; changing something tries the account again and says if it fails.
    }
}
function setScene(id, scene) {
    // A knob of the reader's own ends a worn background and its knobs, so what they turn is what they see.
    // A look's background may come without knobs (none stored, or none that still fit), so ask the slot too.
    if (wornScene !== null || (0, backdrop_slot_1.backdropState)() !== (0, backdrop_slot_1.savedBackdropState)()) {
        wearBackdropValues(null, null);
        (0, backdrop_slot_1.wearBackdrop)(null);
    }
    changes += 1;
    touched.add(id);
    if (eased !== null && eased.id === id)
        eased = null;
    scenesSlot.set({ ...scenesSlot.state(), [id]: scene });
    writeBrowser(id, scene);
    saveSoon();
}
function setBackdropValues(id, asked) {
    const def = (0, registry_1.backdropDef)(id);
    const held = scenesSlot.state()[id];
    // Turned while a profile's knobs were worn: only the knobs the reader changed become their own, never the owner's rest.
    // The same for a slow machine's eased knobs (step 5): the eased ones never become the reader's by another knob's turn.
    const worn = wornKnobs(id) ?? easedKnobs(id);
    const changed = worn === null || held === undefined ? asked : { ...held.values, ...Object.fromEntries(Object.entries(asked).filter(([key, value]) => worn[key] !== value)) };
    // THEME is never a background's own (ONE LOOK): whatever a look, a saved setting, RESET or a pasted scene says of it is not kept;
    // the `[ THEME ]` keys turn the one preference (`./theme-pref.ts`).
    const next = held === undefined || changed[theme_switch_1.THEME_KEY] === held.values[theme_switch_1.THEME_KEY] ? changed : { ...changed, [theme_switch_1.THEME_KEY]: held.values[theme_switch_1.THEME_KEY] };
    if (def === null || held === undefined || (0, knobs_1.sameValues)(def, next, held.values))
        return;
    setScene(id, { ...held, values: next });
}
/** Locks a knob, or lets it go. */
function setBackdropLock(id, key, locked) {
    const held = scenesSlot.state()[id];
    if (held === undefined || held.extras.locks.includes(key) === locked)
        return;
    const locks = locked ? [...held.extras.locks, key] : held.extras.locks.filter((each) => each !== key);
    setScene(id, { ...held, extras: { ...held.extras, locks } });
}
/** Sets the marks a knob sways between; null stops it swaying. */
function setBackdropSway(id, key, marks) {
    const held = scenesSlot.state()[id];
    if (held === undefined)
        return;
    const sway = { ...held.extras.sway };
    if (marks === null) {
        if (!(key in sway))
            return;
        delete sway[key];
    }
    else {
        if (sway[key] !== undefined && sway[key][0] === marks[0] && sway[key][1] === marks[1])
            return;
        sway[key] = [Math.min(marks[0], marks[1]), Math.max(marks[0], marks[1])];
    }
    setScene(id, { ...held, extras: { ...held.extras, sway } });
}
/** Sets a background's list of saved settings (CYCLICAL OMEGA's). */
function setBackdropSaved(id, saved) {
    const held = scenesSlot.state()[id];
    if (held === undefined || SAVED_BASES[id] === undefined)
        return;
    setScene(id, { ...held, extras: { ...held.extras, saved: saved.slice(0, saved_settings_1.SAVED_MAX) } });
}
// The BACKGROUND choice rides in the account's copy: pressing a background's row is a change to save like any other.
if (typeof window !== 'undefined') {
    (0, backdrop_slot_1.subscribeToSavedBackdrop)(() => {
        if (applying)
            return;
        changes += 1;
        touched.add('backdrop');
        saveSoon();
    });
    // A tab being put away may never get to its timer. (Best effort: a browser may drop a request made this late, and then the
    // account keeps what it had a moment before. This browser's own copy is always written first.)
    window.addEventListener('pagehide', flushBackdropSave);
}
const windowSlot = (0, window_slot_1.createWindowSlot)({ open: false, seeThrough: false, dock: 'aquarium' });
exports.backdropWindowState = windowSlot.state;
exports.subscribeToBackdropWindow = windowSlot.subscribe;
function openBackdropWindow() {
    if (!windowSlot.state().open)
        windowSlot.set({ ...windowSlot.state(), open: true });
}
function closeBackdropWindow() {
    if (windowSlot.state().open)
        windowSlot.set({ ...windowSlot.state(), open: false });
    flushBackdropSave();
}
function toggleBackdropWindow() {
    if (windowSlot.state().open)
        closeBackdropWindow();
    else
        openBackdropWindow();
}
/** The `[ 50% ]` key: the window itself half see-through, so the background shows through it. */
function toggleBackdropSeeThrough() {
    windowSlot.set({ ...windowSlot.state(), seeThrough: !windowSlot.state().seeThrough });
}
