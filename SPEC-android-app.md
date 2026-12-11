# SPEC: DEBASER for Android (card R1130-71, lane android)

STATUS: OK'd by Luke in the box, 2026-11-30 about 23:35Z ("Yes, build it (Recommended)"). Build in the steps below, one
push each.

Research this draws on (read them for the detail; this SPEC points at them rather than repeating them):
- `I:\DEBASER\sessions\briefs\android-app-brief.md`: the brief, what is fixed, his four box answers word for word.
- `I:\DEBASER\sessions\scouts\R1130-71.md`: the REUSE CARD (five ways to make the app, sources, what only Luke can do).
- `I:\DEBASER\sessions\scouts\R1130-71-inventory.md`: every page, window and the 43 features (numbered #1 to #43 below).

## Goal
A DEBASER that is made for a phone: one hand, thumbs, touch, the keyboard, the back gesture. Not the desktop squeezed
down. Every feature of the site, each with its own phone treatment, landing area by area. The same accounts and the same
live data as the desktop site. Finally an Android app with its own icon, installed from a key on debaser.site.

## Luke's words
- 2026-11-30: "Get to work on a debaser.site android application. It will feature and entirely different mobile
  friendly version of the UI and layout but all of the same features just with extreme consideration for mobile."
- 2026-11-14 (the older rule this lane now carries forward, for this lane only): "dont worry about coding phone specific
  stuff, the phone version of the site will be worked on separately all in one go once the desktop version is feature
  complete and smooth". Desktop lanes stay desktop-first; this lane is the "separately".
- 2026-11-28 (in `app/manifest.ts`): "Yes, yellow text icon"; and the file's note "No service worker on purpose".
- 2026-11-30, to the screen-off music test on his Honor: "Can't try right now" (still open, step 0).

## Decisions (Luke's, in the box, 2026-11-30)
1. How the app is made: "One site, phone layout (Recommended)". A separate made-for-phone layout inside the same site,
   wrapped as an Android app with its own icon; same accounts and data; updates with the site; down while SERVER is off.
2. How people get it: "Install file from the site (Recommended)". A key on debaser.site downloads the install file.
   So: no Play Store, no developer account, no store submit.
3. First areas after the shell: "Media, music, rooms" (the hardest part on a phone, so the first result takes longer).
4. How it feels: "OS home plus a thumb bar". The home screen of modules, plus a small bar of the few you pin.
5. The plan itself (2026-11-30, to "ANDROID APP: the plan is written. Phone screens live at debaser.site/m with the same
   accounts and data; order: phone home + thumb bar, then Media, Music, Rooms, then the install file, then everything
   else. Build it this way?"): "Yes, build it (Recommended)".
6. Who lands on the phone layout while it is being built (2026-11-30, to "... who should land on it when they open
   debaser.site on a phone?"): "Every phone visitor now" (NOT the coordinator's recommendation; the option: everyone on a
   phone gets the new layout from step 3, with a DESKTOP VIEW key to go back; visitors meet unfinished tiles). Q3 is
   answered.
7. Who builds (2026-11-30): "im on the server now so open a new session". A new ANDROID session, started by the
   coordinator.

## Defaults (coordinator's default, 2026-11-30, not Luke's choice; easily changed)
- D1 ORDER. The phone layout comes first and is shown as the site itself on his phone (and as an installed web app from
  Chrome). The Android install file comes after the shell and the first areas are good, because it needs downloads and
  a signing key that are his to approve.
- D2 SERVER OFF. Whatever the phone's browser shows, for now. His "no service worker" decision stands until he reverses
  it.
- D3 NOTIFICATIONS. Not in the first version (phone pings need a new database table, which needs his OK).
- D4 BROWSER. A "desktop only for now" note in its place; a scoped phone version is asked later (Android Chrome has no
  extensions, and BROWSER needs one).
- D6 THUMB BAR. It starts with MEDIA, STREAM, MY MUSIC and FORUM beside HOME (his first three areas plus the board); he
  changes them any time by pinning. Not asked (was Q2).
- D5 DESKTOP FILES. The phone layout changes no existing desktop file except the shared seams named under THE SHAPE,
  one by one, each as its own small reviewed step.

## Step 3 decisions (the coordinator's, 2026-12-01, not Luke's choice)
- D7 ONLY BUILT ADDRESSES ARE FORWARDED. A phone is sent from a desktop address to `/m` only when that address's phone
  screen is built: for now the bare front door `/` (to `/m`) and `/account` (to `/m/account`). `/forum`, with or
  without a query (`?music=1`, `?search=1`, `?arcade=1`...), stays the desktop page on a phone until the phone board is
  built, and every other address until its own step: forwarding `/forum` would lock a phone out of the board and all
  that opens over it. On the desktop `/` keeps its hand-over to `/forum`. A HOME tile, a thumb-bar key or the
  mini-player's title for a place not built yet goes straight to its desktop page and the tile wears a small DESKTOP
  tag (one tap); the "desktop only for now" card stays for an `/m/x` address typed or shared. Held by
  `Temp/check-phone-parity.cjs` (red first with `/forum` forwarded). The rule: `app/lib/phone/forward.ts`.
- D8 (SUPERSEDED by R1201-18 below: `/account` is forwarded for every phone since 2026-12-01) `/account` ONLY WITH A SAVED PHONE CHOICE, UNTIL LUKE HAS TRIED IT. A phone is forwarded from `/account` only when
  the saved choice is phone; with no choice it stays the desktop `/account`, exactly as before. Why all of `/account`
  and not only a sign-in return (`?code=`): this site's Google sign-in comes back with the session after a `#`
  (Supabase's default implicit flow, `app/lib/supabase/client.ts`), which never reaches the server, so the proxy cannot
  tell a sign-in coming back from a plain visit. The live proof: Luke presses PHONE VIEW once on his phone and signs in
  with Google. When he says it worked, `/account` comes out of `NEEDS_SAVED_PHONE_CHOICE` (one line) and the parity
  check's matching test.
- D9 (SUPERSEDED by R1201-18 below: three values) THE SAVED CHOICE is the cookie `debaser-layout` = `phone` | `desktop` (not `debaser.layout` as first written),
  set by `/m/switch?to=&next=`.
- D10 WHERE PHONE VIEW SITS. Beside the account door in every desktop window's title bar (`app/components/SiteWindow.tsx`,
  one import and one element), not inside `ProfileControl`: that file's wrapper is hidden below the `sm` width and a
  phone shows the desktop 1280 wide, so width never says phone. The key shows on a touch screen only (`pointer-coarse`),
  words only. Not shown while FILL WINDOW hides the title bar.

## R1201-18: the phone view is the default on phones (Luke, 2026-12-01)
Luke, typed to the coordinator: "make the phone view on mobile devices default, they can still acess desktop view
through browser settings, make it an option in preferances too tho. and continue to work on the mobile version and dont
report back to me until its fleshed out and feature complete, ill soon send you a comprehensive prompt regarding it".
The coordinator's terms (2026-12-01): no question waits on him; a reversible default is taken and written here as
"default, Luke may change"; what only he can decide goes on ONE list, FOR LUKE AT THE END, in the hand-over
(`I:\DEBASER\sessions\handovers\android-app-handover.md`); STOP before step 7 still holds.

What it means on the site (the rule: `app/lib/phone/forward.ts`, `layout-choice.ts`; docs/phone.md):
- LAYOUT has three values, one cookie (`debaser-layout`), no database: AUTOMATIC (no cookie; follows what the browser
  reports), PHONE VIEW (`phone-always`) and DESKTOP VIEW (`desktop`).
- "What the browser reports": the `Sec-CH-UA-Mobile` hint when sent, else the user agent; never the screen width. So
  Chrome's or Firefox's "Desktop site" gives the desktop under AUTOMATIC.
- `/account` is forwarded like every built screen (D8 ended). A sign-in that does not finish there says so, with the
  desktop page one press away.
- Only addresses with a built phone screen are forwarded (D7 stands): no phone is sent to a "desktop only" card it did
  not ask for.

### Defaults, Luke may change (R1201-18)
- R1 AUTOMATIC is the default; a phone with no choice gets the phone view where a phone screen exists.
- R2 An old saved `phone` (PHONE VIEW pressed before 2026-12-01) is read as AUTOMATIC, so "Desktop site" works for it.
- R3 PHONE VIEW on the desktop title bar saves AUTOMATIC on a phone and PHONE VIEW on a tablet or touch laptop.
- R4 Tablets get the desktop under AUTOMATIC (PHONE VIEW is one press for anyone who wants the phone view there).
- R5 A DESKTOP key in the top line of every phone screen saves DESKTOP VIEW; its words say the way back (PHONE VIEW in
  the desktop title bar, or LAYOUT in PREFERENCES).
- R6 Errands on a desktop page from a phone screen (PROFILE AND SECURITY, GET IT BACK, WATCH on MEDIA's title cards, a sign-in
  that did not finish) open it for that one visit (`?layout=desktop`) and save nothing.
- R7 The LAYOUT row: one line in the desktop PREFERENCES directly under BACKGROUND, above CURSOR (FRONTEND's call,
  2026-12-01: it shows at every width and moves only rows already past the fold), its sentences in each key's EXPLAIN
  words; the full sentences on the phone's SETTINGS. Its keys read `[ AUTO ] [ PHONE ] [ DESKTOP ]`, named in full for a
  screen reader: the full three wrapped in the 384px window (default, Luke may change).
- R8 MY MUSIC on the phone (step 5) is for listening: FILES AUDIO plays and queues the site's songs; uploading and
  folders stay on the desktop FILES page. PLAYLISTS, RADI-OH, HISTORY and MY MUSIC are the desktop windows' own insides,
  at the desktop's key size, so they never drift apart (a phone-sized redraw is a later polish).

## FEATURE INVENTORY: where every desktop feature stands on the phone (kept current; "feature complete" is judged here)
The 43 features of the scout's inventory (`I:\DEBASER\sessions\scouts\R1130-71-inventory.md`; the desktop drawing to
mirror for each: docs/phone.md, "The 43 features"). ON THE PHONE: a phone screen draws it. NEXT: the step that draws it.
DESKTOP PAGE FOR NOW: a phone opens the desktop page (a HOME tile with a DESKTOP tag), never a dead end.
NEEDS LUKE: it waits on something only he can decide (the reason; also on FOR LUKE AT THE END).
Last updated 2026-12-04 (steps 8a-9c live, Q9 and Q10 answered).

| # | Feature | Status |
|---|---|---|
| 1 | Forum board, threads, comments, tags | ON THE PHONE (step 8a): `/m/forum` (the FEED), `/m/thread/<id>`, + NEW POST as a sheet; GALLERY, STREAMS, ACTIVITY and all six sorts on the phone too (step 14b, 2026-12-06) |
| 2 | SEARCH | ON THE PHONE (step 8b): `/m/search`, the desktop SEARCH body |
| 3 | COMMS | ON THE PHONE (step 8c): `/m/comms` and the comms line |
| 4 | Letters | ON THE PHONE (step 8c, 9a): `/m/letters/<id>`; a profile's letter list and NEW LETTER |
| 5 | Notifications and presence | ON THE PHONE (step 8b): the bell, a link to `/m/notifications`. Phone pings: Luke chose "Site's own web pings" (Q9, 2026-12-04), database OK 2026-12-05: PING THIS PHONE on SETTINGS (docs/phone.md); his step is RUN-ME-pings-key.cmd |
| 6 | Moderation | ON THE PHONE (step 8d): REPORT and REPORT / BLOCK as a sheet, `/m/reports` for moderators |
| 7 | Player bar, the one audio element | DONE (step 5): the mini-player, and NOW PLAYING on `/m/music` (scrub, back, play/pause, skip, LOOP, the heart, UP NEXT) |
| 8 | MY MUSIC, library, FILES audio | DONE (step 5): the MY MUSIC and FILES AUDIO tabs; uploading stays on the desktop (R8) |
| 9 | QUEUE, PLAYLISTS, RADI-OH, HISTORY | DONE (step 5): tabs of `/m/music`; QUEUE reorders by handles, ▲ ▼ and ×. HISTORY's PLAY on a video goes to your room's phone address (step 6, `onRoom`) |
| 10 | Stream rooms, watch together | DONE (step 6): `/m/room/<id>` mounts the desktop's own `WatchRoom` and `RoomDoor`; JOIN never opens the desktop window |
| 11 | STREAM page | DONE (step 6): `/m/stream`, the live rooms as cards from the desktop's own list, and GO LIVE (your room on WHO CAN JOIN); `/stream` and `?tab=live` forward |
| 12 | SCREENS / REMOTE | Desktop only for now (Q4's default, "Desktop only for now (Recommended)") |
| 13 | MEDIA feed and search | ON THE PHONE (/m/media, step 4a) |
| 14 | UP NEXT, FOR YOU, YOUR YOUTUBE | PART: YOUR YOUTUBE done in step 4b (a chip on MEDIA, `?home=youtube`, LOG IN / LINK / IMPORT / REFRESH / UNLINK, twelve a screen and MORE); FROM YOUR BROWSING and KEPT IN BROWSER fold into the phone feed in the desktop's places (`foldFeed`, R1201-19); UP NEXT is the rooms' (step 6); FOR YOU is at the top of /m/discover, above the map: the desktop's own lanes (MEDIA, LIVE NOW, SONGS, BOOKS and the community lanes, each pick with its why-line and its [ ⋯ ] key), its picks staying on the phone (14a, 2026-12-06) |
| 15 | DISCOVER | ON THE PHONE (step 10b2): `/m/discover`, the desktop's own map of words, its whole recipe in the address |
| 16 | FILES catalogue | ON THE PHONE (step 10c): `/m/files` (`?kind=`, `?cat=`, `?tag=`), the desktop's own catalogue, + UPLOAD and + NEW FILE included |
| 17 | Books and READ | ON THE PHONE (step 10d): `/m/read` (your shelf and your own files) and `/m/read/<ref>`, the desktop's own reader; `/m/media/book/<ref>` (step 10d2), the desktop's own book page |
| 18 | RECOMMENDATIONS | ON THE PHONE (step 10a): `/m/recommendations`, the desktop's own page, its tabs and MAKE A RECOMMENDATION |
| 19 | DOCS and lore | ON THE PHONE (step 10b): `/m/docs` (folders, `?folder=`), `/m/docs/<id>` and `/m/lore/<slug>` with the live editor, `/m/lore` |
| 20 | Projects, concepts, notes, links | ON THE PHONE (step 10a): `/m/projects`, `/m/projects/debaser`, `/m/concepts`, `/m/notes`, `/m/links` |
| 21 | COMIC reader (the studio stays desktop) | ON THE PHONE (step 10d): `/m/comic`, `/m/comic/<c>` and `/m/comic/<c>/<p>`, the desktop's own chapters and reading column |
| 22 | Profile and customiser | ON THE PHONE (step 9a, 9b): `/m/profile/<id>`; EDIT PROFILE with PROFILE and PRIVACY; no CHAR on the phone, a line says it is built on the desktop |
| 23 | Character workbench | LATER: Luke, Q10 (2026-12-04): "Full sideways editor, later" (a backlog card, after the rest of the phone layout) |
| 24 | USERS | ON THE PHONE (step 9a): `/m/users`, the desktop's own directory |
| 25 | Companion, CAT cursor | left out on the phone on purpose: no pointer to follow (default, Luke may change) |
| 26 | Arcade | ON THE PHONE (step 11b): `/m/arcade`, the arcade window's own screen full width, with `?invite=` and `?challenge=&game=`; an invitation (the bell, COMMS) or a CHALLENGE on a phone screen lands there. No separate paddle touch strip: the court itself takes a finger (coordinator, 2026-12-05); raise it at the burst test if the thumb hides the ball |
| 27 | YOUR DESK | ON THE PHONE (step 11a): `/m/desk`, the desktop desk's own sections as cards; a desk asked for on a phone screen (the bell's DESK, a `?desk` link) lands there |
| 28 | BEATBOX | desktop only for now (Q12 default): its tile opens the desktop page; a typed `/m/beatbox` shows the "desktop only for now" note |
| 29 | ANIMATE | desktop only for now (Q12 default): its tile opens the desktop page; a typed `/m/animate` shows the "desktop only for now" note |
| 30 | BROWSER | desktop page for now (D4: Android Chrome has no extensions); a scoped phone version NEEDS LUKE |
| 31 | LEAGUEBOT | ON THE PHONE (step 11c): `/m/leaguebot`, the desktop page's own LeagueBot full width, the player kept in `?id=&server=`; a phone asking for `/leaguebot` lands there. Tabs by tap, no swipe between them (coordinator, 2026-12-05): swiping needs LeagueBot.tsx, LEAGUEBOT's own lane |
| 32 | PREFERENCES, themes | ON THE PHONE (step 9b): SETTINGS: theme, LAYOUT, NOTIFICATIONS, OUTSIDE PICTURES; the desktop-only rows named, with the way there |
| 33 | Backgrounds | off on the phone, flat paper (default, Luke may change) |
| 34 | MODULOS | ON THE PHONE: HOME follows the ticks |
| 35 | Shell chrome | ON THE PHONE: the phone shell |
| 36 | Account, sign-in | ON THE PHONE: sign in, new account, Google, sign out, YOUR PROFILE and PRIVACY (step 9b); lost account via the desktop page. Google on a real phone: NEEDS LUKE's own try |
| 37 | Privacy | ON THE PHONE: the PRIVACY first look; PRIVACY on `/m/account` and EDIT PROFILE (step 9b) |
| 38 | First visit tour, EXPLAIN | ON THE PHONE (step 9c): the first-visit welcome, three screens with SKIP; EXPLAIN is desktop-only (its words ride on every phone key) |
| 39 | OPS desk | desktop only (an admin desk) |
| 40 | Specimen page | desktop only (a design page) |
| 41 | Installable app / install file | step 7: NEEDS LUKE (downloads, a signing key). STOP before it |
| 42 | Extension store files | not a phone thing |
| 43 | MEDIA servers, KINO, live adapters | PART, step 4b: a title card each in the feed's order (what it is, where, WATCH on the desktop page for one visit); the SERVER, SEASON and EPISODE pickers and KINO's sources on the phone are later. Live adapters: done in 4a (LIVE NOW) |

## THE SHAPE: where the phone layout lives

### One site, a second set of screens under `/m`
- Every phone screen lives under the address `/m` (for "mobile"): `/m` is the phone home, `/m/media`, `/m/stream`,
  `/m/forum` and so on. In the code that is the folder `app/m/**`, with its own layout file `app/m/layout.tsx` that
  draws the phone shell (home, thumb bar, mini-player, sheets) instead of the desktop frame.
- All the data code is shared, untouched: the eight providers in `app/layout.tsx` (`AuthProvider`, `ModerationProvider`,
  `PresenceProvider`, `ForumProvider`, `CommsProvider`, `NotificationsProvider`, `MusicPlayerProvider`,
  `MusicLibraryProvider`), the 25 mock/Supabase repository pairs under `app/lib/<area>/`, the window stores
  (`app/lib/ui/window-slot.ts` and the 11 `*-window.ts` openers), themes and tokens (`app/lib/ui/themes.ts`,
  `app/theme/tokens.css`), the module list (`app/lib/ui/modules.ts`) and all 62 server routes (`app/api/**`).
  A phone screen calls the same repository the desktop does, so the mock switch (`NEXT_PUBLIC_*_DATA_SOURCE`) works for
  both and no feature has a phone-only data path. (A repository is the one file that fetches and saves a feature's data;
  "mock" is the made-up copy used for testing.)
- What is NOT shared: the drawing. The big desktop screens mix data and desktop drawing in one file (`WatchRoom.tsx`
  3470 lines, `WebStream.tsx` 2469, `ReaderPage.tsx` 1826, `ForumBoard.tsx` 1425, `MusicPlayer.tsx` 1146), so phone
  screens re-draw against `app/lib`, they do not import those files.

### How the site decides phone or desktop, and how a person switches
- A small new file at the project root, `proxy.ts` (this Next's name for what used to be "middleware": code that looks
  at each page request before the page is made;
  `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md`, "Create a `proxy.ts` ... in
  the project root"). It runs for page addresses only, never `/api`, `/assets`, `/_next` or files.
- Its rule: a saved choice wins (a cookie, `debaser.layout = phone | desktop`, set by the switch keys); with no choice,
  a phone (Next's `userAgent` helper reports `device.type` `'mobile'`; `.../04-functions/userAgent.md`) is sent from
  the desktop address to its `/m` twin, keeping the rest of the address (`/forum?watch=abc` becomes
  `/m/stream/room?watch=abc` or the nearest phone screen; the map is one table in `app/lib/phone/addresses.ts`).
  Tablets and computers stay desktop.
- Switch by hand: a DESKTOP VIEW key on the phone's settings screen (sets the cookie, opens the desktop page), and a
  PHONE VIEW key on the desktop, shown only at phone width (shared seam S4 below).
- Sign-in comes back right with no change to sign-in code: Google returns to `/account` (`app/lib/auth/supabase-auth.ts`
  lines 191, 219, 240-243 per the inventory), and the proxy forwards a phone from there to `/m/account`.
- A screen not built yet for the phone is never missing: its tile opens a "desktop only for now" card with a key that
  switches to the desktop view of that page.

### How a desktop lane's change reaches the phone
- Changes in `app/lib` (rules, repositories, providers, server routes) reach both at once: there is one copy.
- Changes to desktop drawing do not. So: `docs/phone.md` (new, android lane) keeps the 43-feature table with, for each
  phone screen, the desktop files it mirrors. Before each phone step and once a week, the lane reads the commits that
  touched those files since the phone screen last changed and carries over what matters.
- A check (new, `Temp/check-phone-parity.cjs` or the house's equivalent, UNVERIFIED name pattern) lists every module in
  `MODULES` and every window opener without a phone destination, so a new desktop module shows up as a "desktop only
  for now" tile and on the lane's list instead of silently missing. It warns; it does not stop a desktop lane's build.

### What the android lane owns (new files only; five desktop lanes are working in `app/` now)
- `app/m/**` (phone pages and `app/m/layout.tsx`), `app/components/phone/**` (phone components), `app/lib/phone/**`
  (address map, thumb-bar pins, phone-only rules), `app/m/phone.css` (phone styles; nothing added to `app/globals.css`).
- `proxy.ts` (new, but it touches every request: reviewed as seam S2), `public/.well-known/assetlinks.json` and
  `android/` (the wrapper's settings, never the key), `docs/phone.md`, the phone checks.

### Shared seams the phone layout must touch (each its own small step, plan to the coordinator, code-reviewer after)
- S1 `app/layout.tsx`: keep the providers, the music engine, `ThemeHost` and the keepers for everyone; skip the desktop
  furniture (`MusicPlayer` bar, `CornerShelf`, `Companion`, `WindowLayoutHost`, `ExplainLayer`, the address windows,
  `FloatingPlayer`, `FirstVisitTour`, `NotificationBalloon`, `CommsNotifier`'s pop-up) on `/m` addresses. Done by
  moving that furniture into one wrapper component that draws nothing when the address starts with `/m`. Desktop look
  unchanged; proved by a desktop capture before and after.
- S2 `proxy.ts` (new root file, every page request passes through it).
- S3 the viewport: the root layout fixes the page at 1280 wide (`app/layout.tsx` lines 63-74). `/m` needs
  `width=device-width`. Next lets a layout export its own `viewport` (`.../04-functions/generate-viewport.md`); whether
  `app/m/layout.tsx`'s export overrides the root's is UNVERIFIED and is the first thing step 1 proves. If it does not,
  the root's viewport must branch, which is a change to `app/layout.tsx` (planned with S1).
- S4 a PHONE VIEW key on the desktop at phone width (one line in the desktop account door, `ProfileControl`, UNVERIFIED
  exact file until step 3 is planned).
- S5 `app/lib/ui/art/slots.ts`: the phone's placeholder slots are added to the shared art list (`ART_SLOTS`).
- S6 (step 6 only) `app/lib/watch/use-music-room.ts` imports a desktop component; the room screen may need that import
  moved out so a phone screen can use the hook.

### Alternatives rejected
- Same addresses through a route group (`app/(phone)/...` beside `app/(desktop)/...`): two groups may not share a
  path (`route-groups.md`, "Conflicting paths"), so every desktop page would move into a `(desktop)` folder and every
  switch between groups is a full reload. It rewrites five working lanes' file paths. No.
- One set of pages made responsive with breakpoints: not "entirely different", and every phone change would land in the
  same monolith files the desktop lanes edit daily. Constant collisions. No.
- (Kept for later) the proxy could show `/m` screens under the desktop addresses (a rewrite instead of a forward); held
  back because how the page code then sees its own address is UNVERIFIED and visible `/m` is easier to debug.

## THE PHONE SHELL ("OS home plus a thumb bar")
- FIRST SCREEN: the HOME at `/m`. A grid of tiles, three across, one per destination: the 13 modules from `MODULES`
  (MODULOS itself becomes the EDIT key) plus the bar's fixed pages FILES, USERS, COMMS, SEARCH, YOUR DESK, MY MUSIC,
  QUEUE, ARCADE, ACCOUNT, SETTINGS. Ticked modules (his MODULOS choice, read through `modules-slot.ts`) come first;
  the rest sit under a MORE fold. A thin top line holds the bell, his presence dot and name. WIP modules keep their tag.
- THUMB BAR: fixed at the bottom, five places. HOME is always the first; four pinned destinations after it.
  Pinning: long-press a tile, PIN TO BAR; or the EDIT BAR key at the foot of home (the same in plain keys, for people
  who never long-press). Starting pins: question Q2. Pins are kept in this phone's browser first; following the
  account needs either a free slot in the existing account settings (`app/lib/settings/account-settings.ts`, UNVERIFIED
  whether a new key fits without a database change) or a database change, which waits for his OK.
- BACK: Android's back gesture is the browser's back. Every sheet, room and screen adds a history step, so back closes
  the open sheet first, then the screen, then returns home; back at home leaves the app. Every screen but home also has
  a ◀ key top-left.
- MUSIC BAR: a mini-player docked just above the thumb bar whenever something plays (title, play/pause, next), drawn
  fresh for the phone against `MusicPlayerProvider` (the one audio element stays where it is, in the provider). Tap it:
  the NOW PLAYING sheet slides up (cover slot, seek, like, add to list); pull further: QUEUE and UP NEXT. Lock-screen
  controls already come from `navigator.mediaSession` in the provider.
- A ROOM OR A VIDEO TAKES THE SCREEN: the room fills the screen, video on top (16:9), chat below in a drawer that pulls
  up, keys in one strip. Turn the phone sideways: the video fills it. Leave the room: the video shrinks to a small tile
  above the mini-player and keeps playing; tap it to go back. The house rule holds: the one video player is mounted once
  in `app/m/layout.tsx` and only moved by its position, never re-placed in the page (a cross-origin player restarts if
  moved; `frontend.md`). It reads the same `floating-player` and `watch-window` stores as the desktop.
- KEYBOARD: text fields are 16px so the phone does not zoom; the writing box rides on top of the keyboard; the thumb bar
  and mini-player tuck away while the keyboard is open. The viewport setting that makes the page shrink for the keyboard
  (`interactiveWidget`, listed in `generate-viewport.md`) is tried in step 2; its effect on the Honor is UNVERIFIED.
- SIGN-IN: the same accounts through the same `AuthProvider`. `/m/account`: Google key and email/password, big keys.
  In the installed app (a Trusted Web Activity, which is Chrome itself) Google sign-in is allowed (REUSE CARD). Whether
  the app shares Chrome's sign-in with the browser on the same phone is UNVERIFIED; worst case he signs in once more.
- THEMES: the 19 themes apply as they do now (`ThemeHost` stays mounted for `/m`); phone styles use token names only
  (`npm run tokens` refuses raw values). Moving backgrounds stay off (already off below 768px); a flat tile instead.
- CONSTITUTION (styles for the whole site, a desktop lane, not read for this draft, UNVERIFIED what it changes): the
  phone uses the shared tokens and, where they fit, the shared key styles in `app/lib/ui/controls.ts`, so a style change
  there reaches the phone too; phone-only key shapes live in `app/lib/phone/controls.ts`, built from the same tokens.
- NO ARTWORK DRAWN BY CODE. Placeholder slots (`SpriteSlot`, `app/lib/ui/art/`) and the drawings Luke makes:

| Slot | What it is | Size to draw | Count |
|---|---|---|---|
| `phone-tile-<destination>` | home tile and thumb-bar picture, one per destination | 144x144 px, square (UNVERIFIED best size) | 23 |
| `phone-home-mark` | the word mark or picture at the top of home | 720x160 px (UNVERIFIED) | 1 |
| `phone-desktop-only` | picture on the "desktop only for now" card | 480x360 px (UNVERIFIED) | 1 |
| `phone-now-playing` | stand-in cover when a track has none | 600x600 px (UNVERIFIED) | 1 |
| app icon, full | the icon a phone shows (the yellow text icon stays until then) | 512x512 px | 1 |
| app icon, layers | Android's shaped icon: foreground, background, one-colour version; keep the drawing inside the middle two thirds | 432x432 px each (UNVERIFIED, REUSE CARD) | 3 |
| splash | first picture while the app opens (icon on the theme colour) | 512x512 px (UNVERIFIED) | 1 |

## BUILD STEPS
Each one push he can see on his phone; each: verify, checks:changed, capture + audit, push, deploy-status, read; the
heavy steps through heavy-step, gaming PC first.
Proof sizes, every step: a local dev server on mock data, a phone-shaped browser at 390x844 and at a tall phone,
412x915 (his Honor's real width in browser pixels is UNVERIFIED; step 1 reads it), with touch and a phone user agent.

0. MEASUREMENTS THAT DECIDE THINGS (no code). (a) The screen-off music test, asked again when it suits him (Q1): install
   debaser.site from Chrome's menu, start music, lock the screen ten minutes; also: does the Honor have Chrome and
   Google Play? (b) At a desk: does `app/m/layout.tsx`'s viewport override the root's (S3)? If the music stops: first
   the Honor's own battery settings (allow background activity for Chrome or the app); if it still stops, the layout
   steps go on unchanged and only step 7 changes: the wrapper becomes the heavier kind with its own media service
   (REUSE CARD option B), which is Q8.
1. SEAMS, NOTHING NEW TO SEE. S1 and S3. He sees: the desktop exactly as before; `/m` typed by hand shows a bare page
   at true phone width. Adds: `app/m/layout.tsx`, `app/m/page.tsx`. Touches: `app/layout.tsx`. Proof: desktop capture
   before and after identical; at 390 the `/m` page has no sideways scroll; on the phone: `/m` fills the width.
2. THE PHONE SHELL (features #33, #34, #35, #36 basics, #25 recorded as left out: 5). He sees: HOME tiles with
   placeholders, the thumb bar with four pins, the mini-player above it, back working, `/m/account` sign-in, SETTINGS
   with theme pick and DESKTOP VIEW, every unbuilt tile opening "desktop only for now". Adds: `app/m/**`,
   `app/components/phone/**`, `app/lib/phone/**`, `app/m/phone.css`, `docs/phone.md`, the parity check. Touches: S5.
   Proof: a drive at both sizes taps every tile and back, pins and unpins, signs in as TEST ACCOUNT A on mock auth.
   On the phone: thumb reach, the back gesture, the keyboard on the sign-in screen.
3. THE PHONE GETS THE PHONE LAYOUT (no feature). S2 and S4. He sees: opening debaser.site on his phone lands on `/m`;
   DESKTOP VIEW and PHONE VIEW switch and stay switched. Proof: the drive with a phone user agent and with a desktop
   one; a computer at 390 wide stays desktop. On the phone: a link from a message opens the right phone screen. Blocked
   by Q3.
4. MEDIA (#13, #14, #43: 3). He sees: one feed of cards with a search box that stays on top and filter chips; a video
   plays in its card and moves to the video tile above the music bar when the card scrolls away, a song in the
   mini-player. Adds: `app/m/media/**`, phone components. Touches nothing shared. Proof: the drive searches, filters, plays
   on mock data. On the phone: scrolling feel, YouTube and Twitch players inside the page.
   Corrected 2026-12-01 (the coordinator's answers to the step 4 plan; docs/phone.md has the detail):
   - FOR YOU moves to step 10: on the desktop it is its own window of community picks, not part of the MEDIA page.
   - UP NEXT moves to steps 5 and 6: it is the queue of your music and your room, which those steps draw.
   - The "media servers under SETTINGS" line is dropped: a server is a source in MEDIA's SOURCE choice on the desktop
     (its titles come in step 4b), with no settings of its own to move.
   - The desktop's PLAY on a video opens your room; the phone plays it in the card, and WATCH IN A ROOM waits for step 6.
   - The desktop `FloatingPlayer` is not left out on `/m` (S1 was changed in step 2): it is the phone's one video layer
     too, held over a card's box or the video tile.
   - Split in two: 4a the screen, search, chips, feed, PLAY, QUEUE and the item sheet; 4b FROM YOUR BROWSING, YOUR
     YOUTUBE, and the media server and KINO cards.
5. MUSIC (#7, #8, #9: 3). He sees: NOW PLAYING, QUEUE, playlists, RADI-OH, HISTORY, MY MUSIC as tabs, FILES' AUDIO tab;
   reordering by handles. Proof: the drive plays, queues, reorders on mock data. On the phone: the screen-off test again
   with this layout (Q1), lock-screen controls, headphones' buttons.
6. ROOMS (#10, #11, #12: 3). He sees: STREAM's live rooms as cards; a room full screen with chat drawer, queue, canvases
   view; GO LIVE; leaving a room keeps the video in its tile. SCREENS per Q4. Touches: S6 if needed. Proof: two browser
   tabs on mock data in one room (chat and play reach both). On the phone: a real room with a friend's computer
   (a short live check with the coordinator, real-time between accounts cannot be proved on mock data).
7. THE INSTALL FILE (#41: 1). See THE INSTALL FILE below. Blocked by Q5, Q6, Q7 (and Q8 if the music test failed).
8. SOCIAL (#1, #2, #3, #4, #5, #6: 6). FORUM thread list to thread with a reply bar; compose as a sheet; SEARCH;
   COMMS (already has a narrow mode to learn from); LETTERS with a SEND TO picker instead of dragging; the bell and its
   list in-site; REPORT from a post's menu, moderators' list. Phone pings only after Q9.
9. PEOPLE AND SETTINGS (#22, #23, #24, #32, #37, #38: 6). USERS, profiles as one scrolling page, the customiser as
   steps, the character to look at (Q10), all SETTINGS sections, PRIVACY, a three-screen first-visit welcome.
10. READING AND MAKING PAGES (#15, #16, #17, #18, #19, #20, #21: 7). DISCOVER as word chips, FILES as folders, READ
   with tap zones and the system file picker, RECOMMENDATIONS inbox, DOCS and lore (Q11), PROJECTS, concepts, notes and
   links, the COMIC reader with swipe and pinch (the studio stays desktop).
11. PLAY AND TOOLS (#26, #27, #28, #29, #31: 5). ARCADE full width with a touch strip for the paddle; YOUR DESK as
   cards; LEAGUEBOT as swipe tabs; BEATBOX and ANIMATE per Q12.
12. DESKTOP-ONLY, SAID HONESTLY (#30, #39, #40, #42: 4). BROWSER's "desktop only for now" card or Q13's reduced version;
   OPS desk, the specimen page and the extension's store files have no phone screen. BUILT (step 12, Q13's default):
   the card for BROWSER, BEATBOX and ANIMATE says the place is made for a computer and promises nothing; an /m address
   no place owns says NOTHING HERE with GO HOME (docs/phone.md).
Count: 5 + 3 + 3 + 3 + 1 + 6 + 6 + 7 + 5 + 4 = 43 features, none missing. Every step from 4 on: no shared seam unless
named, proof as in step 4 (drive at both sizes on mock data), and a list of what to look at on the real phone.

DATABASE CHANGES (each needs Luke's explicit OK and a plain-English description first): none in steps 0 to 12 as
planned. They appear only if he picks phone pings (Q9: a table for push subscriptions) or pins that follow the account
need a column. Nothing is written to the live database by this lane's checks.

## THE INSTALL FILE (step 7)
How it works: a Trusted Web Activity (TWA: a tiny Android app whose only job is to open debaser.site full-screen in
Chrome with no address bar), made with Google's Bubblewrap tool (REUSE CARD option A).
1. Downloads, each needing his yes (Q5), into a tooling folder on the gaming PC outside the repo (SERVER as fallback):
   - JDK 17 (Java, which Android builds need; Bubblewrap wants exactly 17), Eclipse Adoptium (adoptium.net); size
     UNVERIFIED (about 150-200 MB, REUSE CARD from memory).
   - Android command-line tools, `commandlinetools-win-15859902_latest.zip`, developer.android.com/studio; 155.7 MB.
   - Android platform and build tools, fetched by those tools on first run; size UNVERIFIED.
   - Gradle (the build tool), fetched by the generated project on first build; size UNVERIFIED (a few hundred MB).
   - Bubblewrap, `@bubblewrap/cli` from npm; small, size UNVERIFIED.
   - Not needed: Android Studio (about 1.5 GB) unless he wants a phone emulator.
2. Set up: `bubblewrap init` reads the site's manifest (`app/manifest.ts`; served address UNVERIFIED, Next's manifest
   doc names `manifest.webmanifest`), opening address `https://debaser.site/m`, app id (Q7), the theme colour, the icon.
3. The signing key: Bubblewrap makes it during set-up. Luke types its passwords himself; nobody else sees them. Whoever
   holds the key file can publish updates; losing it means the next version cannot install over the old one. Where it
   lives is Q6: (a) a folder on SERVER outside the repo plus a copy on a USB stick kept off the machine, passwords in
   his password manager; (b) the gaming PC's tooling folder plus a USB copy; (c) only in his password manager as an
   attachment, fetched for each build. Never the repo, a log or a message; passwords for a scripted build only in
   `.env.local`.
4. `public/.well-known/assetlinks.json`: the public fingerprint of the key (not a secret), so Chrome trusts the app and
   hides the address bar. Served as plain JSON with no redirect (REUSE CARD: content-type rules UNVERIFIED).
5. Build: `app-release-signed.apk` (a few MB, UNVERIFIED). It is served from the site (default: `public/android/`, the
   file committed; it changes only when the wrapper does) and offered by a GET THE APP key on the phone's SETTINGS and,
   in a phone browser that has not installed it, a small strip on HOME.
6. The first install, what the phone asks: Chrome asks to allow "install unknown apps" for itself (a switch in
   settings); Google Play Protect may warn about an app from an unknown developer ("install anyway"); MagicOS may show
   its own security check (UNVERIFIED). Google's developer verification for apps from outside the store starts in some
   countries in September 2026 and spreads later (dates for his country UNVERIFIED); if it reaches him, the way through
   is the "advanced flow" (developer mode, a one-day wait, confirm) or a free Limited Distribution registration, which
   is his account to make. Then the Honor's battery rules: set the app to "manage manually, allow background activity".
7. Updates: every site deploy reaches the app at once, no reinstall. A new install file only when the wrapper changes
   (icon, name, opening address, Android's yearly target level); he taps GET THE APP and installs over the top with the
   same key.

## RISKS (each once, with the fallback)
- The desktop shell assumes 1280 wide (viewport, `SiteWindow`, 16 dock windows). Fallback: the phone does not use it at
  all; S1 and S3 are the only contact.
- The biggest screens are monoliths. Fallback: phone screens re-draw against `app/lib`; where logic is trapped in a
  monolith, a small extraction is planned as its own seam with the coordinator, never a refactor of the desktop file.
- One video and one audio element. Fallback: the phone mounts its own single video layer once and moves it by position;
  audio stays in the provider. If two layers ever fight, the desktop `FloatingPlayer` is the one skipped on `/m` (S1).
  (As built, steps 2 and 4: no second layer was needed. The desktop `FloatingPlayer` runs on `/m` and is the one layer.)
- Features that need a desktop (BROWSER's extension, SCREENS control, MIDI, File System Access, posing the character,
  margin comments, letter dragging). Fallback: reduced, view-only or "desktop only for now", each asked when its step
  comes (Q4, Q10 to Q13).
- Sign-in and origin. Fallback: none needed while the app is Chrome on `https://debaser.site`; it would come back only
  with a WebView shell (Q8).
- Screen-off music. Fallback: the Honor's battery settings, then a heavier wrapper with a media service (Q8).
- The Honor's battery manager may close Chrome in the background regardless (UNVERIFIED). Fallback: the per-app battery
  switch; if that fails, the same as above.
- YouTube and Twitch players. In Chrome they behave as on any phone (UNVERIFIED on the Honor, seen in step 4). Twitch
  needs the page's own domain (`parent=debaser.site`), which a TWA keeps; a bundled app would break it, so no bundled
  app.
- SERVER off. The app shows Chrome's own error page (D2) until R1205-27 lands: Luke chose the DEBASER asleep page (Q14,
  2026-12-05). Before that it was the fallback, if Chrome's page looked too
  broken; Chrome's TWA quality rules expect an offline page (REUSE CARD).
- Google's rules for apps installed outside the store are tightening (developer verification, above). Fallback: the
  advanced flow or a Limited Distribution registration; the phone layout itself works in Chrome regardless.
- Lane collisions: five desktop lanes edit `app/` daily. Fallback: new files only; each seam a single reviewed push.

## OUT OF SCOPE
Play Store listing, developer account, store submit; iPhone; a separate React Native or Kotlin app; phone pings
before Q9; offline use or a service worker before Q14; the comic studio, OPS desk, specimen page and extension packaging
on the phone; full remote control of a PC from the phone; phone-width fixes to desktop pages (other lanes).

## QUESTIONS STILL HIS (box-ready; ask each only when its step is next)
Q1 (blocks step 7; ask at step 0 and again after step 5). Can you try the screen-off music test on your Honor now?
  - Yes, I'll try now (Recommended): install the site from Chrome's menu, play music, lock 10 minutes, tell us if it
    played; five minutes, and it decides how heavy the app has to be.
  - After the music screens are on my phone: same test later with the new layout; the app's shape stays open till then.
Q2 (blocks step 2). Which four should the thumb bar start with, next to HOME?
  - MEDIA, STREAM, MY MUSIC, FORUM (Recommended): your first three areas plus the board; change them any time.
  - MEDIA, STREAM, FORUM, COMMS: messages one thumb away; music through the mini-player only.
  - The same four as your desktop bar's ticked modules: no new choice, follows MODULOS.
Q3 (ANSWERED 2026-11-30: "Every phone visitor now"; decision 6). Who on a phone should get the phone layout when they
  open debaser.site?
  - Every phone visitor, with a DESKTOP VIEW key (Recommended): strangers on phones see the new layout too, even while
    some tiles still say "desktop only for now".
  - Only people who tap PHONE VIEW: everyone keeps the zoomed-out desktop until the phone layout is complete.
  - Only the installed app: the site in a phone browser stays desktop; you see the phone layout only in the app.
Q4 (blocks step 6). What should SCREENS and REMOTE do on the phone?
  - Desktop only for now (Recommended): a note in its place; no extra work.
  - Watch your PC's screen only: you see your screen on the phone but cannot control it; feasibility unproved.
Q5 (blocks step 7). May the build tools be downloaded to the gaming PC (JDK 17, Android command-line tools 155.7 MB,
  Android build packages and Gradle, Bubblewrap; the rest UNVERIFIED in size, roughly 1 GB in all)?
  - Yes, all of them to the gaming PC (Recommended): builds run there; nothing changes on SERVER.
  - Yes, but to SERVER: works, but SERVER's 16 GB is already tight.
  - Not yet: the phone layout keeps arriving in Chrome; no install file.
Q6 (blocks step 7). Where should the app's signing key live?
  - SERVER folder outside the repo plus a USB copy, passwords in your password manager (Recommended): builds just work;
    a USB stick to keep somewhere safe.
  - Gaming PC tooling folder plus a USB copy: same, on the builder.
  - Only in your password manager: safest, but you hand it over for every new install file.
Q7 (blocks step 7). What name should the app show under its icon?
  - DEBASER (Recommended): matches the manifest's short name.
  - DEBASER.SITE: the full name; may be cut short under the icon.
Q8 (only if the music test failed; blocks step 7). The music stops with the screen off: what now?
  - Heavier app with its own music service (Recommended then): music keeps playing; Google sign-in needs extra work and
    the app takes longer.
  - Keep the light app: music stops when the screen locks; keep the screen on to listen.
Q9 (after step 8). Should the phone ping you for replies, messages and room invites?
  - Yes, through the site's own web pings (Recommended): no Firebase account; one new database table, described before.
  - Not yet: open the app to look.
  - Yes, through Google's Firebase: most reliable, but you create a Firebase project and the app gets heavier.
Q10 (blocks step 9). What should the character workbench be on a phone?
  - Look at it only (Recommended): your character shows on profiles; editing stays on the desktop.
  - A full sideways editor: you can pose on the phone; the hardest screen, much later.
Q11 (blocks step 10). Should DOCS and lore pages be editable on the phone?
  - Yes, with the keys above the keyboard (Recommended): write on the phone; margin comments become a sheet.
  - Read and comment only: less to go wrong; writing stays on the desktop.
Q12 (blocks step 11). BEATBOX and ANIMATE on the phone?
  - Desktop only for now (Recommended): a note in their place.
  - Touch versions: pads and a drawing canvas made for fingers; a large piece each.
Q13 (blocks step 12). What should BROWSER be on a phone?
  - Desktop only for now (Recommended): an honest note; no promise.
  - A reduced reader: a page's words fetched by the site's server; scoped before building.
Q14 (any time after step 7). When SERVER is off, what should the app show?
  - Chrome's own error page (Recommended for now): no extra code; your "no service worker" choice stands.
  - A DEBASER offline screen: a page in the site's style; needs a tiny service worker that keeps only that page.
  ANSWERED (Luke, 2026-12-05, to the coordinator's box "PHONE APP: when SERVER is off ... Show a DEBASER 'site is asleep'
  page ... (changes your Q14 answer)?"): "Yes, with the pings (Recommended)". So the second option: a DEBASER asleep page,
  card R1205-27, built together with the pings' service worker, which caches only that page.
  As built (R1205-27, 2026-12-06): every phone page in a browser registers `public/sw.js` (never inside the DEBASER
  Android app, which shows its native asleep screen). On a page load the site can't answer, one function,
  `keptPageFor(why)`, picks the page, with two separate branches: no connection (the fetch throws) and SERVER down (the
  tunnel's 502-504/520-527/530, and Cloudflare's own asleep page's 503). Both show `/asleep`, except that in a
  browser that keeps music offline, no connection shows DOWNLOADS' OFFLINE page (SPEC-listen-offline.md push 4, Luke's
  B1), and `/asleep` there has a [ PLAY WHAT YOU KEPT ] key to it (push 5). Never a second handler. Details: docs/phone.md, "DEBASER_OS IS ASLEEP".

## Not verified in this draft
- Whether `app/m/layout.tsx`'s `viewport` overrides the root layout's 1280 (S3); how page code sees its address under a
  proxy rewrite; the house's exact check file pattern for `check-phone-parity`.
- Next serving `app/manifest.ts` at `/manifest.webmanifest` (the doc names the file, not the served address for `.ts`).
- The Honor's browser width in CSS pixels, whether it has Chrome and Google Play, its battery behaviour, screen-off
  audio, the keyboard setting's effect, MagicOS install prompts.
- Whether the installed app shares Chrome's sign-in; YouTube and Twitch players and WebGL on the Honor.
- Whether pins can follow the account without a database change (`account-settings.ts` not read).
- The exact desktop file for the PHONE VIEW key (S4); whether S6 is needed.
- CONSTITUTION's effect on shared styles (not read); `SPEC-notifications.md` (not read).
- Download sizes marked UNVERIFIED; the install file's size; art sizes marked UNVERIFIED; Google's verification dates
  for his country.
- House shape taken from `SPEC-self-hosting.md` (the drafting agent read an older checkout; `SPEC-browser-hooked-in.md`
  is on
  main since 532bffb7 and is the nearer model for the builder).
- Everything taken from the inventory and REUSE CARD (line numbers, counts, sources) was not re-checked except
  `app/manifest.ts`, `app/lib/ui/modules.ts`, `frontend.md`, `design.md` lines 136-147 and the Next docs cited.
- Checked by the coordinator against origin/main (bc92daca, 2026-11-30): no `proxy.ts` or `middleware.ts` exists today
  (so step 3 adds the site's first one); `app/layout.tsx` fixes the viewport at 1280 (line 72-73); `app/manifest.ts`
  as quoted; the Next doc files cited exist (`proxy.md`, `route-groups.md`, `userAgent.md`, `generate-viewport.md`). Nothing else.
