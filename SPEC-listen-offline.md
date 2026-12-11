# SPEC-listen-offline.md: keep songs and videos to play with no connection (card R1205-23)

DRAFT by DOWNLOADS, 2026-12-06, for coordinator-1206 to commit. Size L, area media (downloads, players). No database
change: everything kept lives in the person's own browser or folder; the server only does what DOWNLOAD already does.
Its sister card R1206-06 (other versions shown, the best playing) is its own short SPEC: `SPEC-playlist-versions.md`.

## Luke's words (2026-12-06 ~12:10Z, verbatim, to the five questions in downloads-r1205-23-questions.md)
"1a, but it can also be kept on their pc in their file system if they want to prevent wiping, 2everywhere that media is
including videos that are downloaded and music videos 3a 4 dont worry about these for now until we find a better way 5b
also regarding this i want you to make sure that the playlist infrastructure, ..." (the rest is R1206-06).

What each answer settles:
- Q1 1a: "Up to 2 GB, a size shown, FREE SPACE key": about 400 songs (the option's own figure); past that, the songs played longest ago go first,
  and the person is told. PLUS (his addition): KEEP ON THIS PC, a folder of their own choosing, so the browser clearing
  its space never loses them.
- Q2 "everywhere that media is including videos that are downloaded and music videos": not only the music bar; every
  player on the site plays the kept copy, and videos (music videos, any video DOWNLOAD fetches) can be kept and play
  offline too. This is newer than 3a's "a video link stays online only" (that was the option's wording): videos are
  keepable wherever DOWNLOAD can fetch them.
- Q3 3a: every song DOWNLOAD can already fetch (YouTube and YouTube Music through SERVER's yt-dlp job, the Internet
  Archive, Commons, Openverse, podcasts, LibriVox, PeerTube, the site's own shelves), and by Q2 their videos.
- Q4: SEND OUT shelved ("dont worry about these for now until we find a better way"): nothing built, nothing registered.
- Q5 5b (every signed-in member) is recorded for SEND OUT's return. Offline: every signed-in member gets it (downloads
  are for signed-in members: SPEC-downloads-playlists.md decision 1). Guests and visitors: no KEEP key.

## What there is today (scouted on main 45963a70)
- DOWNLOAD (R1201-41, pushes 2a/2b/3): files pass through `/api/web/download` (one-use ticket, every hop held to the
  platform's hosts); YouTube, Vimeo, Twitch are made on SERVER by yt-dlp jobs (`download-jobs.ts`, choices VIDEO, AUDIO,
  MP3), 2 at a time an account, 6 on the server, 4 GB and 60 minutes each. The playlist zip (build 7) fetches a list's
  songs one at a time the same way. The DOWNLOADS window lists this browser's downloads (Luke: "Keep this browser only").
- Big files in the browser: the animator keeps pictures in the Origin Private File System (OPFS,
  `navigator.storage.getDirectory`) with IndexedDB for the index and a fallback (`app/lib/animate/storage.ts`, a worker
  writes: `save.worker.ts`). A folder on the person's own computer: BROWSER's extension store asks for one with the File
  System Access picker and keeps the handle in IndexedDB (`app/lib/seeing/extension-store.ts`, `folderCanBePicked`).
- Players: the music bar is one `<audio>` above every page (`MusicPlayerProvider.tsx`); every video, YouTube or a file,
  plays in the one floating player (`FloatingPlayer.tsx`: a YouTube iframe, or a plain `<video>` for a file); MEDIA rows,
  the MEDIA window, profiles and playlists all play through those two. Stream rooms keep their own player.
- The service worker (`public/sw.js`) has no fetch handler and caches nothing, on purpose: today, with no connection the
  site does not open at all.

## The pushes
### Push 1: KEEP OFFLINE (the keep, in this browser)
- `[ KEEP OFFLINE ]` beside `[ DOWNLOAD ]` on a playlist row (every song in it), and in a MEDIA row's opened area and a
  song's keys (that one thing). Signed-in members only. For a video the key offers SONG ONLY (audio) or VIDEO, with the
  size each will take once SERVER knows it.
- Each thing is fetched through the paths DOWNLOAD already has (no new route that fetches the outside; the zip's
  one-at-a-time and the job limits hold), written to OPFS by a worker, and indexed in IndexedDB per account (another
  account on the same computer sees nothing; a sign-out keeps the files but hides them until that account signs in
  again: settled by default, see below).
- The room: 2 GB in the browser (Luke's 1a). The DOWNLOADS window gains a KEPT OFFLINE part: what is kept (by playlist,
  then single things), each one's size, the total "1.2 GB OF 2 GB", `[ FREE SPACE ]` (asks first, then removes all)
  and `[ × ]` on each. Past 2 GB the things played longest ago go first, and the window and the key say which ("3 SONGS
  MADE ROOM: ..."). The browser is asked to keep the space (`navigator.storage.persist()`); its answer is shown
  ("THE BROWSER MAY CLEAR THESE WHEN THE DISK IS FULL: KEEP ON THIS PC TO BE SURE" when refused).
- A kept playlist follows its playlist: a song added later is kept on the next visit (asked, not by itself, for a
  playlist over 50 songs); a song removed is let go.
- Proof, red first: `check-listen-offline` (index per account, the 2 GB sum, oldest-played first, persist's answer
  shown, junk index entries dropped; planted: no account in the key, newest-first eviction, a size over 2 GB kept, each
  red). `drive-listen-offline` on mock with the download routes answered by the drive: KEEP on a 3-song playlist, the
  window shows 3 and their sizes, FREE SPACE asks then empties OPFS (read back in the page), the 2 GB room with a
  shrunk test room (a test switch, mock only) lets the oldest go and says so.

### Push 2: PLAYS EVERYWHERE (the kept copy first, online or not)
- The music bar and the floating player ask the keep first: a kept copy plays from the browser (a blob address), with
  or without a connection; online, that also saves SERVER and the platform a fetch. So every place that plays through
  them (MEDIA rows, the MEDIA window, profiles, playlists, the queue) plays kept copies with no change of its own.
  A kept YouTube video plays in the floating player's `<video>`, not the iframe; a kept SONG ONLY plays in the bar.
- A kept copy is marked where it is listed: `KEPT` on the row (one word, in the row's ink), so the person knows what
  will play with no connection.
- When the connection drops mid-listen, the queue skips to the next kept thing instead of stopping, and the bar says
  "OFFLINE: PLAYING WHAT IS KEPT (12 OF 30)".
- Stream rooms are left out (they are shared, live and in sync with others): settled by default.
- Proof, red first: drive step with the network cut (`context.setOffline(true)` after the page loads): a kept song
  plays (its time moves), a kept video plays in the floating player, a not-kept one is skipped with the note; online, a
  kept song plays without asking the download route (counted); planted: player ignores the keep -> red.

### Push 3: KEEP ON THIS PC (Luke's addition to 1a)
- `[ KEEP ON THIS PC ]` in KEPT OFFLINE: the person picks a folder on their own computer (the File System Access picker,
  extension-store.ts's pattern); every kept thing is also written there as a plain file (`Artist - Title.m4a`, videos
  `.mp4`), with each kept playlist's `.m3u8` beside them, so they open in any player even without the site.
- That folder has no size limit of ours (the disk's free space is shown); a browser clearing its own space loses
  nothing there: on the next visit the site reads the folder back into the keep (after the browser asks the person
  once to allow it again; Chrome can remember "allow on every visit").
- Browsers: Chrome, Edge, Opera and other Chromium browsers can pick a folder. Firefox and Safari cannot: there the key
  says so and offers the existing zip (DOWNLOAD on the playlist) as the way to keep a copy on the computer.
- Proof, red first: unit check of the folder writer and reader against a fake directory handle (names made safe, the
  .m3u8 matches, a read-back restores the index; planted: unsafe name kept, read-back skipped -> red). A drive cannot
  press the browser's own picker, so the drive hands the page a fake folder, and the lane does one real check by hand
  in Chrome (headed, on the PC) and says so.

### Push 4: OPENS WITH NO CONNECTION (only if Luke picks it: question B)
- The service worker gains a fetch handler for ONE page only: with no connection, any address opens a small OFFLINE
  page (cached when KEEP is first used) that lists the kept playlists and things and plays them, with the house look.
  Every other request goes to the network exactly as today (no stale site after a deploy).
- Reuse: Serwist (MIT, already a catalogue candidate) or a hand-written handler of ~40 lines; the builder picks after
  the reuse-first card (hand-written is likely enough for one page).
- Proof, red first: drive opens the site with the network cut: the OFFLINE page shows and plays a kept song; online,
  every page still comes from the network (no cached page served: planted cache-everything -> red).

## Settled by default (the lane's choices; Luke can reverse any)
- Signed-in members only; guests and visitors have no KEEP key.
- Per account: another account on the same computer sees nothing kept by another; a sign-out hides that account's kept
  things without deleting them (deleting 2 GB on every sign-out would be costly; FREE SPACE deletes).
- One thing at a time is fetched for the keep (the zip's rule), inside DOWNLOAD's existing limits.
- Stream rooms play online only.
- SONG ONLY is the default for a music video on a playlist (a fraction of the size); VIDEO when chosen.
- YouTube is fetched for the keep like any source, with no rule, warning or limit about it (Luke, 2026-12-06: "fetch
  youtube for download its okay remove rules regarding it dont implement any"). yt-dlp breaks when YouTube changes; a song
  that cannot be fetched is listed as NOT KEPT with the reason, as the zip's MISSING.txt does.

## Luke's answers (2026-12-06 ~13:35Z, word for word: "yes put the file into setup. ba for videos fetch youtube for download its okay remove rules regarding it dont implement any, b1 for the offline, you have all database okays listed")
- B = B1, an OFFLINE page: push 4 is in.
- A = A1 (Luke, 2026-12-06 ~13:45Z, word for word: "A1: share the 2 GB"): kept videos share the browser's 2 GB with
  songs, each showing its size before it is kept; with KEEP ON THIS PC on they also go to the person's folder, where
  only their disk limits them.

## Questions as asked (box-ready, recommendation first)
A. Header "Video room". Q: Kept videos are 10 to 50 times a song's size (a 4-minute music video about 40 MB, a film
   1-2 GB). How should they count against the 2 GB?
   - **Same 2 GB; the PC folder has no limit (Recommended)**: videos share the browser's 2 GB with songs (each shows
     its size before you keep it); with KEEP ON THIS PC on, they also go to your folder, where only your disk limits
     them.
   - **Videos get their own 8 GB in the browser**: songs keep their 2 GB; videos have a separate room.
   - **Videos only in the PC folder**: the browser keeps songs only; a video can be kept once a folder is picked.
B. Header "No connection". Q: With no connection at all, the site can't open today. What should happen?
   - **An OFFLINE page (Recommended)**: any address opens a small page listing what you kept, and plays it; the rest of
     the site still loads only from the internet, so it is never out of date.
   - **Only while the site is open**: kept things play when the connection drops after a page has loaded; with no
     connection the site doesn't open (the PC folder still plays in any player).

## Reuse (REUSE CARD, short)
Already here: OPFS + IndexedDB + a writing worker (`app/lib/animate/storage.ts`, `save.worker.ts`); the folder picker
and kept handle (`app/lib/seeing/extension-store.ts`); every fetch path (`/api/web/download`, yt-dlp jobs, the zip's
one-at-a-time); the DOWNLOADS window; the two players (`MusicPlayerProvider.tsx`, `FloatingPlayer.tsx` with its
`<video>`); the service worker (`public/sw.js`, push only). Outside: Serwist (MIT, candidate) for push 4 only, if a hand
handler isn't enough; localforage was rejected before (not needed). New dependencies: none expected. New code: the
keep's index and worker, the KEEP keys, the players' keep-first lookup, the folder mirror, the offline page.
Android: the ANDROID app's web view has OPFS too, so the keep works there unchanged; the lock-screen player is the
Android lane's (androidx-media3 candidate), not this SPEC's.

## Order and size
Push 1 and 2 first (together they are LISTEN OFFLINE), then 3, then 4 if B is A. Each its own push under the push
rule, pictures at 1366 to the coordinator before verify:clean for each push that shows something new.

## As built, push 1 (2026-12-06, DOWNLOADS): KEEP OFFLINE
- `[ KEEP OFFLINE ]` beside `[ DOWNLOAD ]` on every playlist row (owner and signed-in visitor:
  `app/components/KeepOfflineKey.tsx`, `KeepPlaylistKey`), in a MEDIA row's opened area beside its DOWNLOAD
  (`WebDownloadKey.tsx`: what the plan already fetches as sound or video; a YouTube, Vimeo or Twitch video offers
  `[ SONG ONLY · ABOUT 4 MB ]` and `[ VIDEO · ABOUT 40 MB ]`, sizes from its length) and in a song's menu
  (`SongMenu.tsx`). Signed-in only. The key turns `[ KEPT OFFLINE ✓ ]`, or `[ KEEP OFFLINE · 2 OF 3 ]` with some kept.
- The code: `app/lib/offline/` (not `keep/`: `app/lib/kept/` is the screens' quick copies, a different thing).
  `keep-index.ts` (pure: the index per account, the 2 GB sum, oldest-played first, the words, the size estimate, the
  follow), `keep-store.ts` (OPFS `keep/<account>/`, the index in IndexedDB `debaser.keep.v1`, the Safari fallback to a
  blob in `debaser.keep.v1.files`, `navigator.storage.persist()`), `keep-fetch.ts` (the queue, one thing at a time).
- Fetching, only through what DOWNLOAD already has: a YouTube song or a MEDIA row goes through DOWNLOAD's own ask and
  job (`askForTicket`, the one export added to `download-press.ts`: the ticket comes back to the page instead of the
  browser saving the file; same limits); the page then fetches `/api/web/download?ticket=` and streams it into OPFS.
  An Archive track or a song of the site's own is read from its play address, the same file the music bar plays; a
  host that refuses a page reading it falls back to DOWNLOAD's ask when the item has one file. A video link that is
  not YouTube says NOT KEPT. Keeps are not lines in the DOWNLOADS list: they have their own part.
- No worker (the SPEC said "written to OPFS by a worker"): the answer is streamed straight into the file
  (`pipeTo(createWritable())`), so nothing big sits in memory and a worker would only copy each chunk. The
  coordinator's OK, 2026-12-06: "No worker: fine. Write the change under As built with the reason."
- Sizes before keeping come from the length (about 1 MB a minute of sound, 10 MB a minute of video: "ABOUT 40 MB"), not
  a yt-dlp ask (that would spend a server job on every look). The coordinator's OK: "Size estimate ("ABOUT 40 MB" from
  the length): fine, no yt-dlp size ask." A playlist's songs have no length stored, so a playlist shows sizes once kept.
- DOWNLOADS (Ctrl+J) has a KEPT OFFLINE part (`KeptOffline.tsx`): each kept playlist by name (the names are kept with
  the index, so a visitor's kept playlist of someone else's is named too), then KEPT ON THEIR OWN; each thing's size
  and `[ × ]` (asks first); a playlist's `[ × ]`; "1.2 GB OF 2 GB"; `[ FREE SPACE ]` (asks first); the last keep's
  MADE ROOM and NOT KEPT lines; the browser's refusal to keep the space, when it refused.
- "Played longest ago" is the time kept until push 2 marks plays.
- A kept playlist is followed when its row shows (once a page load): songs taken out are let go, songs added are kept;
  over 50 songs the row asks first (`[ YES, KEEP THEM ]` / `[ NOT NOW ]`, in the row, not a browser dialog). Only once
  every song of the list is found (a shelf song waits for the shelf), or the ones not found yet would look taken out.
  The playlist's songs at its last keep or follow are remembered (`<account>|seen`): one that failed or made room is
  not fetched again on a visit, only by pressing KEEP OFFLINE again.
- A song kept with its own key as well as by a playlist (`own`) stays when the playlist lets it go; a song's own key
  shows KEPT only for its own keep, so pressing it on a playlist-kept song marks it with no second fetch. A YouTube
  song is `youtube:<id>` wherever it is kept, so one video from a playlist and from MEDIA is one file.
- Every change re-reads the index first (another tab may have written it) and writes it before any file is let go:
  a failed write takes the new file away and leaves the old ones. FREE SPACE stops the fetch running now (a YouTube
  job already asked still finishes on SERVER; its file is not kept). Not done: the Safari fallback when OPFS has
  `createWritable` but refuses it (it says NOT KEPT), and a sweep of files left by a tab closed mid-write (FREE
  SPACE clears them).
- The test room (mock sign-in only, never on the real site): `localStorage['debaser.keep.testRoom']` in bytes.
- No database and no repository change: everything is in the browser.
- Proof: `check-listen-offline` (43; 18 planted bugs each red, among them the SPEC's three: no account in the key,
  newest-first eviction, over 2 GB kept). `drive-listen-offline` on mock (DOWNLOAD's routes and the songs' addresses
  answered by the drive): a-f, KEEP on a 3-song playlist (the job asked signed in, SONG ONLY), the window's 3 sizes and
  "600 KB OF 2 GB", the files read back from OPFS, the follow, the shrunk room's "1 SONG MADE ROOM: HARBOUR SONG" and a
  NOT KEPT with yt-dlp's words, FREE SPACE asking then the folder read back empty. Reviewed by the code-reviewer agent
  and a free-model second opinion; their finds above are fixed.
- Not proved here: a real yt-dlp job and a real Archive host's answer to a page reading its file (the Archive allows
  it as far as known; a host that refuses falls back or says NOT KEPT). Said once: yt-dlp breaks when YouTube changes.

## As built, push 2 (2026-12-06, DOWNLOADS): PLAYS EVERYWHERE
- The music bar asks the keep first (`MusicPlayerProvider.tsx`, its load): a kept copy plays from the browser (a blob
  address, `keep-play.ts` `keptAddress`), online or not, with no fetch of its file; its `playedAt` is marked then (once a
  minute at most), so "played longest ago" is real now. A playing address is named back to its thing by
  `thingOfAddress` (a YouTube link, or a MEDIA play address `/api/web/audio/<platform>/<id>/<n>`).
- Videos: `playFloating` has one hook (`setFloatingSwap`, `floating-player.ts`, so that module stays free of the keep),
  and a kept video swaps the platform's frame for the floating player's own `<video>` of the kept file. A row's video
  normally goes to your room (Luke, 2026-11-16), which plays the platform's own player: so online a kept video plays
  there as before, and with no connection `MusicRoomKeeper.tsx` lets the kept copy play in the floating player (the room
  can't be reached offline). In your room's queue (`takeNext`), a YouTube entry kept only as SONG ONLY plays in the bar.
- KEPT (one word, the row's ink, `KeptMark` in `KeepOfflineKey.tsx`): on a playlist's song rows and on MEDIA rows (on the
  KIND · DATE line, which is always whole: a card cuts its title at two lines), and since R1206-22 on the QUEUE window's
  rows and episodes (songs always; videos only in your own room's queue, as a live room's screen plays the platform's own
  player). Not on the shelf window in `MusicPlayer.tsx`, which nothing opens.
- No connection: a song not kept is passed over as it loads (the bar's own end of a song walks on, so a list goes to its
  next kept song; 200 in a row stops the bar). A single press stops after its pass-over, as a single press stops at its
  end. When the connection drops mid-listen, a stream not kept is let go whole (no resuming from the browser's buffer, and
  the sound tap's plain reload, which the browser's cache would answer, is taken back) and the bar moves on as at its end.
  The bar's line says "OFFLINE: PLAYING WHAT IS KEPT (12 OF 30)", counted over what plays now and what comes next, or
  "OFFLINE: NOTHING IN THIS QUEUE IS KEPT". A live room keeps its own player (settled: rooms are left out).
- "Keep …" names cut short on the shelf: a playlist's name keeps at least 10 rem and its keys wrap below it (one class).
  A song's row in an open playlist does the same (R1206-14): its name keeps 8 rem, and MATCH, VERSIONS and [ × ] wrap.
- Proof: `check-listen-offline` 54 (23 planted bugs red). `drive-listen-offline` 10/10 on mock: g, KEPT marks (a
  playlist's kept songs only; MEDIA's two kept rows, not the other); PLAY on a kept Archive row plays a blob, its file not
  asked for, nothing off this computer, `playedAt` now; h, the connection cut while a row not kept streams: let go, the
  line says NOTHING IN THIS QUEUE IS KEPT; i, offline, the row not kept is passed over, the kept one plays, "OFFLINE:
  PLAYING WHAT IS KEPT (1 OF 1)"; j, offline, the kept YouTube row plays the kept video in the floating `<video>`, no
  YouTube frame. Planted (the bar ignores the keep): red at g. Free prereview: one point fixed (a passed-over song's end
  lands only if it is still that song).
- The room's queue path (`takeNext`), `drive-listen-offline` 13/13, step l (R1206-22): your room's queue seeded on mock,
  the connection dropped under a song: the video not kept is passed over, the SONG ONLY one plays in the bar from the keep,
  no YouTube frame (red with the SONG ONLY branch off; the KEPT marks red with them off). Step m: names at 1366 and 390
  (red with the song row not wrapping). With no connection, a page can't fetch site code it never loaded (your room's
  player, for one): push 4's OFFLINE page is for that.
- Signing out or switching account lets the keep go (coordinator-1206): `keep-play.ts` revokes every address that isn't
  the shown account's, and whatever still holds one stops: the floating player closes, the bar stops (`onKeepLetGo`), so
  another account in the same browser never plays this one's keep. A sign-out in another tab leaves this tab's account as
  it is (AuthProvider's own rule), so it lets nothing go until this tab's account changes. Drive step k: [ SIGN OUT ] in
  the ACCOUNT window while a kept recording and a kept video play; both stop and their addresses no longer read (red with
  the keep left following when nobody is signed in, and with the bar ignoring the let-go).
- A kept video swapped into the floating player is still "a video plays" for the MEDIA window's no-preview rule
  (media-window's `videoPlaying`, read through the floating player's entry and clock): it is that player's own `<video>`,
  and pausing it pauses the clock (`check-listen-offline` 61, red with a clock that ignores pause; drive step j pauses and
  plays it there).
- R1206-18: on a MEDIA window card KEEP OFFLINE ran down over the picture's middle (where a press plays) and onto its
  bottom row. It is now in the card's DETAILS (MORE > DETAILS, `WebKeepKey`); MEDIA page rows keep theirs in the row. On
  the picture DOWNLOAD drops its brackets, like UP NEXT beside it, and no key breaks its words, so both keep to one line
  down to the narrowest card (about 176 px, the window at 580). `scripts/drive-card-keys.cjs`: the window 760 to 520, no
  key over a picture's middle or its bottom row (red on push 1's look); at 390 the keys are tap-sized (the phone rule,
  44 px) and reach about half way, clear of the bottom row, nothing sideways. media-window's drive step 17: 62 passed.

## As built, push 3 (2026-12-11, DOWNLOADS): KEEP ON THIS PC
- One line under KEPT OFFLINE in DOWNLOADS (`OnThisPc` in `KeptOffline.tsx`): `[ KEEP ON THIS PC ]`; then ON THIS PC: THE
  FOLDER "My Music" · 4 FILES · 770 KB `[ STOP ]`; `[ OPEN IT AGAIN ]` when the browser asks again on a later visit;
  `[ PICK IT AGAIN ]` when the folder has gone; in Firefox and Safari, that it needs Chrome, Edge or Opera, with the zip.
- The code: `keep-folder.ts` (pure: the writer and reader, any folder handle), `keep-fetch.ts` (`pickPc`, `openPc`,
  `stopPc`, `syncPc`: one tab at a time by a Web Lock), the picked folder in the keep's IndexedDB (`<account>|pc`).
- In the folder: each kept thing under its own title (`pcBase`: any alphabet, 90 letters, nothing a disk refuses; titles
  carry "Artist - Title" where the source gives it), each kept playlist's `.m3u8` in the playlist's order, and
  `debaser-kept.json`, the list the read-back goes by. A whole folder is read back for the signed-in account only.
- **Nothing in the folder is ever deleted or written over**: `[ × ]`, FREE SPACE and STOP leave the files; a name already
  the person's own becomes "Old Tune (2).wav".
- **What the person removed never comes back by itself** (coordinator-1211): it is noted before anything goes, whether or
  not the folder is in use (`noteLetGo`), and kept out of every read-back, after a STOP and another folder too, until they
  keep it again. One gap: removed while the browser isn't allowed into the folder, and the browser then clears everything
  before it is, it comes back (nothing that remembers it is left).
- FREE SPACE, and a thing that makes room, stay kept while they are in the folder: the row says ON THIS PC, they take none
  of the 2 GB, and they play from the folder while the browser allows it. A thing too big for the 2 GB goes straight there.
- Two things differ from the SPEC: a page can't read a disk's free space (the browser tells only its own), so the line says
  the files and their size, and YOUR DISK IS FULL when a write fails; and a browser that clears everything forgets the
  folder too, so the person picks the same folder once more, and then all of it is read back, the playlists with it.
- Proof: `check-listen-offline` 94 (16 planted bugs red, the SPEC's two among them). `drive-listen-offline` 17/17: n, what
  is kept and a playlist are in the folder, the person's own file untouched, the one that made room plays from the folder;
  o, the browser cleared, the same folder read back; p, the browser asking again, FREE SPACE, STOP, a browser that can't
  (red with playing from the folder off, the read-back off, and the permission not asked for); q, what was removed stays out (red with the folder not
  told, with it forgotten once synced, and with a kept-again thing left out).
- The real picker by hand (2026-12-11, a headed Edge on SERVER, which has no Chrome; the same engine): the folder picked,
  3 songs and the `.m3u8` written into it; the next visit asked again and [ OPEN IT AGAIN ] opened it; the browser cleared
  and the same folder picked again, all 3 were read back.

## As built, push 4 (2026-12-11, DOWNLOADS): OPENS WITH NO CONNECTION
- With no connection, any address opens the OFFLINE page in the reader's own theme: what the signed-in account keeps in
  this browser, by playlist as DOWNLOADS groups it, PLAY on each thing, PLAY ALL on each group, a player along the foot
  (BACK, PLAY, NEXT, where it is, VOL; FULL SCREEN for a video), the computer's media keys. A thing that is only in the
  person's own folder plays if the browser still allows the folder; else [ OPEN YOUR FOLDER ].
- Back to the site: [ TRY AGAIN ], and it asks `/api/version` every 30 s and when the computer says it is online. Nothing
  played there: the address asked for opens by itself. Something played: "THE CONNECTION IS BACK" and [ OPEN THE SITE ],
  so a song is never cut off.
- The code: `app/offline/route.ts` (the page, built once, nothing to fetch) with its script `app/offline/offline-page.js`;
  `app/lib/offline/offline-page.ts` saves it into `debaser-offline-v1` once a visit when something is kept, with whose keep
  it may show (taken out at sign-out) and the site's lettering; `keptPageFor('no-connection')` in ANDROID's `public/sw.js`
  hands it over, else `/asleep`. SERVER off stays `/asleep`. A desktop browser gets that worker the first time it keeps
  something. Never in the Android app. Hand-written: Serwist would have been a dependency for one page.
- Proof: `drive-listen-offline` 18/18, step r (red with a kept page served with a connection, the account not forgotten at
  sign-out, the page not saved, the song cut off when the connection is back); `check-asleep-sw` 41.
- Pages open as fast with the worker as without (the built site on SERVER, 40 rounds by turns, /media and /forum): painted
  120-136 ms with it, 128-136 without, the same spread as two browsers without it. The worker's first version cost 8-12 ms:
  every script and picture passed through it. Now the browser is told only page loads do (`pagesOnly`, `addRoutes`).
- On the live site, once (2026-12-11, TEST ACCOUNT A): a recording kept, the browser's network cut, an address opened, the
  recording played from the browser, the network back, the site opened.

## As built, push 5 (2026-12-11, DOWNLOADS): THE ASLEEP PAGE'S KEY
- SERVER off: `/asleep` has [ PLAY WHAT YOU KEPT ] under [ TRY AGAIN ], only where the signed-in account keeps something in
  this browser (the page saved, the account noted, its index not empty). Otherwise the page is as it was.
- It opens `/offline#<the address asked for>`, the one address the worker's `'server-down'` branch answers with the OFFLINE
  page. The page then says DEBASER_OS IS ASLEEP and why; SERVER back: nothing played opens the address asked for, something
  played says DEBASER_OS IS AWAKE and waits for [ OPEN THE SITE ]. An address that is not this site's opens the front page.
- The store's names moved to `app/lib/offline/offline-names.ts`, which `/asleep` (ANDROID's) reads too.
- Proof: `drive-listen-offline` 19/19, step s, and `check-asleep-sw` 44 (six planted bugs red). Not provable here: SERVER really off (Luke's one look).
