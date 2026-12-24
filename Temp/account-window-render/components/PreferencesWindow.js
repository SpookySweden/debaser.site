'use client';
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ThemeList = ThemeList;
exports.ConstitutionChoice = ConstitutionChoice;
exports.BackdropChoice = BackdropChoice;
exports.default = PreferencesWindow;
const jsx_runtime_1 = require("react/jsx-runtime");
const navigation_1 = require("next/navigation");
const react_1 = require("react");
const clear_main_keys_1 = require("../lib/ui/clear-main-keys");
const controls_1 = require("../lib/ui/controls");
const outside_pictures_1 = require("../lib/watch/outside-pictures");
const cursor_slot_1 = require("../lib/ui/cursor-slot");
const preferences_window_1 = require("../lib/ui/preferences-window");
const theme_slot_1 = require("../lib/ui/theme-slot");
const window_layout_1 = require("../lib/ui/window-layout");
const explain_1 = require("../lib/ui/explain");
const explain_mode_1 = require("../lib/ui/explain-mode");
const borrowed_look_1 = require("../lib/profile/borrowed-look");
const use_profile_autoplay_1 = require("../lib/profile/use-profile-autoplay");
const foot_hide_1 = require("../lib/ui/foot-hide");
const keys_in_picture_1 = require("../lib/watch/keys-in-picture");
const AuthProvider_1 = require("./AuthProvider");
const visitor_mode_store_1 = require("../lib/ui/visitor-mode-store");
/** The window's name on the page (`data-dock-window`); the layout store knows it as `PREFERENCES_LAYOUT`. */
const PREFERENCES_ID = 'preferences';
const registry_1 = require("../lib/backdrops/registry");
const store_1 = require("../lib/backdrops/store");
const theme_pref_1 = require("../lib/backdrops/theme-pref");
const backdrop_slot_1 = require("../lib/ui/backdrop-slot");
const backdrop_rows_1 = require("../lib/ui/backdrop-rows");
const constitution_slot_1 = require("../lib/ui/constitution-slot");
const ConstitutionPreview_1 = __importDefault(require("./ConstitutionPreview"));
const CompanionPreferences_1 = __importDefault(require("./CompanionPreferences"));
const NotificationSwitches_1 = __importDefault(require("./NotificationSwitches"));
const DockWindow_1 = __importDefault(require("./DockWindow"));
const LayoutChoiceRow_1 = __importDefault(require("./phone/LayoutChoiceRow"));
/** The lamp on a theme's row: filled with the field it would give you, inked with that theme's prose. */
function ThemeSwatch({ theme }) {
    return ((0, jsx_runtime_1.jsx)("span", { "aria-hidden": "true", className: "inline-block h-4 w-4 shrink-0 rounded-none border border-ink-plate", style: { backgroundColor: theme.tokens.paper, borderColor: theme.tokens.ink }, children: (0, jsx_runtime_1.jsx)("span", { className: "block h-1/2 w-full", style: { backgroundColor: theme.tokens.ena } }) }));
}
/**
 * One theme's row: a key that switches to it, filled while it is the one on.
 *
 * A `button` with `aria-pressed` rather than a radio group, because the whole row is the control on
 * this site - a 13px radio beside a label would be the only native input on the page that is not a
 * field, and it would not take the site's press. The filled pill is what says which one is on, as it
 * does for every tab and switch, so the `[ ON ]` / `[ ]` mark went (SPEC-efficiency.md, 2026-10-23);
 * the theme's note is the row's hover tip.
 */
function ThemeRow({ theme, active, label = theme.label, note = theme.note, option = false, }) {
    return ((0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => (0, theme_slot_1.setTheme)(theme.id), "aria-pressed": active, title: note, ...(0, explain_1.explain)(`Switches the whole site to the ${label} colours: ${note.toLowerCase()}`, option
            ? 'One of the ways this theme comes. The filled row is the one you have on. Saved to your account, so your other computers change too.'
            : 'Changes every window, word and key at once, so you can see the page you are on in it straight away. The filled row is the one you have on. Saved to your account, so your other computers change too.'), className: `flex cursor-pointer items-center gap-2 px-2 py-1 text-left text-label max-sm:min-h-tap max-sm:px-3 max-sm:text-sm ${option ? 'ml-6 w-[calc(100%-1.5rem)]' : 'w-full'} ${active
            ? 'key key-fill [--key-fill:var(--color-ink)] text-paper'
            : 'key'}`, children: [(0, jsx_runtime_1.jsx)(ThemeSwatch, { theme: theme }), (0, jsx_runtime_1.jsxs)("span", { className: "min-w-0 flex-1 truncate", children: ["[ ", label, " ]", theme.experimental === true ? ' :: EXPERIMENTAL' : ''] })] }));
}
/**
 * The THEME list: one row per template. A template with options (SHERBET) is one row that picks its
 * first option, and while any of its options is on they are listed under it, the one on filled.
 */
function ThemeList({ id }) {
    const current = theme_slot_1.THEMES.find((theme) => theme.id === id);
    const rows = [];
    const seen = new Set();
    for (const theme of theme_slot_1.THEMES) {
        const family = theme.family;
        if (family === undefined) {
            rows.push((0, jsx_runtime_1.jsx)(ThemeRow, { theme: theme, active: theme.id === id }, theme.id));
            continue;
        }
        if (seen.has(family))
            continue;
        seen.add(family);
        const options = theme_slot_1.THEMES.filter((option) => option.family === family);
        const on = current?.family === family;
        rows.push((0, jsx_runtime_1.jsx)(ThemeRow, { theme: on && current !== undefined ? current : theme, active: on, label: family.label, note: family.note }, family.label));
        if (on) {
            for (const option of options) {
                rows.push((0, jsx_runtime_1.jsx)(ThemeRow, { theme: option, active: option.id === id, option: true }, option.id));
            }
        }
    }
    return (0, jsx_runtime_1.jsx)(jsx_runtime_1.Fragment, { children: rows });
}
/** One cursor's row: the theme row's key, without a swatch (the cursor itself is the preview). */
function CursorRow({ cursor, active }) {
    return ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => (0, cursor_slot_1.setCursor)(cursor.id), "aria-pressed": active, title: cursor.note, ...(0, explain_1.explain)(`Changes your mouse pointer to the ${cursor.label} one: ${cursor.note.toLowerCase()}.`, 'Pick the pointer you can see best against the windows. Only you see it. Saved to your account.'), className: `flex w-full cursor-pointer items-center gap-2 px-2 py-1 text-left text-label ${active
            ? 'key key-fill [--key-fill:var(--color-ink)] text-paper'
            : 'key'}`, children: (0, jsx_runtime_1.jsxs)("span", { className: "min-w-0 flex-1 truncate", children: ["[ ", cursor.label, " ]"] }) }));
}
/**
 * Preferences: the settings a reader keeps for themselves, in a window beside the board.
 *
 * It is a `DockWindow` rather than a `PopoutWindow`, and that is the site's own rule rather than a
 * preference: the pop-ups are *dialogues* - the composer, the pickers - and they take the screen,
 * while a setting a reader changes is something they do while still looking at the page they are
 * changing. Docking it means the board stays behind it and a theme can be judged against the thing it
 * is for, which is also why there is no live preview pane: the preview is the page.
 *
 * The window is drawn once in `layout.tsx` and its state is a module-level slot
 * (`../lib/ui/preferences-window.ts`), so opening it does not re-render the board underneath - the
 * same arrangement the arcade and the archive keep.
 */
/** What each OUTSIDE PICTURES choice does, for its explanation. */
const OUTSIDE_WORDS = {
    ask: 'Covers each outside picture until you press SHOW on it. The setting you start with.',
    always: 'Loads every outside picture as soon as it comes up in a queue, without asking.',
    never: 'Never loads outside pictures: they stay covered and there is no SHOW key.',
};
/**
 * `[ EXPLAIN ]` (Luke, 2026-11-27, "A: a switch, off"): the explanation box on every key, at the top of PREFERENCES so it is found
 * first. Off by default; saved to the account (`../lib/ui/explain-mode.ts`).
 */
function ExplainChoice() {
    const on = (0, explain_mode_1.useExplainMode)();
    return ((0, jsx_runtime_1.jsxs)("section", { children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: "EXPLAIN" }) }), (0, jsx_runtime_1.jsx)("p", { className: "p-2", children: (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": on, onClick: () => (0, explain_mode_1.setExplainMode)(!on), className: on ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-explain-switch": on ? 'on' : 'off', ...(0, explain_1.explain)(on
                        ? 'Turns the explanation boxes off. This box is one of them.'
                        : 'Turns on a box that explains any key you rest the pointer on.', 'With it on, rest the pointer on a key, or reach it with Tab, and a box beside it says what a press does, what it is for, and anything to know first. Esc puts the box away. Saved to your account, so it follows you to your other computers.'), children: "[ EXPLAIN ]" }) })] }));
}
/**
 * APPLY THEME TO BACKDROPS (ONE LOOK, Luke, 2026-12-12: "the themes being on is a separate default setting in preferances above
 * the themes ... when resetting to default dont turn the theme application back on"): the one switch every background's `[ THEME ]`
 * reads and writes. On to begin with; saved to the account (`../lib/backdrops/theme-pref.ts`). No RESET touches it.
 */
function ApplyThemeChoice() {
    const on = (0, react_1.useSyncExternalStore)(theme_pref_1.subscribeToApplyTheme, theme_pref_1.applyThemeToBackdrops, () => true);
    return ((0, jsx_runtime_1.jsx)("p", { className: "p-2 pb-0", "data-preferences-apply-theme": on ? 'on' : 'off', children: (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": on, onClick: () => (0, theme_pref_1.setApplyThemeToBackdrops)(!on), className: on ? controls_1.PLATE_PRESSED : controls_1.PLATE, title: "THE BACKGROUNDS WEAR THE SITE'S THEME: ITS COLOURS, LIGHT AND MOOD. OFF: THEY KEEP THEIR OWN", ...(0, explain_1.explain)(on ? 'Turns off the theme on every background: they keep their own colours, light and mood.' : "Puts the site's theme on every background: its colours, light and mood, following the theme when it changes.", 'One switch for all the backgrounds, the same as the THEME key in each background’s settings. Resetting a background never changes it. Saved to your account, so it follows you to your other computers.'), children: ["[ APPLY THEME TO BACKDROPS: ", on ? 'ON' : 'OFF', " ]"] }) }));
}
/**
 * ON PROFILES: THEIR LOOK / MY LOOK (Luke, 2026-12-05: "The owner's look (Recommended)"): whether a profile with a look of
 * its own shows in it. THEIR LOOK to begin with; saved to the account, a guest's browser keeps its own.
 */
function ProfileLookChoice() {
    const choice = (0, borrowed_look_1.useLookChoice)();
    // PLAY PROFILE SONGS WHEN I VISIT (SPEC-profile-pages.md part 3): on to begin with, guests included; the SONG block has the same key.
    const songsOn = (0, use_profile_autoplay_1.useAutoplayChoice)();
    return ((0, jsx_runtime_1.jsxs)("section", { className: "mt-2", children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: "ON PROFILES" }) }), (0, jsx_runtime_1.jsxs)("p", { className: "flex flex-wrap gap-1 p-2", role: "group", "aria-label": "WHOSE LOOK ON PROFILES", "data-preferences-profile-look": true, children: [(0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": choice === 'theirs', onClick: () => (0, borrowed_look_1.setLookChoice)('theirs'), className: choice === 'theirs' ? controls_1.PLATE_PRESSED : controls_1.PLATE, ...(0, explain_1.explain)('Shows a profile in its owner\'s look: their theme, material and background.', 'Only while the profile is open, and only where the owner saved a look. Your own settings are never changed by it.'), children: "[ THEIR LOOK ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": choice === 'mine', onClick: () => (0, borrowed_look_1.setLookChoice)('mine'), className: choice === 'mine' ? controls_1.PLATE_PRESSED : controls_1.PLATE, ...(0, explain_1.explain)('Shows every profile in your own look.', 'Saved to your account, so it follows you to your other computers.'), children: "[ MY LOOK ]" })] }), (0, jsx_runtime_1.jsx)("p", { className: "px-2 text-label font-bold text-ink", children: "PLAY PROFILE SONGS WHEN I VISIT" }), (0, jsx_runtime_1.jsxs)("p", { className: "flex flex-wrap gap-1 p-2", role: "group", "aria-label": "PLAY PROFILE SONGS WHEN I VISIT", "data-preferences-profile-autoplay": songsOn ? 'on' : 'off', children: [(0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": songsOn, onClick: () => (0, use_profile_autoplay_1.setAutoplayChoice)(true), className: songsOn ? controls_1.PLATE_PRESSED : controls_1.PLATE, ...(0, explain_1.explain)("Lets a profile's song start by itself when you open the profile.", 'Only where the owner allows it too, and never over something you already have on.'), children: "[ ON ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": !songsOn, onClick: () => (0, use_profile_autoplay_1.setAutoplayChoice)(false), className: songsOn ? controls_1.PLATE : controls_1.PLATE_PRESSED, ...(0, explain_1.explain)('Profile songs wait for you to press PLAY.', 'Saved to your account, so it follows you to your other computers.'), children: "[ OFF ]" })] })] }));
}
/**
 * DOCK AND PLAYER BAR: STAYS / HIDES (Luke, 2026-12-22: "make it a setting in preferances too to keep track"): the same switch
 * as the arrow at the end of the dock (`../lib/ui/foot-hide.ts`). Kept in this browser. Under it, a room's
 * `[ KEYS IN THE PICTURE ]`, the same switch as in the player's OPTIONS (`../lib/watch/keys-in-picture.ts`), here so it is found.
 */
function FootChoice() {
    const hides = (0, react_1.useSyncExternalStore)(foot_hide_1.subscribeToFootHide, foot_hide_1.footHides, foot_hide_1.footHidesOnServer);
    const user = (0, AuthProvider_1.useOptionalAuth)()?.user ?? null;
    const keysInPicture = (0, keys_in_picture_1.useKeysInPicture)(user?.id ?? null);
    return ((0, jsx_runtime_1.jsxs)("section", { className: "mt-2 hidden sm:block", children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: "DOCK AND PLAYER BAR" }) }), (0, jsx_runtime_1.jsxs)("p", { className: "flex flex-wrap gap-1 p-2", role: "group", "aria-label": "DOCK AND PLAYER BAR", "data-preferences-foot": hides ? 'hides' : 'stays', children: [(0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": !hides, onClick: () => (0, foot_hide_1.setFootHides)(false), className: hides ? controls_1.PLATE : controls_1.PLATE_PRESSED, ...(0, explain_1.explain)('Keeps the dock and the player bar standing on the bottom edge.', 'The way it always was. The same switch as the arrow at the end of the dock. Kept in this browser.'), children: "[ STAYS ]" }), (0, jsx_runtime_1.jsx)("button", { type: "button", "aria-pressed": hides, onClick: () => (0, foot_hide_1.setFootHides)(true), className: hides ? controls_1.PLATE_PRESSED : controls_1.PLATE, ...(0, explain_1.explain)('Puts the dock and the player bar away until you rest the pointer on the very bottom edge of the screen.', 'They come up over the page after about half a second and go again when the pointer leaves them. Windows use the room. Nothing rises while a video is fullscreen. Tab still reaches their keys. Kept in this browser.'), children: "[ HIDES ]" })] }), (0, jsx_runtime_1.jsx)("p", { className: "px-2 text-label font-bold text-ink", children: "IN A ROOM" }), (0, jsx_runtime_1.jsx)("p", { className: "p-2", children: (0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": keysInPicture, onClick: () => (0, keys_in_picture_1.setKeysInPicture)(!keysInPicture), className: keysInPicture ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-preferences-keys-in-picture": keysInPicture ? 'on' : 'off', ...(0, explain_1.explain)(keysInPicture ? "Takes the playback keys off the foot of a room's picture." : "Puts the playback keys along the foot of a room's picture too.", 'They show while the pointer moves over the picture and go 3 seconds after it stops. The same switch as in the player bar\'s OPTIONS. Saved to your account.'), children: ["[ KEYS IN THE PICTURE: ", keysInPicture ? 'ON' : 'OFF', " ]"] }) })] }));
}
const MODES = [
    { mode: 'visitor', does: 'Shows the simple desktop: COMIC, BOARD, ROOMS and YOU. Everything else is put away, never removed.' },
    { mode: 'operator', does: 'Shows the full desktop: every page, the side panel and the whole row of buttons.' },
];
/** MODE: VISITOR or OPERATOR, under LAYOUT. Signed in, the choice follows the account; signed out, it stays in this browser. */
function ModeChoice() {
    const mode = (0, react_1.useSyncExternalStore)(visitor_mode_store_1.subscribeToMode, visitor_mode_store_1.currentMode, visitor_mode_store_1.serverMode);
    return ((0, jsx_runtime_1.jsx)("section", { className: "mt-2 hidden sm:block", children: (0, jsx_runtime_1.jsxs)("div", { className: "flex flex-wrap items-center gap-1 px-2", role: "group", "aria-label": "MODE", "data-preferences-mode": mode, children: [(0, jsx_runtime_1.jsx)("span", { className: "text-label", children: "MODE" }), MODES.map((option) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": mode === option.mode, onClick: () => (0, visitor_mode_store_1.chooseMode)(option.mode), className: mode === option.mode ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-mode-choice": option.mode, ...(0, explain_1.explain)(option.does, 'Signed in, your choice follows your account to any computer.'), children: ["[ ", option.mode.toUpperCase(), " ]"] }, option.mode)))] }) }));
}
/** ASK (the start), ALWAYS SHOW or NEVER: one of three, the chosen one pressed in. */
function OutsidePicturesChoice() {
    const { mode } = (0, react_1.useSyncExternalStore)(outside_pictures_1.subscribeToOutsidePictures, outside_pictures_1.outsidePicturesState, outside_pictures_1.outsidePicturesServerState);
    return ((0, jsx_runtime_1.jsxs)("section", { className: "mt-2", children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, title: "A picture somebody queued from outside the site is loaded from wherever it lives, and that server sees your browser ask for it", children: (0, jsx_runtime_1.jsx)("span", { children: "OUTSIDE PICTURES" }) }), (0, jsx_runtime_1.jsx)("div", { className: "flex flex-wrap items-center gap-1 p-2", role: "group", "aria-label": "Outside pictures", "data-outside-pictures": mode, children: outside_pictures_1.OUTSIDE_MODES.map((option) => ((0, jsx_runtime_1.jsxs)("button", { type: "button", "aria-pressed": mode === option.value, title: option.tip, onClick: () => (0, outside_pictures_1.setOutsideMode)(option.value), className: mode === option.value ? controls_1.PLATE_PRESSED : controls_1.PLATE, "data-outside-mode": option.value, ...(0, explain_1.explain)(OUTSIDE_WORDS[option.value], 'A picture someone queued from another website is loaded from that website, which then sees your browser asked for it. This decides whether your browser fetches those. Kept in this browser only.'), children: ["[ ", option.label, " ]"] }, option.value))) })] }));
}
/**
 * CONSTITUTION, directly above THEME (SPEC-constitution.md; Luke, 2026-11-30: "New setting in preferences above themes"):
 * what the surfaces are made of, the theme row's key, the chosen one filled. The theme and the background still apply on
 * top of whichever is on. Saved to the account, like the theme.
 *
 * Compact (R1201-09): the eight keys in two columns, read across then down, and ONE preview under them, so THEME shows
 * whole on a 1366 x 768 screen and BACKGROUND too on 1920 x 1080 (eight rows with a preview each pushed THEME under the
 * window's foot). The preview shows the key under the pointer, else the key the keyboard is on, else the one that is on;
 * touch has no pointing, so there it shows the one that is on and changes as you pick.
 */
function ConstitutionChoice() {
    const { id } = (0, react_1.useSyncExternalStore)(constitution_slot_1.subscribeToConstitution, constitution_slot_1.constitutionState, constitution_slot_1.constitutionState);
    // A browser that can't wear one wears ORIGINAL and says why here (step 5); the choice is kept for one that can.
    const fallback = (0, react_1.useSyncExternalStore)(constitution_slot_1.subscribeToConstitutionFallback, constitution_slot_1.constitutionFallback, () => null);
    const [pointed, setPointed] = (0, react_1.useState)(null);
    const [focused, setFocused] = (0, react_1.useState)(null);
    const shown = pointed ?? focused ?? id;
    return ((0, jsx_runtime_1.jsxs)("section", { className: "mt-2", "data-constitution-section": true, children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: "CONSTITUTION" }) }), (0, jsx_runtime_1.jsxs)("div", { className: "p-2", children: [fallback === null ? null : ((0, jsx_runtime_1.jsx)("p", { className: "mb-1 text-label text-ink-quiet", "data-constitution-fallback": fallback, children: fallback === 'contrast'
                            ? "YOUR SYSTEM'S HIGH-CONTRAST COLOURS ARE ON, SO THE SITE SHOWS ORIGINAL. YOUR CHOICE COMES BACK WHEN THEY ARE OFF."
                            : "THIS BROWSER CAN'T MIX THE COLOURS THE MATERIALS ARE MADE OF, SO THE SITE SHOWS ORIGINAL HERE. YOUR CHOICE STAYS SAVED." })), (0, jsx_runtime_1.jsx)("div", { className: "grid grid-cols-2 gap-1", role: "group", "aria-label": "Constitution", "data-constitution-choice": id, children: constitution_slot_1.CONSTITUTIONS.map((constitution) => ((0, jsx_runtime_1.jsx)("button", { type: "button", onClick: () => (0, constitution_slot_1.setConstitution)(constitution.id), onPointerEnter: (event) => {
                                if (event.pointerType !== 'touch')
                                    setPointed(constitution.id);
                            }, onPointerLeave: () => setPointed((now) => (now === constitution.id ? null : now)), onFocus: () => setFocused(constitution.id), onBlur: () => setFocused((now) => (now === constitution.id ? null : now)), "aria-pressed": constitution.id === id, title: constitution.note, "data-constitution-option": constitution.id, ...(0, explain_1.explain)(`Makes the site's surfaces ${constitution.label}: ${constitution.note.toLowerCase()}.`, 'What the windows, bars, menus and keys are made of. The theme still picks the colours and the background still shows behind. The filled key is the one on; the picture under the keys shows the one you point at. Saved to your account.'), className: `flex min-w-0 cursor-pointer items-center px-2 py-0.5 text-left text-label ${controls_1.KEY_FOCUS} max-sm:min-h-tap max-sm:px-3 max-sm:text-sm ${constitution.id === id ? 'key key-fill [--key-fill:var(--color-ink)] text-paper' : 'key'}`, children: (0, jsx_runtime_1.jsxs)("span", { className: "min-w-0 flex-1 truncate", children: ["[ ", constitution.label, " ]"] }) }, constitution.id))) }), fallback === null ? ((0, jsx_runtime_1.jsx)("div", { className: "mt-1 max-sm:hidden", "data-constitution-shown": shown, children: constitution_slot_1.CONSTITUTIONS.map((constitution) => ((0, jsx_runtime_1.jsx)("div", { className: constitution.id === shown ? undefined : 'hidden', children: (0, jsx_runtime_1.jsx)(ConstitutionPreview_1.default, { id: constitution.id, label: constitution.label }) }, constitution.id))) })) : null] })] }));
}
/**
 * AQUARIUM or TILE: one row each, the theme row's key, the reader's OWN one filled. While a profile's look is worn, the row
 * drawn is tagged THEIR LOOK (its space is kept, so no row moves) and still ends the wearing when pressed. Kept in this browser only, like the cursor.
 */
function BackdropChoice() {
    const rows = (0, react_1.useSyncExternalStore)(backdrop_rows_1.subscribe, backdrop_rows_1.backdropRowsSnapshot, backdrop_rows_1.backdropRowsSnapshot);
    const id = rows.saved;
    return ((0, jsx_runtime_1.jsxs)("section", { className: "mt-2", children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: "BACKGROUND" }) }), (0, jsx_runtime_1.jsx)("div", { className: "space-y-1 p-2", role: "group", "aria-label": "Background", "data-backdrop-choice": id, children: backdrop_slot_1.BACKDROPS.map((backdrop) => ((0, jsx_runtime_1.jsxs)("div", { className: "flex items-stretch gap-1", children: [(0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => (0, backdrop_slot_1.setBackdrop)(backdrop.id), "aria-pressed": (0, backdrop_rows_1.backdropRowMarks)(rows, backdrop.id).pressed, title: backdrop.note, "data-backdrop-option": backdrop.id, ...(0, explain_1.explain)(`Puts ${backdrop.label} behind the site window: ${backdrop.note.toLowerCase()}.`, 'Changes only what shows around and behind the window, not the window itself. The filled row is your own; a row tagged THEIR LOOK is the profile\'s you are looking at, and pressing any row makes it yours. Saved to your account.'), className: `flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-2 py-1 text-left text-label max-sm:min-h-tap max-sm:px-3 max-sm:text-sm ${(0, backdrop_rows_1.backdropRowMarks)(rows, backdrop.id).pressed ? 'key key-fill [--key-fill:var(--color-ink)] text-paper' : 'key'}`, children: [(0, jsx_runtime_1.jsxs)("span", { className: "min-w-0 flex-1 truncate", children: ["[ ", backdrop.label, " ]"] }), (0, jsx_runtime_1.jsx)("span", { "data-backdrop-worn-tag": backdrop.id, className: `shrink-0 text-label ${(0, backdrop_rows_1.backdropRowMarks)(rows, backdrop.id).tagged ? '' : 'invisible'}`, children: "THEIR LOOK" })] }), (0, registry_1.backdropDef)(backdrop.id) !== null ? ((0, jsx_runtime_1.jsxs)("button", { type: "button", onClick: () => {
                                (0, backdrop_slot_1.setBackdrop)(backdrop.id);
                                (0, store_1.openBackdropWindow)();
                            }, "aria-haspopup": "dialog", "aria-label": `${backdrop.label} settings`, title: "SETTINGS", "data-backdrop-settings": backdrop.id, ...(0, explain_1.explain)(`Opens the settings window for ${backdrop.label}, and puts ${backdrop.label} on if another background was on.`, 'Each moving background has its own settings for how it looks and moves. Changes show behind the window as you make them.'), className: controls_1.PLATE, children: ["[ ", '⚙︎', " ]"] })) : null] }, backdrop.id))) })] }));
}
function PreferencesWindow() {
    // Subscribed rather than read once, so the filled row moves the moment a theme is pressed.
    const { id } = (0, react_1.useSyncExternalStore)(theme_slot_1.subscribeToTheme, theme_slot_1.themeState, theme_slot_1.themeState);
    const { id: cursorId } = (0, react_1.useSyncExternalStore)(cursor_slot_1.subscribeToCursor, cursor_slot_1.cursorState, cursor_slot_1.cursorState);
    const { open } = (0, react_1.useSyncExternalStore)(preferences_window_1.subscribeToPreferencesWindow, preferences_window_1.preferencesWindowState, preferences_window_1.preferencesWindowState);
    const pathname = (0, navigation_1.usePathname)();
    const layoutIsReady = (0, react_1.useSyncExternalStore)(window_layout_1.subscribeToWindowLayout, window_layout_1.layoutReady, () => false);
    // It stays open across pages (Luke, "4B"), but never on a page's main keys: checked as it opens, on each
    // new page (and again as a late page draws its keys), when the screen is resized and when it is dropped.
    (0, react_1.useEffect)(() => {
        if (!open || !layoutIsReady || !window.matchMedia('(min-width: 640px)').matches)
            return;
        const check = () => (0, clear_main_keys_1.clearMainKeys)(preferences_window_1.PREFERENCES_LAYOUT);
        const timers = [0, 300, 1000, 2500].map((delay) => window.setTimeout(check, delay));
        // After the layout store has taken the drop.
        const onDrop = () => window.setTimeout(check, 0);
        window.addEventListener('resize', check);
        document.addEventListener('pointerup', onDrop);
        return () => {
            timers.forEach((timer) => window.clearTimeout(timer));
            window.removeEventListener('resize', check);
            document.removeEventListener('pointerup', onDrop);
        };
    }, [open, layoutIsReady, pathname]);
    // Drawn only while it is open. The slot is read here rather than by a host above it, so the window
    // is the only thing that re-renders when it opens or closes - the same arrangement `MusicWindow`
    // keeps, and the reason opening a window cannot touch the board.
    if (!open)
        return null;
    return ((0, jsx_runtime_1.jsxs)(DockWindow_1.default, { title: "PREFERENCES", onClose: preferences_window_1.closePreferences, 
        // Empty on purpose: no title-bar tip (DockWindow's fallback is a drag how-to, SPEC-less-text.md).
        status: "", dock: "bottom", id: PREFERENCES_ID, 
        // Taller by default (Luke, 2026-11-17: "make sure the prefereances window that shows the site themes ect is taller by
        // default"): as tall as the room between the top bar and the music bar, so the themes and the backgrounds show without
        // scrolling. A new layout name, so a box saved at the old height doesn't keep it short.
        layoutId: preferences_window_1.PREFERENCES_LAYOUT, tall: true, defaultSize: { w: 384, h: 1000 }, minSize: { w: 280, h: 200 }, children: [(0, jsx_runtime_1.jsx)(ExplainChoice, {}), (0, jsx_runtime_1.jsx)(ConstitutionChoice, {}), (0, jsx_runtime_1.jsxs)("section", { className: "mt-2", "data-theme-section": true, children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: "THEME" }) }), (0, jsx_runtime_1.jsx)(ApplyThemeChoice, {}), (0, jsx_runtime_1.jsx)("div", { className: "space-y-1 p-2", children: (0, jsx_runtime_1.jsx)(ThemeList, { id: id }) })] }), (0, jsx_runtime_1.jsx)(BackdropChoice, {}), (0, jsx_runtime_1.jsx)(ProfileLookChoice, {}), (0, jsx_runtime_1.jsx)(FootChoice, {}), (0, jsx_runtime_1.jsx)(LayoutChoiceRow_1.default, {}), (0, jsx_runtime_1.jsx)(ModeChoice, {}), (0, jsx_runtime_1.jsxs)("section", { className: "mt-2 hidden sm:block", children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: "CURSOR" }) }), (0, jsx_runtime_1.jsx)("div", { className: "space-y-1 p-2", children: cursor_slot_1.CURSORS.map((cursor) => ((0, jsx_runtime_1.jsx)(CursorRow, { cursor: cursor, active: cursor.id === cursorId }, cursor.id))) })] }), (0, jsx_runtime_1.jsx)(CompanionPreferences_1.default, {}), (0, jsx_runtime_1.jsx)(NotificationSwitches_1.default, {}), (0, jsx_runtime_1.jsx)(OutsidePicturesChoice, {}), (0, jsx_runtime_1.jsxs)("section", { className: "mt-2 hidden sm:block", children: [(0, jsx_runtime_1.jsx)("div", { className: controls_1.TITLE_BAR_INACTIVE, children: (0, jsx_runtime_1.jsx)("span", { children: "WINDOWS" }) }), (0, jsx_runtime_1.jsx)("p", { className: "p-2", children: (0, jsx_runtime_1.jsx)("button", { type: "button", onClick: window_layout_1.resetLayout, title: "PUT EVERY WINDOW BACK IN ITS CORNER", className: controls_1.PLATE, ...(0, explain_1.explain)('Puts every window back where it starts: its corner and its size.', 'For when windows have been dragged off somewhere awkward, made too small, or stacked on top of each other. The windows stay open; only where they sit changes.', 'WHERE YOU HAD MOVED THEM IS FORGOTTEN.'), children: "[ RESET LAYOUT ]" }) })] })] }));
}
