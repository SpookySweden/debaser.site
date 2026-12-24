"use strict";
/**
 * FOR YOU's history (SPEC-recommender.md; Luke's OK 2026-11-13). Pure types, shared by the browser's history store, the
 * engine and the checks.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SKIP_SECONDS = exports.KEEP_DAYS = exports.MAX_WORDS = exports.MAX_MAKER = exports.MAX_TITLE = exports.MAX_REF = exports.ACTION_RANK = exports.PRESSED_ACTIONS = exports.HISTORY_KINDS = void 0;
exports.actionAfter = actionAfter;
exports.makerRef = makerRef;
/** `maker`: a channel or creator by name, the row SHOW LESS FROM THIS CHANNEL writes (Luke, 2026-11-14). */
exports.HISTORY_KINDS = ['media', 'song', 'book', 'thread', 'room', 'letter', 'lore', 'person', 'maker'];
/** The actions a person presses on the feedback key: the newest press wins, and nothing they merely do replaces it. */
exports.PRESSED_ACTIONS = ['more', 'less', 'not_for_me'];
/** How the weaker actions rank; a higher one replaces a lower one. */
exports.ACTION_RANK = { opened: 1, played: 2, read: 2, skipped: 3, finished: 4, more: 9, less: 9, not_for_me: 9 };
/** What the row becomes when `next` is noted on a row that says `before` (the database's `history_note` does the same). */
function actionAfter(before, next) {
    if (before === null || exports.PRESSED_ACTIONS.includes(next))
        return next;
    if (exports.PRESSED_ACTIONS.includes(before))
        return before;
    return exports.ACTION_RANK[next] > exports.ACTION_RANK[before] ? next : before;
}
exports.MAX_REF = 300;
exports.MAX_TITLE = 200;
exports.MAX_MAKER = 100;
exports.MAX_WORDS = 12;
/** Rows are kept this long after they were last touched (the hourly MEDIA fetch deletes older ones). */
exports.KEEP_DAYS = 90;
/** A video closed or replaced within this long of PLAY was skipped. */
exports.SKIP_SECONDS = 30;
/** The row SHOW LESS FROM THIS CHANNEL keeps: one per channel name, whatever the letters' case. */
function makerRef(maker) {
    return maker.replace(/\s+/g, ' ').trim().toLowerCase().slice(0, exports.MAX_REF);
}
