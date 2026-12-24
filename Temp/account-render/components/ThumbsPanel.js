"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = ThumbsPanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
const up_next_thumbs_1 = require("../lib/watch/up-next-thumbs");
/**
 * UP NEXT's thumbs on the account's PRIVACY tab (SPEC-up-next.md "Thumbs"): everything thumbed up or down, newest
 * first, each with TAKE BACK. ERASE MY HISTORY (the HISTORY part above) clears them all. No counts.
 */
/** How many lines the list shows at first, and adds each [ SHOW MORE ]. */
const STEP = 30;
function ThumbsPanel() {
    const thumbs = (0, up_next_thumbs_1.useThumbs)();
    const [shown, setShown] = (0, react_1.useState)(STEP);
    const [fault, setFault] = (0, react_1.useState)(null);
    async function takeBack(thumb) {
        setFault(null);
        if (!(await (0, up_next_thumbs_1.setThumb)(thumb, null)))
            setFault('COULD NOT TAKE IT BACK. TRY AGAIN.');
    }
    return ((0, jsx_runtime_1.jsxs)("section", { "aria-labelledby": "thumbs-title", className: "flex flex-col gap-2", "data-thumbs-panel": true, children: [(0, jsx_runtime_1.jsx)("h3", { id: "thumbs-title", className: "title-line text-accent-ink text-title", children: "UP NEXT THUMBS" }), (0, jsx_runtime_1.jsx)("p", { className: "text-key text-ink", children: "WHAT YOU THUMBED UP OR DOWN ON UP NEXT, KEPT UNTIL YOU TAKE IT BACK. ONLY YOU CAN SEE IT. A THUMBED-DOWN THING IS NEVER OFFERED AGAIN." }), fault !== null ? ((0, jsx_runtime_1.jsx)("p", { role: "alert", className: "w-fit bg-bubble-pale px-1 text-label text-ink-bar", children: fault })) : null, thumbs === null ? ((0, jsx_runtime_1.jsx)("p", { role: "status", className: "text-key text-ink-quiet", children: "READING..." })) : thumbs.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "text-key text-ink-quiet", children: "NO THUMBS." })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("ul", { "aria-label": "Your thumbs, newest first", className: "flex flex-col", children: thumbs.slice(0, shown).map((thumb) => ((0, jsx_runtime_1.jsxs)("li", { className: "rule-pixel flex flex-wrap items-center gap-x-2 py-1 text-key text-ink", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-ink-quiet", children: `${thumb.up ? 'UP' : 'DOWN'} · ${thumb.format.toUpperCase()} · ${thumb.ratedAt.slice(0, 10)}` }), (0, jsx_runtime_1.jsx)("span", { className: "min-w-0 flex-1 wrap-anywhere", children: [thumb.title || thumb.ref, thumb.maker].filter(Boolean).join(' · ') }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void takeBack(thumb), "aria-label": `Take back: ${thumb.title || thumb.ref}`, className: controls_1.PLATE, ...(0, explain_1.explain)('Takes this thumb back: no opinion again.', 'A thumbed-down thing can then be offered.', explain_1.NOTE.undo), children: "[ TAKE BACK ]" })] }, thumb.ref))) }), thumbs.length > shown ? ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setShown((now) => now + STEP), className: `${controls_1.PLATE} w-fit`, ...(0, explain_1.explain)('Shows 30 more of your thumbs.', 'The list starts with the most recent only.'), children: "[ SHOW MORE ]" })) : null] }))] }));
}
