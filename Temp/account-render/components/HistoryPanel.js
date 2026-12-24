"use strict";
'use client';
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = HistoryPanel;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const history_1 = require("../lib/recommender/history");
const plays_1 = require("../lib/history/plays");
const client_1 = require("../lib/history/visits/client");
const tab_watches_1 = require("../lib/watch/tab-watches");
const up_next_thumbs_1 = require("../lib/watch/up-next-thumbs");
const controls_1 = require("../lib/ui/controls");
const explain_1 = require("../lib/ui/explain");
/**
 * FOR YOU's history controls (SPEC-recommender.md, Luke 2026-11-13), on the account's PRIVACY tab and behind FOR YOU's
 * `[ HISTORY ]` key: PAUSE or RESUME, ERASE (two presses), and the list of exactly what is kept, newest first. No counts.
 */
const KIND_WORD = {
    media: 'MEDIA',
    song: 'SONG',
    book: 'BOOK',
    thread: 'BOARD',
    room: 'ROOM',
    letter: 'LETTER',
    lore: 'LORE',
    person: 'PERSON',
    maker: 'CHANNEL',
};
const ACTION_WORD = {
    opened: 'OPENED',
    played: 'PLAYED',
    read: 'READ',
    finished: 'FINISHED',
    not_for_me: 'NOT FOR ME',
    skipped: 'SKIPPED',
    more: 'MORE LIKE THIS',
    less: 'SHOW LESS',
};
/** How many rows the list shows at first, and adds each [ SHOW MORE ]. */
const STEP = 30;
function HistoryPanel() {
    const [rows, setRows] = (0, react_1.useState)(null);
    const [paused, setPausedState] = (0, react_1.useState)(false);
    const [browser, setBrowser] = (0, react_1.useState)(true);
    const [confirming, setConfirming] = (0, react_1.useState)(false);
    const [shown, setShown] = (0, react_1.useState)(STEP);
    const [fault, setFault] = (0, react_1.useState)(null);
    const load = (0, react_1.useCallback)(async () => {
        const [read, isPaused, browserOn] = await Promise.all([(0, history_1.readHistory)(3000), (0, history_1.readPaused)(), (0, history_1.readBrowserSuggests)()]);
        setRows(read);
        setPausedState(isPaused);
        setBrowser(browserOn);
    }, []);
    (0, react_1.useEffect)(() => {
        let live = true;
        const reload = () => {
            void load().then(() => live || undefined);
        };
        reload();
        const stop = (0, history_1.subscribeHistory)(reload);
        return () => {
            live = false;
            stop();
        };
    }, [load]);
    const flipPause = async () => {
        setFault(null);
        if (!(await (0, history_1.setPaused)(!paused)))
            setFault('COULD NOT CHANGE IT. TRY AGAIN.');
    };
    const flipBrowser = async () => {
        setFault(null);
        if (!(await (0, history_1.setBrowserSuggests)(!browser)))
            setFault('COULD NOT CHANGE IT. TRY AGAIN.');
    };
    const erase = async () => {
        if (!confirming) {
            setConfirming(true);
            return;
        }
        setConfirming(false);
        setFault(null);
        // The HISTORY window's log goes too (SPEC-history.md: PRIVACY's ERASE removes both), UP NEXT's thumbs, and media played in tabs.
        const [kept, plays, thumbs, tabs, brought] = await Promise.all([(0, history_1.eraseHistory)(), (0, plays_1.erasePlays)(), (0, up_next_thumbs_1.eraseThumbs)(), (0, tab_watches_1.clearTabWatches)(), (0, client_1.eraseVisits)(null)]);
        if (!kept || !plays || !thumbs || !tabs || !brought)
            setFault('COULD NOT ERASE IT. TRY AGAIN.');
    };
    return ((0, jsx_runtime_1.jsxs)("section", { "aria-labelledby": "history-title", className: "flex flex-col gap-2", "data-history-panel": true, children: [(0, jsx_runtime_1.jsx)("h3", { id: "history-title", className: "title-line text-accent-ink text-title", children: "HISTORY" }), (0, jsx_runtime_1.jsx)("p", { className: "text-key text-ink", children: "WHAT YOU OPEN, PLAY AND READ HERE, KEPT 90 DAYS. ONLY YOU CAN SEE IT. FOR YOU PICKS FROM IT. PAUSE AND ERASE ALSO COVER THE HISTORY WINDOW'S LOG. ERASE ALSO CLEARS YOUR UP NEXT THUMBS, THE MEDIA PLAYED IN YOUR TABS, AND EVERYTHING YOU BROUGHT IN FROM YOUTUBE (YOUR WATCH LATER LINES TOO). THE SITES YOU SET ASIDE STAY SET ASIDE." }), (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-1", children: [(0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void flipPause(), "aria-pressed": paused, className: paused ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-history-pause": true, ...(0, explain_1.explain)(paused ? 'Starts keeping your history again.' : 'Stops keeping what you open, play and read until you resume.', 'What is kept stays. It pauses the HISTORY window\'s log too.'), children: paused ? 'PAUSED: [ RESUME HISTORY ]' : '[ PAUSE HISTORY ]' }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void erase(), onBlur: () => setConfirming(false), className: controls_1.PLATE, "data-history-erase": true, ...(0, explain_1.explain)(confirming ? 'Erases all your history now, with the HISTORY window\'s log, your UP NEXT thumbs and the media played in your tabs.' : 'Asks first, then erases all your history, the HISTORY window\'s log, your UP NEXT thumbs and the media played in your tabs.', 'Press again to confirm; clicking anywhere else cancels.', explain_1.NOTE.undo), children: confirming ? '[ YES, ERASE IT ]' : '[ ERASE MY HISTORY ]' }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void flipBrowser(), "aria-pressed": browser, className: browser ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-history-browser": true, ...(0, explain_1.explain)(browser ? 'Stops BROWSER\'s video and music pages feeding your suggestions.' : 'Lets BROWSER\'s video and music pages feed your suggestions again.', 'Only pages from video and music sites are ever used.', explain_1.NOTE.undo), children: browser ? '[ BROWSER FEEDS SUGGESTIONS: ON ]' : '[ BROWSER FEEDS SUGGESTIONS: OFF ]' })] }), (0, jsx_runtime_1.jsx)("p", { className: "text-key text-ink", children: "YOUR PLAYS, THUMBS AND SONG LIKES SHAPE WHAT IS SUGGESTED TO YOU. SO DO THE VIDEO AND MUSIC PAGES IN YOUR BROWSER HISTORY (YOUTUBE, THE INTERNET ARCHIVE, VIMEO, BANDCAMP, TWITCH, SOUNDCLOUD, PEERTUBE) WHILE THAT SWITCH IS ON. OTHER PAGES ARE NEVER USED." }), paused ? (0, jsx_runtime_1.jsx)("p", { className: "text-key text-ink-quiet", children: "NOTHING NEW IS KEPT WHILE IT IS PAUSED." }) : null, fault !== null ? ((0, jsx_runtime_1.jsx)("p", { role: "alert", className: "w-fit bg-bubble-pale px-1 text-label text-ink-bar", children: fault })) : null, rows === null ? ((0, jsx_runtime_1.jsx)("p", { role: "status", className: "text-key text-ink-quiet", children: "READING..." })) : rows.length === 0 ? ((0, jsx_runtime_1.jsx)("p", { className: "text-key text-ink-quiet", children: "NOTHING KEPT." })) : ((0, jsx_runtime_1.jsxs)(jsx_runtime_1.Fragment, { children: [(0, jsx_runtime_1.jsx)("ul", { "aria-label": "What is kept, newest first", className: "flex flex-col", children: rows.slice(0, shown).map((row) => ((0, jsx_runtime_1.jsxs)("li", { className: "rule-pixel flex flex-wrap items-center gap-x-2 py-1 text-key text-ink", children: [(0, jsx_runtime_1.jsx)("span", { className: "text-ink-quiet", children: `${KIND_WORD[row.kind]} · ${ACTION_WORD[row.action]} · ${row.lastAt.slice(0, 10)}` }), (0, jsx_runtime_1.jsx)("span", { className: "min-w-0 flex-1 wrap-anywhere", children: row.title || row.ref }), (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => void (0, history_1.forgetOne)(row.kind, row.ref), "aria-label": `Forget ${row.title || row.ref}`, className: controls_1.PLATE, ...(0, explain_1.explain)('Takes this one thing out of your history.', 'So FOR YOU stops picking from it.', explain_1.NOTE.undo), children: "[ FORGET ]" })] }, `${row.kind}:${row.ref}`))) }), rows.length > shown ? ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => setShown((now) => now + STEP), className: `${controls_1.PLATE} w-fit`, ...(0, explain_1.explain)('Shows 30 more lines of your history.', 'The list starts with the most recent only.'), children: "[ SHOW MORE ]" })) : null] }))] }));
}
