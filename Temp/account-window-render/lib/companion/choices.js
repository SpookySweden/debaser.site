"use strict";
/**
 * The COMPANION switch (SPEC-companion.md, decision 2): whether your companion is out. It always wears your profile's
 * SHOWN character (Luke, 2026-11-13: "Only the shown one"), so there is no character to choose.
 *
 * Pure: no browser, no database. `companion-slot.ts` keeps them in this browser and on the account.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_COMPANION = void 0;
exports.parseCompanionChoices = parseCompanionChoices;
exports.companionOut = companionOut;
exports.withSwitch = withSwitch;
exports.DEFAULT_COMPANION = { computer: null, phone: false };
/** Reads saved choices back. Anything unrecognised falls back to the default, never throws. */
function parseCompanionChoices(value) {
    if (value === null || typeof value !== 'object')
        return exports.DEFAULT_COMPANION;
    const raw = value;
    return {
        computer: typeof raw.computer === 'boolean' ? raw.computer : null,
        phone: raw.phone === true,
    };
}
/**
 * Whether the companion is out on this device.
 *
 * `phone` is a device with no mouse or pen (`(any-pointer: fine)` fails): the site gives phones the desktop zoomed out,
 * so the width cannot tell. `hasShown` is whether the account has a SHOWN character, which decides the default.
 */
function companionOut(choices, opts) {
    if (!opts.signedIn)
        return false;
    if (opts.phone)
        return choices.phone;
    return choices.computer ?? opts.hasShown;
}
/** The same choices with this device's switch set. */
function withSwitch(choices, phone, on) {
    return phone ? { ...choices, phone: on } : { ...choices, computer: on };
}
