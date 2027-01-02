# SPEC: CARDBOT (card-game tool; first section HEARTHSTONE: decks and a live match tracker; card R1206-03; 2026-12-06)

Status: **Ready to build, with Luke's answers and the independent check's findings folded in (2026-12-06); committed by
coordinator-1206 as `SPEC-cardbot.md` on 2026-12-06.** Nothing is built and the database has not been touched. The two
tables wait for Luke's typed OK at build time (8a is an OK in principle only). Evidence and sources:
`I:\DEBASER\sessions\scouts\R1206-03.md`; the independent check (five checkers, workflow wf_a8215f88-6f5):
`I:\DEBASER\sessions\scouts\R1206-03-check.md`. Each finding that changes the build is marked **(check A1-A8)**, the
coordinator's defaults **(B1, B2)** and the scout's proposals **(D1-D3)** where they land.

## Luke's words
2026-12-06, to the coordinator: "new tool called "cardbot""

Then his plan, pasted:
> "I want to build a personal Hearthstone deck manager and live match tracker directly into my website, designed to be
> installed as a desktop Progressive Web App (PWA) via Chrome/Edge's "Install App" button. Use
> `HearthSim/Hearthstone-Deck-Tracker` (`https://github.com/HearthSim/Hearthstone-Deck-Tracker`) as the logic reference.
> ### Architecture Requirements
> 1. **PWA Configuration:** Ensure my site has a valid `manifest.json` (`display: "standalone"`) and minimal Service
>    Worker so Chrome/Edge enables the address-bar "Install App" option.
> 2. **Persistent Local Folder Connection (File System Access API):** Build a "Connect Hearthstone Logs Folder" button
>    using `window.showDirectoryPicker()`. Store the `FileSystemDirectoryHandle` in IndexedDB so that once installed as a
>    PWA, the app automatically regains read access to `Power.log` on future launches without re-prompting. Watch
>    `Power.log` incrementally by tracking byte offsets (using `FileSystemObserver` with a clean polling fallback) while
>    the app window is open.
> 3. **Port Core HDT Logic to TypeScript:** Inspect `Hearthstone_Deck_Tracker/LogReader/` in
>    `HearthSim/Hearthstone-Deck-Tracker` and port the core `Power.log` state machine to detect: match start/end, player
>    vs. opponent class, coin/first, cards drawn/played, and win/loss result. Include a lightweight TypeScript Hearthstone
>    deckstring (`AAEBA...`) encoder/decoder and pull card metadata/art from `HearthstoneJSON`.
> 4. **Live Tracker + Stats Dashboard:** Show a live match view (remaining cards in active deck, draw probabilities,
>    opponent played cards) while a game is running, and automatically save completed matches to my website's database.
> Before generating code, check what I need to tell you about my current web framework, database, and auth setup, and
> outline the `Power.log` incremental reader architecture."

Then: "this will be the heartstone section inside the cardbot,"

Then the links: Hearthstone Deck Tracker (Windows, C# / .NET WPF) https://github.com/HearthSim/Hearthstone-Deck-Tracker;
HSTracker (macOS, Swift) https://github.com/HearthSim/HSTracker; HearthstoneJSON https://hearthstonejson.com

Then: "these are open source and free to use for me"

Interview answers (2026-12-06, about 10:06Z, typed to the coordinator, the nine questions in
`I:\DEBASER\sessions\handovers\cardbot-questions.md` lettered a, b, c, d in that file's order):
> "1c 2a 3a 4a 5a 6abcd 7a 8a 9a for cardbot"

| # | Question | Answer |
|---|---|---|
| 1 | What LIVE is, since there's no overlay | **C. Both:** CARDBOT's own window beside the game, with [ FLOAT ] (a small on-top window) when he wants it |
| 2 | Getting round the Program Files block | **A. A one-click setup file that points the logs elsewhere** (the game's Logs folder becomes a signpost to a plain folder) |
| 3 | Who can use it | **A. Every signed-in member, each with their own private decks and matches** |
| 4 | Blizzard's card pictures | **A. Yes, as a named exception, loaded from HearthstoneJSON** |
| 5 | Where it lives | **A. A key on the top bar (/cardbot) and one on the dock, like LEAGUEBOT** |
| 6 | Stats first | **A, B, C and D: all four**: win rate per deck; against each class; going first against the coin; best and worst cards |
| 7 | Other card games later | **A. None planned, but keep it open** (names and tables say "card", with a game column) |
| 8 | Saving matches (the database) | **A. Yes, two private tables**: an OK in principle; the typed OK for the migration, with its plain-English description and a backup first, comes at build time |
| 9 | Which computer he plays on | **A. SERVER only** |

## Your four requirements, answered from the repo
1. **Install as an app: already done.** The site's manifest is standalone and Luke already runs the installed app
   (R1202-10). Chrome and Edge no longer need a service worker with a fetch handler for menu install (Edge's docs:
   "doesn't need to have a service worker"; Chrome since 112 on desktop). Nothing is added, and the service worker stays
   cache-free so the installed app is always the live site. One change: the installed app fills the screen when it
   opens (R1202-10); `/cardbot` opens as a normal window instead, so it can sit beside the game. How you get that
   window from the fullscreen app is the section "Opening CARDBOT as a window" below (D1).
2. **The folder connection: yes, with one setup step.** Chrome and Edge refuse every folder inside Program Files and
   inside the app-data folders, even through a link (Chromium's own blocklist, read 2026-12-06). So a one-time setup
   (2a) gives the logs a home CARDBOT may open. After that it is as you asked: [ CONNECT LOGS FOLDER ] once, the
   handle kept in the browser's storage (its own store, kept through a sign-out: B1), access back by itself on later
   launches if you pick "Allow on every visit" (Chrome 122 and later; the installed app gets it by itself unless you
   once chose "Don't allow" for the site; Edge untried), else one [ RECONNECT ] press. Watching by byte offset
   with `FileSystemObserver` (Chrome 133+) as the wake-up and polling as the floor.
3. **The match reader: built from the open parts, not from HDT.** HDT's and HSTracker's code is no longer public (their
   GitHub pages hold only a `docs` branch) and HDT's README never granted a licence ("All Rights Reserved"), so nothing
   of theirs is ported, and "these are open source" no longer holds for those two. The reader is ported from HearthSim's
   `hslog` (MIT) and tested on HearthSim's CC0 sample logs; deck codes use the `deckstrings` package (ISC); card facts
   come from HearthstoneJSON. It detects every event you listed.
4. **Live view and stats: yes**, as LIVE (cards left with each one's chance, the opponent's cards) and STATS from saved
   matches (6abcd, 8a). The one thing that can't be done: drawing over the game; instead a window beside it plus
   [ FLOAT ] (1c).

Your framework, database and sign-in: nothing to tell us. Next.js, the site's own Supabase on SERVER, Google sign-in.

## What is and isn't possible
- **Possible:** reading the game's match log while it is written, in Chrome or Edge on the computer you play on, in
  the installed app or a tab; a deck's cards left and the chance of drawing each; the opponent's class and every card
  they reveal; who went first; the result; saving each finished match by itself.
- **Not possible:** drawing on top of the game; reading anything the log doesn't say (cards in the opponent's hand
  before they're played, their deck); Firefox, Safari or a phone reading the log (they have no folder access).
- **Unproven until tried:** whether Chrome can read Power.log while the game holds it open (it depends on how the game
  opens the file; trackers do read it live, but that is secondhand: check A2); whether the floating window shows over
  the game in its fullscreen mode; whether a Battle.net repair undoes the setup; anything in Edge.
- **What the game does to its own logs:** it makes a new log folder each launch (seen on SERVER, and HDT's watcher
  looks for the same folders; Blizzard documents neither) and SERVER held six folders over two days (no source says
  whether the game removes old ones). Without the setup's `client.config` line it cuts a log at about 10 MB a session
  (HDT writes that line; community reports differ on whether the game then truncates and carries on, or stops
  writing for the session). So a match is saved the moment it ends, and the reader starts again from the top when a
  log is cut.

## Risks, said plainly (D3)
1. **Blizzard's card pictures have no published licence.** HearthstoneJSON's own page licenses its site CC0 and marks
   the card data "Copyright Blizzard Entertainment"; it states nothing for `art.hearthstonejson.com`. Showing the
   pictures (4a) rests on Luke's named exception, the way fan tools and LEAGUEBOT's Riot icons do, not on a grant.
   If Blizzard or HearthstoneJSON ever objects or the host goes, every card falls back to its text line (already
   built for a picture that doesn't load), and nothing else breaks.
2. **No first-party statement says reading Power.log is allowed.** Blizzard has said of one overlay that it "can't
   condone or approve" third-party tools (PCGamesN), and its bans target automation and exploits; the "trackers are
   fine" claims come from forum users. CARDBOT only reads a file the game writes for itself, never touches the game,
   its memory or its network, and does nothing a player can't: the same footing as HDT, used for years. Luke plays
   at his own judgement.
3. **Edge is proved, Chrome untried** (flipped 2026-12-06 in push 2, coordinator-1206 agreeing: SERVER, where Luke
   plays, has no Chrome, so every drive there ran in Edge). Every browser fact here was read in Chromium's code and
   Chrome's notes; Edge shares the code but can change features, and no Microsoft source was found for its folder
   blocklist, lasting grants or `FileSystemObserver`. Push 2's drives proved LIVE in headless Edge with a test folder;
   LIVE's help text says "Checked in Edge with a test folder; a real logs folder is untried until your first connect."
   Edge may also put a background tab to sleep (its sleeping tabs), which would stop the reader: the installed CARDBOT
   window or Edge's never-sleep list avoids it (a quiet line on LIVE in push 3). Unproven.
4. **The game's log habits are undocumented.** The new folder per launch, the 10 MB cut and the share mode come from
   SERVER's own folders, HDT's code (now readable only through grep.app's cache) and community posts. A game update
   can change any of them; the follower is written to survive a cut file, a new folder and a failed read, and the
   first real-log tests (A2, A5) are on SERVER.
5. **A Battle.net "Scan and Repair" may undo the junction.** No report either way. LIVE says so in words (A7).

## Sources
| Source | Used for | Licence / terms |
|---|---|---|
| HearthSim `hslog` | the Power.log grammar and entity model, ported to TypeScript (a twin repo, `HearthSim/python-hslog`, MIT, same push date, also exists: the builder pins whichever is canonical and names it in the notice) | MIT, notice kept in the ported files |
| HearthSim `python-hearthstone` | enum numbers (tags, zones, play states, classes, formats) | MIT |
| `deckstrings` (npm) | deck codes in and out, sideboards included (last published 2024-04-02: dormant, so vendoring its four small source files is the safer pick) | ISC |
| HearthstoneJSON `api.hearthstonejson.com/v1/latest/enUS/cards.json` | card names, costs, classes, rarities, for every card including tokens and created cards (the opponent's created cards need them; `cards.collectible.json` lacks them). 10,162,881 bytes uncompressed (measured 2026-12-06), so the browser keeps only the fields it uses (id, dbfId, name, cost, class, rarity, set, type, text) in IndexedDB, keyed by build, refreshed weekly | site CC0; the card data is "Copyright (c) Blizzard Entertainment" |
| HearthstoneJSON card renders `art.hearthstonejson.com` | card pictures (4a: the full card and the thin card strip) | Blizzard's art, under the named exception below |
| HearthSim `hsreplay-test-data` | recorded Power.logs for offline checks | CC0-1.0 |
| HDT, HSTracker | nothing (their READMEs say what a tracker shows) | no licence; code not public |

## The art rule (4a)
Luke chose "Yes, as a named exception, loaded from HearthstoneJSON" (2026-12-06, "4a"). The builder writes it into
`.claude/rules/art.md` (and the one-line mention in core.md's Asset Rules) in push 1, in the same commit as the first
card picture, in the same wording as LEAGUEBOT's Riot exception. `art.md` numbers its outside-art exceptions up to a
fifth (Riot is the fourth, the extension's text icon the fifth; its other entries, such as Riot's stat icons, the app
icon, the TV and the pixel marks, are "And ..." lines or bullets of their own), so this is the sixth. The builder
reads art.md fresh at push 1 and takes the next number if another has landed since:

> A sixth (2026-12-06, SPEC-cardbot.md, answer 4a: "1c 2a 3a 4a 5a 6abcd 7a 8a 9a for cardbot"): CARDBOT shows
> Blizzard's own Hearthstone card pictures (the full card and the thin card strip), loaded straight from
> HearthstoneJSON's art server (`art.hearthstonejson.com`) and never copied into `assets/`, with Blizzard's notice under
> the window. Nothing else of Blizzard's: no class portraits, hero art, board art or logos.

The notice is copied word for word from Blizzard's legal page at build time. Class names stay words (no class icons
drawn or fetched). A card whose picture doesn't load shows its line (cost, name, count in the rarity's colour token):
nothing is drawn in its place. The pictures are plain `<img>` tags only, never drawn into a canvas or fetched by
script: `art.hearthstonejson.com` answers 200 `image/png` with no cross-origin header (coordinator's read, 2026-12-06),
which is fine for an image tag and would fail for the other two. The live site sends no Permissions-Policy, CSP or
cross-origin-isolation header (coordinator's read of debaser.site's real response, 2026-12-06), so nothing blocks the
folder picker, the float or the pictures; a header added there later must not switch them off, and the builder
re-reads the live headers in push 2.

## Data stored (8a, an OK in principle; nothing until Luke's typed OK at build time, after `npm run db:backup` and the dry run)
Every signed-in member uses CARDBOT with their own private decks and matches (3a). Signed out: LIVE works (it reads
the log; nothing is saved) and DECKS reads a pasted code; saving a deck or a match says "sign in to save". There is
no "keep it in this browser only" mode (B2: Luke chose the database, 8a; the mock repository is for checks and local
dev, as on every other feature).
- **`card_decks`**: one row per saved deck: owner, game (`hearthstone`), name, deck code, class, format, added,
  changed, put away. RLS: owner only.
- **`card_matches`**: one row per finished match: owner, game, deck (may be empty), start time, length, your class,
  opponent's class, first or coin, result (win, loss, draw, conceded), **mode and format** (both from the log's
  `GameState.DebugPrintGame` lines, `GameType` and `FormatType`, stored as the enum names: check A7), turns, and
  `card_log`: your draws and plays and every card of the opponent's you saw, each with its turn and how (see "The
  opponent's cards"); a match key from the log folder and
  the game's start, unique per owner, so a match is never saved twice. RLS: owner only.
- Written as one re-runnable migration (`if not exists`, policies dropped and recreated by name).
- **Stays in the browser:** the folder handle, the log, opponents' names, your account numbers in the log, a match in
  progress, the card data cache.
- **The folder handle keeps through a sign-out (B1, the coordinator's default).** It lives in its own IndexedDB store
  keyed by account, the way `app/lib/seeing/extension-store.ts` keeps its picked folder, not in KEPT, so `forgetKept`
  doesn't drop it and Luke never picks the folder again after signing out and in. Another account on the same browser
  sees no handle and presses [ CONNECT LOGS FOLDER ] itself. The card data cache (Blizzard's public card facts, no
  personal data) may follow KEPT and clear on sign-out.
- Mock and Supabase versions: `mock-cardbot-repository.ts`, `supabase-cardbot-repository.ts`,
  `NEXT_PUBLIC_CARDBOT_DATA_SOURCE` (unset: follows the profiles switch, as LEAGUEBOT does).
- Names say "card" with a `game` column so a later card game reuses both tables (7a: none planned, kept open).

## The setup step (2a, 9a: SERVER only)
2a is the go-ahead to **write** the setup file in the repo, `scripts/setup/RUN-ME-hearthstone-logs.cmd`, never to place
or run it: it is shown to Luke first, and only then copied to `C:\DEBASER-SETUP\RUN-ME-hearthstone-logs.cmd` on SERVER
(9a), where he double-clicks it himself. What it does:
Every path in it is built from Windows' own variables (`%USERPROFILE%`, `%LOCALAPPDATA%`) and the install folder it
finds, never `C:\Users\lukek` typed in (check A8), so the same file works for any Windows account.
1. Refuses while Hearthstone is running ("close Hearthstone first").
2. Writes `%LOCALAPPDATA%\Blizzard\Hearthstone\log.config` with a `[Power]` section: `LogLevel=1`, `FilePrinting=true`,
   `ConsolePrinting=true`, `ScreenPrinting=false`, **`Verbose=true` from the start** (check A3: HDT's own code requires
   `LogLevel=1`, `FilePrinting=True` and `Verbose=True` for Power and its test asserts the Verbose line; the fireplace
   wiki the scout first used is from May 2018, before the per-launch folders, so it is not relied on). If the file
   exists, it adds or completes `[Power]` and never touches other sections (an HDT install's Achievements, Arena,
   LoadingScreen sections stay). **A non-default game client** started with `-uid <product>` (SERVER's install has a
   `Hearthstone Beta Launcher.exe`) reads `%LOCALAPPDATA%\Blizzard\Hearthstone\<uid>\log.config` instead: the setup
   writes the same `[Power]` section into every such sub-folder it finds and prints which ones.
2b. Writes `client.config` in the game's install folder with `[Log]` / `FileSizeLimit.Int=-1` (check A3): it **reads**
   the file if one is there, **adds or replaces only the `FileSizeLimit.Int` line under `[Log]`** (adding `[Log]` if
   missing), and **writes the rest back unchanged**. The script prints "client.config: kept N other lines" so Luke
   can see nothing was lost. Without it the game cuts each log at about 10 MB a session (around the third match: HDT
   writes the same line; AutoHS README, MIT; a Lutris forum post; no Blizzard source). SERVER has no `client.config`
   today. Note for later: HDT, if ever installed, overwrites the whole of `client.config` each time it starts (with the
   same line, so nothing CARDBOT needs is lost). It shares step 3's one administrator OK (both are in Program Files).
3. Makes the real folder `%USERPROFILE%\Hearthstone-Logs` (a plain sub-folder of the home folder, no leading dot, not
   a drive root: the only kinds Chrome lets a page pick), moves any existing log folders into it, and turns the
   install folder's `Logs` into a junction to it (Windows asks once for an administrator OK). Run again, it sees the
   junction already there and changes nothing.
4. Prints the folder to pick in CARDBOT.
If a Battle.net repair or update puts a plain `Logs` folder back, nothing new reaches the picked folder, and LIVE says
so in words (check A7, the LIVE states below).

**Other members (3a; D2, the scout's proposal, matching the coordinator's lean).** The setup file is placed only on
SERVER (9a) and **the site never hands out a `.cmd`** (a download that asks for administrator rights is exactly what a
member should never run from a website, and the house would then own its support on unknown machines). For everyone
else DECKS, HISTORY and STATS work as for Luke, and LIVE, before a folder is connected, shows the one-time setup as
numbered text steps they can follow by hand (close the game; add the four `[Power]` lines and the `client.config`
line; make the folder and the junction with `mklink /J`, shown as the exact command with their own paths filled from
nothing the site knows: `%USERPROFILE%` and the default install folder, with "if you installed the game elsewhere,
use that folder"). Reason: 3a asks that every member can use it, and the decks and stats are most of the value;
live tracking needs administrator steps on their own machine that only they can choose to take.

## Where it lives and how it looks (1c, 5a)
- A **CARDBOT** key on the top bar (`cardbot` in `app/lib/ui/modules.ts`, `/cardbot`, off until ticked in MODULOS, WIP)
  and a **CARDBOT** key on the dock (`app/lib/ui/dock.ts`, with its words), like LEAGUEBOT (5a). The phone gets
  `/m/cardbot` later (desktop first: at phone width it only must not break; push 6 carries the one look at 390 wide,
  no sideways scroll). **The phone forward (check A8):** `/cardbot` goes into `PHONE_FORWARDS`
  (`app/lib/phone/forward.ts`) and proxy.ts's `matcher` together, in the same commit as `/m/cardbot`, as LEAGUEBOT
  did in step 11c (the parity check holds the two lists equal; `docs/phone.md`). Until `/m/cardbot` exists there is
  nowhere to forward to, so `/cardbot` is not listed, and a computer that lands on an `/m` address is already sent
  back to its desktop page by R1205-28 push 1 (bff25b59, live).
- One CARDBOT window in the house look (docs/design.md: flat sections, tokens only, nothing under 13px, no easing).
  Section tabs across the top: **HEARTHSTONE** (the only one; the row is there so a later game slots in, 7a). Inside HEARTHSTONE: **DECKS**, **LIVE**,
  **HISTORY**, **STATS**.
- **DECKS:** paste a deck code -> the list (cost, name, count, class, format), name it, save; copy the
  code back; pick the deck you're about to play (the default "settled without asking"). If none is picked when a
  match starts, LIVE offers the saved deck of that class whose list best fits the cards seen so far ("Playing
  Big Mage? [ YES ]"); nothing is picked without the press. (Power.log never names the deck you chose: HDT reads that
  from the game's memory, which a website can't and CARDBOT won't.)
- **LIVE: the connection line**, one of these, in words:
  - `CONNECT LOGS FOLDER`: no folder yet (with the setup steps as text for members without the setup file: D2).
  - `RECONNECT`: a folder is kept but the browser wants a press to read it again.
  - `CONNECTED: Hearthstone_2026_12_06_09_12_50, Power.log 2.1 MB, waiting for a match`.
  - **`NO NEW LOGS SINCE 2026-12-01: if you've played since, run RUN-ME-hearthstone-logs again` (check A7)**: shown
    when the newest launch folder in the picked folder is more than a day older than today and the app has been open
    for a while with nothing new. This is what Luke sees if a Battle.net repair or update put a plain `Logs` folder
    back, instead of "waiting for a match" forever. Proof: a check with a test folder whose newest launch folder is
    dated three days back shows the line; one dated today doesn't.
  - "Live tracking needs Chrome or Edge on the computer you play on" (other browsers, phones).
  - `NOT TRACKED: Battlegrounds` (or Mercenaries) during a game LIVE doesn't follow (below).
- **Which games LIVE tracks in v1 (check A7; the scout's proposal):** every one-against-one game of Hearthstone
  proper: ranked and casual in every format (Standard, Wild, Classic, Twist), friendly challenges, practice against
  the computer, Arena and Tavern Brawl. Each is saved with its mode and format, and STATS counts **ranked and casual
  by default** with the others behind a mode filter. **Battlegrounds and Mercenaries are not tracked** (they are
  different games with no deck: the reader sees their `GameType` and stands aside). Reason: the opponent list and
  the saved match work the same in any one-against-one game, so leaving them out saves nothing; mixing practice or
  Brawl games into deck win rates would mislead, so the filter keeps them out of the headline figures.
- **LIVE during a match:** your deck's cards left, each with its copies and the chance it's your next draw (and "by
  your next turn" where it differs), cards drawn struck through (**how the numbers are counted: below, check A4**);
  the opponent's class, their cards in hand and in deck, KNOWN IN
  HAND, and every card of theirs played or revealed, in order, with the turn and how (the section "The opponent's
  cards" below); turn number; first or coin. Both ways of watching (1c): `/cardbot` opens as a normal window Luke sizes
  beside the game (the next section), and **[ FLOAT ]** opens the same list in a small on-top window
  (Picture-in-Picture for pages; one press each time the app opens). If the float doesn't show over the game in
  fullscreen, the float's first line says so and suggests the game's windowed mode.
- **Cards left and the odds (check A4): counted from what the log moves, not "deck list minus drawn".** The number
  of cards left is the number of your entities in ZONE DECK right now, as the log reports it, always. Which cards
  they are: the deck list, minus each starting card the log shows leaving the deck (drawn, tutored, burned,
  discarded from the deck, stolen, removed), plus each card the log puts into your deck after the start (shuffled
  in, created into the deck) with its name where the log gives it. A card's chance is its known copies left over the
  real count. When the two disagree (a card left the deck unseen, or something unnamed was shuffled in), LIVE shows
  the gap as its own line, `2 unknown cards in your deck`, and the odds are worked over the real count, so they are
  never quietly wrong. Proof, red first, one check per case on a fixture or a hand-made log: a plain draw; a tutor
  (a card pulled to hand outside the draw step); a card shuffled in by name; one shuffled in unnamed; a created card
  put into the deck; a card removed from the deck; a burned card; a card the opponent steals from your deck. Each
  check asserts both the count and one card's chance.

## Opening CARDBOT as a window (D1, the scout's proposal)
The installed app always opens at the start address, fullscreen (R1202-10, Luke's choice); that stays. CARDBOT
reaches a normal window two ways, both the browser's own:
1. **The CARDBOT key on the top bar or dock, pressed inside the installed app, opens CARDBOT in its own window**
   (`window.open('/cardbot', 'cardbot', ...)` with a size beside a game, about 480 x 900). An address inside the
   app's scope opened this way becomes a second app window in Chrome. The name means a second press brings the same
   window forward instead of opening another. `installed-fullscreen.ts` gets one condition, like the `/m` pages, so
   that window is never made fullscreen. In a normal browser tab the key stays a plain link.
2. **A shortcut in the app's own menu:** the manifest (`app/manifest.ts`) gains `shortcuts: [{ name: 'CARDBOT',
   url: '/cardbot' }]`, so a right-click on the app's taskbar or Start-menu icon offers **CARDBOT**, which opens
   straight into the CARDBOT window without the fullscreen site first.
What Luke presses: the CARDBOT key once (or right-click the app icon, CARDBOT), then drags the window beside the
game or onto the second screen; Chrome remembers its size and place. Reason: no second install, no change to his
fullscreen choice for the rest of the site, and both are standard parts of an installed app. Unproven until push 2:
that the opened window is an app window and not a tab in Chrome on SERVER (the builder proves both ways in push 2; if
`window.open` gives a tab, the key falls back to telling him to use the icon's CARDBOT shortcut). The manifest
shortcut appears once Chrome next refreshes the installed app's manifest, on its own schedule (a reinstall forces it);
the builder says which happened.
- Card pictures (4a): the thin card strip in DECKS and LIVE lists, the full card on hover.
- **HISTORY:** finished matches, newest first: date, deck, your class against theirs, first/coin, result, turns, length;
  one opens to its draws and plays by turn.
- **STATS (6abcd, all four):** (a) each deck's wins, losses and win rate, last 20 against all; (b) each deck against
  each opposing class; (c) going first against having the coin; (d) best and worst cards: win rate in games where a
  card was drawn or played, against games where it wasn't. Every figure shows its sample ("12 games"); a deck with
  fewer than 50 games shows (d) greyed with "needs 50 games, has 12" instead of numbers that mean nothing.
- Professional means what LEAGUEBOT's SPEC says: aligned columns, tabular numbers, units and sample sizes ("last 20
  ranked games"), win/loss in the success/danger tokens, empty and error states written out.

## The opponent's cards: every card played or revealed (Luke, 2026-12-06 ~10:12Z)
> "make sure that similar to hearthstone deck tracker, it tracks every card the opponent plays or reveals,"

LIVE's opponent list holds **every card of the opponent's whose identity the log gives**, each with its turn and **how**
it became known; not only cards played from hand. How the log gives it (facts from `hslog/parser.py` and
`python-hearthstone/hearthstone/enums.py`, MIT, read 2026-12-06): the opponent's hidden cards are entities with a
number and no card name (`FULL_ENTITY - Creating ID=n CardID=` empty). A name arrives with `SHOW_ENTITY - Updating
Entity=... CardID=X`; `HIDE_ENTITY ... tag=ZONE value=...` hides it again (`parser.py` 395-504). Every move is a
`TAG_CHANGE ... tag=ZONE` (Zone: PLAY 1, DECK 2, HAND 3, GRAVEYARD 4, REMOVEDFROMGAME 5, SETASIDE 6, SECRET 7) inside a
block that says why (BlockType: ATTACK 1, JOUST 2, POWER 3, TRIGGER 5, DEATHS 6, PLAY 7, FATIGUE 8, RITUAL 9,
REVEAL_CARD 10). **The reader remembers each entity number's card name for the whole match**, so a card hidden again
(back to hand, shuffled into the deck) stays known. Each kind, what CARDBOT shows, and its proof:

1. **Played from hand** (minions, spells, weapons, heroes, locations): a `PLAY` block on the entity, `SHOW_ENTITY`, ZONE
   HAND -> PLAY (spells -> GRAVEYARD). Shown: `T5 PLAYED Fireball`. **Given by the log.** Proof: the opponent's plays
   in `hslog-tests/176014_opponent_sideboard.power.log` and `friendly_player_id_is_1.power.log` against a hand list.
2. **Secrets**: played into ZONE SECRET with no name but with its `CLASS` and `SECRET` (219) tags: shown `T4 SECRET
   (Mage, unknown)`; named when a `TRIGGER` block's `SHOW_ENTITY` reveals it (SECRET -> GRAVEYARD) or when it is
   destroyed: the line becomes `T4 SECRET Counterspell (triggered T6)`. Quests, sigils and objectives (QUEST 462,
   SIGIL 1749, OBJECTIVE 2311) are shown named when played. **Given.** Which secrets of that class it could be is left
   out (that needs a secret list per set and rules per trigger: a later push if Luke asks). Proof: `data/secrets.log`,
   `data/double_secret.log`, `data/effigy.log`.
3. **Revealed without being played**: a `SHOW_ENTITY` with no `PLAY` block, classified by the move and the block:
   jousts and "reveal a card" (`JOUST` 2, `REVEAL_CARD` 10 blocks; the card goes back hidden): `REVEALED (joust),
   in deck`; HAND -> GRAVEYARD: `DISCARDED`; DECK -> GRAVEYARD in a draw with a full hand: `BURNED`; other DECK ->
   GRAVEYARD or REMOVEDFROMGAME: `MILLED / DESTROYED FROM DECK`; DECK -> PLAY: `PULLED FROM DECK`. **Given**, as far as
   the server reveals the card to both players (it does for these, since both clients show them). Proof: joust in
   `data/mulligans-10357.log` (contains `JOUST`); for discard, burn, mill and pull no fixture is named yet: the
   builder searches the CC0 set for those zone moves, and failing that uses Luke's own logs (kept outside the repo).
4. **Known in the opponent's hand**: a card whose name we know entering HAND: bounced back (PLAY -> HAND, the entity
   number remembered even after `HIDE_ENTITY`), given by an effect both players see (a `FULL_ENTITY` in their hand
   with a `CardID`), or copied from you. Shown in a **KNOWN IN HAND** block above the list until played, then it
   moves into the list as `PLAYED (was known)`. **Given**, but how often the server names a card created in the
   opponent's hand varies by effect: unproven per effect. Proof: a bounce or a given card from the CC0 set, found by
   the builder (`data/created_by.log` is the first place to look).
5. **Created cards** (not from the starting deck: discovered, generated, tokens): any entity of theirs made after the
   game's opening batch, with `CREATOR` (313), `DISPLAYED_CREATOR` (385) or `CREATOR_DBID` (1284) naming its source.
   Shown with a mark and the source where the log names it: `T6 PLAYED Fireball (created by Cinderstorm Mage)`; when
   the log names no source: `(created)`. **Never counted against the starting deck.** **Given** (the tags exist; which
   effects fill them is per card). Proof: `data/created_by.log`, `data/chromaggus-12574.log`,
   `hslog-tests/25770_inferrable_player.power.log` and `data/double_secret.log` (both carry `DISPLAYED_CREATOR`).
6. **Cards taken from YOUR deck or hand**: a `TAG_CHANGE ... tag=CONTROLLER` moving one of your entities to them
   (stolen), or a new entity of theirs whose `CREATOR` is their card and whose name is one of yours (copied).
   Shown: `T7 TOOK your Sylvanas` / `T3 COPIED your Frostbolt (Thoughtsteal)`. Your own deck view drops a stolen card
   from "cards left". **Given** for stolen (CONTROLLER, tag 50); for copies, `COPIED_FROM_ENTITY_ID` (1565) would link
   to your card where the log sends it: **unconfirmed**, so a copy is shown as created, named, without the link if the
   tag isn't there. Proof: a CONTROLLER change in the CC0 set (`data/mirror_entity.log` for a copy of your minion).
7. **Hero power and deathrattle tokens** (made straight onto the board, never in deck or hand): **proposal: kept out of
   the main list, in one folded line under it**, `+ 9 summoned (Silver Hand Recruit x4, ...)`, that opens. Reason:
   they say nothing about the deck and would bury the cards that do; they still go into the saved match. Coordinator
   or Luke may reverse this (it's a display choice, no rework).

**The counts:** the opponent's **cards in hand** and **cards in deck** are the number of their entities in ZONE HAND
and ZONE DECK at that moment (always right, names or not). Also **starting-deck cards still unseen**: the starting
deck's size (their entities in DECK at the opening batch: 30, or 40 for a 40-card deck) minus starting-deck cards seen
leaving it.

**The GameState-only filter gives way, not the tracking.** Every kind above arrives in `GameState.DebugPrintPower()`
lines (`SHOW_ENTITY`, `HIDE_ENTITY`, `FULL_ENTITY`, `TAG_CHANGE`, blocks): none needs `PowerTaskList` lines. If a
fixture or Luke's log shows a kind only in `PowerTaskList`, the filter is widened for it.
**Detail lines:** the reader needs the indented `tag=... value=...` lines printed under `FULL_ENTITY` and
`SHOW_ENTITY` (CREATOR, CLASS, SECRET, CONTROLLER). HDT's code requires `Verbose=True` for Power (check A3), so the
setup writes it from the start; the builder confirms on Luke's first log that the detail lines are there.

**Saved with the match:** yes, the whole list. `card_matches` gets one column, **`card_log`**, holding both sides'
entries in order: side (you / opponent), card, turn, how (played, secret, revealed, discarded, burned, milled,
pulled, known in hand, created + by what, taken, copied, summoned). That is the "cards drawn and played with their
turn" of 8a, widened to both sides and to how; the plain-English description at Luke's typed OK says so ("both your
cards and every card of your opponent's you saw").

**Proof, red first:** a `Temp/check-cardbot-opponent.cjs` per kind, each written and watched failing (the reader not
yet built, or the kind switched off) before it is trusted, then passing on the named fixture with a hand-written
expected list. The old fixtures (2016-2017, builds 10357 and 12574) use the older `ACTION_START` line shape that hslog
also reads; each kind is proved on at least one modern log (`hslog-tests/176014_*`, `186852_*`) or on Luke's own
before push 3 ends.

**Where every known answer comes from (check A5).** No fixture's answer is trusted on the builder's say-so. Each
fixture gets a small `<name>.answer.json` beside it holding the expected result and, for each entry, **the source**:
`hand-checked` (by which session, on which date, from which log line numbers, read how: e.g. "the `PLAY` block at
line 4120, `SHOW_ENTITY` CardID at 4123"), or `hslog test` (the expectation copied from hslog's own
`tests/test_logs.py` or an hsreplay-test-data `.xml` replay of the same game, with the file and line). An answer with
no source fails the check. Two runs are added that no CC0 file can give:
1. **One fixture cut from Luke's own current-client log**, before push 3 is proved: one whole match, hand-checked
   card by card for both sides as above. The raw log stays outside the repo (`I:\DEBASER\cardbot-fixtures\`, it holds
   BattleTags and account numbers); the committed copy has those replaced with fixed stand-ins, and its answer file
   says so.
2. **One run on the real junction folder on SERVER** during push 3: the reader in Chrome on the picked
   `%USERPROFILE%\Hearthstone-Logs`, through a real match, compared with the same log replayed afterwards. The
   private test folder and a real Windows folder behind a junction can wake `FileSystemObserver` differently; this
   run is what shows they don't matter.

## Pushes (each through the house loop on its own; the next starts without asking again)
| # | What Luke sees | Proof |
|---|---|---|
| 0 | Setup: the builder writes `scripts/setup/RUN-ME-hearthstone-logs.cmd` and shows it to Luke; once he OKs it, it goes to `C:\DEBASER-SETUP` on SERVER and he double-clicks it; after his next game a `Power.log` sits in the folder to pick | the script's merge steps checked against copies of log.config and client.config in a temp folder (never the real ones); Luke plays one game; the builder lists the folder (no browser) |
| 1 | CARDBOT keys on the top bar and dock, HEARTHSTONE tab, DECKS working (paste, see with card strips, name, save, copy back); the sixth art exception written into art.md | checks: known deck codes both ways incl. a sideboard code; the list render; local dev with mock data; capture + audit |
| 2 | LIVE's connection line in all its states (incl. NO NEW LOGS SINCE); [ CONNECT LOGS FOLDER ]; back by itself on reopen and after a sign-out and in (B1); the CARDBOT key and the icon shortcut open `/cardbot` as its own window (D1) | checks on the follower against a test folder in the browser's private file system (new launch folder, replaced file, a log cut at 10 MB and restarted, a stretch of NUL bytes, half-written line, game started after the app, **a read that fails twice then succeeds: the tick retries and no error shows (A2)**); **a replay with the CARDBOT window covered by another window, then minimised, for 15 minutes still ends in exactly one finished match (A1)**; **first real-log test (A2): on SERVER, during a running match, the follower reads Power.log while the game writes it, and the builder notes the read results (works / fails how)**; the live site's headers re-read; Luke: one connect, one reopen, in Chrome (Edge if he wants: "untried" until then); the builder notes how the app was installed and the site's file-access setting (a "prompt" after reopening can be an earlier "Don't allow", not a bug) |
| 3 | LIVE during a match: cards left with odds counted from zone moves (A4), every opponent card played or revealed with how (kinds 1-7), their hand and deck counts, first/coin, turn, mode and format; [ FLOAT ] | pure checks replaying CC0 logs against answer files that name their source (A5); the per-kind opponent checks and the odds cases red first; **the fixture cut from Luke's own log, hand-checked (A5)**; a drive replaying a log into the test folder at speed (the picker stubbed with the private folder as `scripts/drive-see.cjs` does at line 2034); **the run on the real junction folder on SERVER (A5)**; Luke: one real match, the float over the game in his display mode |
| 4 | A finished match appears in HISTORY by itself | after the typed database OK: mock checks (saved once; a re-read log saves nothing new); one short live RLS check with the kept test accounts |
| 5 | STATS: all four (per deck, per opposing class, first against coin, best and worst cards with the 50-game floor) | checks on each figure from fixture matches (hand-counted answers); capture + audit |
| 6 | Polish: all tabs side by side, accessibility audit, code-reviewer pass, WIP off | the house audit; one look at 390 wide (no sideways scroll) |

## The counted games (built 2 January 2027, after the six pushes)
CARDBOT's own matches say something only after fifty games with a deck. Firestone's public counts (about four million Standard games a
patch) say it at once, and LIVE now shows two things from them, each with whose games they are, the patch and the day beside it:
- **KEEP OR THROW**, while you choose your opening hand: each card offered with KEEP, THROW, EITHER WAY or NOT KNOWN, how many games in a hundred
  more or fewer this deck won with it in the starting hand than with its usual starting card, and how often others kept it. Against the
  opponent's class, and going first or with the coin. It needs the deck picked in DECKS; your list is read as the known deck it is most like, or
  nothing is said. Gone the moment your choice goes in.
- **PROBABLY <deck>**, a line above the lists and, with its cards, in the opponent's part, from the first card of their own deck seen: the known deck that fits, its chance, a second one from
  10 %, and five cards likely in their deck that have not been seen. "No known deck" is one of the answers. Always said to be a guess.
- **Measured** on a rank left out of the figures (`scripts/cardbot-counts.mjs --prove`, 2 January 2027): KEEP pointed the right way in 89 to 95 % of
  cases against a given class, THROW in 82 to 91 %; a whole list was named rightly in 92 to 94 % of games; their deck in 69 to 76 % by turn 2 and 80 to
  86 % by turn 4 (their class's most played deck alone: 41 to 53 %); "80 % or more" was right 95 to 98 % of the time; of the five cards named, 96 to 98 %
  were in the deck. (Their deck was tested on real lists played by a simple rule, not on recorded games.)
- **What it can't say:** why. A dear card kept only in good hands looks better than it is. Firestone's players win more than half their games, so
  figures are compared with the deck, never with 50 %. Standard, Wild and Twist only.
- **Where it comes from:** the morning gathering on SERVER, then `scripts/cardbot-counts.mjs` writes one file a format; `/api/cardbot/counts` hands the
  whole file over, the same for everybody. Which deck and cards you have is worked out in your browser and never asked about. Firestone states
  no licence: its name stands beside every figure. No real count is in the repo (the sample is made up).
- Code: `app/lib/cardbot/counts/` (`table.ts` pure, run by the script, the check and the page alike). Proof: `Temp/check-cardbot-counts.cjs`,
  `scripts/drive-cardbot-counts.cjs`.

## Code (for the building session)
- `app/lib/cardbot/hearthstone/`: `log-lines.ts` (bytes -> whole lines, streaming decoder, carry-over),
  `power-parser.ts` (only `GameState.` lines after the first `CREATE_GAME`; hslog's regexes, MIT notice),
  `game-state.ts` (entities, tags, players), `events.ts` (match start/end, classes, friendly side, coin, draws, plays,
  reveals, turns, result), `odds.ts`, `match-record.ts`, `enums.ts` (numbers from python-hearthstone, MIT),
  `deck.ts` (wraps `deckstrings`), `cards.ts` (HearthstoneJSON's full `cards.json`, about 10 MB raw, trimmed to the
  fields used and cached in IndexedDB by build and ETag) - all pure except `cards.ts`, and all tested with no browser.
  A check covers a token and an unknown card id (a card newer than the cached data shows its id and refetches once).
- **Already in the repo, reused (check A6):** `app/lib/seeing/extension-store.ts` already calls `showDirectoryPicker`
  (lines 68, 109, 133), keeps the picked folder handle in its own IndexedDB store and checks `queryPermission`: `folder.ts`
  copies that pattern (and its store-per-purpose shape gives B1). `app/lib/animate/storage.ts` and its
  `save.worker.ts` already use the origin-private file system. `scripts/drive-see.cjs` line 2034 already stubs the
  picker with an origin-private folder in a browser drive: push 2 and 3's drives copy it. Workers are built the
  house way: the `new Worker(new URL('./x.worker.ts', import.meta.url))` line lives in a client boot file (as in
  `app/BackdropThreads.tsx:8` and `app/animate/AnimateBoot.tsx:7-9`), and a small registry
  (`app/lib/animate/workers.ts`, `app/lib/backdrops/threads.ts`) keeps `import.meta` out of what the Node-run checks
  compile.
- `folder.ts` (picker, handle in its own IndexedDB store keyed by account (B1), permission), `follower.ts` (newest
  `Hearthstone_*` folder, byte offset, observer as wake-up, poll 1 s in a match / 5 s otherwise; **never paused while
  the window is open (check A1):** a covered or minimised window counts as hidden and Chrome slows its timers, so the
  reader lives in the worker, the observer wakes it, and when it is woken late it reads everything from the saved
  offset in one go: a match is never lost, only late; **each tick takes a fresh `getFile()` and slices it at once
  (check A2):** Chrome refuses a read from a file snapshot that changed after it was taken, which the game's constant
  writing causes, so a failed read is retried up to 3 times (about 100, 300, 900 ms apart) on a new snapshot, and a
  tick that still fails is normal: the next tick tries again, and no error ever shows on screen for it. Only a folder
  that can't be read at all (permission gone, folder missing) changes the connection line),
  `reader.worker.ts` (runs follower + parser off the main thread; posts snapshots), its boot file and registry entry.
  Permission presses stay on the main thread.
- `app/lib/cardbot/{mock,supabase}-cardbot-repository.ts`, `app/cardbot/page.tsx`, `app/components/CardBot*.tsx`,
  the module and dock keys, the CARDBOT window opener and manifest shortcut (D1), and one condition in
  `app/lib/ui/installed-fullscreen.ts` leaving `/cardbot` a window.
- New dependency: `deckstrings` 3.1.2 (ISC, small, no dependencies), preferably as a vendored copy of its four source
  files with its LICENSE and a `README-DEBASER.md` (the package is dormant since 2024-04-02). Nothing else.
- Card text from HearthstoneJSON is rendered as plain text, never HTML (card texts carry markup).
- Fixtures: 3-5 small CC0 logs from `hsreplay-test-data/hslog-tests/` in `app/lib/cardbot/fixtures/` with the CC0
  notice. Luke's own logs (they hold his and opponents' BattleTags) stay outside the repo.

## Proofs
- Local, mock data: `Temp/check-cardbot-*.cjs` for the codec, line splitting (split lines, split UTF-8 characters),
  the parser and events against each fixture's sourced answer file (A5), the odds per case (A4), the follower against
  the private file system (incl. the failed-read retry, A2), the LIVE states (incl. NO NEW LOGS SINCE, A7), mode and
  format read from `DebugPrintGame` (A7), the repository (saved once). Each watched failing before it is trusted.
- On SERVER, by the builder, no live site involved: the read during a running match (A2), the run on the real junction
  folder (A5), the covered-window replay (A1).
- Local dev server, mock data, desktop width, every theme, dark first; capture + audit.
- Live: `npm run deploy-status`, `npm run read` on `/cardbot`; the tables' RLS gets one short live check after the
  migration.
- Only Luke can prove: the folder pick on his machine, the lasting grant, a real match, the float over the game.

## Settled by default or proposal (Luke may reverse any; none reopens his nine answers)
- B1 (coordinator): the folder handle keeps through a sign-out, in its own store per account.
- B2 (coordinator): no browser-only mode; signed out, LIVE works and saving asks for a sign-in.
- D1 (scout): CARDBOT's window comes from the CARDBOT key inside the installed app and a CARDBOT shortcut on the app
  icon; the rest of the site keeps opening fullscreen.
- D2 (scout, the coordinator's lean): other members get DECKS, HISTORY, STATS, and the setup as text steps; the site
  hands out no `.cmd`.
- A7 (scout): LIVE tracks every one-against-one game, not Battlegrounds or Mercenaries; STATS counts ranked and casual
  by default.
- Kind 7 tokens folded under the opponent list; the deck guess offered, never picked without a press.
No question for Luke is needed before building. If the coordinator wants one, the one worth asking is D1 (how he opens
CARDBOT's window), since it touches his R1202-10 fullscreen choice; the proposal leaves that choice as it is.

## Out of scope
An overlay drawn on the game; Battlegrounds, Mercenaries, Arena drafting help, Tavern Brawl specifics (the reader
ignores games it doesn't understand); the opponent's deck guessed from a meta list; uploading to HSReplay or any
outside service; any ranking of players; other card games (none planned, 7a: a later one is scouted first); the phone until the
phone pass.
