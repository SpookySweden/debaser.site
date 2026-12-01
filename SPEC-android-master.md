# SPEC-android-master: DEBASER on Android, the discovery report and a direction (R1201-21)

Written 2026-12-01 by the ANDROID APP session, from the code at `main` a14164c3.
**Status: a report and a proposal. No app code exists. Nothing in it is approved:** no database change, no download,
no install, no store step, no signing key, no settings change. Every choice that is Luke's is in section 8, ready for
the question box. Section 9 lists what can start with no yes at all.

The task, in Luke's words (2026-12-01, his master brief, kept word for word at
`I:\DEBASER\sessions\briefs\android-master-brief-luke.md`): "Begin with discovery, not implementation." / "The ultimate
objective is to evolve Debaser, not merely port it." / "Do not merely port Debaser. Do not constrain it to conventional
app patterns. Treat Android as an opportunity to make the wider Debaser ecosystem more connected, capable, accessible
and ambitious."

Three files go with this one:
- `docs/android/INVENTORY.md`: what DEBASER is today, area by area, in his six classes, with file paths.
- `docs/android/ARCHITECTURE.md`: the shells compared, the bridge, sign-in, sound with the screen off, installing
  without a store, the build tools, the signing key, with dated sources.
- `docs/android/RECORD.md`: the development record his section 16 asks for.

How to read the evidence: a path and line means the code was opened. "INVENTORY 7" means section 7 of the inventory,
where the paths are. A dated page name is an outside source read on 2026-12-01. **UNVERIFIED** means nobody has proved
it; nothing may rest on it until it is tried.

Words explained once: a **shell** is the small Android program a person installs; a **web view** is Android's built-in
browser engine shown inside an app with no address bar; **native** means drawn and run by Android itself rather than by
a web page; a **bridge** is the short, listed set of messages the site's page and the shell may send each other.

---

## 1. The answer on one page

**What DEBASER is today.** About 40 pages, 15 windows, 70 site routes, 110 database tables, 14 modules, 19 themes,
8 materials, 7 moving backgrounds, 80 SPECs of which about 66 are built (INVENTORY 6, 9, 10). A phone layout exists at
`/m` with four screens built (HOME, MEDIA, ACCOUNT, SETTINGS); everything else on a phone is still the desktop page
(`app/lib/phone/destinations.ts` :35).

**Five things the code showed that decide the direction.**
1. **The site's real back end is already open to a second client.** The page talks straight to the database service
   with the person's own session, and the database itself refuses what a person may not do. No cookie is used anywhere
   (`app/lib/supabase/client.ts` :24-45; INVENTORY 5, 6). An Android part can read and write the same things safely,
   with no new server.
2. **One person's devices already share a private live wire.** The channel `account:<own id>`, guarded by two database
   rules (`supabase/migrations/20261127100000_own_device_line.sql`), carries ROOM DEVICES today. It can carry "what is
   playing over there", "carry on here" and "do this over there" as new words, with **no database change**.
3. **"Where you were" is already kept on the account** for books, plays (with the stop position), history and BROWSER
   tabs (`book_places`, `user_plays`, `user_history`, `browse_tabs`; INVENTORY 5). Carrying on tomorrow on another
   device needs a screen, not a new table.
4. **BROWSER's link to its extension is already a message protocol with two carriers** (Chrome's and Firefox's:
   `app/lib/seeing/own-eye.ts` :47, :63, :98). An Android shell can be a third carrier, and the lens code is plain
   script already run three ways (`extension/lens.js`). The phone can have a real seeing machine with no extension.
5. **A theme is data**: a name and 42 named colours as plain hex values (`app/lib/ui/themes.ts` :146, :1336), and the
   choice already follows the account. Nothing about the look has to be locked in to reach Android.

**And five gaps.** Nothing reaches a closed phone (no push of any kind). Nothing works with the house asleep (no
offline layer; `app/manifest.ts` says so on purpose). Nothing can be shared INTO the site from another app. A direct
message has no address to land on (`/comms` takes none). The forum fetches every thread and every reply at once
(`app/lib/forum/supabase-repository.ts` :343), the heaviest thing a phone on mobile data will meet.

**The direction recommended.** One account, one site, and a small real Android app around it, grown in steps:
- The app is a **shell whose web view shows the real `https://debaser.site` at `/m`**. The phone layout the other
  session is building is kept and keeps improving by ordinary site deploys, with no new install.
- Around it, **native parts are added one at a time**, each doing something a web page cannot: sound that survives a
  locked screen, a DEBASER entry in every app's share menu, links that open in the app, an in-app BROWSER with lenses,
  kept books and comics, pings, a touch pad for REMOTE, a widget.
- **A native screen replaces a web one only where native is clearly better** (the player surface, the BROWSER, the
  REMOTE pad, perhaps the reader), never as a rule.
- Beside it, a **web track** that needs no app at all and helps every device: devices that show what the others are
  doing, a phone that steers a desktop's music or room, an address for every window and conversation, better
  lock-screen keys.

**Where this disagrees with the brief, said plainly.** The brief says this "is not simply a request to wrap the
existing website in an Android WebView". The recommendation still has a web view at its centre, because the
alternative (every screen rewritten for Android) means two apps kept identical for ever: the lore editor, BEATBOX,
ANIMATE, REMOTE's viewer, the reader and 80 SPECs of behaviour, rewritten and then re-rewritten every time the site
changes, which it does daily. What makes this more than a wrapper is everything in the second and third bullets. If a
web view at the centre is itself the thing he does not want, that is question 1 in section 8.

**Where it disagrees with his 2026-11-30 answer.** He chose "a wrapped site" as a Trusted Web Activity (a doorway into
Chrome). Chrome's own documentation says the app around such a doorway "can't directly access web content, cookies,
or localStorage" (developer.chrome.com, Trusted Web Activity, read 2026-12-01). None of the native parts above can be
added to it. It stays the cheapest first install file; it cannot become the app the master brief describes.

---

## 2. Inventory, in his six classes

The full inventory, with paths, is `docs/android/INVENTORY.md` (13 sections). This is its shape.

| Class | What falls in it (examples, not the whole list) |
|---|---|
| 1. Fully implemented | Forum with its four tabs; direct messages and groups; letters; the bell and weekly email; presence; accounts and profiles; characters and the companion; MEDIA search over a dozen sources; KINO; rooms with queue, chat, guests, canvas, subtitles, series, UP NEXT; MUSIC with library, playlists, queues, RADI-OH; HISTORY with pause and erase; the reader (EPUB and PDF, place, bookmarks, highlights, notes); the comic; live documents and lore; DISCOVER; recommendations; ROOM DEVICES; themes, materials, backgrounds; moderation and privacy; ARCADE; self-hosting |
| 2. Partially implemented | The phone layout (4 screens of about 14); BROWSER (own-eye needs the desktop extension; the house's eye is owner-only); REMOTE (owner-only, three routes, one unproven from outside); media servers (one server, shown as its own page in a frame); lock-screen keys (music bar only, no picture or scrub bar); a person's own book files (the file stays in one browser); settings that follow the account (19 named ones; about 150 other small ones do not); the comic (phase 1 of 2); the module list (data for the bar, hand-work for everything else) |
| 3. Infrastructure that could carry new things | The database contract with its row rules; the session-token pattern on every gated route; the account line between a person's devices; the kept places (books, plays, history, tabs); the seeing-machine message protocol; the lens script; theme data and the settings that follow the account; the bell's table with a landing address on every row; the forum's anchors (any thing can have a thread); the redirect route for audio files; the room as a pointer in one row; the reader's data interface (`app/lib/books/types.ts` :112); the art-slot register; `/api/version` as an "is the house awake" probe; the timed-job pattern (database calls a locked site route) |
| 4. Experimental, hidden or left half way | REMOTE through the site (live for the owner, hidden from everyone else); read-aloud (`tts.js` is in the vendored reader, unused); SONIFY (a page turned into a BEATBOX loop); the local tagging model path; `StartMenu.tsx` and `OwnRoomWindow.tsx` kept but not drawn; the Firefox build of the extension; a `Theme.experimental` flag nothing uses; BEATBOX songs that never become tracks |
| 5. Planned, no code | Phone steps 4b to 12 (music, rooms, social, people, reading, tools, the install file); the comic's ARG layer; marked-as-read and reviews for books; a TEXT SIZE setting; pings to a phone; a controller-only device; pins that follow the account; headless REMOTE (R1201-16) |
| 6. Chances for substantial improvement | A paged forum and message load; alerts and "made" rows written by the database instead of by whichever browser acted; one address scheme for every thing (today four overlap: INVENTORY 2); an address for every window and conversation; lock-screen picture, scrub bar and room video; one idea of "device" (ROOM DEVICES and REMOTE each keep their own); seeking in `/assets` tracks; a personal "kept" shelf across kinds; search on the server instead of in the browser |

**How the modules depend on each other** (INVENTORY 11): one sound element and one video layer are the hub of all
playing; the forum is where everything else files its threads; the bell is fed by six modules and DESK reads seven;
the TMDB number ties KINO, servers, where-to-watch and UP NEXT; history feeds the ranker; the account line is the wire
between devices.

**Docs that disagree with the code** (so nobody builds on them): several SPEC headers still say "nothing built" over
live code (`SPEC-history`, `SPEC-notifications`, `SPEC-forum-v3`); `SPEC-screens.md` says the through-the-site route is
hidden while `docs/STATE.md` and `app/lib/screens/ways.ts` have it live for the owner; `SPEC-android-app.md` says
lock-screen keys "already come from `navigator.mediaSession`", true only for the music bar; `DEPLOYMENT-NOTES.md` is
from the Vercel era.

---

## 3. A suggested architecture, with the alternatives weighed

The comparison in full, with sources: `docs/android/ARCHITECTURE.md` section 1.

| Shell | Site unchanged? | Android abilities | Work | Verdict |
|---|---|---|---|---|
| A. Doorway into Chrome (TWA; the 2026-11-30 answer) | All | Almost none | Least | A ceiling, not a base |
| B. Kotlin shell: web view on the real site, native parts behind a bridge | All | All | Medium | **The base** |
| C. Capacitor (a ready-made shell with plugins) | All, but its manual calls loading a live site "not intended for use in production" (capacitorjs.com/docs/config) | Most | Medium, plus a layer to keep in step | Adds a layer, saves nothing |
| D. B, plus native screens where native wins | All, then less | All | Medium to high, in steps | **The direction** |
| E. Everything native (Kotlin and Compose) | None | All | Very high, for ever | No |
| F. React Native or Expo | Little | Most | Very high | No: a third dialect of the same screens |
| G. A shell on Firefox's engine | Most | All | High | Only ever as an engine for the in-app BROWSER; not planned |

**The layers of D, bottom to top.**
1. **The back end, as it is.** Database, sign-in, live lines, file storage, the site's routes. Nothing new is needed for
   a second client to exist.
2. **The site, as it is**, desktop and `/m`. Still where almost every screen lives, still shipped by its own deploy.
3. **The shell.** One web view fixed on `https://debaser.site`. Being on the real address is what keeps Twitch and
   YouTube players working (both check the embedding page's address: dev.twitch.tv/docs/embed;
   developers.google.com/youtube/iframe_api_reference). It also draws the "house is asleep" screen itself, handles the
   back key, and never lets the signed-in view wander to another site.
4. **The bridge.** `WebViewCompat.addWebMessageListener`, allowed for exactly `https://debaser.site`, carrying a short
   list of harmless actions (what is playing; open the share sheet; keep this file; show this notification). The site
   shows people's own writing, so the bridge is built on the assumption that hostile script could one day run in a
   page: it can never read the session, write an arbitrary file or open an arbitrary address
   (developer.android.com, "native API access via a JS bridge"; ARCHITECTURE 2). The page finds the bridge by asking
   for it and behaves exactly as now when it is absent, so one page serves a phone browser, a doorway app and the shell.
5. **Native parts**, each optional, each added alone:
   - **Sound keeper**: a media service that mirrors what the page is playing onto the lock screen, the notification,
     Bluetooth and headset keys, and keeps the app alive with the screen off. The page keeps playing through its own
     element, so the visualisers still hear it (ARCHITECTURE 4).
   - **Way in**: a DEBASER entry in Android's share menu, and `debaser.site` links opening in the app.
   - **BROWSER**: a second web view with its own separate storage, a native bar over it, the lens script placed into
     pages, a reading view, the media finder with `+ ROOM` (ARCHITECTURE 6).
   - **Keeper**: books, comic chapters and tracks kept as files on the phone; a short "waiting to send" list for
     reading places and the like.
   - **Notifier**, **REMOTE pad**, **surfaces** (widget, Quick Settings tile, long-press shortcuts): later.
6. **Native screens**, only where they earn it. Candidates, in order of likely value: the BROWSER (it has to be native
   anyway), the REMOTE pad, the player's full-screen surface, the reader (Readium's Kotlin toolkit, BSD licence, does
   EPUB with highlights and read-aloud: github.com/readium/kotlin-toolkit; PDF marking is not done there).

**Themes on Android.** Inside the web view every theme, material and background works as it does now, for free. For
native parts, one small script would write `themes.json` from `themes.ts` (the 42 colours, the light or dark flag, and
the rule for which ink sits on which surface), fetched at run time with a copy inside the app. A native bar or
notification then wears the person's chosen theme, and a new theme added to the site reaches the app without a new
install. The eight materials are CSS and would be hand-made ports; native parts start in ORIGINAL (flat, notched
outline) and say so. Nothing here fixes a navigation structure: HOME tiles and the thumb bar are already per person.

**Sign-in.** A web view does not know who is signed in to Chrome, and Google refuses its sign-in page inside one
(Google's developer blog on embedded webviews; developers.google.com/identity/protocols/oauth2/policies). Four ways
through are compared in ARCHITECTURE 3; the recommended one is Android's own account sheet (one tap, no browser),
which needs two settings that are Luke's (question 4). Email and password already work in a web view as they are.
Whichever way is chosen, **there is one account and one session per device, never a second identity**.

---

## 4. Shared infrastructure: what to build once so both sides gain

| Shared piece | Today | What to do | Who gains |
|---|---|---|---|
| The account line | Carries ROOM DEVICES inside a room | Add the words `now`, `take`, `cmd`, `ack` (design in ARCHITECTURE 7) | Every device, app or not |
| Kept places | Books, plays, history, tabs are on the account | A "carry on" strip that reads them | Every device |
| Addresses | Pages have them; windows, conversations and many items do not | One address per thing a person can be sent to (`/comms?thread=`, a room, a queue, an item) | Links, alerts, the share menu, App Links |
| The seeing-machine protocol | Two carriers | Write the message list down as a typed contract; the shell becomes a third carrier | BROWSER on desktop and phone |
| Theme data | TypeScript inside the build | Export as `themes.json` | Any other renderer; later, people's own themes |
| The bell | Rows with a landing address; some written by browsers | A landing address for messages; later, the database writes the rows | Web, app, pings |
| "What is waiting for me" | Worked out in the browser from seven reads (DESK) | One small database function answering it (a database change: his) | DESK, a widget, a badge, pings |
| The module list | A hand-kept list | One definition per module that also names its phone screen and whether a native screen exists | Desktop bar, `/m`, the shell |
| Device identity | ROOM DEVICES and REMOTE each keep their own | One device id and name, kept by the shell and offered to both | Both systems; R1201-16 too |

The rule behind the table is his section 9: "Avoid duplicate records, unnecessary synchronisation systems and
fragmented implementations." Nothing above adds a second copy of anything; each reuses a store that exists.

---

## 5. The most promising new abilities

Each is tagged the way his section 6 asks: **NOW** (can be built with what exists), **MORE** (needs reasonable extra
building), **OUTSIDE** (needs an outside service, account or permission), **LIMITED** (technically or legally
constrained), **SPECULATIVE**. "DB" marks a database change, which waits for his OK.

**A. Web work that needs no app, and helps every device**

| # | Ability | What a person would see | Tag | Stands on |
|---|---|---|---|---|
| 1 | CARRY ON HERE | Open the site on any device and a strip says "PLAYING ON DESKTOP: <song> [ CARRY ON HERE ]", or "YOU WERE READING <book>, PAGE 212" | NOW | the account line; `user_plays`, `book_places` |
| 2 | The phone as a remote | On the phone: the desktop's music bar or room with PLAY, PAUSE, SKIP, VOLUME and the queue, while the phone itself stays silent | NOW | a controller-only role as new words on the account line (INVENTORY 7) |
| 3 | A second screen for a room | The TV or desktop shows the video; the phone shows chat and queue | NOW | falls out of 2 |
| 4 | Full lock-screen keys | Cover picture, scrub bar and position on the lock screen; room video too | NOW | `MusicPlayerProvider.tsx` :1005-1031 |
| 5 | An address for everything | A link or alert lands on the exact conversation, window or item | NOW | the query-word windows; `notificationHref` |
| 6 | TEXT SIZE | A dial in settings | NOW | `--scale-type` exists, unused |
| 7 | A forum that loads in pages | The board opens fast on mobile data | MORE | forum lane's code, not this card's |

**B. What only the app can do**

| # | Ability | What a person would see | Tag | Notes |
|---|---|---|---|---|
| 8 | Sound with the screen off | Music keeps playing in a pocket; lock-screen and headset keys work | NOW, once the tools exist; LIMITED for YouTube and Twitch | Their own rules forbid a player that plays out of sight (developers.google.com/youtube/terms/developer-policies), so those stop at the lock and the app does not try to prevent it. The Honor's battery manager is the unknown: his open screen-off test |
| 9 | Share INTO DEBASER | In any app: SHARE, then DEBASER, then a sheet: QUEUE IN MY ROOM / ADD TO A LETTER / SEND TO A PERSON / POST / OPEN IN BROWSER / KEEP TO READ | NOW | The site already turns a pasted link into a thing (`/api/tag-station/link`); letters and recommendations are the stores |
| 10 | Links open in the app | Tap a `debaser.site` link anywhere and the app opens on that thing | NOW, plus one small file on the site (`assetlinks.json`, the other session's) | LIMITED: Android checks that file |
| 11 | BROWSER on the phone | An in-app browser with the lenses, a READ view that strips a page to its text, the media finder and `+ ROOM`, KEEP THIS PAGE; the sign-in copy step is not needed | NOW for pages and lenses; MORE for keeping tabs in step with the desktop; LIMITED: no HEAR (Android gives an app no way to listen to another page's sound: UNVERIFIED) | See the note on adverts below |
| 12 | A kept shelf | A KEEP key on a book, a comic chapter or your own track; a KEPT shelf that opens with no signal or with the house asleep; the place is sent when the phone is back | MORE | Reading places: the later one wins, and the reader is told "you were further on <device>" rather than silently moved |
| 13 | Your own book files on every device | Drop a PDF on the desktop, read it on the phone | DB (a private file store per person) | Today the file never leaves one browser (`app/lib/books/own-library.ts` :19-22) |
| 14 | Pings | A reply, a letter, a room going live or a message arrives as a notification, with REPLY and OPEN | NOW while the app is open or playing; closed: OUTSIDE (Google's delivery) or MORE (a self-hosted one), and DB | Question 9 |
| 15 | REMOTE from the phone | Luke's PC on the phone: one finger moves the pointer, tap clicks, two fingers scroll, a keyboard key | MORE; owner-only as today | Needs a touch layer in the viewer, typed text added to the Windows engine, and a route from mobile data (INVENTORY 4) |
| 16 | MY DEVICES | A list of your devices with names, SIGN OUT THAT ONE, MAY CONTROL / MAY ONLY WATCH | DB | Question 8 |
| 17 | Pair by code | A new device (a TV, a friend's tablet) shows four digits; approve on a device already signed in | DB, and a carefully written route | Also a sign-in way (ARCHITECTURE 3, S3) |
| 18 | Widget, tile, shortcuts | A home-screen strip with what is playing and what is waiting; a Quick Settings key for PLAY/PAUSE; long-press the icon for MY ROOM, SEARCH | NOW for tile and shortcuts; MORE for the widget (needs ability "what is waiting") | Art: text only until Luke draws for them |
| 19 | Small floating video | A room's video keeps playing in a corner over other apps | NOW for the site's own video files; LIMITED for YouTube (a grey area in its rules: UNVERIFIED) | It is the whole app shrinking, not the player lifted out |
| 20 | Camera and files | Post a photo straight from the camera; scan a pairing code; pick a file from the phone into MUSIC or the reader | MORE | The forum composer has no upload path today (INVENTORY 8) |
| 21 | Read aloud | The reader reads the book, lock-screen keys and all | NOW on the web (the vendored reader ships it unused); better natively | - |
| 22 | LUKE'S SERVER played natively | Lock-screen keys, floating video and kept copies for his own films | OUTSIDE (his Jellyfin and its bridge) | Question 12. Jellyfin's Kotlin kit is LGPL: its plain web API would be used instead |
| 23 | The house on local Wi-Fi | With the internet down but the phone at home, the app finds SERVER on the network | SPECULATIVE | Needs native discovery and the site answering on a local address |
| 24 | Send to a TV | A room's video on a television | SPECULATIVE | Google's Cast needs a Google registration; pairing a TV's browser by code (17) is the nearer route |

**Combinations that only exist because the modules talk** (his section 9): share a page from Chrome into BROWSER, lens
it, find its video, `+ ROOM`, and the desktop room starts playing it while the phone becomes the remote; a highlight
made on the phone on a train is waiting as a reply in the book's forum thread at home; a letter opened from a ping
lands on the letter, and its video goes to the room with one key.

**A note on "a cleaner viewing experience with reduced advertising".** Three different things hide in that phrase.
(1) A reading view and the person's own lenses on pages they visit in BROWSER: theirs to use, planned. (2) The site's
own sources (Archive files, podcasts, his server) have no adverts to begin with, and are where background play and
kept copies are built. (3) Stripping adverts out of a provider's embedded player (YouTube, Twitch) breaks that
provider's rules for anyone embedding it, and the brief itself says not to "assume that an iframe can bypass a
provider's advertising". The app does not ship that. Where the line sits for BROWSER is question 11.

---

## 6. Significant risks and unknowns

| Risk | Why it matters | What limits it |
|---|---|---|
| The Honor's battery manager stops background sound | The headline ability fails on the one real phone | Tried first, on his phone, before anything is built on it. Reports say the app must be set to "Unrestricted" (search summaries of Honor support, 2026-12-01: UNVERIFIED on his model) |
| Nobody but Luke can see the app run | "Never say it works without evidence" has no evidence | An emulator on the gaming PC, or his phone over Wi-Fi debugging (question 3) |
| Sign-in | The self-hosted sign-in server's settings are not in the repo; the recommended way changes two of them; the YOUR YOUTUBE grant is not carried by it | Password sign-in works from day one for testing; the change is written out as steps for him |
| The bridge | The site shows people's writing and sets no content-security headers (`next.config.ts`); a bridge is a new thing for hostile script to reach | Narrow listed actions only, every message checked on the native side, exact-origin allow-list, a separate storage profile for BROWSER |
| Two codebases | A Kotlin shell that sessions must keep building, on tools that are not installed anywhere yet | The shell stays small on purpose; every screen that can stay on the site stays there |
| Google's developer verification | From 2027 (earlier in four countries) an app from an unregistered maker installs only through extra warnings; the free hobby account is capped at about 20 devices (Google's page by search; one reader read 50) | Installing by cable stays possible; question 6 |
| The house asleep | Site, database and sign-in go down together; the "asleep" page covers the site, not `api.debaser.site` | The shell shows its own asleep screen; the kept shelf is the real answer |
| Provider rules | YouTube, Twitch and TMDB each set terms (TMDB: non-commercial, logo, nothing kept over six months: themoviedb.org/api-terms-of-use) | Embedded players stay untouched; the TMDB key stays on the server, never in the app |
| Pings when closed | Reliable delivery on Android means Google's service or a second always-on one | Question 9; "while open" costs nothing |
| REMOTE from mobile data | One route is unproven from outside; the site route is 720p and capped; Tailscale addresses are refused today (`engineOrigin`) | Owner-only; the phone on Tailscale is a small change in the screens lane |
| Two Android sessions | `/m`, `proxy.ts`, `SPEC-android-app.md`, the reserved `android/` folder and `assetlinks.json` belong to the other one | This card owns only its own files and one new folder, `android-app/` (agreed with the coordinator 2026-12-01; made only if his answer to question 1 needs it) |
| Things a web view may not do | Web MIDI, WebGL 2 (the visualiser), saving into a chosen folder, third-party sign-in inside a frame (his server's player) | Each UNVERIFIED until tried on the phone; each has a fallback of "open in Chrome" |

Seen in passing and handed to the coordinator as follow-ups, not fixed here: `/api/music/upload` accepts files from
anyone with no sign-in check (`app/api/music/upload/route.ts`, 72 lines, no token or limiter); the committed
`.env.production` names the old cloud project; a reader reports a house-account sign-in held as a constant in
`app/lib/auth/builtin-account.ts` (not opened by this session); there is no forgotten-password flow; no account
deletion or data export exists (only a store listing would require them).

---

## 7. Recommended direction

**Stages** (his section 14 says the order may bend; this is the order the dependencies suggest).

| Stage | What | Needs from Luke |
|---|---|---|
| 0. Groundwork (now) | The bridge contract, the device words, the seeing-machine message list, the theme export, written as documents and, where they touch only this card's files, as code. Follow-up cards for the web track | Nothing |
| 1. A shell that stands up | Installs, opens `/m`, signs in, shows ASLEEP when the house is off, back key right, share-in, links open in it, sound keeper as a mirror. Proved on the emulator or his phone | Questions 1 to 5 and 14 |
| 2. Devices that know each other | CARRY ON HERE, the phone as a remote, full lock-screen keys. Mostly site work | Nothing for the web half |
| 3. BROWSER | The in-app seeing machine | Question 11 |
| 4. Keeping and telling | The kept shelf; pings | Questions 7, 8, 9 |
| 5. Reach | REMOTE pad, widget and tile, a native reader if the web one disappoints on the phone | Question 10 |

Meanwhile the other session finishes `/m` steps 4b to 12; every screen it builds appears in the shell with no work here.

**What happens to `/m`.** Both: it is what the shell shows, it stays what a phone browser shows, and a native screen
replaces one area at a time only where it is clearly better. Put to him as question 13.

**The three old OUT OF SCOPE lines** (`SPEC-android-app.md` :325-328), each with evidence, each his to decide:

| Old line | Recommendation | Evidence |
|---|---|---|
| "a separate React Native or Kotlin app" | **Leave it in part.** A Kotlin shell around the same site: yes. A separate app with its own rewritten screens: stay out | A doorway app can hold no native part (section 1); a full rewrite doubles all future work (section 3, E and F) |
| "full remote control of a PC from the phone" | **Leave it**, owner-only, after the basics | The viewer already takes a finger as a pointer by way of Pointer Events; the control messages exist (`app/lib/screens/wire.ts`); what is missing is listed (INVENTORY 4) |
| "offline use or a service worker" | **Split it.** Kept files in the app: leave. A service worker for the site: stay out for now | The app can keep files itself, so his "No service worker on purpose" need not be reversed to get offline reading; a service worker on a site rebuilt this often risks showing stale pages |

**His four earlier box answers, each put back to him:** "a wrapped site" (question 1); "Install file from the site"
(kept; question 6); "No service worker on purpose" (kept for browsers; question 7); "Yes, yellow text icon" (kept as it
is: the app's icon is his).

---

## 8. FOR LUKE: the choices that are his, ready for the question box

Asked through the coordinator. Each stands alone. Round 1 (questions 1 to 4) is what stage 1 waits on; the rest can
wait until their stage.

### Round 1

**ANSWERED, 2026-12-01.** The coordinator asked him: "ANDROID app round 1: take my four recommended answers (1A 2A 3A
4A)?", having set out the four and told him the answer is also his yes to the two downloads on the gaming PC.
LUKE, typed: **"1A 2A 3A 4A"**. Against the questions below, as written:
- Q1: "A real app, grown in steps (Recommended)".
- Q2: "Yes, on the gaming PC (Recommended)". His yes to exactly the seven rows of the table; a different file, version,
  source, or a size well beyond those goes back to the coordinator first.
- Q3: "An emulator on the gaming PC (Recommended)".
- Q4: "The phone's own account sheet (Recommended)".

Not covered by that answer, each still his: accepting Google's SDK licence terms; switching on a Windows feature on
the PC if the emulator needs one (it does: `docs/android/STAGE-1.md` section 2); the "Android" entry in his Google
Cloud console; a signing key (Q5); the app id (Q14); anything on his phone. The plan built on these answers is
`docs/android/STAGE-1.md`; nothing is downloaded until the coordinator has read it.

**ANSWERED SINCE, 2026-12-01, each through the coordinator's question box, his words as typed or chosen:**
- To "Android tools: may a session accept Google's SDK licence terms for you on the gaming PC?" ("Yes, accept it" /
  "I'll accept it myself"): **"Yes, accept it"**. The coordinator's reading: it covers fetching the command-line tools
  and answering `sdkmanager`'s licence prompt once; not a preview licence, another vendor's terms, any account or
  sign-in, a Google Play or developer agreement, the Windows feature, Q5 or Q14. Done: `STAGE-1.md` section 11.
- To "ANDROID app: the pretend phone on the gaming PC needs the Windows feature "Windows Hypervisor Platform" switched
  on (your own tick and a restart). What do you want to do?" ("I'll switch it on (Recommended)" / "Use my phone over
  Wi-Fi" / "Not yet"): **"Use my phone over Wi-Fi"**. Its words as he saw them: "No Windows change. The app is tried
  on your Honor instead, so you install each test build by your own tap and nothing is seen running before that.
  Skips 2.2 GB of downloads." **This replaces Q3.** No emulator, nobody touches a Windows feature, and he is not asked
  again; `STAGE-1.md` is rewritten for it.
- Q14, to "ANDROID app: what should its permanent id be? …" ("site.debaser.app (Recommended)" / "site.debaser" /
  "site.debaser.os"): **"site.debaser.os"**. In `android-app/app/build.gradle.kts`; the test build is
  `site.debaser.os.debug`.
- Q5, to "ANDROID app: where should its signing key live? ... You type its two passwords yourself." ("New folder on
  SERVER (Recommended)" / "On the gaming PC only"): **"New folder on SERVER (Recommended)"**. As described to him:
  `I:\DEBASER\keys\`, beside the backups and outside the repo, plus a copy on a USB stick; he makes it with one
  command when the first file meant for his phone needs it; no session makes the key, types a password, or reads the
  key file. `STAGE-1.md` 6.4 says when (the start of 1b, since the first file on his phone is now a test build) and
  the exact command.

**Q1. Header: `Kind of app`.** Which kind of Android app should DEBASER become?
- **A real app, grown in steps (Recommended)**: you install DEBASER and it opens the phone layout as now; over the
  following steps it gains music that survives a locked screen, a DEBASER entry in every share menu, its own BROWSER
  and kept books. Cost: a small second codebase and build tools on a PC (Q2).
- **A doorway only (your 2026-11-30 answer)**: an icon that opens the site full screen in Chrome, already signed in.
  Least work. Nothing native can ever be added to it.
- **Doorway first, real app after**: the doorway install file comes first, then the real app replaces it in place.
  Cost: two things to build and one more install for you.
- **Everything native**: every screen redrawn for Android. Months of work, then two apps to keep the same for ever.

**Q2. Header: `Build tools`.** May the Android build tools be downloaded onto one of your PCs? (Nothing is installed on
your phone by this.)

| Download | From | Size (read from the publisher's own listing, 2026-12-01) |
|---|---|---|
| Eclipse Temurin JDK 17 (`OpenJDK17U-jdk_x64_windows_hotspot_17.0.21.1_2.zip`): the Java kit that compiles | adoptium.net | 182 MB |
| Android command-line tools (`commandlinetools-win-15859902_latest.zip`) | developer.android.com/studio | 148 MB |
| Android platform 36 (`platform-36_r02.zip`) | Google's package list, fetched by those tools | 63 MB |
| Android build-tools 36.0.0 (`build-tools_r36_windows.zip`) | same | 56 MB |
| Android platform-tools (`platform-tools_r37.0.3-win.zip`) | same | 8 MB |
| Gradle 9.6.0 (`gradle-9.6.0-bin.zip`): the build runner | services.gradle.org | 134 MB |
| The app's libraries (Jetpack Webkit, Media3, Kotlin and the Android build plugin; all Apache-2.0) | Google's and Maven Central's stores, fetched by Gradle at the first build | UNVERIFIED: not known until that build; a few hundred MB is usual |

- **Yes, on the gaming PC (Recommended)**: about 0.6 GB plus the libraries, into one folder you name. It already
  carries the heavy steps.
- **Yes, on SERVER**: the same downloads there. Builds compete with the site for its 16 GB.
- **Not yet**: only documents and site work happen; no app can be built.

**Q3. Header: `Seeing it`.** How should sessions see the app running before you do?
- **An emulator on the gaming PC (Recommended)**: a pretend phone in a window there; every step is tried on it first
  and you only get install files that already ran. Cost: 2.2 GB more (emulator 431 MB, Android 36 image 1,808 MB), and
  the PC's virtualisation must be on (UNVERIFIED; if it is off, switching it on is yours).
- **My phone over Wi-Fi**: test builds go straight onto the Honor. You switch on developer options and wireless
  debugging on the phone yourself; it has to be awake and at home.
- **Only my own taps**: you install each file and say what you see. Nothing is proved before it reaches you.

**Q4. Header: `Sign-in`.** How should a person sign in to the app with Google?
- **The phone's own account sheet (Recommended)**: a sheet slides up with the Google accounts on the phone; one tap.
  Cost: you add one "Android" entry in your Google Cloud console (about ten minutes, steps in
  `docs/android/SIGN-IN.md`). The sign-in server in `G:\DEBASER-HOST` most likely needs no change (corrected
  2026-12-01: Supabase's guide says the app uses the site's existing Google id); if the first try is refused, one
  id is added to one line there, also yours. YOUR YOUTUBE would link in a Chrome tab. Needs Google's services on the
  phone (UNVERIFIED on yours).
- **A Chrome tab over the app**: Chrome slides up, you pick the account, it closes. Cost: the app's sign-in changes to
  a different flow and a small file goes on the site; UNVERIFIED until tried.
- **Approve from a device already signed in**: the app shows four digits, you type them on the desktop. Cost: one new
  table for the waiting codes (a database change) and a carefully written server route. Would also serve a TV later.
- **Password only for now**: the site's own form. Works today for accounts with a password; Google accounts wait.

### Round 2 (when their stage comes)

**Q5. Header: `Signing key`.** Where should the app's signing key live? (It is the secret that proves an update comes
from you; lose it and the app can never be updated in place.)
- **A new folder beside the backups on SERVER (Recommended)**: `I:\DEBASER\keys\`, outside the repo. You make it with
  one command and type its two passwords yourself; a copy on a USB stick. Made only when the first file is meant for
  anyone but you; test builds use a throwaway key until then.
- **On the gaming PC only**: next to the build tools. One place fewer; lost if that disk goes.
- **Somewhere else you name.**

**Q14. Header: `App id`.** (Added 2026-12-01 at the coordinator's request; asked beside Q5.) What should the app's
permanent id (its "package name") be? Android tells apps apart by this id alone: an update that carries a different
one is a different app, installed beside the old one with none of its sign-in or kept files, and the Google sign-in
entry and the site's link file name it too. So it can never change after the first install anyone keeps. Nobody sees
it except in Android's app settings.
- **`site.debaser.app` (Recommended)**: the domain you own, written backwards as the custom is, plus `app`, which
  leaves room for a second DEBASER app one day (`site.debaser.tv`, say) without a clash.
- **`site.debaser`**: shorter; a later second app would need an unrelated-looking id.
- **`site.debaser.os`**: after DEBASER_OS; the same room for others as the first.
- **Another you name**: lower-case words joined by dots, starting with a domain you own.

Until this is answered every document says "the package name" and no file fixes one.

**Q6. Header: `Google rule`.** Google is making phones warn about apps from makers it does not know (everywhere in 2027
by its own page). Should DEBASER be registered?
- **Not yet (Recommended)**: nothing to do now; the install file from the site works as today. Asked again when the
  rule reaches you.
- **The free hobby registration**: a Google developer account with no identity papers and no fee; about 20 devices
  may install. You create it yourself.
- **Full verification**: identity papers to Google; no cap.

**Q7. Header: `Offline`.** Should the app keep things on the phone for when there is no signal or the house is asleep?
- **Yes, kept by the app itself (Recommended)**: a KEEP key on books, comic chapters and your own tracks, and a KEPT
  shelf that opens anywhere. Your "No service worker on purpose" stays as it is for browsers.
- **Yes, and in phone browsers too**: the same without the app, by adding a service worker to the site. Reverses that
  answer; the risk is people seeing an old copy of a page after a deploy.
- **No**: the app shows DEBASER_OS IS ASLEEP and nothing else.

**Q8. Header: `Database`.** Which of these database additions may be made when their step comes? (Tick any; each is a
new table or function that touches no existing row, readable only by the person it belongs to.)
- **A devices table**: one row per device you sign in on (a name, last seen, what it may do). You would see MY
  DEVICES in settings on every device. Without it, devices know each other only while both are open.
- **A ping address table**: one row per phone that wants notifications. Needed for any ping to a closed app.
- **A private file store for your own books**: a PDF dropped on the desktop opens on the phone. Uses disk on SERVER.
- **A "what is waiting for me" function**: one question the database answers (unread messages, replies, live rooms).
  You would see a count on the icon and a home-screen strip. Changes no data.

**Q9. Header: `Pings`.** How should the app tell you about a reply or a message when it is closed?
- **Only while it is open, for now (Recommended)**: notifications appear while the app is open or playing; nothing
  when it is fully closed. No database change, no outside account.
- **Self-hosted pings**: they arrive when closed, with no Google. Cost: one more small service on SERVER (ntfy), and
  the ping address table.
- **Google's pings**: the most reliable on an Honor. Cost: a Firebase project under a Google account, a server
  secret, the ping address table; only "something new" would pass through Google, not the words.
- **An always-listening app**: pings arrive; a small permanent icon in the status bar and some battery.

**Q10. Header: `REMOTE`.** Should driving your PC from the phone come into the Android plan? (The 2026-11-30 SPEC
left it out.)
- **Yes, after the basics (Recommended)**: a REMOTE screen for you alone, as today: one finger moves the pointer, tap
  clicks, two fingers scroll, a keyboard key. Cost: work in the viewer and a small addition to the Windows engine.
- **Watching only**: the PC's screen on the phone, no control.
- **Keep it out.**

**Q11. Header: `BROWSER`.** How far should the app's own BROWSER go in cleaning up pages?
- **Lenses and a reading view (Recommended)**: your lenses, a READ view that strips a page to its words, the media
  finder with `+ ROOM`. Adverts inside providers' players are left alone (their rules).
- **Also each person's own blocking**: a person may switch on their own blocking for pages they visit in BROWSER. The
  app ships no list, and embedded players in rooms and MEDIA are never touched.
- **No in-app BROWSER**: outside links open in Chrome.

**Q12. Header: `Your server`.** Should the app play LUKE'S SERVER with Android's own player instead of the server's web
page?
- **Not now (Recommended)**: it plays as today, in its own page inside the app.
- **Yes, later**: lock-screen keys, floating video and kept copies for your films. Cost: a change to the bridge in
  `G:\MEDIA-HOST` (yours), or a sign-in to the server on the phone by a code.

**Q13. Header: `/m`.** What should happen to the phone layout at `/m` once there is an app?
- **Both (Recommended)**: the app shows it, phone browsers keep it, and a native screen replaces one area at a time
  only where it is clearly better.
- **Shown inside, never replaced**: every screen stays a site screen.
- **Replaced area by area until none is left**: the long road to an all-native app.

Not a question, said once: nothing that needs artwork (the widget, the notification mark, the splash) is drawn by
code; each gets a slot and a text stand-in until he draws it. Three libraries were looked at and set aside because of
their licences (Jellyfin's Kotlin kit, LGPL; Firefox's engine, MPL; MuPDF, AGPL); none is proposed.

---

## 9. Can start without any yes

All documents or site-side design; no database change, download, install, account or setting.
**Items 1 to 5 and 7 were written on 2026-12-01** (each a design on paper, nothing built); item 6 is with the coordinator.
1. `docs/android/BRIDGE.md`: the bridge contract (every message, its shape, its size limit, who may send it, what the
   native side refuses).
2. `docs/android/DEVICES.md`: the device words `now`, `take`, `cmd`, `ack` on the account line; the controller-only
   role; who is the authority; what happens when two devices press at once; what is never sent.
3. `docs/android/SEEING.md`: the seeing-machine message list as a typed contract, and what a third carrier must do.
4. `docs/android/THEMES.md`: the `themes.json` shape with its ink-on-surface roles (measured in all 19 themes).
5. `docs/android/LINKS.md`: the table of addresses an alert, a share or a link can land on, and the ones missing.
6. Follow-up cards for the coordinator to file in their own lanes (not built by this session): full lock-screen keys;
   `/comms?thread=`; byte ranges on `/assets`; the paged forum load; the open upload route; TEXT SIZE.
7. `docs/android/SIGN-IN.md`: the steps Luke would press for the recommended sign-in way, for when he answers Q4.

Waits for a yes: any Kotlin (Q1, Q2), anything on a phone (Q3), any sign-in setting (Q4), every "DB" line.

## 10. How it will be proved

His section 17: "The application should be tested through actual workflows, not just by checking that screens render."
- Each stage ends with a short list of things a person does, done on the emulator or his phone, with what was seen.
- The first proof of all is the screen-off sound test on the Honor (open with him since 2026-11-30), now for the shell.
- Site-side work follows the site's own loop (verify, checks, deploy, read). Shell work is proved on a device; a build
  that compiles proves nothing.
- Every report says what was tried, what was not, and what was only read.

## 11. Not verified

Nothing was run, built or installed for this report, and no database read was made. Not proved by anyone: the live
sign-in server's settings; whether the Honor has Google's services and how its battery manager treats a web view;
whether Web MIDI, WebGL 2 and third-party sign-in frames work inside an Android web view; whether a phone decodes
REMOTE's through-the-site video; whether a doorway app gets a share-menu entry; the limited-distribution cap (20 or
50); the size of the libraries Gradle fetches; whether the emulator runs on the gaming PC (its virtualisation is on, one Windows feature is off: `docs/android/STAGE-1.md`);
every row rule and database function body (names were taken from the calls); whether every migration in the tree
is applied to the live database. Each reader's own "Not checked" list is at the foot of its notes in
`I:\DEBASER\sessions\scouts\android-master\`.

## 12. What was used to make this

Nine lighter-model readers in parallel (seven over the repo, two over outside documentation), the full model for the
judgement and the writing, web searches with library names and topic words only, and the publishers' own listings for
the download sizes. No heavy step and no free-model call was needed for a reading-and-writing task of this shape; the
readers kept about 1.3 million tokens of file reading out of the main session.
