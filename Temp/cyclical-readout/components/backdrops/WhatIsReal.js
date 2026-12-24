'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = WhatIsReal;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const real_words_1 = require("../../lib/backdrops/cyclical/real-words");
const controls_1 = require("../../lib/ui/controls");
const explain_1 = require("../../lib/ui/explain");
/**
 * WHAT IS REAL: the card OMEGA's corner opens. Type only, on the player's black field, over the sky and the windows. ESC or its
 * [ CLOSE ] shuts it (ESC is its own, heard before the windows' and SHOW VIEW's), and the keyboard goes back to the key.
 */
function WhatIsReal({ minutes, close, opener }) {
    (0, react_1.useEffect)(() => {
        const escape = (event) => {
            if (event.key !== 'Escape' || event.isComposing)
                return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (!event.repeat)
                close();
        };
        window.addEventListener('keydown', escape, { capture: true });
        const key = opener.current;
        return () => {
            window.removeEventListener('keydown', escape, { capture: true });
            key?.focus({ preventScroll: true });
        };
    }, [close, opener]);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "what-real z-sky-label frame bg-hardware text-title", role: "dialog", "aria-label": "WHAT IS REAL", "data-escape-first": "", "data-sandbox-keep": "", "data-what-real": "", children: [(0, jsx_runtime_1.jsxs)("div", { className: "what-real-head", children: [(0, jsx_runtime_1.jsx)("h2", { className: "font-strong", children: "WHAT IS REAL" }), (0, jsx_runtime_1.jsx)("button", { type: "button", className: `${controls_1.PLATE} [--key-ink:var(--color-sun)]`, onClick: close, "data-what-real-close": "", ...(0, explain_1.explain)('Shuts this card and gives the keyboard back to the key that opened it.', 'ESC does it too'), children: "[ CLOSE ]" })] }), (0, jsx_runtime_1.jsx)("div", { className: "what-real-columns", children: (0, real_words_1.realColumns)(minutes).map((column) => ((0, jsx_runtime_1.jsxs)("section", { "aria-label": column.title, "data-what-real-column": column.title, children: [(0, jsx_runtime_1.jsx)("h3", { className: "font-strong", children: column.title }), (0, jsx_runtime_1.jsx)("ul", { children: column.lines.map((line) => ((0, jsx_runtime_1.jsx)("li", { children: line }, line))) })] }, column.title))) }), (0, jsx_runtime_1.jsx)("p", { "data-what-real-foot": "", children: real_words_1.REAL_FOOT })] }));
}
