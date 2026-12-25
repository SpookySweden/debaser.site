# SPEC: THE DOCK (modular buttons along the bottom, curated windows, pop-out window keys) (Luke, 2026-12-02)

Draft by the coordinator from Luke's interview. The DOCK lane commits it as `SPEC-dock.md` in its first push, word for word,
fixing only facts it finds wrong in the code (and saying so).

## Luke's words
2026-12-02, typed to the coordinator: "the buttons along the bottom for room and window and player , rework the ui like this
to be modular buttons, rename window to "os" and add a few more like media, forum, account, etc and have them each open
uniquely curated windows suiting to their purpose and contents, os remaining as the old way. windows remember how they are
resized by the user, make the buttons on the top right of the window much more neat and graphical and suiting with each theme
and consistitution, have them pop out somewhat sometimes of the window to be looking modular, be creative and persist with
this in a multi step process, interview me regarding the plan, use all the tools available that weve set up."

The interview, 2026-12-02, in the box (question, then his answer, word for word):
- Which others go on the row (COMMS / USERS / ARCADE / FILES offered): "modulos, to select more"
- What 'modular' means (your own row / fixed + hideable / fixed set): "Fixed + hideable"
- What's inside MEDIA, FORUM, ACCOUNT windows: "Grows with its size (Recommended)". The option read: "Each is purpose-built and
  shows more as you make it bigger. FORUM small shows the newest threads and unread replies. Wider, it adds a preview and NEW
  POST. Big, it's nearly the full forum. It remembers the size you left it at. A key on each opens the full page in OS."
- How the window keys look (glyph tiles / tiles with my drawings / code-drawn pictograms): "find the best combination to fulfil
  the request, bend the rules if needed be creative and persist make it look fantastic and modular"
- The bend: "Pixel-block marks, swappable (Recommended)". The option read: "Code builds the window keys' marks (close, fold,
  maximise, pop out, and any new ones) from tiny blocks on a pixel grid, the way the player's TV is built from voxels. They come
  in each theme's inks and each constitution's material, with a 1-pixel glint and shadow so they look chunky and physical.
  Each is also a slot, so your own drawing replaces it whenever you make one. Only the window keys; written into your art
  rules as your exception."
- When keys pop out (window in use / only when pointed at / always): "Only when pointed at"
- MODULES on the row: "Opens MODULES with a ROW part (Recommended)". The option read: "It opens today's MODULES window, which
  gets a new part: every possible row button, each ticked on or off (COMMS, USERS, ARCADE, FILES, LEAGUEBOT, SEARCH...). The
  core row (OS, ROOM, PLAYER, MEDIA, FORUM, ACCOUNT) is fixed in order, and each can be hidden."
- Where the size memory lives: "Your account (Recommended)". The option read: "The same way docked windows already work: your
  sizes follow you to any computer you sign in on, and guests keep them in their browser. The new windows join that store.
  I'll check whether any database change is needed, and ask you first if so."
- Where the row sits (bottom-left strip / centred dock / down the left edge): "Centred dock". The option read: "A dock in the
  middle of the bottom edge. Buttons grow slightly when pointed at."
- Row buttons get pixel marks too: "Yes, the row too (Recommended)". The option read: "Each row button is a chunky tile with a
  small pixel-block mark plus its word (OS, MEDIA...), so the row and the windows match. Each mark is a slot your drawing can
  replace. This widens your exception from the window keys to the row buttons, and only those."

## What exists (2026-12-02, read by the coordinator's scout; check before building)
- Bottom controls are three separate things today: `CornerShelf.tsx` (`[ ▲ WINDOW ]` when the site window is hidden, calls
  `setSiteHidden(false)`; a slot for `OwnRoomDoor`'s `[ ▲ ROOM ]` from `WatchWindow.tsx:407-421`), `FoldedRoomKey`
  (`WatchWindow.tsx:430-444`), and MusicPlayer's folded tile `[ ♪ PLAYER ]` / `[ ♪ PLAYING ]` / `[ TV STREAM ]`
  (`MusicPlayer.tsx:243-256`). `Taskbar.tsx` was deleted 2026-11-30; `--bottom-bar` is only a reserved height.
- The site window: `SiteWindow.tsx`, hidden via `app/lib/ui/site-hidden.ts` (`debaser.shell.hidden.v1`), FILL/SHRINK/HIDE in
  `FullWindowKey.tsx`. "OS remaining as the old way" = exactly this: the site window with its page tabs, FILL and HIDE.
- Window frames: `DockWindow.tsx` (title keys ⇲ detach :355, caller `titleKeys`, `[ _ ]` :366, `[ □ ]/[ ❐ ]` :379,
  `[ × ]` :395), `PopoutWindow.tsx` (`[ × ]` only, :122-137, no size memory), `RoomFloatChrome.tsx` (no keys). Class strings
  in `app/lib/ui/controls.ts` (TITLE_BAR, WINDOW_TITLE_BAR, TITLE_BAR_BUTTON); `.key`, `.title-line`, `.title-window` in
  `app/globals.css`; constitutions in `app/theme/constitution.css` (`data-surface="window"`); 19 themes in `themes.ts`.
- Size memory: `app/lib/ui/window-layout.ts` (per screen bucket), `WindowLayoutHost.tsx`, guests
  `debaser.windows.guest.v1`, accounts `app/lib/windows/repository.ts` + mock. Docked windows only. `SPEC-windows.md`.
- Pages, not windows: MEDIA `/media`, FORUM `/forum`, ACCOUNT `/account` (and COMMS, USERS, FILES, STREAM). No MEDIA, FORUM
  or ACCOUNT DockWindow exists. MODULES: `ModulesWindow.tsx` + `app/lib/ui/modules.ts` / `modules-slot.ts`.
- Art: `app/lib/ui/art/slots.ts` (`ART_SLOTS`), `SpriteSlot.tsx`, `ArtMark`; glyphs in `app/lib/ui/icons.ts`. The player's
  TV voxel exception in `.claude/rules/art.md` is the model for the new one.

## What Luke will see
1. THE DOCK: a centred dock along the bottom edge of the desktop site. In order: OS · ROOM · PLAYER · MEDIA · FORUM · ACCOUNT
   · MODULES, then any extra buttons ticked on in MODULES. Each button is a chunky tile: a small pixel-block mark plus its
   word. A button grows slightly when pointed at. A button whose window is open has a lit mark under it, and pressing it
   again folds that window. The dock replaces the corner shelf, the folded room key and the player's folded tile. Their jobs
   all live on the dock now: OS = today's WINDOW (show or hide the site window, the old way), ROOM = today's ROOM door /
   folded room, PLAYER = today's folded player tile (PLAYING / STREAM states kept). When the music bar is open, the dock sits
   just above it.
   **The fold key** (Luke, 2026-12-25: "tabs like the media tab here should have a collapse button, which saves your
   place"). Every window with a dock button (MEDIA, FORUM, ACCOUNT, ARCADE, MUSIC, QUEUE, HISTORY, DESK, SEARCH, MODULES)
   has a `[ _ ]` in its title line, before the fill key. Folding, by that key or by the dock button, puts the window out of
   sight as it is: size, spot, search, filters, open item and scroll. The button, or anything that opens it on something new
   (an address, Ctrl+K, MODULOS), brings it back; `×` closes it and it then opens fresh. The bar under its button is solid
   while open and broken into dots while folded, and the button's name says which; an unticked button stands while its
   window is folded. A folded window rests (no timers it can do without, nothing more read, no previews; a game played alone
   waits), is out of its group's drags, and ESC passes it by. It lasts for the visit: after a reload it is shut, and nothing
   pops up. Rooms keep their own fold; phones keep their sheets. Code: `app/lib/ui/folded-windows.ts`, `resting.ts`.
2. FIXED + HIDEABLE: the core six and MODULES are in a fixed order. Each core button except MODULES can be hidden (from
   MODULES' ROW part; MODULES itself always stays, so nothing can be lost). The dock remembers per account.
3. MODULES ROW part: today's MODULES window gets a ROW part listing every possible dock button, each ticked on or off. Core:
   OS, ROOM, PLAYER, MEDIA, FORUM, ACCOUNT. Extras: COMMS, USERS, ARCADE, FILES, LEAGUEBOT, SEARCH, plus any other window
   that exists (music, queue, history, desk...). Extras sit after the core in MODULES' list order.
4. CURATED WINDOWS THAT GROW: MEDIA, FORUM and ACCOUNT each open a new purpose-built window (a DockWindow, so it snaps, groups
   and maximises like the rest). Each shows more as it gets bigger, at three sizes:
   - FORUM: small = newest threads and your unread replies; wider = adds a preview of the chosen thread and NEW POST; big =
     nearly the full forum (boards, threads, replies).
   - MEDIA: small = what's playing now, your playlists, a search line; wider = adds the newest finds with pictures; big =
     nearly the full MEDIA stream.
   - ACCOUNT: small = your card (name, picture, status), notifications, sign out; wider = adds theme and constitution
     switches and your windows' reset; big = nearly the full account page.
   - Each has a key that opens the full page in OS. Extras (COMMS, USERS, ...) open their existing window or page until they
     get their own curated window (later cards).
5. SIZE MEMORY: every window remembers how it was resized and where it was, per account on any computer, guests in the
   browser. The new windows join `window-layout.ts`. PopoutWindow gains the same memory.
6. THE WINDOW KEYS: the top-right keys of every window (close, fold, maximise/restore, pop out, and caller keys) become
   chunky tiles carrying pixel-block marks. Each theme gets its inks; each constitution gets its material (glass, paper,
   plastic...), with a 1-pixel glint and shadow. They sit flat in the title line until pointed at. Then the key tab rises out
   above the window's top edge with a short springy step, and the pointed key lifts further. None of that motion happens with
   reduced motion.
7. THE MARKS: code builds each mark (close, fold, maximise, restore, pop out, and the dock's OS, ROOM, PLAYER, MEDIA, FORUM,
   ACCOUNT, MODULES and extras) from plain blocks on a small pixel grid, in the house inks from the tokens. Each is also an art
   slot, so Luke's drawing replaces it the moment he adds one. `npm run art` lists them.

## Fixed (decided; don't reopen)
- The art exception (Luke's words above) is written into `.claude/rules/art.md` in the first push that draws a mark, word
  for word. It covers only the pixel-block marks of the window keys and the dock buttons. They are never a character, never a
  scene, and nothing else is made that way.
- Desktop first: the dock and the new keys are desktop only. Phones (390 wide) must not break or scroll sideways; /m (the
  phone layout, ANDROID's lane) is untouched.
- No database change without Luke's OK. If the account window store can't hold the new windows' ids or the dock's hidden
  set as it is, stop and bring the coordinator a plain-English description.
- Mock and Supabase repositories both get any new store fields.
- Speed: no layout jump on load (the dock's space is reserved from the first paint); hover motion is transform-only.
- Accessibility: every key is a real button with its full word as its name; keyboard focus shows the focus ring; the pop-out
  also shows on keyboard focus; contrast 3:1 in all 19 themes (check-focus-ring's way).
- The keyboard (Luke, 2026-12-23: "Dock as one stop too"): the whole dock is one Tab stop, OS the first time and then the key last used;
  the arrows walk its keys round and round, ENTER and SPACE press. The arrows walk only when TAB brought the keyboard there; after a click they stay the page's (`app/lib/ui/bar-roving.ts`).

## Steps (each its own push: lines and a 1366 picture to the coordinator, then its word)
1. THE DOCK: the centred dock with OS (renamed from WINDOW, same job), ROOM, PLAYER (their jobs moved, old shelf and tiles
   gone), MEDIA/FORUM/ACCOUNT opening their pages in OS for now, MODULES, hideable, and the MODULES ROW part. Marks shown as
   glyphs (from `icons.ts`) until step 2.
2. THE MARKS + THE KEYS: the pixel-block mark builder, the art slots, the art.md exception; the window keys' tiles,
   materials, and pop-out on pointing in every DockWindow, PopoutWindow and RoomFloatChrome; the dock's marks.
3. SIZE MEMORY for PopoutWindow, plus the store fields for the dock's hidden set (or a database question).
4. The FORUM window (three sizes).
5. The MEDIA window (three sizes).
6. The ACCOUNT window (three sizes).
7. Polish round: Luke looks at it, and the coordinator boxes what he wants changed.

## Proof
Each step gets a check with an assert per behaviour, red first with a deliberate bug. Then: a local drive on a mock server
(press each dock button, hide and unhide, the MODULES ROW part, resize, reload, the size kept); capture + audit; a 1366 picture
per theme family; phone 390, one look. Then verify, checks:changed, verify:clean, push on the word, deploy-status, read.

## Facts the code proved different (the DOCK lane, step 1, 2026-12-02)
The text above is the coordinator's draft, word for word. What the build found:
- The dock's hidden set needed no new store field and no database change: it rides inside the MODULES choices
  (`ModuleChoices.dock`, `app/lib/ui/modules.ts` and `dock.ts`), which already save to the browser (`debaser-modules-v2`)
  and to the account (`user_modules.choices`, a jsonb object under 2 KB; every tick and colour changed at once is well under
  1.5 KB, `Temp/check-dock.cjs`). The mock store (`modules-slot.ts`) holds it the same way. So step 3 is PopoutWindow's
  size memory only.
- The step 1 glyphs live with the dock's list (`app/lib/ui/dock.ts`); `icons.ts` holds none that fit. ROOM and OS already
  had Luke's slots from R1201-33 (`mark-tv`, `mark-globe`, `app/lib/ui/corner-shelf.ts`), so they wear those, showing the
  glyph until his drawing exists; PLAYER wears the TV while a stream is on, as the folded tile did.
- The old keys' `data-*` hooks (`data-room-shelf-key`, `data-own-room-door`, `data-restore-window`, `data-corner-shelf`)
  ride on the dock's ROOM and OS buttons, so every drive that pressed the old keys presses the dock.

## Facts the code proved different (step 2, the marks and the keys, 2026-12-04)
- RoomFloatChrome has no keys to change: BACK, FULL and GO LIVE came off it on Luke's word (2026-11-16), so step 2 changes
  every DockWindow and PopoutWindow key. The floating player's own `[ POP OUT ]` and `[ × ]` (`FloatingPlayer.tsx`) are its
  own bar, not a window's title line, and stay words for now (a candidate for step 7).
- OS and ROOM keep the slots they already had (`mark-globe`, `mark-tv`); their pixel marks stand in until those land. The
  other 15 dock marks and the 5 window key marks are new slots (`mark-dock-*`, `mark-key-*`), all 2x.
- A raised key keeps the place it rose from as part of itself (unseen), or the key you pointed at would rise out from
  under the pointer and drop its own lift.
- Short screens (found by LEAGUEBOT, 2026-12-04: the always-there dock took 77 px off every window at 1366x768). Luke,
  2026-12-04, to "On a short screen like a 1366x768 laptop, the always-there dock takes 77 px off every window. How should
  the dock behave on short screens?": "Tuck away (A)". Built in step 2: under 800 px tall the dock reserves nothing and
  tucks to a lip above the bar, rising over the windows when pointed at or tabbed into (design.md, The dock). Proved by
  drive-dock's short-screen step, red first with the tuck taken out (site window 492 px against 569 px with no dock).
- "Pop out somewhat sometimes": windows may sit flush under the top bar (YOUR ROOM opens there), and the bar stands over
  them, so keys risen there were half hidden (the drive caught it, red: the bar over the top of all three keys). Under the
  bar the keys now stay in the title line with their plate; with room above they pop out. And a risen key stood on the
  window's top resize grip, which took the press: the keys now stack above the grips.

## Facts the code proved different (step 3, size memory, 2026-12-04)
- No database change: the memory rides inside the window layouts the account already saves (`window_layouts.layouts`, a
  jsonb object held under 64 KB by its own constraint), as a `popouts` part of each screen shape's layout, beside the
  docked windows' boxes (`app/lib/ui/window-layout.ts`). The mock store and a guest's browser hold it the same way.
- PopoutWindow had no resize at all before, only a drag, so "remember how they are resized" first gave every pop-up the
  eight grips DockWindow has (`POPOUT_GRIPS`), with a smallest size of 280 x 160.
- Pop-ups are named by their title, and some titles change (a person's name, a game's): those pass `rememberAs` for one
  name, and the store keeps at most 40 names (`POPOUT_MEMORY_MAX`), the least recently moved dropping first, so the saved
  layout stays small. Proof: Temp/check-window-layout.cjs (red first with the reader and the loader planted out) and
  drive-dock's pop-up step (local mock: red 9 passed, 2 failed with the memory read switched off; green 11 passed).

## Facts the code proved different (step 4, the FORUM window, 2026-12-04)
- "Boards" are the board page's tabs: the forum has no boards table, its kinds of post are FEED, STREAMS and ACTIVITY (the
  GALLERY is a way of looking, left to the page), read through the board's own filter (`selectBoardThreads`).
- The board page (`ForumBoard.tsx`) can't be drawn inside the window: it reads and writes the address (its tab, sort, tags
  and `#thread-` jumps), so a second copy would fight the page. The window draws the board's own post card and composer and
  keeps its choices to itself; OPEN IN OS is the way to the whole board.
- The same post on the board and in the window would have had two elements with one page id (`thread-<id>`,
  `comment-<id>`, `reply-<id>`), so the board's jump links could land in the window. The window's copies wear a prefix
  (`forum-window-`, `ForumIdScope.tsx`), read by the post card, its replies and the private record row.
- FORUM on the dock is lit only while its window is open, not while the board page is up (the page and the window are now
  two things); MEDIA and ACCOUNT keep lighting for their pages until their windows land.
- OPEN IN OS is a link, not a button: with the board already up, a router move to `/forum#thread-<id>` fires no
  `hashchange`, and the board hears only a press on a link to one of its posts (its own click listener). As a link it opens
  the post on the board from any page, the board up or not (drive-dock step 12, both ways).
- The mock board ships empty (its placeholder posts were taken out long ago), so the drive files three posts of its own in
  the mock forum's store before the page loads, as drive-desk-search does.
- A window that shuts to move the page (OPEN IN OS) must not spend its own address word after that move: its shutting
  ran `router.replace` on the old page and undid the link (step 4 review). The window notes it is leaving for the page
  and leaves the address to that move. The post form's own ids (title, words, filing, picture, the form) wear the
  prefix too, so the board's NEW POST and the window's can be open at once.

## Facts the code proved different (step 5, the MEDIA window, 2026-12-04)
- The MEDIA page's stream (`WebStream`) can't be drawn in the window: it writes the address, keeps one copy of its
  place in a module and listens to the whole document. The window reads the MEDIA repository itself (the newest finds,
  a search run in place when big) and draws the parts other windows already share: the queue window's playlists
  (`QueuePlaylists`), the live rooms (`WebLiveRooms`), MEDIA's kind marks and its own link allow-list (`rowAddresses`).
- `?media=` is already the stream room's word, so the window's is `?mediawin=1`.
- "The newest finds with pictures" (the wider size) are only rows with a thumbnail, six at most; the big window shows
  every row, a screen (12) at a time with MORE.
- Small and wider searches go to MEDIA's own search on the page (the site window), and the window shuts; only the big
  window searches in place, and its OPEN IN OS carries the words to the page.
- MEDIA on the dock lights only while its window is open, as FORUM does; the MEDIA page being up lights nothing.

## Facts the code proved different (step 6, the ACCOUNT window, 2026-12-04)
- The account page's security parts stay on the page (the coordinator, 2026-12-04: "password, the Google link, delete
  account and the lost-account window stay on /account, reached by OPEN IN OS, never in the floating window"). So the
  big window is "nearly" the page: EDIT ACCOUNT (name, email, password, the Google link), the danger zone and the PRIVACY
  tab's history, thumbs and tab lists are the page's. A guest's sign-in form has a password field and the lost-account
  line, so the window's guest card only goes to the page.
- "Status" on the card is the line the account wrote for itself (`profile.status`), with the lamp's ONLINE NOW beside
  it: the two are different things on this site (`app/lib/profile/types.ts`).
- The theme and constitution switches are PREFERENCES' own (`ThemeList`, `ConstitutionChoice`, now exported), so the
  window and PREFERENCES can never disagree; the windows' reset is the layout store's `resetLayout`.
- The window reads only what the page and PREFERENCES read and stores nothing new: the session (auth repository), the
  profile (profile repository), the bell (notifications repository), presence, the board (forum repository), the
  privacy switches (profile repository), the theme and constitution slots, the window layouts. Each has its mock and
  its Supabase repository already; nothing of either changed.
- `?account` was free, but `accountwin` matches MEDIA's `mediawin`, so the window's word is `?accountwin=1`.
- ACCOUNT on the dock lights only while its window is open, as FORUM and MEDIA do; the account page lights nothing.
