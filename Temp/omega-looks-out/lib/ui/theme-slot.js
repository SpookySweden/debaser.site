"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.THEMES = exports.FALLBACK_THEME = exports.themeState = exports.THEME_STORAGE_KEY = void 0;
exports.subscribeToTheme = subscribeToTheme;
exports.wearTheme = wearTheme;
exports.applyTheme = applyTheme;
exports.initTheme = initTheme;
exports.setTheme = setTheme;
exports.currentTheme = currentTheme;
exports.themeBootScript = themeBootScript;
/**
 * Which theme is on, as a store outside React.
 *
 * The same shape the utility windows use (`./window-slot.ts`) and for the same reason: changing the
 * theme must not re-render the board. Everything that *is* the theme is a CSS custom property on
 * `<html>`, so applying one is a handful of `style.setProperty` calls that the browser repaints - no
 * React state, no re-render, no component that even knows which theme is on.
 *
 * The only React-aware part is the picker, which subscribes with `useSyncExternalStore` to draw which
 * theme is currently ticked. Nothing else in the site reads this.
 */
const settings_bus_1 = require("../settings/settings-bus");
const window_slot_1 = require("./window-slot");
const themes_1 = require("./themes");
/**
 * `.v3` (2026-12-01, R1201-34; Luke: "default them for all users", "The look only", "Everyone once"): the `.v2` choice is left
 * behind on purpose, so every browser lands on TIGERBREAD CRUMB (`FALLBACK_THEME`) once and can then choose again. (`.v2` was the
 * same move to NIGROSINE on 2026-11-16.) The account follows under a new name too (`SYNCED_KEYS.theme3`).
 */
const STORAGE_KEY = 'debaser.site.theme.v3';
/** The stored key, exported so the browser tooling can seed a theme without guessing at a string. */
exports.THEME_STORAGE_KEY = STORAGE_KEY;
const slot = (0, window_slot_1.createWindowSlot)({ id: themes_1.FALLBACK_THEME.id });
/** The theme as it is now, for `useSyncExternalStore`. */
exports.themeState = slot.state;
/*
 * WORN, NOT SAVED (SPEC-profile-pages.md, part 2, "Whose look"): a profile can lend the screen its owner's theme while
 * it is open. The worn id is put on the document ahead of the store's, and nothing about it is kept: no storage write,
 * no account change, and `themeState()` still says the reader's own choice. A choice of the reader's own ends it.
 */
let worn = null;
const wornListeners = new Set();
/** Draws from the theme: the listener fires when it changes, or when a worn theme goes on or off. */
function subscribeToTheme(listener) {
    const unsubscribe = slot.subscribe(listener);
    wornListeners.add(listener);
    return () => {
        unsubscribe();
        wornListeners.delete(listener);
    };
}
/** Wears a theme on the document without saving it; `null` takes it off and puts the reader's own back. */
function wearTheme(id) {
    if (worn === id)
        return;
    worn = id;
    for (const listener of wornListeners)
        listener();
}
/**
 * The token name as a CSS custom property.
 *
 * `ink-plate` becomes `--color-ink-plate`, which is the same name Tailwind's `@theme` block declares,
 * so a utility like `text-ink-plate` resolves to whatever the active theme put there.
 */
function propertyFor(token) {
    return `--color-${token}`;
}
/**
 * Writes a theme onto the document.
 *
 * Every token is written, not just the ones that differ, so switching back to the default cannot leave
 * a value from the previous theme behind. `color-scheme` is written too: it is not a colour and no
 * component reads it, but it is the only way to tell the browser what the page *is* - the popup of a
 * `<select>`, a date picker, the caret and the default canvas background are drawn by Chrome, Safari and
 * Firefox and no stylesheet can reach them. A dark theme without it gets a white caret and a white
 * dropdown inside a dark window, which is a fault no component could have fixed.
 *
 * The `data-theme` attribute is written as well, and it is what anything that needs to branch on the
 * theme *in CSS* reads - there is nothing today, and it is there so that a future rule does not have to
 * invent a second mechanism.
 */
function applyTheme(theme, root) {
    for (const token of themes_1.THEME_TOKEN_NAMES) {
        root.style.setProperty(propertyFor(token), theme.tokens[token]);
    }
    root.dataset.theme = theme.id;
    // Light or dark, for the CSS that branches on it (name colours, the CONTRAST cursor): a light SHERBET
    // option must get the light readings without the stylesheet learning every id.
    root.dataset.scheme = theme.scheme;
    root.style.colorScheme = theme.scheme;
    // The desktop's texture when it is not the checker (TIGERBREAD's crackle); removed, not emptied, so the checker returns.
    if (theme.tile)
        root.dataset.tile = theme.tile;
    else
        delete root.dataset.tile;
}
/**
 * Reads the stored choice.
 *
 * A stored id that is no longer in the library falls back to the default rather than throwing: a theme
 * can be removed, and a browser that remembers a removed one must still open a readable site.
 */
function readStored() {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY);
        if (stored === null)
            return themes_1.FALLBACK_THEME.id;
        return (0, themes_1.themeById)(stored).id;
    }
    catch {
        // No storage (private mode, blocked cookies): the default stands.
        return themes_1.FALLBACK_THEME.id;
    }
}
/**
 * Puts the stored theme on the document, once, as early as anything can.
 *
 * It subscribes to its own store and applies every write, so there is exactly one path that reaches
 * the document: `setTheme` writes the slot, this applies it, and the picker re-renders because it is
 * subscribed too. Wiring the apply to the subscription rather than to the calls is what stops a second
 * writer (a future "reset to default" button, a keyboard shortcut) from changing the store and leaving
 * the page on the old colours.
 *
 * Called from `layout.tsx`'s own effect, so the first paint has already happened in the default
 * colours and this corrects it. That flash is real and is the price of not having a server-rendered
 * theme; a `<script>` in `<head>` would avoid it, and would also mean the theme logic lived outside the
 * typed library. It is one frame, on a site whose whole look is a hard switch, so the trade is taken
 * deliberately rather than missed.
 *
 * The returned function unsubscribes - needed only by a test that mounts the shell twice.
 */
function initTheme(root = document.documentElement) {
    const apply = () => applyTheme(currentTheme(), root);
    apply();
    const unsubscribe = subscribeToTheme(apply);
    // Signed in, the account's theme is written into storage on sign-in (SPEC-forum-v3.md, F2A): read it again then.
    const unsubscribeAccount = (0, settings_bus_1.subscribeToAccountSettings)(() => slot.set({ id: readStored() }));
    // A stored choice is read here rather than in the slot's initial value, because the slot is created
    // at module load on the server too, where there is no storage.
    slot.set({ id: readStored() });
    return () => {
        unsubscribe();
        unsubscribeAccount();
    };
}
/** Switches the theme and remembers it. */
function setTheme(id) {
    // The reader's own choice ends a worn theme, so what they press is what they see.
    const wasWorn = worn !== null;
    worn = null;
    if (slot.state().id === id) {
        if (wasWorn)
            for (const listener of wornListeners)
                listener();
        return;
    }
    slot.set({ id });
    try {
        window.localStorage.setItem(STORAGE_KEY, id);
    }
    catch {
        // The theme still applies for this session; it just will not be remembered.
    }
    (0, settings_bus_1.noteSettingChanged)('theme3');
}
/** The theme on the document: a worn one (a profile's look) ahead of the one the store is on. */
function currentTheme() {
    return (0, themes_1.themeById)(worn ?? slot.state().id);
}
/**
 * The first paint of a themed site, as a string of JavaScript for `<head>`.
 *
 * `initTheme` runs in a React effect, which is after the browser has already painted the default
 * colours - so a reader who chose the dark theme got one frame of the light one. On a site whose whole
 * look is a hard switch that frame is a visible white flash, and the fix has to happen before the
 * browser has anything to paint, which in HTML means an inline `<script>` in `<head>`.
 *
 * It is *generated from this module's own library* rather than written out as a second copy of the
 * values. That matters more than it looks: a hand-written boot script is a place for the theme to be
 * said twice, and the two sayings drift - the tokens would be added to `themes.ts` and forgotten here,
 * and the flash would come back one token at a time. So the writes below are built from
 * `THEME_TOKEN_NAMES` and serialised from `THEMES`, which is the same data `applyTheme` walks. The
 * comment in `globals.css` that asks the library and the stylesheet to agree has a third party here.
 *
 * It is deliberately *not* a general-purpose script: it reads one key, picks one theme, writes its
 * tokens, and swallows every error. A browser with storage blocked gets the default theme - which is
 * exactly what the site looks like without this script at all.
 */
function themeBootScript() {
    // Only what the boot needs: the picker's labels, notes and family stay out of every page's <head> (19 themes since
    // SPEC-themes-marmalade.md).
    const themes = Object.fromEntries(themes_1.THEMES.map((theme) => [theme.id, { id: theme.id, scheme: theme.scheme, tile: theme.tile, tokens: theme.tokens }]));
    const writes = themes_1.THEME_TOKEN_NAMES.map((token) => `r.style.setProperty('--color-${token}',t.tokens[${JSON.stringify(token)}]);`).join('');
    return [
        '(function(){try{',
        `var k=${JSON.stringify(STORAGE_KEY)},d=${JSON.stringify(themes_1.FALLBACK_THEME.id)},`,
        `a=${JSON.stringify(themes)};`,
        'var t=a[localStorage.getItem(k)||d]||a[d],r=document.documentElement;',
        writes,
        'r.setAttribute("data-theme",t.id);r.setAttribute("data-scheme",t.scheme);r.style.colorScheme=t.scheme;',
        'if(t.tile)r.setAttribute("data-tile",t.tile);',
        '}catch(e){}})();',
    ].join('');
}
/** The picker's own list, so a component never imports the library's shape directly. */
var themes_2 = require("./themes");
Object.defineProperty(exports, "FALLBACK_THEME", { enumerable: true, get: function () { return themes_2.FALLBACK_THEME; } });
Object.defineProperty(exports, "THEMES", { enumerable: true, get: function () { return themes_2.THEMES; } });
