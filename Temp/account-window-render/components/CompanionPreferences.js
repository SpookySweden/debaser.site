'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CompanionPreferences;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const choices_1 = require("../lib/companion/choices");
const companion_slot_1 = require("../lib/companion/companion-slot");
const use_shown_character_1 = require("../lib/character/use-shown-character");
const use_phone_1 = require("../lib/companion/use-phone");
const controls_1 = require("../lib/ui/controls");
const AuthProvider_1 = require("./AuthProvider");
const explain_1 = require("../lib/ui/explain");
/** One choice's row: the same pressed-key look as the theme and cursor rows above it. */
function ChoiceRow({ label, note, active, onPress, words }) {
    return ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: onPress, "aria-pressed": active, title: note, ...(0, explain_1.explain)(words.what, words.why, words.note), className: `flex w-full cursor-pointer items-center gap-2 px-2 py-1 text-left text-label max-sm:min-h-tap max-sm:px-3 max-sm:text-sm ${active ? 'key key-fill [--key-fill:var(--color-ink)] text-paper' : 'key'}`, children: (0, jsx_runtime_1.jsxs)("span", { className: "min-w-0 flex-1 truncate", children: ["[ ", label, " ]"] }) }));
}
/**
 * The COMPANION row in Preferences (SPEC-companion.md, decision 2): your companion on or off on this kind of device (a
 * computer and a phone keep separate switches; a phone starts off). It always wears your profile's SHOWN character (Luke,
 * 2026-11-13: "Only the shown one"), so there is nothing to pick. Signed out, there is no companion and no row.
 */
function CompanionPreferences() {
    const { user } = (0, AuthProvider_1.useAuth)();
    const choices = (0, react_1.useSyncExternalStore)(companion_slot_1.subscribeToCompanionChoices, companion_slot_1.companionChoicesState, companion_slot_1.serverCompanionChoices);
    const phone = (0, use_phone_1.usePhone)();
    // A SHOWN character makes the companion on by default on a computer.
    const shown = (0, use_shown_character_1.useShownCharacter)(user?.id ?? null);
    if (user === null || phone === null || shown === undefined)
        return null;
    const on = (0, choices_1.companionOut)(choices, { signedIn: true, phone, hasShown: shown !== null });
    const where = phone ? 'ON THIS PHONE' : 'ON A COMPUTER';
    return ((0, jsx_runtime_1.jsxs)("section", { className: "mt-2", "data-companion-preferences": true, children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { title: "YOUR CHARACTER, WALKING ALONG THE BOTTOM OF THE SITE", children: "COMPANION" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "space-y-1 p-2", children: [(0, jsx_runtime_1.jsx)(ChoiceRow, { label: "ON", note: `YOUR COMPANION WALKS ALONG THE BOTTOM ${where}`, active: on, onPress: () => (0, companion_slot_1.setCompanionChoices)((0, choices_1.withSwitch)(choices, phone, true)), words: { what: `Turns your companion on ${phone ? 'on this phone' : 'on a computer'}: your profile's SHOWN character walks along the bottom of the site.`, why: 'Just for company. A computer and a phone keep separate switches.' } }), (0, jsx_runtime_1.jsx)(ChoiceRow, { label: "OFF", note: `NO COMPANION ${where}`, active: !on, onPress: () => (0, companion_slot_1.setCompanionChoices)((0, choices_1.withSwitch)(choices, phone, false)), words: { what: `Turns your companion off ${phone ? 'on this phone' : 'on a computer'}: no character walks along the bottom.`, why: 'A computer and a phone keep separate switches.' } })] })] }));
}
