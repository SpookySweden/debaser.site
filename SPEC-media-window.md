# SPEC: the medium MEDIA window (R1205-10)

Written 2026-12-05 by THE DOCK for coordinator-1205. Status: stage 1 planned, waiting on Luke's answers and the
coordinator's word. Reuse: `docs/catalogue/cards/R1205-10.md`.

## Luke's words
Typed 2026-12-05: "opening the small media tab, is currently a bit useless and distracting, can we create a new medium
sized media tab that will replace it, and have all of the features of the media tab that opens in the main page, but this
will be our push at the modular designed, final form, of this tab in its most efficient visual form, lets go one stage at
a time, and keep most things consolidated under one button, with specific important buttons being one click only, and
take inspiration from other video sharing platofrms, we dont need  aplay button necessarily and the thumbnails and titles
can be more prominent without taking over visually, when hovering a video it can follow the design themes of the site and
expand a bit and even autoplay once you can figure this out. i need the process to be smoother and better than youtube or
any alternative, every feature needs to work somehow."

His box answers:
- Preview on hover: "Muted preview (Recommended)".
- One click, right on the card: "up next and download, but as buttons within the thumbnail with 60% opacity".
- Stage 1: "The browsing grid (Recommended)".

## The rules it keeps
- `docs/design.md` "Feel": no easing; hover is an instant colour swap; nothing that carries a label moves under the
  pointer; the press is a 1 px drop and the pink flash; motion stops under `prefers-reduced-motion`. The grow below is
  built like the dock's rise, which bends the label rule: whole steps, transform only, and the words never move.
- Tokens only (`npm run tokens`). Text keeps 4.5:1 in every theme, including the 60% keys over any thumbnail (see stage 1).
- No drawn art (`.claude/rules/art.md`): the keys on the thumbnail are words in the site's face, not icons. A key can get
  an art slot later for a mark Luke draws. A thumbnail that fails falls back to `MediaKindMark`, as on the page.
- A video is never drawn in its row (SPEC-floating-player.md). A press plays it in the one floating player (`startPlayer`
  -> `playFloating` + `PlayerBox`). The hover preview is the one exception: a throwaway muted frame that is never moved
  and is removed when the pointer leaves, so restarting doesn't matter.
- Mock and Supabase: the window reads through the same repositories and `/api/web/*` providers as the page. No new
  table, no database change.
- Desktop first; at 390 wide nothing scrolls sideways.

## Every MEDIA-page feature, and its stage
| On the MEDIA page (/media, `WebStream.tsx`) | In the window |
|---|---|
| The stream / RECOMMENDED feed (`useRankedFeed`), newest first, LOAD MORE | 1 |
| One search box: live search across every source, pasted address = that one item (`useMediaSearch`) | 1 (the box and its typed words: `in:`, `type:`, `sort:` work at once because the parser is shared) |
| Grid view card: 16:9 picture, title (2 lines), creator, facts, why it's here | 1 (the window's only layout) |
| PLAY (video -> floating player; audio -> the bar, `useBarPlay`) | 1 (a press on the picture or title; no PLAY key) |
| QUEUE / UP NEXT (`useQueueHalf`) | 1 (one-click key on the thumbnail, 60%) |
| DOWNLOAD (`WebDownloadKey`) | 1 (one-click key on the thumbnail, 60%) |
| The more-arrow (`MoreArrow` / `MoreKeys`): add to a playlist, discuss, feedback | 1 (the one menu key) |
| The i on the thumbnail / `WebDetails` (licence, source, dates, ALSO ON) | 1 in the menu as DETAILS (opens in place under the card); 2 beside the player |
| ALSO ON (the same work on other platforms) | 1 in DETAILS |
| The site's own files first in a search (`WebSiteFiles`) | 3 |
| SOURCE / TYPE / SORT keys (`FilterRow`, `web-filters`, `web-sort`), suggestions | 3 (under one FILTERS key) |
| VIEW (list, grid, large, compact) | not carried: the window is the grid, Luke's "final form". The page keeps VIEW. |
| Watching: player box, RELATED (`RelatedSection`), the comments link, pop out (`PopoutWindow`), picture-in-picture (`PipKey`), subtitles flags | 2 |
| Playlists (`QueuePlaylists`, `WebPickedList`), kept media (`KeptMedia`, `KeptPagesLane`) | 4 |
| YOUR YOUTUBE home (`WebYouTubeHome`, `useYourYouTube`), Twitch sign-in note | 4 |
| LIVE rooms (`WebLiveRooms`, `LiveList`) | 5 |
| KINO / portrait rows (`KinoRow`, `WebMediaRow`), catalogue finds (`WebCatalogueFinds`), the art shelf (`StreamArtShelf`) | 5 |
| Podcast and series episodes (series-files) | 5 |
| OPEN IN OS / the page's address (`?mediawin=1`) | 1 (kept as it is) |

Stage 6 is the finish: phone width, the preview budget, the dock-foot space (from `I:\DEBASER\sessions\ideas\dock.md`:
"The dock stops covering the foot of filled windows": a filled MEDIA window leaves a dock-high space at the foot of its
scroll), and taking out whatever of the old window is left. Its other idea (a guest's ACCOUNT window) is ACCOUNT's, not
this window's.

## Stage 1: the browsing grid, in detail

### What Luke sees
1. The dock's MEDIA key (and `/media?mediawin=1`) opens a **medium window**, 760 x 620 by default, in the middle of the
   board. It can be dragged, resized (smallest 360 x 360) and filled with the maximise key, like every curated window.
   It replaces the small 400 x 560 window: same key, same place, new body.
2. At the top, one **search box** ("SEARCH MEDIA, OR PASTE A LINK"). Empty, the window shows the feed the MEDIA page shows.
   Typing searches live, as the page does; rows join as each source answers, and nothing already shown moves.
3. Below it, a **grid of cards**: 2 across under 560 px, 3 across up to 900 px, 4 when filled wider. Each card is a big
   16:9 thumbnail, then the title (up to 2 lines, a step bigger and bolder than the page's), then one quiet line: creator
   and platform, then age and length. No PLAY key: the picture and the title are the press.
4. On every thumbnail, in its top corner, two small keys at **60% opacity**: **UP NEXT** and **DOWNLOAD**. Each goes fully
   solid when pointed at or focused, and one press does it: UP NEXT puts the item next on the bar's queue, with the count
   showing it at once; DOWNLOAD is the page's own download press, which asks you to log in when you're signed out. Each
   key sits on a small paper plate of its own so its word stays readable over any picture (4.5:1 is measured on the
   plate, and the 60% is the whole key's opacity at rest).
5. Beside the title, **one menu key** (the page's more-arrow) holds the rest: ADD TO A PLAYLIST, DISCUSS, DETAILS (opens
   under the card: licence, source, dates, ALSO ON), OPEN ON THE MEDIA PAGE, OPEN AT THE SOURCE, COPY LINK, NOT FOR ME
   (feedback).
6. **Hover**: the colour swap is instant. After the pointer has rested on a card for **0.6 seconds**, its picture
   **grows a little** (to 106%) in two whole steps, over the gap around it. The title, the keys and the menu stay exactly
   where they were: the keys are on a layer that doesn't grow. Then a **muted preview** starts inside the picture: no
   sound, no controls, from the start, for at most 30 seconds, then the still comes back. Only one card previews at a
   time. Moving off the card stops it and brings the still back at once.
7. **Which cards preview**: YouTube (nocookie), PeerTube, Vimeo and Twitch through each platform's own muted embed; the
   site's own videos and Internet Archive files in a plain muted `<video>`. Everything else keeps its still: audio (a
   muted song shows nothing), images, Internet Archive's embed page, Commons, Openverse and podcasts. The grow still
   happens for those.
8. **No preview** under reduced motion (no grow either), when the browser asks to save data, or on a touch screen (no
   hover). The still and the keys are all there in each case.
9. The foot of the grid loads the next cards (see question 3), and LOAD MORE stays as the fallback.
10. **Pressing a card** plays it the way the page does: a video in the floating player, a song on the bar. Stage 2 brings
    the player into the window.

### Keyboard
`/` puts the cursor in the search box. Arrow keys move between cards; Tab moves through each card's keys. Enter plays.
`N` is UP NEXT and `D` is DOWNLOAD on the focused card. `M` (or the context-menu key) opens the menu, and Esc shuts the
menu, then leaves the search box. Keyboard focus starts the grow and the preview after the same 0.6 s; the focus ring is
the house's.

### Built from (reuse card)
The new body goes in `app/components/MediaWindow.tsx` (the slot, `?mediawin=1`, `MEDIA_WINDOW_HREF` and `mediaTier` stay).
New `MediaGridCard.tsx` (after `PhoneMediaCard` and `WebRow`'s grid). `HoverPreview.tsx` plus a pure
`app/lib/web/hover-preview.ts`: what can preview, the muted address for each platform, the delay, one at a time, and the
reduced-motion / save-data / touch rules. `opened()` moves into `app/lib/web/opened.ts`, shared with the page and the phone
instead of a third copy. The feed and search are `useMediaSearch` and `useRankedFeed`, with the window's own state, so
the window never changes the page's address. `WebDownloadKey`, `useQueueHalf`, `MoreKeys`, `startPlayer` and `useBarPlay`
are reused as they are. New packages: none.

### Proof (stage 1)
- RED first: the drive's checks run against today's small window and fail (no grid, no keys, no preview).
- A pure check (`Temp/check-hover-preview.cjs`): which items preview and with what address (each muted parameter), the
  0.6 s delay, one at a time, nothing under reduced motion, save-data or touch.
- `check-media-window-render`, extended: the body draws the search box, the grid and a card with its two keys and menu
  key, on the server.
- A drive on a local mock server (`scripts/drive-media-window.cjs`): the dock's MEDIA key opens the window at 760 x 620;
  cards with pictures and titles; 3 across at that size, 2 when narrowed; a rest of 0.6 s grows the picture (transform
  read) and starts one muted preview (the frame's address carries the mute, or `video.muted`); the title and keys don't
  move (their boxes measured before and after); leaving removes the preview; the keys read 0.6 at rest and 1 when
  pointed at; UP NEXT raises the bar's queue count by one; DOWNLOAD is there when signed in; the menu lists its keys; a
  press on a card opens the floating player; the keyboard path (`/`, arrows, Enter, `N`, `M`, Esc); under reduced motion,
  no grow and no preview; no sideways scroll at 390; no page errors.
- `npm run tokens`, `verify`, `checks:changed`, then capture and audit. Pictures go to Luke through the coordinator, since
  it's a look he judges.

## Stages 2 to 6 (each planned in detail when it starts)
2. **Watching in the window**: a press plays at the top of the window, in a `PlayerBox` the floating player lands on. Under
   it: the title, DETAILS, ALSO ON, the comments link, then UP NEXT and RELATED as a grid. Pop out and picture-in-picture as
   on the page. Back returns to the grid where you were.
3. **Finding**: one FILTERS key folds out SOURCE, TYPE and SORT (the page's keys, writing the same words into the box);
   suggestions as you type; the site's own files first in a search; a pasted address shows that one item.
4. **Yours**: a YOURS key holding UP NEXT (the queue itself), playlists, kept media, history and YOUR YOUTUBE.
5. **Live and more**: LIVE rooms, KINO rows, catalogue finds, podcast and series episodes, the art shelf.
6. **Finish**: phone width, the preview budget (iframes are heavy, so at most one at a time and none while a video
   plays), the dock-foot space, and taking out the old window's leftovers.

## Questions for Luke (through the coordinator; recommendation first)
1. **A preview reaches the video's own site.** Pointing at a YouTube card for 0.6 s loads YouTube's player, so YouTube
   learns you looked at it (the same as pressing play, a moment earlier).
   - A. Preview every card that can, with a line on the privacy page and a PREVIEWS ON / OFF switch in Preferences
     (Recommended).
   - B. Preview only the site's own videos and PeerTube; YouTube and the others keep their still until pressed.
   - C. Preview every card, with no switch.
2. **The grow.**
   - A. The picture grows a little (106%) in two whole steps over the gap; the title, keys and menu stay still
     (Recommended: keeps "nothing with a label moves").
   - B. The whole card grows over its neighbours, title too, YouTube-style (a bigger bend of that rule).
3. **More cards.**
   - A. The next cards load by themselves as you reach the bottom, with LOAD MORE kept as the fallback (Recommended:
     smoother).
   - B. LOAD MORE only, as on the page.

## Luke's answers (2026-12-05, in the coordinator's box; these override stage 1 above where they differ)
1. Previews: **"All, no switch"**. Every card that can preview does, and there's no PREVIEWS switch in Preferences.
   The privacy page still gets its one line saying a preview loads the video's own site; that's honesty, not a switch.
   Reduced motion, save-data and touch still get no preview: those are the reader's own settings, not a site switch.
2. The grow: **"Whole card, YouTube-style"**. The whole card, title, keys and menu included, grows over its neighbours.
   This bends "nothing with a label moves" by Luke's choice: write it into docs/decisions.md with these words when
   stage 1 lands. Still in whole steps, still one card at a time, and still gone the moment the pointer leaves.
3. More cards: **"Load by themselves (Recommended)"**. The next cards load as the reader reaches the bottom, with LOAD
   MORE kept as the fallback.
4. Stage 2, where a pressed video plays (asked "MEDIA WINDOW stage 2: when you press a video in the MEDIA window, where
   should it play? (Since 16 Nov a video press plays in your room's window, and stage 1 kept that.)"): **"Your room +
   WATCHING (Recommended)"**. This overrides stage 2 above: no player inside the window. The video plays in your room
   (friends can join); the window becomes the WATCHING page with DETAILS, ALSO ON, the comments link, UP NEXT and RELATED
   as big cards, and BACK returns to the grid where you were. Pop out and picture-in-picture stay the room window's own.

## Settled by default (coordinator-1206, 2026-12-06; Luke may reverse either)
Stage 4, YOURS (the coordinator's GO, 2026-12-06):
1. HISTORY is in YOURS, as stage 4 above says (it is also a window of its own today, which stays).
2. YOURS opens on UP NEXT.
3. PLAYLISTS in YOURS shows playlist cards (name, count, cover). Opening one draws its songs through the existing
   QueuePlaylists list component, not a copy, so what DOWNLOADS adds there (R1206-06: MATCH %, VERSIONS) arrives by itself.
   Read-only use of its pieces; none of its files change without a line to the coordinator first. The one change, OK'd
   (coordinator-1206, (A)): QueuePlaylists takes `only?: string`, three lines, and without it draws exactly as before.
4. Signed out, or a room's guest, YOURS still shows UP NEXT and HISTORY, which work in the browser without an account
   (hiding things that work would read as broken); only PLAYLISTS, KEPT and YOUR YOUTUBE show the ACCOUNT window's words
   with `[ LOG IN ]` in their place (coordinator-1206's answer (C), 2026-12-06).

Stage 5, LIVE AND MORE (the coordinator's GO, 2026-12-06):
1. (a) WebCatalogueFinds takes an optional `listClass`, so the window's grid draws the catalogue's finds; the MEDIA page passes
   nothing and its list keeps the classes it had (a render check draws both).
2. (b) `[ STREAM ART ]` sits at the foot of FILTERS, after ALSO: at the end of its last row (LANGUAGE): a row of its own left
   the fold too tall for the window and was cut, as LIVE ONLY's was in stage 3. It is not in YOURS.
3. (c) A KINO title or a media server's title opens a TITLE view inside the window, not on the MEDIA page.

## Stage 4 as built (YOURS)
- A **YOURS** key after FILTERS. One press shows five keys, `[ UP NEXT ] [ PLAYLISTS ] [ KEPT ] [ HISTORY ] [ YOUR YOUTUBE ]`
  (UP NEXT lit first), and that list's cards stand in the grid's place; the feed waits underneath as it was. Esc, or the key
  again, shuts it. FILTERS and YOURS take turns: opening one shuts the other. A new search shuts YOURS.
- **UP NEXT**: your room's queue, in the order it plays, drawn with WATCHING's own queue card (`QueuedCard`); a press brings
  your room forward.
- **PLAYLISTS**: one card per playlist (its first YouTube video's picture, or the ♪ mark; the name and how many things). A
  press opens that playlist under the cards through QUEUE's own list (`QueuePlaylists only=`): its songs, PLAY, + QUEUE and
  `[ × ]`, so what DOWNLOADS adds to that list shows here too.
- **WATCH LATER** (2026-12-19, after UP NEXT; `SPEC-bring-your-history.md` step 2): what you saved for later, the MEDIA page's own list
  with this window's cards; × on a picture takes one off. It needs an account, as PLAYLISTS does.
- **KEPT**: your own pages kept in BROWSER (never anyone else's), as cards; a press opens it in BROWSER and shuts the window.
- **HISTORY**: what you played, newest first, the same thing once; a press is HISTORY's own `[ ▶ ]` (a video goes on in your
  room, from where you left it; then the room and MEDIA are set side by side, MEDIA in front, as for WATCHING).
- **YOUR YOUTUBE**: the MEDIA page's own YOUR YOUTUBE (its LINK, IMPORT, REFRESH and UNLINK keys), its videos as the grid's
  own cards, which play, queue and preview as anywhere in the window.
- Signed out, or a room's guest (an account with no address): the same five keys, opening on UP NEXT. UP NEXT (a visitor's
  room is kept in the browser) and HISTORY (kept in the browser) show their real lists; PLAYLISTS, KEPT and YOUR YOUTUBE
  say that list needs an account, with the ACCOUNT window's own words for what an account gives, and `[ LOG IN ]`.
- Every list is read where its own place reads it, so the mock and Supabase sides come with them; nothing new is stored.
- Proof: drive-media-window step 16 (red first: no YOURS key), 30/0; then (C) and the `only` guard: red first on the old build
  (8 signed-out asserts), then steps 13 and 16 together 62/0, with QUEUE's own PLAYLISTS tab checked unchanged (every playlist, each shut).

## Stage 5 as built (LIVE AND MORE)
- **Live rooms first.** Under a search, or with LIVE ONLY on (EVERYWHERE, VIDEO or any kind, no `from:`), the site's own live
  rooms that match come above the results as picture cards: what is on, `<HOST>'S ROOM`, and `● LIVE · MUSIC` or `· VIDEO`,
  with `● LIVE` on the picture. The first row shows, then `[ ALL n ROOMS ]`. One press joins as the page's JOIN does: a music
  room plays in the music bar, a video room opens its window. With no search and LIVE ONLY off, nothing new shows.
- **Films and shows.** A KINO title or a server's title says `FILM · 1979` or `SHOW · 2011` under its name. A press opens its
  TITLE view in WATCHING's place: `← BACK`, then the MEDIA page's own row whole (KINO's row, or the server's row when a
  server holds it), with its WATCH key listing every way to watch, the seasons and episodes. BACK, or the first Esc, returns
  to the grid at the same scroll spot, the keyboard on that card; the next Esc shuts the window as before.
- **Catalogue finds** come after a search's results, as the grid's own cards in its columns (`ALSO TAGGED WITH YOUR WORDS`).
- **Series.** An Archive video that is one of a series carries `SERIES :: n EPISODES` at the foot of its picture, the
  page's own mark and count; a single video carries none. A podcast episode's press plays it in the music bar.
- **STREAM ART**: `[ STREAM ART ]` at the foot of FILTERS (after ALSO:) shows the room drawings shelf (the ROOM page's own) in the grid's
  place. BACK, the first Esc, or any search leaves it, back to the grid where it was.
- Every piece is read where its own place reads it (the ROOM list, KINO and the servers, the catalogue, the series count,
  the drawings), so the mock and Supabase sides come with them; nothing new is stored.
