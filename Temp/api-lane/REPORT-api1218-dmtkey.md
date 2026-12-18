# REPORT api1218-dmtkey: DOWNLOAD MY THINGS push 4, the key on ACCOUNT

Branch `claude/api1218-dmtkey` (base: push 3's 5278975f). Spent about $2.2 of the $7 cap. Nothing pushed, no database writes, no env files touched.

## What Luke will see
- /account: a YOUR THINGS section (above the DANGER ZONE) with `[ DOWNLOAD MY THINGS ]` and the line "EVERYTHING YOU MADE HERE, AND WHAT THE SITE KEEPS ABOUT YOU, IN ONE ZIP." One press shows the job's words on the page (and in the DOWNLOADS window, Ctrl+J, with its bar), the side panel's DOWNLOADS key shows `…` then its figure, then the browser saves the zip. A second press the same day shows the desk's own "ONCE A DAY..." words.
- No key for signed-out visitors or a guest (a signed-in account with no email).
- Where DELETE ACCOUNT exists (mock accounts only): first press shows "DOWNLOAD YOUR THINGS FIRST?" with the same key, the key turns to [ CONFIRM DELETE ] as today (my call: kept the existing two-press flow, so check-account-window's `[ DELETE ACCOUNT ]` reading still holds, and nothing new can delete by mistake), and a new `[ KEEP MY ACCOUNT ]` puts [ DELETE ACCOUNT ] back.
- A DOWNLOADS line for the export: title DOWNLOAD MY THINGS, from YOUR THINGS, as ZIP. Its title opens /account; FETCH AGAIN presses DOWNLOAD MY THINGS again (never a MEDIA download).

## Commits
- 6d84519b the press, the line kind, the watcher routing, AccountDetails, DownloadsWindow, the Node check and its plants
- 55c66288 the browser drive (+ a later small commit for the check's classifier fix, see `git log`)

## Files
Created: `app/lib/export/export-press.ts`, `Temp/check-export-press.cjs`, `Temp/export/mutate-export-press.cjs`, `scripts/drive-download-my-things.cjs`. Changed: `AccountDetails.tsx`, `DownloadsWindow.tsx` (FETCH AGAIN and OPEN only), `download-log.ts`, `download-press.ts` (watchJob's ask, hand-over and stop). `downloads-window.ts` untouched (no new word needed). No sidebar edit: the badge works through download-badge.ts as the playlist zip's does.

## How it works (the non-obvious parts)
- An export job is kept as `export:<id>` in the line's `job`; `watchJob`'s `follow` sees the mark, asks `/api/account/export?job=<id>` (mark off), hands over at `/api/account/export?ticket=`, and the page-close stop DELETEs `/api/account/export?job=`. The mark's meaning lives in `download-log.ts` (`isExportJob`, `exportJobId`); the line kind is `again.thing === 'export'`, kept inside `again`, so `settleLine`/`lineFor`/`openHref` keep an export line an export line.
- What the browser sends: `browserCopy()` in export-press.ts: `{ browser: { 'reading-pace': [{book, units, minutes}], downloads: [{title, from, as, at, state, words?}] } }`, taken only from `debaser-reader-pace:*` keys and the DOWNLOADS list (no `again`). Over 190,000 bytes the oldest DOWNLOADS lines are dropped one at a time (then pace rows, only if still over). Shapes match open-me.ts's `looseRows` (rows of fields).
- FETCH AGAIN's choice is one function, `fetchAgain` (download-log.ts), which the DOWNLOADS row calls; the guest rule is one function, `canKeepMyThings`, which AccountDetails calls.

## Proved
- tsc clean (PC, exit 0); eslint on my five source files and `npm run tokens` pass (via heavy-step).
- `Temp/check-export-press.cjs`: green unplanted; `Temp/export/mutate-export-press.cjs`: all TEN plants red (the nine asked for plus the export stop sent to the zip route): another storage key sent, refusal words lost, line kind dropped on read, settled export line turning into MEDIA, guest offered the key, job not followed, export job watched at /api/web/download/jobs, FETCH AGAIN asking /api/web/download, DOWNLOADS list over 200,000 bytes sent whole.
- The nine named checks: 8 of 9 ok (check-export-press, -contents, -job, check-downloads-log, -render, check-account-music, -window, check-name-colour). `check-export-page.cjs` (push 3's, not mine) answers NOT JUDGED: "no .env.test in this folder" (the heavy-step classifier; not edited). My check first fell into that bucket for a `process.env` line in its text; fixed and re-run green on its own.
- `scripts/drive-download-my-things.cjs` via heavy-step `--worker-only` + `Temp/run-mock-drive.cjs`: 27 passed, 0 failed, and RED on the key-less base (AccountDetails reverted to 5278975f: timed out waiting for the key; restored). It covers: signed out and guest have no key/section; the key and its line; badge `…` then `42%` while held; the DOWNLOADS window shows the held words and its bar; the page shows the words too; the browser is handed `/api/account/export?ticket=...` with a `debaser-export-<date>.zip` name; the figure goes after; a second press is refused in words; the settled line's title opens /account; FETCH AGAIN asks POST /api/account/export and never /api/web/download; the delete offer, its same key, and [ KEEP MY ACCOUNT ] putting [ DELETE ACCOUNT ] back; no sideways scroll at 390.

## Could NOT prove (be clear)
- **The real export desk did not run in the drive.** On the gaming PC the real POST answered `THE SERVER IS SHORT OF ROOM: TRY LATER`: the desk reads free space of `C:\DEBASER-TOOLS\export` (`statfsSync`, "a folder that can't be asked counts as full"; needs 10 GB), and that folder is probably missing on the PC (I did not create it, nor pass `DEBASER_TOOLS`). The drive detects that answer and, from then, SCRIPTS the desk with `context.route` (POST, `?job=`, and the ticket handed to the page; the real route and mock-export were not exercised). So: the real zip's members (data/my-things.json, README.txt, OPEN-ME.html), "first file read to its last byte before the second press", the real ONCE A DAY words and the real job words were NOT proved in this drive. The drive's real-mode branch is written (it reads the saved zip's central directory for the three members) but never ran. On a machine with the folder and room it would run for real; the integrator may want to run the drive once on one (the drive is not claim-bound), or create `C:\DEBASER-TOOLS\export` on the PC, which I judged not mine to do. The zip's content itself is covered by push 3's drive and check-export-job.
- Scripted mode could not save an actual file: a route-answered download was cancelled by Chromium (tried fulfilling it, then redirecting to a local file server), so the drive records the anchor the page clicks instead.
- No live-site check (the integrator's job). The `/privacy` line is the integrator's, as briefed.

## Free models / machines used
All heavy steps went through heavy-step (tsc, eslint, tokens, checks, drive, plants ran on the gaming PC; the first check on SERVER's light lane). No free model or subagent used (the work was one tightly coupled change).

## Questions left for Luke
- Should the delete offer instead make [ CONFIRM DELETE ] into [ DELETE ANYWAY ]? I kept CONFIRM DELETE.
- Should the PC get a `C:\DEBASER-TOOLS\export` folder (or DEBASER_TOOLS set for drives) so drives can run the real desk there?
