"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VANITY_HREF = exports.LIBRARY_HREF = exports.MUSIC_HREF = exports.subscribeToMusicWindow = exports.musicWindowState = void 0;
exports.openMusic = openMusic;
exports.closeMusic = closeMusic;
exports.showMusicScreen = showMusicScreen;
exports.toggleMusic = toggleMusic;
exports.musicAddressSpentByClose = musicAddressSpentByClose;
exports.musicRequested = musicRequested;
exports.musicScreenRequested = musicScreenRequested;
exports.musicScreenForHref = musicScreenForHref;
const window_slot_1 = require("../ui/window-slot");
const folded_windows_1 = require("../ui/folded-windows");
/**
 * Shut, on the reader's own music. One shared object, so React can compare it by identity.
 *
 * `mine` rather than `archive` since 2026-10-24: the archive screen moved to the catalogue page
 * (`/files?kind=audio`, SPEC-media-catalogue.md, decisions 2 and 3), and this window is the reader's
 * own shelf. `archive` stays in the type so the screen tab can still be named and linked.
 */
const SHUT = { open: false, screen: 'mine' };
const slot = (0, window_slot_1.createWindowSlot)(SHUT);
/** The window as it is now, for `useSyncExternalStore`. */
exports.musicWindowState = slot.state;
/** Draws from the window: the listener fires when it opens or closes. */
exports.subscribeToMusicWindow = slot.subscribe;
/**
 * The archive's address: the catalogue page's audio tab, where the shelf's folders, rows and
 * `[ INJECT ]` keys live now. Every link that meant "show me this file" - a post's `♪ MP3` plate, a
 * track's tag badge, a track anchor - still points here and still lands on the shelf.
 */
exports.MUSIC_HREF = '/files?kind=audio';
/** The reader's own music, as its own address: a link somebody can be sent, and a screen that survives a reload. */
exports.LIBRARY_HREF = '/forum?music=mine';
/** The VANITY screen (SPEC-vanity.md): the site's MP3s by artist, album and song, and picks. */
exports.VANITY_HREF = '/forum?music=vanity';
/**
 * Opens the window, on one screen or the other.
 *
 * The screen is a parameter rather than a separate opener because they are the same window: a reader
 * switching between them should not see the frame close and reopen, which is what two openers would give
 * them. Defaulting to the archive keeps every existing caller - the MUSIC shelf, a post's plate, a tag
 * badge - working unchanged.
 */
function openMusic(screen = 'mine') {
    (0, folded_windows_1.unfoldWindow)('music');
    slot.set({ open: true, screen });
}
function closeMusic() {
    if (slot.state().open)
        slot.set(SHUT);
}
/** Switches screens while the window stays open. */
function showMusicScreen(screen) {
    if (slot.state().open && slot.state().screen !== screen)
        slot.set({ open: true, screen });
}
/**
 * A press on a window's own key: opening when shut, closing when open.
 *
 * The side panel's keys are *switches* - they sit on the screen their window is drawn over, so a
 * reader who has finished with one presses the same key again rather than hunting for the window's
 * `[ X CLOSE ]`. This is that answer, and these are the only doors that answer this way.
 *
 * What it deliberately is not is the behaviour of a *link* into the archive. A tag badge, the Start
 * menu's MUSIC shelf and a post's `♪ MP3` plate are addresses a reader follows from somewhere else -
 * possibly from a screen with no key of its own - and a link that closed the window when it was
 * already open would be a link that sometimes does nothing visible. Those keep `openMusic`, which
 * only ever opens. The distinction is the same one the arcade keeps between its own key and its
 * invitations, and `Temp/check-flows.cjs` holds both to it.
 *
 * The screen is a parameter for the same reason `openMusic` takes one: the side panel's key opens the
 * reader's *own* music rather than the archive (`SIDE_MUSIC.href` is `LIBRARY_HREF`), and a switch that
 * ignored which screen it was asked for would be a key that disagreed with its own href. The archive is
 * the default so that the arcade's symmetric path and anything that merely wants "the music window"
 * keep the meaning they had before there were two screens.
 *
 * An already-open window is *switched* rather than left alone: pressing a key that names a screen must
 * land on that screen, or the key would do nothing visible to a reader already looking at the other
 * one - the same fault the links avoid by never closing.
 */
function toggleMusic(screen = 'mine') {
    if (!slot.state().open) {
        openMusic(screen);
        return;
    }
    // Folded away, a press brings it back, on the screen it names.
    if ((0, folded_windows_1.unfoldWindow)('music')) {
        showMusicScreen(screen);
        return;
    }
    // Open already: a press on the key of the screen that is *showing* shuts the window (the switch
    // behaviour), and a press naming the other screen moves to it rather than closing, because the
    // reader asked for somewhere, not for nothing.
    if (slot.state().screen === screen)
        closeMusic();
    else
        showMusicScreen(screen);
}
/**
 * Whether the address still needs spending when the window closes.
 *
 * The board plate opens the archive without touching the URL, so a press that closes it has nothing
 * to clear. The side panel's key opens it by *following the address* (`/forum?music=1`), so once the
 * window is shut that address is a lie - and worse, it is one the effect below would read again the
 * next time anything re-ran it. Clearing it is what keeps the same key working twice.
 */
function musicAddressSpentByClose(search) {
    return musicRequested(search);
}
/** Whether an address asks for the archive. A query about anything else opens nothing. */
function musicRequested(search) {
    return new URLSearchParams(search).get('music') !== null;
}
/**
 * Which screen an address asks for.
 *
 * `?music=1` is the archive, which is every link that existed before there were two screens - so it has
 * to keep meaning the archive rather than becoming ambiguous. `?music=mine` is the reader's own music.
 * Anything else (`?music=0`, `?music=yes`) is still a request, because the presence of the parameter is
 * what opens the window; it simply names no screen, so the archive is what shows.
 */
function musicScreenRequested(search) {
    // `?music=vanity` opens VANITY. Every other value opens the reader's own music: the archive is a page
    // (`MUSIC_HREF`), and a link written before that (`?music=1`) should open the window rather than a
    // screen that is not here.
    return new URLSearchParams(search).get('music') === 'vanity' ? 'vanity' : 'mine';
}
/**
 * Which screen a link into the window names.
 *
 * `musicScreenRequested` answers the same question for the *browser's* address, which has no scheme or
 * host; this answers it for the hrefs this module exports (`/forum?music=mine`), so a component holding
 * one of those can ask what it points at instead of repeating the literal. That is what keeps a key's
 * behaviour and its href from drifting apart - the bug this pair exists to end, where `SIDE_MUSIC` said
 * `LIBRARY_HREF` while the panel's press still opened the archive.
 *
 * The whole href is handed to `musicScreenRequested` rather than the query alone, because
 * `new URLSearchParams` reads the query off a full url happily - there is no need for a second parse.
 */
function musicScreenForHref(href) {
    const queryAt = href.indexOf('?');
    return musicScreenRequested(queryAt === -1 ? '' : href.slice(queryAt));
}
