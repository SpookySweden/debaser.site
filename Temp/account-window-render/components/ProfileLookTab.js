'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ProfileLookTab;
const jsx_runtime_1 = require("react/jsx-runtime");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
const themes_1 = require("../lib/ui/themes");
const theme_slot_1 = require("../lib/ui/theme-slot");
const constitution_slot_1 = require("../lib/ui/constitution-slot");
const backdrop_slot_1 = require("../lib/ui/backdrop-slot");
const store_1 = require("../lib/backdrops/store");
const look_1 = require("../lib/profile/look");
/** What the owner wears now: their own saved settings, never a look they are wearing from a profile. */
function wearingNow() {
    const backdrop = (0, backdrop_slot_1.savedBackdropState)().id;
    return (0, look_1.storedLook)((0, theme_slot_1.themeState)().id, (0, constitution_slot_1.constitutionState)().id, backdrop, (0, store_1.savedBackdropValues)(backdrop));
}
function ProfileLookTab({ stored, draft, onDraft, onSave, onClear, busy }) {
    const saved = (0, look_1.parseLook)(stored);
    const start = () => saved === null
        ? wearingNow()
        : (0, look_1.storedLook)(saved.theme ?? (0, theme_slot_1.themeState)().id, saved.constitution ?? (0, constitution_slot_1.constitutionState)().id, saved.backdrop ?? (0, backdrop_slot_1.savedBackdropState)().id, saved.values);
    const shown = draft ?? start();
    const change = (part) => {
        const backdrop = part.backdrop ?? shown.backdrop;
        // A new background brings the owner's own knobs for it; the same one keeps the knobs already in the draft.
        const values = part.backdrop !== undefined && part.backdrop !== shown.backdrop ? (0, store_1.savedBackdropValues)(backdrop) : (shown.values ?? (0, store_1.savedBackdropValues)(backdrop));
        onDraft((0, look_1.storedLook)(part.theme ?? shown.theme, part.constitution ?? shown.constitution, backdrop, values));
    };
    const row = (title, list, current, pick, mark) => ((0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: title }) }), (0, jsx_runtime_1.jsx)("p", { className: "flex flex-wrap gap-1 p-2", role: "group", "aria-label": title, children: list.map((entry) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": entry.id === current, onClick: () => pick(entry.id), className: entry.id === current ? controls_1.PLATE_PRESSED : controls_1.PLATE, [mark]: entry.id, ...(0, explain_1.explain)(`Gives your profile the ${entry.label} ${title.toLowerCase()} for visitors who see THEIR LOOK.`, entry.note), children: ["[ ", entry.label, " ]"] }, entry.id))) })] }));
    return ((0, jsx_runtime_1.jsxs)("div", { className: "flex flex-col gap-2", "data-profile-look-tab": true, children: [(0, jsx_runtime_1.jsx)("p", { className: "px-2 text-label text-ink", children: saved === null
                    ? 'YOUR PROFILE HAS NO LOOK OF ITS OWN YET: EVERY VISITOR SEES THEIR OWN. PICK ONE AND SAVE IT.'
                    : 'VISITORS WHO CHOOSE THEIR LOOK SEE YOUR PROFILE IN THIS. YOUR OWN SETTINGS ARE NOT CHANGED.' }), row('THEME', themes_1.THEMES, shown.theme, (theme) => change({ theme }), 'data-look-theme'), row('MATERIAL', constitution_slot_1.CONSTITUTIONS, shown.constitution, (constitution) => change({ constitution }), 'data-look-material'), row('BACKGROUND', backdrop_slot_1.BACKDROPS, shown.backdrop, (backdrop) => change({ backdrop }), 'data-look-backdrop'), (0, jsx_runtime_1.jsx)("p", { className: "px-2 text-label text-ink", children: "THE BACKGROUND KEEPS YOUR OWN SETTINGS FOR IT (ITS COG IN PREFERENCES)." }), (0, jsx_runtime_1.jsxs)("p", { className: "flex flex-wrap gap-1 p-2", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", disabled: busy, onClick: () => onSave(shown), className: controls_1.PLATE, "data-look-save": true, ...(0, explain_1.explain)('Saves this as your profile\'s look.', 'Visitors who choose THEIR LOOK see your page in it.'), children: "[ SAVE LOOK ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", disabled: busy, onClick: () => onDraft(wearingNow()), className: controls_1.PLATE, "data-look-wearing": true, ...(0, explain_1.explain)('Fills the picks with the theme, material and background you wear now.', 'Nothing is saved until SAVE LOOK.'), children: "[ USE WHAT I'M WEARING ]" }), saved !== null ? ((0, jsx_runtime_1.jsx)("button", { type: "button", disabled: busy, onClick: onClear, className: controls_1.PLATE, "data-look-clear": true, ...(0, explain_1.explain)('Takes your profile\'s own look away.', 'Every visitor then sees their own look on your page.'), children: "[ NO LOOK OF MY OWN ]" })) : null] })] }));
}
