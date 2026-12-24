'use client';
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.lineUnderName = exports.useShowing = void 0;
exports.default = ShowView;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const show_view_1 = require("../../lib/backdrops/show-view");
const probe_1 = require("../../lib/backdrops/probe");
const site_hidden_1 = require("../../lib/ui/site-hidden");
const useShowing = () => (0, react_1.useSyncExternalStore)(show_view_1.subscribeToShow, show_view_1.showingNow, show_view_1.showingOnServer);
exports.useShowing = useShowing;
/** An act's line without its own name in front: the name stands over it already. */
const lineUnderName = (act) => (act.line.startsWith(`${act.name}: `) ? act.line.slice(act.name.length + 2) : act.line);
exports.lineUnderName = lineUnderName;
/**
 * SHOW VIEW's own half (`../../lib/backdrops/show-view.ts`): its key, ESC, the mark on <html> the stylesheet puts the page away
 * by, and the large words. Nothing of the page is moved or closed, only unseen, so it all comes back as it was. ESC while it is up
 * is its own, heard before any window's (they are out of sight, and one would shut unseen). The keyboard goes back to what had it.
 */
function ShowView({ act }) {
    const showing = (0, exports.useShowing)();
    const had = (0, react_1.useRef)(null);
    // S, as V is heard: with nothing held, on the bare page or one of the corner's own keys, and only if nobody else wanted it.
    (0, react_1.useEffect)(() => {
        const key = (event) => {
            if (event.key.toLowerCase() !== show_view_1.SHOW_KEY || event.repeat || event.ctrlKey || event.metaKey || event.altKey)
                return;
            if (event.target !== document.body && !(event.target instanceof Element && event.target.matches('[data-omega-show-key], [data-omega-real-key], [data-seen-in]')))
                return;
            window.setTimeout(() => {
                if (!event.defaultPrevented)
                    (0, show_view_1.setShowing)(!(0, show_view_1.showingNow)());
            }, 0);
        };
        window.addEventListener('keydown', key);
        return () => {
            window.removeEventListener('keydown', key);
            (0, show_view_1.setShowing)(false);
        };
    }, []);
    (0, react_1.useEffect)(() => {
        if (!showing)
            return;
        const root = document.documentElement;
        const active = document.activeElement;
        had.current = active instanceof HTMLElement && active !== document.body ? active : null;
        root.setAttribute('data-omega-show', 'on');
        // (The sky is all there is to see: it draws on, whatever FILL WINDOW says.)
        root.setAttribute('data-site-hidden', 'on');
        (0, probe_1.setProbe)(null);
        const escape = (event) => {
            if (event.key !== 'Escape' || event.isComposing)
                return;
            // (WHAT IS REAL's card shuts first.)
            if (document.querySelector('[data-what-real]') !== null)
                return;
            event.preventDefault();
            event.stopImmediatePropagation();
            if (!event.repeat)
                (0, show_view_1.setShowing)(false);
        };
        window.addEventListener('keydown', escape, { capture: true });
        return () => {
            window.removeEventListener('keydown', escape, { capture: true });
            root.removeAttribute('data-omega-show');
            if (!(0, site_hidden_1.siteHidden)() && !root.hasAttribute('data-sandbox'))
                root.removeAttribute('data-site-hidden');
            // After the page is in sight again, or the focus would be refused.
            const back = had.current;
            if (back?.isConnected === true && document.activeElement !== back)
                back.focus({ preventScroll: true });
        };
    }, [showing]);
    if (!showing || act === null)
        return null;
    return ((0, jsx_runtime_1.jsxs)("div", { className: "omega-show z-sky-label bg-hardware", "data-sandbox-keep": "", "data-omega-show-words": "", children: [(0, jsx_runtime_1.jsx)("div", { className: "omega-show-name font-strong", "data-omega-show-name": "", children: act.name }), (0, jsx_runtime_1.jsx)("div", { className: "omega-show-line", "data-omega-show-line": "", children: (0, exports.lineUnderName)(act) })] }));
}
