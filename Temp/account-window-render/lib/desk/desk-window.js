"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deskAutoServer = exports.DESK_AUTO_KEY = exports.DESK_FOLDS_KEY = exports.DESK_DAY_KEY = exports.DESK_HREF = exports.subscribeToDeskWindow = exports.deskWindowServerState = exports.deskWindowState = void 0;
exports.openDesk = openDesk;
exports.closeDesk = closeDesk;
exports.toggleDesk = toggleDesk;
exports.deskRequested = deskRequested;
exports.localDay = localDay;
exports.opensByItself = opensByItself;
exports.deskAutoFrom = deskAutoFrom;
exports.deskAutoOn = deskAutoOn;
exports.subscribeToDeskAuto = subscribeToDeskAuto;
exports.setDeskAuto = setDeskAuto;
const settings_bus_1 = require("../settings/settings-bus");
const window_slot_1 = require("../ui/window-slot");
const SHUT = { open: false };
const slot = (0, window_slot_1.createWindowSlot)(SHUT);
exports.deskWindowState = slot.state;
const deskWindowServerState = () => SHUT;
exports.deskWindowServerState = deskWindowServerState;
exports.subscribeToDeskWindow = slot.subscribe;
exports.DESK_HREF = '/forum?desk=1';
function openDesk() {
    if (!slot.state().open)
        slot.set({ open: true });
}
function closeDesk() {
    if (slot.state().open)
        slot.set(SHUT);
}
function toggleDesk() {
    if (slot.state().open)
        closeDesk();
    else
        openDesk();
}
function deskRequested(search) {
    return new URLSearchParams(search).get('desk') !== null;
}
/** This browser's memory of the last day the desk opened by itself (D1A+): one key, the reader's local day. */
exports.DESK_DAY_KEY = 'debaser.desk.opened-day.v1';
/** The sections a reader folded away (D3A), kept in this browser. */
exports.DESK_FOLDS_KEY = 'debaser.desk.folds.v1';
/** The reader's local day, `2026-11-17`: "once a day" is the reader's day, not the server's. */
function localDay(at) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}
/**
 * Whether the desk should open by itself now: a signed-in reader on the forum, with AUTO POP-UP on, who has not had it
 * today. `auto` left out counts as on (the setting's default). Never over the QUEUE, MY MUSIC or ARCADE window (BUGS-2 and
 * BUGS-3, 2026-11-29), whether the address asks for it or it was left open from an earlier visit: the desk arrives a moment
 * later than those windows and would land on top. The day is not spent then, so it comes on the next visit to the forum
 * with none of them open.
 */
function opensByItself(input) {
    return input.auto !== false && input.windowInTheWay !== true && input.signedIn && input.onForum && input.lastDay !== input.today;
}
/*
 * AUTO POP-UP (Luke, 2026-11-21: "in the top right include an auto pop up toggle"): the switch in the DESK's title line. Off,
 * the desk never opens by itself; it still opens from its keys. One key in this browser's storage, `0` for off (missing is
 * on), that follows the account like the site's other settings (`deskAuto` in `../settings/settings-bus.ts`).
 */
exports.DESK_AUTO_KEY = 'debaser.desk.auto.v1';
/** The stored text read as the switch: only `0` is off, so a missing or junk value keeps the default, on. */
function deskAutoFrom(stored) {
    return stored !== '0';
}
const autoListeners = new Set();
/** The switch for this visit only, when this browser's storage can't be written (a private window that refuses it). */
let held = null;
/**
 * Read from storage every time, never cached, so a switch turned in another tab, or the account's choice written in after
 * sign-in, is what the next first visit of the day asks.
 */
function deskAutoOn() {
    try {
        const stored = window.localStorage.getItem(exports.DESK_AUTO_KEY);
        return stored === null && held !== null ? held : deskAutoFrom(stored);
    }
    catch {
        return held ?? true;
    }
}
const deskAutoServer = () => true;
exports.deskAutoServer = deskAutoServer;
function subscribeToDeskAuto(listener) {
    autoListeners.add(listener);
    // The account's choice written into this browser after sign-in, and a switch turned in another tab: read the key again.
    const stop = (0, settings_bus_1.subscribeToAccountSettings)(listener);
    const fromTab = (event) => {
        if (event.key === exports.DESK_AUTO_KEY)
            listener();
    };
    window.addEventListener('storage', fromTab);
    return () => {
        autoListeners.delete(listener);
        stop();
        window.removeEventListener('storage', fromTab);
    };
}
function setDeskAuto(on) {
    try {
        window.localStorage.setItem(exports.DESK_AUTO_KEY, on ? '1' : '0');
        held = null;
    }
    catch {
        held = on;
    }
    (0, settings_bus_1.noteSettingChanged)('deskAuto');
    for (const listener of autoListeners)
        listener();
}
