# SPEC: downloads and playlists (Luke, 2026-12-01; cards R1201-41, R1201-42, R1201-43, R1201-44)

Four parts built in seven small pushes, one after another, in the downloads-playlists lane. Each push is proved
locally on mock data first, then goes live through the house loop. REUSE CARDS (the research behind this):
`I:\DEBASER\sessions\reuse-cards\R1201-41.md`, `R1201-42.md`, `R1201-43.md` (committed under `docs/catalogue/cards/`
with the first push that uses each).

## What Luke asked for (2026-12-01, word for word)
"next work on the ability to download any media visible through the site, in the media tab this will be under the
expandable options under any content served,  in your profile near letters, add a store for playlists, you can now also
import playlists from other platforms, if its something like spotify use a pristine alogrithm to find the alternatives,
list them and give options on which to include, with the ability to play each to choose one, make the list orgaNised
and neatly sectioned for eahc while stilly being user friednly and aesthettic, imported playlists are customizable from
the whole process . also downloadable."

## Decisions (Luke, 2026-12-01, through the coordinator, word for word)
1. Who may press DOWNLOAD under a MEDIA item: **"Signed-in members (Recommended)"**. Visitors see no key; the route
   refuses anyone without a signed-in, non-anonymous session.
2. Tools on SERVER: **"Both (Recommended)"**: yt-dlp (github.com/yt-dlp/yt-dlp) and FFmpeg (the gyan.dev Windows
   build), so YouTube (HD video or audio, MP3 too), Vimeo and Twitch past broadcasts download as well.
3. Films and shows on LUKE'S SERVER (his Jellyfin): **"Yes, same as the rest"** (not the recommendation). How it is
   done, and the media-server setting that has to change, are below ("Jellyfin"); that setting is his.
4. Playlists on the profile beside LETTERS: **"Private or public each (Recommended)"**: each playlist PRIVATE or
   PUBLIC by its owner's choice, private to start, like LETTERS. His OK for exactly one database change (below).
5. Reading a Spotify or Apple Music playlist: **"Both"**: the pasted link first (SERVER reads the public embed page:
   his page-reading OK for Spotify's public embed page, and Apple Music's public playlist page); the DEBASER extension
   when the link can't. Pasting a list of names, uploading a CSV and YouTube playlist links work in every case.
6. Where alternatives come from, and how many: **"All five, best 3 (Recommended)"**: YouTube Music, YouTube, Internet
   Archive, his Jellyfin music, the site's own songs; the best 3 show in each song's section with PLAY, MORE shows up
   to 8.
7. DOWNLOAD on a playlist: **"A choice of both (Recommended)"**: a playlist file, or a zip of the songs.
8. A DOWNLOADS window (card R1201-44, Luke ~22:57Z, typed to the coordinator): **"also for downloads give a downloads
   tab accessable with ctrl j, and on the side bar"**. See part 4.
9. Jellyfin downloads (Luke, 2026-12-04, through the coordinator, word for word; see "Jellyfin"):
   - Q1, who makes the hidden user, and when: **"Later, not now"**. Push 3 is YouTube, Vimeo and Twitch only; LUKE'S
     SERVER rows keep `DOWNLOADS FROM LUKE'S SERVER AREN'T SWITCHED ON YET.`, and no double-click file is written yet.
   - Q2, which libraries members may download from: **"Films, shows, music (Recommended)"**.
   - Q3, what the site uses to ask Jellyfin for files: **"Hidden user's token (Recommended)"**.
   - Q4, how the token gets into the site's settings on SERVER: **"Double-click file (Recommended)"**.

Defaults taken (no question; any can be changed by a word from Luke):
- Downloads pass through SERVER and nothing is kept (as the reader's EPUB route: `private, no-store`, nothing on disk
  but a slow job's finished file, kept in `C:\DEBASER-TOOLS\tmp\` until fetched or 30 minutes: part 4).
- The import window is for signed-in accounts (saving needs one). An import in progress is kept in that browser
  (idb-keyval) until SAVE, so nothing half-done reaches the database.
- One film or show download at a time per account (the guard for his upload): a second press answers
  `BUSY: ONE FILM AT A TIME. YOUR LAST ONE IS STILL GOING.` Songs and short videos: up to 3 at a time per account.
- Counts, likes, views and ratings are never shown (media.md); a match shows a plain reason line, never a score.

## What already exists (reused, not rebuilt)
- Playlists: table `music_playlists` (`20260930000025_music_library.sql`), owner-only, items in a jsonb list that
  already holds any song or video (`PlaylistItem.link`, a `WatchLink`). Types `app/lib/audio/library.ts`; repositories
  `mock-music-repository.ts`, `supabase-music-repository.ts`; PLAY / QUEUE and live-room rules in
  `app/components/QueuePlaylists.tsx`; `[ + PLAYLIST ]` (`AddToPlaylistKey.tsx`, `app/lib/audio/playlist-adding.ts`).
- LETTERS on the profile (`ProfileLetters.tsx`, `app/lib/letters/*`, `is_public`): the pattern for the shelf.
- MEDIA's opened area: `MoreArrow` / `MoreKeys` in `app/components/WebRowKeys.tsx`, drawn by `WebMediaRow.tsx`.
- File finders: `app/lib/web/audio-files.ts` (Internet Archive, podcast, Openverse, LibriVox), `series-files.ts`
  (Archive video), the reader's `app/api/web/book/epub/route.ts` (books, streamed, Range slices), `site-server.ts`
  (FILES), PeerTube's own API. Server fetches: `app/lib/web/safe-fetch.ts`.
- `app/api/extension/zip/route.ts`: the attachment headers. Zip writers: `app/lib/animate/zip.ts` (browser),
  `app/lib/seeing/server/extension-files.ts` `zipOf` (server).
- Keyless YouTube search: `app/lib/web/search/providers/youtube-innertube.ts`. YouTube playlists:
  `app/lib/watch/series.ts`, `series-files.ts`. Archive search, Jellyfin titles (`media-servers.ts`), site songs.
- Member check pattern: `app/api/web/youtube/mine/route.ts` (Bearer session -> `auth.getUser`, anonymous refused).

## Part 1 (R1201-42): PLAYLISTS on the profile
What Luke sees: under LETTERS on a profile, a PLAYLISTS shelf. Each playlist is a row: its name, how many songs, PUBLIC
or PRIVATE (owner only), and `[ ▾ ]` to open it: its songs in order, each with PLAY; the playlist with `[ PLAY ]`
(replaces the queue, with the same REPLACE? confirm as the QUEUE window) and `[ QUEUE ]` (adds to the end). The owner
also has `[ IMPORT A PLAYLIST ]` (part 3), `[ DOWNLOAD ]` (part 3, push 7) and the PUBLIC / PRIVATE switch. On someone
else's profile only their PUBLIC playlists show, and no shelf at all when they have none.

The database change (Luke's OK, decision 4; exactly this and nothing else):
- Migration `<stamp>_playlists_public.sql`: `alter table public.music_playlists add column if not exists is_public
  boolean not null default false;` (off for every existing playlist), and a policy dropped and re-created by name:
  "public playlists readable by anyone" `for select using (is_public)`. The owner policies stay as they are: only the
  owner writes, changes or removes. Nothing deleted or altered. Re-runnable. `npm run db:push:dry`, then
  `npm run db:push`, in its own push.
- Code: `isPublic` on `Playlist`; `listPublicPlaylists(ownerId)` and `setPlaylistPublic(...)` in both repositories;
  the mock keeps the same rule (another account reads only public ones).

## Part 2 (R1201-41): DOWNLOAD under every MEDIA item
What Luke sees: signed in, the opened area under a MEDIA row or card has `[ DOWNLOAD ]`. Where an item has a choice it
unfolds `[ VIDEO ]` / `[ AUDIO ]` (and `[ MP3 ]` for YouTube audio). The browser's own download starts; the key reads
`DOWNLOADING…`, then `SAVED ✓`, or says why not in one plain line (`THIS ONE CAN'T BE DOWNLOADED: IT'S LIVE.`,
`YOUTUBE REFUSED THE SERVER JUST NOW: TRY AGAIN LATER.`, `BUSY: …`). Signed out: no key.

Per kind (`app/lib/web/download-plan.ts`, pure, the single source of what can be downloaded and as what):
| Kind | How | Push |
|---|---|---|
| Internet Archive, podcast, Openverse, LibriVox, Wikimedia Commons | the platform's own file (existing finders), streamed with `Content-Disposition: attachment` | 2 |
| PeerTube | the instance's own download address from its API, when the instance allows downloads; otherwise yt-dlp | 2 (3) |
| Books (Gutenberg, Archive, Standard Ebooks, LibGen, IPFS) | the reader's existing EPUB/PDF pass-through, whole, as a file | 2 |
| The site's own files (FILES) | their storage address | 2 |
| YouTube | yt-dlp: VIDEO (best up to 1080p, merged by FFmpeg into MP4), AUDIO (original m4a/opus), MP3 (FFmpeg) | 3 |
| Vimeo, Twitch past broadcasts | yt-dlp | 3 |
| Twitch lives, YouTube lives | none: the key says it is live | 2 |
| LUKE'S SERVER (Jellyfin) and friends' servers | see "Jellyfin" | 3 |
| Reading rows (papers, news, long reads, tech) | none (not media); a paper's own PDF where the feed gives one | 2 |

The route: `app/api/web/download/route.ts`, POST with the item's kind and id (never a raw address: the server rebuilds
every address from a validated id, as the other WEB routes do). Signed-in only (decision 1): no Bearer session, an
invalid one, or an anonymous one answers 401 `SIGN IN TO DOWNLOAD.` before anything is fetched. Answers `private,
no-store`, a safe file name (title + extension, cleaned), the platform's length where known. Per-account limits as in
the defaults. A size cap per file (films excepted, see Jellyfin): 4 GB.

The tools (push 3; installed only then, on the coordinator's word):
- Where: `C:\DEBASER-TOOLS\yt-dlp\yt-dlp.exe` and `C:\DEBASER-TOOLS\ffmpeg\bin\ffmpeg.exe` on SERVER (outside the
  site's build folders, outside `G:\DEBASER-HOST` and `G:\MEDIA-HOST`, so nothing there changes and no rebuild wipes
  them). The site finds them at those fixed paths (`app/lib/web/download-tools.ts`); `YTDLP_PATH` / `FFMPEG_PATH` may
  override them, but setting those in the site's settings file under `G:\DEBASER-HOST` is Luke's word, so the build
  does not rely on it.
- Where from, checked: yt-dlp's `yt-dlp.exe` from its GitHub release, checked against that release's `SHA2-256SUMS`;
  FFmpeg's "release essentials" zip from gyan.dev, checked against the `.sha256` file gyan.dev publishes beside it. A
  file whose checksum does not match is deleted and not used. Name, version, source, size and checksum go into
  `C:\DEBASER-TOOLS\INSTALLED.txt` and the report.
- Not installed (or a checksum failed): YouTube, Vimeo and Twitch rows answer `DOWNLOADS FROM YOUTUBE AREN'T SET UP ON
  THIS SERVER YET.`; the other kinds work as before. A check proves this answer with the tools absent.
- How yt-dlp is run: a fixed argument list (no shell), the video id validated first, one job per call, a time limit
  (30 min), output to `C:\DEBASER-TOOLS\tmp\` as a job (part 4: progress, then one fetch), deleted once fetched or after
  30 minutes.
- Self-update held: the site never runs `yt-dlp -U`. `npm run tools:update` (a script, run by a session on the
  coordinator's word) fetches the newest release, checks the checksum, keeps the previous copy as `yt-dlp.prev.exe` to
  go back to, and writes the line in INSTALLED.txt. When YouTube downloads start failing with yt-dlp's "update"
  message, the route logs it and the STATE line says so; a scheduled weekly update would be a standing task on SERVER,
  so it is only added if Luke asks for it.
- As built (push 3, 2026-12-04): installed on Luke's "Yes, install both (Recommended)" (yt-dlp 2026.11.23, FFmpeg 9.1
  essentials, both checksums matched). A YouTube, Vimeo or Twitch row offers VIDEO (up to 1080p, MP4), AUDIO (as it
  comes, M4A first) and MP3. The press starts a job (`download-jobs.ts`); `GET /api/web/download/jobs?job=` answers how
  far, and READY answers the same once-only ticket and claim cookie as a straight download, so the finished file counts
  in the account's two and is deleted once fetched. Two jobs being made at a time per account and three on the server
  (SERVER's processor is the slow part; a default anyone can change). YouTube's player is read with SERVER's own Node
  (`--js-runtimes node:<path>`). The page asks once a second from the press until the job ends; a job still going when
  the page closed is picked up again when its line shows in the DOWNLOADS window. Another tab asking after the file
  went hears it was handed over (its line says sent, not lost); a server hiccup while watching is asked again; a ticket
  that dies before its first byte puts the file back for the next ask. Not in push 3: the percentage on the
  side panel's DOWNLOADS key (`DesktopSidebar.tsx` is FRONTEND's file: the MEDIA row's DOWNLOAD key and the DOWNLOADS window show it today).

Jellyfin (decision 3; push 3, after his setting):
- Today the bridge's Guest is "can't download" (`G:\MEDIA-HOST\HOW-TO.txt`), and Guest is open to anyone who finds
  media.debaser.site, so switching Guest's downloads on would open downloads to everyone, not members.
- The design: a separate Jellyfin user (say `debaser-downloads`), hidden, not an admin, libraries Movies, Shows and
  Music, with **"Allow media downloading"** on; the site's route (members only) asks Jellyfin on SERVER itself
  (`127.0.0.1:8096`, `/Items/<id>/Download`) with that user's access key, and streams the file. The key is a secret: it
  goes into SERVER's site settings only.
- What has to change on his media server, his to do or OK (asked through the coordinator; nothing under
  `G:\MEDIA-HOST` is touched by this lane): (a) that user created in Jellyfin's dashboard with "Allow media
  downloading" on, (b) an access key for it, (c) the key placed in the site's settings under `G:\DEBASER-HOST` (his
  word). Until then LUKE'S SERVER rows answer `DOWNLOADS FROM LUKE'S SERVER AREN'T SWITCHED ON YET.`
- The guard: one film or show at a time per account (`BUSY`), as a default he can change. Friends' servers: a friend's
  Jellyfin needs the same from that friend; until then their rows say so.

## Part 3 (R1201-43): importing playlists
What Luke sees: `[ IMPORT A PLAYLIST ]` on his PLAYLISTS shelf opens the IMPORT window.
1. FROM: paste a link (Spotify, Apple Music, YouTube or YouTube Music playlist), paste lines ("Artist - Title", one per
   line), or upload a CSV (Exportify and the like). The window shows what it read: the list's name and its songs.
2. MATCHING: one section per song, in the playlist's order. The section's head is the original (title, artist,
   album, length). Under it the best 3 versions that play here, each a line with its source (YOUTUBE MUSIC, YOUTUBE,
   INTERNET ARCHIVE, LUKE'S SERVER, DEBASER), its length, a reason line ("SAME LENGTH · OFFICIAL AUDIO"), `[ ▶ PLAY ]`
   and `[ PICK ]`; the best is picked to start. `[ MORE ]` shows up to 8. Each section has INCLUDE / SKIP. A song with
   nothing found says so and can be searched by hand in the section. Sections fill in as matches arrive; the head of
   the window shows how far it has got (`MATCHED 34 OF 120`).
3. Changing it all through (decision "customizable from the whole process"): at any step rename the list, reorder
   sections (drag or ▲▼), skip or include, re-pick, search by hand, add a song. The draft stays in the browser (closing
   the window keeps it; `[ START OVER ]` drops it).
4. `[ SAVE PLAYLIST ]` saves it to the account (private to start), each item a `WatchLink` with the original's title
   and artist kept beside it in the item. A saved playlist can be opened in the IMPORT window again to re-pick.

The matcher (the "pristine algorithm"): spotDL's scoring idea (MIT; credited in a comment, no code copied wholesale),
in `app/lib/playlists/match.ts`, pure: titles normalised (case, brackets, "Remastered", "feat.", "Live" kept apart),
artist and album compared, length difference weighed (within 3 s best, over 15 s marked), "song" results and official
channels preferred, ISRC used when a source gives one. Sources asked by `app/lib/playlists/match-sources.ts` (server):
YouTube Music (a WEB_REMIX client entry beside the existing InnerTube search), YouTube (existing), Internet Archive
(existing), his Jellyfin music, the site's songs. `app/api/playlists/match/route.ts`: signed-in only, songs in
batches, a rate limit, answers kept a short while in memory, nothing stored.

Reading a Spotify / Apple Music link (decision 5):
- The link: SERVER reads the public embed page (`open.spotify.com/embed/playlist/<id>`) through `safe-fetch`, and
  Apple Music's public playlist page, for the list's name and songs (`app/lib/playlists/read-spotify.ts`,
  `read-apple.ts`). Said once: these pages change shape without warning; the embed may list only the first 100 songs.
  When it can't (a private list, a changed page, a longer list), the window says so and offers the extension or a CSV.
- The extension: a hand-off to the UP NEXT lane (`extension/**`), as YOUR YOUTUBE's READ key (step 9) did: on its SITES
  page `LET IT READ SPOTIFY.COM` (and `MUSIC.APPLE.COM`), then a press on the playlist page sends the site the list's
  name and songs only, and keeps nothing. **No new host permission in the manifest**: `optional_host_permissions`
  already holds `https://*/*`, so the browser asks for that one site at the press, as it does for youtube.com. The
  page half (receiving the list) is this lane's; the extension half is UP NEXT's, built from a short brief.

DOWNLOAD on a playlist (decision 7, push 7): `[ DOWNLOAD ]` unfolds `[ PLAYLIST FILE ]` (an `.m3u8` with each song's
title and its address, instant; plus a plain `.txt` list inside the same press) and `[ ZIP OF THE SONGS ]` (SERVER
fetches each song as AUDIO through part 2's route, one at a time, and streams a zip; the window shows how far it has
got; a song that can't be fetched is listed in a `MISSING.txt` inside the zip).
- As built (IMPORT 1, build 4, 2026-12-04): FROM reads pasted lines ("Artist - Title", "Title by Artist", tab-copied
  rows, a length at the end), `.m3u` / `.m3u8`, a CSV or TSV with a header (Exportify's columns; its Popularity column is
  never read), and YouTube / YouTube Music playlist links (through the series route MEDIA's stream rooms use: each video
  starts as its own section, picked, `FROM THE PLAYLIST`). Up to 500 songs. A Spotify or Apple Music link says it comes
  later and points at Exportify (build 6). The matcher is spotDL's `matching.py` (v4.6.0, 58ced9a, MIT) carried to
  TypeScript in `match.ts`, with its adaptations in the file's header: no views bonus (MEDIA never weighs popularity), no
  album or ISRC yet, an "Artist - Topic" upload counts as spotDL's verified song, a plain video has no artists of its own
  (its channel is only the fallback). Only YouTube is asked in this build (InnerTube search, live streams left out); the
  other sources are build 5. `POST /api/playlists/match`: signed-in only, 6 songs a batch searched 3 at a time, 30
  batches a minute an account and 90 for the server, answers kept half an hour in memory, nothing stored. RE-PICK shows
  on a playlist with imported songs and keeps its other songs (site songs, other links) at the end. A name already used
  is refused at SAVE (a playlist's address is made from its name, so it would replace that list). Proof:
  `check-playlist-import` (110), 23 planted bugs red (`Temp/playlist-import-red.cjs`), `scripts/drive-playlist-import.cjs`
  (9 steps, the match route answered by the drive).
- As built (IMPORT 2, build 5, 2026-12-04): each song is also looked for on YouTube Music (InnerTube WEB_REMIX, its
  songs shelf: title, artists, album, length; the plays column never read; `source-youtube-music.ts`), the Internet
  Archive (Advanced Search, then the top 3 items' files through MEDIA's audio reader: one candidate per titled file,
  played from the site's own `/api/web/audio/internet_archive/...`; `source-archive.ts`) and the site's own songs
  (matched in the browser from the music shelf, `source-debaser.ts`). Server sources are asked at once, each with its own
  deadline (YouTube Music 8 s, YouTube 8 s, Archive 10 s); a video both YouTube sources found keeps YouTube Music's row.
  A song is FAILED (MATCH AGAIN) when nothing usable came back while a source failed; NOTHING FOUND only when every
  source answered without it. A search by hand asks YouTube Music and YouTube only. Reasons add `SAME ALBUM`; a YouTube
  Music row is `OFFICIAL AUDIO`; a file is never called a video. An Archive or site pick is saved by its track id with a
  song link (no table change: it fits the items jsonb). Two adaptations past spotDL: a row that lists its artists and
  names the featured ones in its title is matched without that credit when the pasted title has none ("Daft Punk - Get
  Lucky"); a classical recording far from the given length is still refused (spotDL's length rule). Jellyfin is left
  out (Luke, 2026-12-04: "Later, not now"). Proof: `check-playlist-import` (167), 12 planted bugs red
  (`Temp/ip2-redgreen.cjs`), the drive's step j (14 steps), and real answers on a local dev server as TEST ACCOUNT A
  (`Temp/ip2-real-proof.cjs`): 3 songs, 1.4 s a batch, 0.2 s asked again.
- As built (links, build 6, 2026-12-04): a pasted `open.spotify.com/playlist|album/...` (also its `intl-xx` and embed
  forms and `spotify:playlist:` addresses) or `music.apple.com/<cc>/playlist|album/...` link is checked in the browser
  (`pageLinkOf`) and only its parts go to `POST /api/playlists/read` (`read-route.ts`), which builds the page's address
  from them. One reader file, `read-pages.ts`, not the two named above: Spotify's embed page `__NEXT_DATA__` (the reading
  spotify-url-info does, MIT, ported with credit, not installed: title, artists, length, explicit; the embed gives no
  album), Apple's page `serialized-server-data` (artists from their links, album, length, explicit; the popularity mark
  never read), and Apple's schema.org block as a THIN fallback (titles and lengths, no artists; the window says matches
  may be looser). Spotify's embed lists 100 songs at most: a 100-song read is marked partial, and an Apple list longer
  than its page is marked partial with its own count; the window's note says how many were read and to add the rest by
  hand or a CSV. Signed-in only, 10 lists a minute an account and 30 for the server, a list kept 10 minutes in memory,
  redirects followed only on the platform's own host, nothing stored. A song link, a short `spotify.link`, a private or
  gone list, a changed page and a platform that doesn't answer each say so and end with the paste way (lines or a CSV).
  FROM says once that both are the platforms' own pages, which can change without warning. The extension half is a
  brief for the BROWSER lane (the notes folder's `extension-playlist-read-brief.md`, routed by the coordinator after the
  store uploads); no extension file changed. Proof: `check-playlist-import` (225, fixtures cut from the real pages),
  12 planted bugs red (`Temp/ip6-redgreen.cjs`), the drive's step k, and real answers on a local dev server as TEST
  ACCOUNT A (`Temp/ip6-real-proof.cjs`): Today's Top Hits 50 songs in 0.26 s, All Out 80s 100 of 150 (PARTIAL) in
  0.29 s, Apple Today's Hits 50 in 1.3 s, Apple '80s Hits Essentials 100 in 0.9 s, each 0.16 s asked again; the first
  three songs then matched through the match route in 2.4 s (two YouTube Music rows at 100, one YouTube video at 93).
- As built (playlist download, build 7, 2026-12-05; decision 7, "A choice of both (Recommended)"): `[ DOWNLOAD ]` on a
  playlist (`PlaylistDownload.tsx`) offers the playlist file (`.m3u8`, each song's own link) and a plain text list, both
  made in the page (`export.ts`), and a zip made on SERVER (`POST /api/playlists/zip`, `zip-route.ts`, `zip-job.ts`,
  `zip-file.ts`): one song at a time (YouTube by yt-dlp as audio, an Internet Archive file, a song from the site's own
  `mp3` bucket only), `ZIPPING SONG n OF m`, then a stored zip (no squeezing: the songs are already compressed) holding
  the songs numbered in order, the playlist's own `.m3u8` pointing at them, and `MISSING.txt` naming every song left out
  and why. No package added (Node's own `zlib.crc32` and streams). Limits: 50 songs a zip (a longer list zips in parts
  of 50, picked in the menu: about 10 minutes and a few hundred MB each, inside the 30-minute job limit), one zip at a
  time an account (`ONE ZIP AT A TIME`) and inside the existing 2 jobs an account and 3 on the server, 10 presses a
  minute, 300 MB a song, 3.5 GB a zip, the 20 GB folder cap. Every song is checked again on the server; a site song
  must come from the configured storage host's `mp3` bucket. A zip stops cleanly: the page that pressed it sends STOP
  when it closes (`keepalive`; not on the back/forward cache), a zip no page has asked about for 90 s stops by itself,
  and a stop kills yt-dlp's whole process tree and deletes its part-files. Proof: `check-playlist-download` (93), 19
  planted bugs red (`Temp/ip7-redgreen.cjs`), the drive's step l (20 passed), and on a local dev server on SERVER as
  TEST ACCOUNT A (`Temp/ip7-real-proof.cjs`): five songs (two CC BY Blender films, a LibriVox file, a site song, one
  made to fail) READY in 22.8 s, 43.2 MB, CRCs right, the failed one in MISSING.txt; SERVER's CPU averaged 61%, peak
  90%; a second zip refused; a zip stopped mid-song left no yt-dlp and no files. Two bugs found on the way and fixed:
  the site's own storage (`api.debaser.site`) was refused by the fetch guard as "the site's own name", and a stopped
  song's half file was left behind.

## Part 4 (R1201-44): the DOWNLOADS window, Ctrl+J and the side bar
What Luke sees: signed in, a `DOWNLOADS` key on the side panel's shelf, under HISTORY (the same kind of switch as
QUEUE, HISTORY and DESK: press to open, press again to close), and Ctrl+J from anywhere on the site doing the same. The
window lists what this person has downloaded through the site in this browser, newest first: the title, where from
(YOUTUBE, INTERNET ARCHIVE, LUKE'S SERVER, a playlist's name...), as what (VIDEO, AUDIO, MP3, EPUB, PLAYLIST FILE, ZIP),
when, and its state. Each line has `[ FETCH AGAIN ]` and `[ × ]` (clears the line, never a file on the computer); the
window has `[ CLEAR ALL ]` (with the site's confirm key). A line for something on MEDIA opens that item. Empty, it says
`NOTHING DOWNLOADED THROUGH THE SITE IN THIS BROWSER YET.`

States, honestly told:
- Straight from the platform (Internet Archive, podcasts, books, FILES...): `SENT TO YOUR BROWSER ✓`, then the browser's
  own download bar shows how far the transfer is. The page cannot see the browser's own progress, so it does not guess.
- Slow ones made on SERVER first (a yt-dlp fetch, an MP3, a film from LUKE'S SERVER, a playlist zip): a bar and words
  from the job itself (`FETCHING FROM YOUTUBE 41%`, `MAKING THE MP3`, `ZIPPING SONG 12 OF 40`), then `READY` and the
  browser's own download starts by itself; `FAILED: <one plain line>` with FETCH AGAIN. This needs the route as two
  steps: start a job (answers a job number at once), ask how far it is (every second while the window or the key is
  showing), fetch the finished file once (attachment). The finished file waits in `C:\DEBASER-TOOLS\tmp\` until fetched
  or 30 minutes, then is deleted (the only thing ever kept, and only that long; accepted by the coordinator,
  2026-12-01 23:03Z). The folder is emptied of anything older than 30 minutes whenever a job starts and when the site
  starts (no scheduled task). Its size is capped (20 GB, all jobs together, a default Luke can change): a job that would
  pass it answers `BUSY: THE SERVER IS FULL OF DOWNLOADS RIGHT NOW. TRY AGAIN IN A FEW MINUTES.` Jobs live in the server's memory, are
  answered only to the account that started them, and go if SERVER restarts (the line then says `LOST WHEN THE SERVER
  RESTARTED: FETCH AGAIN`).

Where the list is kept (the coordinator's default, kept): **in this browser only** (idb-keyval, already installed),
under the signed-in account's id, so another account on the same computer sees its own list only; at most 500 lines,
the oldest dropped. No table, no database change. It matches what the files themselves are: on this computer. (Following
the account to other devices would need a new table: a question for Luke only if he asks for it.)

Signed-in members only (decision 1): signed out there is no shelf key, Ctrl+J is left to the browser, and the job and
status routes refuse without a session as the download route does (proved the same way, by the injected check).

Ctrl+J (said to Luke once by the coordinator):
- Chrome and Edge (Windows), in a tab and in the installed app window: Ctrl+J is the browser's own downloads shortcut but
  not one of the few a page is refused (those are new tab, new window, close tab and the like), so the page takes it
  (`preventDefault` on keydown) and opens DOWNLOADS instead of the browser's list. Firefox: also a shortcut pages may take,
  by default. Each is proved by a drive at build (Chromium via Playwright; Firefox via the Firefox driver,
  `scripts/marionette.cjs`); a browser that does not hand the page the key opens its own downloads list as before, and
  the shelf key is the way there. Safari / Mac: Cmd+J is also taken (Cmd+J is "jump to selection" there); not tested
  (desktop Windows first).
- What is given up: on debaser.site, Ctrl+J no longer opens the browser's own downloads list; the browser's menu still
  does, and the DOWNLOADS window says so in one line (`THE BROWSER'S OWN LIST: ITS ⋯ MENU, DOWNLOADS`).
- Not taken on pages that keep their own keys (the beat box, the workbench, `data-own-undo`), as Ctrl+K is not; taken
  while typing in a box (Ctrl+J types nothing there).

Reused: the window-state slot (`app/lib/ui/window-slot.ts`, as `app/lib/history/history-window.ts`), the shelf key
(`ShelfKey` in `DesktopSidebar.tsx`, an item beside `SIDE_HISTORY` in `SiteNav.tsx`), the mark as a text glyph in
`app/lib/ui/icons.ts` (as `ICON_HISTORY = '◷'`; a typed character, not drawn art), the dockable window
(`DockWindow.tsx`), Ctrl+K's handler in `SearchWindow.tsx` (the pattern for Ctrl+J), the mount beside `<HistoryWindow />`
in `app/layout.tsx`, `ConfirmKey.tsx` for CLEAR ALL. New: `app/lib/downloads/downloads-window.ts`,
`app/lib/downloads/download-log.ts` (the browser list), `app/components/DownloadsWindow.tsx`. Shared (FRONTEND's lane:
the coordinator clears them): `SiteNav.tsx`, `DesktopSidebar.tsx`, `app/lib/ui/icons.ts`, `app/layout.tsx` (all four
cleared by FRONTEND, 2026-12-01 23:05Z; `app/layout.tsx` gets one FRONTEND comment line above `<CornerShelf />` within the
hour: rebase over it if it is in first).

Kept clear (FRONTEND, 2026-12-01 23:05Z): the DOWNLOADS window leaves no fixed tile near the bottom centre, where the
corner shelf (the room and window keys) stands 8px above the player bar, or 8px up from the bottom edge when the player
is folded. A job's progress shows in the window and on the shelf key, never as a toast or tile there.

## Build order (one push each; every shared file named for the coordinator's clash check)
1. PLAYLISTS shelf (owner's view, then PUBLIC/PRIVATE once the migration is live). New: `ProfilePlaylists.tsx`,
   migration. Shared: `PublicProfileWindow.tsx` (one line beside ProfileLetters), `app/lib/audio/library.ts`,
   `mock-music-repository.ts`, `supabase-music-repository.ts`, `repository.ts` (music lane: QueuePlaylists'
   PLAY/QUEUE logic is imported, not changed). Proof: `scripts/check-playlists-shelf.cjs` on the mock repository
   (another account reads public only; owner reads all; switch flips), a local drive of a profile at 1440 and one look
   at 390. The migration: `db:push:dry` output read, then `db:push`, then a live read-only select of the column.
2. DOWNLOAD, the no-install kinds. New: `download-plan.ts`, `download-member.ts`, `app/api/web/download/route.ts`,
   `WebDownloadKey.tsx`, `scripts/check-web-download.cjs`. Shared: `WebRowKeys.tsx`, `WebMediaRow.tsx` (cleared by
   MEDIA/STARFIELD, 2026-12-01 23:00Z), `app/api/web/book/epub/route.ts` (an `attachment` option only).
   `check-media-list` holds four lines that must stay true: the key goes INSIDE the opened area, never before PLAY; in
   WebStream `<MoreArrow title={item.title} open={moreOpen}` comes after the `<SplitKey label={`Play or queue` line and
   `data-row-more>` after the arrow; `<MoreKeys title={item.title}>` appears exactly twice in WebMediaRow.tsx (KINO and
   server cards); there is no lone `<AddToLetterKey`. If the key needs one of those lines to change, the coordinator is
   told before the check is. Push 2 adds a route: lines to the coordinator and its reply before the push. Proof: the check (plan per kind; route with
   no session, an anonymous one and a fake valid one through an injected verifier: 401, 401, 200; headers; refusals),
   and a local drive with mock auth signed out (no key) and signed in (key, a file from a local fake file host saved).
   With it, part 4's first half: the DOWNLOADS window, the shelf key, Ctrl+J and the browser list (straight downloads
   only). New: `app/lib/downloads/*`, `DownloadsWindow.tsx`. Shared (FRONTEND's lane): `SiteNav.tsx`,
   `DesktopSidebar.tsx`, `app/lib/ui/icons.ts`, `app/layout.tsx`. Proof: a check on the list (per account, 500 cap,
   clear) and a drive: Ctrl+J opens and closes the window in Chromium and in Firefox (and does not open the browser's
   own list), signed out it is left to the browser, a download shows its line, FETCH AGAIN and × work.
3. DOWNLOAD via yt-dlp and FFmpeg, and LUKE'S SERVER (Jellyfin half waits for his setting). New: `download-tools.ts`,
   `download-ytdlp.ts`, `download-jellyfin.ts`, `scripts/tools-update.cjs` (`npm run tools:update` in package.json:
   shared). Install of the two tools on the coordinator's word. Proof: the check with the tools absent ("not set up"
   answer) and present; a local dev server on SERVER downloading a short public-domain YouTube video as VIDEO, AUDIO
   and MP3; the BUSY guard. With it, part 4's second half: jobs with progress in the DOWNLOADS window
   (`app/api/web/download/jobs/route.ts`, `download-jobs.ts`); proof adds a fake slow job in the check (start, progress,
   ready, one fetch, deleted after; another account refused) and the window's bar in the drive.
4. IMPORT 1: paste/CSV + YouTube links, YouTube matches, the sectioned review, edit, SAVE. New: `app/lib/playlists/*`
   (`import-parse.ts`, `match.ts`, `match-sources.ts`, `import-draft.ts`), `app/api/playlists/match/route.ts`,
   `PlaylistImportWindow.tsx`, `PlaylistImportSection.tsx`, `scripts/check-playlist-import.cjs`. Shared:
   `ProfilePlaylists.tsx` (own, from push 1). Proof: parse + scoring on fixed fixtures (including the known traps:
   remasters, live versions, covers, same title other artist), a local drive with a mocked match route.
5. IMPORT 2: the other four sources and the reason lines. Shared: `youtube-innertube.ts` (a YouTube Music client
   entry), `media-servers.ts` (read only, or a small search helper beside it). Proof: fixtures per source; drive.
6. Spotify / Apple Music links (server half) + the hand-off brief to UP NEXT for the extension half. New:
   `read-spotify.ts`, `read-apple.ts`. Shared: none in this lane; `extension/**` is UP NEXT's. Proof: saved copies of
   the two pages as fixtures (read once, live, by hand, then kept in the check), the "can't read this one" path.
7. PLAYLIST DOWNLOAD: playlist file, then zip. New: `app/lib/playlists/export.ts`, `app/api/playlists/zip/route.ts`.
   Proof: the check (m3u8 shape; zip lists, MISSING.txt) and a local drive saving both. The zip runs as a part 4 job
   (`ZIPPING SONG 12 OF 40` in DOWNLOADS); both forms get a line in the list.
Each push: `npm run verify`, `checks:changed`, capture + audit for visual pushes, commit, push to main,
`deploy-status`, `npm run read`, STATE line. Heavy steps through heavy-step (the PC first).

## Out of scope
- The phone layout (`app/m`): not broken at 390, no DOWNLOAD or IMPORT there yet (desktop first).
- Downloading in a stream room, in BROWSER, or from the music bar: MEDIA's items and playlists only for now.
- Writing a playlist back to Spotify or YouTube.
- Keeping downloaded files on SERVER, or adding them to Jellyfin.

## Still Luke's (asked through the coordinator when the push comes)
- Jellyfin: the `debaser-downloads` user with "Allow media downloading", its access key, and the key placed in the
  site's settings under `G:\DEBASER-HOST` (push 3).
- A weekly automatic yt-dlp update as a scheduled task, only if he wants it (otherwise sessions run `tools:update`).
