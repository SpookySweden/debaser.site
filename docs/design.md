# DEBASER_OS design guide

Read this before any UI work. It is not needed for backend or logic tasks.

**How to change the look** (a colour, a font, the overall size) is `docs/theming.md`: every value lives in
`app/theme/tokens.css`, `app/theme/fonts.ts` and `app/lib/ui/themes.ts`, and `/specimen` shows all of them
in both themes on one page.

## Palette: "Dyacid Dyes"
- Nigrosine #1A1525
- Royal Blue #1D3CA6
- Daffodil Yellow #FFF000
- Flavine #E1FF00
- Brilliant Pink #FF00A0
- Rose #E6004C
- Emerald #28C745
- Plus black and white

Use with creative liberty. Do not force a rigid colour-to-role mapping. Colours reach components only
through the theme tokens (`app/lib/ui/themes.ts`, copied into `app/theme/tokens.css`); no hex values in components.

## Palette: "SHERBET" (the third template only, 2026-10-31)
Candy #FFB7E6, Carnation #FFA1C5, Salmon #FF9DA2, Coral #FF987F, Tangerine #FF9368, Mint #67DCA9,
Orchid #B149AA, Lime #C5FF3F. Worn only by the SHERBET template's three options (PINK, NIGHT, MINT),
picked under SHERBET in Preferences. All are light except Orchid, and Orchid words fail on the pastels
(3:1), so SHERBET's words and links borrow Black, Nigrosine and Royal Blue from the palette above.
Light/dark CSS (name colours, the CONTRAST cursor) reads `data-scheme`, not a theme id. One borrowing outside it: the beat box's loop bar is
Orchid under White numbers, because BeepBox's is purple and Orchid is the only purple there is (Luke, 2026-11-06).

## Palette: "MARMALADE" (orange and green, 2026-11-16, SPEC-themes-marmalade.md)
Made for Luke's partner: pastel peaches and pistachios, neons and bread, about 70 named dyes in `DYES`. Worn only by four
rows of the picker: MARMALADE (PEACH, PISTACHIO, NECTARINE, KIWI light; MAGMA, MOSS dark with coloured windows),
OVERDRIVE (EMBER, VOLT, BLAZE, GLITCH: sleek near-black, neon), TIGERBREAD (CRUMB, TOASTED, CHARRED) and CLEMENTINE on
its own. Tuned for a screen with its vibrance turned up: the neons stop short of full strength (58-75% saturation) so
they reach neon there without clipping, the dark windows are near-black rather than Black, and their words a touch
off-White. TIGERBREAD's CRUMB and TOASTED tile the desktop with a crackle (`tile: 'crackle'`, `data-tile` on `<html>`)
instead of the checker. MOSS borrows SHERBET's Lime.

## The cover card (SPEC-music-queues.md, 2026-11-03)
A room's screen while a song plays has a look of its own, the same in every theme: still retro, an Ash grey
ground (#3D3C44) with coloured words, the title in Flavine and the rest in Candy (`cover-card`,
`cover-card-title`, `cover-card-ink` in themes.ts). The song's cover sits above its words.

## The look: Gnorp windows (SPEC-readability.md, 2026-10-22)
Styled after *(the) Gnorp Apologue*: smooth dark windows, thin light outlines, a quiet pixel font.
No Win95 bevels anywhere - not on windows, not on buttons, not on the scrollbar. The one exception is the BEVEL
constitution, which a reader chooses for themselves (Luke, 2026-11-30, `SPEC-constitution.md`); it lives only in
`app/theme/constitution.css`.

- **Dark by default.** A visitor who never chose a theme gets the dark one (`FALLBACK_THEME`, id `dark`):
  Nigrosine windows, White outlines and words, Flavine captions, accents in Daffodil, Pink and Emerald.
  The bright theme (id `default`: Flavine windows, Black outlines, the pink desktop) is the second choice
  in Preferences. The ids never change - they are what browsers have stored.
- **The frame** (`.frame`): a 2px outline in the field ink whose four corners step in one pixel. Only
  **windows** (the OS window, docked and pop-up windows, menus) and **fields** wear it - a box is what
  says "type here". It is drawn as background stripes, not `clip-path`, so focus rings, menus and resize
  grips inside a window are never cut off - which also means a framed element must not get a `border-*`
  colour utility (that squares the corners). `--art-frame` stays the hook for a hand-drawn frame.
  Also kept: pictures, the player's black LED screens and the game boards' play areas.
- **Flat sections** (SPEC-efficiency.md, 2026-10-23): a section inside a window has no outline and no
  fill of its own (`PANEL` is empty). Its title line is what separates it. Dotted row separators inside
  lists (`rule-pixel`) stay. Never put a box inside a box.
- **Title lines** (`TITLE_BAR`, `.title-line`): the name set between two rules, `——— SLAM CLUB ———`, with
  no bar behind it. The window being worked in is titled in the accent ink (Daffodil on dark, Royal Blue
  on bright); furniture in the field ink. Counts and keys sit at the right end; on a phone they drop to
  their own row (a window's own title keeps one row so its close key stays in the corner).
- **No taskbar** (Luke, 2026-11-14): the OS window has no strip along its foot, so the page runs to the
  window's bottom edge. `[ START ]`, its menu and the sprite slot beside it are gone from the screen
  (`StartMenu.tsx` is kept, not drawn; `Taskbar.tsx` was deleted 2026-11-30). What only the menu led to on a computer, the
  projects map and FILES, is listed under ALSO in the MODULOS window. The top bar has no `MODULES:` title,
  and the side panel's shelf has no ARCADE key (`ARCADE_KEY_SHOWN` in `SiteNav.tsx`; the arcade still opens
  from an invitation or a challenge). Docked and pop-up windows have no foot unless they carry their own
  keys there.
- **Fold, fill, close** (Luke, 2026-12-25): a window with a dock button has `[ _ ]` (folds it away keeping your place),
  a window that fills has the fill key, then `×`. Folded and shut are told apart by the dock's bar (dots against nothing,
  solid while open), never by colour alone.
- **The OS window's keys** (Luke, 2026-12-17: "a lot less jarring and placed more reasonably, make them symbols too"):
  HIDE (the fold mark), FILL / SHRINK (one frame / two frames) and FULLSCREEN (four corners out / in) are window keys
  (`WindowKey.tsx`) at the right end of the title line. Filled, there is no title line and they stand at the end of the
  tabs. Their words are their names and tips; they were bracket words at the end of the tabs until then.
- **FILL WINDOW** (Luke, 2026-11-07; reworked 2026-11-14) makes the OS window run edge to edge (its title line stands
  aside). It changes the window's size and nothing else: the side panel stays as the reader has it, except that a panel stuck to the outside of the window has no room beside it any more and folds to its spot by itself (it comes back out when FILL WINDOW is undone).
  The choice is kept in the browser and written on `<html>` before the first paint (`data-site-fill`), and the
  stylesheet lays the window out from that mark, so a reload never draws the normal window first. From `md` up
  only; a page that fills by itself (the beat box, ANIMATE, the reader) has no key.
- **The side panel out of its spot** (PANEL-1, Luke 2026-12-17): the panel has a slim title line (dotted, with `[ MOVE ]`, the fold key and, once out, `x`); pick it up by the dots. Five places: its spot open (inside the window, on the right) or folded (the `<` rail), stuck to the window's left or right edge (outside it, flush, the window's top and height, sharing its outline) open or as a slim tab, and floating as a window of its own (folded: its title line). Dropping on its spot and `x` both end at its spot folded; Esc while carried puts it back. It sticks only where it fits whole between the window and the screen's edge; with no room it is drawn folded at its spot by itself and comes back out when there is room. It is one element placed by marks on `<html>` (`data-panel-place`, `data-panel-collapsed`); its place is kept in this browser (`debaser.shell.sidebar.place.v1`), never in the account. HIDE WINDOW hides a stuck panel with the window and leaves a floating one. Windows its keys open go to the side of it that has the room (`beside-panel.ts`).
- **Keys are bracket keys** (`PLATE`, `.key`; SPEC-efficiency.md, 2026-10-23): a key is its label in
  brackets, `[ LOG IN ]`, in the accent ink, with **no outline**. Accent-ink brackets mean "press me", so
  a bracketed readout that is not a key (`[ 3 ]`, `[ READ ONLY ]`) is cut or loses its brackets.
  - Under the pointer it fills, instantly: the accent ink becomes the fill and the words take the
    window's own colour (`paper`: Nigrosine on Daffodil, White on Royal Blue - never Black, which is
    2.2:1 on Royal Blue). The press keeps its 1px drop and the Brilliant Pink flash.
  - Disabled keys go quiet: the quiet ink (16:1), no fill under the pointer, the not-allowed pointer.
  - On a phone a key keeps its 44px tap height (`min-h-tap`) as invisible padding, not a visible box.
  - A key on a strip that is Black in both themes (the guest banner) is `PLATE_ON_BLACK`: Daffodil.
  - A key that sits straight on the desktop gets a window under it (the folded player is a framed tile).
  - Glyph keys in a row of glyphs (the nav glyphs ⌂ ≡ ☻ ✉ ⚿, the transport ◀ ▶) stay bare glyphs.
  - **One key, two halves** (`SplitKey`, Luke 2026-11-14): `[ ▶ PLAY │ + QUEUE ]`, `[ + LETTER │ PLAYLIST ]`.
    One pair of brackets round two presses, a `│` seam between them. Under the pointer each half fills its
    own dye at once - the first Emerald (Lime on SHERBET), the second Brilliant Pink (Mint) - with Black
    words. A key that has no second half is an ordinary key.
  - **Filled pills, the three exceptions:** the one main action on a screen (post, send, save, log in,
    + new post) is `PLATE_MAIN` - filled Daffodil, Black words, Emerald under the pointer, one per
    screen; a tab or switch that is on is a filled pill in the field ink (`PLATE_PRESSED`, `key-fill`);
    `PLATE_ACCENT` (`[ INJECT ]`) is the one Brilliant Pink pill.
- **Words are kept to a minimum** (Luke, 2026-10-25). A label names the thing and stops; a button says
  the action; an empty state is one short line (`NOTHING YET.`) with no instructions after it. Nothing
  restates what a title, badge, button or switch already shows. A sentence a reader really needs (how
  following a queue works, what a privacy switch does) goes behind a `[ ? ]` key (`InfoFold`), which
  folds it open and works on phones. A hover tip is a few words naming an unlabelled control, never an
  explanation. The one exception is EXPLAIN (Luke, 2026-11-27), a tool for judging the UI: every key carries its own
  explanation in the code (`explain()` in `app/lib/ui/explain.ts`: what a press does, what it's for, anything to know
  first), and the one box (`ExplainLayer.tsx`) shows it on hover or keyboard focus only while the reader's `[ EXPLAIN ]`
  switch in PREFERENCES is on (off by default). Nothing is ever drawn beside a key; a new key without words fails
  `Temp/check-explain.cjs`. Page intros (`SiteWindow`'s `tip`) are a short phrase or nothing. Errors and refusals
  stay on screen, as short as they can be while still saying what to do.
- **Say it once.** No badge that repeats a window's title, no count of what is plainly on screen, no
  readback of a setting. A guest gets one sign-in call per screen (the banner's `[ LOG IN ]`); a locked
  action elsewhere is one line, `[ LOG IN ] TO <DO THE THING>`.
- Colour is for accents. Big fills are the window colour; colour marks what matters.
- **Names keep their colour and stay readable** (Luke, 2026-11-06): on a bright theme, a name in a colour that would
  fade into the window (Emerald, Rose, Brilliant Pink, Flavine, Daffodil) has each letter outlined in Black: a hard
  one-pixel edge all the way round, no blur, as lettering in a pixel game has (`.name-edge`; Luke, 2026-11-14: "a
  border instead of a bar"; it was a Black strip behind the name until then). The letter inside takes its dark
  reading. Readable means two things here, both 4.5:1 or better: the edge against the window, and the letter against
  its edge (`Temp/check-name-colour.cjs`). No outline on a dark theme, where every name colour reads on its own.
- **Faults are Rose chips** (errors, refusals, warnings, the unread count): White words on a Rose strip,
  `bg-bubble-pale px-1 text-ink-bar` (`w-fit` on a block), 4.70:1 in both themes. Never Rose *words* on
  the window: that is 3.79:1 on Nigrosine and 4.14:1 on Flavine. `Temp/check-themes.cjs` holds it.

## Type
- One face: **IBM Plex Mono**, for everything (titles too), **weight 400** (SPEC-efficiency.md,
  2026-10-23; it replaced DotGothic16, whose dotted capitals smeared at 13-15px). `font-synthesis: none`
  and the site's family has no bold, so the `font-bold`s in class lists do nothing - emphasis comes from
  colour (the accent ink) or size. Fallbacks: `'Courier New', monospace`.
- **One heavier weight, on purpose** (Luke, 2026-11-14: "more separation between title, description, etc
  in the media tabs results ... done subtly with font/ boldness"): Plex Mono 600, a family of its own,
  worn only through `font-strong`. MEDIA's result titles wear it. Use it for the one thing the eye should
  find first in a block, never for a whole line of labels; `font-bold` stays inert.
- Sizes: the smallest label is **13px** (`text-label`); labels and buttons 13-14px (`text-key`); title
  lines **16px** (`text-title`); writing (posts, comments, comms, lore pages, bios, notes, and the fields
  they are typed in) **15px at line-height 1.5** (`text-prose`). Phone inputs stay 16px (stops the zoom).
  Nothing below 13px.
- Plex Mono is **about 20% wider** than DotGothic16 (each letter 0.6em, not 0.5em). Tight strips - the
  player bar, the side panel, title lines with extras, the taskbar - were cut down before the swap; keep
  them short.
- **DOCS is bigger on purpose** (Luke, 2026-11-13: "usable by a grandad"). Its screens and windows sit in
  `.docs-ui` (`DocsScale`), whose TEXT SIZE step (1-6, the reader's `[ A− ] [ A+ ]` keys, kept in that browser)
  picks which of the tokens above the writing, keys, small lines and title use: a computer starts on step 2
  (writing 18px, keys 16px), a phone on step 5 (writing 36px), because a phone shows the 1280px desktop at a
  third of its size. Its keys are `DOC_KEY`, `DOC_KEY_ON` and `DOC_KEY_MAIN` (`app/lib/docs/ui.ts`): the same
  bracket key, a thumb tall at every width, with a text character beside the word on the toolbar. Its words
  are plain ones: `ALL CHANGES SAVED`, `ONLY YOU HERE`, `CHANGED YESTERDAY AT 09:10`, `ONLY ME / EVERYONE`.
- Labels stay in capitals, as written: that is the site's voice. Prose shows the case people typed.
- Glyphs like ♪ ▶ ◀ ↻ ⌂ ☻ ✉ ⚿ fall back to system fonts. RADI-OH's faces use `--font-emote` (a
  typewriter face).

## Feel
- Pacing: 90s hip-hop call-and-response. Transitions in the spirit of Samurai Champloo.
- NO smooth transitions or easing. Feedback is instant and mechanical.
- **Hover is an instant colour swap** (a bracket key fills with the accent ink). Nothing that carries a
  label moves under the pointer: no wobble, bump or shake on text.
- **The press** is the one movement left: a 1px drop and the Brilliant Pink flash, no easing.
- RADI-OH's faces may hop - they are text art, not labels. Motion stops under `prefers-reduced-motion`.
- Pixel-art accents. No soft drop shadows.
- **The defaults** (Luke, 2026-11-16, list 2): a visitor who has chosen nothing gets the FLUID background, the NIGROSINE theme (`dark`) and the PINK cursor,
  and a top bar of FORUM, MEDIA and STREAM with the hover colours the account "Good morning" chose (emerald, teal, rose). "Reset everyone" is the
  browsers' storage keys going to `.v2` (`debaser.site.theme.v2`, `.cursor.v2`, `.backdrop.v2`, `debaser-modules-v2`), so each browser lands on these once and
  can choose again; what an account keeps (`user_modules`, `user_aquarium`) is reset by a drafted database update that waits for Luke's OK.
  Every key on the top bar, MODULOS too (a word like the others, no solid block), turns its word a colour on hover with no fill; a module with no colour of its
  own turns rose (`moduleHoverInk`). Profile comments and listening start on for a new account (SPEC-privacy-decisions.md).
- **The module you are on** (Luke, 2026-11-14). On the top bar the key of the page you are on is not a block:
  its word wears the colour its person picked for it in MODULOS, the whole time it is the page (the field ink
  when none is picked), and a highlighter stroke lies behind the lower half of the word, a pale tint of the same
  colour (28% of it on the bar) drawn as two overlapping bands a pixel out of line, so its ends are uneven as a
  real stroke's are. Every few seconds the stroke wiggles: the bands swap heights and it shifts a pixel each way,
  in whole steps, no easing. The word never moves, nor anything beside it; under reduced motion the stroke lies
  still. The word reads 4.5:1 on the bar and on its stroke for every pick on every theme: where a colour as
  picked could not, the word is stepped towards white (dark bar) or black (bright bar) and keeps its hue
  (`moduleMark`, `.module-on`; `Temp/check-name-colour.cjs` walks every pick on every theme). It was a filled
  block with a halo for a few hours, which Luke found "too chunky". Nothing on the site glows.
- **THIS IS OPEN: one look for everything that folds open in place** (Luke, 2026-11-14: "make it clear with
  highlights or something that the expansion is engaged, so its easier to see that and then click it again to
  collapse"). One rule in globals.css applies it from what the markup already says, so no component draws its
  own and none may invent another:
  - An open **key** (a bracket key with `aria-expanded="true"`, or the `.key` summary of an open `<details>`)
    is pressed in: a filled pill in the field ink, the same face as a tab or switch that is on. On a surface
    that sets its keys' inks (a Black strip) the pill takes those.
  - An open **row** (a title line, a thread, a list entry: a button or summary that is not a bracket key)
    stays lit in `pointed`, the fill a row wears under the pointer, which every ink on a row reads on.
  - The opened **area** is tied to it by a rule in the field ink down its left side. Automatic for `<details>`;
    an area opened by a key asks for it with the class `fold-body`.
  - So: every key that folds something open carries `aria-expanded` (or is a `<summary>`). Colour only, so
    nothing moves under the pointer. Not for tree rows, search boxes or the beat box. `Temp/check-open-look.cjs`.
- **The arrows are UNDO and REDO** (Luke, 2026-11-14: "act like a general undo button, for every function such as
  expanding even, with the other button acting in reverse"). `◄ ►` at the start of the top bar step back and
  forward through what a person did on screen, in the order done (`app/lib/ui/undo-trail.ts`):
  - Recorded: a page change; anything folded open or shut (every `aria-expanded` key and every `<details>`, seen
    by one listener, so a component records nothing itself); a window opened or closed (through the shared
    window store). One press is one step, whatever it changed.
  - Not recorded: anything sent or saved. A form that sends leaves a marker, and undoing onto it shows one line
    under the arrows, `CAN'T UNDO: SENT` (a Rose chip), and steps past to the thing before. A stream room's
    window is left alone (other people see you leave). Typing keeps the browser's own Ctrl+Z. Settings are not
    in the trail.
  - **A panel's picks** (the second step, Luke 2026-11-15): a choice among keys that is not in the address (a
    filter, a view, an order) is a step where the panel's owner has marked the group: `data-undo-picks="NAME"`
    on the element round a set of `button[aria-pressed]` keys. The trail reads every marked group before and
    after any press, so a key outside the group that sets it (a quick pick, RESET FILTERS) is undone too, and
    undo presses the old choice again (`UNDO: PICK TYPE ALL`). The mark is a promise: every key in the group
    only changes what is shown. Never mark a group holding a key that sends or saves for other people (a like,
    a follow, a recommend), because undo and redo press those keys. Marked so far: MEDIA's FILTERS rows (in
    `FilterRow`, so a new row is marked already), its VIEW and its ORDER.
  - Each arrow's hover tip says what a press will do (`UNDO: CLOSE FILTERS`, `REDO: FORWARD TO FORUM`), a screen
    reader hears the same, and an arrow with nothing to do goes quiet. A page step keeps the plain names Back and
    Forward. Ctrl+Z and Ctrl+Y (or Ctrl+Shift+Z) do the same when not typing in a box, unless a tool on the page
    keeps an undo of its own (the beat box, the character workbench).
  - Undo presses the same control again, so a window that asks before it closes still asks. A control no longer
    on the page is stepped past. The trail is this tab's memory, 100 steps long; after a reload the arrows are
    plain back and forward. A new step after an undo clears redo. `Temp/check-undo-trail.cjs`.

## The dock (SPEC-dock.md, 2026-12-02)
- One centred dock on the bottom edge of the desktop (`app/components/dock/Dock.tsx`), just above the music bar while it
  is open. In a fixed order: OS · ROOM · PLAYER · MEDIA · FORUM · ACCOUNT · MODULES, then the extras ticked on in MODULES'
  DOCK part, in the list's order (`app/lib/ui/dock.ts`). Any button but MODULES can be hidden; MODULES never, so the
  ticks can always be reached. It replaced the corner shelf, the folded room key and the player's folded tile.
- Each button is a chunky tile on one plate: a mark over its word. A tile whose window is open is `aria-pressed` and
  wears a lit bar under it (not the THIS IS OPEN pill: the dock is a launcher, not a fold). Pressing a lit tile folds
  its window.
- The rise is Luke's bend of "nothing that carries a label moves" (his answer: "Centred dock. Buttons grow slightly
  when pointed at."): the pointed tile rises and grows in two whole steps (`steps()`, no easing), read on the slot,
  which never moves, so the pointer can't lose it. Keyboard focus rises it too. Transform only; none under reduced
  motion. Its colour swap is the house hover.
- The dock reserves its height (`--stream-box`, and `--music-top` while the bar is folded) so no window's foot or the
  stream box stands under it. New bottom furniture joins the dock rather than standing beside it.
- **Short screens tuck it away** (Luke, 2026-12-04: "Tuck away (A)"; `DOCK_SHORT_SCREEN` in `app/lib/ui/dock.ts`, under
  800 px tall, e.g. a 1366x768 laptop): the dock reserves nothing, and only a thin lip shows just above the bar (on the
  bottom edge while the bar is folded). Pointing at the lip or tabbing into the dock raises it over the windows, which
  don't move; the pointer leaving tucks it again. The part not yet risen is clipped away, so it can't be pressed through
  the windows. It rises in three whole steps, or at once under reduced motion. Tall screens keep the standing dock.
- **The foot hides** (Luke, 2026-12-22: "make the whole module bar come up like that setting in windows that makes the
  window bar only appear if yo hover at the bottom"; "Bar goes too"; `app/lib/ui/foot-hide.ts`, `dock/FootHideEdge.tsx`):
  one choice, STAYS or HIDES, kept in this browser, written by the arrow at the end of the dock (▼ hide, ▲ stay) and by
  DOCK AND PLAYER BAR in PREFERENCES. Hiding, the dock and the player bar are unseen and reserve nothing (every foot
  reserve says 0, `use-edge-reserve.ts`); the pointer resting on the bottom edge for `FOOT_RISE_MS` (half a second)
  brings both up over the page, at once, and they go `FOOT_DROP_MS` after it leaves them. Tab onto one of their keys
  brings them up too. Nothing rises while anything is fullscreen. New bottom furniture that should hide with them wears
  one of `FOOT_PARTS`' marks. The arrow is a text key, not a tile with a pixel mark: it is the dock's switch, not a
  launcher. `scripts/drive-foot-hide.cjs`.
- **The marks** (step 2; Luke's exception in `.claude/rules/art.md`): the dock's buttons and the window keys carry
  pixel-block marks that code builds from a grid (`app/lib/ui/art/pixel-marks.ts`, drawn by `PixelMark.tsx`): the key's
  ink, a 1-pixel glint on the top and left edges, a shadow one block down and right. The constitution sets the glint and
  shadow (constitution.css, THE MARKS). Each mark is an art slot (`mark-key-*`, `mark-dock-*`): Luke's drawing replaces
  it. A new window key or dock button gets a grid there and a slot, never a glyph and never a drawing of anything else.
- **The window keys** (`WindowKey.tsx`): every DockWindow and PopoutWindow key is a `WindowKey` inside `WindowKeys`, a
  chunky tile named by its full word (`Close FORUM`). They sit flat in the title line. Pointed at or tabbed into, their
  tab takes a plate and rises out above the window's top edge in three whole steps, and the pointed key lifts further.
  The pointer is read on the box that never moves, a raised key keeps the place it rose from, and nothing around it
  moves. None of it under reduced motion. A caller's own title keys (`titleKeys`) ride on the same tab. A window pushed up
  under the top bar has no room above it, so there the keys take their plate where they stand and don't rise (measured as
  the pointer or keyboard arrives, `KEYS_RISE_ROOM`). The keys stack above the window's resize grips, so a risen key takes
  the press.
- **Pop-ups remember** (step 3; Luke: "windows remember how they are resized by the user", "Your account"): every
  PopoutWindow resizes by any edge or corner (eight grips like DockWindow's, none below `sm`) and drags by its title
  line, and where and how big it was left comes back the next time it opens, after a reload and on another device. The
  memory is kept per window name (its title, or `rememberAs` for a title that changes, such as one naming a person), per
  screen shape (`tall | standard | wide`), in the same window-layout store as the docked windows (`popouts` in
  `window_layouts.layouts`; the browser for a guest). At most 40 names are kept, the least recently moved dropping first.
  Phone width neither saves nor reads it. A remembered window that no longer fits is pulled back so its title line stays
  in reach.
- **Curated windows grow** (steps 4-6; Luke: "have them each open uniquely curated windows suiting to their purpose and
  contents, os remaining as the old way"): FORUM, MEDIA and ACCOUNT open a DockWindow of their own over whatever page is
  up, and show more as they are made bigger, at three sizes read off the window's own width (small, wider from 560 px,
  big from 900 px: `forumTier` in `app/lib/forum/forum-window.ts`), never off the screen's. Each has OPEN IN OS, which
  shows the full page in the site window and shuts the window. The tile is lit only while its window is open; the page
  being up lights nothing. A window draws the page's own pieces (the board's `ForumThreadCard` and `NewPostForm`), never
  the page itself, because a page owns the address. A post drawn in a window wears the window's prefix on its page ids
  (`ForumIdScope.tsx`), so the board's `#thread-` jumps and reply labels find the board's copy.
  - FORUM (step 4): small, your unread replies and the 12 newest posts, each a link onto the board; wider, NEW POST and
    the chosen post read beside the list (choosing it marks it read, as opening it on the board does); big, the boards
    (FEED, STREAMS, ACTIVITY), the sorts (NEW, HOT, TOP, MOST REPLIES) and a search line too. `?forum=1` opens it.
  - MEDIA (step 5): small, what is playing (the floating player first, else the music bar, with PLAY or PAUSE) and your
    playlists, with a search line that searches MEDIA on its page; wider, the newest finds with pictures beside them;
    big, a screen of finds with MORE, the live rooms, and the search run in the window. `?mediawin=1` opens it.
  - ACCOUNT (step 6): small, your card (picture, name with its lamp, the status line you wrote, ONLINE NOW), your
    notifications (the bell's own list) and SIGN OUT; wider, PREFERENCES' constitution and theme switches and RESET
    LAYOUT; big, the account page's own parts (EDIT PROFILE, VIEW PROFILE, the details, your board activity, PRIVACY). A
    guest gets one card whose LOG IN goes to the page. Never in it, at any size: a password field, the Google link, the
    danger zone, the lost account (`ACCOUNT_PAGE_ONLY`): a window over any page is the wrong place for the keys that
    change how you get in or end the account. `?accountwin=1` opens it.
  - A window that shuts to move the page (OPEN IN OS, a search sent to the page) leaves the address to that move: it
    never spends its own word after it.

## VISITOR and OPERATOR (SPEC-visitor-operator.md, 2026-12-05)
A newcomer gets the same desktop pared down: COMIC, BOARD, ROOMS, YOU on the dock and the top bar, then [ FULL DESKTOP ].
Everyone else keeps today's (OPERATOR). Who is which: `app/lib/ui/visitor-mode.ts`; the mark on `<html>`:
`visitor-mode-store.ts`; what VISITOR hides: the block headed VISITOR in `globals.css`.
- **A new module, dock button or side-panel part is hidden in VISITOR unless it is added.** The four places are the list
  (`VISITOR_PLACES`); a new thing in the side panel outside the SHELF needs a line in that `globals.css` block.
- Hidden, never removed: every address still opens in VISITOR.
- The server always draws OPERATOR. Anything VISITOR shows that OPERATOR doesn't is drawn by React after the page wakes.

## Constitutions (SPEC-constitution.md, 2026-12-01)
The Gnorp window above is ORIGINAL, the default. A reader can make the surfaces of something else in PREFERENCES
(LIQUID GLASS, DITHERED, BEVEL, PHOSPHOR, BLUEPRINT, RISOGRAPH, SOFT PLASTIC); the theme still picks the colours and the
background still shows. Design for ORIGINAL and build from the house pieces (`.frame`, `.key`, `FIELD`, `KEY_FOCUS`,
`data-surface`): a component made of them is drawn in every material for free, and one that draws its own border,
shadow or fill is not. Words on a see-through surface still keep 4.5:1 over the worst background. How to change one:
`docs/theming.md`, "Constitutions".

## Readability floors
- Text contrast 4.5:1 or better in both themes (`check-themes` holds the token pairs; `npm run contrast`
  measures a real page in both themes; `--constitution all` reads it in every material too).
- Phone tap targets 44px or more. Every screen works at 390px with no sideways scroll.

## Checking visual work
- Take screenshots at desktop (1440) and phone (390) width and compare them against what was asked for,
  in the dark theme first. List the differences and fix them.
- Run `npm run capture` then `npm run audit`, and `npm run contrast` for colour changes.
