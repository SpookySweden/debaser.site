'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.useLookChoice = useLookChoice;
exports.setLookChoice = setLookChoice;
exports.wearLook = wearLook;
exports.useWearProfileLook = useWearProfileLook;
const react_1 = require("react");
const settings_bus_1 = require("../settings/settings-bus");
const theme_slot_1 = require("../ui/theme-slot");
const constitution_slot_1 = require("../ui/constitution-slot");
const backdrop_slot_1 = require("../ui/backdrop-slot");
const store_1 = require("../backdrops/store");
const look_1 = require("./look");
/*
 * Wearing a profile owner's look (SPEC-profile-pages.md, part 2): the whole screen takes their theme, material and
 * background while the profile is open, and the viewer's own comes back on leave. WORN, NOT SAVED: each slot's `wear*`
 * entry point puts a value on screen ahead of the viewer's saved one without writing this browser's storage, the
 * account's settings or the backgrounds' store (Temp/check-profile-look.cjs proves it). A viewer who chose MY LOOK
 * wears nothing.
 */
// ---- the viewer's choice: THEIR LOOK / MY LOOK -------------------------------------------------------------------
const listeners = new Set();
/** The choice for this visit only, when this browser's storage can't be written. */
let held = null;
function storedChoice() {
    try {
        return window.localStorage.getItem(look_1.LOOK_CHOICE_KEY) ?? held;
    }
    catch {
        return held;
    }
}
function subscribe(listener) {
    listeners.add(listener);
    const stop = (0, settings_bus_1.subscribeToAccountSettings)(listener);
    const fromTab = (event) => {
        if (event.key === look_1.LOOK_CHOICE_KEY)
            listener();
    };
    window.addEventListener('storage', fromTab);
    return () => {
        listeners.delete(listener);
        stop();
        window.removeEventListener('storage', fromTab);
    };
}
/** THEIR LOOK or MY LOOK in this browser. THEIR LOOK on the server, which has no storage (the default). */
function useLookChoice() {
    return (0, look_1.lookChoiceFrom)((0, react_1.useSyncExternalStore)(subscribe, storedChoice, () => null));
}
function setLookChoice(choice) {
    try {
        window.localStorage.setItem(look_1.LOOK_CHOICE_KEY, choice);
        held = null;
    }
    catch {
        held = choice;
    }
    (0, settings_bus_1.noteSettingChanged)('profileLook');
    for (const listener of listeners)
        listener();
}
// ---- wearing ---------------------------------------------------------------------------------------------------
function put(parts) {
    (0, theme_slot_1.wearTheme)(parts?.theme ?? null);
    (0, constitution_slot_1.wearConstitution)(parts?.constitution ?? null);
    (0, store_1.wearBackdropValues)(parts?.backdrop ?? null, parts?.values ?? null);
    (0, backdrop_slot_1.wearBackdrop)(parts?.backdrop ?? null);
}
/** Puts a look on (or, with `null`, takes it off), cross-fading where the browser can and motion is welcome. */
function wearLook(parts) {
    const doc = document;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (!still && typeof doc.startViewTransition === 'function') {
        try {
            doc.startViewTransition(() => put(parts));
            return;
        }
        catch {
            // A transition already running refuses a second: just switch.
        }
    }
    put(parts);
}
/** The look on screen now, as `parseLook`'s JSON, or `null`. */
let wornKey = null;
/** Taking a look off waits one turn, so a look put straight back on (the next profile, React's dev re-run) never flashes. */
let pendingOff = null;
/**
 * While a profile is open: wear its owner's look when the viewer's choice is THEIR LOOK and the profile has one; take
 * it off when the choice turns to MY LOOK, the profile changes, or the page closes.
 *
 * A look the page's first-paint script already put on `<html>` (3b, `./look-boot.ts`, marked `LOOK_BOOT_MARK`) goes into
 * the slots without a cross-fade: it is already on screen. A layout effect, so that happens before the hosts' own effects
 * write `<html>` again (`ThemeHost`) and before the backgrounds start the viewer's own simulation.
 */
function useWearProfileLook(rawLook) {
    const choice = useLookChoice();
    const key = JSON.stringify((0, look_1.parseLook)(rawLook));
    (0, react_1.useLayoutEffect)(() => {
        const root = document.documentElement;
        const booted = root.hasAttribute(look_1.LOOK_BOOT_MARK);
        root.removeAttribute(look_1.LOOK_BOOT_MARK);
        // The choice as stored now: while the page hydrates, `choice` is still the server's default (it only re-runs this).
        const parts = choice === 'theirs' && (0, look_1.lookChoiceFrom)(storedChoice()) === 'theirs' ? JSON.parse(key) : null;
        if (parts === null)
            return undefined;
        if (pendingOff !== null) {
            clearTimeout(pendingOff);
            pendingOff = null;
        }
        if (wornKey !== key) {
            if (booted)
                put(parts);
            else
                wearLook(parts);
            wornKey = key;
        }
        return () => {
            pendingOff = setTimeout(() => {
                pendingOff = null;
                wornKey = null;
                wearLook(null);
            }, 0);
        };
    }, [choice, key]);
    return (0, look_1.parseLook)(rawLook);
}
