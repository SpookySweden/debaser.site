"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeToArcadeWindow = exports.arcadeWindowState = exports.ARCADE_DEFAULT_GAME = void 0;
exports.openArcade = openArcade;
exports.closeArcade = closeArcade;
exports.arcadeHref = arcadeHref;
exports.toggleArcade = toggleArcade;
exports.arcadeAddressSpentByClose = arcadeAddressSpentByClose;
exports.arcadeFocusFromSearch = arcadeFocusFromSearch;
const window_slot_1 = require("../ui/window-slot");
const types_1 = require("./types");
const folded_windows_1 = require("../ui/folded-windows");
/**
 * The arcade as a window: which one is open, and what it was opened to do.
 *
 * A desktop has one arcade, and it is not a page. Opening it from the board, from an account's name
 * or from the bell has to leave the reader where they were reading, so the thing being opened is a
 * window over the page - and what is being opened is this: one small store, the way the profile
 * cache is one small store (`lib/profile/profile-cache.ts`), with the window itself drawn once in
 * `layout.tsx` (./components/ArcadeWindow.tsx).
 *
 * The address is the other way in, and it is deliberately three different questions:
 *
 *   /forum?arcade=1                             the floor - the side panel's own key, and the
 *                                               Start menu row
 *   /forum?invite=<inviteId>                    one invitation, to accept or decline there (the bell)
 *   /forum?challenge=<userId>&game=<gameId>     one account, asked for a game (a post's plate)
 *
 * `?game` is read through `isGameId`, so a hand-written link cannot ask for a game the arcade does
 * not have; anything else falls back to the catalogue's first. Nothing is pushed or replaced in the
 * address when a plate opens the window: the URL is a way *in*, and a link that still says what it
 * meant is honest.
 */
/** The game a challenge starts on: the catalogue's first, so a third game can lead the list. */
exports.ARCADE_DEFAULT_GAME = types_1.GAME_IDS[0];
/** Shut, on the floor. One shared object, so React can compare it by identity. */
const CLOSED = { open: false, focus: { kind: 'floor' } };
const slot = (0, window_slot_1.createWindowSlot)(CLOSED);
/** The window as it is now, for `useSyncExternalStore`. */
exports.arcadeWindowState = slot.state;
/** Draws from the window: the listener fires when it opens, changes purpose or closes. */
exports.subscribeToArcadeWindow = slot.subscribe;
/** Opens the arcade, on the floor unless it was opened to do something. */
function openArcade(focus = { kind: 'floor' }) {
    (0, folded_windows_1.unfoldWindow)('arcade');
    slot.set({ open: true, focus });
}
function closeArcade() {
    if ((0, exports.arcadeWindowState)().open)
        slot.set(CLOSED);
}
/** The link to a window, so nav rows, legend links and the bell all spell it the same way. */
function arcadeHref(focus) {
    switch (focus.kind) {
        case 'invite':
            return `/forum?invite=${encodeURIComponent(focus.inviteId)}`;
        case 'challenge':
            return `/forum?challenge=${encodeURIComponent(focus.opponentId)}&game=${focus.game}`;
        default:
            return '/forum?arcade=1';
    }
}
/**
 * A press on the arcade's own key: opening it when shut, closing it when open.
 *
 * The side panel's key is a *switch* - it sits on the screen the arcade is drawn over, so a reader who
 * has finished with it presses the same key again rather than hunting for the window's `[ X CLOSE ]`.
 * This is that answer, and this is the only door that answers this way.
 *
 * Two things it is deliberately not.
 *
 * It is not the behaviour of an *invitation* or a *challenge*. Those arrive as addresses from
 * somewhere else - the bell, a post's plate - and they carry a `focus` saying what the arcade was
 * opened to do (see `ArcadeFocus`). A toggle has no focus to offer: a second press would either
 * re-open the floor over the game in progress, or do nothing visible. So a focused open stays a
 * focused open, and only ever opens.
 *
 * It is not a toggle *to* the floor either. `toggleArcade` opens on the floor when shut, which is
 * what the key means, and closes whatever is open when open - a challenge on screen and a press on
 * the key is a reader leaving the arcade, not a reader asking for a different game.
 */
function toggleArcade() {
    // Folded away, a press brings it back to the game it held rather than shutting it.
    if ((0, exports.arcadeWindowState)().open && (0, folded_windows_1.unfoldWindow)('arcade'))
        return;
    if ((0, exports.arcadeWindowState)().open)
        closeArcade();
    else
        openArcade();
}
/**
 * Whether the address still needs spending when the arcade closes.
 *
 * The key opens the arcade by *following* an address (`/forum?arcade=1`), and an invitation or a
 * challenge does the same (`?invite=`, `?challenge=&game=`). Once the window is shut that address is
 * a lie, and worse, it is one the effect in ./components/ArcadeWindow.tsx would read again the next
 * time it ran - reopening the thing the reader just closed. All three shapes are recognised here, so
 * clearing the address is one question rather than three.
 */
function arcadeAddressSpentByClose(search) {
    return arcadeFocusFromSearch(search) !== null;
}
/** What an address asks for, or null for an address that says nothing about the arcade. */
function arcadeFocusFromSearch(search) {
    const params = new URLSearchParams(search);
    const inviteId = params.get('invite');
    if (inviteId !== null && inviteId.length > 0)
        return { kind: 'invite', inviteId };
    const opponentId = params.get('challenge');
    if (opponentId !== null && opponentId.length > 0) {
        const game = params.get('game');
        return { kind: 'challenge', opponentId, game: (0, types_1.isGameId)(game) ? game : exports.ARCADE_DEFAULT_GAME };
    }
    return params.get('arcade') === null ? null : { kind: 'floor' };
}
