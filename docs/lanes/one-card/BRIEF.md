# ONE CARD: FOR YOU's picks and BROWSER's finds drawn as MEDIA's own card (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). MEDIA shows videos, songs, books and pages as one uniform card: a 16:9 picture, a title of two lines at most, one line of facts, the keys behind three dots. Luke, the owner, doesn't write code, has poor eyesight and judges by looking.
**His words:** "i like the uniformity as a rule where possible for media presentation for ease of clicking and mouse movement" (2026-12-16). The same day, asked how FOR YOU, rooms and Tag Station should show their picks, he chose the full uniform card; asked whether BROWSER's tray of finds should become the card MEDIA uses: "Same card (Recommended)" (`docs/decisions.md`, 2026-12-16, BROWSER: "Not built yet"). Tag Station and the profile's book have it since 2026-12-22 (`dce6bd9d`, SAME CARD): that is your pattern.
House rules: `AGENTS.md`, `.claude/rules/core.md`, `.claude/rules/media.md`, `.claude/rules/browser.md`, `docs/design.md`.

# What he will see
- **DISCOVER, FOR YOU at the top:** the lanes MEDIA, FROM YOUR YOUTUBE, FROM YOUR BROWSING, LIVE NOW and BOOKS stop being small rows with a thumbnail and a key-shaped title, and become the cards he knows, each with its line saying why it was picked.
- **BROWSER, the MEDIA tray:** the finds on a page become a strip of the same cards, all one size, instead of one big find and six small rows.

# What is there (checked on `main`, 2026-12-22)
- `WebRow` (`app/components/media-card/MediaCard.tsx`) takes a `host`: `CardHost` in `card-parts.tsx` (its main key, a second key, what is behind the dots, one quiet `note`). `TagStationParts.tsx`, about line 217, shows it in use. A host's card draws no player and none of MEDIA's own keys.
- `CardHost.second` can only be a link (`href`). The tray needs a press there, and an answer (`QUEUED`, a fault).
- FOR YOU's rows: `ForYou.tsx` (MEDIA about line 320, LIVE NOW 345, BOOKS 409), `ForYouYouTube.tsx`, `BrowsedLane.tsx`. Under each stands `PickFoot` (`ForYouParts.tsx`): the why-line and the one feedback key.
- The tray: `app/components/seeing/SeeingTray.tsx` (`TrayRow`, `TrayPicture`), 320 pixels wide. A find it can't send (`rung === 5`) says its reason instead of keys.

# What to build, in two steps (the first can ship alone)
**Step 1, FOR YOU.** The five lanes above in cards.
1. The main key does exactly what the row's title does today: GO TO on the map; WATCH in your room for a live; the book's page; open in BROWSER for a browsed thing. The second key is today's second one (a browsed thing's PLAY or QUEUE, by the remembered place), or none.
2. The why-line is the card's `note`. The feedback key keeps all it has today (NOT FOR ME, SHOW LESS FROM THIS CHANNEL, MORE LIKE THIS, WHY THIS) and stays one press away: behind the dots is right if nothing is lost. The browsed lane still gives no maker, so no SHOW LESS FROM THIS CHANNEL.
3. Four picks first and MORE for four more, as now. Cards of a lane are one height; a lane is as many across as fit (2 at least on a wide screen).
4. SONGS stays a list of rows (the music bar's own look), and the board, rooms, letters, lore and people (`ForYouCommunity.tsx`) stay as they are.

**Step 2, the tray.**
5. Every find is the card, one size, in the order the tray keeps. The first six, then MORE.
6. PLAY and QUEUE both stay one press away; a press on the picture does what the line at the top says, and pressing either key changes that line, as now. The answer is said on the card.
7. A find that can't be sent is the same card with its reason and no dead key.
8. A find can be dragged to the player bars as a MEDIA card can, where what it is allows (`BarDrop.tsx`, `useBarDrag`). If a find has no address the bar can take, say so in the report rather than force it.

**Not:** the UP NEXT cards, the room's search results, RELATED, the QUEUE window's rows, SHELVES, the phone's screens (`app/components/phone/`), any picture lookup, any new store. No card look of your own: if the card can't show something, add a field to `CardHost`.

# Files
Yours: `ForYou.tsx`, `ForYouParts.tsx`, `ForYouYouTube.tsx`, `BrowsedLane.tsx`, `seeing/SeeingTray.tsx`, in `media-card/`: `MediaCard.tsx`, `card-parts.tsx`, `card-sections.tsx` (the host's parts only), and your checks and drives.
Not yours: `WebStream.tsx`, `WatchLaterShelf.tsx`, `MediaThumb.tsx`, `use-card-picture`, the bars (another account's lanes work there), `app/globals.css` and `app/lib/ui/themes.ts` (`claude/theme-observatory`), `SeeingMachine.tsx`. If you need one, stop and say why.

# Traps
- MEDIA, Tag Station and the profile use the same card: any change there must leave them as they are, to the letter. `scripts/drive-same-card.cjs` holds two of them.
- `useMediaRow` keeps the reader's MEDIA view: pass `view="grid"`, as Tag Station does. It hides Shorts except for a host.
- What a page or a person's browsing holds is private to that person: nothing of it in an address, a log or a request that isn't made today.
- `check-seeing-render.cjs` (about line 125) and `check-tag-station-render.cjs` read today's markup, and `drive-see.cjs` steps through the tray (about lines 1145 and 1465) and finds the browsed lane by `data-for-you-lane`. Keep the `data-` names; restate a claim only where the look really changed, as strictly as before.

# Proof
- A new `scripts/drive-one-card.cjs` on mock data, each claim seen red first with a planted fault: every pick in the five lanes is the uniform card; the title and the picture do today's press; the why-line shows; NOT FOR ME takes the pick away; by keyboard, Tab reaches title and dots and Esc shuts them; keys are 44 px; the tray's six, MORE, PLAY, QUEUE, the remembered place, a find that can't be sent; no sideways scroll at 1440, 1000 and in the 320 px tray; one look at 390. Plants: a card with a dead key; the second key pressing the wrong place; a feedback line lost.
- `drive-same-card`, `drive-for-you-cold`, `drive-see` (its tray and lane parts), the checks `npm run checks:changed` names, typecheck, lint, tokens, build. One check: `npm run checks -- --names x.cjs`; without `--names` the whole suite runs. GitHub's computers: `node scripts/fleet.cjs NAME -- "command"`, a browser drive with `--os windows` and `node Temp/run-mock-drive.cjs scripts/drive-x.cjs`.
- `ui-ux-auditor` over both, and a fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.

# To Luke first
This changes looks he knows. Put before and after in `docs/lanes/one-card/` (FOR YOU and the tray, in the default theme and SIGNAL, 1440 wide, large enough to read), look at them yourself, and say in your report that they wait for his yes. Nothing ships before it.

# Done
Two commits at least, one a step. Branch `claude/one-card`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database, draw no artwork. Red twice for the same reason: stop and say so. If step 2 is too much for one session, finish step 1 whole and say so. A line in `docs/STATE.md`.
The last commit's subject says **ONE CARD READY**. Your last message: the sha; the pictures' paths; what each key does now against before; each check and drive with its result and the plants you saw red; what isn't proved.
