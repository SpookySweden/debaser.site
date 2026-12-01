# What DEBASER is today: the inventory behind the Android plan (R1201-21)

Taken 2026-12-01 from the code at `main` a14164c3, not from the docs. Seven readers (lighter-model subagents) each read
one area of the repo in full and wrote notes with file paths; their full notes are outside the repo in
`I:\DEBASER\sessions\scouts\android-master\` (`A1`, `A2`, `B`, `C`, `D`, `E`, `F`). This file is the part of it the
Android plan stands on. A line marked **[checked]** was opened again by the ANDROID APP session itself; every other line
is a reader's finding, with its path, and is evidence rather than proof. Nothing was run, no database was asked, and
the shadow-books feature was not opened (out of bounds).

The six classes are Luke's (master brief, section 4):
- **WORKS**: fully implemented, end to end.
- **PART**: partially implemented; the line says which part.
- **BASE**: existing infrastructure that could carry new things.
- **TRIED**: experimental, hidden, superseded or left half way; worth a look.
- **PLANNED**: written in a SPEC or a comment, no code.
- **BETTER**: a real chance of substantial improvement, justified from the code.

"Follows the account" means: signed in on another device, it is there. "This browser only" means it is not.

---

## 1. Reading: the reader, the shelf, the comic

| Piece | Class | What a person can do | Where | Follows the account? |
|---|---|---|---|---|
| The reader (`/read`) for EPUB | WORKS | Read with pages or a spread, contents, search, look settings, focus mode | `app/components/reader/ReaderPage.tsx`; engine wrapper `app/lib/books/reader-engine.ts`; a pinned copy of foliate-js in `vendor/foliate-js/` | - |
| The reader for PDF | WORKS | Same, fixed pages; highlights too (the vendored README still says EPUB only: stale) | `ReaderPage.tsx` :244, :566-613; big Archive PDFs by slices `reader-engine.ts` :102 | - |
| Comics in the reader | PART | Only EPUB comics, through a COMIC layout. No CBZ, MOBI, FB2 | `app/lib/books/reader-look.ts`; `vendor/foliate-js/README-DEBASER.md` | - |
| Reading place | WORKS | Open a book on another device and carry on | table `book_places` **[checked]** `supabase/migrations/20261110222807_books.sql` :33; written on every page turn `ReaderPage.tsx` :1134 | Yes. Per copy; copies of one work tied by `work_ref`, so EPUB to PDF gives a percentage, not the exact spot |
| Bookmarks, highlights (five colours), a note on a highlight | WORKS | Mark a passage, write on it, post it to the board thread "[NAME] READING [BOOK]" | tables `book_bookmarks`, `book_highlights`; `app/lib/books/supabase-books-repository.ts` :161-265 | Yes |
| Look settings (size, spacing, margins, face, paper) | WORKS | - | table `book_reader_settings`; `reader-look.ts` | Yes (mirrored in this browser) |
| A person's own PDF or EPUB | PART | Drop a file and read it with place and highlights | file kept in this browser's IndexedDB `debaser-own-books` (`app/lib/books/own-library.ts` :21-22); only its fingerprint, place and highlights reach the account | **The file does not.** Another device must be handed it again |
| Books from outside (Open Library to Gutenberg or Archive, Standard Ebooks, IPFS) | WORKS | Read free books with no file of one's own | `GET /api/web/book/epub?ref=` (`app/api/web/book/epub/route.ts`); `app/lib/books/standard-ebooks.ts`, `ipfs.ts` | Refetched on every open (`no-store`): nothing is kept |
| Reading offline | none | - | `app/manifest.ts` "No service worker on purpose" **[checked]**; the only `serviceWorker` in `app/` is BROWSER's hook switching it off **[checked]** `app/lib/seeing/hook.ts` :638 | - |
| Read aloud | TRIED | foliate's `tts.js` is in the vendored copy and unused; no `speechSynthesis` anywhere | `vendor/foliate-js/README-DEBASER.md` | - |
| UP NEXT after a book | WORKS | Three free books offered at the end | `app/components/reader/ReaderUpNext.tsx`; `app/lib/watch/use-up-next-books.ts` | - |
| The reader's data interface | BASE | One list of every reader action (`BooksRepository`), with a mock and a Supabase half: a ready description for any second client | `app/lib/books/types.ts` :112 | - |
| The comic (`/comic`) | WORKS | Scroll chapters, zoom a page, follow for new pages, comment on panels, lore links under panels | `app/components/comic/*`; `app/lib/comic/*`; pages served by `GET /api/comic/page/<id>/<reading or zoom>` | CONTINUE place: yes (`user_settings`) |
| The comic studio | WORKS | Luke only: upload pages, box panels, tag, release | `/comic/studio` | Desktop tool |
| Hidden files and passwords in panels (ARG) | PLANNED | - | `SPEC-comic.md` "Phase 2" | - |

BETTER: (1) books kept on the device for offline, with the place already syncing; (2) a person's own file following
them (it needs somewhere private to keep it: storage, a database change); (3) read aloud (Android has its own voice
engine; the site has none); (4) the comic is the simplest thing on the whole site to keep offline: it is pictures
from one address.

## 2. Collections, references, search, discovery, history

| Piece | Class | What a person can do | Where | Notes for a phone |
|---|---|---|---|---|
| FILES (`/files`) | WORKS | Browse every file the site holds; categories work themselves out from where a file is used | `app/lib/media/*`; tables `media_items`, `media_uses` | - |
| A personal library | none | There is no "my library". The shelf is "books I have opened" (`book_places`); songs have likes and playlists (`music_likes`, `music_playlists`); mixed things can only be gathered in a letter or a recommendation | `app/components/reader/ReadingShelf.tsx`; `supabase/migrations/20260930000025_music_library.sql` | BETTER: one "kept" place that any module can add to |
| Letters | WORKS | A canvas of references of twelve kinds (media, film, thread, post, lore, file, song, profile, link, highlight, page...) | `app/lib/letters/types.ts` :7 | The only place a bare link can be kept today |
| Recommendations (`/recommendations`) | WORKS | Send up to 50 things to up to 20 people, or post them publicly | tables `recommendations*`; sent only through the database function `recommendation_send` | - |
| References between modules | PART | "One thread per object" on the board; references, never copies | Four overlapping conventions, no single one: the letter triple (kind, ref, title); the board anchor (`app/lib/forum/anchors.ts`); the MEDIA id `platform:id` (`web_items.id`); the book ref with `work_ref` | - |
| Links that land on the thing | PART | Books, highlights, threads, posts, lore, profiles, rooms, letters, docs, comic pages do. A MEDIA item, a file or a song opened from a letter lands on a title search, not the item | `hrefOf` in `app/lib/letters/things.ts` | BETTER: an address per item, so a link, a shared card or "carry on over there" can name anything |
| Sharing into the site | none | Nothing receives a share: no `share_target`, no `navigator.share` **[checked: no match in `app/`]** | `app/manifest.ts` | Where a shared link would land is a product choice: a letter, a MEDIA request (`web_request_add`), a kept BROWSER page, or the reader |
| SEARCH (Ctrl+K) | PART | One box over posts, people, docs, files, drawings, recommendations, your books, kept pages, then MEDIA | `app/components/SearchWindow.tsx`; `app/lib/search/site-search.ts` | It matches only what this browser has already loaded; only MEDIA has a real index (`web_items.search_tsv`). On a phone with nothing loaded it finds little. BETTER: a search the server does |
| DISCOVER / TAG STATION (`/discover`) | WORKS (WIP tag) | A map and a list of words over MEDIA's items; feeds built from words; saved presets | `app/lib/tag-station/*`; `/api/tag-station/*`; words made by Claude Haiku in batches (`app/lib/web/tagging.ts` :13), spend capped | Only MEDIA items carry words: not books, highlights, posts or docs. The list view does everything the map does |
| FOR YOU | WORKS | Lanes of things chosen from private history, in plain words, no numbers | `app/lib/recommender/engine.ts` (pure, runs in the browser) | - |
| HISTORY (two private logs, one pause switch) | WORKS | See, erase or pause what was played and opened; "jump back in" | tables `user_plays` (kept), `user_history` (90 days) **[checked]** migrations `20261117022630`, `20261113210656` | Yes. A stop position per play is already kept: a base for "carry on here" |
| Settings that follow the account | BASE | - | table `user_settings` **[checked]** `20261117231721_user_settings.sql`; `app/lib/settings/account-settings.ts` | Anything small a phone should remember can ride here with no new table |
| DOCS and LORE (`/docs`, `/lore`) | WORKS | Write together live, folders, sharing, margin comments, versions | Tiptap + Yjs over the private live line `doc:<id>`; table `docs` | Works in a WebView as the site. Margin comments need 1024 px. No offline editing; a native editor would be a rewrite: not planned |
| CONCEPTS, NOTES, LINKS, PROJECTS | WORKS (fixed pages) | - | `app/lib/projects/*`, `app/lib/concepts/sheets.ts` | - |
| An older recommendations table | TRIED | Empty and unused since 2026-11-10 | `web_recommendations` | - |

## 3. BROWSER (the seeing machine)

| Piece | Class | What a person can do | Where | On a phone |
|---|---|---|---|---|
| FROM THE HOUSE | WORKS, owner only | The server fetches a page with nobody's cookies, rewrites it, and its scripts run boxed in the reader's browser; lenses apply | `/api/see/{open,ask,seal,asset,keep}`; `app/lib/seeing/server/*`; `app/lib/seeing/hook.ts` | The only way that needs no extension. Closed to other accounts until `SEEING_OPEN` |
| INSIDE DEBASER / OWN EYE | WORKS, desktop | A page in a frame inside BROWSER, fetched by the person's own browser | `extension/worker.js` :171 (header rules); `extension/frame.js` | Needs the desktop extension. No phone browser loads it |
| REAL PAGE | WORKS, desktop | The tab goes to the real site with DEBASER's bar on top | `extension/worker.js` (REAL PAGE block), `extension/bar.html` | Needs the extension. **In a shell this is simply a native bar over a WebView** |
| Lenses (eight) | WORKS | STANDARD, READER, WATCHERS, X-RAY, LOW-FI, DYE, GLASS, CUSTOM | `app/lib/seeing/lenses/*`; the extension's engine is one plain file, `extension/lens.js`, already run three ways (extension, Firefox copy, bookmarks-bar key) | BASE: `lens.js` could be placed into a page by a shell unchanged |
| The page-to-extension line | BASE | - | `app/lib/seeing/own-eye.ts`: every one of BROWSER's 20-odd callers speaks to "the extension" through `say()` and `holdOwnEye()` **[checked]** :126, :348, and there are already two carriers (Chrome's, and a Firefox bridge **[checked]** :47, :63, :98) | **A shell can be the third carrier**: answer the same words (`ping`, `has`, `words`, `tool`, `real`, `back`, `lens`...) and BROWSER's own pages work with no change to their callers |
| MEDIA tray, `+ ROOM` | WORKS | Find the videos and songs on a page; play or queue them in a room | `app/lib/seeing/media.ts`; `extension/roomkey.js`; `app/lib/seeing/doors.ts` (`mediaOnPage()`, built, one user so far: BASE) | The finders are plain page readers: placeable by a shell |
| SIGN-IN COPY | WORKS, desktop | A site's sign-in follows into the frame | `extension/signin.js` | Not needed in a shell: its WebView is the page and has its own sign-ins |
| HEAR | WORKS, desktop | The sound graph listens to a tab | `extension/hear.js` (tab capture) | No equivalent known on Android (UNVERIFIED) |
| Tab watching, the YouTube read | WORKS, desktop (YouTube read not yet tried on the real site: `docs/STATE.md`) | What was watched in ordinary tabs leans UP NEXT | `extension/tabwatch.js`, `watch.js`, `youtube.js`; table `tab_watches` | A shell could do the same for pages seen in its own browser view |
| History, tabs, kept pages, notes | WORKS | - | tables `browse_history`, `browse_tabs`, `seen_pages`, `seen_page_copies`, `seen_notes` | Follow the account: a phone sees what the desktop wrote |
| Lens per site, erased parts, which way per site | WORKS | - | localStorage `debaser-seeing-*` | **This browser only** |
| The extension in a store | PLANNED | - | store ids are empty strings in `app/lib/seeing/extension-ids.ts`; listing material in `docs/extension-store/` | - |
| A phone screen for BROWSER | none | - | nothing under `app/m/`; `SPEC-android-app.md` D4 "desktop only for now" | - |

BETTER: write the page-to-extension words down as one typed list (today they are spread over `own-eye.ts`,
`worker.js`, `frame.js`). It is the contract a shell would implement, and it is half of the bridge.

## 4. REMOTE / SCREENS and the devices of one account

| Piece | Class | What a person can do | Where | On a phone |
|---|---|---|---|---|
| The engine | WORKS, Windows only | Captures a PC's screen and sound, sends it, takes mouse, keys and a game pad | `engine/` (Rust and C++); `engine/web/viewer.html` | A phone cannot be a host with this: a phone host would be a new engine |
| REMOTE in a room window | WORKS, **owner only** | Luke sees and drives THE PC or THE SERVER from another of his devices | every `/api/screens/*` route begins with `ownerIsAsking` **[checked]** `app/lib/screens/host-server.ts` :179, :320, :354, :375; `app/components/ScreenToggle.tsx` | The viewer is web code: it may already show on a phone's Chrome (UNVERIFIED on a phone). It lives in a room window's corner; there is no phone screen for it |
| The three routes | WORKS / PART | DIRECT; ROUTER PORT (not proved from outside the house); THROUGH THE SITE (720 lines, 20 GB a month, needs WebCodecs) | `app/lib/screens/ways.ts`; `scripts/host/screens-site-gateway.cjs` | THROUGH THE SITE is the route for a phone on mobile data; H.264 decoding on the Honor UNVERIFIED |
| Control messages | BASE | About fifteen small messages: take, release, key, button, wheel, pointer at / by, pad, sound | `app/lib/screens/wire.ts` (mirrors `engine/src/control.rs`) | Tap-as-click may work by luck (Pointer Events). Missing for touch: right-click, scroll, drag, trackpad mode, a visible LET GO, typing (typed text needs one new message in the Windows engine) |
| Another signed-in browser as a source | WORKS, desktop | Watch another device's screen after a press there | `app/components/RoomDeviceScreen.tsx`; an owner-only in-memory mailbox polled every 3 s, `app/lib/screens/device-mail.ts` | Phone browsers cannot share their screen this way (UNVERIFIED) |
| Windows Remote Desktop to THE SERVER | WORKS | - | `app/lib/screens/rdp-*.ts`; `scripts/host/rdp-gateway.cjs` | - |
| Sharing a screen into a room for others | PLANNED | - | `SPEC-screens.md` "In a room" | - |
| The account's own live line | BASE | One account's open tabs share a private line: `account:<own id>` | **[checked]** `supabase/migrations/20261127100000_own_device_line.sql`; `app/lib/watch/own-devices.ts` :14; words: volume, bar, ask-room, ask-bar, hello, pair, mute-device, ask-place, place (`app/lib/watch/repository.ts` :105) | **The base for "my phone knows what my PC is doing"**; more words need no database change |
| ROOM DEVICES | WORKS | In a room: FOLLOWS ME / I FOLLOW / APART, MUTE; the device touched last leads; followers pulled to the same moment | `SPEC-room-devices.md`; `app/lib/watch/own-device-modes.ts`, `device-lead.ts`; `app/components/RoomDevicesWindow.tsx` | A phone in the room already follows or leads play, pause and jumps. A device is "an open tab"; each plays the media itself (Luke, 2026-11-28: no server stream). No phone layout for the window |
| A list of "my devices" outside a room | PLANNED (out of scope in `SPEC-room-devices.md`) | - | - | Two separate ideas of "device" exist (REMOTE's and ROOM DEVICES') and do not know each other |
| Headless REMOTE for sessions | PLANNED | - | board card R1201-16 (tooling lane, queued) | The same protocol from a client that is not a browser: what it needs, a phone controller needs too |

BETTER: (1) put REMOTE's device finding on the account line instead of a mailbox asked every three seconds; (2) one
idea of "device" for both systems; (3) a touch layer for the viewer; (4) a full-screen REMOTE that does not need a
room window.

## 5. What everything stands on: the database, sign-in, live lines

| Piece | Class | What it is | Where | What it means for a second client |
|---|---|---|---|---|
| The data contract | BASE | Plain Supabase at `https://api.debaser.site`: tables, database functions, sign-in, live lines, file storage. About 110 tables, about 230 functions, 10 file buckets, 7 timed jobs, no Edge Functions. Every table has row rules (people touch only their own things) | `supabase/schema.sql` (the first eight sections live only here), `supabase/migrations/` (143 files) | A second client (a native part of an app) can do nearly everything the page does, safely, with the public key and the person's own session. No new server is needed for reads and writes that exist |
| The session | WORKS | A token kept in the browser's own storage **[checked]** `app/lib/supabase/client.ts` :24-45. No cookie anywhere. Every gated site route reads `Authorization: Bearer <token>` | e.g. `app/api/profile/avatar/route.ts`; helper `app/lib/web/web-session.ts` | A native part can call the same routes with the same token. Sign-in is per browser storage: a new device signs in afresh |
| Sign-in ways | WORKS | Email and password; Google (redirect to `/account`); a second Google grant for YouTube (redirect to `/media`) **[checked]** `app/lib/auth/supabase-auth.ts` :144, :191, :219, :243 | - | Password sign-in works anywhere as it is. Google needs a route that is not an embedded page (ARCHITECTURE.md section 3). A Google proof-of-identity sign-in would not carry the YouTube grant |
| Forgotten password | none | No reset flow exists; only a signed-in change of password | no `resetPasswordForEmail` in `app/` | A gap on every device, not only a phone |
| Guests | WORKS | A nameless sign-in kept in a second client, let into rooms and almost nothing else | `app/lib/watch/room-client.ts` :11, :35 | - |
| Who may do what | WORKS | Banned: database rules. Moderators: the `moderators` table (`is_admin()`). Luke's owner powers (REMOTE, BROWSER's house eye, ops): checked in site routes against an id in the server's settings. The page only decides what to show; the rules and routes refuse again | `supabase/migrations/20261120090000_moderation.sql`; `app/lib/screens/host-server.ts`; `app/lib/seeing/server/gate.ts` | A shell adds no new power: it is the same account under the same rules |
| Live lines of the "a row changed" kind | WORKS | Board, comms, the bell, rooms (the room's play state is a database row with a heartbeat, not a message), files, profiles, presence stamp | channel names in `app/lib/*/supabase-*-repository.ts` | A native part can listen to the same |
| Live lines of the "private message" kind | BASE | `doc:<id>` (live documents), `canvas:<room>`, `match:<invite>` (games), `seeing:<room>`, **`account:<own id>`** (one account's devices) | policies on `realtime.messages`, e.g. **[checked]** `20261127100000_own_device_line.sql` | The account line is the ready-made wire between a person's devices |
| Presence | WORKS | Who is online; who is watching what; who is in a room | `site-presence`, `site-watching`, `watch:<room>` | - |
| Settings that follow the account | PART | Nineteen named settings (theme, cursor, background, constitution, player bar...), board read marks, the module bar, window layouts | `app/lib/settings/settings-bus.ts` (`SYNCED_KEYS`); tables `user_settings`, `user_modules`, `window_layouts` | Most other small settings are this-browser-only (list in the reader's notes, A1 section 5.2) |
| "Where you were", kept on the account | BASE | `book_places`, `user_plays` (with a stop position), `user_history`, `browse_history`, `browse_tabs`, `tab_watches`, the comic place | migrations named above | "Carry on tomorrow on another device" can be built on these with **no database change** |
| Notifications | PART | The bell: one table, read live and by a 30-second ask | `forum_notifications` **[checked]** `20260923000017_notifications.sql` :31; `app/lib/notifications/supabase-notifications-repository.ts` :276; weekly email `notification_prefs` | Nothing reaches a closed app or a locked phone: no push of any kind exists (no table, no sender, no service worker). The bell's table is the natural source for one |
| Timed jobs | WORKS | MEDIA intake, tagging, the weekly email, clean-ups, run by the database calling the site | pg_cron in migrations | Only while SERVER is on |
| The live sign-in server's own settings | not readable from the repo | Allowed return addresses, Google client ids, token lifetime, guest switch live in the Docker stack on SERVER (`G:\DEBASER-HOST`) | `supabase/config.toml` is the stock local file **[checked]** | UNVERIFIED from here. Any native sign-in changes one of them: Luke's |

Seen in passing, not part of this card (follow-ups for the coordinator, not fixed here): the committed
`.env.production` still names the old cloud project while the live site uses `api.debaser.site`; a reader reports that
`app/lib/auth/builtin-account.ts` holds the house account's sign-in as a constant in committed code (not opened by me;
whether it is live is unknown); many `/api/web/*`, `/api/leaguebot/*`, `/api/tag-station/*` routes are open with no
sign-in (a cost surface, not a data leak).

## 6. The frame: pages, windows, site routes, the phone layout, hosting

| Piece | Class | What it is | Where | What it means for Android |
|---|---|---|---|---|
| Three layers of "screen" | WORKS | About 40 real pages; about 15 windows that are not pages (drawn once, opened by a word on any address such as `?music=1`, then the word is stripped); about 70 site routes | `app/layout.tsx`, `app/**/page.tsx`, `app/api/**` | A phone link can land on a page. A window has no address of its own that survives: each needs a phone screen or a kept address |
| The real "API" | BASE | It is the database service, not `app/api`: the page reads and writes about 60 tables directly | section 5 | Any second client reuses it |
| Site routes | WORKS | Mostly thin doors to outside platforms (`/api/web/*` for MEDIA, books, audio, subtitles), public and limited per address; the gated ones take the session token; a few are owner-only; three are called by the database on a timer. No cookie anywhere. No CORS headers and no security headers are set | `app/api/**`; `next.config.ts` has no `headers()` | A native part calls them unchanged. A page loaded from another address could not, which is one reason the shell loads the real `https://debaser.site` |
| `/api/version` | WORKS | Says which build is live | `app/api/version` | A ready "is the house awake" probe |
| Module list | PART | `MODULES` is a hand-kept list (14 keys) that draws the top bar, MODULOS and the phone HOME tiles; which ones a person shows follows the account (`user_modules`). Adding a module still touches 6 to 9 files by hand | `app/lib/ui/modules.ts`, `modules-slot.ts`, `app/lib/phone/destinations.ts` | "No navigation locked in" already works as data. BETTER: one module definition that also names its phone screen |
| Window store | BASE | A small store per window, with an undo trail | `app/lib/ui/window-slot.ts` | - |
| Root page width | WORKS | The site tells a phone it is 1280 wide **[checked]** `app/layout.tsx` :75; `/m` overrides to the phone's own width | `app/m/layout.tsx` | Outside `/m` a phone sees the desktop shrunk |
| Phone layout `/m` | PART | Built: HOME, MEDIA, ACCOUNT, SETTINGS (theme only). Every other tile shows a "desktop only" card **[checked]** `BUILT` = account, settings, web at `app/lib/phone/destinations.ts` :35. Shell: top line, screen, mini-player, thumb bar (HOME + 4 pins), video tile. Pins live in this browser only | `app/m/**`, `app/components/phone/**`, `app/lib/phone/**`, `docs/phone.md` (the other Android session's) | Steps 4b to 12 of `SPEC-android-app.md` are unbuilt: music, rooms, social, people, reading, tools, the install file |
| Phone forwarding | WORKS | A phone is sent from `/`, `/account` (only with a saved choice) and `/media` to `/m...`; a cookie remembers PHONE or DESKTOP | `proxy.ts`, `app/lib/phone/forward.ts` | A shell can simply open `/m` |
| Install card | PART | Name, colours, three icons, "open without browser bars". No share-in, no shortcuts, no service worker (on purpose) | `app/manifest.ts` | - |
| What the browser can do that the site uses | - | Lock-screen music keys (music bar only), picture-in-picture, MIDI (BEATBOX), saving to a chosen folder (ANIMATE, desktop Chromium), screen capture (owner's REMOTE, desktop). Not used anywhere: staying awake, sharing out, notifications, badges, install prompt | greps in `app/` | The gaps are exactly what a shell adds |
| Uploads | WORKS | The page uploads straight to file storage. Comic pages alone go through the site (cut into pieces, resized there) | `app/lib/*/…-upload.ts`, `app/api/comic/upload` | A native part can upload the same way |
| `/assets/...` | WORKS | Hand-drawn art and shelf tracks served from disk, whole files only, no seeking **[checked]** `app/assets/[...path]/route.ts` :32-34 | - | A long track from there cannot be scrubbed until byte ranges are added (its own comment says "the thing to add first") |
| Hosting | WORKS | One PC behind a Cloudflare tunnel serves the site and the database. Off means everything is off at once; a small Cloudflare page says ASLEEP for the site but not for `api.debaser.site`. Rebuilt from `main` | `scripts/host/*`, `cloudflare/asleep`, `SPEC-self-hosting.md` | An app must show "the house is asleep" plainly, and anything meant to work then must already be on the phone |
| The Rust engine | BASE | Windows-only screen capture and control, not part of the site build | `engine/` | section 4 |

Seen in passing (follow-ups, not fixed here): `/api/music/upload` writes files to SERVER's disk with no sign-in check and
no limit **[checked]**: no token, bearer or limiter in `app/api/music/upload/route.ts` (72 lines); `self-update.cjs` :4
says "every 5 minutes" where STATE and the rules say every 5 hours; `DEPLOYMENT-NOTES.md` describes the Vercel era.

## 7. MEDIA, MUSIC, rooms and playing things

| Piece | Class | What it is | Where | What it means for Android |
|---|---|---|---|---|
| MEDIA search and feed | WORKS | One search over YouTube, Internet Archive, PeerTube, Openverse, Wikimedia Commons, podcasts, Twitch lives, books, audiobooks, a reading feed, KINO, friends' servers and the site's own files | `app/lib/web/search/**`, `app/api/web/search/route.ts` | The routes are public JSON: reusable as they are |
| What can play as a plain file | BASE | Every song in the music bar; room video of kind file, HLS or DASH; Internet Archive series episodes; podcast and LibriVox audio (through a redirect route `/api/web/audio/...`); book files | `app/lib/watch/stream-player.ts`, `app/lib/web/series-files.ts`, `audio-files.ts` | These are the things a native player could take over (lock screen, screen off, offline copy) |
| What is locked in a provider's own player | WORKS | YouTube, Vimeo, Twitch, PeerTube, the Archive's player, Commons, Dailymotion, Luke's server (Jellyfin's own page in a frame) | `app/lib/watch/{youtube,vimeo,twitch,jellyfin}-player.ts`, `embed-player.ts` | They stay web frames inside the shell. No file address is ever exposed, and the providers' rules forbid working round that |
| Unofficial sources (Luke's earlier choices) | WORKS, fragile | YouTube's own site search (official API as fallback), a 1 MB-at-a-time sound relay for the visualiser, Twitch's site fallback, the home proxy for shadow-library books | `providers/youtube-innertube.ts`, `app/lib/audio/youtube-relay.ts`, `providers/twitch.ts`, `shadow-books.ts` | Described, not widened. All sit behind site routes, so the app inherits them without holding any of it |
| KINO and TMDB | WORKS | TMDB's official API, server side only, for titles, seasons, posters, keywords, where-to-watch. Never playback. Logo shown. Playable copies come from Wikidata-matched Archive or YouTube copies, links out to free services, and friends' servers | `app/lib/web/tmdb.ts`, `kino-sources.ts`, `app/components/WebMediaRow.tsx` :350 | TMDB number is already the shared key between KINO, servers, UP NEXT and series. Reusable as is |
| Media servers | PART | One entry, Luke's server, shown as its own player page in a frame; a small bridge on SERVER lets a room press play, pause and seek in it. No Jellyfin, Plex or Emby API client exists; sign-in is Jellyfin's own form | `app/lib/web/media-servers.ts`, `app/lib/watch/jellyfin-player.ts`; bridge outside the repo (not opened) | A native Jellyfin player would need credentials the site does not hold: new work and Luke's choice |
| The ranker and FOR YOU | WORKS | Plain TypeScript run in the browser over the account's history | `app/lib/web/feed-rank.ts`, `feed-profile.ts`, `app/lib/recommender/engine.ts` | Runs unchanged inside a shell's page; a Kotlin screen would need it ported or served |
| Tagging | WORKS | A language model tags MEDIA items in batches every three hours, server side | `app/lib/web/tagging.ts` | Nothing for the app to do |
| A room | WORKS | A pointer, not a stream: one database row (what, where, playing) written by the host's leading device every 3 seconds; everyone's own device plays the same thing and lines itself up (jump over 2 s off, small speed nudges inside that) | `app/lib/watch/rules.ts` :1-54, `supabase-watch-repository.ts` :781, :1051 | A native part could join a room with only the session |
| Room extras | WORKS | Queue with crowns, chat, guests, shared canvas, subtitles, visualiser, series, UP NEXT, your own lasting room, GO LIVE | `app/lib/watch/**` | Phone screens for rooms are unbuilt (`/m` step 5) |
| One player, mounted once | WORKS | One sound element for all music **[checked]** `MusicPlayerProvider.tsx` :463; one video layer for all video | `app/components/FloatingPlayer.tsx` | The shell must not reload the page while something plays; the phone layout already shares both |
| Lock-screen keys | PART | Title, artist, play, pause, next, previous, for the music bar only. No picture, no scrub bar, no position **[checked]**: no `artwork`, `seekto` or `setPositionState` in `MusicPlayerProvider.tsx`. Room video sets nothing | :1005-1031 | BETTER on the web first (cheap); a native media service then mirrors it |
| ROOM DEVICES | WORKS | Two devices of one account in the same room pair as FOLLOWS ME / I FOLLOW / APART, share volume, and keep place tightly. A device is an open tab. Nine message words on the account line | `app/lib/watch/own-devices.ts`, `own-device-modes.ts`, `device-lead.ts`, `repository.ts` :105-117 | A phone can already steer by joining and pressing keys, but it plays too (it can be muted) |
| Missing for a true remote | PLANNED nowhere | No controller-only role; no "play here instead" handover; a device not in the room is not heard | same files | New message words on the existing line; no database change |
| MUSIC | WORKS | Shelf tracks, uploaded tracks (bucket `mp3`), MEDIA audio, songs on posts; library, likes, playlists, named queues, RADI-OH (follow someone's queue), loops, listens | `app/lib/audio/**`, tables `music_*` | Reusable data. Phone screens unbuilt (`/m` step 4b) |
| Sound pictures | WORKS | Bars in the player, a MilkDrop visualiser in rooms (WebGL 2), a background that breathes with the music | `SoundGraph.tsx`, `RoomVisualiser.tsx` | They read the page's own sound, which is why the page keeps playing in the plan (ARCHITECTURE.md section 4) |
| UP NEXT and autoplay | WORKS | Three cards when something ends; thumbs and the autoplay switch follow the account | `app/lib/watch/up-next-*.ts`, table `up_next_ratings` | - |
| YOUR YOUTUBE | PART | A Google grant read live through the site; Google keeps it in "Testing" mode (test users, renewed weekly) | `app/lib/web/youtube-link.ts`; `docs/youtube-link-setup.md` | The grant comes from the browser sign-in; a different sign-in way on the phone would not carry it |
| HISTORY | WORKS | Two logs on the account: plays (with where you stopped) and taste. One PAUSE, one ERASE | `app/lib/history/**`, `app/lib/recommender/history.ts` | The base for "carry on here" |

## 8. People: forum, messages, letters, the bell, accounts, characters

| Piece | Class | What it is | Where | What it means for Android |
|---|---|---|---|---|
| FORUM | WORKS | Board with FEED, GALLERY, STREAMS, ACTIVITY; posts, reply trees, tags, mentions, pins, search, read marks that follow the account | `app/lib/forum/**`, `ForumBoard.tsx` | Addresses exist: `/forum#thread-<id>`, `#comment-<id>` |
| Forum load | BETTER | Every thread with every reply is fetched at once, and fetched again on any change; pages are cut in the browser | `supabase-repository.ts` :343 | The largest payload on mobile data. A paged read is the highest-value speed change for a phone, and it helps desktop too |
| The forum as the meeting point | BASE | Almost everything else files a thread there: stream records, documents, recommendations, book highlights, BEATBOX songs, comments on any item, the daily "made" rows | anchors in `app/lib/forum/anchors.ts` | One place a phone can show "what happened" |
| Who writes the follow-on rows | PART | Reply, tag and invite alerts, and the "made" rows, are written by the acting person's own browser tab, not by the database | `supabase-notifications-repository.ts` :164-193, `forum/made-filing.ts` | Any second client must repeat them or nobody is told. BETTER: move them into the database (a database change: Luke's) |
| COMMS | WORKS | Direct messages and groups of up to 12, text only (800 characters), unread kept on the account. No attachments, no typing sign, no mute, no friends list | `app/lib/comms/**` | No address for one conversation (`/comms` takes none), so an alert cannot land on its thread yet |
| LETTERS | WORKS | A named collage of up to 200 references to things, optionally public; sent to a person as a recommendation; dragged onto a person or their character | `app/lib/letters/**`, `recommendations/send-letter.ts` | The site's one shareable bundle. Drag needs a SEND TO sheet on touch (same call underneath) |
| YOUR DESK | WORKS | The only "what is waiting for me" view (continue reading, replies, live now, people you talk to, waiting). Worked out in the browser from seven separate reads | `DeskWindow.tsx` ~418-470 | No server answer exists for "what is new for me": a widget or a ping count needs one small new database function (Luke's) or the same seven reads |
| The bell | WORKS | Nine kinds (tag, reply, invite, recommend, letter, live, comic, comic reply, report), each row already carrying where to land; per-kind switches; weekly email | `app/lib/notifications/**`, `links.ts` (`notificationHref`) | The kinds are a ready list of Android notification channels; `notificationHref` is the ready deep-link table. Messages are not in the bell |
| Presence | WORKS | Online, away, offline, last seen; a JOIN key beside someone in a live room | `app/lib/profile/presence.ts` | A frozen app drops off the live line; the stored stamp still gives "last seen" |
| Accounts | WORKS | Sign up, sign in, Google, link and unlink, change email and password | `app/lib/auth/supabase-auth.ts` | - |
| Deleting an account, taking your data out | none | Done by hand on request; no export | `app/privacy/page.tsx` | Only a store listing would force this; no store is planned |
| Profiles | WORKS | Name colour, bio, flag, status, picture, song, tags, comments, privacy switches | `app/lib/profile/**` | - |
| Characters | WORKS | Many saved per account, one shown. Made in a 3D workbench; the owner's browser bakes every motion into one picture strip that everyone else simply plays | `app/lib/character/bake.ts`, `CharacterSprite.tsx`, tables `user_characters`, `profile_characters` | Showing any character needs no 3D, only a strip player. Making one needs the workbench: view-only on a phone is the honest first step |
| COMPANION | WORKS (desktop) | The shown character walks the screen and reacts to replies, messages, people coming online. Off on phones by default (`on_phone`) | `app/lib/companion/**`, table `user_companion` | The reaction list is a ready set of small phone moments |
| Guests | WORKS | Nameless visitors in stream rooms only | section 5 | - |
| Moderation, blocks, privacy | WORKS | Reports, hide, ban, one-way blocks, all enforced by the database; PRIVACY tab and first look (the phone has its own) | `supabase/migrations/20261120090000_moderation.sql` | Holds for any client |
| ARCADE | WORKS, small | Tic-tac-toe and paddle duel over a private live line; a challenge is three writes by the browser | `app/lib/games/**` | Already touch-friendly |
| LEAGUEBOT, OPS | WORKS / owner | League stats through site routes; the owner's ops desk | `app/api/leaguebot/*`, `/admin/ops` | Reusable routes; nothing phone-specific |

## 9. Making things, and how the site looks

| Piece | Class | What it is | Where | What it means for Android |
|---|---|---|---|---|
| BEATBOX | WORKS (marked WIP) | Note grid, pads, MIDI, loop recorder, `.mid` and `.wav` out. A song is one text string, saved on the account (100 a person), shared as a forum link | `app/features/beatbox/**`, table `beatbox_songs` | The grid already takes touch; the layout is desktop. A pad-first phone screen is new work. TRIED/BETTER: a made song never becomes a playable track in MUSIC |
| ANIMATE | WORKS (marked WIP) | Frame-by-frame drawing with pressure, layers, sound, GIF and video out | `app/lib/animate/**` | Everything stays in one browser: no table, no sharing. A phone sketchpad would need a storage design first (a database change) |
| Room canvas, STREAM ART | WORKS | Drawing together on a room's screen; pieces saved to the catalogue | `RoomCanvas.tsx`, stream-art migrations | The server side exists; a phone "draw on the room" needs only a screen |
| Moving backgrounds | WORKS (off on `/m`) | Seven, six with a settings window; six are simple grid simulations written with "no browser in any of them", one uses WebGL | `app/lib/backdrops/**` | Portable in idea; off on the phone today |
| Themes | BASE | A theme is a name and 42 named colours, each a plain hex, from 97 named dyes; 19 themes **[checked]** `app/lib/ui/themes.ts` :146, :1336. The choice follows the account | `themes.ts`, `theme-slot.ts`, `SYNCED_KEYS` **[checked]** `settings-bus.ts` :12 | The colour half of a theme is pure data: one small script could write `themes.json` for any other renderer. No such export exists yet |
| Own themes | none | The list is closed: no editor, no import | - | "No theme locked in" is met by choice among 19, not by making one |
| Materials ("constitutions") | WORKS | Eight looks (glass, dithered, bevel...) written as CSS over the theme's colours | `app/theme/constitution.css` | Free inside a web view; each would be a hand-made port in a native screen |
| Sizes | BASE | Type and spacing are dials (`--scale-type`, `--scale-space`); a 44-pixel touch target and a 16-pixel phone field size are already tokens. No TEXT SIZE setting is offered | `app/theme/tokens.css` | Cheap to offer on the web for everyone |
| Art slots | BASE | A register of 61 places a hand-drawn picture may go, each with a text stand-in | `app/lib/ui/art/slots.ts` | Android surfaces (icon, splash, notification mark, widget) need slots of their own and Luke's drawings |
| EXPLAIN, hint lines | WORKS | Hover explanations | `explain-mode.ts` | Need a long-press twin on touch |
| Comic studio | WORKS (admin) | Upload and schedule pages | `/comic/studio` | Stays desktop |
| Comic ARG layer | PLANNED | Hidden files, passwords in panels, unlocks: no code, no tables | `SPEC-comic.md` phase 2 | A natural home for "a page unlocked" pings later |

## 10. The SPEC shelf, counted

80 files (79 `SPEC-*.md` and `SPEC.md`), each judged from code by a reader: about 66 built, 8 part-built
(`SPEC-android-app`, `-browser-hooked-in`, `-comic`, `-forum-v3`, `-rooms-your-room`, `-screens`, `-seeing-machine`,
and the growing `-backgrounds`), 1 historical (`SPEC.md`). The table is in the reader's file F, part III.
Several SPEC headers still say "waiting, nothing built" while their tables and code are live (`SPEC-history`,
`SPEC-notifications`, `SPEC-forum-v3`, `SPEC-leaguebot`): judge from code and `docs/STATE.md`, not from the header.

## 11. How the modules lean on each other

- **One sound element and one video layer** are the hub: MEDIA, MUSIC, queues, rooms, HISTORY, FOR YOU radio and the
  phone mini-player all drive them.
- **The forum is the sink**: stream records, documents, recommendations, book highlights, songs, item comments and
  "made" rows all become threads.
- **The bell is fed** by forum, arcade, recommendations and letters, streams, comic, moderation. **DESK reads** the
  bell, messages, presence, forum, streams, recommendations and reading places.
- **TMDB number** ties KINO, friends' servers, where-to-watch, UP NEXT and series.
- **History feeds** the ranker, FOR YOU and UP NEXT; the desktop extension feeds history.
- **Account settings** (`user_settings`, `user_modules`, `window_layouts`, `user_aquarium`) feed looks, forum place,
  read marks, the bar.
- **The account line** `account:<id>` carries ROOM DEVICES today and is the natural wire for every device-to-device
  idea; REMOTE keeps a second, separate device list.
- **The seeing-machine protocol** (`own-eye.ts`) is the one door between the site and a browser's inner powers.

## 12. What lives only in one browser today

177 named browser-storage keys. The ones that matter for a second device: phone pins; ROOM DEVICES ids, names and
pair choices; the reader's own uploaded books and its look; ANIMATE projects; signed-out music library and plays;
MEDIA taste store and "passed over"; a week of YOUR YOUTUBE; what the extension read; DESK folds; forum recent
searches and tag colours; BROWSER tabs' local state; the layout cookie. Already following the account: theme, cursor,
background, material, explain, forum place and sort, read marks, module bar, window layouts, book places and marks,
plays, history, thumbs, the character library, companion on/off.

## 13. Not verified

Not opened by anyone: the bodies of most row rules and database functions (names taken from calls); `.env*`; the live
sign-in server's settings; the Jellyfin bridge on SERVER; whether the flag for YOUR YOUTUBE is on; whether the weekly
email has ever been sent; the real interval of the rebuild task; `WatchRoom.tsx` beyond three passages (3,488 lines);
Web MIDI, WebGL 2 and saving-to-folder inside an Android web view; whether a phone decodes REMOTE's through-the-site
video; whether the migrations in the tree are all applied to the live database (no database read was made for this
card). Every reader's own "Not checked" list is at the foot of its file in
`I:\DEBASER\sessions\scouts\android-master\`.
