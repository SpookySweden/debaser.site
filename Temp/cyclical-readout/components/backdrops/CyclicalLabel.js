'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = CyclicalLabel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const probe_1 = require("../../lib/backdrops/probe");
/** What else stands over the sky on the label's layer, for it to keep clear of. */
const OTHERS = '[data-cyclical-readout], [data-sandbox-strip], [data-omega-inspect]';
/**
 * CYCLICAL OMEGA's hover label (SPEC-starfield-3.md, "the hover label"): with the pointer resting half a second on the bare
 * background over a knot or a black hole, a small line of the site's type beside it names what it is (`KNOT 41 · FRICTION ·
 * 12 GALAXIES ALIGHT`). The sky's thread says the words (`Engine.probe`, `../../lib/backdrops/cyclical/sim.ts`); the hookup asks
 * and clears (`CanvasBackdrop.tsx`, `../../lib/backdrops/probe.ts`). Type only, no box art, gone the moment the pointer moves,
 * never taking a click. In the readout's ink with its black edge, so it reads over any dot. Measured before it is seen, and
 * always whole on the screen (`labelSpot`).
 */
function CyclicalLabel() {
    const probe = (0, react_1.useSyncExternalStore)(probe_1.subscribeToProbe, probe_1.probeNow, () => null);
    const label = (0, react_1.useRef)(null);
    (0, react_1.useLayoutEffect)(() => {
        const element = label.current;
        if (probe === null || element === null)
            return;
        const size = element.getBoundingClientRect();
        const bar = parseFloat(document.documentElement.style.getPropertyValue('--bottom-bar')) || 0;
        const boxes = [];
        for (const other of document.querySelectorAll(OTHERS)) {
            const box = other.getBoundingClientRect();
            if (box.width > 0 && box.height > 0)
                boxes.push({ x0: box.left, y0: box.top, x1: box.right, y1: box.bottom });
        }
        const spot = (0, probe_1.labelSpot)(probe, { w: size.width, h: size.height }, { w: window.innerWidth, floor: window.innerHeight - bar }, boxes);
        element.style.setProperty('--spot-x', `${spot.x}px`);
        element.style.setProperty('--spot-y', `${spot.y}px`);
    }, [probe]);
    if (probe === null)
        return null;
    return ((0, jsx_runtime_1.jsx)("div", { ref: label, className: "cyclical-label z-sky-label text-label max-sm:hidden", "aria-hidden": "true", "data-sandbox-keep": "", "data-cyclical-label": "", children: probe.text }));
}
