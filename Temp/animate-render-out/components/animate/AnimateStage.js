'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = AnimateStage;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const engine_1 = require("../../lib/animate/engine");
const pointer_1 = require("../../lib/animate/pointer");
const store_1 = require("../../lib/animate/store");
const LAYER = 'absolute inset-0 h-full w-full';
/** The sheet: the four canvases (see `engine.ts`), and nothing React re-renders while the pen moves. */
function AnimateStage() {
    const root = (0, react_1.useRef)(null);
    const below = (0, react_1.useRef)(null);
    const live = (0, react_1.useRef)(null);
    const above = (0, react_1.useRef)(null);
    const ui = (0, react_1.useRef)(null);
    const badge = (0, react_1.useRef)(null);
    const smartOn = (0, store_1.useStudio)((state) => state.smartOn);
    const big = (0, store_1.useStudio)((state) => state.settings.bigBadge);
    (0, react_1.useEffect)(() => {
        const engine = (0, engine_1.getEngine)();
        engine.onHoverMove = (screen) => {
            if (badge.current === null)
                return;
            // Beside the pen. With no pen over the sheet it waits in the corner, still saying so.
            badge.current.style.transform = screen === null ? 'translate(8px, 8px)' : `translate(${screen.x + 18}px, ${screen.y + 18}px)`;
        };
        return () => {
            engine.onHoverMove = null;
        };
    }, []);
    (0, react_1.useEffect)(() => {
        if (root.current === null || below.current === null || live.current === null || above.current === null || ui.current === null)
            return undefined;
        const engine = (0, engine_1.getEngine)();
        engine.attach({ root: root.current, below: below.current, live: live.current, above: above.current, ui: ui.current });
        const detachPen = (0, pointer_1.attachPen)(root.current, engine);
        return () => {
            detachPen();
            engine.detach();
        };
    }, []);
    return ((0, jsx_runtime_1.jsxs)("div", { ref: root, role: "application", "aria-label": "Drawing sheet", "data-no-cat": true, "data-animate-stage": true, className: "relative min-h-[12rem] min-w-0 flex-1 touch-none overflow-hidden bg-chrome-dark", children: [(0, jsx_runtime_1.jsx)("canvas", { ref: below, "data-animate": "below", className: LAYER }), (0, jsx_runtime_1.jsx)("canvas", { ref: live, "data-animate": "live", className: `${LAYER} pointer-events-none` }), (0, jsx_runtime_1.jsx)("canvas", { ref: above, "data-animate": "above", className: `${LAYER} pointer-events-none` }), (0, jsx_runtime_1.jsx)("canvas", { ref: ui, "data-animate": "ui", className: `${LAYER} pointer-events-none` }), !smartOn && ((0, jsx_runtime_1.jsx)("div", { ref: badge, "data-animate-badge": true, className: `pointer-events-none absolute left-0 top-0 bg-bubble-pale px-1.5 py-0.5 text-ink-bar ${big ? 'text-title' : 'text-key'}`, children: "SMART OFF" }))] }));
}
