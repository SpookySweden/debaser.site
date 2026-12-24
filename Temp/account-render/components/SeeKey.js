"use strict";
'use client';
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = SeeKey;
exports.SeeLine = SeeLine;
exports.SeeKeysIn = SeeKeysIn;
const jsx_runtime_1 = require("react/jsx-runtime");
const link_1 = __importDefault(require("next/link"));
const react_1 = require("react");
const address_1 = require("../lib/seeing/address");
const ask_1 = require("../lib/seeing/ask");
const controls_1 = require("../lib/ui/controls");
const modules_1 = require("../lib/ui/modules");
const modules_slot_1 = require("../lib/ui/modules-slot");
const explain_1 = require("../lib/ui/explain");
/**
 * `[ SEE ]` beside an outside link (SPEC-seeing-machine.md, idea viii): opens it in BROWSER. Drawn only for somebody whose bar has
 * BROWSER on it; the link itself is unchanged. The address travels after the `#`, and this press is what opens it there.
 */
function SeeKey({ href, small = false, look = controls_1.PLATE }) {
    const choices = (0, react_1.useSyncExternalStore)(modules_slot_1.subscribeToModules, modules_slot_1.modulesState, modules_slot_1.serverModules);
    const browser = modules_1.MODULES.find((module) => module.key === 'browser');
    if (browser === undefined || !(0, modules_1.moduleIsOn)(browser, choices))
        return null;
    const read = (0, address_1.readAddress)(href);
    if (!read.ok || !/^https?:/.test(read.address))
        return null;
    return ((0, jsx_runtime_1.jsx)(link_1.default, { href: (0, address_1.browserHref)(read.address), onClick: () => (0, ask_1.askToSee)(read.address), prefetch: false, "aria-label": `See ${read.address} in BROWSER`, title: "Open it in BROWSER", className: `${look} ${small ? 'align-baseline' : ''}`, "data-see-key": true, ...(0, explain_1.explain)('Opens this outside link in BROWSER, the house\'s own browser, instead of leaving the site.', 'To look at a link without a new tab: BROWSER can read it, change how it looks with a lens, keep a copy or share it into a room.'), children: "[ SEE ]" }));
}
/** In the site's search: words that are an address (with a dot, no spaces) get a key to see it in BROWSER, for whoever has it on their bar. */
function SeeLine({ words, onLeave }) {
    const choices = (0, react_1.useSyncExternalStore)(modules_slot_1.subscribeToModules, modules_slot_1.modulesState, modules_slot_1.serverModules);
    const browser = modules_1.MODULES.find((module) => module.key === 'browser');
    const typed = words.trim();
    if (browser === undefined || !(0, modules_1.moduleIsOn)(browser, choices) || /\s/.test(typed) || !typed.includes('.'))
        return null;
    const read = (0, address_1.readAddress)(typed);
    if (!read.ok || !/^https?:/.test(read.address))
        return null;
    return ((0, jsx_runtime_1.jsxs)("p", { className: "flex min-w-0 flex-wrap items-baseline gap-2 p-1 text-label text-ink", "data-see-line": true, children: [(0, jsx_runtime_1.jsx)(link_1.default, { href: (0, address_1.browserHref)(read.address), onClick: () => {
                    (0, ask_1.askToSee)(read.address);
                    onLeave();
                }, prefetch: false, className: controls_1.PLATE, ...(0, explain_1.explain)('Opens the address you typed in BROWSER and closes the search.', 'Typing an address into the site\'s search is the quick way to look at a page without going to BROWSER first.'), children: "[ SEE IT IN BROWSER ]" }), (0, jsx_runtime_1.jsx)("span", { className: "min-w-0 wrap-anywhere", children: read.address }), (0, address_1.oddPort)(read.address) ? (0, jsx_runtime_1.jsx)("span", { className: "text-ink-quiet", children: address_1.ODD_PORT_SAID }) : null] }));
}
const ADDRESS = /https?:\/\/[^\s<>"']{4,300}/gi;
/** What is the sentence's and not the address's: a full stop, and a bracket the address did not open. */
function trimmed(address) {
    let text = address.replace(/[.,;:!?]+$/, '');
    while (text.endsWith(')') && (text.match(/\)/g) ?? []).length > (text.match(/\(/g) ?? []).length)
        text = text.slice(0, -1).replace(/[.,;:!?]+$/, '');
    return text;
}
/** The SEE keys for the addresses written in somebody's words, a few at most. */
function SeeKeysIn({ text }) {
    const found = [...new Set((text.match(ADDRESS) ?? []).map(trimmed))].slice(0, 3);
    return found.map((each) => (0, jsx_runtime_1.jsx)(SeeKey, { href: each, small: true }, each));
}
