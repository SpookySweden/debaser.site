# SPEC: SEARCH, EVERYTHING (the SEARCH window grows: sites, details, logos, tabs, preview)

STATE: being built (design: the SEARCH thinker's, outside the repo). Push 1 built 2026-12-23: a SITES section (the small-web search the
site already had; SearXNG is push 5), and dates and lengths on the rows. Seeders are dropped (Luke, 2026-12-23: "Leave seeders
out"). Earlier specs built on: SPEC-web-search.md, SPEC-forum-search.md, SPEC-browser-hooked-in.md.

## Luke's words
- 2026-12-23, typed to the Pro coordinator, with three screenshots of the SEARCH window (sections POSTS & REPLIES, PEOPLE,
  OUTSIDE; searches "bleach", "youtube"): "using our browser feature, this needs to show sites too, the whole search
  function needs some work, i like the way stuff is displayed and sectioned currently its a good start. media needs its
  date attatched like rarbg does for movies and tv shows, sites can have their logo, like youtube and twitch etc,
  youtube channels can have their channel icons, you get the general idea expand this further for me".
- Interview, same day (the box):
  - Logos: "Yes, sites' own logos + icons (Recommended)": each site's own favicon/logo and each channel's own icon,
    loaded from the site or its feed, shown small beside the result. This is the SEVENTH exception to the art rule:
    write it into `.claude/rules/art.md` with these words. Never drawn by code.
  - Sites: "A real web search (Recommended)": websites from a search engine run on SERVER (SearXNG, open source,
    asks several engines), in a SITES section; pressing one opens it in our BROWSER.
  - Details per result: "Dates (Recommended)", "Length + views", "Size + quality", "Picture", and typed: "pictures are
    an enableable setting as they would change how stuff is displayed, info that cant be gathered is only shown when it
    can be".
  - The window grows: "Section tabs + counts (Recommended)", "Sort + filters", "Keyboard + preview",
    "Search as you type".

## What Luke will see
1. Today's look and sections stay (he likes them): POSTS & REPLIES, PEOPLE, DOCS, FILES, BOOKS, OUTSIDE..., plus a
   new SITES section of real websites; pressing a site opens it in BROWSER.
2. Each row: the source's own small logo (YouTube, Twitch, PeerTube...), a channel's own icon where there is one, and
   the details the source can give: release year / upload date / added date, length or episode count, views or
   followers, size, quality (1080p, 4K) and seeders for downloadable media, as RARBG lists them. A detail the source
   can't give is simply not shown (no "—", no "unknown").
3. PICTURES: a setting (off by default, his words: it changes how things are displayed): when on, a small poster or
   thumbnail starts each row.
4. Keys along the top: ALL / POSTS / PEOPLE / DOCS / MEDIA / SITES ... with counts; each section shows MORE past 6.
5. SORT (NEWEST / BEST MATCH / MOST VIEWED) and quick filters (video, film, show, book, site, live).
6. Keyboard: arrows walk the results; a PREVIEW pane shows the picked one (picture, details, OPEN / QUEUE / WATCH
   LATER keys).
7. Results while typing, with recent and suggested searches under the box.

## SearXNG's setting (push 5)
- `SEARXNG_URL` (in the site's settings on SERVER, `G:\DEBASER-HOST\site.env`; value: `http://127.0.0.1:8888`) tells the
  site where SearXNG is. Only an address on this machine is accepted. Without it, or with SearXNG paused (a match, the file
  `I:\DEBASER\sessions\MATCH-ON`), stopped or removed, SITES answers from Marginalia, then Wiby, as before; without it
  everybody's daily limit is 2,000, with it 600.
- Install or replace: `node scripts/host/searxng/install.cjs` (`--remove` takes it away). The task `DebaserSearxng` pauses
  it during a match.

## Fixed
- Reuse first (`reuse-first` skill, REUSE CARD): MEDIA's providers (app/lib/web/search/providers/*), the picture
  helper (app/lib/web/pictures/*, its daily caps and guard), BROWSER, HISTORY, WATCH LATER, QUEUE already exist.
- SearXNG on SERVER is an install of a service on the machine that hosts the site: trusted source, but say what it
  costs SERVER (memory, CPU), keep it behind our own server route with a rate limit, and it obeys the MATCH-ON rule.
  If it is too heavy, propose the fallback before building.
- Logos and channel icons: cached like the picture helper does (own copies, caps, no hotlinking per row), small.
- No database change without Luke's typed OK and a plain description. Mock + Supabase both where a repository exists.
- Desktop first; phone not broken. The XSS-looking posts in the screenshot ("<script>...") show as plain text today:
  keep it that way (a check).
- Built in stages, one push each, smallest useful first; the thinker proposes the order.
