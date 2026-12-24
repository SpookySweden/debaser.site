'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = LayoutChoiceRow;
const jsx_runtime_1 = require("react/jsx-runtime");
const navigation_1 = require("next/navigation");
const layout_choice_1 = require("../../lib/phone/layout-choice");
const layout_options_1 = require("../../lib/phone/layout-options");
const paths_1 = require("../../lib/phone/paths");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
/**
 * LAYOUT in the desktop's PREFERENCES (R1201-18 commit 3; Luke, 2026-12-01: "make it an option in preferances too tho"),
 * directly under BACKGROUND: one line, `LAYOUT [ AUTO ] [ PHONE ] [ DESKTOP ]` (the full names wrapped in the 384px
 * window; each key keeps its full name, AUTOMATIC, PHONE VIEW, DESKTOP VIEW, for a screen reader), the same three choices
 * as the phone's SETTINGS, with their sentences as each key's EXPLAIN words. At every width, not `hidden sm:block`: a phone
 * on the desktop view needs it most. The one that is on is filled (a shape, not only a colour) and `aria-current`; none
 * is marked while the page is made on the server, which cannot see this browser's cookie.
 *
 * Plain links through `/m/switch`, which saves the choice and sends the reader on: PHONE VIEW to the phone's HOME (the
 * desktop addresses other than `/`, `/account` and `/media` stay desktop pages), the other two back to this page.
 */
function LayoutChoiceRow() {
    const on = (0, layout_options_1.useLayoutChoice)();
    const pathname = (0, navigation_1.usePathname)() ?? '/forum';
    const after = (choice) => (choice === 'phone' ? paths_1.PHONE_ROOT : pathname);
    return ((0, jsx_runtime_1.jsx)("section", { className: "mt-2", "data-layout-section": true, children: (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-1 px-2", role: "group", "aria-label": "Layout", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-label", children: "LAYOUT" }), layout_options_1.LAYOUT_OPTIONS.map((option) => {
                    const pressed = on === option.choice;
                    return ((0, jsx_runtime_1.jsxs)("a", { href: (0, layout_choice_1.switchHref)(option.choice, after(option.choice)), className: pressed ? controls_1.PLATE_PRESSED : controls_1.PLATE, "aria-current": pressed ? 'true' : undefined, "aria-label": option.label, "data-layout-choice": option.choice, ...(0, explain_1.explain)(option.words, layout_options_1.LAYOUT_KEPT), children: ["[ ", option.short, " ]"] }, option.choice));
                })] }) }));
}
