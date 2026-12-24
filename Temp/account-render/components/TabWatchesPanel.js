"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = TabWatchesPanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
const tab_watch_lines_1 = require("../lib/watch/tab-watch-lines");
const tab_watches_1 = require("../lib/watch/tab-watches");
/**
 * MEDIA IN ORDINARY TABS on the account's PRIVACY tab (SPEC-up-next.md step 8): whether the DEBASER extension notes them in this
 * browser (switched on only on the extension's own page; switched off there or here), and every line kept, newest first, with
 * CLEAR. ERASE MY HISTORY (above) clears them too. No counts beyond the person's own seconds.
 */
const STEP = 30;
function TabWatchesPanel() {
    const watches = (0, tab_watches_1.useTabWatches)();
    const [shown, setShown] = (0, react_1.useState)(STEP);
    const [fault, setFault] = (0, react_1.useState)(null);
    /** The extension's switch in this browser; null: no extension here (or one too old), undefined: not asked yet. */
    const [here, setHere] = (0, react_1.useState)(undefined);
    const [confirming, setConfirming] = (0, react_1.useState)(false);
    (0, react_1.useEffect)(() => {
        let live = true;
        void (0, tab_watches_1.tabWatchSwitch)().then((on) => live && setHere(on));
        // Whatever the extension still holds is taken first, so the list is whole.
        void (0, tab_watches_1.takeTabWatches)();
        return () => {
            live = false;
        };
    }, []);
    async function turnOff() {
        setFault(null);
        const on = await (0, tab_watches_1.tabWatchSwitch)(true);
        setHere(on);
        if (on !== false)
            setFault('THE EXTENSION DID NOT ANSWER. TURN IT OFF ON ITS OWN SITES PAGE.');
    }
    async function clear() {
        if (!confirming) {
            setConfirming(true);
            return;
        }
        setConfirming(false);
        setFault(null);
        if (!(await (0, tab_watches_1.clearTabWatches)()))
            setFault('COULD NOT CLEAR IT. TRY AGAIN.');
    }
    return ((0, jsx_runtime_1.jsxs)("section", { "aria-labelledby": "tab-watches-title", className: "flex flex-col gap-2", "data-tab-watches-panel": true, children: [(0, jsx_runtime_1.jsx)("h3", { id: "tab-watches-title", className: "title-line text-accent-ink text-title", children: "MEDIA IN ORDINARY TABS" }), (0, jsx_runtime_1.jsx)("p", { className: "text-key text-ink", children: "OFF UNTIL YOU TURN IT ON IN THE DEBASER EXTENSION, IN EACH BROWSER. WHILE IT IS ON, A VIDEO OR SOUND PLAYED 30 SECONDS OR MORE ON YOUTUBE, THE INTERNET ARCHIVE, VIMEO, BANDCAMP, TWITCH, SOUNDCLOUD OR PEERTUBE IN ANY TAB IS KEPT HERE 90 DAYS: ITS ADDRESS, TITLE, HOW LONG YOU PLAYED IT AND ITS LENGTH. ONLY YOU CAN SEE IT. IT SHAPES WHAT IS SUGGESTED TO YOU." }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-2", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-key text-ink", "data-tab-watch-here": here === undefined ? 'asking' : here === null ? 'none' : here ? 'on' : 'off', children: here === undefined ? 'IN THIS BROWSER: ASKING...' : here === null ? 'IN THIS BROWSER: NO DEBASER EXTENSION THAT DOES THIS.' : here ? 'IN THIS BROWSER: ON.' : 'IN THIS BROWSER: OFF.' }), here === true ? ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void turnOff(), className: controls_1.PLATE, "data-tab-watch-off": true, ...(0, explain_1.explain)('Stops the extension noting what plays in this browser\'s tabs.', 'What is kept stays until you CLEAR it. Turning it on again is a press on the extension\'s own SITES page.'), children: "[ TURN IT OFF IN THIS BROWSER ]" })) : null] }), fault !== null ? ((0, jsx_runtime_1.jsx)("p", { role: "alert", className: "w-fit bg-bubble-pale px-1 text-label text-ink-bar", children: fault })) : null, watches === null ? ((0, jsx_runtime_1.jsx)("p", { role: "status", className: "text-key text-ink-quiet", children: "READING..." })) : watches.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "text-key text-ink-quiet", children: "NOTHING KEPT." })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void clear(), onBlur: () => setConfirming(false), className: `${controls_1.PLATE} w-fit`, "data-tab-watches-clear": true, ...(0, explain_1.explain)(confirming ? 'Deletes every line below now.' : 'Asks first, then deletes every line below.', 'Press again to confirm; clicking anywhere else cancels.', explain_1.NOTE.undo), children: confirming ? '[ YES, CLEAR IT ]' : '[ CLEAR ]' }), (0, jsx_runtime_1.jsx)("ul", { "aria-label": "Media played in your tabs, newest first", className: "flex flex-col", children: watches.slice(0, shown).map((watch) => ((0, jsx_runtime_1.jsxs)("li", { className: "rule-pixel flex flex-wrap items-center gap-x-2 py-1 text-key text-ink", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-ink-quiet", children: `${tab_watch_lines_1.TAB_SITE_NAMES[watch.site]} · ${(0, tab_watch_lines_1.playedWords)(watch)} · ${watch.lastAt.slice(0, 10)}` }), (0, jsx_runtime_1.jsx)("span", { className: "min-w-0 flex-1 wrap-anywhere", children: watch.title || watch.address })] }, watch.address))) }), watches.length > shown ? ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setShown((now) => now + STEP), className: `${controls_1.PLATE} w-fit`, ...(0, explain_1.explain)('Shows 30 more lines.', 'The list starts with the most recent only.'), children: "[ SHOW MORE ]" })) : null] }))] }));
}
