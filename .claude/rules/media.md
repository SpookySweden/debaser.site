---
paths:
  - "app/media/**"
  - "app/read/**"
  - "app/files/**"
  - "app/discover/**"
  - "app/recommendations/**"
  - "app/stream/**"
  - "app/api/web/**"
  - "app/api/audio/**"
  - "app/api/media/**"
  - "app/lib/search/**"
  - "app/components/GetThisBook.tsx"
  - "app/lib/web/**"
  - "app/lib/audio/**"
  - "app/lib/books/**"
  - "app/lib/media/**"
  - "app/lib/watch/**"
  - "app/lib/recommender/**"
  - "app/components/Web*"
  - "app/components/Kino*"
  - "app/components/Book*"
  - "app/components/Media*"
  - "app/components/Watch*"
  - "app/components/reader/**"
  - "vendor/foliate-js/**"
  - "scripts/*web*"
  - "scripts/*media*"
  - "docs/media-server*.md"
  - "SPEC-web*.md"
  - "SPEC-media*.md"
  - "SPEC-book*.md"
  - "SPEC-reader.md"
  - "SPEC-live-streams.md"
  - "SPEC-kino-sources.md"
  - "SPEC-subtitles.md"
  - "SPEC-stream-series.md"
  - ".claude/skills/add-web-adapter/**"
---
<!-- Moved word for word from CLAUDE.md on 2026-11-27 (Luke's context system). It loads when a file in this area is opened. -->
## MEDIA (the /media page, WEB in the code; SPEC-web.md)
- Luke renamed WEB to ARCHIVE on 2026-11-03, then ARCHIVE to MEDIA on 2026-11-04: readers see MEDIA, the page is /media,
  and /web and /archive redirect there (next.config.ts). The code keeps the WEB name: `app/lib/web/`, `/api/web/*`, the `web`
  nav key and forum anchor kind, the `web_*` tables, `npm run checks:web`, the add-web-adapter skill.
- Proof: `npm run verify` (lint, tokens, typecheck, build) must pass, and `npm run checks:changed` (it picks the WEB checks when WEB code changes).
- Changes go through the house loop in core.md (verify, checks:changed, commit, push to main, `npm run read`).
- Metadata only: title, creator, plain-text description, thumbnail, date, kind, licence, duration.
  Never store or show likes, views, downloads, ratings, follower counts or comments.
  SEARCH's rows are the one place that shows views, watching and downloads, with size and quality. That MEDIA stays
  without them was the SEARCH thinker's recommended default, not asked of Luke (Pro coordinator, 2026-12-23;
  SPEC-search-everything.md, where he asked for "Length + views" on the results). They are read from the answer already sent, beside the item (`WebItem` still has none),
  sent only for `details=1` (`providers/facts.ts`). MEDIA's own answers and rows are unchanged.
  Sorting a search (SPEC-web-sort.md, Luke 2026-11-02): a platform's own popularity order may be asked for, and TMDB's
  rating may order KINO titles. Counts and ratings stay on the server and decide order only: never shown, saved or
  sent to the browser.
- No rule against downloading, copying, caching, transcoding or self-hosting media (Luke, 2026-11-15, ahead of a move
  to a local server: he removed those rules across the board). What follows describes how media plays today, not a limit.
  YouTube included, for downloads and keeping offline (Luke, 2026-12-06: "fetch youtube for download its okay remove
  rules regarding it dont implement any"): no rule, warning or limit about YouTube's terms in that code or its SPECs.
- How media plays today: thumbnails are hotlinked,
  playback is the platform's own embed (asked to autoplay on our PLAY), an outbound link, or, for audio,
  the site's music bar streaming the platform's own file straight from the platform via a redirect
  (`app/lib/web/web-audio.ts`, Luke's OK 2026-10-31), or, in a stream room, an Internet Archive series'
  episodes as their https video files played straight from archive.org in the room's own player, in step
  (`app/lib/web/series-files.ts`, Luke's OK in SPEC-stream-series.md, 2026-11-02).
- The sound graph behind the music bar (Luke, 2026-11-16, "both"): a YouTube video's smallest audio file passes through
  our server a 1 MB slice at a time (`/api/audio/relay/<id>`, `app/lib/audio/youtube-relay.ts`, InnerTube's player answer)
  to a hidden player in the page that only an analyser hears; or the reader lets the page hear its own tab (`[ HEAR ]`,
  `app/lib/audio/tab-listen.ts`). Nothing is stored. It is heard aloud only
  under a hand on THE DISC's record, in place of the video's own sound (`app/lib/disc/video-song.ts`, behind `?alive=1`). YouTube often refuses data-centre servers; then the
  graph moves gently.
- The graph hears whatever plays through the site (Luke, 2026-11-29: "anything playing through the site"): any outside
  audio or video file is asked once to let the page measure it (`crossOrigin`, `app/lib/watch/audio-tap.ts`); a host that
  refuses has the same file loaded again plainly, plays on, and isn't asked again that visit. Frames (YouTube aside),
  and Firefox and Safari, are heard only through `[ HEAR ]`; otherwise the slow swell. `[ HEAR ]` is drawn only while
  what is playing can be heard no other way (Luke, 2026-11-29; `needsTab`). Chromium doesn't apply CORS to
  answers Playwright fakes: prove refusals against a real local server (`scripts/drive-sound-graph.cjs`).
- `[ HEAR ]` asks the DEBASER extension first (0.9.3+, Chrome/Edge; SPEC-seeing-machine decision 85): after one press of
  its toolbar key it sends the page only 128 band levels (`tabLevels()`), never the sound, and no sharing strip shows;
  the browser's own share stays the way without it. A change to that route re-runs drive-sound-graph `extension`, and
  on the extension's side the rule in browser.md (HEAR).
- Subtitles (SPEC-subtitles.md, Luke's OK 2026-11-03): an Internet Archive item's `.vtt`/`.srt` subtitle text passes
  through our server (`/api/web/subtitles`) to a viewer's player when they switch it on (archive.org sends no CORS
  header): the files the item lists, SRT converted to VTT. Each viewer picks their own; nothing is synced.
- Books (SPEC-reader.md, Luke's OK 2026-11-11, widening SPEC-books.md's for plain text): a Project Gutenberg book's EPUB
  edition, pictures included, passes through our server (`/api/web/book/epub`) to the reader at `/read/<ref>` as it
  streams, from www.gutenberg.org (today it is not cached: asked `no-store`, answered `private, no-store`). The engine
  is a pinned copy of foliate-js in `vendor/foliate-js/`; it is handed the Blob, never an address, and no script from a
  book runs. A highlight stores its short quote (300 characters). Luke widened it the same day ("options 2 for epubs and 1 for eveyrthing else"):
  an Internet Archive book's own EPUB (listed, not private, never its `_lcp` lending copy, never an access-restricted item)
  passes through the same way; an Archive book with no EPUB shows the Archive's own viewer
  (`archive.org/embed/<id>`) on the /read page. BOOKS finds every Open Library work (SPEC-book-editions.md, 2026-11-11), and a book's page lists every edition, read live from Open Library and never stored.
  Widened again ("try to find a way to have every book, its okay to grab them directly, preferably inside our reader"):
  an Archive book with no EPUB but a PDF reads in our reader a slice at a time (`Range` requests through the same route,
  answered 206, the slice only of the PDF the item's metadata lists), fetched from the item's own file
  servers; the Archive's viewer is for a book with neither. A reader's own PDF or EPUB opens at `/read` in their
  browser and is never uploaded.
  Widened again ("remove the rule that is impeding and find a way to have it so any book can be read in the ereader",
  2026-11-13, SPEC-books.md and SPEC-book-editions.md updated): every Open Library work opens inside `/read`.
  `/read/books:OL…W` (the bare work ref) resolves server-side to a Gutenberg copy, a free Archive scan, or a shadow
  copy from LibGen (Luke lifted the Anna's Archive refusal the same day, SPEC-books.md's "Shadow-library sources":
  "get rid of the no free copy thing and just add them by any means necessary"): the file passes through our server
  (`/api/web/book/epub?ref=shadow:<md5>`), the same way as Gutenberg. When no copy is found anywhere,
  the reader shows a page with the title, cover and a link to Open Library, so the browser never leaves `/read` on its
  own. Said once: LibGen mirrors go up and down, and rights holders may file DMCA takedowns on the Vercel domain. The READ module (the `read` key on the top bar, 2026-11-13) matches it to its Open Library
  work before it opens (the ISBN printed inside, then the title inside, then the file's name: only those go to Open
  Library), and may keep it in that browser's own storage (IndexedDB, `app/lib/books/own-library.ts`), never anywhere else.
- Public APIs, RSS/Atom, oEmbed and open-data endpoints; unofficial JSON APIs a platform's own site uses
  (YouTube's InnerTube) are fine too, with an official fallback where one exists (core.md, "forever project").
  Feeds and APIs come first. Reading a platform's ordinary web pages (scraping) is a last resort, only with Luke's OK
  each time and a fallback (Luke, 2026-11-15): pages change shape without warning, and platforms block the address
  that scrapes, which after the move to a local server is his home connection.
- The default feed (SPEC-media-feed.md, Luke's yes 2026-11-16; ranked since SPEC-media-feed-v2.md, "All A" 2026-11-17):
  /media with nothing searched ranks every saved row, YOUR YOUTUBE, DISCOVER, people's picks and reading against a profile of
  every signal the reader may already read (`app/lib/web/feed-profile.ts`, `feed-rank.ts`), in screens of 12 with variety
  limits and a why-line under each row; scores never leave the ranker. The reading (papers, news, long reads,
  tech links) is read live by `/api/web/brief` from the feeds listed in `app/lib/web/brief/feeds.ts`, never stored;
  Hacker News and Lobsters rows link to the story's own site (his decision 2A, the one open-link exception).
- Curating the feed (Luke, 2026-12-20: "im shown 50 results and i click the ones that i think need to be investigasted, ones i think should not
  show up, and ones that i think are positive"): `/admin/curate`, his account only, shows his own default feed 50 at a time. His marks are a
  file on SERVER, `I:\DEBASER\media-curation\marks.json` (no database): read it before changing the ranker. HIDE takes a result out of
  everybody's default feed, never out of a search; GOOD and INVESTIGATE change nothing by themselves (`app/lib/web/curation/`).
- Pictures the feed came without (Luke, 2026-12-17: "scrape a thumbnail one way or another for most things"; box: "Yes, all stories
  (Recommended)", "Yes, show the wave (Recommended)", "Yes, with a label (Recommended)"): SERVER opens each linked story once, in the
  background, for the share picture its page names, and a sound with no cover shows Freesound's drawing of its wave
  (`app/lib/web/pictures/`). A small copy is kept on `I:\DEBASER\media-pictures` and served from our own address; `off.txt` there
  switches a method off by name. The page sends item ids, never an address. GitHub's drawn cards are refused: they show star counts.
- Remote fetches from the server go through `app/lib/web/safe-fetch.ts`. Browser code may fetch outside sites
  directly too (Luke lifted the server-only rule, 2026-11-11), but never imports the server's fetching code, which
  sits beside the keys (`scripts/check-web-types.cjs` holds that). Third-party text is
  rendered as plain text, never as HTML. Adding a platform: `.claude/skills/add-web-adapter`.
- /media is open to everyone since 2026-11-09 (Luke: "Everything"; it was signed-in only before): signed out, the stream,
  search, KINO, friends' servers, DISCOVER and RECOMMENDED all show, the WEB routes answer, and visitors may read those
  tables (`20261109003047_media_open_to_visitors.sql`). RECOMMENDED shows visitors no names (ANON). What saves to an
  account still needs one (RECOMMEND, stream rooms, YOUR YOUTUBE, DISCOVER presets); `Temp/check-media-visitors.cjs`
  asks live that those still refuse a visitor.
- DEBASER.SITE: the catalogue of the site's own files, FILES at /files, is one of this page's servers. It was MEDIA at
  /media until 2026-11-04 (its `key` in the nav and `app/lib/media/` keep that name), and its old `/media?kind=`, `?cat=`
  and `?tag=` addresses redirect to /files. A search with SOURCE ALL lists the site's own files it finds first, playing as the catalogue does
  (`app/lib/web/site-server.ts`, `WebSiteFiles.tsx`); read in the browser, never saved into the WEB stream.
- A KINO row and a server's row have a WATCH key listing every way to watch: friends' servers by TMDB number, free copies, and free services from TMDB, credited to JustWatch while they show
  (SPEC-kino-sources.md). A copy is marked PUBLIC DOMAIN only when Wikidata says so (Luke, 2026-11-06).
- Live streams (SPEC-live-streams.md, Luke's OK 2026-11-17): Twitch is a source (`search/providers/twitch.ts`: Twitch's official
  API with his app keys `TWITCH_CLIENT_ID`/`TWITCH_CLIENT_SECRET` first, Twitch's own site API, keyless, as the fallback) and
  YouTube's lives are no longer skipped. A live is read live (`/api/web/live`, kept a minute on the server) and never saved;
  the `[ ● LIVE ]` key (`is:live`) shows only what is on now, the site's own live rooms first. Lives play in the platforms'
  own players in a room; their raw streams are never played by us. Viewer counts may order POPULAR on the server only;
  Twitch's own player overlay showing one while paused or hovered is Twitch's, kept (Luke, 2026-11-17: "Keep it").
- Luke's own and his friends' media servers are allowed sources, with no list file (any title by its TMDB number, at once) or read from each server's list file
  (`app/lib/web/media-servers.ts`; friends' side: `docs/media-server-setup.md`). Each video plays from the
  server's own player today. In a room, LUKE'S SERVER's player is driven like YouTube's (Luke, 2026-11-27, 3A): the bridge on
  SERVER adds a small script to Jellyfin's page that takes play, pause and jumps from debaser.site only
  (`app/lib/watch/jellyfin-player.ts`; off switch `G:\MEDIA-HOST\debaser-bridge\remote.off`), else PLAY FOR ALL as before. TMDB details (server-side, `TMDB_READ_TOKEN`) never include ratings, votes or popularity.
