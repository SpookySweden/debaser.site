'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateNotice;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const store_1 = require("../../lib/animate/store");
/** One line of feedback along the foot. A fault is a Rose chip; it stays until the next thing happens. */
function AnimateNotice() {
    const notice = (0, store_1.useStudio)((state) => state.notice);
    // It takes no room of its own: it sits over the sheet, a moment at a time.
    (0, react_1.useEffect)(() => {
        if (notice === null || notice.fault)
            return undefined;
        const timer = setTimeout(() => store_1.useStudio.setState({ notice: null }), 2500);
        return () => clearTimeout(timer);
    }, [notice]);
    return ((0, jsx_runtime_1.jsx)("p", { role: "status", "data-animate-notice": true, className: "pointer-events-none absolute bottom-20 left-1/2 z-20 -translate-x-1/2 text-title", children: notice !== null && (0, jsx_runtime_1.jsx)("span", { className: notice.fault ? 'bg-bubble-pale px-2 py-1 text-ink-bar' : 'bg-ink px-2 py-1 text-paper', children: notice.text }) }));
}
