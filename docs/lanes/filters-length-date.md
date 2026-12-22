# MEDIA: LENGTH, DATE and LICENCE (branch `claude/filters-length-date`, 2026-12-22)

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

## Choices made, yours to change
- **The date is the one the row shows.** For the Internet Archive, YouTube and PeerTube that is the upload date, not the
  year a film was made: `until:1960` does not find a 1950s film uploaded in 2009. Books, audiobooks and KINO show the
  year the work came out, and a year covers all of it. YouTube's "3 years ago" is compared as the day shown.
- **Pictures and text have no length**, so under LENGTH they stay, marked UNKNOWN. `type:video` leaves them out.
- **A live stream** counts as length unknown.
- **Licence is not asked of the Internet Archive or PeerTube.** Asking would drop every item that names none. So their
  pages hold many UNKNOWN rows under a LICENCE filter. Asking them would give fewer rows that all say.

## The brief's claims, checked in the code
- Openverse and the Internet Archive licences were **already read** by both adapters, with checks. Nothing to do.
- No database change: `web_items` already has both columns.
- YouTube gives a length only through InnerTube (the usual way), not through the official fallback.

## Proved
- `scripts/check-media-attributes.cjs` (the rules, the box, the address, chips, READ AS) and
  `scripts/check-media-attributes-search.cjs` (the fan-out and what each source is asked), both red before the code.
- `scripts/drive-media-attributes.cjs`, a real browser on mock data with made-up search rows: all passed; red with the
  filter and the mark broken. `scripts/drive-media-filters.cjs` (72 lines, its LATER check replaced) passed.
- Typecheck, lint (no errors), tokens, build.
- `checks:changed`: 188 of 192 passed. The four that fail also fail on a clean copy of `main` on this machine:
  `check-download-jobs` (expects Windows paths), `check-floating-player`, `check-starfieldplus-descent`,
  `check-web-site-server`.
- SHELVES arrived on `main` while this was being built. Someone else's commit on this branch (`3cb3831`) resolved the
  clash in `WebStream.tsx`; `scripts/drive-media-shelves.cjs` passed afterwards.
- After the last merge of `main` (`cb175fc`): typecheck, build, the `check-media-` and `check-web-` checks, the new drive
  and the SHELVES drive. The long `checks:changed` run was not repeated.
- `check-media-visitors` was not run: it needs the live database keys.

## Not proved
- **No live source was asked**: this machine's network refuses them. Three request forms are written from the
  platforms' API descriptions and need one live search each: the Archive's `publicdate:[..]`, PeerTube's
  `startDate` `endDate` `durationMin` `durationMax`, Openverse's `license=`. If one is refused, that source's line
  would read `COULD NOT READ` while the filter is on.
- Nothing on the live site, and no signed-in search.
- On this cloud machine the drives need Chromium pointed at by a throwaway preload (`browser.cjs` lists Windows paths).

## Left
- The saved stream is filtered in the page, not in the database, so an old date range can start empty.
- YouTube is not asked by date or length (its answers are held to them afterwards).
- No keys in the dock's MEDIA window or on the phone (typed words go through the same rule there, not tried; no UNKNOWN mark in the window).
- FROM YOUR BROWSING, KEPT IN BROWSER and live rooms are not filtered. The site's own files are held to DATE only.
- A full `npm run checks` is flagged as due (none has run on this cloud machine); it was not run.
