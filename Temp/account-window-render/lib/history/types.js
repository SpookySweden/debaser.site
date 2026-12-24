"use strict";
/**
 * HISTORY (SPEC-history.md, Luke 2026-11-17): one line per play, what it was, how it reached you, and when.
 *
 * Metadata only: an address, a title and maker as the site showed them, a hotlinked thumbnail. Never counts, likes,
 * views or ratings. Kept on the account (`user_plays`, owner only) or, for a visitor, in that browser only.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BROWSER_MAX = exports.SESSION_GAP_MS = exports.SAME_ROW_MS = exports.SAME_PLAY_MS = exports.MAX_HREF = exports.MAX_WHERE = exports.MAX_MAKER = exports.MAX_TITLE = exports.MAX_REF = exports.PLAY_HOWS = void 0;
exports.PLAY_HOWS = ['yourself', 'own_queue', 'room', 'letter', 'comment', 'post', 'profile', 'playlist', 'reader', 'not_recorded'];
exports.MAX_REF = 2048;
exports.MAX_TITLE = 200;
exports.MAX_MAKER = 100;
exports.MAX_WHERE = 100;
exports.MAX_HREF = 300;
/** The same thing reached the same way within this long is the same play (a pause and play, a seek, a reload). */
exports.SAME_PLAY_MS = 60000;
/** The same room queue row seen again within this long is the same play (a reload or a return mid-play). */
exports.SAME_ROW_MS = 6 * 60 * 60000;
/** Plays in a row in the same room with less than this between them are one session. */
exports.SESSION_GAP_MS = 30 * 60000;
/** A visitor's browser keeps at most this many lines, the oldest going first. */
exports.BROWSER_MAX = 500;
