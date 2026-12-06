# SPEC: profile pages (R1205-11, PROFILE PAGES)

Status: **answered, ready to build** (Luke's four answers, 2026-12-05, under "Decisions" at the end). Nothing is
built yet, and no database change is made until he OKs the one migration (push 2). Written 2026-12-05 by the scout
session profile-pages-spec (Opus 5.5). Reuse research: `I:\DEBASER\sessions\reuse-cards\R1205-11.md` (the builder
commits it as `docs/catalogue/cards/R1205-11.md`).

## Luke's words (2026-12-05, typed, word for word)
"also, another feature is that i want the profile customization screen to be a bit more like steam but even more modular
and customizable allowing a lot more empty space for the backround theme, people also choose wether their own or the
profile owners theme displays when they look at a profile, along with the profile music autoplaying, the profile host can
also enable / disable this on their end, enabling only if enabled on both ends."

## The three parts, in one line each
1. **A modular profile.** The owner places blocks (picture, song, bio, letters, room...) on a grid and leaves as much
   empty space as they like; the empty space is see-through, so the background shows.
2. **Whose look.** A profile can carry its owner's look (theme, material, background). Each viewer chooses whether
   profiles show the owner's look or their own.
3. **The profile song autoplays** only when the owner allows it AND the viewer has it on.

## What exists today (mapped 2026-12-05)
- **The page**: `app/profile/[userId]/page.tsx` -> `app/components/PublicProfileWindow.tsx` (560 lines), inside the main
  `SiteWindow`, whose body is solid paper (`bg-paper`). Fixed order, top to bottom: the name line (EDIT PROFILE for the
  owner; LIVE WATCH, ADD TO LETTER and the red [ ! ] REPORT/BLOCK for visitors); the one comment menu; the picture
  (212 px column) and the song (`ProfileTrackPanel`) side by side, each with its comment thread; the comment wire
  (`ProfileWire`); country flag and tags (`ProfileTagList`); bio; the status bar (`ProfileStatusBar`); then, under the
  window's section, board activity (`ProfileBoardActivity`), letters (`ProfileLetters`), playlists (`ProfilePlaylists`,
  R1201-42, live), comments (`CommentsSection` in the same file) and the character room (`ProfileRoom`).
- **The phone** (`/m/profile/<id>`, `app/components/phone/PhoneProfile.tsx`) uses the same `PublicProfileWindow`,
  stacked in one column.
- **The customiser**: `ProfileCustomiserWindow.tsx` (820 lines), three tabs PROFILE (picture, song, name, bio, name
  colour, tags; `ProfileCustomiser*Tab.tsx`), CHARACTER, PRIVACY. Opened from EDIT PROFILE on the page, the side panel,
  the ACCOUNT page and the dock's ACCOUNT window (THE DOCK lane changed it on 2026-12-04, step 6). It edits *content*;
  nothing about the page's arrangement can be changed today.
- **There is no profile theme today.** A "look" on this site is three of the viewer's own settings: THEME (19 colour
  themes, `app/lib/ui/theme-slot.ts`, `themes.ts`), CONSTITUTION (8 materials, `constitution-slot.ts`) and BACKGROUND
  (`backdrop-slot.ts`, knobs in `app/lib/backdrops/store.ts`, saved to `user_aquarium`). Theme, material and background
  are saved per browser and to the account (`user_settings`, readable by its owner only), so nobody else can read
  another person's look today.
- **The profile song**: one song per account with a version history (`profile_song_versions`, `PublicProfile.song`),
  played by pressing its key (`ProfileTrackPanel` -> `player.play(..., { origin: 'profile' })`). Nothing autoplays. The
  player is site-wide and keeps playing when you leave the page.
- **Storage**: `app/lib/profile/types.ts` (`PublicProfile`, `ProfileRepository`), the mock store
  `mock-profile-repository.ts` (browser storage, `debaser.profile.mock.v1`) and `supabase-profile-repository.ts`, which
  reads an explicit column list (`PROFILE_COLUMNS_FOR_ANYONE`, `PROFILE_COLUMNS_WITH_A_SESSION`), so new columns are
  added to that list as well as to the table.
- **Browser sound rule**: `app/lib/watch/sound-gate.ts` already knows whether this tab may make sound yet (a browser
  refuses sound until the person has pressed something on the site).

## 1. The modular profile

### What Luke will see
- On a profile, the window's body is see-through: the background (STARFIELDPLUS, AQUARIUM, FLUID...) shows behind and
  between the blocks. The title bar and the status bar at the foot stay.
- The page is made of **blocks**: each a small panel in the house style (the current constitution's material: glass,
  bevel, dithered...), with a thin title line naming it (PICTURE, SONG, LETTERS...). Text inside a block keeps the 4.5:1
  contrast rule in every theme, because the block, not the empty space, carries the text.
- The owner has **[ EDIT LAYOUT ]** beside [ EDIT PROFILE ] on their own profile. Pressing it turns the page itself into
  the editor (what you see is what visitors get): a faint dotted grid appears over the empty space (a dotted line is
  allowed by the art rules), each block can be dragged by its title line and resized from its corner, and a
  **[ + BLOCK ]** key lists the blocks not on the page yet. A block's own **[ x ]** takes it off the page (its content
  is kept; only its place goes). **[ SAVE LAYOUT ]**, **[ CANCEL ]** and **[ START AGAIN ]** (back to the default
  arrangement) sit on a bar at the top. Leaving with unsaved moves asks first (the customiser's rule,
  `unsaved-changes.ts`).
- Blocks snap to the grid and never overlap, and **nothing packs upward**: a gap the owner leaves stays a gap. That is
  the "lots of empty space" part, and it is what makes this more modular than Steam (Steam stacks showcases in one
  column with no gaps).
- Keyboard and fine control: a selected block has small MOVE and SIZE keys (◂ ▸ ▴ ▾, WIDER, NARROWER, TALLER, SHORTER),
  so the layout can be made without dragging.

### The grid (Luke, 2026-12-05: "Free grid (Recommended)")
- 12 columns across the window's width, rows of a fixed height (about 40 px). Up to 60 rows tall (about 2400 px), so a
  page cannot grow forever. Up to 24 blocks.
- Each block kind has a smallest and largest size (the room needs width; a picture can't be squashed to a line).
- When the window is narrower than about 900 px (a small SiteWindow, or the phone), blocks stack in one column in
  reading order (top to bottom, then left to right), the empty space dropped. The phone never shows the editor (as with
  CHAR on the phone, Luke's Q10 2026-12-04).
- Screen readers and the keyboard's Tab order follow the same reading order.

### Blocks at first (Luke, 2026-12-05: TEXT BOX, SHOWCASE and PICTURE FRAME; not FEATURED POST)
Every piece on today's page becomes a block, so no profile loses anything:

| Block | What it holds | Notes |
|---|---|---|
| NAME CARD | name in its colour, status line, flag, the owner's EDIT keys; for visitors LIVE WATCH, ADD TO LETTER and the red [ ! ] | **Always on the page, can be moved, never removed or covered**: REPORT and BLOCK must always be reachable |
| PICTURE | the drawing and its comments | today's left column |
| SONG | the track, its versions and comments | today's right column |
| COMMENT WIRE | the crawling line of remarks | |
| COMMENTS | the folded comments list | |
| TAGS | tags others gave (the owner's switch still hides them) | |
| BIO | the owner's words | |
| BOARD ACTIVITY | their threads and replies | |
| LETTERS | their letters (public ones for visitors) | |
| PLAYLISTS | their public playlists (R1201-42) | |
| ROOM | the character room | wide by nature (min 8 columns) |

New blocks in the first round, Luke's pick (none draws anything; each shows things people already made or typed):
- **TEXT BOX**: a titled box of the owner's own words (Steam's "custom info box"). Plain text, same length limit as the
  bio (400), reported and hidden like any comment. The owner may place several (up to four; reporting as built in 5a:
  "Settled by default" under Decisions).
- **SHOWCASE**: up to 4 things from the site picked by the owner (a file from FILES, a book, a song, a post), shown as
  their existing cards. Pictures in it are files people uploaded, never code-drawn. Anything public may be picked,
  other people's things included (Luke, 2026-12-06: "Anything public"); a pick that is gone, hidden or no longer public
  isn't shown to visitors and reads GONE for the owner (Luke: "Hidden, owner sees GONE (Recommended)"). Decisions, push 5b.
- **PICTURE FRAME**: one more of the owner's own uploaded pictures, framed, with no comments. It has its own
  [ FILE A PICTURE ] (Luke, 2026-12-06, Q2 B), which files a picture without making it the main one.
Not picked (2026-12-05): **FEATURED POST** (one of their forum posts, opened in place). Not built; a later idea.
Later ideas, not in this SPEC: FEATURED POST, guestbook-style blocks, a friends block, a "now playing in my room" block.

### The default layout
A profile nobody has arranged (every profile at first) gets the default: today's page, opened out. NAME CARD top left,
PICTURE under it, SONG beside them; WIRE across; TAGS, BIO, LETTERS, PLAYLISTS, BOARD ACTIVITY, COMMENTS in a loose
two-column arrangement with gutters of empty space; ROOM across the foot. No stored row is needed for it, so existing
profiles change look the day push 1 lands and nobody has to do anything.

### Where the editor lives
On the page itself (EDIT LAYOUT), not inside the customiser window: arranging blocks needs the real page and its
background behind it. The customiser keeps the *content* (picture, song, words, character, privacy) and gains a LOOK tab
(part 2) and the autoplay switch (part 3). A visitor never loads the drag library: the saved layout is drawn with plain
CSS grid, and the editor's code loads only when the owner presses EDIT LAYOUT.

## 2. Whose look

### What Luke will see
- The customiser gains a **LOOK** tab: THEME, MATERIAL and BACKGROUND pickers (the PREFERENCES ones, reused), starting
  filled with whatever the owner wears now, and **[ USE WHAT I'M WEARING ]** to copy their current look again later.
  Saving it makes it the profile's look. A profile whose owner never saved one has no look of its own: every viewer sees
  their own (decided default; easily changed).
- On every profile with a look, a small key on the NAME CARD: **[ THEIR LOOK | MY LOOK ]**. It flips the viewer's one
  setting for all profiles (and says so on hover). PREFERENCES gets the same switch as a row: ON PROFILES: THEIR LOOK /
  MY LOOK. Guests get it too (kept in their browser).
- With THEIR LOOK, the whole screen wears the owner's theme, material and background (with the owner's background
  knobs) while the profile is open, the dock and top bar included, the way Steam colours the whole profile page. Leaving
  the profile puts the viewer's own look back. **The viewer's saved look is never changed** by visiting: the borrowed
  look is worn, not saved, and never sent to the account.
- No flash: the server already knows the profile's look, so the page can start in it when the viewer's setting is THEIR
  LOOK; where that cannot be done (an in-site move between profiles), the change cross-fades, and with reduced motion it
  simply switches.
- A background the viewer's browser can't run falls back the way it does today in PREFERENCES.

### Default for new viewers: THEIR LOOK (Luke, 2026-12-05: "The owner's look (Recommended)")
Customising a profile is pointless if nobody sees it; one press on any profile, or the PREFERENCES row, turns it off for
good.

## 3. The profile song autoplays (both ends)

### The switches
- **Owner**: in the customiser's PRIVACY tab, **PLAY MY SONG TO VISITORS** (on/off). Saved on the profile.
- **Viewer**: in PREFERENCES (and as a small key on the SONG block), **PLAY PROFILE SONGS WHEN I VISIT** (on/off). Saved
  to the viewer's account (or browser, for a guest).
- The song plays by itself **only when both are on** and the profile has a song filed. Either off: nothing plays; the
  SONG block's play key works as today.

### The rules (decided defaults, safe and easily changed)
- **Never interrupts what the viewer started.** If the viewer is already playing something they chose (a song, a
  queue, a room), the profile song does not start; the SONG block's key glows and reads PLAY THEIR SONG instead.
- **One autoplayed song replaces another.** Moving from one profile to the next, a song that started by itself is
  replaced by the next profile's (or stops, if the next profile has none or a switch is off), so browsing profiles never
  piles songs up.
- **Leaving the profile stops an autoplayed song** unless the viewer touched it (paused, skipped, turned it up, pressed
  its key): then it is theirs and carries on like any song they chose.
- **Not on your own profile** (you'd hear yourself every time you edit).
- **Browser rule**: if the tab has had no press yet (arrived from an outside link), the song waits and the SONG block
  says PRESS ANYWHERE TO HEAR; the first press starts it (`sound-gate.ts`, as rooms do).
- It plays as a single from that profile (the player bar names it as today: THE PROFILE OF ...), never added to the
  viewer's queue. Whether an autoplayed song counts as a play (play counts, HISTORY, FOR YOU) is decided at push 4:
  recommended, it counts only once the viewer touches it or lets it play to the end, so autoplay can't inflate counts
  (the builder checks how plays are counted today in `app/lib/audio/` first).
- The player's mute and volume are respected.

### Defaults: owner OFF, viewer ON (Luke, 2026-12-05: "Owner off, visitor on (Recommended)")
The owner's switch starts off, like every switch that shows something of yours to others (`ProfileVisibility`: "Everything
private is off by default"), so nobody's page suddenly makes noise. The viewer's starts on, so an owner who chooses it is
actually heard; any viewer turns it off in one press.

## The database part (plain English; NOT done, needs Luke's OK at push 2)
One migration, re-runnable, adds three things to the existing `profiles` table and nothing else:
- **`profile_layout`**: the owner's arrangement, a small list (which block, where, how big, and a TEXT BOX's words or a
  SHOWCASE's picks). Empty means "the default layout". Size capped (under 16 KB) and shape-checked.
- **`profile_look`**: the owner's chosen theme, material, background and its knobs. Empty means "no look of its own".
  Under 4 KB, shape-checked.
- **`song_autoplay`**: the owner's PLAY MY SONG TO VISITORS switch, off by default.

Who can read and change them: the same as the rest of a profile row today. Anyone who can see the profile can read
them (visitors need them to draw the page); only the owner can change them (the existing "own profile only" rule). No
new table. The viewer's two choices (THEIR LOOK / MY LOOK, and PLAY PROFILE SONGS WHEN I VISIT) go into the viewer's own
settings row (`user_settings`, which exists and only its owner can read), as two new names in `SYNCED_KEYS`: no
database change for those. No data is moved or deleted; existing profiles simply read as "default layout, no look,
autoplay off". The mock store gets the same three fields.

TEXT BOX words are typed content seen by others, so they go through the same moderation as a bio or comment (REPORT;
moderators can hide a block's words). That reuses the existing report kinds; if a new report kind is needed, that is a
small part of the same migration and is said so in the OK request.

## Build order (pushes; each verified, live and read before the next)
1. **Blocks, see-through, the default layout** (no storage, no database). `app/lib/profile/layout.ts` (block kinds,
   sizes, default layout, validation, reading order), `app/components/ProfileBlocks.tsx` (draws a layout with CSS grid),
   `PublicProfileWindow.tsx` split into blocks, `SiteWindow` gains a see-through body for the profile route only.
   What Luke sees: every profile laid out in the new default arrangement over the background. Phone: stacks as today.
   Proof: `Temp/check-profile-blocks.cjs` (reading order, validation refuses overlaps and out-of-grid blocks, the NAME
   CARD can't be dropped; red first), contrast held in all 19 themes x 8 materials (the audit), shot at 1366 and 1920,
   one look at 390 wide.
2. **The migration + saving a layout** (Luke's OK first). The three columns above; both repositories read and write
   them (`PROFILE_COLUMNS_FOR_ANYONE` gains them); `ProfileLayoutEditor.tsx`, the only file that imports
   react-grid-layout (installed through the installs rule: MIT, trusted source), loaded on demand. EDIT LAYOUT, + BLOCK,
   SAVE, CANCEL, START AGAIN, MOVE/SIZE keys, the unsaved-work ask. Proof: a drive on the mock data source (arrange,
   save, reload, the same page as a visitor), a check that a visitor's page never loads the editor chunk, one short live
   read as TEST ACCOUNT A after deploy.
3. **Whose look.** `app/lib/profile/borrowed-look.ts` (wears a look on `<html>` through `applyTheme` and the
   material/background attributes without saving; restores on leave); the customiser's LOOK tab; THEIR LOOK / MY LOOK
   on the NAME CARD and in PREFERENCES (`SYNCED_KEYS.profileLook`); the start-in-their-look script for first paint.
   Proof: a check that visiting profiles leaves the viewer's saved theme/material/background keys byte-for-byte unchanged
   (and the account settings unsent), red first by planting a save; a drive through two profiles and back.
4. **Autoplay.** `app/lib/profile/autoplay.ts` (the both-ends rule and the rules above), the owner's PRIVACY switch, the
   viewer's PREFERENCES row and SONG-block key (`SYNCED_KEYS.profileAutoplay`), the PRESS ANYWHERE TO HEAR wait. Proof:
   `Temp/check-profile-autoplay.cjs` over the whole matrix (owner on/off x viewer on/off x song/no song x something
   already playing x own profile x autoplayed-then-next-profile x leave-with/without-touching), red first; a drive on
   mock with real audio.
5. **New blocks** (Luke's pick, 2026-12-05): TEXT BOX, SHOWCASE and PICTURE FRAME (not FEATURED POST), each with its
   validation in `layout.ts` and moderation for typed words. Then a word with the ANDROID lane that `PhoneProfile`
   stacks the new blocks well (their files, their push). Split in two (coordinator-1206, 2026-12-06: "Q3: YES, split
   into 5a and 5b"):
   - **5a**: the groundwork (a kind may be placed more than once; a block may carry its own content in the layout), up
     to four TEXT BOXes (title 40, words 400, plain text) and one PICTURE FRAME (one of the owner's filed pictures, or
     one filed through the frame's own [ FILE A PICTURE ], Luke's Q2 B). No
     database change: the words and the picture's id live inside `profile_layout`, under the page's 12 KB cap (the
     fullest layout the rules allow is about 6.4 KB). A visitor's [ ! ] on a box files the usual account report through
     the existing path, its form starting with the box's title and words (at most 440 characters).
   - **5b**: SHOWCASE and its picker; plan lines after 5a is live. Luke's answers (2026-12-06): "Anything public" and
     "Hidden, owner sees GONE (Recommended)", with the coordinator's rules (Decisions, push 5b).
     **As built (2026-12-06, commits 90c11f90 + 61257fd6 + 9ea27f56):** one SHOWCASE a page (starts 12 x 9: four cards side by side, each whole), up to four picks of a
     FILES file, a book (the MEDIA page's own book addresses; a book read from the reader's own computer can't be
     picked), a song or a board post, anybody's. The layout keeps `{ kind, id }` and nothing else (`showcase.ts`).
     The editor's slots open the SHOWCASE PICKER (FILES / BOOKS / SONGS / POSTS), which leaves out hidden and banned
     accounts' things and hidden or private posts; a pick is looked up like a visitor's before it goes in. Every view
     asks `GET /api/profile/showcase?p=kind:id` (no-store; 30 look-ups a minute per address; more than four picks or a
     bad id refused before anything is read), which reads as a signed-out guest with the public key only, never the
     viewer's token or the service key (`showcase-guest.ts`); on the mock data source the page asks the browser's own
     stores (`showcase-mock.ts`) through the same `lookUpShowcase`. GONE is `{ kind, id, gone: true }` whatever the
     reason (deleted, hidden, private, banned or hidden maker). Visitors see the rest close up (no slot is drawn, and a
     SHOWCASE with nothing to show is not drawn at all); the owner sees GONE with "EDIT LAYOUT TO REMOVE OR REPLACE IT".
     No database change, no notice, no new access. Proof: `Temp/check-profile-showcase.cjs` (red: 13 plants in
     `Temp/red-profile-showcase.cjs`, among them the rate limit, the four-pick cap and a GONE that says why) and the
     mock drive's part k (`scripts/drive-profile-blocks.cjs --only showcase`, 12 steps, among them that with four picks no card is cut off by the block, pictures to coordinator-1206).

Each push: verify, checks:changed, capture + audit, push on the coordinator's word, deploy-status, read, STATE.md line.

## Files and other lanes
- This work owns: `PublicProfileWindow.tsx`, new `ProfileBlocks.tsx`, `ProfileLayoutEditor.tsx`,
  `app/lib/profile/layout.ts`, `borrowed-look.ts`, `autoplay.ts`, the profile types and both profile repositories.
- Shared, coordinate before touching: `ProfileCustomiserWindow.tsx` (THE DOCK changed it on 2026-12-04; only new tabs
  and a switch are added), `SiteWindow.tsx` (THE DOCK's site window: one see-through option), `PreferencesWindow.tsx`
  (two rows), `settings-bus.ts` (two names), `theme-slot.ts` / `constitution-slot.ts` / `backdrop-slot.ts` (a
  "worn, not saved" entry point each, nothing else changes).
- ANDROID (R1130-71, R1204-23): `PhoneProfile.tsx` keeps stacking; the phone never gets the layout editor.
- R1201-42 (PROFILE playlists store): already live as `ProfilePlaylists`; it becomes the PLAYLISTS block unchanged.
- Name clash to avoid: `Temp/check-profile-layout.cjs` already exists (the one comment control, decisions.md
  2026-12-01); the new check is `check-profile-blocks.cjs`.

## Asset rules
Code draws no art here: blocks are frames, title lines and text in the tokens; the editor's grid is a dotted line
(allowed); pictures in PICTURE, PICTURE FRAME and SHOWCASE are files people uploaded. No icons are made for block
kinds; if Luke wants pictures on the + BLOCK list, each is a slot (`app/lib/ui/art/`) waiting for his drawing.

## Out of scope
Profile backgrounds as uploaded pictures (Steam-style image backgrounds: the site's backgrounds are its simulated ones;
a later SPEC if Luke wants uploads), paid or unlockable themes, animated profile frames, the phone editor, guestbooks
and friends blocks.

## Risks, said once
- Wearing someone else's heavy background (STARFIELDPLUS) costs the viewer's machine a moment on each profile; the
  cross-fade hides it, MY LOOK avoids it.
- Autoplay is the one part people find annoying elsewhere (MySpace). The both-ends rule, owner-off default, never
  interrupting, and stopping on leave are what keep it pleasant.
- A free grid lets an owner make an ugly page; that is their page. The NAME CARD rule keeps REPORT and BLOCK reachable
  whatever they do.

## Decisions
Asked as written by coordinator-1205 and relayed word for word (2026-12-05):
1. LUKE, 2026-12-05, to "PROFILE PAGES: how freely should the owner arrange the blocks (picture, song, bio, letters,
   room...) on their profile?": "Free grid (Recommended)". The owner places blocks on a 12-column grid, drags and resizes
   them freely; gaps stay empty and show the background (part 1, "The grid"). react-grid-layout stays the editor's
   library (the REUSE CARD); dnd-kit, the fallback for a columns layout, is not needed.
2. LUKE, 2026-12-05, to "PROFILE PAGES: when someone opens a profile for the first time, whose look (theme, material,
   background) should they see?": "The owner's look (Recommended)". A new viewer's setting starts at THEIR LOOK; the
   [ THEIR LOOK | MY LOOK ] key and the PREFERENCES row switch it for good (part 2).
3. LUKE, 2026-12-05, to "PROFILE PAGES: the profile song plays by itself only when the owner allows it AND the viewer has
   it on. Which way should the two switches start?": "Owner off, visitor on (Recommended)". PLAY MY SONG TO VISITORS starts
   off for every owner (song_autoplay defaults to false); PLAY PROFILE SONGS WHEN I VISIT starts on for every viewer,
   guests included (part 3).
4. LUKE, 2026-12-05, to "PROFILE PAGES: every part of today's profile becomes a block. Which NEW blocks should the first
   round add?": "TEXT BOX (Recommended), SHOWCASE (Recommended), PICTURE FRAME" (not FEATURED POST). Push 5 builds those
   three; FEATURED POST moves to later ideas.

### Push 5a's two questions (Luke, 2026-12-06 14:44Z, through coordinator-1206: "1a 2b")
- **Q1, reporting a TEXT BOX: A.** No database change: a small [ ! ] on a box files the usual account report with the
  box's words copied in (at most 440 characters, through the existing report path); no hide for one box.
- **Q2, what a PICTURE FRAME holds: B.** The frame lists the owner's filed pictures (P1, P2, ...) AND has its own
  [ FILE A PICTURE ]. That files a picture without making it the main one: the same upload, the same bucket and the same
  size and type limits as PICTURE (PNG, JPG, WEBP or GIF, up to 2 MB), the same catalogue rule (a drawing already on the
  site is used where it is), and it appears in the PICTURE history with the note FILED FOR A PICTURE FRAME. Only the
  owner, into their own folder: the existing storage rules and the "avatar versions insert own" policy decide, with no
  new policy and no database change. The picture is filed the moment it is chosen; the frame holds it from SAVE LAYOUT.

### Push 5b's two questions (Luke, 2026-12-06 ~18:50Z, in the question box, relayed word for word by coordinator-1206)
- **Q1, what can go in a SHOWCASE: "Anything public".** Anything public on the site, other people's things included
  (not the recommended answer, which was the owner's own things only).
- **Q2, a picked thing later deleted or hidden: "Hidden, owner sees GONE (Recommended)".** Visitors just don't see that
  slot; the owner sees a GONE marker in the editor, so they know to replace it.
- The coordinator's rules that come with Q1 (2026-12-06), each proved red first:
  - Only things public at the moment of viewing ever show. A thing its maker later makes private or hides behaves
    exactly like a deleted one: hidden from visitors, GONE for the owner. A pick never copies the other person's
    content; it points at it (kind and id only).
  - Picking someone else's thing sends them no notice and gives them no new access.
  - Hidden accounts (TEST ACCOUNT A-D, `profiles.is_hidden`) and their things can't be picked or shown.
  - Any database change (a new column or table for picks) goes to the coordinator first (migration path, plain English,
    `db:push:dry`), and Luke OKs it before `db:push`. The plan needs none: the picks live in `profile_layout`.

Still waiting on Luke: his OK for the push-2 migration (the three profile columns in "The database part"), asked
separately by the coordinator before push 2 starts. Push 1 needs no OK beyond the coordinator's push word.
