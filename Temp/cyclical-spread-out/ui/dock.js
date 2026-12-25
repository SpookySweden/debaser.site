"use strict";
/**
 * THE DOCK (SPEC-dock.md, Luke 2026-12-02: "the buttons along the bottom for room and window and player , rework the ui like this
 * to be modular buttons, rename window to "os" and add a few more like media, forum, account, etc"): the buttons centred along
 * the bottom of the desktop, which ones there are, in what order, and which a person has hidden or ticked on.
 *
 * Fixed + hideable (his answer, "Fixed + hideable"): the core six and MODULES stand in this order; each core button can be
 * hidden, MODULES never (it is the way back to the ticks, so nothing can be lost). The extras ("modulos, to select more")
 * start off and, ticked on in MODULES' ROW part, stand after MODULES in this list's order.
 *
 * Pure and importing nothing, so a check can hold it and `modules.ts` can read the stored ticks through it.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isDockKey = exports.DOCK_SHORT_SCREEN = exports.DOCK = void 0;
exports.parseDockChoices = parseDockChoices;
exports.dockIsOn = dockIsOn;
exports.withDockTick = withDockTick;
exports.dockShown = dockShown;
/** In the order the dock draws them: the core six, MODULES, then the extras. */
exports.DOCK = [
    { key: 'os', label: 'OS', core: true, glyph: '❐', what: 'Shows or puts away the site window, the old way: its pages, FILL and HIDE.' },
    { key: 'room', label: 'ROOM', core: true, glyph: '▣', what: 'Opens your room: the screen, the queue and who is here. Pressed again, it folds away.' },
    { key: 'player', label: 'PLAYER', core: true, glyph: '♪', what: 'Opens the music bar along the foot of the screen. Pressed again, it folds away.' },
    { key: 'media', label: 'MEDIA', core: true, glyph: '▦', what: 'Opens the MEDIA window: search MEDIA and browse big pictures; rest on one to see it move, press it to play.' },
    { key: 'forum', label: 'FORUM', core: true, glyph: '▤', what: 'Opens the FORUM window: the newest posts and your replies, more as you make it bigger.' },
    { key: 'account', label: 'ACCOUNT', core: true, glyph: '⚿', what: 'Opens the ACCOUNT window: your card, notifications and settings, more as you make it bigger.' },
    { key: 'modules', label: 'MODULES', core: true, always: true, glyph: '⊞', what: 'Opens MODULES: which pages are on the top bar, and which buttons are on this dock.' },
    { key: 'comms', label: 'COMMS', core: false, glyph: '✉', what: 'Opens COMMS, your messages.' },
    { key: 'users', label: 'USERS', core: false, glyph: '☻', what: 'Opens USERS, everybody on the site.' },
    { key: 'arcade', label: 'ARCADE', core: false, glyph: '◄►', what: 'Opens the ARCADE window: the games.' },
    { key: 'files', label: 'FILES', core: false, glyph: '▥', what: 'Opens FILES, the catalogue of every file the site holds.' },
    { key: 'leaguebot', label: 'LEAGUEBOT', core: false, glyph: '⚔︎', what: 'Opens LEAGUEBOT: League of Legends stats, scouting and advice.' },
    { key: 'cardbot', label: 'CARDBOT', core: false, glyph: '♠︎', what: 'Opens CARDBOT: your Hearthstone decks, and later a live match tracker.' },
    { key: 'search', label: 'SEARCH', core: false, glyph: '⌕', what: 'Opens the one SEARCH box over the whole site.' },
    { key: 'music', label: 'MUSIC', core: false, glyph: '♫', what: 'Opens MY MUSIC: what you liked and the lists you made.' },
    { key: 'queue', label: 'QUEUE', core: false, glyph: '≡', what: 'Opens the QUEUE window: what plays next.' },
    { key: 'history', label: 'HISTORY', core: false, glyph: '◷', what: 'Opens HISTORY, the log of what you played.' },
    { key: 'desk', label: 'DESK', core: false, glyph: '▭', what: 'Opens YOUR DESK: what is waiting for you.' },
];
/**
 * A short screen (Luke, 2026-12-04, to "On a short screen like a 1366x768 laptop, the always-there dock takes 77 px off every
 * window. How should the dock behave on short screens?": "Tuck away (A)"): under this height the dock tucks into a thin strip on
 * the bottom edge, rises over the windows when pointed at or tabbed into, and takes no room from them. The same height is in
 * globals.css (THE DOCK, short screens) and in the dock's pre-paint script (DockMount.tsx); check-dock holds the three together.
 */
exports.DOCK_SHORT_SCREEN = '(max-height: 800px)';
const isDockKey = (key) => exports.DOCK.some((def) => def.key === key);
exports.isDockKey = isDockKey;
/** Anything stored, read back through one door: unknown keys and non-booleans are dropped, and MODULES can't be turned off. */
function parseDockChoices(stored) {
    const result = {};
    if (typeof stored !== 'object' || stored === null || Array.isArray(stored))
        return result;
    for (const [key, value] of Object.entries(stored)) {
        if (!(0, exports.isDockKey)(key) || typeof value !== 'boolean')
            continue;
        const def = exports.DOCK.find((candidate) => candidate.key === key);
        if (def?.always)
            continue;
        // Only a change from the start is kept, so a button's starting state can change later without touching anybody's choice.
        if (def !== undefined && value !== def.core)
            result[key] = value;
    }
    return result;
}
function dockIsOn(def, choices) {
    return def.always === true || (choices?.[def.key] ?? def.core);
}
function withDockTick(choices, def, on) {
    const next = { ...(choices ?? {}) };
    if (def.always)
        return next;
    if (on === def.core)
        delete next[def.key];
    else
        next[def.key] = on;
    return next;
}
/**
 * What the dock draws, in order: the core buttons left on, MODULES, then the extras ticked on. A folded window (`held`)
 * keeps its button whatever the ticks say: it is the way back (Luke, 2026-12-25; folded-windows.ts).
 */
function dockShown(choices, held) {
    return exports.DOCK.filter((def) => dockIsOn(def, choices) || held?.has(def.key) === true);
}
