# SPEC: BROWSER HOOKED IN (BROWSER's media made easy, and BROWSER joined to the rest of the site)

Luke, 2026-11-30, typed to the coordinator (board R1130-35):

> "i need the capabilities of the browser to undergo the same adhd friendly prompt i gave before, i also need the
> capability of the browser to be hooked into the rest of the site modularly, for example, for acquiring media and in
> terms of algorithm reccomendation, articles, videos etc from sites can be reccomended, as well as sites themselves
> inside of the media feed, opening only inside debaser, futher to this, media acquisition within the browser should be
> far simpler, for example, the media button is basically hidden and obscured, showing that this feature needs multi
> stage deep work, but yes i need the media button to be re designed and made significantly easier, it works well
> currently by listing the most relevant media first, but it needs to come with thumbnails and hook into the sites own
> media acquisition too, easily adding to a room or queue, maybe even with a button added next to media within a site to
> make it more visible. continue to generate ideas for this in the vein of what im doing."

The earlier prompt it points at (LEAGUEBOT, 2026-11-30): "making the leaguebot UI more friendly and accommodating and
feature full while also refining the data shown and the way it's shown. Make it fun to interact with for someone with
ADHD while not being overwhelming."

Status: **SPEC written 2026-11-30; building stage by stage, one push each.** Scout and reuse card:
`I:\DEBASER\sessions\scouts\R1130-35.md`. How BROWSER is built: `docs/seeing-machine.md`; its own SPEC:
`SPEC-seeing-machine.md`; its rules: `.claude/rules/browser.md`.

Words used here: the **tray** is the MEDIA list BROWSER shows for the page you are on. A **find** is one media item on a
page. A **door** is a small module other parts of the site call to reach BROWSER (or BROWSER calls to reach them). The
**place** is where a find goes when you press it: on now in your room (PLAY), or in the queue (QUEUE).

## Fixed (decided; don't reopen)
- **Order stays.** The tray keeps today's order (Luke: "it works well currently by listing the most relevant media
  first"): platform links first, then files and streams, then things that only play on their own page. Within a rung,
  the order the page gives.
- **Pictures are the page's or the platform's own,** shown from where they live (hotlinked), never copied, stored or
  made. Where there is none: the placeholder slot (`SpriteSlot`), never a drawn icon (`.claude/rules/art.md`).
- **What a person browses is suggested only to themselves,** and only while their switch "let BROWSER suggest media"
  (`user_history_settings.browser_media_suggests`) is on, unless they press to share a find. BROWSER pages never go into
  `web_items` (`browser.md`).
- **Opening only inside debaser:** every page or site card opens in BROWSER (`browserHref`), never a new tab; no
  `target="_blank"`.
- **No database change is OK'd.** Stage 4 reads what exists (BROWSER's history on the account, kept pages). If a stage
  ever needs a table, it stops and asks through the coordinator.
- **Mock and Supabase both** wherever a repository is touched.
- **The extension** (`extension/**`) is UP NEXT's lane: the extension half of the in-page key is a change sent to the
  coordinator, not made here.
- **MEDIA's page and feed** (`app/lib/web/**`, `/media`) are touched only where a door needs it, with `media.md` read
  first and every change there named in the hand-over.

## The ADHD-friendly rules (reused from SPEC-leaguebot-timescale.md, sourced there; not researched again)
1. One focus at a time. 2. Two levels at most. 3. Named ways in with counts (`MEDIA (4)`). 4. Small chunks (about 6, then
"MORE"). 5. Nothing relies on memory (what you chose is shown). 6. Never asked twice (a choice is remembered). 7. A real
slider with words, where there is a slider. 8. A click-only way too (no drag needed, no hover needed). 9. Every press
answers at once (a word on the key itself: `QUEUED ✓`). 10. Change, not only totals (`+2 NEW`). 11. Nothing moves by
itself (marks are static; nothing slides, pulses or reorders under the pointer). 12. Plain words, same order every time
(PLAY · QUEUE, always in that order). 13. Say how old and how much (`3 MIN`, `FOUND 2 MIN AGO`). 14. One plain
suggestion (the top find is shown first and big; the rest are a list).

## What Luke will see, stage by stage

### Stage 1: the MEDIA key and the tray, redesigned (site side only)
- The MEDIA key leaves the crowded tool row (where it could slide under MORE) and sits on its own first after the
  address box, where the eye already is: `[ MEDIA (4) ]` with the first find's picture beside the count. With nothing found it says `NO MEDIA` and is
  quiet (greyed), never hidden, so it is always in the same place (rules 3, 11, 12).
- New finds while you read the page: the count changes and a static `+2 NEW` mark shows until the tray is opened (rule 10).
- The tray: the top find first and big (picture, title, site, length) with the Room's two keys `▶ PLAY` · `+ QUEUE`,
  always in that order (rules 14, 12); then up to 6 more as rows with small pictures, then `MORE (n)` (rule 4). (A third
  key, LIST, was dropped while building: "your list in somebody's room" is where + QUEUE already goes when you hold no
  crown, so it is not a choice of its own.)
- **One press, remembered:** a press on a find's picture sends it to the place; the tray's top line says which
  (`A PICTURE PRESS: + QUEUE`, with `▶ PLAY INSTEAD` beside it), and pressing either key on any find makes that key's
  place the place (rules 5, 6). It starts on + QUEUE (question 3's default) and is remembered on this device.
- Every press answers on the row: `ON IN YOUR ROOM ✓`, `IN YOUR QUEUE ✓`, `IN THE ROOM'S QUEUE ✓`, `ON YOUR LIST IN THE
  ROOM ✓`, or the plain reason it can't (rule 9).
- Pictures: on a page the server's eye shows, the house signs every picture so the reader's browser still asks nobody
  but debaser.site: YouTube's own still for a YouTube find, else the page's declared picture for that video (the
  video's poster, JSON-LD `thumbnailUrl`), else the page's own share picture (og:image) for what the page itself is or
  says it plays. A find from the reader's own browser (the extension, OWN EYE) shows YouTube's still from YouTube.
  Where there is none: MEDIA's kind mark (`MediaKindMark`, Luke's slot).

### Stage 2: the doors (modules other parts of the site can call)
- `app/lib/seeing/doors.ts`: `mediaOnPage()` (the finds of the page BROWSER is showing, in tray order, with pictures)
  and `openInside(address)` (opens BROWSER at that page, in its window, from anywhere on the site).
- Nothing new to look at by itself; stages 3 and 4 use them, and so can rooms, UP NEXT and MEDIA later.

### Stage 3: a key beside media inside the page
- In BROWSER's own copy of a page (the house rendering), a small `+ ROOM` key sits on the corner of each big video or
  player (wider than about 200 px), always visible, not only on hover (rules 8, 11). It presses the same remembered
  place as the tray. Small media get none (the tray has them).
- What holds (the coordinator's review of da572f60, 2026-12-01): a key sends only a find the tray already holds, only after
  a press in the page (a press anywhere in it counts for a few seconds, and the page's own scripts can say "pressed" too, so
  this is not "only a press on the key"), and only so often: one send per find while its first is unanswered, one a second,
  six in 20 s for everything the tab shows (`app/lib/seeing/room-key-limit.ts`); over it the key says so and nothing goes.
  Fixed (R1201-25, 2026-12-01; it was a known double): a send still unanswered after 15 s keeps its find; the key says NO
  ANSWER YET: STILL SENDING, a second press says STILL SENDING THAT ONE and sends nothing, and the real answer is written on
  the key when it lands. A send with no answer in 2 minutes frees its find and the key says NO ANSWER IN 2 MINUTES: LOOK IN
  YOUR QUEUE BEFORE PRESSING AGAIN. This holds for the + ROOM key in the house's frame and in OWN EYE; FROM YOUR BROWSING's
  key on /media follows in a second commit (until then a second press there still goes after 15 s, so a double there is
  still possible). Someone else's live room was where a double could land (its queue takes what it is given); your own queue
  already moves a find that is waiting instead of adding it twice.
  Known risk, told to Luke by the coordinator: with the tray's line on PLAY, one press anywhere in a page lets that page put
  one video of its own tray on in the room.
- In the extension's reader the same key needs the extension: the exact change is sent to the coordinator for UP NEXT's
  lane (`I:\DEBASER\sessions\handovers\browser-stage3-extension-ask.md`; it ships in 0.9.6). The site's side asks for the
  keys on its held line (`room-keys`: on, place, ink, paper), answers a press (`room-key`) with `room-said` through the
  same limit and the same tray look-up as the house's key (the tray asked of the extension at the press), and asks
  nothing of a copy older than 0.9.6 (`ROOM_KEYS_FROM`), so an older one shows no dead key. **Built: extension 0.9.6** (2026-12-01, UP NEXT's lane): `extension/roomkey.js`; drive
  `scripts/drive-see-roomkey.cjs` (mutants `untrusted`, `anyframe`, `anytab`). End to end against the real 0.9.6 and the
  site (a mock dev server answered as https://debaser.site): `scripts/drive-see-owneye-room.cjs`, 7 passed (2026-12-01): a
  real press in OWN EYE queues the player and the key says so, a second within a second is held, remembered as PLAY the
  press plays it; with OWN EYE's press skipping the shared count it fails at the hold. One count with the house's eye is
  proved by the source (`check-seeing`: both eyes call the one shared `sendLimited`), not driven: in that rig the drive
  can't reach the house's inner frame (Playwright never lists it). The coordinator's discriminating run (2026-12-01, the
  same rig with the extension off, then on): identical both ways, and the screenshots show the house drawing the page with
  both `+ ROOM` keys each time, so the extension does not empty the house's eye; the gap is the rig's reach only.

### Stage 4: BROWSER's finds in the MEDIA feed and UP NEXT
- In MEDIA (and FOR YOU), a lane `FROM YOUR BROWSING` for the signed-in person only, while their switch is on: videos and
  songs from pages they browsed (platform links only, the same ones UP NEXT already hears), and pages they kept, each a
  card with its picture, opening in BROWSER (`openInside`) or going to the room in one press.
- Each card says why it is there (`YOU WATCHED THIS ON 30 NOV`) and has HIDE (PickFoot), like FOR YOU's cards (rule 13).
- UP NEXT already reads BROWSER's history; nothing changes there unless UP NEXT's lane asks.
- As built (`app/components/BrowsedLane.tsx`; cards `app/lib/seeing/browsed.ts`, reading `browsed-read.ts`): on MEDIA's
  plain front feed (no search, no filter) above PAGES, and in FOR YOU on DISCOVER under FROM YOUR YOUTUBE. A video or song
  card only for a page on the hosts UP NEXT hears (`mediaPage`) that the room plays (`trayOf`), so a search or channel list
  is not one; the person's own kept pages (with a room key only when the page itself plays). Newest first, each once, at
  most 18. The why-line says `YOU WATCHED THIS ON 30 NOV`, `YOU LISTENED TO THIS ON …` or `YOU KEPT THIS ON …`. The room
  key is the tray's own send (`sendFind`) to the tray's remembered place (+ QUEUE to begin with), answered on the card.
  NOT FOR ME is FOR YOU's own (`media:<link>`, written to the existing history), with no SHOW LESS FROM THIS CHANNEL (a
  site is not a channel). Nothing is drawn while it reads, signed out, or with the switch off. No table, column or policy.
- Moved into the feed (R1201-19; LUKE, 2026-12-01: "the media tab needs its default feed fixed, the browser recents take up
  way too much space and impede from the results, they should be included amongst the feed to a reasonable degree, and the
  feed itself needs to be brushed up and better curated."). On MEDIA the row above the feed is gone: the same cards are laid
  among the feed's own (`app/lib/web/feed-fold.ts`, drawn by `FoldedCard` in `WebStream.tsx`), and the read and keys moved to
  `app/components/use-browsed.ts`, shared with FOR YOU's row (still a row there, unchanged). Defaults the coordinator took,
  not Luke's words: up to 2 browsed cards in a screen of 12 (the 6th and 13th places, so the first five are always the
  feed's own and two are never side by side), 6 in all, newest first; the newest pages people kept in BROWSER fold in the
  same way, up to 1 a screen (the 10th place), 6 in all, gone from the plain feed and kept as a list under a search. A card
  already in the feed (the same link, or the same YouTube or Vimeo video by its id) is not folded in twice; a page of your
  own browsing is not shown again as a kept page. A feed shorter than a screen takes its owed cards at its end. Late
  answers join from the screen after the last drawn, so nothing on screen moves. Each card says where it is from in words
  on its facts line (`FROM YOUR BROWSING`, `KEPT IN BROWSER`), never by colour alone; its keys (`[ OPEN ]`, the room key,
  the picks key with NOT FOR ME) are the plates its neighbours use, with their ring. Its why-line stands where a feed
  card's maker stands (`YOU WATCHED THIS ON 30 NOV`, `KEPT BY ANN`; the site in its tip), as this stage asks, though a
  feed card's own why is behind its `i` (MEDIADETAILS). Live rooms stay above the feed. In NEWEST order, or under a filter, the feed is not mixed and no card is folded in.

### Stage 5: the ADHD-friendly pass over all of BROWSER
- BROWSER's 12 tool keys grouped into named ways in with counts (`PAGE (4)` · `MEDIA (n)` · `MINE (3)`), two levels at
  most; the tool row stops being one long line of words (rules 1-3, 12).
- Every key answers on itself; nothing moves by itself; plain words in the same order.
- A ui-ux-auditor report after it, and its fixes.
- **As built (2026-12-01; plan passed by the coordinator with its conditions):** the strip and MORE are gone. After `[ MEDIA (n) ]`
  come three ways in, always in this order: `[ PAGE (n) ▾ ]` (SEAM, LOUPE, ERASE, BRING BACK, SCRIPTS OFF, TIME: look at it
  differently) · `[ MARK (n) ▾ ]` (KEEP PAGE, NOTES, GRAFFITI, GOOD: keep it, write on it) · `[ GO (n) ▾ ]` (SEARCH THIS, FEED, READ IT,
  SONIFY, SHOW MY ROOM, OPEN SOURCE ↗, ADD <site>, SCAN: take it somewhere). **MARK, not MINE:** HISTORY, KEPT and OWN WEB (the person's
  own things) stay where they are on the tabs row, so a way called MINE without them would mislead. A press lays out that way's tools
  under the row, over the page (nothing moves), one tool to a line with its one line of what it does beside it, so nothing is
  harder to find than in the strip; one way at a time, never with the MEDIA tray. A tool switched on or off answers on itself and
  leaves the way open; one that opens or goes somewhere puts it away, as do Escape (focus back on the way's key), a press outside and
  the way's key again. A tool left on is said on the row after the ways as its own off key (`[ ✕ ERASE ON ]`, `[ ✕ SCRIPTS OFF ]`);
  two or more on in one way are one key (`[ PAGE: 2 ON ]`) that opens it with those first (they sit after the ways so the ways never
  move). An empty way stays, greyed, and can't be opened. Keyboard: Tab reaches each way, Enter or Space opens it at its first tool,
  the arrows move inside, Escape shuts it. Names, words and what each tool does are unchanged; key names are the same as before.
- **Coordinator's default, 2026-12-01: one chip, ALL in the engine list, lens key without its word; Luke can reverse.** (The row
  wrapped to two lines at 1366x768, 100 px tall, with two tools on; this is option A of the three put to the coordinator.) What is
  left on is ONE chip after the ways: one tool on, `[ ✕ GRAFFITI ]` turns it off in one press; two or more, `[ ✕ 3 ON ▾ ]` lays out
  just those, from every way, first, each one press to turn off (Enter or Space puts the focus on the first; Escape gives it back to
  the chip); the count is always the true number on. `[ ALL ]` leaves the row for the first line of the engine list opened from the
  address box (`[ ALL THREE ]`, said in full; the box does on Enter what it did). The lens key reads `[ STANDARD ▾ ]` (its name for a
  screen reader and its explain words still say "Lens"; the label never changes with room). MEDIA's key never shrinks: the address
  box gives way, to no less than 150 px at 1366, and takes any spare room wider than that. Measured (2026-12-01): 334 px with nothing
  on; 183 px in the worst case named (`[ MEDIA (40) ]`, the tray's most, with its picture, three tools on); 120 px in the rare case of
  that plus the key's `+40 NEW` mark (finds that come after the page). The coordinator accepted 120 for that case (option 1: the mark
  keeps its word, the key never shrinks or hides); the drive holds 150 for the first and 110 for the second, so 120 is by design.

## IDEAS (run alongside; each says which stage could take it)
- **SEND TO A FRIEND'S ROOM** from the tray (stage 1+, if a room list door exists: the room you were last in is offered).
- **"PLAYS HERE" badge** on search results and links inside BROWSER that are media (stage 3).
- **A page's media as a playlist:** `QUEUE ALL (5)` on the tray's top line (stage 1, small).
- **Watch-later shelf:** a `LATER` key as a personal list that UP NEXT reads first (needs UP NEXT's lane; maybe a table: ask).
- **Sites as stations:** a site you return to often becomes a card in MEDIA that opens BROWSER on its newest page
  (stage 4; asked below).
- **Found-in-the-wild counter:** `YOU FOUND 12 THINGS THIS WEEK` in the tray, static (rule 10; stage 5).
- **Article to READ IT:** articles found by BROWSER go to FOR YOU as `READ` cards opening in READ IT mode (stage 4+).
- **Picture-first tray view:** a grid of pictures for video-heavy pages, switchable, remembered (stage 5).

## Questions for Luke (all at once, through the coordinator; each has a default so building never waits)
1. Sites in the MEDIA feed: kept pages and media you watched only (default), or also sites you visit often, as cards?
2. The in-page `+ ROOM` key: always visible on big media (default), or only when the pointer is over the media
   (Firefox's picture-in-picture style; less clutter, but needs the pointer)?
3. The remembered place: start on `+ QUEUE` (default: nothing interrupts what is playing), or `▶ PLAY` straight away?

## Proof
- Each stage: `npm run verify`, `checks:changed`, a local drive on a mock dev server (BROWSER showing a test page with a
  YouTube link, a file video with a poster, and a page with JSON-LD) proving: the key's count and picture, the order,
  each press's answer on the key and in the room or queue, the remembered place after a reload, no `target="_blank"`;
  capture + audit for the visual stages; a contact sheet in `I:\DEBASER\sessions\handovers\browser-hooked-in-shots\`.
- Each new check proved to fail first (the fix reverted, the check catches it, restored).
- Live: `npm run deploy-status`, then `npm run read` finds the new key's words on `/browser`.
- One code-reviewer per stage; ui-ux-auditor after stage 5.

## Risks
- Hotlinked pictures can break or be refused by a site; the slot shows then. Some sites' pictures carry trackers:
  only platform stills and the page's own declared pictures are used, loaded with `referrerPolicy="no-referrer"`.
- The in-page key draws inside other people's pages: it must never cover the page's own controls (corner, small,
  skipped on small media) and must stay out of pages that say no (a per-site off switch).
- Stage 4 depends on the person's switch; with it off the lane does not appear at all (not an empty box).
