"use strict";
/**
 * Settings that follow the account (SPEC-forum-v3.md, F1B and F2A): the small meeting point between each setting's own
 * code and the account sync (`./account-settings.ts`). Kept free of imports on purpose: the theme, cursor and background
 * slots load it, and they are read while `layout.tsx` is drawn on the server, so nothing here may pull in the database.
 *
 * Each setting still lives where it always did, as one key in this browser's storage. A setting's own code tells this bus
 * when the reader changed it (`noteSettingChanged`), and listens for the account's choices having been written into the
 * browser's storage (`subscribeToAccountSettings`), when it reads its key again.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SYNCED_NAMES = exports.SYNCED_KEYS = void 0;
exports.noteSettingChanged = noteSettingChanged;
exports.onSettingChanged = onSettingChanged;
exports.announceAccountSettings = announceAccountSettings;
exports.subscribeToAccountSettings = subscribeToAccountSettings;
exports.noteReadMarkSaved = noteReadMarkSaved;
exports.onReadMarkSaved = onReadMarkSaved;
/** Which of the browser's keys follow the account, by the short name they are saved under in `user_settings.settings`. */
exports.SYNCED_KEYS = {
    // The look (R1201-34, 2026-12-01; Luke: "default them for all users", "The look only", "Everyone once"): the theme, the
    // CONSTITUTION and the background are saved under new names (`theme3`, `constitution2`, `backdrop3`; they were `theme`,
    // `constitution` and `backdrop`), so an account's old choices are left as they lie, unread, and everyone starts on the new
    // look once. No row is changed or removed.
    // The known limit, accepted by the coordinator (2026-12-01): a tab left open from before this change still knows only the
    // old names. If it saves any synced setting, the account's row loses the three new names, so at most once a person, one
    // fresh browser signing in later shows the starting look instead of their new choice. No old look ever comes back.
    theme3: 'debaser.site.theme.v3',
    cursor: 'debaser.site.cursor.v2',
    backdrop3: 'debaser.site.backdrop.v3',
    // CONSTITUTION, what the surfaces are made of (SPEC-constitution.md; `../ui/constitution-slot.ts`).
    constitution2: 'debaser.site.constitution.v2',
    forumPlace: 'debaser.forum.board.v1',
    forumSort: 'debaser.forum.sort',
    wirePaused: 'debaser.forum.wire-paused.v1',
    // HIDE MADE's old switch (removed, R1130-62): still carried so an account's saved value loads and saves untouched; nothing reads it.
    hideMade: 'debaser.forum.hide-made.v1',
    mediaFolds: 'debaser.media.filter-folds.v1',
    mediaView: 'debaser.media.view.v1',
    // MEDIA's DENSITY, one stop per theme (Luke, 2026-12-16; `../web/media-density-store.ts`).
    mediaDensity: 'debaser.media.density.v1',
    playerBar: 'debaser.audio.bar.v1',
    // FIRSTVISIT: the desktop tour seen or skipped (`../ui/first-visit-tour.ts`), so a second computer doesn't tour again. `tour2`,
    // not the first day's `tour`, so an account's mark from before no longer counts (Luke, 2026-11-20: everyone once more).
    tour2: 'debaser.tour.v2',
    // Where a reader stopped in the comic, `<chapter>/<page>` (SPEC-comic.md, CONTINUE).
    comicPlace: 'debaser.site.comic.place',
    // The DESK's AUTO POP-UP switch, `0` off (Luke, 2026-11-21; `../desk/desk-window.ts`).
    deskAuto: 'debaser.desk.auto.v1',
    // `[ KEYS IN THE PICTURE ]`, `1` on and `0` off (ROOMBARS, Luke 2026-11-21; `../watch/keys-in-picture.ts`).
    keysInPicture: 'debaser.room.keys-in-picture.v1',
    // `[ EXPLAIN ]`, the explanation box on every key, `1` on and `0` off (Luke, 2026-11-27; `../ui/explain-mode.ts`).
    explain: 'debaser.site.explain.v1',
    // UP NEXT's AUTOPLAY, `0` off (Luke, 2026-11-30; `../watch/use-up-next-auto.ts`).
    upNextAutoplay: 'debaser.upnext.autoplay.v1',
    // ON PROFILES: THEIR LOOK / MY LOOK, `mine` or THEIR LOOK (Luke, 2026-12-05; `../profile/borrowed-look.ts`).
    profileLook: 'debaser.profile.look.v1',
    // PLAY PROFILE SONGS WHEN I VISIT, `off` or on (Luke, 2026-12-05: "Owner off, visitor on"; `../profile/use-profile-autoplay.ts`).
    profileAutoplay: 'debaser.profile.autoplay.v1',
    // APPLY THEME TO BACKDROPS, `off` or on (Luke, 2026-12-12, ONE LOOK; `../backdrops/theme-pref.ts`).
    backdropTheme: 'debaser.backdrop.apply-theme.v1',
    // VISITOR / OPERATOR, only once somebody chose one (SPEC-visitor-operator.md, Luke 2026-12-05; `../ui/visitor-mode.ts`).
    mode: 'debaser.site.mode.v1',
    // VISITOR's one-time offer of the full desktop, once it has been shown: kept so it is once on every computer.
    modeOffer: 'debaser.site.mode-offer.v1',
};
exports.SYNCED_NAMES = Object.keys(exports.SYNCED_KEYS);
const changeListeners = new Set();
const appliedListeners = new Set();
const markListeners = new Set();
/** A setting's own code, after the reader changed it and it is in this browser's storage. */
function noteSettingChanged(name) {
    for (const listener of changeListeners)
        listener(name);
}
/** The account sync hears of every change here. */
function onSettingChanged(listener) {
    changeListeners.add(listener);
    return () => void changeListeners.delete(listener);
}
/** The account sync, once the account's choices are written into this browser's storage. */
function announceAccountSettings() {
    for (const listener of appliedListeners)
        listener();
}
/** A setting's own code: read your key again, the account's choice is in it now. */
function subscribeToAccountSettings(listener) {
    appliedListeners.add(listener);
    return () => void appliedListeners.delete(listener);
}
/** The board's read marks (`../forum/read-state.ts`), after a post was opened: the account saves them in a batch. */
function noteReadMarkSaved() {
    for (const listener of markListeners)
        listener();
}
function onReadMarkSaved(listener) {
    markListeners.add(listener);
    return () => void markListeners.delete(listener);
}
