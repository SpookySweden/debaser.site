"use strict";
/**
 * The arcade: two games, and the invitations that put two accounts into one of them.
 *
 * Storage agnostic like the board, the profiles and the feed: the mock repository in this folder
 * works on one browser today and the Supabase one drops in behind the same interface. What is
 * played is decided here and nowhere else - a game is an id, and every screen reads the same
 * catalogue (./catalogue.ts) rather than inventing its own list.
 *
 * The line between a game and artwork, since this site draws nothing in code: a board of nine
 * plates, a court, a paddle and a ball are chrome - the same raised grey rectangles, borders and
 * navy fills every other control on the site is made of, moved by rules. Nothing here depicts a
 * character or an illustration, and nothing ever should: a picture of a person is a hand-drawn
 * file, shown through `<Image />` (see ProfileAvatar's own placeholder path).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.INVITE_WINDOW_MS = exports.GAME_IDS = void 0;
exports.isGameId = isGameId;
exports.GAME_IDS = ['tic-tac-toe', 'paddle-duel'];
function isGameId(value) {
    return typeof value === 'string' && exports.GAME_IDS.includes(value);
}
/** How long an unanswered invitation is good for, on the screen and in the rules. */
exports.INVITE_WINDOW_MS = 10 * 60 * 1000;
