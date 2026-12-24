"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.applyThemeValue = exports.applyThemeFrom = exports.APPLY_THEME_KEY = void 0;
exports.applyThemeToBackdrops = applyThemeToBackdrops;
exports.setApplyThemeToBackdrops = setApplyThemeToBackdrops;
exports.subscribeToApplyTheme = subscribeToApplyTheme;
const settings_bus_1 = require("../settings/settings-bus");
/**
 * APPLY THEME TO BACKDROPS (ONE LOOK, Luke, 2026-12-12: "the themes being on is a separate default setting in preferances above
 * the themes, and the theme application can ofc be turned off, but when resetting to default dont turn the theme application back
 * on"): one switch for every background, in PREFERENCES directly above the themes list, on as it comes. It is the site's own
 * synced setting (`backdropTheme` in `../settings/settings-bus.ts`: one key in this browser, the account's copy of it, no
 * database change). Every background's `[ THEME ]` knob reads it (`./store.ts` lays it over their values) and writes it, and
 * no look, default or RESET carries it: RESET leaves it where it is.
 */
exports.APPLY_THEME_KEY = 'debaser.backdrop.apply-theme.v1';
const listeners = new Set();
/** The choice for this visit only, when this browser's storage can't be written. */
let held = null;
/** Off only when the stored text says `off`; anything else (nothing, junk) is on. */
const applyThemeFrom = (stored) => stored !== 'off';
exports.applyThemeFrom = applyThemeFrom;
const applyThemeValue = (on) => (on ? 'on' : 'off');
exports.applyThemeValue = applyThemeValue;
function stored() {
    try {
        return window.localStorage.getItem(exports.APPLY_THEME_KEY) ?? held;
    }
    catch {
        return held;
    }
}
/** Whether the backgrounds wear the site's theme. On for the server, which has no storage. */
function applyThemeToBackdrops() {
    return typeof window === 'undefined' ? true : (0, exports.applyThemeFrom)(stored());
}
function setApplyThemeToBackdrops(on) {
    if (on === applyThemeToBackdrops())
        return;
    const value = (0, exports.applyThemeValue)(on);
    try {
        window.localStorage.setItem(exports.APPLY_THEME_KEY, value);
        held = null;
    }
    catch {
        held = value;
    }
    (0, settings_bus_1.noteSettingChanged)('backdropTheme');
    for (const listener of listeners)
        listener();
}
/** Hears the switch change here, in another tab, or when the account's choices arrive. */
function subscribeToApplyTheme(listener) {
    listeners.add(listener);
    const stopAccount = (0, settings_bus_1.subscribeToAccountSettings)(listener);
    const fromTab = (event) => {
        if (event.key === exports.APPLY_THEME_KEY)
            listener();
    };
    if (typeof window !== 'undefined')
        window.addEventListener('storage', fromTab);
    return () => {
        listeners.delete(listener);
        stopAccount();
        if (typeof window !== 'undefined')
            window.removeEventListener('storage', fromTab);
    };
}
