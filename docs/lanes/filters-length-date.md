# MEDIA: LENGTH, DATE and LICENCE (branch `claude/filters-finish`, 2026-12-22)

## What you will see (MEDIA, OPTIONS, FILTERS)
- The greyed `LATER` keys are gone. Three rows stand there instead:
  - **LENGTH**: ANY, SHORT (under 4 min), MEDIUM (4 to 20), LONG (over 20).
  - **DATE**: SINCE and UNTIL boxes (a year, a month or a day) and `[ SET DATES ]`.
  - **LICENCE**: ANY, PUBLIC DOMAIN, CREATIVE COMMONS, OPEN (free to reuse and change, for money too: public domain, BY, BY-SA).
- Each can be typed too (`dur:short since:2001 until:2010 lic:cc`), shows as a removable chip and in READ AS, and stays
  in the address. Old links are unchanged.
- A result whose source doesn't say stays, marked **LENGTH UNKNOWN** (or DATE, or LICENCE). On a narrow grid card the
  mark squeezes the source's name to a few letters.
- A number beside a key counts only the listed results that say.
- SINCE after UNTIL, or SINCE in the future, says `NOTHING CAN MATCH` and why.
- **A list the filters empty does not stop.** It reads two more pages by itself, then says `NONE ON THE PAGES READ SO
  FAR FITS THOSE FILTERS. THERE ARE MORE: PRESS LOAD MORE.` with the key (page, phone, MEDIA window). No word is
  searched for you meanwhile.
- **RECOMMENDED and DISCOVER** narrow the moment a key is pressed.

## Choices made, yours to change
- **The date is the one the row shows.** For the Internet Archive, YouTube and PeerTube that is the upload date, not the
  year a film was made: `until:1960` does not find a 1950s film uploaded in 2009. Books, audiobooks and KINO show the
  year the work came out, and a year covers all of it. YouTube's "3 years ago" is compared as the day shown.
- **Pictures and text have no length**, so under LENGTH they stay, marked UNKNOWN. `type:video` leaves them out.
- **A live stream** counts as length unknown. PeerTube is asked with the length limit all the same: its lives are
  never listed (filters or none), so the limit loses nothing.
- **The MEDIA window** stops loading by itself at its foot after two pages in a row that add no card under a filter;
  LOAD MORE still asks.
- **Licence is not asked of the Internet Archive or PeerTube.** Asking would drop every item that names none. So their
  pages hold many UNKNOWN rows under a LICENCE filter. Asking them would give fewer rows that all say.

## The brief's claims, checked in the code
- Openverse and the Internet Archive licences were **already read** by both adapters, with checks. Nothing to do.
- No database change: `web_items` already has both columns.
- YouTube gives a length only through InnerTube (the usual way), not through the official fallback.

## Proved
- `scripts/check-media-attributes.cjs` (the rules, the box, the address, chips, READ AS) and
  `scripts/check-media-attributes-search.cjs` (the fan-out and the by-date merge, what each source is asked, the emptied-but-more rule, a
  refusing Openverse keeping the others' rows), each red before its code or with the rule switched off.
- `scripts/drive-media-attributes.cjs`, a real browser on mock data with made-up search rows: emptied pages (words, by
  date, no words, phone, window), DISCOVER, the window's tagged rows, SHELVES with a filter on and off. The new lines
  were red before the fixes, and red again with the filtering switched off. `drive-media-filters.cjs` and
  `drive-media-shelves.cjs` pass.

## Tried live (the coordinator, 2026-12-22)
- The Archive's `publicdate:[..]` and PeerTube's `startDate` `endDate` `durationMin` `durationMax` are accepted and give
  rows that fit.

## Not proved
- **Openverse's `license=`** is still untried (it refused our address: too many requests). A refusal shows on its own
  line and the other sources' rows stay: `COULD NOT READ`, or, for "too many requests" itself, the site's usual
  `DAILY LIMIT REACHED` (unchanged).
- Nothing on the live site, and no signed-in search. RECOMMENDED itself was not driven (DISCOVER shares its filtering).
- On a cloud machine the drives need Chromium pointed at by a throwaway preload (`browser.cjs` lists Windows paths).

## Left
- The saved stream is filtered in the page, not in the database, so an old date range is reached by pressing LOAD MORE.
- With no words, once every saved row is read and none fits, the page still tries words one after another, as before.
- YouTube is not asked by date or length (its answers are held to them afterwards). By date, a source still short of the
  asked dates holds no rows back, so a row it gives later can sit below older ones after LOAD MORE.
- No keys in the dock's MEDIA window or on the phone (typed words go through the same rule there; no UNKNOWN mark in the window).
- FROM YOUR BROWSING, KEPT IN BROWSER and live rooms are not filtered. The site's own files are held to DATE only.
- `check-web-site-server` needs a server of its own and fails on a redirect list in `next.config.ts`, untouched here.
