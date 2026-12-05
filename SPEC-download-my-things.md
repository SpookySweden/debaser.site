# SPEC: DOWNLOAD MY THINGS (R1130-69)

Draft written 2026-12-05 for the coordinator from Luke's interview. Status: answered; one question open (browser-only
things, below). Scout page: `I:\DEBASER\sessions\scouts\R1130-69.md`. The off-site backup half of the visitor test's item
38 is built and waits on Luke: not part of this SPEC.

## Luke's words
The card (board, R1130-69, 2026-11-30): "BIG IDEA for an interview: DOWNLOAD MY THINGS (a member downloads their own posts,
characters and uploads in one file)". From the visitor test, item 38: "Backups on the same machine they protect" -> "One
encrypted copy somewhere else; a DOWNLOAD MY THINGS key for members". LUKE, 2026-11-30, put it on the interview list:
"VISITOR / OPERATOR modes,Character everywhere,DOWNLOAD MY THINGS".

### Luke's answers (2026-12-05, in the coordinator's box; some labels shortened as shown to him)
- To "DOWNLOAD MY THINGS: what goes into a member's file?": "Made + what's about you". The option read: "The same, plus your
  history, likes, reading places and highlights. A bigger file and the fullest copy." ("The same" = "Your posts and
  replies, letters, characters (the editable file and the baked pictures), uploads (pictures, songs, files), playlists,
  profile words and layout, your docs, BEAT BOX songs and settings. Nobody else's content.")
- To "DOWNLOAD MY THINGS: how should private COMMS conversations go into the file?": "Only your own lines (Recommended)".
  The option read: "Your messages, with when and to whom. Other people's words are left out. Why: their messages are theirs."
- To "DOWNLOAD MY THINGS: what shape is the file?": "Zip with a page (Recommended)". The option read: "One .zip. Inside, a
  page that opens in any browser lists your posts, letters and so on in the site's plain look, beside folders of the
  original pictures and songs and the raw data. Why: readable now and movable elsewhere."
- To "DOWNLOAD MY THINGS: where is the key and how is the file made?": "ACCOUNT, made on SERVER (Recommended)". The option
  read: "[ DOWNLOAD MY THINGS ] on ACCOUNT, also offered before DELETE ACCOUNT. SERVER gathers it with progress in DOWNLOADS
  ('ZIPPING 3 OF 40 UPLOADS'), like the playlist zip. Once a day per account."

## What Luke will see
- On ACCOUNT (the page and its dock window's OPEN IN OS), above the DANGER ZONE: **[ DOWNLOAD MY THINGS ]** with one line
  ("EVERYTHING YOU MADE HERE, AND WHAT THE SITE KEEPS ABOUT YOU, IN ONE ZIP"). Pressing [ DELETE ACCOUNT ] first offers
  "DOWNLOAD YOUR THINGS FIRST?" with the same key, then lets the delete go on as today.
- The press starts a job on SERVER. The DOWNLOADS window (Ctrl+J) and the side panel's badge show it as with the playlist
  zip: GATHERING POSTS... GATHERING LETTERS... ZIPPING 3 OF 40 UPLOADS... then the browser saves
  `debaser-<name>-2026-12-05.zip`. Once a day per account; a second press that day says when it can be made again.
- Inside the zip:
  - `OPEN-ME.html`: one page in the site's plain look (no scripts, works offline in any browser): your profile, posts and
    replies (each with the thread's title and a link back), letters, COMMS lines (yours only: when, to whom), characters,
    playlists, docs, BEAT BOX songs, uploads (pictures shown, songs and files linked to the folder), then "WHAT THE SITE KEEPS
    ABOUT YOU": history, likes, reading places, highlights.
  - Folders of originals: `uploads/`, `characters/` (each figure's file, which the workbench can load, and its baked strip),
    `beatbox/`, `pictures/`.
  - `data/`: the same things as plain data files (JSON), for moving elsewhere.
  - `README.txt`: what is in it, what is left out and why (other people's words, browser-only things), the date.
- Guests (stream-room guest accounts) have no key ("guests stay out").

## What goes in, and where it lives today
Made by you (all on SERVER, each readable by its owner under the existing row rules):
- Posts and replies (the forum tables), letters (`letters`, `letter_items`), COMMS lines you sent (the comms tables, your
  rows only), characters (`user_characters`, `profile_characters` + the `profile-characters` picture folder), uploads
  (`music_tracks`, `media_items` and their storage folders, profile pictures and song versions `profile_song_versions`),
  playlists (`music_playlists`), profile words and layout (`profiles`, incl. `profile_layout` from R1205-11), docs you own
  (`docs`, `doc_versions`), BEAT BOX songs (`beatbox_songs`), settings (`user_settings`, `user_modules`, `window_layouts`,
  `notification_prefs`).
What the site keeps about you:
| Thing | Where today | In the file? |
|---|---|---|
| History: what you opened, played, read (FOR YOU) | `user_history`, `user_history_settings` (SERVER) | yes |
| History: every play (HISTORY window) | `user_plays` (SERVER) | yes |
| BROWSER's pages visited | `browse_history` (SERVER, 90 days) | yes |
| Likes (song hearts) | `music_likes` (SERVER) | yes |
| UP NEXT thumbs | `up_next_ratings` (SERVER) | yes |
| Reading places (members) | `book_places` (SERVER) | yes |
| Highlights and bookmarks | `book_highlights`, `book_bookmarks` (SERVER) | yes |
| Reading pace ("7 MIN LEFT") | this browser only (`debaser-reader-pace:<book>`) | open question |
| DOWNLOADS list | this browser only, per account | open question |
| KEPT copies, read marks, site back/forward places | this browser only (`app/lib/kept/kept.ts`, `site-history.ts`) | no: copies of screens, not yours |
Left out (named in README.txt): replies by others under your posts, other people's COMMS lines, lore pages written
together, reports you sent and anything about moderation, the things you watched in others' rooms beyond your own plays.

## Pushes (one lane-day each)
1. **The gather list, nothing on screen.** `app/lib/export/contents.ts` (pure: every part, its rows, the own-lines rule for
   COMMS, the left-out list) and an export repository with a Supabase half (reads with the member's own session, so the
   row rules decide; never the service key) and a mock half (the mock repositories' own data). Proof:
   `Temp/check-export-contents.cjs` (TEST ACCOUNT A's rows only; B's COMMS lines absent; guests refused), red first with the
   own-lines filter removed.
2. **The SERVER job.** `/api/account/export` on the playlist zip's pattern (`app/lib/playlists/zip-file.ts`, `zip-job.ts`,
   `zip-route.ts`): one export at a time on the server (SERVER's CPU), once a day per account (held in memory), size and time
   limits as the downloads have (uploads streamed into the stored zip one at a time; over 4 GB, parts), progress lines, the
   one-use ticket, deleted once fetched or after 30 minutes. Proof: `Temp/check-export-job.cjs` (limits, once a day, stop
   cleans up), planted bugs red; a real run on a local dev server as TEST ACCOUNT A.
3. **The page in the zip.** `OPEN-ME.html` and `data/` written from the gather list (tokens' plain inks inlined, no scripts,
   text 4.5:1). Proof: a render check on the mock account (every part has its heading, a post links back, an empty part says
   NOTHING YET), opened once in a browser from disk.
4. **The key.** ACCOUNT's [ DOWNLOAD MY THINGS ] (`app/components/AccountDetails.tsx`), the offer before DELETE ACCOUNT, the
   DOWNLOADS line and badge (`app/lib/downloads/` as used by the playlist zip), a line on `/privacy`. Proof: mock-server
   drive (`scripts/drive-download-my-things.cjs`): press, progress, file saved, second press refused, delete offer shown and
   the delete still cancellable; live: `/api/account/export` answers 401 signed out.

## Database changes
None. Everything is read with the member's own sign-in from tables they can already read; the once-a-day limit lives in
SERVER's memory, as the download limits do. A stored "last made" record, an emailed copy or a kept copy would need a new
table: not planned; ask Luke first if wanted.

## Overlap with live lanes
- PROFILE PAGES (R1205-11): `profile_layout` and TEXT BOX words go in the file; push 1 reads them after R1205-11 lands.
- THE DOCK: ACCOUNT's dock window keeps OPEN IN OS for this key (the delete stays on /account, `account-window.ts`); no dock
  file changes.
- DOWNLOADS (R1201-44, live): push 4 adds a line kind. MEDIA WINDOW (R1205-10): not touched.

## Risks
- Leaking someone else's words: the own-lines rule is checked red first; every part is read with the member's own session.
- Big uploads on SERVER's weak CPU: one at a time, stored zip (no squeezing), parts over 4 GB.
- The file holds private things (history, COMMS lines): it goes only to the browser that pressed (one-use ticket, as
  downloads do) and is deleted from SERVER once fetched.

## Not in scope
- Off-site backups (the other half of item 38, waiting on Luke). Importing the file back. Exports for guests. Other people's
  content. Scheduled or emailed exports.

## Open question for Luke (through the coordinator)
- Header "Browser-only": "DOWNLOAD MY THINGS: your reading pace and your DOWNLOADS list are kept only in the browser you
  used, not on SERVER. Should the file include them?"
  - "Add this browser's, left out elsewhere (Recommended)": the browser that presses sends its own reading pace and
    DOWNLOADS list with the request, and they go in the zip; README.txt says other browsers' copies are not in it. Why: the
    fullest copy without storing anything new.
  - "Leave them out": the zip holds only what SERVER keeps; README.txt names the two as left out.

## Luke's answers (follow-up and OK, 2026-12-05, in the coordinator's box)
- "DOWNLOAD MY THINGS: your reading pace and your DOWNLOADS list are kept only in your browser, not on SERVER. Should they go into the zip?": "Yes, from that browser (Recommended)"
- "SPEC OK for the 3 big ideas, as you answered them? ...": "OK all three (Recommended)" (saved screen copies such as read marks are left out, as stated)
