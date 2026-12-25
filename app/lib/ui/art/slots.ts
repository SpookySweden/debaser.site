/**
 * The artwork slot registry: every drawing the site asks for, one entry each.
 *
 * A *slot* is a named hole that a hand-drawn file fills. Nothing in this module
 * draws anything - it is a list of what may be drawn, how big the file must be,
 * and what the site shows instead while the file is missing. `npm run art` reads
 * it, checks the files on disk against it, and prints what is still to draw.
 *
 * ## The size rule
 *
 *     natural = shown x k          (k a whole number)
 *
 * `shown` is the box, in CSS pixels, that the component lays out. `k` is the
 * whole-number zoom: draw at `natural`, show at `shown`, and every drawn pixel
 * maps onto a whole number of screen pixels, so the edge lands hard. A file that
 * is not `shown x k` is *wrong*, not merely off - a 40x40 drawing in a 24x24 box
 * resamples and every line goes soft, which is the one thing pixel art cannot do.
 *
 * A slot with more than one box in `shown` (a flag is drawn 18x12 in a byline and
 * 24x16 on a profile) takes its `k` from the *first* box and the others are held
 * to dividing `natural` evenly - 72x48 is 4x18x12 and 3x24x16, both whole.
 *
 * `scales: true` is the documented exception: a slot the layout asks for at many
 * sizes (a profile picture is shown at 20, 28, 56, 80 and 128) is drawn once at
 * one size and the browser resamples with `image-rendering: pixelated`, which
 * stays hard-edged at a fractional ratio - uneven, but never blurred. Such a
 * slot only has to be drawn at least as big as the largest box.
 *
 * ## The two states, and why the fallback is required
 *
 * Every slot names a CSS fallback: what the site draws when the file is absent.
 * That is what makes art additive - the `default` theme grows one file at a time
 * and never shows a hole - and it is also the only honest brief, because it says
 * what the drawing has to *beat*.
 *
 * ## Placeholders
 *
 * `placeholder: true` marks a file that exists at a size deliberately smaller
 * than the drawing's (the nine cursors are plain blocks on their 32x32 canvas). The
 * audit lists those as "waiting" rather than failing, but a placeholder that has
 * grown to the drawing's size is an error - take the flag off.
 *
 * This module deliberately imports nothing, so `npm run art` can compile it on
 * its own in a second. The ink tokens a slot names are validated against
 * `../themes.ts` by the theme check, which owns that list.
 */

/** What sort of thing a slot is - it decides which checks apply and how it is drawn. */
export type ArtSlotKind =
  | 'tile'
  | 'cursor'
  | 'frame'
  | 'bar'
  | 'plate'
  | 'field'
  | 'panel'
  | 'chip'
  | 'mark'
  | 'sprite'
  | 'flag'
  | 'sheet'
  | 'portrait';

/** How a drawing is fitted into its box when the box is not the drawing's size. */
export type ArtFit =
  | 'stretch'
  | 'slice'
  | 'tile'
  | 'contain';

export type ArtSlot = {
  /** Stable name. A theme maps this id to a file path; nothing else may name a slot. */
  readonly id: string;
  /** Human label, printed in the brief and in the audit. */
  readonly label: string;
  readonly kind: ArtSlotKind;
  /** Path from the project root. `{code}` and `{n}` are per-file slots (flags, cursors). */
  readonly path: string;
  /** The boxes the site lays out, in CSS pixels. The first one fixes `k`. */
  readonly shown: readonly (readonly [number, number])[];
  /** The whole-number zoom. `natural = shown[0] x k`. */
  readonly k: number;
  /** 9-slice insets, in drawn pixels, as `[top, right, bottom, left]`. Omitted for one-piece art. */
  readonly margins?: readonly [number, number, number, number];
  readonly fit: ArtFit;
  /** Drawn once, shown at whatever size a caller asks for. Only for pictures. */
  readonly scales?: true;
  /** A file that exists but is deliberately not the drawing yet. */
  readonly placeholder?: true;
  /** CSS custom properties this drawing feeds, if any. */
  readonly css?: readonly string[];
  /** Token the drawing's own ink resolves to, from `<themes.ts>`. Absent for multicolour art. */
  readonly ink?: string;
  /** What the site draws while the file is absent. */
  readonly fallback: string;
  /** One line for the artist: what this drawing is for. */
  readonly brief: string;
};

/**
 * Every slot, in the order the brief prints them: the desktop first, then the
 * things that sit on it, then the controls, then the pictures.
 */
export const ART_SLOTS = [
  /* ---------------------------------------------------------------- the desktop */
  {
    id: 'desktop-tile',
    label: 'DESKTOP TILE',
    kind: 'tile',
    path: 'assets/desktop/desktop-tile.png',
    shown: [[128, 128]],
    k: 1,
    fit: 'tile',
    css: ['--art-desktop-tile'],
    fallback: "the CSS dither `.desktop-tile` lays down (two colours, 4px, no file)",
    brief: 'The desktop behind every window. Repeats seamlessly, so no edge may show.',
  },
  {
    id: 'taskbar-strip',
    label: 'TASKBAR STRIP',
    kind: 'bar',
    path: 'assets/desktop/taskbar-strip.png',
    shown: [[24, 24]],
    k: 2,
    margins: [6, 8, 6, 8],
    fit: 'slice',
    css: ['--art-taskbar'],
    fallback: 'the woven strip `.taskbar` draws with one repeating linear-gradient',
    brief: 'The bar along the bottom of the screen. Stretches the full width.',
  },

  /* ----------------------------------------------------------------- the cursors */
  {
    id: 'cursor-arrow-white',
    label: 'CURSOR: ARROW (WHITE)',
    kind: 'cursor',
    path: 'assets/cursors/arrow-white.png',
    shown: [[32, 32]],
    k: 1,
    fit: 'contain',
    placeholder: true,
    fallback: 'the system cursor (`auto`)',
    brief: 'The pointer itself. Hotspot at 0,0 - the tip is the pixel that clicks. The WHITE set is also what CONTRAST shows on the dark theme.',
  },
  {
    id: 'cursor-pointer-white',
    label: 'CURSOR: HAND (WHITE)',
    kind: 'cursor',
    path: 'assets/cursors/pointer-white.png',
    shown: [[32, 32]],
    k: 1,
    fit: 'contain',
    placeholder: true,
    fallback: 'the system cursor (`pointer`)',
    brief: 'Over anything pressable. Hotspot on the finger tip. The WHITE set is also what CONTRAST shows on the dark theme.',
  },
  {
    id: 'cursor-text-white',
    label: 'CURSOR: I-BEAM (WHITE)',
    kind: 'cursor',
    path: 'assets/cursors/text-white.png',
    shown: [[32, 32]],
    k: 1,
    fit: 'contain',
    placeholder: true,
    fallback: 'the system cursor (`text`)',
    brief: 'Over a text field. Hotspot at the middle of the bar. The WHITE set is also what CONTRAST shows on the dark theme.',
  },
  {
    id: 'cursor-arrow-black',
    label: 'CURSOR: ARROW (BLACK)',
    kind: 'cursor',
    path: 'assets/cursors/arrow-black.png',
    shown: [[32, 32]],
    k: 1,
    fit: 'contain',
    placeholder: true,
    fallback: 'the system cursor (`auto`)',
    brief: 'The pointer itself. Hotspot at 0,0 - the tip is the pixel that clicks. The BLACK set is also what CONTRAST shows on the light theme.',
  },
  {
    id: 'cursor-pointer-black',
    label: 'CURSOR: HAND (BLACK)',
    kind: 'cursor',
    path: 'assets/cursors/pointer-black.png',
    shown: [[32, 32]],
    k: 1,
    fit: 'contain',
    placeholder: true,
    fallback: 'the system cursor (`pointer`)',
    brief: 'Over anything pressable. Hotspot on the finger tip. The BLACK set is also what CONTRAST shows on the light theme.',
  },
  {
    id: 'cursor-text-black',
    label: 'CURSOR: I-BEAM (BLACK)',
    kind: 'cursor',
    path: 'assets/cursors/text-black.png',
    shown: [[32, 32]],
    k: 1,
    fit: 'contain',
    placeholder: true,
    fallback: 'the system cursor (`text`)',
    brief: 'Over a text field. Hotspot at the middle of the bar. The BLACK set is also what CONTRAST shows on the light theme.',
  },
  {
    id: 'cursor-arrow-pink',
    label: 'CURSOR: ARROW (PINK)',
    kind: 'cursor',
    path: 'assets/cursors/arrow-pink.png',
    shown: [[32, 32]],
    k: 1,
    fit: 'contain',
    placeholder: true,
    fallback: 'the system cursor (`auto`)',
    brief: 'The pointer itself. Hotspot at 0,0 - the tip is the pixel that clicks.',
  },
  {
    id: 'cursor-pointer-pink',
    label: 'CURSOR: HAND (PINK)',
    kind: 'cursor',
    path: 'assets/cursors/pointer-pink.png',
    shown: [[32, 32]],
    k: 1,
    fit: 'contain',
    placeholder: true,
    fallback: 'the system cursor (`pointer`)',
    brief: 'Over anything pressable. Hotspot on the finger tip.',
  },
  {
    id: 'cursor-text-pink',
    label: 'CURSOR: I-BEAM (PINK)',
    kind: 'cursor',
    path: 'assets/cursors/text-pink.png',
    shown: [[32, 32]],
    k: 1,
    fit: 'contain',
    placeholder: true,
    fallback: 'the system cursor (`text`)',
    brief: 'Over a text field. Hotspot at the middle of the bar.',
  },
  // The CAT cursor (Luke's drawings, 2026-10-31): drawn by `CatCursor` as an element that follows the
  // pointer rather than handed to the browser, so it can wobble, flash and send up the heart.
  {
    id: 'cursor-cat-rest',
    label: 'CURSOR: CAT (RESTING)',
    kind: 'cursor',
    path: 'assets/cursors/cat-rest.png',
    shown: [[30, 30]],
    k: 1,
    fit: 'contain',
    fallback: 'the WHITE or BLACK arrow, until the page has loaded',
    brief: 'The sitting cat, on the move. Hotspot at the tip of its left ear (5,1).',
  },
  {
    id: 'cursor-cat-paw',
    label: 'CURSOR: CAT (PAW UP)',
    kind: 'cursor',
    path: 'assets/cursors/cat-paw.png',
    shown: [[30, 30]],
    k: 1,
    fit: 'contain',
    fallback: 'the resting cat',
    brief: 'The cat with its paw up, over anything clickable. Same hotspot as the resting cat.',
  },
  {
    id: 'cursor-cat-heart',
    label: 'CURSOR: CAT HEART',
    kind: 'cursor',
    path: 'assets/cursors/cat-heart.png',
    shown: [[8, 8]],
    k: 1,
    fit: 'contain',
    fallback: 'no heart',
    brief: 'The heart that floats up above the cat on a click.',
  },

  /* ----------------------------------------------------------------- the windows */
  {
    id: 'window-frame',
    label: 'WINDOW FRAME',
    kind: 'frame',
    path: 'assets/windows/window-frame.png',
    shown: [[32, 32]],
    k: 2,
    margins: [10, 8, 10, 8],
    fit: 'slice',
    css: ['--art-frame'],
    fallback: 'the notched 2px outline `.frame` draws in the field ink',
    brief: 'The outline every window and panel is made of: a thin line whose corners step in one pixel.',
  },
  {
    id: 'window-frame-inset',
    label: 'INSET FRAME',
    kind: 'frame',
    path: 'assets/windows/window-frame-inset.png',
    shown: [[32, 32]],
    k: 2,
    margins: [10, 8, 10, 8],
    fit: 'slice',
    css: ['--art-frame-inset'],
    fallback: 'the same notched outline `.frame` draws, on a well or a field',
    brief: 'The outline of a well inside a window: a field, a page, a board.',
  },
  {
    id: 'title-bar',
    label: 'TITLE BAR (ACTIVE)',
    kind: 'bar',
    path: 'assets/windows/title-bar.png',
    shown: [[24, 24]],
    k: 2,
    margins: [4, 10, 4, 10],
    fit: 'slice',
    css: ['--art-title-bar'],
    ink: 'ink-bar',
    fallback: 'nothing: the title line is the name set between two rules (`.title-line`)',
    brief: 'The bar a window is dragged by and the bar text sits on. Only the middle stretches.',
  },
  {
    id: 'title-bar-inactive',
    label: 'TITLE BAR (INACTIVE)',
    kind: 'bar',
    path: 'assets/windows/title-bar-inactive.png',
    shown: [[24, 24]],
    k: 2,
    margins: [4, 10, 4, 10],
    fit: 'slice',
    css: ['--art-title-bar-inactive'],
    ink: 'ink-quiet',
    fallback: 'nothing: the inactive title line is the same rule in the field ink',
    brief: 'The same bar on a window nobody is working in. It has to read quieter than the active one.',
  },
  {
    id: 'status-bar',
    label: 'STATUS BAR',
    kind: 'bar',
    path: 'assets/windows/status-bar.png',
    shown: [[22, 22]],
    k: 2,
    margins: [5, 8, 5, 8],
    fit: 'slice',
    css: ['--art-status-bar'],
    ink: 'ink-bar',
    fallback: 'the rule across the foot of the window `STATUS_BAR` draws',
    brief: 'The last row of a window, where the counts and the hints live.',
  },

  /* ---------------------------------------------------------------- the controls */
  {
    id: 'plate',
    label: 'PLATE (RESTING)',
    kind: 'plate',
    path: 'assets/controls/plate.png',
    shown: [[24, 24]],
    k: 2,
    margins: [6, 6, 6, 6],
    fit: 'slice',
    css: ['--art-plate', '--art-plate-rest'],
    fallback: 'the raised bevel `PLATE` writes, over `bg-chrome`',
    brief: 'Every button at rest. The middle is flat - only the four corners are art.',
  },
  {
    id: 'plate-hover',
    label: 'PLATE (HOVER)',
    kind: 'plate',
    path: 'assets/controls/plate-hover.png',
    shown: [[24, 24]],
    k: 2,
    margins: [6, 6, 6, 6],
    fit: 'slice',
    css: ['--art-plate-hover'],
    fallback: '`plate-invert` swapping the two bevel colours',
    brief: 'The same plate with a pointer over it. It must read as the same plate, lit.',
  },
  {
    id: 'plate-pressed',
    label: 'PLATE (PRESSED)',
    kind: 'plate',
    path: 'assets/controls/plate-pressed.png',
    shown: [[24, 24]],
    k: 2,
    margins: [6, 6, 6, 6],
    fit: 'slice',
    css: ['--art-plate-pressed'],
    fallback: '`PLATE_PRESSED`: `BEVEL_IN` over `bg-ena`',
    brief: 'The plate under a finger. The bevel turns inside out; that inversion is the whole press.',
  },
  {
    id: 'plate-disabled',
    label: 'PLATE (DISABLED)',
    kind: 'plate',
    path: 'assets/controls/plate-disabled.png',
    shown: [[24, 24]],
    k: 2,
    margins: [6, 6, 6, 6],
    fit: 'slice',
    css: ['--art-plate-disabled'],
    ink: 'ink-plate',
    fallback: 'the `disabled:` bevel `PLATE` falls back to',
    brief: 'A control that cannot be pressed. It must not look pressable - that is its job.',
  },
  {
    id: 'plate-accent',
    label: 'PLATE (ACCENT)',
    kind: 'plate',
    path: 'assets/controls/plate-accent.png',
    shown: [[24, 24]],
    k: 2,
    margins: [6, 6, 6, 6],
    fit: 'slice',
    css: ['--art-plate-accent'],
    ink: 'ink-bar',
    fallback: '`PLATE_ACCENT` over `bg-ena`',
    brief: 'A verb that reaches out of a window onto the board, so it is findable in a list of plates.',
  },
  {
    id: 'field',
    label: 'TEXT FIELD',
    kind: 'field',
    path: 'assets/controls/field.png',
    shown: [[24, 24]],
    k: 2,
    margins: [8, 8, 8, 8],
    fit: 'slice',
    css: ['--art-field'],
    ink: 'ink',
    fallback: '`FIELD`: `BEVEL_IN` over `bg-paper`',
    brief: 'Where words go in. Sunken, and the writing sits on plain White.',
  },
  {
    id: 'panel',
    label: 'PANEL',
    kind: 'panel',
    path: 'assets/controls/panel.png',
    shown: [[24, 24]],
    k: 2,
    margins: [8, 8, 8, 8],
    fit: 'slice',
    css: ['--art-panel'],
    fallback: '`PANEL`: a raised plinth with a sunken well inside it',
    brief: 'The raised box a group of controls stands on. Two bevels: one out, one in.',
  },
  {
    id: 'chip',
    label: 'SHELF CHIP',
    kind: 'chip',
    path: 'assets/controls/chip.png',
    shown: [[22, 22]],
    k: 2,
    margins: [6, 8, 6, 8],
    fit: 'slice',
    css: ['--art-chip'],
    ink: 'ink-plate',
    fallback: '`SHELF_CHIP`: the flat plate with a hairline border',
    brief: 'One track, one tag, one label on a shelf. Small, flat, and legible at 22px.',
  },
  {
    id: 'title-bar-button',
    label: 'TITLE-BAR BUTTON',
    kind: 'plate',
    path: 'assets/controls/title-bar-button.png',
    shown: [[18, 18]],
    k: 2,
    margins: [4, 4, 4, 4],
    fit: 'slice',
    css: ['--art-title-bar-button'],
    fallback: '`TITLE_BAR_BUTTON`: the 18px bevel plate each bar key wears',
    brief: 'Close, minimise, and the keys beside them. 18px square, so the glyph is the artwork.',
  },
  {
    id: 'sprite-slot',
    label: 'SPRITE SLOT FACE',
    kind: 'plate',
    path: 'assets/controls/sprite-slot.png',
    shown: [[24, 24]],
    k: 2,
    margins: [6, 6, 6, 6],
    fit: 'slice',
    css: ['--art-sprite-slot'],
    fallback: '`SPRITE_SLOT`: the empty dark field a waiting sprite reads against',
    brief: 'The field behind a hand-drawn sprite, and the face of a slot still waiting for one.',
  },

  /* ------------------------------------------------------------------- the marks */
  {
    id: 'mark-signin',
    label: 'SIGN-IN MARK',
    kind: 'mark',
    path: 'assets/icons/google-retro.png',
    shown: [[20, 20]],
    k: 2,
    fit: 'contain',
    css: ['--art-mark-signin'],
    fallback: 'the key reads `[ GOOGLE ]` in letters, no file asked for until the build finds it (`GoogleSignInButton`, `artOnDisk`)',
    brief: 'The Google mark: its own key beside `[ LOG IN ]`. A glyph, not a logo lock-up, at 20px.',
  },
  {
    id: 'mark-lens',
    label: 'BROWSER: LENSES',
    kind: 'mark',
    path: 'assets/icons/lens.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the key reads `[ DYE ▾ ]` in words alone, no file asked for until the build finds it (`SeeingLenses`, `artOnDisk`)',
    brief: "BROWSER's lens key: a magnifying glass. Sits before the lens's name on the key that opens the lens list (Luke, 2026-11-28: \"an expandable pop up menu with a magnifying glass icon\").",
  },
  {
    id: 'mark-thumb-up',
    label: 'UP NEXT: THUMBS UP',
    kind: 'mark',
    path: 'assets/icons/thumb-up.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the key reads `[ UP ]` in words alone, no file asked for until the build finds it (`UpNextCards`, `artOnDisk`)',
    brief: 'UP NEXT’s thumbs up key: a thumb pointing up, before the word UP, under each of the three cards (Luke, 2026-11-28: "each option can be rated thumbs up or thumbs down").',
  },
  {
    id: 'mark-thumb-down',
    label: 'UP NEXT: THUMBS DOWN',
    kind: 'mark',
    path: 'assets/icons/thumb-down.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the key reads `[ DOWN ]` in words alone, no file asked for until the build finds it (`UpNextCards`, `artOnDisk`)',
    brief: 'UP NEXT’s thumbs down key: a thumb pointing down, before the word DOWN, under each of the three cards.',
  },
  {
    id: 'mark-tv',
    label: 'STREAM: TV BOX',
    kind: 'mark',
    path: 'assets/icons/tv.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'the key reads `[ TV ]` (`StreamBarKey` in MusicPlayer); the room key above the player reads ROOM (`WatchWindow`)',
    brief: "A little TV: at the music bar's left while a stream is open, in place of the ♪. It wiggles. Press it to switch the bar back to the music player. Since R1201-33 the same TV is also the room key centred above the player, which opens the room window.",
  },
  {
    id: 'mark-cytube',
    label: 'STREAM: BAND ICON',
    kind: 'mark',
    path: 'assets/icons/cytube.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the glyph `▣` from the font (`ICON_CYTUBE` in app/lib/ui/icons.ts), and the word STREAM',
    brief: 'The STREAM page (watching and listening together): its mark wherever the site lists its pages, and in the page title.',
  },
  {
    id: 'mark-up-wide',
    label: 'STREAM: WIDE UP ARROW',
    kind: 'mark',
    path: 'assets/icons/up-wide.png',
    shown: [[40, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'nothing shows it since R1201-33 (the folded room key is the TV, `mark-tv`)',
    brief: 'A wide, flat up arrow: the stream folded away, in its box above the TV key on the music bar. Press it to bring the stream window back up. Not used since R1201-33 (2026-12-01): the folded room key became the TV.',
  },
  {
    id: 'mark-globe',
    label: 'DOCK: GLOBE',
    kind: 'mark',
    path: 'assets/icons/globe.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'the dock\'s OS button shows its glyph (`dock/Dock.tsx`)',
    brief: 'A little globe: the mark on the dock\'s OS button, which puts the site window away and brings it back (R1201-33, Luke, 2026-12-01: "window being a globe icon"; THE DOCK, 2026-12-02: "rename window to "os"").',
  },
  /* THE MARKS (R1202-12, SPEC-dock.md step 2; art.md, "The window keys' and the dock's pixel-block marks"): until the file
     exists, code builds each from plain blocks on a pixel grid (`app/lib/ui/art/pixel-marks.ts`, `PixelMark.tsx`). */
  {
    id: 'mark-key-close',
    label: 'WINDOW KEY: CLOSE',
    kind: 'mark',
    path: 'assets/marks/key-close.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'a cross built from pixel blocks (`KEY_MARKS.close`, `WindowKey.tsx`)',
    brief: 'The close key at the top right of every window: an X. Sits on a chunky key tile in the theme\'s inks.',
  },
  {
    id: 'mark-key-fold',
    label: 'WINDOW KEY: FOLD',
    kind: 'mark',
    path: 'assets/marks/key-fold.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'a low bar built from pixel blocks (`KEY_MARKS.fold`)',
    brief: 'The fold key: puts a window away to its dock button. A low bar.',
  },
  {
    id: 'mark-key-fill',
    label: 'WINDOW KEY: FILL THE PAGE',
    kind: 'mark',
    path: 'assets/marks/key-fill.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'a framed box built from pixel blocks (`KEY_MARKS.fill`)',
    brief: 'The maximise key: makes a window fill the page. One big frame.',
  },
  {
    id: 'mark-key-restore',
    label: 'WINDOW KEY: BACK TO SIZE',
    kind: 'mark',
    path: 'assets/marks/key-restore.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'two overlapping frames built from pixel blocks (`KEY_MARKS.restore`)',
    brief: 'The restore key of a window filling the page: puts it back to its size. Two overlapping frames.',
  },
  {
    id: 'mark-key-detach',
    label: 'WINDOW KEY: DETACH',
    kind: 'mark',
    path: 'assets/marks/key-detach.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'a diagonal between two corners built from pixel blocks (`KEY_MARKS.detach`)',
    brief: 'The detach key of a window grouped with others: pulls it out of its group.',
  },
  {
    id: 'mark-key-screen',
    label: 'WINDOW KEY: FULLSCREEN',
    kind: 'mark',
    path: 'assets/marks/key-screen.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'four corners pushed out, built from pixel blocks (`KEY_MARKS.screen`)',
    brief: 'The OS window\'s fullscreen key: the whole site fills the screen. Four corners pushed out.',
  },
  {
    id: 'mark-key-unscreen',
    label: 'WINDOW KEY: LEAVE FULLSCREEN',
    kind: 'mark',
    path: 'assets/marks/key-unscreen.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'four corners pulled in, built from pixel blocks (`KEY_MARKS.unscreen`)',
    brief: 'The OS window\'s fullscreen key while the site is fullscreen: back to the browser window. Four corners pulled in.',
  },
  {
    id: 'mark-dock-player',
    label: 'DOCK: PLAYER',
    kind: 'mark',
    path: 'assets/marks/dock-player.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'two beamed notes built from pixel blocks (`DOCK_MARKS.player`, `dock/Dock.tsx`)',
    brief: 'The dock\'s PLAYER button: opens and folds the music bar.',
  },
  {
    id: 'mark-dock-media',
    label: 'DOCK: MEDIA',
    kind: 'mark',
    path: 'assets/marks/dock-media.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'a film strip with a play mark built from pixel blocks (`DOCK_MARKS.media`)',
    brief: 'The dock\'s MEDIA button: films, books, music and the web stream.',
  },
  {
    id: 'mark-dock-forum',
    label: 'DOCK: FORUM',
    kind: 'mark',
    path: 'assets/marks/dock-forum.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'a speech bubble built from pixel blocks (`DOCK_MARKS.forum`)',
    brief: 'The dock\'s FORUM button: the board\'s threads and replies.',
  },
  {
    id: 'mark-dock-account',
    label: 'DOCK: ACCOUNT',
    kind: 'mark',
    path: 'assets/marks/dock-account.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'a card built from pixel blocks (`DOCK_MARKS.account`)',
    brief: 'The dock\'s ACCOUNT button: your profile, sign-in and settings.',
  },
  {
    id: 'mark-dock-modules',
    label: 'DOCK: MODULES',
    kind: 'mark',
    path: 'assets/marks/dock-modules.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'four boxes built from pixel blocks (`DOCK_MARKS.modules`)',
    brief: 'The dock\'s MODULES button: picks which pages sit on the top bar and which buttons on the dock.',
  },
  {
    id: 'mark-dock-comms',
    label: 'DOCK: COMMS',
    kind: 'mark',
    path: 'assets/marks/dock-comms.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'an envelope built from pixel blocks (`DOCK_MARKS.comms`)',
    brief: 'The dock\'s COMMS button (an extra): messages.',
  },
  {
    id: 'mark-dock-users',
    label: 'DOCK: USERS',
    kind: 'mark',
    path: 'assets/marks/dock-users.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'a list of names built from pixel blocks (`DOCK_MARKS.users`)',
    brief: 'The dock\'s USERS button (an extra): everyone on the site.',
  },
  {
    id: 'mark-dock-arcade',
    label: 'DOCK: ARCADE',
    kind: 'mark',
    path: 'assets/marks/dock-arcade.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'a game pad\'s cross and buttons built from pixel blocks (`DOCK_MARKS.arcade`)',
    brief: 'The dock\'s ARCADE button (an extra): the mini-games.',
  },
  {
    id: 'mark-dock-files',
    label: 'DOCK: FILES',
    kind: 'mark',
    path: 'assets/marks/dock-files.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'a folder built from pixel blocks (`DOCK_MARKS.files`)',
    brief: 'The dock\'s FILES button (an extra): the catalogue of every file.',
  },
  {
    id: 'mark-dock-leaguebot',
    label: 'DOCK: LEAGUEBOT',
    kind: 'mark',
    path: 'assets/marks/dock-leaguebot.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'two crossed swords built from pixel blocks (`DOCK_MARKS.leaguebot`)',
    brief: 'The dock\'s LEAGUEBOT button (an extra).',
  },
  {
    id: 'mark-dock-cardbot',
    label: 'DOCK: CARDBOT',
    kind: 'mark',
    path: 'assets/marks/dock-cardbot.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'two fanned cards built from pixel blocks (`DOCK_MARKS.cardbot`)',
    brief: 'The dock\'s CARDBOT button (an extra): card games, first Hearthstone.',
  },
  {
    id: 'mark-dock-search',
    label: 'DOCK: SEARCH',
    kind: 'mark',
    path: 'assets/marks/dock-search.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'a magnifying glass built from pixel blocks (`DOCK_MARKS.search`)',
    brief: 'The dock\'s SEARCH button (an extra).',
  },
  {
    id: 'mark-dock-music',
    label: 'DOCK: MY MUSIC',
    kind: 'mark',
    path: 'assets/marks/dock-music.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'a record built from pixel blocks (`DOCK_MARKS.music`)',
    brief: 'The dock\'s MY MUSIC button (an extra): your own music window.',
  },
  {
    id: 'mark-dock-queue',
    label: 'DOCK: QUEUE',
    kind: 'mark',
    path: 'assets/marks/dock-queue.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'lines of what plays next built from pixel blocks (`DOCK_MARKS.queue`)',
    brief: 'The dock\'s QUEUE button (an extra): what plays next.',
  },
  {
    id: 'mark-dock-history',
    label: 'DOCK: HISTORY',
    kind: 'mark',
    path: 'assets/marks/dock-history.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'a clock face built from pixel blocks (`DOCK_MARKS.history`)',
    brief: 'The dock\'s HISTORY button (an extra): what you watched and read.',
  },
  {
    id: 'mark-dock-desk',
    label: 'DOCK: DESK',
    kind: 'mark',
    path: 'assets/marks/dock-desk.png',
    shown: [[24, 24]],
    k: 2,
    fit: 'contain',
    fallback: 'a tray with letters built from pixel blocks (`DOCK_MARKS.desk`)',
    brief: 'The dock\'s DESK button (an extra).',
  },
  {
    id: 'mark-speaker',
    label: 'STREAM: SPEAKER',
    kind: 'mark',
    path: 'assets/icons/speaker.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'a speaker symbol from the system font (`SpeakerKey`)',
    brief: "The stream player's sound key, sound on. Sits beside the volume slider.",
  },
  {
    id: 'mark-speaker-muted',
    label: 'STREAM: SPEAKER (MUTED)',
    kind: 'mark',
    path: 'assets/icons/speaker-muted.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'a crossed-out speaker symbol from the system font (`SpeakerKey`)',
    brief: 'The same key with the sound off.',
  },
  {
    id: 'mark-send',
    label: 'STREAM: SEND ARROW',
    kind: 'mark',
    path: 'assets/icons/send.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the arrow `➤` from the system font (the stream chat box)',
    brief: 'Send, at the right-hand end inside the stream chat box.',
  },
  {
    id: 'mark-crown',
    label: 'STREAM: CROWN (NONE)',
    kind: 'mark',
    path: 'assets/icons/crown.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the hollow chess queen `♕` from the system font (`StreamQueueWindow`)',
    brief: "Beside a name in the stream's queue window: no crown. The host presses it to give one.",
  },
  {
    id: 'mark-crown-filled',
    label: 'STREAM: CROWN (HELD)',
    kind: 'mark',
    path: 'assets/icons/crown-filled.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the filled chess queen `♛` from the system font (`StreamQueueWindow`)',
    brief: 'The same name holding a crown: they can pull additions into the queue. The host presses it to take it.',
  },
  {
    id: 'mark-add-queue',
    label: 'STREAM: ADD STRAIGHT TO THE QUEUE',
    kind: 'mark',
    path: 'assets/icons/add-queue.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the filled chess queen `♛` stacked over a `+` from the system font (`StreamQueueWindow`)',
    brief: 'A plus with a crown above it: a crowned person adds a video straight into the queue (plain ADD goes to their own list).',
  },
  {
    id: 'mark-canvas',
    label: 'CANVAS: THE SCREEN TOGGLE',
    kind: 'mark',
    path: 'assets/icons/canvas.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the key reads `[ CANVAS ]`, or `[ PICTURE ]` while the canvas shows (`CanvasToggle`)',
    brief: "In a room's screen corner: switches this viewer's screen between the picture and the shared drawing canvas. Pressed (filled) while the canvas shows.",
  },
  {
    id: 'mark-visualiser',
    label: 'VISUALISER: THE SCREEN TOGGLE',
    kind: 'mark',
    path: 'assets/icons/visualiser.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the key reads `[ VIS ]` (`VisualiserToggle`)',
    brief: "In a room's screen corner, beside the canvas key: turns this viewer's music visualiser on and off (Luke, 2026-11-11). Pressed (filled) while it shows.",
  },
  {
    id: 'mark-pen',
    label: 'CANVAS: PEN',
    kind: 'mark',
    path: 'assets/icons/pen.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the key reads `[ PEN ]` (`RoomCanvas`)',
    brief: 'The canvas pen: draws solid pixels in the picked colour and size.',
  },
  {
    id: 'mark-eraser',
    label: 'CANVAS: ERASER',
    kind: 'mark',
    path: 'assets/icons/eraser.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the key reads `[ ERASER ]` (`RoomCanvas`)',
    brief: 'The canvas eraser: rubs out only your own strokes.',
  },
  {
    id: 'mark-undo',
    label: 'CANVAS: UNDO',
    kind: 'mark',
    path: 'assets/icons/undo.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the key reads `[ UNDO ]` (`RoomCanvas`)',
    brief: 'Takes back your own latest stroke, rub or placed picture on the canvas.',
  },
  {
    id: 'mark-save',
    label: 'CANVAS: SAVE',
    kind: 'mark',
    path: 'assets/icons/save.png',
    shown: [[16, 16]],
    k: 2,
    fit: 'contain',
    fallback: 'the key reads `[ SAVE ]`, `[ SAVED ]` once anybody saved (`RoomCanvas`)',
    brief: 'Keeps the canvas on the MEDIA page under STREAM ART; once anybody presses it the canvas keeps autosaving.',
  },

  /* ----------------------------------------------------------------- the moving */
  {
    id: 'sprite-walk',
    label: 'SPRITE: WALK CYCLE',
    kind: 'sprite',
    path: 'assets/sprites/walk-cycle.gif',
    shown: [[24, 24]],
    k: 1,
    fit: 'contain',
    css: ['--art-sprite-walk'],
    fallback: 'an empty sprite slot, which reads as "no drawing yet"',
    brief: 'The looping figure on the taskbar and in the Start menu. 24px, frames laid out horizontally.',
  },
  {
    id: 'beatbox-record-light',
    label: 'BEAT BOX: RECORD LIGHT',
    kind: 'sprite',
    path: 'assets/beatbox/record-light.png',
    shown: [[44, 44]],
    k: 2,
    fit: 'contain',
    fallback: 'its space stays empty beside the record key, whose words and fill already say when it records',
    brief: 'The light beside the beat box\'s record key. 88x88, shown at 44.',
  },
  {
    id: 'beatbox-channel',
    label: 'BEAT BOX: CHANNEL ICON',
    kind: 'sprite',
    path: 'assets/beatbox/channel-{n}.png',
    shown: [[32, 32]],
    k: 2,
    fit: 'contain',
    fallback: 'its space stays empty beside the channel\'s name and shape',
    brief: 'One per channel, 1 to 4: three tunes and the drums. 64x64, shown at 32.',
  },
  {
    id: 'beatbox-empty-bar',
    label: 'BEAT BOX: EMPTY BAR',
    kind: 'sprite',
    path: 'assets/beatbox/empty-bar.png',
    shown: [[96, 96]],
    k: 1,
    fit: 'contain',
    fallback: 'its space stays empty under the title of a bar with no notes',
    brief: 'The picture under the title of a bar with no notes yet. 96x96.',
  },
  {
    id: 'letter-envelope',
    label: 'LETTERS: ENVELOPE',
    kind: 'sprite',
    path: 'assets/letters/envelope.png',
    shown: [[21, 13]],
    k: 1,
    fit: 'contain',
    fallback: 'only the letter\'s round stamp picture, where the envelope\'s ring would be',
    brief: 'One letter (SPEC-letters.md): Luke\'s envelope, drawn in Aseprite on 2026-11-11 and placed from his screenshot, 21x13. Used as a mask: `LetterStamp` paints its pixels in the letter\'s text colour with a glow of the same colour and scales it up in whole pixels. The letter\'s round stamp picture sits inside the ring in the middle (5x5 pixels, its top left at 8,4). A redrawn file keeps the ring there, or `LetterStamp` moves with it.',
  },
  {
    id: 'sprite-profile',
    label: 'SPRITE: PROFILE',
    kind: 'sprite',
    path: 'assets/sprites/profile.gif',
    shown: [[24, 24]],
    k: 1,
    fit: 'contain',
    css: ['--art-sprite-profile'],
    fallback: 'an empty sprite slot, which reads as "no drawing yet"',
    brief: 'The figure beside an account name. 24px, still or looping, and it must read as a person.',
  },
  {
    id: 'sprite-portal',
    label: 'SPRITE: COMPANION PORTAL',
    kind: 'sprite',
    path: 'assets/sprites/portal.gif',
    shown: [[48, 48]],
    k: 1,
    fit: 'contain',
    fallback: 'an empty sprite slot, which reads as "no drawing yet"',
    brief: 'The portal a companion pops back out of on its strip above the music bar, when the page changed before it could climb down from a profile\'s room (Luke, 2026-11-13). 48px, standing on the strip, open for just over a second; looping is fine.',
  },
  {
    id: 'sprite-companion-book',
    label: 'SPRITE: COMPANION BOOK',
    kind: 'sprite',
    path: 'assets/sprites/companion-book.gif',
    shown: [[24, 24]],
    k: 1,
    fit: 'contain',
    fallback: 'an empty sprite slot, which reads as "no drawing yet"',
    brief: 'The open book on a companion\'s lap while it reads along with you at /read (Luke, 2026-11-14). 24px, seen from the side the companion faces (it is mirrored when the companion faces left); still, or a page lifting now and then.',
  },

  /* ------------------------------------------------------------------ the flags */
  {
    id: 'flag',
    label: 'COUNTRY FLAG',
    kind: 'flag',
    path: 'assets/flags/{code}.png',
    shown: [
      [18, 12],
      [24, 16],
    ],
    k: 4,
    fit: 'contain',
    css: ['--art-flag'],
    fallback: 'the two-letter code in a bordered plate (`CountryFlag` draws it)',
    brief: 'One file per country in `app/lib/profile/countries.ts`, named by its two-letter code. Filled from the MIT-licensed country-flag-icons set (Luke, 2026-11-03); a hand-drawn file replaces its country.',
  },

  /* ---------------------------------------------------------------- the pictures */
  {
    id: 'concept-sheet',
    label: 'CONCEPT SHEET',
    kind: 'sheet',
    path: 'assets/concepts/{n}.png',
    shown: [[352, 366]],
    k: 1,
    fit: 'contain',
    fallback: '`[ ARTWORK FILE NOT FOUND ]` naming the path it wanted (`SheetImage`)',
    brief: 'A full sheet. The size is its manifest entry and the file must match that exactly.',
  },
  {
    id: 'avatar-default',
    label: 'DEFAULT PROFILE PICTURE',
    kind: 'portrait',
    path: 'assets/profiles/avatar-default.png',
    shown: [
      [128, 128],
      [80, 80],
      [56, 56],
      [28, 28],
      [20, 20],
    ],
    k: 2,
    fit: 'contain',
    scales: true,
    fallback: 'the text face `(o_O)` on the dithered field (`textFaceFor`, `ProfileAvatar`), no file asked for until the build finds it',
    brief: 'The house picture: the site\'s own account, and every account that has filed none.',
  },
  {
    id: 'web-thumb-missing',
    label: 'MEDIA: NO THUMBNAIL',
    kind: 'portrait',
    path: 'assets/web/thumb-missing.png',
    shown: [[96, 72]],
    k: 1,
    fit: 'contain',
    fallback: '"NO IMAGE" in the empty 96x72 box (`WebStream`)',
    brief: 'On /media, for an item whose platform gives no picture or whose picture fails to load, and for the site\'s own tracks and videos there. 96x72.',
  },
  {
    id: 'media-kind',
    label: 'MEDIA: WHAT A RESULT IS',
    kind: 'mark',
    path: 'assets/media-kinds/{code}.png',
    shown: [[24, 18]],
    k: 1,
    fit: 'contain',
    fallback: 'the kind\'s symbol built from blocks (`media-marks.ts`), glowing the same way (`MediaKindMark`); no file asked for until the build finds it (`artOnDisk`)',
    brief: 'What a MEDIA result is, in the middle of the placeholder frame where it has no picture. Nine files: video, audio, image, text, book, film, live, signin, other. 24x18, one colour on clear: the drawing is a mask, as the envelope is, painted in the theme\'s accent ink with a glow and shown at 1, 2 or 3 times in whole pixels.',
  },
  {
    id: 'share-picture',
    label: 'SHARE PICTURE',
    // 'portrait': the registry's kind for a whole picture shown as drawn (no 9-slice, no tile, no mask); no check differs by kind.
    kind: 'portrait',
    // The same string as `SHARE_PICTURE` in `../share-meta.ts` (no import here: this file stands alone); Temp/check-share-picture.cjs holds them equal.
    path: 'assets/share/share-card.png',
    shown: [[1200, 630]],
    k: 1,
    fit: 'contain',
    fallback: "no picture: a shared link shows the page's own title and words",
    brief: 'The picture a shared debaser.site link shows in WhatsApp, Discord and the like.',
  },
  {
    id: 'omega-cover',
    label: 'CYCLICAL OMEGA: COVER',
    kind: 'portrait',
    path: 'assets/projects/cyclical-omega.png',
    shown: [[64, 64]],
    k: 1,
    fit: 'contain',
    fallback: 'the empty dithered field (`SpriteSlot`), no file asked for until the build finds it',
    brief: 'CYCLICAL OMEGA\'s cover, on PROJECTS and its own page. 64x64.',
  },
  {
    id: 'project-cover',
    label: 'PROJECT: NO COVER',
    kind: 'portrait',
    path: 'assets/projects/no-cover.png',
    shown: [[64, 64]],
    k: 1,
    fit: 'contain',
    fallback: 'the empty dithered field (`SpriteSlot`), no file asked for until the build finds it',
    brief: 'On PROJECTS and a member\'s project page, for a project with no cover picture of its own. 64x64.',
  },
] as const satisfies readonly ArtSlot[];

/**
 * The ids as a union, derived from the registry, so a theme cannot name a slot
 * that is not a slot. `ART_SLOT_IDS` is the same list at runtime.
 */
export type ArtSlotId = (typeof ART_SLOTS)[number]['id'];

export const ART_SLOT_IDS: readonly ArtSlotId[] = ART_SLOTS.map((slot) => slot.id);

/** The box a slot's file must be drawn at: `shown[0] x k`. */
export function naturalSize(slot: ArtSlot): readonly [number, number] {
  const [w, h] = slot.shown[0];
  return [w * slot.k, h * slot.k];
}

/** The slot with this id, or `undefined`. */
export function artSlot(id: string): ArtSlot | undefined {
  return ART_SLOTS.find((slot) => slot.id === id);
}

/** True when this slot names one file per code or number (`{code}`, `{n}`). */
export function isPerFileSlot(slot: ArtSlot): boolean {
  return slot.path.includes('{');
}


