# SPEC-playlist-versions.md: an imported song's other versions, shown neatly, the best one playing (card R1206-06)

DRAFT by DOWNLOADS, 2026-12-06, for coordinator-1206 to commit. Size M, area media (playlists). No database change.
Separate from SPEC-listen-offline.md on purpose: it shares no files with offline storage except one line in the
players (the fallback, push 2), it has no open question that blocks push 1, and it can be built first.

## Luke's words (2026-12-06 ~12:10Z, the second half of his R1205-23 answer, verbatim)
"also regarding this i want you to make sure that the playlist infrastructure, for an imported platlist, considering
that it has multiple versions and choices of the same song, for which we are aware there is a scale on which are the
closest match to what they want, this information needs to be neatly and cleanly presented and accessable in a way that
still has the best version of the playlist play by default uninterupted."

## What there is today (scouted on main 45963a70)
- IMPORT (R1201-43 builds 4-7, R1205-22 heal) finds up to 5 versions a song, each with a score out of 100 and the
  reasons for it (OFFICIAL AUDIO, SAME LENGTH, SAME ARTIST, TITLE MATCHES...; `app/lib/playlists/match.ts`). The draft
  shows the best 3, MORE shows all, and the person PICKs one (the best is picked by default).
- SAVE PLAYLIST keeps only the picked one: `playlistItems` (`import-draft.ts`) writes `{ trackId, addedAt, link, from }`
  per song. The other versions and every score are DROPPED at save. RE-PICK opens a song with its saved version alone,
  and FIND OTHER VERSIONS has to ask the matcher again.
- A playlist's songs are listed in QueuePlaylists.tsx (a name opens its list), on the owner's profile shelf, in the
  QUEUE window's PLAYLISTS tab and read-only for visitors on public playlists. No score or version shows there.
- Items are a `jsonb` column (`music_playlists.items`, read as is by `supabase-music-repository.ts`; the mock keeps the
  same shape in localStorage), so new fields ride in an item with no migration, as `from` did.
- When a playlist's YouTube video can't play (removed, private, embedding off), nothing moves on by itself today: the
  floating player's YouTube path does not handle the IFrame API's error event (`app/lib/watch/youtube-player.ts`).

## The pushes
### Push 1: KEEP THE VERSIONS (data only, nothing new on screen)
- SAVE keeps, per imported song, the picked version's score and reasons (`fit: { score, reasons }`) and up to 4 other
  versions (`alts: [{ id, title, channel, seconds, source, score, reasons, trackId?, url? }]`), best first, as the
  matcher found them. FIND OTHER VERSIONS and HEAL's new choices are kept the same way.
- Read side: one `readItemVersions` guard used by both repositories' readers (and the draft's `readDraft`): at most 4
  alts, valid ids only, titles cut to 120, scores 0-100, reasons from the matcher's own list; junk is dropped, never
  shown. A visitor reads another person's public playlist, so nothing unchecked reaches the page.
- Size: about 1 KB a song with its alts; a 500-song playlist about 0.5 MB in its row. Stated in the SPEC's as-built.
- Old imported playlists have no `alts`: they show the fit and versions once FIND OTHER VERSIONS (or RE-PICK + SAVE)
  has been run; nothing is fetched for them by itself.
- Proof, red first: `check-playlist-versions` (new): save -> read keeps the order, the pick, the fit and 4 alts; a 6th
  alt, a bad id, a 900-character title, a score of 400, an unknown reason are each dropped (planted: guard off -> red);
  `playlistItems` before this push loses the alts (red), after keeps them; mock and Supabase readers both use the guard
  (structure). `check-playlist-import` stays green.

### Push 2: SEE THEM, BEST PLAYS (the screen)
In a playlist's song list (QueuePlaylists.tsx, every place it is drawn), an imported song's row gains, on its right:
- `MATCH 95%`: the fit of the version that plays, in the row's own ink; its explain says the reasons ("OFFICIAL AUDIO,
  SAME LENGTH: the closest of the 5 versions found").
- `[ VERSIONS (4) ]`: opens, under that row only, the other versions, best first: each with its score, source
  (YOUTUBE MUSIC / YOUTUBE / INTERNET ARCHIVE / DEBASER), channel, length and reasons, and `[ ▶ TRY ]`. Pressed again
  it folds. A press reveal, so it may take space (frontend.md's reveal rule is for hover/focus); the row above it does
  not move.
- The owner also gets `[ USE THIS ]` on each: that version becomes the one the playlist plays (saved at once, the old
  one joins the versions in its place by score). Visitors see and TRY versions, never change them.
- PLAY on the playlist always plays the kept picks in order, uninterrupted: opening VERSIONS, reading or folding never
  touches what is playing. `[ ▶ TRY ]` is the one press that does: it plays that version now, in the place of the song
  playing, and the playlist carries on after it (the queue is not changed).
- FALLBACK (settled by default, Luke's "play by default uninterrupted"): when the version playing can't play (the IFrame
  API's error 100 / 101 / 150, or a file that fails to load), the next-best kept version of that song plays in its place
  at once, with a one-line note in the bar ("PIER SONG: THE PICKED VERSION WON'T PLAY, PLAYING THE NEXT BEST"); with no
  version left, the playlist skips to the next song as it would anyway. Nothing is saved by a fallback; the owner sees
  that song's row marked WON'T PLAY with `[ FIND ANOTHER ]` (R1205-22's), so the fix stays a press of theirs.
- Not imported (a playlist made by hand, or a song added by hand): no MATCH, no VERSIONS; the row is as today.
- Proof, red first: `check-playlist-versions` grows: the row shows MATCH and VERSIONS only for an item with a fit; USE
  THIS only for the owner; TRY does not change the queue; the fallback picks the next best and saves nothing (planted:
  fallback to a random alt, USE THIS shown to visitors, TRY rewriting the queue -> each red). `drive-playlist-import`
  step n on mock: open VERSIONS while a song plays (it keeps playing, its time moving), TRY one, the playlist goes on to
  the next song after; a planted unplayable pick falls back to the next best with the note; USE THIS saves and the row
  shows the new MATCH. At 390 wide no sideways scroll. Pictures at 1366 to the coordinator before verify:clean.

## Settled by default (the lane's choices; Luke can reverse any)
- At most 4 other versions kept a song (the matcher finds 5; one is the pick).
- The percentage is the matcher's own score, shown as is (not re-scaled).
- Fallback plays the next best by score; it never saves.
- Visitors see versions and TRY them; only the owner changes the pick.
- "Versions shown": A KEY PER SONG, FOLDED (coordinator-1206, 2026-12-06: the lane's default, matching Luke's "neatly
  and cleanly ... best version play by default uninterupted"; not sent to Luke). The other two options were ALWAYS OPEN
  and ONLY IN RE-PICK.

## Questions still open
None.

## As built, push 1 (2026-12-06, DOWNLOADS)
- SAVE (`playlistItems`, `import-draft.ts`) writes `fit: { score, reasons }` and `alts` (at most 4, best first by score,
  shape as above with `seconds` for the length) per imported song; no `alts` key when there are none. Never an alt: the
  pick, a video found gone, and an old pick whose score was never kept (`DraftSection.unscored`: an import saved before
  this push gets no fit made up for it on a re-save). The matcher keeps up to 8 versions a song (`MAX_MATCHES`), not 5
  as written above: 4 are kept.
- RE-PICK (`draftFromPlaylist`) gets the pick back on its own score and reasons and its versions as matches, so
  RE-PICK + SAVE keeps them, and a re-pick puts the old pick among the versions by score. Seen on screen only there: the
  IMPORT window's re-opened song now shows its real score and reasons instead of 100 (FIND OTHER VERSIONS shows only
  when no versions were kept, as before).
- The one guard: `readItemVersions` / `readPlaylistItems` (`import-draft.ts`), used by `toPlaylist` (Supabase), the
  mock's read from browser storage, `draftFromSaved` and `readDraft`'s other songs. Reasons are only those
  `isMatchReason` (`match.ts`) knows; a file source's id, track id and address must agree; IN THE PLAYLIST NOW (the
  window's own word) is never stored.
- Size, measured: a 500-song playlist with 4 versions a song and long titles is 628 KB in its row.
- Proof: `check-playlist-versions.cjs` (64, including a sweep that every reason the real matcher gives is one the guard keeps; red before the build; 14 planted bugs each red, `Temp/r0564/versions-mutants.cjs`
  in the lane's worktree); `check-playlist-import` green with one exact-shape line updated on purpose.

## As built, push 2 (2026-12-06, DOWNLOADS): SEE THEM, USE THIS, FALLBACK
- The playlist row (`QueuePlaylists.tsx`, which MEDIA-WINDOW's YOURS fold draws too): an imported song shows
  `MATCH 92%` (the fit of the version that plays; its explain line: "OFFICIAL AUDIO, SAME LENGTH: THE CLOSEST OF THE 4
  VERSIONS FOUND", or "THE ONLY VERSION FOUND") and `[ VERSIONS (3) ]`. A song added by hand, or imported before push 1,
  shows neither. VERSIONS folds open under the row, best first: score, source (YOUTUBE / YOUTUBE MUSIC / INTERNET
  ARCHIVE / DEBASER), channel, length and reasons, with `[ ▶ TRY ]` for anyone who can play and `[ USE THIS ]` for the
  owner only (`versions-view.ts`, pure). Each version row starts with its own match % in a fixed column, the same
  place on every row: a long title is cut, never the %; the whole line is the row's tooltip, and a screen reader hears
  "Match 89%" then the whole title (coordinator's fix after the pictures).
- TRY plays that version now in your main room (`playInMainRoom`), in the place of what plays; what waits in the queue is
  left as it was. Opening VERSIONS plays and stops nothing.
- USE THIS (`pickVersion`, `import-draft.ts`) saves at once: the version becomes the playlist's pick with its own score
  and reasons, the old pick joins the versions by its score (still 4 at most), and the result goes through the guard. A
  version already in the playlist as another song is refused ("THAT VERSION IS ALREADY IN THIS PLAYLIST AS ANOTHER SONG.").
  The bar says "<TITLE> NOW PLAYS THE N% VERSION."
- The FALLBACK (`play-versions.ts`, `WatchRoom.tsx`): PLAY and QUEUE on a playlist remember its songs' versions for the
  visit. When the version playing in a music room can't play (any YouTube player error, the -1 of a player that never
  loads included, or a video/audio file that fails), the host's room plays the next best version not yet failed in its
  place, at once, through the room's own `playHere`; no 5-second dead-link wait. At most 4 tries a song, never the same
  version twice in one visit; a failed version is remembered for this visit only. Nothing is saved: the playlist keeps
  its pick, and the owner's row says `WON'T PLAY` with `[ FIND ANOTHER ]` (R1205-22's IMPORT window, that song only).
  When no version is left the room moves on as it always did.
- The bar's note, for 8 seconds, with the song's real title (the imported original's, else the link's), upper case:
  `<TITLE>: THE PICKED VERSION WON'T PLAY, PLAYING THE NEXT BEST`. For example
  "PIER SONG: THE PICKED VERSION WON'T PLAY, PLAYING THE NEXT BEST".
- Changed from the plan: no entry-link swap in `own-room.ts`. The room's existing `playHere` puts the next version on
  (as TRY does), so `own-room.ts` is untouched and only `WatchRoom.tsx`'s two onError paths changed.
- Not covered: a song the music bar plays on its own outside a room (an `audio` link played by the bar alone, with no
  room) has no fallback; it skips as before. Visitors' rooms never fall back (only the host's room acts).
- Proof: `check-playlist-versions.cjs` (the push 2 block: the row, the explain line, the keys for owner and visitor, the
  note, USE THIS and back, the fallback chain and its limits; 101 in all, red first on the old code; 10 more planted bugs
  each red, `Temp/r0564/versions-mutants.cjs`);
  `drive-playlist-import.cjs` step n, runnable alone with `--only n` (MATCH and VERSIONS on screen; TRY plays the tape
  in your room and leaves the queue; folding VERSIONS stops nothing; TRY on a YouTube version that won't load falls back
  through the pick (marked WON'T PLAY, with FIND ANOTHER) and take 3 to the tape, with the note, the playlist unchanged;
  USE THIS saved; the same song in the MEDIA window's YOURS > PLAYLISTS, QueuePlaylists' `only` view, with MATCH,
  VERSIONS, TRY and a working USE THIS; no sideways scroll at 390; red with the fallback switched off in
  `WatchRoom.tsx`). The drive reaches
  the fallback through TRY: on a cold mock profile the shelf's PLAY fills the queue but the room reads it empty (as
  drive-profile-playlists notes), so PLAY's remembering of the versions is proved by the check, not on screen.
  `drive-roomui.cjs` step 2 green; step 4 green but for its two dock-key lines (`/ROOM\s*PRIVATE/`), which are red on
  main as well: the dock's key now shows only the room's word. With those two loosened, all of step 4 passes.

## Reuse
Already here: the matcher's scores and reasons (`match.ts`), the IMPORT window's version rows (`PlaylistImportSection.tsx`
MatchRow: source line, reasons, PLAY), the floating player (`playFloating`), FIND ANOTHER (R1205-22), the items' jsonb.
Outside: nothing needed. New code only for the item guard, the row's two keys and the fallback hook.
Risk named once: YouTube's error codes are the IFrame API's documented ones; if YouTube changes them, the fallback stops
firing and the playlist skips the song as it does today (no worse than now).
