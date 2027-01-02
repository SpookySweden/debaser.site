# SPEC: your real YouTube and browser history, and WATCH LATER, on the site (Luke, 2026-12-17, Lane 2)

Status: step 1 is live (2026-12-18). Step 2, the list itself, is built (2026-12-19, below; what of it is still to come is listed there). The database part is applied (migration `20261217161318_history_import.sql`, Luke, 2026-12-17: "Yes, add them"): the tables for steps 1 and 2 exist and are empty.

## Luke's words
"i also want my real youtube and browser history in the sites history for the purposes of media reccomendation, accessability, and the
media algorithm, and its another point of swapping into using only the site. i also want things like watch later ported over"

## What he is trying to achieve
To stop needing YouTube and the browser for anything the site can do. So the site must already know what he has watched and visited, let
him find any of it again, hold what he saved for later, and keep itself current without him thinking about it.

## His answers (box, 2026-12-17)
- How much browser history: **"All pages, all feed picks"**: every page shows in HISTORY and every page may steer suggestions.
- Keeping up: **"By itself, once switched on (Recommended)"**: switched on once in the extension, then new history and Watch Later
  additions arrive while the browser is open, with LAST READ, PAUSE and STOP. This replaces "only on a press, never in the background"
  (SPEC-up-next.md step 9) for whoever switches it on.
- Watch Later, typed: **"one list for everything but both this and the history are clearly organisable by their source and other
  stuff"**: the site's own WATCH LATER, filled with YouTube's; a key on every media card adds from any source; finished videos drop off;
  removing one here leaves YouTube's list alone (YouTube lets no other site change it).

## What exists (read before building)
- HISTORY: `HistoryWindow.tsx`, `app/lib/history/*`, table `user_plays` (SPEC-history.md). Filters today: all, music, video and so on.
- Google Takeout import: `ImportYouTubeHistory.tsx`, `app/lib/recommender/takeout.ts`, `watch-summary.ts`. It keeps a summary only.
- Extension (0.9.9): `extension/youtube.js` reads the first page of Watch Later and of YouTube history on a press, kept a week in the
  browser; `tabwatch.js` notes media played in ordinary tabs (`tab_watches`); `history` is already an optional permission, used once and
  given back by IMPORT FROM THIS BROWSER (`machine.js`). `sites.js` holds the list of sign-in, bank and payment sites.
- BROWSER's own history: `browse_history`. Suggestions: `app/lib/watch/up-next-taste.ts` `learn()`, `up-next-learned.ts`,
  `app/lib/recommender/engine.ts`. Media pages only today.
- `/privacy` promises that change here: "Other pages are never used", the import's "No videos, titles or times", and READ WATCH LATER's
  "stay in your browser for a week".

## How it comes in
| From | How | How far back |
|---|---|---|
| YouTube history and YouTube Music | The file from Google Takeout, dropped on HISTORY | All of it |
| YouTube Watch Later | The same download (its playlists part) | All of it, with the date each was added |
| Chrome history | The extension; Takeout's Chrome part if he wants older | About 90 days from the browser |
| Edge history | The extension | About 90 days |
| Everything new | The extension, by itself once switched on | From then on |

The file formats and the 90 days are to be checked against a real download before building on them. Importing twice, or the file and the
extension bringing the same line, never makes a second line. A big file shows its progress, can be stopped, and says at the end how many
lines came in, were already there, or could not be read.

## Never brought in, in any case
Private windows (a browser keeps none); sign-in, bank and payment sites (`sites.js`); addresses on this computer or home network; the
parts of an address that carry keys or sign-in codes. Passwords, cookies, page words and anything typed are never read.

## HISTORY, organised
- One log: plays on the site, YouTube, and pages, each line with its source's mark in words.
- **ARRANGE BY** (one at a time): DAY, SOURCE, SITE, KIND (video, music, book, page), CHANNEL OR MAKER. Groups fold, with counts of his
  own lines only.
- **SHOW** (chips that add up and can be taken off): source, browser, kind, site, finished or not, a date span; and a search over
  titles, makers and sites. The shared MEDIA search pieces are used (`app/components/media-search/`), never a second set.
- A page visited many times in a day is one line with its times inside. A YouTube video is a media line: PLAY, QUEUE, TO BAR, WATCH
  LATER, as a MEDIA card has. A page opens in BROWSER.
- Keys: [ X ] on a line; FORGET THIS SITE (removes its lines and never takes new ones); DON'T LEARN FROM THIS SITE (stays in the log,
  steers nothing); ERASE by source, or everything. PAUSE stops all of it.

## WATCH LATER
- A shelf in MEDIA and a list in QUEUE, the same list in both. Arranged and shown by the same two rows: SOURCE, KIND, CHANNEL, LENGTH,
  DATE ADDED, and his own order by dragging.
- A WATCH LATER key on every media card, row and bar; it reads IN WATCH LATER and takes back when on.
- Finished (9 tenths or its end): moves to DONE, kept 30 days so nothing is lost by accident. A player that can't say it finished leaves
  it there, with a DONE key.
- Gone from YouTube: the line stays, marked GONE. New additions on YouTube arrive; one he removed here never comes back by itself.
- PLAY ALL and QUEUE ALL, to the personal bar or the room.

## What the suggestions learn
- YouTube and media pages: as plays do now, weaker when only opened. Old watches count less (the import's halving every three months).
- Every other page: words of its title only, a light push for subjects, never a site as a "maker".
- Already watched anywhere = already seen: never offered as new.
- A switch on the PRIVACY tab: LEARN FROM BROUGHT-IN HISTORY, beside the two there now.

## States
| State | What he sees |
|---|---|
| Nothing brought in | BRING IN YOUR HISTORY, with the two ways in plain steps |
| No extension, or its permission refused | The file way still works; the by-itself part says what it needs |
| Reading / paused / stopped | READING, LAST READ 14:02, PAUSED, STOPPED |
| YouTube signed out, or its page changed | Says it could not be read and when it last could; never shows an empty list as true |
| Two browsers, two machines | Each switched on by itself and named on its lines; no doubles |
| Wrong or huge file | Says what is wrong and names the file it wants |
| Signed out of the site | Needs an account; nothing read |
| Phone | Can read and arrange what is there; importing is the desktop's (a phone browser gives its history to no one) |

Anybody with an account may use it, always off until they turn it on. Only the owner of a line can read it; Luke's server and its
backups hold it, and /privacy says so.

## Database (plain words; the exact migration is shown to Luke for a typed OK before anything is applied)
1. `user_visits`: one line per thing brought in (whose, source, which browser, address, title, maker, when). Only its owner can read or
   delete it. The same thing at the same moment is stored once. Nothing existing is changed.
2. `watch_later`: one line per saved thing (whose, address, source, title, maker, picture, length, when added, his order, when done).
3. `user_site_rules`: FORGET and DON'T LEARN, per person and site. And one yes/no column for the PRIVACY switch.
Size, a guess to be measured: 100,000 lines is about 50 MB.

## Steps (one push each; /privacy changes in the same push as what it describes)
1. The file way for YouTube into HISTORY, and HISTORY's ARRANGE BY and SHOW rows. (Database 1 and 3.)
2. WATCH LATER: the list, the card key, the file import. (Database 2. After DENSITY is off the cards.)
   Built 2026-12-19 (`app/lib/watch-later/`, `WatchLaterShelf.tsx`, `WatchLaterKey.tsx`): [ WATCH LATER ] at the top of MEDIA
   (`/media?home=later`) and under YOURS in the MEDIA window, one list, newest saved first, drawn with MEDIA's own cards (a plain card
   where MEDIA has none: an article, a podcast, a Twitch channel); [ WATCH LATER ] behind a card's three dots, under MORE in the window,
   and on a DENSE line; × on a picture takes one off and PUT BACK undoes it; names for what came from YouTube's file, asked of YouTube
   once each; GONE on what YouTube no longer shows (its "no such video" only: a video kept off other sites, a private one, or no
   answer marks nothing, and is asked again on a later visit). Default taken, Luke may reverse it: PAUSE does not stop a save made by hand (it is
   a press, not the site writing things down); FORGET THIS SITE does. ERASE YOUTUBE now takes YouTube's lines only.
   Built 2026-12-22 (`l2-later-1`): the same list in QUEUE (SOURCE [ WATCH LATER ]); the key in HISTORY (YouTube and Vimeo lines); finished
   videos moving to DONE (nine tenths or the end, kept 30 days, a ✓ key by hand); PLAY ALL and QUEUE ALL to your own queue only (the
   personal bar's own-queue rule; "or the room" is left out on purpose: never into a room other people hear).
   Still to come: the key on the bars, on KINO and server titles and on the phone; the SOURCE / KIND / CHANNEL / LENGTH rows and his own
   order by dragging; nine tenths for a room's own player (a room's end counts, its place does not yet).
3. The extension's browser history and by-itself reading. A new extension version: Luke uploads it to the Edge store himself.
   Built 2 January 2027 (extension 0.9.10): YOUR BROWSER'S OWN HISTORY, off until [ BRING MY HISTORY ] and [ YES, BRING IT ] on the extension's
   own SITES page and the browser's box; then 90 days back and each new page by itself whenever debaser.site is open, to the one account that
   first took it; [ STOP READING IT ] and [ DELETE WHAT IT BROUGHT ] on both sides. How it is built: docs/seeing-machine.md. YouTube watches come
   as the pages visited, without their channel (the browser doesn't know it; Takeout's file does). Not built: YouTube's own history page read by
   itself (the press in YOUR YOUTUBE stays), nor what was watched on a phone or a TV (only Google's file has it).
4. The suggestions learn from it, measured on made-up history before and after.

Risk said once: the extension reads youtube.com's own pages, which break when YouTube changes them. Fallback: the Takeout file.
