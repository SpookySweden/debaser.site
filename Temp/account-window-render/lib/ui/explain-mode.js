'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EXPLAIN_KEY = void 0;
exports.explainOnFrom = explainOnFrom;
exports.useExplainMode = useExplainMode;
exports.setExplainMode = setExplainMode;
const react_1 = require("react");
const settings_bus_1 = require("../settings/settings-bus");
/*
 * `[ EXPLAIN ]`, the switch for the explanation box (Luke, 2026-11-27, "A: a switch, off"): in PREFERENCES, off by default for
 * everyone, and it follows the account like the site's other settings (`explain` in `../settings/settings-bus.ts`), so turning it on
 * once turns it on for both of his computers. Signed out, the browser keeps its own. One key in this browser's storage, `1` on and
 * `0` off; missing or anything else is off.
 */
exports.EXPLAIN_KEY = 'debaser.site.explain.v1';
function explainOnFrom(stored) {
    return stored === '1';
}
const listeners = new Set();
/** The choice for this visit only, when this browser's storage can't be written (a private window that refuses it). */
let held = null;
/** Read from storage every time, so a choice made in another tab, or the account's choice written in after sign-in, is what shows. */
function storedChoice() {
    try {
        return window.localStorage.getItem(exports.EXPLAIN_KEY) ?? held;
    }
    catch {
        return held;
    }
}
function subscribe(listener) {
    listeners.add(listener);
    const stop = (0, settings_bus_1.subscribeToAccountSettings)(listener);
    const fromTab = (event) => {
        if (event.key === exports.EXPLAIN_KEY)
            listener();
    };
    window.addEventListener('storage', fromTab);
    return () => {
        listeners.delete(listener);
        stop();
        window.removeEventListener('storage', fromTab);
    };
}
/** Whether the explanation box is on in this browser. Off on the server, which has no storage. */
function useExplainMode() {
    return explainOnFrom((0, react_1.useSyncExternalStore)(subscribe, storedChoice, () => null));
}
function setExplainMode(on) {
    const text = on ? '1' : '0';
    try {
        window.localStorage.setItem(exports.EXPLAIN_KEY, text);
        held = null;
    }
    catch {
        held = text;
    }
    (0, settings_bus_1.noteSettingChanged)('explain');
    for (const listener of listeners)
        listener();
}
