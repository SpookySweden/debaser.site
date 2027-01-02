# The phone layout (`/m`)

**Since 2027-01-01 a phone gets THE DISC by default (`docs/disc.md`), which lays these same screens on a record.** This layout is
whole and opens with LAYOUT, OLDER PHONE VIEW. Where a line below says that AUTOMATIC or a phone goes to `/m/...`, AUTOMATIC now
goes to the same page under `/m/disc`; one line puts it back (`AUTOMATIC_OPENS`, `app/lib/phone/layout-choice.ts`).

The phone's own screens, for card R1130-71 (`SPEC-android-app.md`, the plan Luke OK'd on 2026-11-30: "One site, phone
layout", "OS home plus a thumb bar", first areas "Media, music, rooms"). One site: the same accounts, data, rules and
server routes as the desktop. Only the drawing differs. The android lane owns `app/m/**`, `app/components/phone/**`,
`app/lib/phone/**`, `app/m/phone.css`, root `proxy.ts` (step 3), this file, `Temp/check-phone-parity.cjs` and `Temp/check-phone-render.cjs`.

## How it fits together
- **Addresses.** Every phone screen lives under `/m` (`app/lib/phone/paths.ts`). `app/m/layout.tsx` sets the page to the
  phone's real width (`viewport`, which overrides the root's fixed 1280 for this segment only; measured 2026-12-01:
  `/m` says `width=device-width`, `/forum` still says `width=1280`).
- **The shared layout.** The root layout's providers (sign-in, forum, music, comms, notifications...) wrap `/m` too, so
  the data is one copy. The desktop's furniture (the windows, the player bar, the companion, the tour, the moving
  backgrounds) is wrapped in `DesktopOnly` (`app/components/phone/DesktopOnly.tsx`), which draws nothing under `/m`. The
  keepers (music room, play history, FOR YOU radio, site history, account settings) stay outside it and run on both, and
  so does the FloatingPlayer: your room's videos and a MEDIA card's PLAY play in it (`MusicRoomKeeper` calls `playFloating`), so a video keeps
  playing on the phone's screens. Songs play from `MusicPlayerProvider`'s own audio element, which is a provider and
  stays too (proved: a song started on `/forum` plays on after a client-side move to `/m`).
- **On the phone from day one, in the phone's own drawing:** the PRIVACY first look (`PhonePrivacyFirstLook.tsx`, the
  same once-per-account rule and save as the desktop's, with the desktop's own switches inside), and a plain way out on
  HOME (OPEN THE DESKTOP SITE, through the switch so the choice is kept). The way back into an account lost on 6 November
  is a key on `/m/account` to the desktop's LOG IN page (its window is not drawn for the phone yet).
- **Not on the phone yet** (accepted until their steps): COMMS's pop-up for a new message (the bell still counts it,
  step 8), the desktop stream room (step 6), the first-visit tour (step 9).
- **The shell** (`PhoneShell.tsx`): the top line (DEBASER, the bell count, DESKTOP, who is signed in), the screen, and the foot
  fixed to the bottom: the mini-player over the thumb bar. The foot steps aside while the keyboard is up (`data-typing`).
- **HOME** (`PhoneHome.tsx`): one tile per destination (`app/lib/phone/destinations.ts`): the modules the reader ticked
  in MODULOS first, then the side panel's pages; unticked modules wait under MORE. Holding a tile for half a second
  opens its menu (OPEN, PIN TO BAR / UNPIN FROM BAR). EDIT BAR does the same with plain keys.
- **The thumb bar** (`ThumbBar.tsx`, `app/lib/phone/pins.ts`): HOME plus four pins, starting MEDIA, STREAM, MY MUSIC,
  FORUM (the coordinator's default D6). Kept in this browser (`debaser.phone.pins.v1`), not the account (that would be
  a database column: Luke's OK first).
- **Not built yet = one tap to the desktop page, never a dead end.** A tile, thumb-bar key or the mini-player's title
  for a place not drawn yet goes straight to its desktop page (`placeHref` in `destinations.ts`), and the tile wears a
  DESKTOP tag (the coordinator, 2026-12-01). An `/m/x` address typed or shared shows the "desktop only for now" card
  (`app/m/[...rest]/page.tsx`, `DesktopOnlyCard.tsx`) with a plain link to the desktop page (no saved choice). Since
  step 12 the card promises nothing (the places left are the ones Luke kept on the desktop: "BEATBOX is made for a
  computer ... It stays on the desktop for now"), and an `/m` address no place owns shows NOTHING HERE with GO HOME. These
  links are Next `Link`s, a move inside the page, so a song playing carries on. When a step draws a screen, its folder
  (`app/m/media/`) takes the address over and its key joins `BUILT` in `destinations.ts`.
- **LAYOUT: AUTOMATIC, OLDER PHONE VIEW, DESKTOP VIEW** (PHONE VIEW until 2027-01-01; R1201-18; Luke, 2026-12-01: "make the phone view on mobile devices
  default, they can still acess desktop view through browser settings, make it an option in preferances too tho").
  One cookie, `debaser-layout`, read by the proxy before any page is made (`app/lib/phone/layout-choice.ts`):
  AUTOMATIC is no cookie (the default: follows what the browser reports; a phone gets THE DISC); OLDER PHONE VIEW is
  `phone-always` (this layout, `/m`, in this browser even with "Desktop site" ticked); DESKTOP VIEW is `desktop`. An old `phone` (PHONE VIEW
  pressed before R1201-18, when it beat the browser's own box) is read as AUTOMATIC, so nobody is stuck on the phone
  view with "Desktop site" ticked. Written by `/m/switch?to=auto|phone|desktop|phone-view&next=...`
  (`app/m/switch/route.ts`; AUTOMATIC takes the cookie away), kept a year. `next` is only ever an address on this site.
  The forward is sent as a bare path (`Location: /m`), never an address built from the request's: behind the Cloudflare
  tunnel the server is asked at localhost:3000, and until 2026-12-01 every press went to https://localhost:3000/m on
  the live site while every local drive passed (`Temp/check-phone-switch.cjs` asks the route as the tunnel does).
- **What the browser reports** (`browserSaysPhone` in `forward.ts`, read by `device-server.ts`): the
  `Sec-CH-UA-Mobile` hint first when the browser sends it (Chrome, Edge, Samsung Internet send `?1` on a phone and
  `?0` once "Desktop site" is ticked), else the user agent (Next's `userAgent`: `device.type` `mobile`; Firefox and
  Safari change their user agent for desktop mode). Never the screen width: a narrow desktop window must not flip.
- **DESKTOP** (the top line, `DesktopKey` in `PhoneShell.tsx`; R1201-18): saves DESKTOP VIEW and opens the desktop page
  of the screen it is pressed on (`desktopAddressFor` in `destinations.ts`: HOME and unknown addresses the board, a place
  its desktop page, MEDIA's search words along). Its EXPLAIN words say the way back: PHONE VIEW in the title bar, or
  LAYOUT in PREFERENCES. The same thing, not only its area (R1205-04): a screen a forward lands on goes back to that
  forward's own desktop address with its parts and the words that address reads (`desktopRuleFor` in `forward.ts`
  reverses `PHONE_FORWARDS`: `/m/read/<ref>?at=` → `/read/<ref>?at=`, `/m/profile/<id>`, `/m/docs/<id>`,
  `/m/lore/<slug>`, `/m/comic/1/2?panel=`, `/m/media/book/<ref>?show=`); the phone's own screens go to the desktop window
  that shows the same thing (`PHONE_OWN` in `destinations.ts`: a post `/forum#thread-<id>`, a letter `?letter=`, a room
  `?watch=`, REPORTS `?reports=1`); anything else its area, as before. DISCOVER's COPY LINK uses the same function.
  Proof: `check-phone-render` (every area's table), `check-phone-parity` (every forward comes back),
  `drive-phone-reading` 9g (pressed on a book and a comic page).
- **LAYOUT in SETTINGS** (`PhoneSettings.tsx`, words in `app/lib/phone/layout-options.ts`, shared with the desktop
  PREFERENCES row): the three choices with their sentences in full; the one that is on says ON and is marked
  `aria-current` (read from the cookie in the browser: the server render marks none). AUTOMATIC and PHONE VIEW land back on
  SETTINGS, DESKTOP VIEW on the board.
- **LAYOUT in PREFERENCES** (R1201-18 commit 3; `app/components/phone/LayoutChoiceRow.tsx`, one import and one element in
  `PreferencesWindow.tsx`): one line directly under BACKGROUND, above CURSOR, at every width: `LAYOUT [ AUTO ] [ PHONE ]
  [ DESKTOP ]`. The full names wrapped to two lines in the 384px window (+67px, measured), so the keys show `short`
  (`layout-options.ts`) and keep AUTOMATIC / OLDER PHONE VIEW / DESKTOP VIEW as their names; the sentences and "Kept in this
  browser only" are each key's EXPLAIN words. The one on is filled and `aria-current`. PHONE VIEW opens the phone HOME
  (the board stays a desktop page); AUTO and DESKTOP stay on the page. Proof: `drive-phone-layout.cjs --only=preferences`.
- **PHONE VIEW** (`app/components/phone/PhoneViewKey.tsx`): the way back, beside the account door in every desktop
  window's title bar (`SiteWindow.tsx`: one import, one element; not in `ProfileControl`, whose wrapper is hidden at
  the 1280 width a phone shows the desktop at). Shown on a touch screen only (`pointer-coarse`), so a computer never
  sees it; hidden while FILL WINDOW hides the title bar. It goes to `/m/switch?to=phone-view&next=/m`: AUTOMATIC on a
  browser that reports a phone (that already means THE DISC, and leaves "Desktop site" working), PHONE VIEW on
  anything else (a tablet or a touch laptop, where AUTOMATIC would mean the desktop).
- **One visit on the desktop** (`desktopOnce` in `forward.ts`: `?layout=desktop`): the proxy leaves that address alone
  and nothing is saved. ACCOUNT's PROFILE AND SECURITY and GET IT BACK use it, as does WATCH on MEDIA's KINO and server title cards: an errand
  on a desktop page must not switch the whole browser.
- **Who is sent to `/m`** (step 3; root `proxy.ts`, the rule in `app/lib/phone/forward.ts`): DESKTOP VIEW never,
  OLDER PHONE VIEW always, AUTOMATIC (to the same page under `/m/disc`, `layoutForward`) when the browser reports a phone and is not a bot. Forwarded (307, never cached, `Vary:
  User-Agent, Cookie, Sec-CH-UA-Mobile`) only from an address whose phone screen is BUILT: today the bare front door
  `/` (to `/m`), `/account` (to `/m/account`) and `/media` (to `/m/media`, only for the words in MEDIA's table
  below). `/forum` since step 8a only as the plain board (FORUM below); a window that opens over it goes to that
  window's own phone screen (next), and one the phone lacks stays the desktop page, so a phone is never locked out of it. Each build step adds its address to `PHONE_FORWARDS` and
  to proxy.ts's `matcher` (the parity check holds them equal).
- **A window opened from an address** (R1201-18's last piece, `app/lib/phone/window-words.ts`): a phone opening a shared
  link that names a desktop window, on any address the proxy sees, is sent to that window's own phone screen: a letter
  (`?letter=<id>`) to `/m/letters/<id>`, `?reports` to `/m/reports`, `?desk` to `/m/desk`, the ARCADE (`?arcade`,
  an invitation `?invite=<id>`, a challenge `?challenge=<id>&game=<id>`) to `/m/arcade` with the same words, a room
  (`?watch=<id>`) to `/m/room/<id>`, MY MUSIC (`?music`) to `/m/music?tab=mine` (the screen the desktop window opens
  on), the QUEUES (`?queues`) to MY MUSIC's QUEUE, RADIO or PLAYLISTS tab, SEARCH (`?search=1` empty, `?search=<words>`)
  to `/m/search` (`?q=<words>`). Each is read by the desktop window's own reader, so the two can't drift; they are plain
  word reads, so the proxy runs them as they are and nothing is copied. Only the window's own values cross: every other
  word on the address is dropped (`/forum?letter=abc&utm_source=x` to `/m/letters/abc`). A room's own link
  (`?join=<secret>`) goes to `/m/room/join` (`PhoneJoin.tsx`), which asks for the room and gives its place to `/m/room/<id>`.
  A room not on yet (`?watch=new`) keeps the whole address on the desktop page. Both win over any other window word, so
  the room is never lost; VANITY (`?music=vanity`) is not on the phone either. The same table answers a link tapped inside the phone (`phoneHref`), where a post's `#thread-` still wins.
  **A link preview's fetcher is never forwarded:** WhatsApp's, Discord's, Slack's, Telegram's and Facebook's fetch a
  shared link first to draw its card; Next's `userAgent` reads them as bots (Slack's picture fetcher as no phone), so
  they get the desktop page with its title and picture. `Temp/check-phone-parity.cjs` asks with each one's user agent
  through the proxy's own `deviceOf`. An address the matcher does not list never reaches the proxy: there the desktop window opens as before.
- **A computer on `/m` goes to the desktop page** (R1205-28 push 1; `desktopForward` in `destinations.ts`, `/m` and
  `/m/:path*` in the matcher): a link to a phone address opened on a computer lands on the desktop page that shows the
  same thing (`desktopAddressFor`: `/m/forum?view=gallery` to `/forum?view=gallery`, a post to `/forum#thread-<id>`,
  an address with no screen to `/forum`). It only moves a request with NO sign of a phone: not the hint `?1`, not a
  phone user agent (`phoneSign` in `device-server.ts`). The first drive showed why: Chrome re-asks the forwarded `/`
  to `/m` step with `?0` and a phone user agent, and a hint-only rule sent the phone back to `/forum`. Never moved: PHONE VIEW
  saved, a phone with DESKTOP saved that opens `/m` itself, the ANDROID app's web view (`; wv` user agent), and the handlers
  that are not screens (`PHONE_ROUTES`: `/m/switch`, which must save a computer's choice, and `/m/queue`). A bot is
  moved like a computer. Held by `Temp/check-phone-parity.cjs` and `scripts/drive-phone-layout.cjs` section 6
  (`--only=computer`). The tools ask `/m` as a phone: `npm run read` with no `--ua`, `npm run shot` (the PHONE cookie),
  and the phone drives open `/m` with the cookie
  (`olderPhone` in `scripts/browser.cjs`): without it a phone is sent on to THE DISC, which is also what `npm run read` then reads.
- **No cache rule may ever be put on `/`** (the coordinator, 2026-12-01) without first changing the computer's answer
  there: it is `307 /forum` with `Cache-Control: s-maxage=31536000` and no `Vary: User-Agent`, safe only because
  nothing between (Cloudflare reports DYNAMIC) keeps it. A cache that kept it would hand a phone the computer's answer;
  the phone's own answer is `private, no-store`, so a computer is never kept on `/m`.
- **Google's sign-in coming back** (R1201-18 ended the old `/account` exception, D8): Google and Supabase send the
  browser back to `/account`, which a phone is now forwarded from like any built screen. This site's client is
  Supabase's default, the implicit flow, so the live shape is `/account#access_token=...` (the `#` never reaches the
  server; the browser keeps it across the 307) and a refusal `#error=...&error_description=...`; PKCE's `?code=` is
  forwarded too, its query kept. The one AuthProvider reads the answer on /m/account as on /account. A return that does
  not end signed in (or carries Google's refusal) says so on /m/account in plain words (`SignInDidNotFinish` in
  `PhoneAccount.tsx`, the answer read once by `app/lib/phone/sign-in-return.ts` before Supabase clears it) with TRY ON
  THE DESKTOP PAGE (one visit) and USE THE DESKTOP SITE (saved). Only a real phone can show Google's own screens: Luke's
  own try is line 1 of FOR LUKE AT THE END in the hand-over.
- **Styles** (`app/m/phone.css`): token names only, every key at least a thumb high (`--spacing-tap`, 44 px), fields at
  16 px or more (or the phone zooms in), the sheet's slide only without reduced motion, `env(safe-area-inset-*)` for
  notches and the gesture bar. Nothing in it reaches the desktop: every rule is under a `phone-` class.
- **Back by a thumb from the left edge** (R1205-28 push 2; `app/components/phone/edge-swipe.ts`, used by `PhoneScreen`,
  so every screen with a ◀ has it): a touch that starts within 24 px of the left edge and moves right drags the screen
  with it. Let go past a third of the width, or flick it, and it does what ◀ does (back, or HOME with nothing behind);
  short of that it settles back. Never started on something that scrolls sideways (the chip rows), in a text field,
  inside `[data-no-edge-swipe]`, or while a sheet or pop-up is open (`[aria-modal="true"]`: back closes that first). A
  drag more down than across is a scroll. Under reduced motion nothing slides; past the line it just goes back. Android's
  own edge gesture (gesture navigation) takes the outermost strip before the page sees it, and it goes back too, so a
  thumb at the very edge does the same thing either way. Held by `scripts/drive-phone-swipe.cjs` (real touches, 8
  cases, the last a second finger mid-swipe, which must settle the screen back; `node Temp/run-mock-drive.cjs scripts/drive-phone-swipe.cjs`).

## Keeping up with the desktop
A change in `app/lib` reaches both at once. A change to desktop drawing does not, so before each phone step (and once a
week) read the commits that touched the mirrored files below since the phone screen last changed, and carry over what
matters. `Temp/check-phone-parity.cjs` (in `npm run checks`) fails if a top-bar module has no phone address, and prints
a WARN (without failing) when a new desktop window file (`app/lib/*/<name>-window.ts`) has no phone place yet (DOWNLOADS,
`?downloads=1`, R1201-41, is listed as not in the phone SPEC yet: a phone opening it gets the desktop page; so is IMPORT A
PLAYLIST, R1201-43; the dock's FORUM window, `?forum=1`, R1202-12, is the phone's own FORUM screen, `/m/forum`, its word
staying a desktop one; so are the dock's MEDIA window, `?mediawin=1`, and ACCOUNT window, `?accountwin=1`: the phone's
MEDIA screen, `/m/media`, and its ACCOUNT screen, `/m/account`). `Temp/check-phone-render.cjs` renders every phone component (a fake sign-in, music bar and
router) and tests what it draws, including that every key carries its words for EXPLAIN. The phone's pages wear
`PhoneScreen` (or `PhoneHome`) where a desktop page wears `SiteWindow`: `Temp/check-structure.cjs` holds them to that.

## The 43 features (numbers from the scout's inventory, `I:\DEBASER\sessions\scouts\R1130-71-inventory.md`)
"Phone now" is what a phone shows today. "Mirrors" is the desktop drawing to read before the step.

| # | Feature | Step | Phone now | Mirrors (desktop drawing) |
|---|---|---|---|---|
| 1 | Forum board, threads, comments, tags | 8, 14b | `/m/forum` (FEED, GALLERY, STREAMS, ACTIVITY: 14b), `/m/thread/<id>`, NEW POST as a sheet (step 8a) | `ForumBoard.tsx`, `ForumThreadCard`, `ForumGalleryView`, `Comment*` |
| 2 | SEARCH | 8 | `/m/search` (step 8b) | `SearchWindow.tsx`, `ForumSearchBox.tsx`, `ForumSearchResults.tsx` |
| 3 | COMMS | 8 | `/m/comms` and the comms line (step 8c) | `CommsConsole.tsx`, `CommsThreadPanel`, `CommsGroupBar` |
| 4 | Letters | 8 | `/m/letters/<id>` (step 8c); a profile's letter list and NEW LETTER on `/m/profile/<id>` (step 9a) | `LetterWindow`, `LetterCanvas`, `LetterDragLayer` |
| 5 | Notifications and presence | 8 | the top line's bell, a link to `/m/notifications` (step 8b); PING THIS PHONE on SETTINGS (Q9: "Site's own web pings"; see PING THIS PHONE below) | `NotificationBell`, `NotificationBalloon`, `NotificationMenu` |
| 6 | Moderation | 8 | REPORT and REPORT / BLOCK as a sheet, `/m/reports` for moderators (step 8d) | `ReportWindow`, `ReportsWindow`, `ModerationKeys` |
| 7 | Player bar, the one audio element | 5 | mini-player; NOW PLAYING on `/m/music` (step 5) | `MusicPlayer.tsx`, `CompactBar` |
| 8 | MY MUSIC, library, FILES audio | 5 | `/m/music`: MY MUSIC and FILES AUDIO tabs (step 5); uploading stays on the desktop | `MusicWindow.tsx`, `PersonalLibrary.tsx`, `MediaCatalogue.tsx` |
| 9 | QUEUE, PLAYLISTS, RADI-OH, HISTORY | 5 | `/m/music` tabs; QUEUE reorders by handles (step 5) | `QueueWindow.tsx`, `QueueHalf`, `QueuePlaylists` |
| 10 | Stream rooms, watch together | 6 | `/m/room/<id>`: the desktop's own `WatchRoom` (step 6) | `WatchWindow.tsx`, `WatchRoom.tsx`, `RoomScreen`, `RoomCanvas` |
| 11 | STREAM page | 6 | `/m/stream`: the live rooms as cards (step 6) | `CytubePage.tsx`, `CytubeLayout`, `CytubeLiveStreams` |
| 12 | SCREENS / REMOTE | 6 | desktop only for now (Q4) | `DeviceShareGate`, `RoomDeviceScreen`, `RoomRdpScreen` |
| 13 | MEDIA feed and search | 4 | card | `WebStream.tsx`, `WebMediaRow`, `WebFilterFold` |
| 14 | UP NEXT, FOR YOU, YOUR YOUTUBE | 4 | yes: YOUR YOUTUBE as a MEDIA chip (4b); FROM YOUR BROWSING in the feed (R1201-19); UP NEXT in the rooms (step 6); FOR YOU at the top of /m/discover, above the map (the desktop's own lanes through TagStation; its picks stay on the phone: MEDIA on the map, songs in the music bar, books on /m/media/book; NOT FOR ME kept; 14a, drive-phone-reading F1-F5) | `ForYou.tsx`, `ForYouParts`, `ForYouCommunity` |
| 15 | DISCOVER | 10 | `/m/discover`: the desktop's own map of words, every recipe word in the address kept (step 10b2) | `TagStation.tsx`, `TagStationMap`, `TagStationList` |
| 16 | FILES catalogue | 10 | `/m/files` (`?kind=`, `?cat=`, `?tag=`): the desktop's own catalogue, + UPLOAD and + NEW FILE pop-ups (step 10c) | `MediaCatalogue.tsx`, `MediaUploadWindow` |
| 17 | Books and READ | 10 | `/m/read` (`?file=`, `?for=`), `/m/read/<ref>` (`?at=`, `?h=`): the desktop's own reader, your shelf and your own files (step 10d); `/m/media/book/<ref>` (`?show=`, `?at=`): the desktop's own book page (step 10d2) | `BookPage.tsx`, `reader/ReaderPage.tsx` |
| 18 | RECOMMENDATIONS | 10 | `/m/recommendations`: the desktop's own page, its tabs and MAKE A RECOMMENDATION pop-up (step 10a) | `RecommendationsPage.tsx`, `RecommendationComposer` |
| 19 | DOCS and lore | 10 | `/m/docs` (`?folder=`), `/m/docs/<id>`, `/m/lore`, `/m/lore/<slug>`: the desktop's own browser, documents and live editor (step 10b) | `DocsBrowser`, `DocView`, `DocEditor.tsx` |
| 20 | Projects, concepts, notes, links | 10 | `/m/projects`, `/m/projects/debaser`, `/m/concepts`, `/m/notes`, `/m/links`: the desktop pages' own bodies (step 10a) | `app/components/projects/*Body.tsx` |
| 21 | COMIC reader (studio stays desktop) | 10 | `/m/comic` (`?panel=`), `/m/comic/<c>`, `/m/comic/<c>/<p>`: the desktop's own chapter list and reading column (step 10d) | `comic/ComicHome`, `ComicChapter`, `ComicZoom` |
| 22 | Profile and customiser | 9 | `/m/profile/<id>` (step 9a); EDIT PROFILE's customiser, PROFILE and PRIVACY tabs (step 9b); no CHAR on the phone, a line says it is built on the desktop (Q10: "Full sideways editor, later") | `PublicProfileWindow.tsx`, `ProfileCustomiserWindow` |
| 23 | Character workbench | later | none: EDIT PROFILE says CHAR is built on the desktop (Q10: "Full sideways editor, later", a backlog card) | `CharacterScene.tsx`, `CharacterViewport` |
| 24 | USERS | 9 | `/m/users`: the desktop's own directory (step 9a) | `UserDirectory.tsx`, `UserDirectoryRow` |
| 25 | Companion, CAT cursor | 2 | left out on the phone (no pointer to follow) | `Companion.tsx`, `CatCursor` |
| 26 | Arcade | 11 | `/m/arcade`: the arcade window's own `GamesHub`, full width, with `?invite=` / `?challenge=&game=` (step 11b) | `ArcadeWindow.tsx`, `GamesHub`, `GameMatch` |
| 27 | YOUR DESK | 11 | `/m/desk`: the desktop desk's own sections as cards (step 11a) | `DeskWindow.tsx` (`DeskBody`) |
| 28 | BEATBOX | 11 / 12 | desktop only for now (Q12 default): the honest card, the DESKTOP tile (step 12) | `app/features/beatbox/`, `BeatBoxRoom` |
| 29 | ANIMATE | 11 / 12 | desktop only for now (Q12 default): the honest card, the DESKTOP tile (step 12) | `app/components/animate/*` |
| 30 | BROWSER | 12 | desktop only for now (Q13 default, "an honest note; no promise"): the honest card, the DESKTOP tile (step 12) | `app/components/seeing/*` |
| 31 | LEAGUEBOT | 11 | `/m/leaguebot`: the desktop page's own `LeagueBot`, full width, with `?id=&server=`; `/leaguebot` forwarded (step 11c) | `LeagueBot.tsx` |
| 32 | PREFERENCES, themes | 2 / 9 | SETTINGS: theme, LAYOUT, NOTIFICATIONS, OUTSIDE PICTURES; the desktop-only rows named, with the way there (step 9b) | `PreferencesWindow.tsx`, `ThemeHost.tsx` |
| 33 | Backgrounds | 2 | off on the phone (flat paper) | `Aquarium.tsx`, `backdrops/*` |
| 34 | MODULOS | 2 | HOME follows the ticks | `ModulesWindow.tsx`, `SiteNav.tsx` |
| 35 | Shell chrome | 2 | the phone shell | `WindowLayoutHost.tsx`, `SiteWindow.tsx` |
| 36 | Account, sign-in | 2 / 9 | `/m/account`: sign in, new account, Google, sign out; lost account via the desktop page; YOUR PROFILE and PRIVACY (step 9b) | `AccountConsole.tsx`, `AccountForms` |
| 37 | Privacy | 9 | the PRIVACY first look; PRIVACY on `/m/account` and EDIT PROFILE's PRIVACY tab (step 9b) | `PrivacyFirstLook.tsx`, `PrivacySwitches` |
| 38 | First visit tour, EXPLAIN | 9 | the first-visit welcome, three screens with SKIP (step 9c); EXPLAIN is desktop-only (its words ride on every phone key) | `FirstVisitTour.tsx`, `ExplainLayer.tsx` |
| 39 | OPS desk | 12 | desktop only: no tile, `/admin/ops` never forwarded (step 12) | `OpsDesk.tsx` |
| 40 | Specimen page | 12 | desktop only: no tile, `/specimen` never forwarded (step 12) | `app/specimen/page.tsx` |
| 41 | Installable app / install file | 7 | the web app as before | `app/manifest.ts` |
| 42 | Extension store files | 12 | not a phone thing | `extension/`, `docs/extension-store/` |
| 43 | MEDIA servers, kino, live adapters | 4 | a title card each, WATCH on the desktop page (4b); pickers later; LIVE NOW (4a) | `ServerPickers.tsx`, `KinoSources.tsx` |

## MEDIA (steps 4a and 4b, `/m/media`)
- **What it is.** `app/m/media/page.tsx` draws `PhoneMedia.tsx`: the search box pinned at the top (it speaks the desktop's
  words: `in:youtube type:video sort:newest`), a row of chips (ALL, VIDEOS, MUSIC, READING, LIVE NOW, YOUR YOUTUBE, SOURCE ▾, SORT ▾),
  and the feed as one column of cards (`media/PhoneMediaCard.tsx`). The list scrolls in its own pane between the top
  line and the foot, so a video playing in a card is cut at the pane's edges and never shows over the bars. The address
  carries the desktop's own words (`/m/media?q=&in=&type=`), so a search link works on either layout.
- **A card.** Picture, title, creator (a press searches for more from them), facts, the why-line in the feed, and three
  keys: the main key by kind (a video: ▶ PLAY in the card; a sound: PLAY in the music bar; a readable book: OPEN BOOK, the
  desktop reader page for now; reading: READ ON <outlet> ↗; anything else: OPEN ON <source> ↗), QUEUE (the desktop's own
  `useQueueHalf`, so it goes where the desktop's QUEUE goes) and ⋯, the item sheet: OPEN ON ↗, and when signed in NOT FOR
  ME, SHOW LESS FROM THIS CHANNEL, MORE LIKE THIS and WHY THIS with the desktop's own press logic (`notForMe`,
  `pressHistory`, `forgetOne` in the existing mock and Supabase repositories: nothing new written), then WHAT, BY and
  ABOUT. Android's back closes a sheet first (`PhoneSheet.tsx` puts one step in the history while it is open).
- **Not on the phone yet** (the desktop page still has them): a media server's and KINO's own pickers (SERVER, SEASON,
  EPISODE, KINO's sources: their cards' WATCH opens the desktop page), the site's own files and catalogue finds in a search,
  DID YOU MEAN and related topics, STREAM ART, the RECOMMENDED and DISCOVER lists and the view modes, LIVE NOW's site
  rooms, WATCH IN A ROOM (step 6), faces beside the why-lines. FOR YOU is step 10 and UP NEXT steps 5 and 6. KEEP is not
  a desktop key, so the phone has none. The phone screen does not wear the constitution (the material) yet: it is
  readable in all eight (the contrast run), and wearing it is its own small step later.
- **KINO's and a server's titles (step 4b).** Each is a card in the feed's own place (`media/PhoneMediaTitleCard.tsx`):
  poster, title, `FILM · 1979 · KINO` or `SHOW · ON LUKE'S SERVER`, and WATCH ON THE DESKTOP PAGE (the same words plus
  `layout=desktop`, so the forward lets it through, for that visit only), where the pickers are. 4a's left-out line is
  gone. The SOURCE sheet still does not offer KINO (`NOT_ON_PHONE_YET` in `media/PhoneMediaSheets.tsx`): a KINO-only
  search is a page of WATCH keys, which is the desktop's job until the pickers come to the phone.
- **YOUR YOUTUBE (step 4b).** A chip after LIVE NOW (only while `NEXT_PUBLIC_GOOGLE_VIDEOS_LINK` is on) opens its view in
  place of the list, `/m/media?home=youtube` (`media/PhoneYouTubeHome.tsx`): signed out, LOG IN (to `/m/account`); not
  linked, LINK YOUTUBE and the desktop's own IMPORT YOUTUBE HISTORY; linked, IMPORT, REFRESH and UNLINK; Google's problem
  line; the videos as the phone's own cards, twelve a screen, MORE for twelve more. It uses the desktop's
  `useYourYouTube`, whose read is shared per page load with the feed's YouTube lane, so opening it asks Google nothing
  new. Any search, chip, sheet choice or creator press leaves it, as the desktop's does. One difference: UNLINK clears
  the view at once, but the feed's YouTube rows already read stay until the page is loaded again
  (`use-media-feed.ts` is glue the MEDIA lane owns, so it was not touched).
- **FROM YOUR BROWSING and KEPT IN BROWSER among the feed (R1201-19's fold).** The phone's feed folds BROWSER's cards
  in exactly where the desktop's does, through the same `foldFeed` (`app/lib/web/feed-fold.ts`): in each screen of 12,
  up to two cards of what you watched, heard or kept in BROWSER (before places 5 and 10, yours alone, from
  `useBrowsed`) and one page someone kept (before place 8, from the pages store). Each is a card of its own
  (`media/PhoneFoldedCard.tsx`) with where it came from said in words on its facts line (`VIDEO · youtube.com · FROM YOUR
  BROWSING`, `PAGE · example.org · KEPT IN BROWSER`), the why-line (`YOU WATCHED THIS IN BROWSER · 30 NOV`, `KEPT BY …`)
  and keys: OPEN (into BROWSER, which is a desktop page, so it opens at the desktop size and back returns here), PLAY or
  QUEUE (BROWSER's MEDIA key: goes where that last sent things) and NOT FOR ME (browsed cards only). The fold is used
  only on the default feed with no search, as on the desktop.
- **The forward and its query words** (`PHONE_QUERY` in `forward.ts`, held by `Temp/check-phone-parity.cjs`). A phone is
  sent from `/media` to `/m/media` only when every word of the address is one the phone's MEDIA honours, so a shared
  link never lands on a screen that drops what it pointed at:

  | Word on `/media` | What it opens on the desktop | On a phone |
  |---|---|---|
  | (none) | the default feed | forwarded |
  | `q` `in` `type` `from` `vibe` `lang` `live` `sort` `dir` | a search and its filters | forwarded, read the same way |
  | `in=kino` | KINO's titles and WATCH | stays on the desktop (a KINO title in any other search is a phone card whose WATCH opens the desktop page) |
  | `art` | STREAM ART | stays on the desktop |
  | `home=youtube` | YOUR YOUTUBE's own view | forwarded (step 4b): `/m/media?home=youtube`; any other `home` stays on the desktop |
  | `list` (`recommended`, `discover`) | RECOMMENDED, DISCOVER | stays on the desktop |
  | `watch`, `join`, `room`, `new`, `prelive`, `media` | a stream room, going live, a shared item | stays on the desktop |
  | `music`, `mine`, `archive`, `vanity`, `queues`, `playlists`, `radio`, `third` | MY MUSIC, QUEUE windows | stays on the desktop |
  | `desk`, `deskAuto`, `storage`, `arcade`, `invite`, `challenge`, `game`, `floor` | YOUR DESK, the arcade | stays on the desktop |
  | `history`, `letter`, `search`, `reports` | HISTORY, a letter, SEARCH, REPORTS | stays on the desktop |
  | `layout=desktop` | (the phone's own "open the desktop page") | stays on the desktop |
  | anything else | | stays on the desktop |

  `/media/book/...` and every deeper address is never forwarded. Config redirects still run first (`/media?kind=`,
  `?cat=`, `?tag=` go to `/files`).
- **Videos: the one layer.** The phone uses the desktop's one video layer (`FloatingPlayer.tsx`, mounted outside
  `DesktopOnly`), never a player of its own: PLAY calls `playFloating` without a room (a room would open the desktop's
  room window) and the card draws a box the layer sits over. When less than a third of the card's box is on screen, or
  the card is gone (a new search, another screen), the video moves to the **video tile** above the music bar
  (`PhoneVideoDock.tsx`, `app/lib/phone/media/video-dock.ts`): the same player, never reloaded. It goes back into the card
  when half of it shows again. The tile sits in the foot, so it grows `--bottom-bar` (PhoneShell publishes the foot's and
  the top line's heights) and never covers a card or the thumb bar; keys BACK (to the card), FULL (the layer's own full
  screen: turning the phone sideways cannot do it without a press) and ■ CLOSE. While the keyboard is up the foot steps
  aside and a playing video goes with it (it keeps playing, unseen, until the keyboard closes).
- **Sound** (the desktop's rule, from `MusicRoomKeeper`, which runs on `/m` too): a video starting pauses the bar's song;
  a song starting asks the video to pause (YouTube, Vimeo, Twitch and own files take the order; other frames don't). No
  service worker and no claim about playing with the screen off (Luke's Q1 is still open).
- **Shared with the desktop, and what is still mirrored** (never edit `WebStream.tsx` from this lane). The search's rules
  are not copied (R1204-10 step 1, 2026-12-04): `Filters`, `Shown`, `Source`, `MORE_ROWS`, `MAX_PULLS`, `sourceLabel`, the
  request and order helpers and `readSource` live in `app/lib/web/media-request.ts`, which both screens import (the
  phone's copy, `app/lib/phone/media/feed.ts`, is gone); `Temp/check-search-shared.cjs` fails if either screen defines one
  again. Nor are the search's state and live merge (R1204-10 step 2): the box, what shows, the rows as each source answers,
  `settle`, `ask`, `start`, `restart`, `browseWith`, the first answer, the hold, PeerTube hosts, LOAD MORE and the by-date
  top-up, MORE RESULTS and the picks order (`usePicksOrder`) live in `app/lib/web/use-media-search.ts`, which both screens
  call; it asks `readSource(..., undefined, true)`, the main list's way, for both. What differs comes in as options: the
  desktop hands it M14's kept search (`initial`) and clears STREAM ART, YOUR YOUTUBE and RELATED beside a new search
  (`onStart`, with `isCurrent` so a late DID YOU MEAN drops with its search); the phone writes its addresses under /m
  (`address: phoneMediaAddress`). `Temp/check-search-state-shared.cjs` fails if either screen keeps its own again. What
  stays in `app/lib/phone/media/use-media-feed.ts` is the phone's: the chip handlers (each names the desktop's), focus on
  its own cards, the empty state and the rows drawn. The ranked default feed itself is no longer copied (R1201-12, 2026-12-04): its loading,
  first-screen gate, profile, ranking, late lanes, BROWSER fold and LOAD MORE live in `app/lib/web/use-ranked-feed.ts`,
  which both screens call; `Temp/check-feed-glue-shared.cjs` fails if either ranks the feed itself again. The card copies `WebRow`'s `WEB_ORIGIN`, `EMBED_SANDBOX`,
  `embedReferrer`, `KIND_LABELS`, `readingKeyLabel` and `useBarPlay`; the sheet copies `FeedbackKey`'s presses. When
  any of those desktop lines change, carry the change over. `scripts/drive-phone-media.cjs` holds the copy to the
  desktop: both pages, the same recorded answers, the first dozen ids in the same order.

## MY MUSIC (step 5, `/m/music`)
- **One screen, seven tabs**, the tab in the address (`?tab=queue`; `app/lib/phone/music/tabs.ts`): NOW PLAYING (the
  bare address), QUEUE, PLAYLISTS, RADI-OH, HISTORY, MY MUSIC, FILES AUDIO. The HOME tiles MY MUSIC and QUEUE, the
  thumb bar's MY MUSIC and the music bar's title all open it; `/m/queue` opens the QUEUE tab.
- **Drawn for the phone:** NOW PLAYING (`PhoneNowPlaying.tsx`: a slot for Luke's drawing, title, credit, where it was
  heard, a scrub bar, ◀◀ PLAY/PAUSE ▶▶, LOOP, the heart where the desktop bar draws one, UP NEXT: n), QUEUE
  (`PhoneQueue.tsx`) and FILES AUDIO (`PhoneFilesAudio.tsx`: the catalogue's songs, PLAY and QUEUE, thirty a screen).
- **The desktop's own insides** (no window frame; they already lay out for a narrow screen): PLAYLISTS is
  `QueuePlaylists`, RADI-OH `RadioLoops`, HISTORY `HistoryLog` (from `HistoryWindow.tsx`), MY MUSIC `PersonalLibrary`.
  Their keys are the desktop's size, smaller than the phone's 44 px. HISTORY takes one prop from the phone (`onRoom`,
  the coordinator's (B), 2026-12-02): its PLAY on a video, PLAY FROM HERE and JOIN ROOM go to the room's phone address
  instead of the desktop's room window (see STREAM and ROOMS below).
- **QUEUE** is your own room's queue, the same copy the desktop's QUEUE window and the music bar read; in a live room,
  that room's. Each row still to play has a handle (≡: hold and drag; the arrow keys with a keyboard), ▲ ▼ and ×; the
  moves are the desktop's (`placeInQueue`, `moveInQueue`, the room's repository). A series that has started keeps
  its next episodes on top, as on the desktop. Signed out it is kept in this browser, with LOG IN.
- **The music bar** (`MiniPlayer.tsx`): its NEXT works while your queue has something next, not only the shelf.
- **Not on the phone yet:** uploading and folders in FILES (the desktop page; default, Luke may change: SPEC R8).

## STREAM and ROOMS (step 6, `/m/stream`, `/m/room/<id>`)
- **STREAM** (`PhoneStream.tsx`): the live rooms as cards, one column, from the very list the desktop's STREAM page
  reads (`useLiveStreams`, `usePrivateRoomLines` in `CytubeLiveStreams.tsx`), so a room shows on both or on neither,
  in the same order. Each card: LIVE · MUSIC or STREAM · the host, the room's name, what is on, and JOIN. A private
  room shows its counts and no key, as on the desktop. Signed out it says so, with LOG IN; joining needs no account.
- **The forward:** `/stream` and `/stream?tab=live` go to `/m/stream` on a phone. Every other tab (CANVASES, ABOUT) and
  a window the phone lacks (`?watch=new`, `room`, VANITY) stays on the desktop page
  (`PHONE_QUERY`, `PHONE_VALUES` in `forward.ts`; held by `Temp/check-phone-parity.cjs`); a window it has goes to its
  screen (WHO IS SENT TO /m, "A window opened from an address").
- **A room** (`PhoneRoom.tsx`): JOIN opens `/m/room/<id>`, the room's own phone address. The desktop's own room is
  mounted there, not copied: `WatchRoom` (the picture, sync, presence, chat, the queue's crowns, moderation) and
  `RoomDoor` (a room that asks for a name or a password first), so a rule the WATCH lane changes changes here too. What
  the desktop's room window does around it (`RoomWindow` in `WatchWindow.tsx`: entering, being removed, the leave
  question) is done the same way without the window; the room's columns stack below 640 px by themselves
  (`ROOM_COLUMNS`). The phone never calls `openWatch`, so no desktop window opens.
- **GO LIVE** (accounts only, as on the desktop; `app/lib/phone/go-live.ts`): the desktop's GO LIVE announces the room
  you are already in by opening its window on WHO CAN JOIN. The phone waits for your main room the same way, makes sure
  it is saved, leaves the room the desktop's own ask (`returnGoLiveAsk`, which `WatchRoom` takes as it is drawn) and opens
  the room's phone address: the room with its settings open on WHO CAN JOIN. No desktop file edited.
- **HISTORY's PLAY on a video** (MY MUSIC): puts it on in your room and goes to the room's phone address.
  `playInMainRoom(source, title, startAt, { open: false })` (main-room-play.ts, the coordinator's (B), 2026-12-02) does
  what the desktop's PLAY does without opening the room window and hands back the room's id; `HistoryLog`'s optional
  `onRoom` (absent on the desktop: unchanged) hands it to the phone, which moves there. PLAY FROM HERE and JOIN ROOM in
  a room's fold do the same. The desktop's "you are in somebody else's room" ask is not asked: it is asked only while
  that room's window is on screen, and on the phone being in a room is being on its page, which HISTORY is not (you left
  it as LEAVE leaves it for a viewer). `Temp/check-play-unopened.cjs` holds both paths; drive-phone-rooms step 8.
  MEDIA's WATCH IN A ROOM on the phone: not yet.
- **LEAVE:** your own main room is not left by it (it plays on, as when its window is folded on a computer); anybody
  else is asked about an unsaved canvas first, and a live room's host who hosts next.
- **Walking away without LEAVE (R1202-03):** a live stream's host who leaves any other way (a thumb-bar or top-line key,
  any same-site link, ◀, the edge swipe, Android's back, a link the app opens, a window the site opens as a screen, the
  COMMS banner) gets the same question first, and the screen stays until it is answered. END STREAM or LEAVE goes where
  they were going (the last way out pressed: a second key while the question is up only changes that, never a second
  question); STAY stays. One guard at a time, `app/lib/phone/leave-guard.ts`, set by `PhoneRoom` only while there is a
  question to ask (you host, the stream is live, not your own room, not a music room) and cleared on every way out: the
  room screen goes, the stream ends, hosting passes on, you sign out. Back can't be asked about before it happens, so
  while the guard is set the room keeps one history step of its own on top (as a sheet does); back takes it, the question
  comes up and the step goes back, so one more back asks again. Leaving replaces or skips the step and clearing takes it
  back, so one back from the screen you land on opens the room's address, as without the guard. A link is clicked again
  once the step is gone, so it does what it always does (DESKTOP still loads the desktop page). The room's own close says
  it was left a second time once END STREAM ends the stream; `PhoneRoom` acts on the first only. Not covered: closing
  the tab or the app (the room hands itself over once the tab is gone, as on a computer). The desktop is unchanged.
- **Not on the phone (desktop only for now, Q4's default):** SCREENS and REMOTE (sharing a screen or a device into a
  room). The picture's float key (PIP) does nothing on the phone: the picture already fills the screen.

## FORUM (step 8a, `/m/forum`, `/m/thread/<id>`)
- **The board** (`PhoneForum.tsx`): the FEED as one column, sorted as the desktop sorts it (`selectBoardThreads`, HOT
  by default, pinned posts first) from the same store (`useForum`). Each row is the desktop's own `ForumThreadCard`,
  closed: its title, credit strip, tags and the band of words. HOT / NEW / TOP (with its frames) and the tags are in the
  address in the desktop's own words (`sort`, `t`, `tags`, `match`), so the top line's DESKTOP key carries them over.
  20 rows, then MORE. The four tabs (step 14b) sit above the sorts as chips: FEED, GALLERY (the desktop's own
  `ForumGalleryView`, the posts with a picture as tiles), STREAMS and ACTIVITY, in the address as the desktop writes them
  (`view`; FEED writes none), and all six sorts are offered. STREAMS and ACTIVITY set the tags aside and say so. An
  empty tab says the desktop's own line (`emptyBoardLine`) with its CLEAR TAGS / FEED / ACTIVITY keys.
  `drive-phone-forum.cjs` step 10.
- **A post** (`PhoneThread.tsx`): a tap on a row's title opens `/m/thread/<id>` with the card open (the post, its
  replies, REPLY and the reply box), marked read as the board marks it. Its title row does not fold it shut (the back
  gesture leaves). A reply's own address, `#comment-<id>`, is scrolled to.
- **+ NEW POST**: a sheet with the desktop's own form, `NewPostForm bare` (ASK 1, the coordinator's OK 2026-12-02: the
  form without its window; absent, the desktop window as before). Filing a post opens it at its phone address.
- **Phone links** (`app/lib/phone/phone-href.ts`, `PhoneLinks.tsx`): the desktop cards' links name desktop addresses;
  a tap is caught on the way down (before the link's own handler, no desktop file edited) and goes to the phone screen:
  `/forum#thread-x` to the post, `#comment-x` to its post at the reply, `#tag-x` to the board narrowed to it, and a
  built place by the proxy's own rule. Another site, a new tab, a download, `#`, or a place with no phone screen yet is
  left alone (its desktop page opens). `Temp/check-phone-href.cjs` holds the table.
- **The window bridge** (`PhoneWindowBridge.tsx`, in the phone shell only): the desktop's windows are not drawn on /m,
  so a slot a card sets there (REPORT) would wait for nobody. The bridge reads it and answers the phone's way: REPORT
  opens a phone sheet holding the desktop's own form (step 8d, below).
- **The forward:** `/forum` plain, `?view=feed`, `?tags=`/`?match=`, and `?sort=hot|new|top` with `?t=` go to `/m/forum`
  on a phone; a shared `/forum#thread-x` keeps its `#` across the 307 and opens the post. A window word goes to that
  window's phone screen (R1201-18, "A window opened from an address"); a window the phone lacks, unknown tabs and sorts
  stay on the desktop board.

## FORUM, one page (the record: `/m/disc/forum`, `/m/disc/thread/<id>`)
What a phone shows for POSTS on THE DISC since January 2027. `/m/forum` and `/m/thread/<id>` (OLDER PHONE VIEW) are the screens above,
untouched, and GALLERY, STREAMS, ACTIVITY and a stream's own address on the record are those screens still. **The way back is one
line:** `ONE_PAGE` in `app/components/phone/forum/page/ForumPlace.tsx`.

- **One page, newest first.** A cover says how much is new and names the first three, a quarter of the screen at most; under it every post lies whole, with its last three
  answers and a line to answer on. What is new comes first, then the band THAT WAS EVERYTHING NEW, then the rest down to the first post
  (40 lie open). The thumb only ever goes up; nothing opens.
- **The rules are pure** (`app/lib/forum/one-page.ts`, held by `Temp/check-forum-one-page.cjs`, which plants a fault for each rule
  and must see it). New: written after one's own mark on that post; on a post never read, after one was last here or within 30 days;
  nothing, for somebody who was never here. Order: answers to one's own posts, a pinned one, then what was said last.
- **Settled once** (`visit.ts`): order and NEW stay as they were when one came in. Reading is kept at once (the end of a post in sight
  for 0.9 s) and moves nothing. What others write meanwhile waits on a key, "2 NEW", in the foot line; one's own words stand at once.
  The look outlives the page, and after ten minutes away it is a new one.
- **One post's address** shows that post first and the others under it; somebody without a name gets that post alone and THE REST OF
  THE FORUM. `#comment-x` unfolds the answers and stops at that one. A `#tag` narrows the page (`?tags=`), SHOW ALL undoes it.
- **A name is one touch to the person.** ANSWER, PUT IT IN A LETTER, COPY A LINK TO THIS, REPORT and a moderator's keys are behind the
  three dots at the end of the name's line.
- **Writing** (`ForumWriter.tsx`): the first line of a post is its name. Half-written words are kept in this browser at every letter
  (`app/lib/forum/phone-drafts.ts`); sending without a name goes through `needName` (`app/lib/door/need-name.ts`) and loses nothing.
  A picture is made smaller (2000 wide) and filed only when one sends.
- **A pinned post one has read is short:** its name and READ IT AGAIN, until something new is said on it; whoever goes to it (FIND, its
  address, ANSWER) has it whole. On its side the phone is low: GALLERY, STREAMS and ACTIVITY stand in the one row with the name.
- **A long way is not flown through:** FIND and the cover's lines put one down a screen before the post and glide from there.
- Not here, and on `/m/forum`: the sorts, FILE UNDER, faces and flags beside names, an answer's number, the exact date.
- Proof: `node Temp/run-mock-drive.cjs scripts/drive-forum-one-page.cjs --part look|ways|write|rest|sizes`.

## ROOM, the seat (the record: `/m/disc/room`, `/m/disc/room/<id>`)
What everybody with a phone gets for a room on THE DISC since January 2027. **The way back is one line:** `FOR_ALL` in
`app/components/phone/rooms/seat/use-seat.ts` (`false`: only with `?try=b`, kept for the tab; `?try=off` ends it). `?try=0` shows one tab the older layout until about 9 January.
`/m/room/<id>` (OLDER PHONE VIEW) is the screen above, untouched. Sketch A can be opened at `?try=a` until about 9 January; then
`rooms/try/` and `scripts/drive-room-try.cjs` go.

- **The room itself is the site's own** (`WatchRoom.tsx`): player, keeping in step, who leads, who may do what. It hands its pieces
  (`seat/room-pieces.ts`) to `seat/RoomSeat.tsx`, which only says where each one stands. A rule changed there is changed here.
- **The player stands at one place in the page** and is moved by the style sheet alone (`useGivingWay`: a transform). Put it in a sheet, or
  in a branch, and it starts again. `window.__made` in the drive counts it.
- **A flick down and the picture gives way**, half as large at the top, its name and LARGE beside it; a flick up and it is large. It rests large
  or small (scroll-snap). No key ever lies on the picture. Small, an unseen key over it makes it large: another site's player
  would keep the touch to itself.
- **Chat, the newest on top,** right under the picture, with the hour. What was said over something else stands under its name.
- **A comment** is left by COMMENT AT 3:12, beside SEND, which is there only while something is written; the moment is the one at which one
  began. **Nothing new is kept for it** (`app/lib/watch/remarks.ts`, `Temp/check-room-remarks.cjs`): its words begin with the moment
  ("3:12 the wind here") and the line's own second is the same one. Both must agree, so "10:30 I am off to bed" is chat. On a computer it
  reads as those words. A mark of its own in the database would be one column; that waits for a yes.
- **Comments of other evenings come again** as their moment goes by (`seat/use-again.ts`), from the lines the thing's DISCUSS page shows, so
  who may see them, and whose name, is the database's own rule. Chat of other evenings does not.
- **The foot:** where one writes, HOME, MORE. Above it NEXT with its name, and PLAY for whoever runs the room. In somebody else's room MUTE
  stands where PAUSE would, and LEAVE ROOM in the head. Everything else is in MORE, in words; the whole queue, the settings and the devices
  are still the desktop's windows, opened from there.
- Proof: `node Temp/run-mock-drive.cjs scripts/drive-phone-seat.cjs --part two|use|look|sizes` (`two`: two people with an account each).

## SEARCH and NOTIFICATIONS (step 8b, `/m/search`, `/m/notifications`)
- **SEARCH** (`PhoneSearch.tsx`): the desktop SEARCH window's own body (`SearchBody`), the same groups from the same
  stores, inside the phone links, so a post found opens on its phone screen and a place with no phone screen opens its
  desktop page. The words are in the address (`/m/search?q=`); new words in the box search again on the same screen.
  Opened by the top line's ⌕ key and HOME's SEARCH tile, and by a phone opening `?search=1` or `?search=<words>` on a
  forwarded address (R1201-18).
- **NOTIFICATIONS** (`PhoneNotifications.tsx`): the desktop's `NotificationMenu` without its title bar
  (`chrome={false}`), inside the phone links: a reply or a tag opens its post, marked read. The top line's bell is now a
  link to it (`N NEW`, quiet when nothing is new; signed in only).
- **The window bridge, more**: SEARCH asked for from a desktop inside opens `/m/search`; the ARCADE (an invitation, a
  CHALLENGE) and YOUR DESK (the list's DESK key) open their phone screens (`/m/arcade?invite=...`, step 11b;
  `/m/desk`, step 11a). A slot left open from a desktop page is shut when the phone shell is first drawn, never followed.
- **Outside links in the app**: a new-tab link to another https site inside the phone links (SEARCH's OUTSIDE group)
  opens in the phone's browser inside DEBASER's app; on a browser it is the plain new-tab link.

## COMMS (step 8c, `/m/comms`)
- **COMMS** (`PhoneComms.tsx`): the desktop's own `CommsConsole` inside the phone links. At phone width it is already
  one pane at a time: the list of conversations, then the open one with `[ ← LIST ]` (a thumb's height in phone.css) and
  the reply box (ENTER sends). A phone asking for `/comms` is sent here (`PHONE_FORWARDS`); `/comms/...` and `/comms?<any word>` are not (COMMS reads
  no words, so a word is a window's and stays on the desktop page).
- **The comms line** (`PhoneCommsBanner.tsx`, drawn by the phone shell on every /m screen): a message from somebody
  else that arrives while the reader is elsewhere on /m shows one line under the top line: who (the group's name for a
  group), and the first 80 characters. A press opens COMMS with that conversation picked; × hides it; it goes by itself
  after 8 seconds (a newer message starts the clock again; nothing else does). The rule for what is news is the desktop pop-up's (`commsNews` in `app/lib/phone/comms-line.ts` asks
  `threadsWithNewMessages`): what is stored when the page opens is history, the reader's own words are never news, and
  on COMMS itself nothing shows. Another account signed in on the same page starts from nothing known: its first
  snapshot is its history (one message landing at that very moment would be taken as history too). Unlike the desktop pop-up it marks nothing read. The desktop's pop-up window is never
  drawn on /m.
- **Known limit**: OPEN picks the conversation, but the console opens on its list (its one-pane choice lives inside
  `CommsConsole`, a desktop file); the picked conversation is the highlighted row at the top. One more tap opens it.
- **The mock store and other tabs**: the mock comms store now hears a write by another tab of the same browser (the
  browser's `storage` event), which is how the drive makes a message arrive.

## LETTERS (step 8c, `/m/letters/<id>`)
- **One letter** (`PhoneLetter.tsx`): the desktop letter window's own insides, `LetterBody` (exported from
  `LetterWindow.tsx`, the window itself unchanged: the coordinator's ASK 3), full width inside the phone links: its name in
  its colour, the owner's keys (SETTINGS, SEND TO, PRIVATE/PUBLIC, SHUFFLE, a thumb's height in phone.css), the canvas, the
  add-a-link box and the pop-ups that open from a card. The canvas keeps its 4:3 shape at the screen's width and its
  cards shrink at phone width as they already did, so nothing is scaled; SEND TO and a card's pop-up are the shared
  pop-up window, which fits 390 and 360 as it is (no sheet was needed).
- **The ways in**: a link naming `?letter=<id>` on any desktop page (a profile, the board, a message) opens
  `/m/letters/<id>` (`phoneHref`); a letter opened by a desktop inside the phone mounts (HISTORY's OPEN THE LETTER on MY
  MUSIC, FOR YOU) goes there through the window bridge. A PLAY pressed in a card's pop-up files the board's address
  (`/forum?letter=<id>`) in HISTORY, which opens the letter on either layout.
- **A person's letters** and the owner's NEW LETTER come with the profile (step 9a, below). A phone
  opening a shared letter link (`?letter=<id>` on a forwarded address) is sent to `/m/letters/<id>` (R1201-18). Carrying a letter onto a person (the desktop's drag) has
  no phone form: SEND TO does the same.

## REPORT and REPORTS (step 8d, the sheet and `/m/reports`)
- **REPORT** (in `PhoneWindowBridge.tsx`): a card's REPORT (a post, a reply, a message, a person) opens a phone sheet
  holding the desktop report window's own form, `ReportForm` (and `BlockPart` for REPORT / BLOCK), exported from
  `ReportWindow.tsx` with the window itself unchanged (the coordinator's ASK 4): the reasons, a line of detail, SEND
  REPORT, then REPORT SENT; BLOCK where the desktop offers it. A fresh form for each person or line, as the window does.
  Signed out, the sheet says SIGN IN TO REPORT. CLOSE or BACK shuts it.
- **REPORTS** (`PhoneReports.tsx`, `/m/reports`): the moderators' window's own insides, `ReportsBody` (exported from
  `ReportsWindow.tsx`, the window unchanged): OPEN, DONE, LOG and MODERATORS, each report with HIDE, BAN, UNBAN and
  DISMISS, full width. Anyone else sees REPORTS IS FOR MODERATORS. (the desktop draws nothing for them).
- **The ways in**: the bell's report alert and any link naming `?reports=1` on a desktop page goes to `/m/reports`
  (`phoneHref`, pages only); REPORTS opened by a desktop part inside the phone mounts goes there through the window
  bridge. Every key in both is a thumb's height (`phone.css`). A phone opening such an address on a forwarded
  page is sent to `/m/reports` too (R1201-18), as for letters.

## USERS and a profile (step 9a, `/m/users`, `/m/profile/<id>`)
- **USERS** (`PhoneUsers.tsx`): the desktop's own directory, `UserDirectory` as it is (the full listing: every account
  with its lamp, [ MESSAGE ] and [ CHALLENGE ]), inside the phone links. A name or a picture opens the person's phone
  profile; [ MESSAGE ] opens the conversation and goes to `/comms`, which the proxy sends to the phone's COMMS.
- **A profile** (`PhoneProfile.tsx`): the desktop's own `PublicProfileWindow`, which already stacks into one scrolling
  column below the desktop's wide layout: the picture history, the track, the bio and tags, the person's letters (the
  owner's [ + NEW LETTER ] and its pop-up; MAKE LETTER opens the phone's letter screen through the window bridge), the
  comments (comment, then a pop-up per aspect), their room. The title is the person's name (`profileTitle`), as on
  the desktop. The pop-ups it draws (NEW LETTER, a comment, EDIT PROFILE's customiser) are the shared pop-up window, which
  is the screen's width less a margin and, under 640 px, keeps no remembered size and shows no edge grips; no desktop
  file was changed. On the phone (`phone.css`) a USERS row's picture and name, and a comment row's picture and remark
  on the profile's comment wire and comment line (20 px links on the desktop), are a thumb's height.
- **The ways in**: a phone asking for `/users` or `/profile/<id>` (the plain address; a shared `#profile-comments` keeps
  its `#`) is forwarded (`forward.ts`: `/profile/:userId` is the one forward with a varying part, in the proxy's matcher
  as written); a word on either (a window over the page) keeps the desktop page, and `?letter=` over a profile is the
  letter's own screen. Inside the phone, every profile link on a card, a comment or a row (`/profile/<id>`) now opens
  the phone profile (`phoneHref`).
- **Not yet**: the character workbench waits for Q10.

## SETTINGS, ACCOUNT and EDIT PROFILE (step 9b, `/m/settings`, `/m/account`)
- **SETTINGS** (`PhoneSettings.tsx`) gains the rest of PREFERENCES that changes something on a phone: NOTIFICATIONS (the
  desktop's own `NotificationSwitches`, saved to the account; signed out it draws nothing, as on the desktop; a phone line
  under them says they decide what reaches NOTIFICATIONS and what PING THIS PHONE pops up, below; the desktop's shared
  words are unchanged) and OUTSIDE
  PICTURES (the same three choices as the desktop's row, kept in this browser only, `outside-pictures.ts`).
- **ON THE DESKTOP**: CONSTITUTION, BACKGROUND, THE COMPANION, CURSOR, WINDOWS and EXPLAIN change only the desktop (the
  phone has no moving backgrounds, no companion, no pointer and no windows, and does not wear the constitution yet), so
  one card names them, with OPEN THE DESKTOP SITE (the desktop for this visit, nothing saved) to set them there.
- **ACCOUNT** (`PhoneAccount.tsx`), signed in: YOUR PROFILE (opens your phone profile, where EDIT PROFILE is) and PRIVACY
  (the desktop's own `PrivacySwitches`, as the PRIVACY first look promises: "later in ACCOUNT, under PRIVACY").
- **EDIT PROFILE**: the desktop's own customiser in the shared pop-up window (9a): the PROFILE and PRIVACY tabs work as
  on the desktop, unsaved work asks before a tab change or a close. On the phone there is no CHAR tab (the workbench
  needs a mouse and the window's whole width): a line under the tabs says your character is built on the desktop site,
  with DESKTOP on the top line as the way there. Luke, 2026-12-04, to what the workbench should be on a phone: "Full
  sideways editor, later" (a backlog card, after the rest of the phone layout). The branch is `isPhonePath` in
  `ProfileCustomiserWindow.tsx`, as `LetterWindow.tsx` does it; the desktop window is unchanged.
- On the phone (`phone.css`) the NOTIFICATIONS and PRIVACY keys are a thumb's height. No desktop file was changed.

## The first-visit welcome (step 9c, every `/m` screen)
- **What**: the first time a browser opens the phone layout, a sheet over the screen shows three short screens, words
  only: WELCOME TO DEBASER_OS (what the site is), GETTING AROUND (the thumb bar, the top line, SETTINGS) and YOUR
  ACCOUNT. NEXT and BACK move between them, "N OF 3" says where you are, SKIP is on the first two. The last screen,
  signed out: SIGN IN (opens ACCOUNT) and LOOK AROUND; signed in: DONE. The title takes the focus on each screen.
- **Once per browser** (`app/lib/phone/welcome.ts`): SKIP, DONE, LOOK AROUND and SIGN IN keep `debaser.phone-welcome.v1`
  in this browser and it never shows again; another tab finishing it closes it here too. A browser that has had the
  desktop's tour (`debaser.tour.v2`, kept by FirstVisitTour) is never welcomed. A browser that refuses storage sees it
  closed for the visit and again on the next. The server never draws it (no flash for a returning reader). A browser
  driven by a script (drives, captures, shots) is not welcomed unless it asks with `debaser.tour.drive`, the desktop
  tour's own rule (`automatedWithoutTour`), so a drive about another phone screen never meets the sheet; its own drive
  asks. Once up it stays until closed, even if the account's desktop tour mark lands in this browser after sign-in. The
  sheet is never taller than the screen (it scrolls on a short phone).
- **Where**: `PhoneWelcome.tsx`, mounted in `PhoneShell.tsx` after the PRIVACY first look, so on a first visit that owes
  both, the welcome is in front and PRIVACY follows when it closes. The desktop never mounts it.

## READING AND MAKING (step 10; `android-step10-plan.md`)
- **The way in, for all of step 10:** a phone asking for a step 10 desktop address is forwarded to its `/m` screen
  (`PHONE_FORWARDS`), which is also what keeps the desktop components' own `router.push` to a desktop address on the
  phone (the proxy answers it). A link inside a pop-up (it sits on `document.body`, outside the link catcher) keeps its
  desktop address and opens the desktop page: never a dead end.
- **RECOMMENDATIONS** (10a, `/m/recommendations`, `?open=<id>`): the desktop page's own body (`RecommendationsPage`) as it
  is: PUBLIC, FOR YOU, SENT; a recommendation opens its letter in the shared pop-up; MAKE A RECOMMENDATION opens the
  composer, whose two halves stack under 768 px (its ▲ ▼ × keys do what dragging does on the desktop).
- **PROJECTS** (10a, `/m/projects`, `/m/projects/debaser`, `/m/concepts`, `/m/notes`, `/m/links`): the desktop pages were
  inline server content, so each body moved into `app/components/projects/*Body.tsx`, which the desktop page (inside its
  window, with its own hidden heading) and the phone screen both draw. The desktop windows' HTML is byte for byte what it
  was (the 10a proof). The shelves' chips link to `/lore` (on the phone since 10b) and `/files?kind=audio` (on the
  phone since 10c). An outbound link on LINKS is a word with its address only on hover (the list is empty today).
- **DOCS and lore** (10b, `/m/docs`, `?folder=`, `/m/docs/<id>`, `/m/lore`, `/m/lore/<slug>`): the desktop's own
  `DocsBrowser`, `DocView` and `LoreDirectory`, mounted as they are; a lore page draws what the desktop page draws in the
  same order (the strip, a CHARACTER's first panel and APPEARS IN from the COMIC lane's `ComicLoreLinks`, unchanged, and
  the read noted in FOR YOU's history). Editing works by touch (Q11's default, its recommended yes): the live
  editor (Tiptap + Yjs) and its toolbar are the desktop's; the keys above the keyboard and margin comments as a sheet are
  not built yet. The people-here pointers follow a mouse, so a phone shows none of its own. `forward.ts` now takes addresses with one varying part (`PHONE_PATTERNS`: a profile, a document, a
  lore page); `/lore/a/b` and anything deeper is not forwarded. Since 10d it matches an address part by part, so a pattern may
  have more than one varying part (`/comic/:chapter/:page`); a part may be held to a shape (`PART_SHAPES`: a chapter or a
  page is 1 to 4 digits, so `/comic/studio` stays desktop).
- **DISCOVER** (10b2, `/m/discover` and its recipe's 18 words): the desktop's own `TagStation` behind its sign-in gate,
  mounted as it is. Its panels already stack when narrow; the map and the list are the desktop's. A word picked or a view
  switched writes `/discover?...`, which the proxy answers with `/m/discover?...` (the way in above), so the phone stays
  on its screen. COPY LINK copies the desktop address of the same recipe (`/discover?...`, `desktopAddressFor`; R1205-02),
  so a computer opening it gets the desktop page and a phone is forwarded back to `/m/discover?...`; on the desktop it
  copies the address as it is. A window's word on `/discover` stays desktop.
  The about fold's credit links (WIKIDATA, TVMAZE, WIKIPEDIA) are a thumb's height (`phone.css`, `.phone-discover`).
- **FILES** (10c, `/m/files`, `?kind=`, `?cat=`, `?tag=`): the desktop's own `MediaCatalogue`, mounted as it is. It
  writes its links from the page it is on (`usePathname`), so a section, a category or a tag stays on `/m/files`;
  + UPLOAD and an audio shelf's + NEW FILE and + NEW FOLDER open the shared pop-ups. `/files/<id>` (a file itself) is
  never forwarded. MY MUSIC's FILES AUDIO tab (step 5) stays as it is, the same files as a list to play.
- **READ** (10d, `/m/read` with `?file=` and `?for=`, `/m/read/<ref>` with `?at=` and `?h=`): the desktop's own
  `ReaderPage`, mounted as it is, filling the room between the title line and the foot (`.phone-read`). A bare work's own
  `router.replace` to `/read/<copy>` is answered by the proxy with `/m/read/<copy>`; your own file opens from this
  browser (IndexedDB), nothing uploaded. The reader's [ ◀ BACK ] with nothing behind it and the shelf's BOOK PAGE go to
  the book's page on the phone (below).
- **BOOK** (10d2, `/m/media/book/<ref>` with `?show=` and `?at=`): the desktop's own `BookPage`, mounted as it is
  under MEDIA (the book, every legal way to get it, READ YOUR OWN COPY, its editions and its readers). READ YOUR OWN COPY
  opens `/m/read?for=<work>`, BACK TO MEDIA `/m/media`, a reader's THEIR THREAD `/m/thread/<id>`; an old highlight link
  (`?at=`) is sent on by BookPage's own `router.replace` to `/read/<ref>`, which the proxy answers with `/m/read/<ref>`.
  Its word links are a thumb's height (`.phone-book`). Any other word on it, and anything deeper, stays desktop.
- **COMIC** (10d, `/m/comic` with `?panel=`, `/m/comic/<c>`, `/m/comic/<c>/<p>`): the desktop's own `ComicHome` and
  `ComicChapter`, mounted as they are; a board thread's `?panel=` finds its page and lands on `/m/comic/<c>/<p>`. The
  panel's WHO links open `/m/lore/<slug>`. The zoom is the desktop's, lifted over the foot (`.phone-comic`). The studio
  (`/comic/studio`) stays desktop.

## PING THIS PHONE (pings; Luke's Q9 "Site's own web pings", his database OK 2026-12-05)
- **What a member sees**: on SETTINGS under NOTIFICATIONS, one key PING THIS PHONE: OFF/ON (`PhonePings.tsx`). On asks
  the phone's own question, then a reply, a tag, a message, a letter or an invite pops up on the phone even with the site
  closed, like a text: `REPLY · WHO` and up to 100 characters; a tap opens that thing on the phone (`/m/thread/<id>`,
  `/m/comms`, ...). The NOTIFICATIONS switches above still decide which kinds exist. Any sign-out (SIGN OUT on
  `/m/account` or the desktop's; `AuthProvider`) stops this browser's pings first (3 s at most), so a shared phone never
  keeps the last member's; if that sign-out could not reach the database, the next SETTINGS visit finds the browser
  holding a phone the member's list definitely lacks and forgets it (a failed lookup forgets nothing). A phone subscribed under an old site key shows OFF, and ON makes it afresh. An iPhone in a browser tab is told to add DEBASER to its home screen first (Apple
  pings only home-screen sites); inside the DEBASER Android app (its WebView has no web pings) a line says pings come
  later there; a browser with no pings says so.
- **How it runs**: the browser's own push service (Google for Android Chrome) carries a locked ping; nothing new outside.
  `public/sw.js` shows it and opens only `/m` addresses (the same worker keeps the asleep page, below). `app/lib/push/client.ts`
  subscribes and keeps the phone in `push_subscriptions` (mock: localStorage, `repository.ts`). In the database, two
  triggers (a new bell line, a new COMMS message) call `/api/notify/push` through `pg_net` only when the member has a
  phone; the route (`app/lib/push/send.ts`) asks the database which phones and what to say (`notify_push_payload`,
  which checks the lock), locks and signs each ping with `@block65/webcrypto-web-push` (MIT) and the VAPID key, and
  removes phones the push service says are gone. The lock is made at random in the database's vault by the migration,
  as the weekly email's is: the site never stores it. Only Google, Mozilla, Apple and Microsoft push addresses are kept
  or sent to (`endpoint.ts` and the database both check).
- **Luke's step**: `C:\DEBASER-SETUP\RUN-ME-pings-key.cmd` makes the VAPID pair and writes it to `.env.local` and
  `G:\DEBASER-HOST\site.env` (no session sees it), offers the rebuild, and leaves `pings-key-done.txt` (a time, no key).
  Until then `/api/push/key` answers no key and the switch says PINGS ARE NOT READY ON THE SITE YET.
- Proof: `check-pings-route` (a ping unlocked with the made-up phone's own key), `check-pings-key`, `drive-phone-pings`
  1-8 (the browser's push service is the one stand-in; pings are handed to the real worker through Chromium). Not
  provable here: a real phone's tray and its tap (Luke's burst test).

## DEBASER_OS IS ASLEEP (R1205-27; Luke's Q14, 2026-12-05: "Yes, with the pings (Recommended)")
- **What a reader sees**: with SERVER off, a phone that has opened any phone page before gets a DEBASER page instead of
  the browser's grey error: DEBASER_OS IS ASLEEP, a line on why, IT LAST ANSWERED <day, time> (when known), [ TRY AGAIN ],
  in the reader's own theme. It asks the site every 30 s by itself and opens the page that was asked for once it answers.
  The address stays the one asked for. Inside the DEBASER Android app the app's own native asleep screen shows instead.
  When the PHONE has no connection (not SERVER), the same page says THIS PHONE IS OFFLINE and opens the page by itself the
  moment the connection is back.
- **Beside Cloudflare's asleep page**: since 2026-11-20 a Cloudflare Worker in front of the site (`cloudflare/asleep`,
  HOSTING, its own check `check-asleep-worker`) answers every visitor with its own DEBASER_OS IS ASLEEP page (503, fixed
  colours) while SERVER is off. A phone with this worker sees that 503, which is one of the down answers, and shows its
  kept page instead: the same message in the reader's theme, with IT LAST ANSWERED. Without the worker (a desktop, a
  phone that never opened a phone page) Cloudflare's page still shows. The Cloudflare Worker is not changed.
- **How it runs**: every phone page registers the site's one worker (`app/lib/shell/asleep-worker.ts`, from `PhoneShell`;
  skipped when `window.debaserShell` is there). `public/sw.js` keeps one page, `/asleep` (`app/asleep/route.ts`: built
  once, self-contained, no file to fetch; the theme boot script and the visitor default theme's colours), in the
  `debaser-asleep-v1` store, and notes when a page last loaded (`/asleep/last`). For page loads only, it asks the site
  first (with navigation preload, so no slower) and hands back what the site sent; on no answer at all, or on the
  tunnel's "server down" answers (502-504, 520-527, 530), it shows `/asleep`. Data requests, scripts, pictures, sockets,
  form sends, other sites and `/asleep` itself never pass through it (browsers that can are told so at install, `pagesOnly`,
  so nothing else waits for it), and no other page is ever cached. No database.
- **Desktop pages too**: the worker is registered for the whole site (scope `/`), so once a phone page has registered it,
  desktop page loads in that same browser pass through it as well. That is harmless: it hands back the site's answer
  untouched and acts only when the site is down (then a desktop page also gets `/asleep`).
- **The one shared point**: which kept page a failed page load gets is chosen in one function in `public/sw.js`,
  `keptPageFor(why)`, with two separate branches: `'no-connection'` (the fetch throws) and `'server-down'` (a DOWN code).
  In a browser that keeps music offline, no connection goes to DOWNLOADS' OFFLINE page (SPEC-listen-offline.md push 4,
  Luke's B1, 2026-12-06), saved in `debaser-offline-v1` by the site's pages; SERVER off stays `/asleep`, which in such a
  browser, and only there, has one more key, [ PLAY WHAT YOU KEPT ] (push 5): it opens `/offline#<the address asked for>`,
  the one address SERVER-off answers with the OFFLINE page. Never a second fetch handler.
- Proof: `check-asleep-sw` (the worker run in a sandbox: each answer, the store, what it never touches; red with the
  worker from before, and without the down codes), `drive-phone-asleep` (a real browser offline on mock: no worker in the
  faked app, the asleep page saying the phone is offline, TRY AGAIN, back again by itself, the SERVER-off wording). Not provable here: SERVER really off behind the real tunnel (Luke).

## PLAY AND TOOLS (step 11; `android-step11-plan.md`)
- **YOUR DESK** (11a, `/m/desk`): the desktop window's own `DeskBody` (`PhoneDesk.tsx`), its sections (CONTINUE READING,
  REPLIES TO YOU, LIVE NOW, FROM PEOPLE YOU TALK TO, WAITING FOR YOU) as cards across the screen, fold keys and rows a
  thumb high (`.phone-desk`); a fold is kept, as on the desktop. Signed out it says so, with LOG IN. A desk asked for on
  a phone screen lands here: the bell's [ DESK ] (`openDesk`, PhoneWindowBridge) and a `?desk` link (phoneHref). Its
  rows land on phone screens: a reply on `/m/thread/<id>`, LIVE NOW's room on `/m/room/<id>` (phoneHref takes
  `?watch=<id>` on any page since 11a; a room's own link `?join=` goes to `/m/room/join`; `?watch=new` keeps the desktop page). The daily
  AUTO POP-UP stays a desktop window's. A phone opening a shared `/forum?desk=1` from outside still gets the desktop
  page (the proxy forwards by path only; noted on R1201-18). Proof: `drive-phone-play` 1-7, `check-phone-href`.
- **ARCADE** (11b, `/m/arcade`): the arcade window's own `GamesHub` (`PhoneArcade.tsx`), full width, its plates a thumb
  high (`.phone-arcade`). The address asks what the window's three ways in ask, read by the window's own
  `arcadeFocusFromSearch`: the floor; `?invite=<id>` (one invitation leads, with ACCEPT and DECLINE); `?challenge=<id>
  &game=<id>` (CHALLENGE // NAME and INVITE lead). An arcade asked for on a phone screen lands here with the same words:
  the bell's or COMMS's invitation and USERS' [ CHALLENGE ] (`openArcade`, PhoneWindowBridge), and a `?arcade`,
  `?invite` or `?challenge` link on any page (phoneHref). The paddle court takes a finger on itself (no strip under it,
  the coordinator's call); raise a strip at the burst test if the thumb hides the ball. A phone opening a shared
  `/forum?invite=...` from outside still gets the desktop page (R1201-18, as for the desk). Proof: `drive-phone-play`
  8-14 (a real invitation and challenge link at 390, the bell, USERS' CHALLENGE, HOME's tile, a finger drag moving the
  paddle in PLAY SOLO), `check-phone-href`.
- **LEAGUEBOT** (11c, `/m/leaguebot`): the desktop page's own `LeagueBot`, unchanged, full width (`app/m/leaguebot/page.tsx`).
  The player looked at rides the address as on the desktop (`?id=Name%23TAG&server=EUW`): a phone asking for `/leaguebot`
  plain or with those two words lands here with them (forward.ts, proxy matcher); any other word (`?music=1`) keeps the
  desktop page. LeagueBot writes the address from the page it is on, so a look-up stays on `/m/leaguebot`. Every panel
  fits 390 by itself (the tab row and the panels wrap); `phone.css` only gives RIOT ID its own line (else the row squeezes
  the box to a sliver) and the pickers a thumb's height (`.phone-leaguebot`). Tabs are tapped, not swiped: swiping needs
  LeagueBot.tsx, LEAGUEBOT's own lane (listed to it as its call). Its HOME tile waits under MORE (it starts unticked).
  Proof: `drive-phone-play` 15-20 (the forward, the first screen with FIND A BUILD at 390/360, a look-up from the box,
  each of the six tabs tapped at 390/360, HOME's tile, keys 44 px), `check-phone-parity`, `check-phone-render`.
- **BEATBOX, ANIMATE, BROWSER (step 12, desktop only, said honestly)**: kept on the desktop for now (Q12's and Q13's
  defaults). Their tiles (under MORE) open the desktop page with the DESKTOP tag; their `/m` addresses show the card
  that says the place is made for a computer and promises nothing, with OPEN THE DESKTOP <place>. OPS desk and the
  specimen page have no tile and no forward; the extension's store files are not a page. `check-phone-render` holds
  that these three are the only places without a phone screen (a new one has to fit the card's words). Proof:
  `drive-phone-play` 21-24 (`--honest-only`): the three cards at 390/360, NOTHING HERE and GO HOME, the tiles, no
  forward for /beatbox, /animate, /browser, /specimen, /admin/ops, keys 44 px.

## Inside the Android app (the phone half of `docs/android/HOOKUP.md` section 4)
On a browser none of this does anything: the bridge (`app/lib/shell/bridge.ts`) finds no app and every call is a no-op.
- **Links the app opens** (`PhoneShellHookups.tsx`, in the phone shell): a debaser.site link tapped in another app, or
  a notification, goes to its phone screen by the same rule as the phone links (`phoneHref`), without a page load. An
  address with no phone screen opens its desktop page. Before the shell is drawn the bridge says no and the app loads it.
- **The SHARED sheet** (same file): something shared INTO DEBASER (a link from Chrome, words from another app) opens a
  sheet showing the title, the text and the link as plain text, nothing clickable. OPEN (only for a link): a debaser.site
  address on its phone screen, any other https site in the phone's browser. FIND IN MEDIA searches MEDIA for the link
  (else the title, else the text): an open MEDIA screen is handed the words (`app/lib/phone/media/media-ask.ts`; it
  reads its address only when first drawn), otherwise MEDIA opens at `/m/media?q=`. A link the app opens while the sheet
  is up closes the sheet first. The rest of BRIDGE.md's list (QUEUE IN MY ROOM, ADD TO A LETTER, SEND TO A PERSON,
  POST, KEEP TO READ) comes as those phone screens are built.
- **Outside links** (`OutsideLink.tsx`): MEDIA's four links to another website (READ ON, OPEN ON, the card's way out,
  the ... sheet's OPEN ON) ask the app to open the phone's browser; if the app says no, a new tab as on a browser.
- **SHARE**: no phone screen has a SHARE key yet, so `shareOut` is not used. `useInShell`: nothing to hide yet.

## Drawings Luke makes (placeholders now; no art drawn by code)
Each slot shows an empty dithered square until its file exists (`PhoneArtSlot.tsx`, which asks for the file only once
`next.config.ts` has seen it on disk, so a missing drawing costs no failed load). Draw at the size below; the screen
shows it smaller.

| File | What it is | Draw at | Shown at |
|---|---|---|---|
| `assets/phone/tile-<key>.png` | a HOME tile's picture, one per destination (keys in `destinations.ts`: `forum`, `web`, `cytube`, `mymusic`, `queue`, `comms`, `search`, `desk`, `files`, `users`, `arcade`, `account`, `settings` and the other modules) | 144x144 | 48x48 |
| `assets/phone/desktop-only.png` | the picture on the "desktop only for now" card | 480x480 | 160x160 |
| `assets/phone/now-playing.png` | the picture over the song's name on NOW PLAYING (MY MUSIC) | 480x480 | 160x160 |

Not yet wired (their screens come later): the word mark at the top of HOME (720x160), and the app icon, its layers and the splash for the install file (step 7).

Not done on purpose: the slots are not in the shared art list (`ART_SLOTS` in `app/lib/ui/art/slots.ts`, seam S5).
That file is shared by every lane, and the phone's slots work without it; adding them is a one-line change per slot
whenever the art registry should list them.

## Proof so far
- Step 1 (2026-12-01): the desktop's computed styles recorded on a mock server before and after the root layout change,
  `/forum`, `/forum?music=1` and `/account`, desktop and phone width, both themes: 12 recordings, 0 differences.
- Step 2 (2026-12-01): a phone-shaped browser (touch, 390x844 and 412x915) on mock data: `/m` at the phone's width
  with no sideways scroll, no desktop furniture, all 13 tiles open their screen and back returns HOME, long press
  pins and unpins, the pin survives a reload, EDIT BAR moves and adds, sign-in from `/m/account` with the mock's
  built-in account (the mock's TEST ACCOUNT cannot sign in), SETTINGS changes the theme, DESKTOP VIEW lands on
  `/forum` with the cookie set, and the switch refuses to send anyone off the site.
- Also step 2 (the coordinator's conditions): a song started from the desktop's player bar on `/forum` (a silent test
  track in the mock shelf's browser storage) is still playing, and has moved on, after a client-side move to `/m`, and
  the phone's mini-player shows it; the PRIVACY first look shows after the first sign-in on the phone, fits 390 and 412
  with its switches, and closes; HOME carries OPEN THE DESKTOP SITE; no moving background under `/m`. The desktop styles
  were recorded again with the backgrounds and the floating player moved: still 12 recordings, 0 differences.
- Step 3 (2026-12-01, mock server, 59 of 59): request by request with phone, iPhone, tablet, computer and Googlebot
  phone user agents and both cookies: only `/` (query kept) and, with PHONE VIEW chosen, `/account` (query kept) are
  sent to `/m` (307, `private, no-store`, `Vary: User-Agent, Cookie`); `/forum`, `/forum?music=1`, `/account` with no
  choice, `/users`, `/media`, `/api`, a `/_next` file, an icon, the manifest and `robots.txt` are left alone. In a
  phone-shaped browser: the site opens on HOME; the board shows PHONE VIEW, which opens HOME and saves the choice; a
  Google-style return `/account#access_token=...` lands on `/m/account` with the `#` part kept; the USERS tile (DESKTOP
  tag) opens the desktop `/users` as a move inside the page, at the 1280 width, no sideways scroll; DESKTOP VIEW then
  keeps the front door desktop across a reload. A song started on the desktop kept playing through `/m` and the MY MUSIC
  thumb key into `/forum?music=1`. A computer (mouse, and also at 390 wide) never sees PHONE VIEW nor the forward.
  Desktop styles with and without the key (`/forum`, `/forum?music=1`, `/account`, 2 widths, 2 themes): 0 look
  differences; with a mouse nothing moves; on a touch screen only the key and the centred title (half the key's width).
- Step 4a (2026-12-01, mock server, `scripts/drive-phone-media.cjs`): desktop `/media` and `/m/media` given the same
  recorded answers list the same first dozen ids in the same order, two searches (red first: the phone's order reversed
  was caught). At 390x700 and 360x640 in a touch browser: a search from the address fills the box, no sideways scroll,
  every key at least 44 px, the MUSIC chip writes `type=audio`, the ⋯ sheet opens and back closes it, QUEUE answers;
  a YouTube and an Internet Archive video play over their card, move to the tile when the list scrolls, never cover the
  thumb bar or a card's keys, CLOSE in reach, BACK returns them, HOME keeps the same player in the tile, CLOSE stops it.
  Sound both ways: a video pauses the bar's song, a song pauses a YouTube video. A KINO search shows the title as a card
  (FILM · 1979 · KINO, WATCH ON THE DESKTOP PAGE with the same words for one visit; step 4b, in place of 4a's left-out
  line), and the SOURCE sheet has no KINO (red first: KINO put back in the sheet was caught; the mock has no TMDB key,
  so the drive answers KINO's ask with one title shaped as `kinoItem` makes it). `scripts/contrast.cjs` on
  `/m/media`, each of the eight materials in the light and dark themes: 185 text pieces each, none below its floor. (One
  look per run: the tool prints only at the end, and `--constitution all` without `--theme` is 8 x 19 themes.) The forward table is held request by request in
  `Temp/check-phone-parity.cjs` (red first), the tile and its keys in `Temp/check-phone-render.cjs`, and the screen, a
  card of each kind and the sheets in `Temp/check-phone-media-render.cjs`, a server render with the feed faked (red
  first: the KINO filter undone was caught). MEDIA wears the phone's frame like every phone screen: `PhoneScreen` with
  `fill` (the screen fills the room between the bars and only the cards scroll).
- Step 5 (2026-12-01, mock server, `scripts/drive-phone-music.cjs`, 57 of 57): in a touch browser at 390 and 360 wide,
  every tab of `/m/music` draws, with no sideways scroll and every phone key at least 44 px; FILES AUDIO lists the four
  drive songs, PLAY plays one (NOW PLAYING and the music bar name it), QUEUE three lands them in that order on the QUEUE
  tab; a row dragged by its handle above the first lands first (a line shows where), the order survives a reload, ▼ and ×
  work; the music bar's NEXT plays the queue's first and the queue moves up (red first: the first QUEUE key queued by
  file id and NEXT passed the song over); `/m/queue` forwards to the QUEUE tab; the music bar's title and the thumb
  bar's MY MUSIC open the screen. `Temp/check-phone-music-render.cjs` holds the screen in a server render (16 tests).
  The art slots: `Temp/check-phone-art.cjs` (red first) proves a picture placed at `assets/phone/tile-<key>.png`, the
  NOW PLAYING and DESKTOP ONLY files turns its slot on, from the keys `next.config.ts` watches (they must match HOME's).
- The fold (2026-12-02, `drive-phone-media.cjs --serve --fold-only`, its own mock server with BROWSER's history on mock):
  a signed-in reader with a YouTube video in BROWSER history sees FROM YOUR BROWSING at the 6th place on desktop `/media`
  and phone `/m/media` alike, the first thirteen the same items in the same order on both.
- Step 6 (2026-12-02, `scripts/drive-phone-rooms.cjs --serve`, run on the gaming PC, 18 of 18): one account, a desktop
  tab and a phone tab (390x700, a phone's user agent and mobile hint). The desktop plays a video in its room; `/stream`
  forwards to `/m/stream`, which lists the room as a card; JOIN opens `/m/room/<id>` with the same video playing at the
  same place (within 0.1 s); a jump to 1:30 on the desktop moves the phone's picture there; a chat line crosses each
  way; nothing scrolls sideways at 390 and 360; LEAVE is 44 px; with the keyboard up (390x420, the box tapped) the chat
  box is on screen and nothing covers it; LEAVE goes back to STREAM; GO LIVE opens your room with its settings on WHO
  CAN JOIN, fitting 390; no desktop room window opens at any point. Red first (`--red`: the drive stops the phone tab
  hearing the room): the jump step fails, everything else passes.
- R1202-03 (2026-12-06, `scripts/drive-phone-room-leave.cjs` through `Temp/run-mock-drive.cjs`, run on the gaming PC,
  23 of 23): a phone (390x700) hosting seeded live streams. A thumb-bar key asks NOBODY ELSE IS HERE. END THE STREAM? and
  the screen stays; a second key opens no second question; STAY stays; back asks, and after STAY back asks again; a key
  while back's question is up, then END STREAM, lands on that key's screen with the stream ended, one back opens the
  room's address and a second the screen before it; after LEAVE (END STREAM) a key on STREAM goes straight through; a
  stream ended elsewhere while you stay on it: a key goes straight through and one back opens the room again; a stream
  someone else hosts: straight through; the screen moved off a stream by the dev server's own router (a way out the
  guard never sees): the guard goes with it and a key goes straight through; nothing sideways at 390 with the question
  up. Red first: on main's code 13 of 21 (every ask failing); with a guard planted that is never cleared, step 11 fails
  (the key is held).
- R1201-18's last piece (2026-12-06, `Temp/check-phone-parity.cjs` check 6 and `Temp/check-phone-href.cjs`): every window
  word on eight forwarded addresses for a phone, a saved PHONE, a computer, DESKTOP, a crawler and `layout=desktop`; junk
  words dropped; eight preview fetchers' user agents through `deviceOf` on shared invitations, letters, rooms and plain
  pages, never forwarded (a phone's own browser is, the control). Red first: with a planted forward that runs before the
  crawler gate, the preview check fails (WhatsApp sent on); with a letter that keeps the other words, the junk check fails.
- HISTORY's PLAY, the coordinator's (B) (2026-12-02, `drive-phone-rooms.cjs --serve` step 8, 20 of 20): PLAY on a video
  in MY MUSIC's HISTORY on the phone lands on `/m/room/<id>` with that video on, and no desktop room window opens. Red
  first (`--red`): 19 of 20, step 8 alone failing. `Temp/check-play-unopened.cjs` (5 cases: the desktop's PLAY with no
  option still files and opens the room window, `{ open: false }` files without opening and hands back the id) passes; red first (the desktop path's window opening removed) it fails on "the desktop PLAY opens your room window".
- Step 8a FORUM (2026-12-02, `scripts/drive-phone-forum.cjs --serve`, run on the gaming PC, 9 of 9): the desktop
  (1440 wide) `+ NEW POST` on `/forum` still opens the NEW POST window (a framed dialog in `<body>`, not the bare form);
  a phone asking for `/forum` lands on `/m/forum` with 20 closed rows and MORE; a row opens `/m/thread/<id>` open and
  BACK returns; a tag on a card narrows the board in place (`?tags=lore`, a chip, no page load); `+ NEW POST` is a
  sheet with the bare form and filing opens the new post at its phone address; `[ + ATTACH ]` opens inside an open post
  and the reply box stays on screen and uncovered with the keyboard up (390x420), FILE REPLY files it; `#thread-` and
  `#comment-` links open the post (at the reply), `?music=1` stays the desktop board; REPORT on a card opens the phone
  sheet and BACK closes it; no sideways scroll at 390 and 360, keys 44 px, no desktop window on `/m`. Red first
  (`--red`: tag taps swallowed before the phone's catcher): step 4 fails ("no page load" false), the phone steps
  otherwise pass. `Temp/check-phone-href.cjs` holds the link table; the forward in `check-phone-parity.cjs`.
- The app hook-ups (2026-12-02, `Temp/check-phone-hookups-render.cjs`, 9 tests, the real bridge and a pretend app): on
  a browser an outside link is exactly the plain new-tab link and the press is the browser's; the SHARED sheet draws a
  `<script>` title as text, keeps line breaks, has no link in it, OPEN only for a link; inside the app a link goes to its
  phone screen (`/forum#thread-t1` to `/m/thread/t1`, `/stream` to `/m/stream`, `/docs` stays) and `//evil...` is
  refused; an outside link asks the app and opens a tab only on its no; OPEN sends debaser.site to its phone screen,
  example.com to the app, `javascript:` and `http:` nowhere; FIND IN MEDIA hands an open MEDIA its words and pushes
  nothing, with none open it goes to the address. Red first: a link pushed as it came fails the link test; an outside
  link that never asks the app fails the outside-link test; FIND IN MEDIA always pushing fails its test. Read, not run:
  the effects inside `PhoneShellHookups` and MEDIA's listener (no browser drive yet; the app lane's install is the first
  real run).
- SEARCH and NOTIFICATIONS (step 8b, 2026-12-02): `scripts/drive-phone-search.cjs` 8/8 on a mock dev server: the ⌕ key
  and HOME's SEARCH tile open `/m/search`; `?q=` draws the post under POSTS & REPLIES and a tap opens `/m/thread/<id>`
  without loading a page; new words search again on the same screen; the bell says 2 NEW and opens `/m/notifications`
  (both rows, no desktop title bar); a reply opens its post without a page load and the bell drops to 1 NEW; an
  invitation opens `/forum?invite=...` and DESK `/forum?desk=1` (the window bridge); no sideways scroll at 390 and
  360, keys 44 px (red before the phone.css rules: result rows 27 px, ALL OF IT IN MEDIA 34 px, the list's three keys
  28 px), no desktop window, no page errors. Red first (`--red`: taps in the link catcher swallowed): steps 2 and 5
  fail, the rest pass. Server renders: `check-phone-screens-render.cjs` (the bodies given the address's words,
  `chrome={false}`), `check-phone-render.cjs` (the bell and ⌕ links, quiet bell, no bell signed out). Not run: a SEARCH
  slot opened from a desktop inside on /m (nothing on /m opens one yet; the bridge's code is read, not driven), and
  the outside-link catch inside the app (no app in a drive).
- COMMS and the comms line (step 8c, 2026-12-04): `scripts/drive-phone-comms.cjs` 7/7 on a mock dev server (on
  SERVER): a phone asking for `/comms` lands on `/m/comms` with the list alone; a tap opens the conversation on its own pane;
  with the keyboard up (390 x 420) the box, scrolled into view as a phone does, is all on screen and uncovered; a sent
  message is drawn; `[ ← LIST ]` goes back; a message filed from a second tab shows the line on the FORUM (who, the first
  words cut with …, no desktop pop-up); a press opens COMMS without a page load with that conversation picked; × hides
  it; on COMMS and on a freshly loaded page no line; no sideways scroll at 390 and 360, keys 44 px (red first:
  `[ ← LIST ]` 21 px before its phone.css rule), no page errors. Red by hand: with the line drawing nothing, steps 4 to
  7 fail. Server renders: `check-phone-screens-render.cjs` (the console inside the link catcher, the line's words as
  text with two explained keys, the news rule `commsNews`), `check-phone-parity.cjs` and `check-phone-href.cjs`
  (`/comms` forwarded, `/comms/x`, a desktop phone and `?layout=desktop` not). Not run: a group's line (the rule is
  checked, the drive seeds a dm), the line's 8-second fade (code read, not timed).
- LETTERS (step 8c, 2026-12-04): `scripts/drive-phone-letters.cjs` 7/7 on a mock dev server (on SERVER): a letter made
  from a post with [ + LETTER ], a `?letter=` link opening `/m/letters/<id>` without a page load, the owner's keys, a pasted
  link landing as a second card, the canvas inside 390 and 360 (cards 86-100% on it; the canvas cuts an edge card as on
  the desktop), a card's pop-up and SEND TO wholly on screen, BACK, a letter nobody can see, keys 44 px, no sideways
  scroll. Red with the `?letter=` rule out of phone-href.ts: 1/7. The desktop's letter drives on the same server:
  `drive-new-letter.cjs` 5/5 and `drive-letter-drag.cjs --mock` 26/26 (that drive still typed into the profile's old
  open name field, gone since the NEW LETTER window of 2026-11-15; it now presses the key first). `check-phone-href`
  and `check-phone-parity` green.
- REPORT and REPORTS (step 8d, 2026-12-04): `scripts/drive-phone-reports.cjs` 6/6 on a mock dev server (the gaming PC):
  [ REPORT ] on a post opens the sheet with the desktop's form (the person, the reasons, SEND REPORT) inside 390 and
  360, REPORT SENT stores the report, [ CLOSE ] leaves no dead BACK step; somebody who is not a moderator is told so on
  `/m/reports`; the house account reaches it from a `?reports=1` link without a page load, sees the report, DISMISSes
  it, and DONE and LOG show it; keys and names 44 px, no sideways scroll, no desktop window. Red with the `?reports`
  rule out of phone-href.ts and the form out of the sheet: 1/6 (steps 1, 2, 4, 5 and 6 fail). The desktop's
  `drive-moderation.cjs` 22 passed and `drive-phone-forum.cjs` 9/9 (its REPORT step now waits for the real sheet) on
  the same server. `check-phone-href` and `check-phone-parity` green.
- USERS and a profile (step 9a, 2026-12-04): `scripts/drive-phone-people.cjs` 7/7 on a mock dev server: a phone asking
  for `/users` and `/profile/<id>` lands on `/m/users` and `/m/profile/<id>` (a computer, a window's word and a deeper
  address do not); USERS lists the people with [ MESSAGE ] inside 390 and 360; a tap on a name opens the phone profile
  with no page load; a visitor's comment, then general, opens the comment pop-up inside 390 and 360 and [ FILE COMMENT ]
  stores it; the owner's [ + NEW LETTER ] pop-up fits and MAKE LETTER opens `/m/letters/<id>`; [ MESSAGE ] opens the
  phone's COMMS; keys 44 px (with a comment filed), no desktop window, no page errors. Red with the 9a forwards out of
  forward.ts and proxy.ts: 3/7 (steps 1, 3 and 4 fail); the short keys (a USERS row's 20-28 px links, then the comment
  wire's and comment line's 20 px links) failed step 7 before `phone.css` gave them a thumb's height. The desktop's
  `drive-new-letter.cjs` 5 proofs and `drive-phone-forum.cjs` 9/9 on the same server. `check-phone-href`,
  `check-phone-parity` (19) and `check-phone-screens-render` green.
- SETTINGS, ACCOUNT and EDIT PROFILE (step 9b, 2026-12-04): `scripts/drive-phone-settings.cjs` 9/9 on a mock dev server:
  SETTINGS shows NOTIFICATIONS (with the phone's no-pings line), OUTSIDE PICTURES and ON THE DESKTOP inside 390 and 360;
  a NOTIFICATIONS switch is still the other way after a reload; OUTSIDE PICTURES' ALWAYS is kept after a reload; OPEN THE
  DESKTOP SITE lands on `/forum?layout=desktop`; ACCOUNT's PRIVACY fits, and ONLINE LAMP is saved to the profile and kept
  after a reload; YOUR PROFILE opens the phone profile with no page load; EDIT PROFILE (from the profile's address) fits
  390 and 360, a new bio then [ PRIVACY ] asks, [ KEEP EDITING ] and [ SAVE ] keep the bio, [ PRIVACY ] shows the
  switches, another bio then the close key asks and [ DISCARD ] closes it with the saved bio kept; keys 44 px, no desktop
  window, no page errors. Red with PhoneSettings.tsx and PhoneAccount.tsx as before 9b: 0/9 (7 and 8 too: EDIT PROFILE
  did not show within 30 s on the profile's address in that run, not explained; the profile is 9a's, unchanged, and green
  on the same path). The desktop's `drive-notify.cjs` 31 passed on the same server. `check-phone-render` 14/14, red on
  the old screens at ACCOUNT's YOUR PROFILE.
- The first-visit welcome (step 9c, 2026-12-04): `scripts/drive-phone-welcome.cjs` 7/7 on a mock dev server, each step
  in a fresh phone browser: the first screen (1 OF 3) inside 390 and 360 with keys 44 px; NEXT, BACK, NEXT, NEXT walk the
  three screens (signed out the last offers SIGN IN, LOOK AROUND and BACK), LOOK AROUND closes it for good (kept, gone
  after a reload and on `/m/forum`); SKIP on the first screen is kept as skipped; a browser that had the desktop tour is
  never welcomed; signed in for the first time the welcome is in front of the PRIVACY first look, its last screen says
  DONE, and PRIVACY follows; SIGN IN opens `/m/account` with the welcome gone for good; a computer on the desktop board
  never sees it; no page errors. Red with the welcome out of the phone shell: 2/7 (4 and 7 pass, as they should). On the
  same server `drive-phone-people` 7/7 and `drive-phone-settings` 9/9; with the sheet shown to every scripted browser
  they were 3/7 and 6/9 (the sheet over their screens), which is why scripted browsers are not welcomed unless they ask.
  `Temp/check-phone-welcome.cjs` 9/9: red 2/7 with the desktop tour not counted, red 1/8 with the scripted-browser rule
  out, red 1/9 with the shown-this-visit latch out (the review's point: the account's tour mark landing after sign-in
  no longer takes the sheet away mid-read). `check-phone-screens-render` draws the sheet (1 OF 3, NEXT and SKIP with their EXPLAIN words, signed in and out).
- No CHAR on the phone (2026-12-04): `drive-phone-settings` 11/11 on a mock dev server, with `drive-phone-people` 7/7
  beside it. Step 10: the phone's EDIT PROFILE offers [ PROFILE ] and [ PRIVACY ] only, and the line says CHAR is built
  on the desktop, inside 390 and 360. Step 11: a computer's EDIT PROFILE still has [ PROFILE ] [ CHAR 🐰 ] [ PRIVACY ] and
  no phone line. Red with the customiser as before: 10/11, step 10 alone failing (CHAR there, no line), 11 passing. The
  desktop window's picture before and after the change, pixel by pixel: 768x602, 0 pixels differ.
- R1204-21 (2026-12-04, the 9b red's unexplained steps 7 and 8): not seen again. Two exact reruns of that red (the old
  SETTINGS and ACCOUNT planted) passed 7 and 8 both times, and so did the CHAR red-green's runs. A cold-server probe drew
  the owner's EDIT PROFILE 4.3 s after the profile's first full load (2.4 to 2.6 s warm). The first red's step 7 also came
  to the profile by its address, as now. Most likely a slow moment on SERVER, not proved. A miss now prints what the
  screen held and saves `edit-profile-missing.png`.
- PROJECTS, its shelves and RECOMMENDATIONS (step 10a, 2026-12-04): `scripts/drive-phone-reading.cjs` 8/8 on a mock dev
  server, with `drive-phone-people` 7/7 beside it: the six addresses forward from a phone only (`?open=` kept, a window's
  word not); the project's row, NOTES, a note, LINKS and its FORUM each open their screen with no page load and no
  sideways scroll at 390 and 360; CONCEPTS' SHEET INDEX and REQUESTS; RECOMMENDATIONS' tabs and its MAKE A
  RECOMMENDATION pop-up wholly on the screen; HOME's two tiles built; keys 44 px; no page errors. Red with forward,
  proxy, BUILT and the desktop pages as before 10a and the phone screens moved aside: 2/8 (7 and 8 pass, as they
  should). The six desktop windows' HTML before and after, byte for byte: identical. `Temp/check-projects-bodies.cjs`
  renders the five bodies (red with NotesBody drawing no notes); `check-phone-parity` takes a forward to a shelf with
  its own phone page (red with `/m/notes` moved aside).
- DOCS and lore (step 10b, 2026-12-05): `scripts/drive-phone-reading.cjs` 11/11 on a mock dev server, with
  `drive-phone-people` 7/7 beside it: `/docs` (`?folder=` kept), a document, `/lore` and a lore page forward from a phone
  only (a window's word and `/lore/a/b` not); FOLDERS, the LORE folder and THE GLASS CORRIDOR open with no page load and
  no sideways scroll at 390 and 360; `/m/lore`'s strip and HEXHAM GRID; as C, [ + NEW ]'s pop-up wholly on the screen,
  MAKE opens `/m/docs/<id>` and its editor takes typed words; keys 44 px (the editor's hidden picture picker, opened by
  the PICTURE key, is not counted); no page errors. Red with forward, proxy and BUILT as at aab2f379 and the DOCS and
  lore screens moved aside: 8/11 (7, 8 and 9 fail, as they should). No desktop file changed.
- DISCOVER (step 10b2, 2026-12-05): `scripts/drive-phone-reading.cjs` 12/12 with `drive-phone-people` 7/7 on a mock dev
  server (the mock map): `/discover` with its recipe's words forwards from a phone only (a window's word not); on
  `/m/discover?view=list` a word chip picked and [ MAP ] each stay on `/m/discover` with no page load (the desktop's own
  `router.push` to `/discover?...`, answered by the proxy); no sideways scroll at 390 and 360; keys 44 px (the credit
  links were 20 px before their phone.css rule); no page errors. Red with forward, proxy and BUILT as at d2aa2592 and
  the DISCOVER screen moved aside: 11/12 (9b fails, as it should). No desktop component changed (`TagStation` as it is).
- FILES (step 10c, 2026-12-05): `scripts/drive-phone-reading.cjs` 13/13 with `drive-phone-people` 7/7 on a mock dev
  server: `/files` with `?kind=`, `?cat=` and `?tag=` forwards from a phone only (`/files?music=1` and `/files/<id>`
  not); on `/m/files` a section tile stays on `/m/files` with no page load; + UPLOAD's pop-up wholly on the screen at
  390 and 360; no sideways scroll; keys 44 px (the SORT picker was 42, the category tiles and the TAGS pills 24, before
  their phone.css rules); no page errors. Red with forward, proxy and BUILT as at 90c60301 and the FILES screen moved
  aside: 12/13 (9c fails, as it should); HOME's FILES tile check red with BUILT as at 90c60301. No desktop component
  changed (`MediaCatalogue` as it is).
- DISCOVER's COPY LINK (R1205-02, 2026-12-05): `scripts/drive-phone-reading.cjs` 14/14 with `drive-phone-people` 7/7 on
  a mock dev server: on `/m/discover?tag=...` COPY LINK hands the clipboard `/discover?tag=...` (the same words); on
  the desktop `/discover?tag=space&view=list&layout=desktop` it hands over that address exactly (the desktop unchanged).
  Red with `TagStation.tsx` as at 1dbde58f: 13/14 (9b2 fails: it copied `/m/discover?tag=short+film`).
- READ and COMIC (step 10d, 2026-12-05): `scripts/drive-phone-reading.cjs` 16/16 with `drive-phone-people` 7/7 on a
  mock dev server: `/read` (`?file=`, `?for=`), `/read/<ref>` (`?at=`, `?h=`), `/comic` (`?panel=`), `/comic/<c>` and
  `/comic/<c>/<p>` forward from a phone only (a window's word, `/comic/studio` and `/comic/x` not); your own file kept
  in this browser opens at `/m/read?file=` with nothing uploaded; the reader fills the room between the title line and
  the foot (641 px of 800); `at=` and `h=` kept; [ ◀ BACK ] in a tab with nothing behind it and the shelf's BOOK PAGE
  reach the desktop book page; a bare work's own `router.replace` (the book route stood in) lands on
  `/m/read/<copy>` with no page load; `/m/comic?panel=<id>` lands on `/m/comic/1/2` with the panel kept and its WHO
  link opens `/m/lore/hexham-grid`; no sideways scroll at 390 and 360; keys 44 px (the WHO links were 20, KEEP IT ON
  THIS DEVICE 39, before their phone.css rules); no page errors. Red with forward, proxy and BUILT as at e025d48c and
  the two screens moved aside: 14/16 (9d and 9e fail, as they should); the READ and COMIC places check red with BUILT
  as at e025d48c. No desktop or MEDIA component changed (`ReaderPage`, `ComicHome`, `ComicChapter` as they are).
- BOOK (step 10d2, 2026-12-05): `scripts/drive-phone-reading.cjs` 17/17 with `drive-phone-people` 7/7 on a mock dev
  server: `/media/book/<ref>` with `?show=` and `?at=` forwards from a phone only (a window's word and a deeper address
  not); the book page draws (the book info route stood in); READ YOUR OWN COPY opens `/m/read?for=books:OL1W`, BACK TO
  MEDIA `/m/media`, an old highlight link `/m/read/<ref>`, each with no page load; the reader's [ ◀ BACK ] and the
  shelf's BOOK PAGE now land on `/m/media/book/<ref>` (9d); no sideways scroll; keys 44 px (BACK TO MEDIA was 17 before
  its phone.css rule); no page errors. Red with forward and proxy as at 4885d3bb and the BOOK screen moved aside: 15/17
  (9d and 9f fail, as they should). No desktop or MEDIA component changed (`BookPage` as it is).
- Not proved yet: anything on Luke's real phone (thumb reach, the back gesture, the keyboard), and a room's video
  carrying on into `/m` (a video started on `/m/media` carries across phone screens; one from a desktop room was not tried).
