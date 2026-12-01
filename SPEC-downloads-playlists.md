# SPEC: downloads and playlists (Luke, 2026-12-01; cards R1201-41, R1201-42, R1201-43)

Three parts built in seven small pushes, one after another, in the downloads-playlists lane. Each push is proved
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

Defaults taken (no question; any can be changed by a word from Luke):
- Downloads pass through SERVER and nothing is kept (as the reader's EPUB route: `private, no-store`, nothing on disk
  but yt-dlp's own temporary file, deleted when the answer ends).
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
  (30 min), output to a temporary folder `C:\DEBASER-TOOLS\tmp\` streamed to the answer and deleted after.
- Self-update held: the site never runs `yt-dlp -U`. `npm run tools:update` (a script, run by a session on the
  coordinator's word) fetches the newest release, checks the checksum, keeps the previous copy as `yt-dlp.prev.exe` to
  go back to, and writes the line in INSTALLED.txt. When YouTube downloads start failing with yt-dlp's "update"
  message, the route logs it and the STATE line says so; a scheduled weekly update would be a standing task on SERVER,
  so it is only added if Luke asks for it.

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

## Build order (one push each; every shared file named for the coordinator's clash check)
1. PLAYLISTS shelf (owner's view, then PUBLIC/PRIVATE once the migration is live). New: `ProfilePlaylists.tsx`,
   migration. Shared: `PublicProfileWindow.tsx` (one line beside ProfileLetters), `app/lib/audio/library.ts`,
   `mock-music-repository.ts`, `supabase-music-repository.ts`, `repository.ts` (music lane: QueuePlaylists'
   PLAY/QUEUE logic is imported, not changed). Proof: `scripts/check-playlists-shelf.cjs` on the mock repository
   (another account reads public only; owner reads all; switch flips), a local drive of a profile at 1440 and one look
   at 390. The migration: `db:push:dry` output read, then `db:push`, then a live read-only select of the column.
2. DOWNLOAD, the no-install kinds. New: `download-plan.ts`, `download-member.ts`, `app/api/web/download/route.ts`,
   `WebDownloadKey.tsx`, `scripts/check-web-download.cjs`. Shared: `WebRowKeys.tsx`, `WebMediaRow.tsx` (MEDIA/STARFIELD
   lane), `app/api/web/book/epub/route.ts` (an `attachment` option only). Proof: the check (plan per kind; route with
   no session, an anonymous one and a fake valid one through an injected verifier: 401, 401, 200; headers; refusals),
   and a local drive with mock auth signed out (no key) and signed in (key, a file from a local fake file host saved).
3. DOWNLOAD via yt-dlp and FFmpeg, and LUKE'S SERVER (Jellyfin half waits for his setting). New: `download-tools.ts`,
   `download-ytdlp.ts`, `download-jellyfin.ts`, `scripts/tools-update.cjs` (`npm run tools:update` in package.json:
   shared). Install of the two tools on the coordinator's word. Proof: the check with the tools absent ("not set up"
   answer) and present; a local dev server on SERVER downloading a short public-domain YouTube video as VIDEO, AUDIO
   and MP3; the BUSY guard.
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
   Proof: the check (m3u8 shape; zip lists, MISSING.txt) and a local drive saving both.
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
