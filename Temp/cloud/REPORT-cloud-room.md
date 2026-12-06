# REPORT: CLOUD ROOM (R1206-04, R1206-12)

STATE: ready (built and proved), BLOCKED on the push

**The push failed.** `git push -u origin claude/cloud-room` was refused with 403, 5 tries:
`Claude doesn't have GitHub access to SpookySweden/debaser.site for your organization`. Reading GitHub still works.
The fix is Luke's:

1. Reconnect GitHub at https://claude.ai/connect-github.
2. Make sure the Claude GitHub App is installed on the repository. Then the branch can be pushed from this session.

Until then the commits are in this cloud container, and also in two files:

- `Temp/cloud/cloud-room.bundle`: a git bundle. Fetch it with
  `git fetch Temp/cloud/cloud-room.bundle claude/cloud-room:claude/cloud-room`.
- `Temp/cloud/cloud-room.patch`: the same commits for `git am`.

Both are on top of 3fc8294. They are only reachable while this container lives, or through the Claude app.

Branch `claude/cloud-room`, built on main at 3fc8294. Tip: the commit that adds this report (`git log -1 claude/cloud-room`).
Before this report the branch tip was 0d0683e. Not landed on main: the coordinator does that.
Machine for every run below: the Linux cloud container, with a mock dev server (`next dev`, every `NEXT_PUBLIC_*_DATA_SOURCE=mock`,
mock auth) on localhost:3317, driven by the pre-installed Chromium.

## What Luke will see (desktop, not full screen)

- The room window's title line now reads `SWEDEN'S ROOM [ VIS ] [ CANVAS ] [ REMOTE ] [ DEVICES ] [ CHAT ]`, left to right,
  with the keys right after the name. The `----` ruled lines on either side of the name are gone. PRIVATE / LIVE, `[ FIT ]`
  and the pixel-block window keys stay at the right end, as before.
  - REMOTE shows only when the owner's PC or devices can be steered (as before). DEVICES shows only when the account is
    signed in on more than one device (as before). On the title line they're just in a new place.
  - The keys look like the other title-line keys (bracket keys in the window's inks), no longer like the white-on-black
    plates in the picture's corner. These are pressed in that corner no more.
- `[ CHAT ]` is new.
  - Pressing it folds the room's chat column away, so the picture takes the window's width. The window stays the same size;
    `[ FIT ]` still resizes it if wanted.
  - Pressing it again brings the chat back.
  - It's filled (the site's "open" look) while the chat shows and plain while it's folded.
  - The choice is kept in this browser only: after a reload it stays folded, and another tab of the same browser follows.
  - While the chat is folded, the room's cog (its settings, which lived in the chat column) sits on the title line right
    after `[ CHAT ]`, so settings stay reachable. It's placed after CHAT so CHAT never jumps from under the pointer.
    QUEUE is still on the music bar.
- Full screen is unchanged. VIS, CANVAS and REMOTE sit in the picture's corner as before; leaving full screen puts them
  back on the title line. A floating (picture-in-picture) room also keeps the corner keys.
- On a phone (narrower than 640 wide) nothing moves. The keys stay in the corner, and the phone's own room ignores the
  CHAT fold, because it has no CHAT key to bring the chat back. At 390 wide nothing scrolls sideways.

## The proof

Red first (each line is the failure, then the same step passing after):

1. **R1206-12, drive-roomui step 4, on main's code with the updated lines.** It failed:
   `DRIVE ROOMUI FAILED after 0 steps: the folded key says what the room is: PRIVATE, not LIVE (beside the TV, R1201-33)`.
   The key printed `PRIVATE`; the drive was looking for `ROOM PRIVATE`. Both lines now expect `PRIVATE`, which is the key's
   real word since R1201-33. Green after.
2. **New step 8 (the title-line keys), against the old app code.** It failed:
   `FAILED after 0 steps: waitForSelector ... .title-line [data-visualiser-toggle] Timeout`.
   Green after: all 4 ok lines.
3. **Step 8, without the cog on the title line.** It failed:
   `FAILED after 2 steps: folded: the room's cog is on the title line false !== true`.
   This was a code reviewer's finding (folding hid the cog with no way back to settings). Green after.
4. **Step 8, with the cog placed before CHAT.** It failed:
   `FAILED after 2 steps: [ CHAT ] stayed under the pointer ... (586 -> 637)`.
   A second press there would have opened the cog instead of unfolding. The cog moved after CHAT. Green after.

What step 8 checks, at 1366x768:

- The name ends in `'S ROOM`.
- VIS starts within 40px after the name.
- The order is VIS, CANVAS, CHAT, all before the fold key.
- No stray keys sit outside their place, and no corner keys show.
- The title's `::before` rule is gone and its `::after` rule is transparent.
- VIS turns on and off.
- CHAT folds the chat:
  - the column hides;
  - the picture widens by more than 100px;
  - `aria-expanded` turns false;
  - CHAT moves less than 1px.
- The title cog shows and opens the room settings.
- After a reload the chat is still folded. CHAT unfolds it again and the stored choice is cleared.
- Full screen puts VIS and CANVAS back in the corner (2 there, 0 on the title line); leaving full screen returns them to
  the title line.

Other drive steps:

- Steps 1, 3, 2, 4 and 5: every ok line.
- Step 7 at 3440x1440 and at 1366x768: green.
- Step 6 fails with `the hand resize put the picture out of shape (1.759)`. It fails the same way on main's own code,
  3fc8294 (`1.764`), on this machine, so it is not this change. It's probably this container's window sizing; not looked
  into further.

Command to re-run the drive (Linux needs a preload pointing the drive's browser finder at the pre-installed Chromium;
`scripts/browser.cjs` only knows Windows paths and is untouched):
`NODE_OPTIONS="-r $PWD/Temp/cloud/linux-chrome.cjs" node scripts/drive-roomui.cjs --base http://localhost:3317 --only 1,3,2,4,5,7,8`

Builds and checks:

- **`npm run verify`: green.** It ran twice, the last time on the final code: lint 0 errors / 14 warnings (all in lines
  this change didn't touch), tokens OK, typecheck OK, build OK (101/101 pages). After that, only the CHAT key's explain
  sentence changed; tsc, tokens and check-explain passed on it.
- **`npm run checks:changed`: 101/104** (15 changed files). It ran before the last two fixes, which touched only
  WatchRoom, WatchWindow, room-title-keys and the drive; verify re-ran after them. The three that failed:
  - check-privacy-defaults and check-private-streams: `no DEBASER_TEST_PASSWORD in .env.test`. The test accounts' password
    isn't in the cloud. Their mock and drawing parts passed.
  - check-starfieldplus-descent: `the groundwork's print is pinned`. That's in the STARFIELDPLUS lane's files, which this
    change doesn't touch.
  - It printed `FULL RUN DUE (last: none on this machine yet)`. The full run wasn't done here.

Pictures (1366 wide unless named), in `Temp/cloud/pictures/room/`:

- `before-1366-room.png`, `before-1366-fullscreen.png`, `before-390-room.png`: main as it was.
- `after-1366-room.png`: `ANONYMOUS'S ROOM [ VIS ] [ CANVAS ] [ CHAT ]`, no rules; PRIVATE `[ FIT ]` and the window keys at
  the right.
- `after-1366-chat-folded.png`: the picture across the window's width; the title shows `[ CHAT ]` then `[ ⚙ ]`.
- `after-1366-fullscreen.png`: VIS and CANVAS in the corner, as before.
- `after-390-room.png`: no sideways scroll; the title reads `ANONYMO… [ CHAT ] PRIVATE`; VIS and CANVAS stay in the
  picture's corner.

## What couldn't be proved here

- **DEVICES on the title line.** It needs the same account on a second device, which the mock can't make. It renders
  through the same title-line place as CHAT, whose position is checked.
- **REMOTE on the title line.** It needs the owner's PC engine or devices, so it doesn't show in the mock. It's in the same
  portal as VIS and CANVAS, whose position is checked. Its device list now opens rightwards (`left-0`) on the title line,
  so it doesn't run off the left edge; unseen here.
- **Real accounts, real time between accounts, the live site and the live database.** None of these are allowed from the
  cloud.
- **The two password checks above, and the full checks run.**
- **verify:clean.** Not run, by the brief: the coordinator lands the branch and runs it then.

## Files

The changes:

- `app/components/DockWindow.tsx`: new optional `titleAfter` (keys right after the title) and `titleUnruled` (no ruled
  lines). Every other window is unchanged.
- `app/globals.css`: three rules for `.title-unruled` and `.title-after`.
- `app/lib/watch/room-title-keys.ts` (new): where the title keys and the cog go; the CHAT fold, kept in localStorage under
  `debaser.site.room-chat-folded.v1`; the 640-wide switch.
- `app/lib/watch/room-frame.ts`: the title-line key classes.
- `app/components/WatchWindow.tsx`: the room window's title line, the new `RoomChatKey`, DEVICES on the title line.
- `app/components/WatchRoom.tsx`: VIS, CANVAS and REMOTE drawn on the title line when not full screen; the folded column;
  the title cog.
- `VisualiserToggle.tsx`, `CanvasToggle.tsx`, `ScreenToggle.tsx`: an `onTitle` look.
- `scripts/drive-roomui.cjs`: the two step 4 lines (R1206-12) and the new step 8.

Cloud-only helpers, force-added under Temp/:

- `Temp/cloud/linux-chrome.cjs`: the Chromium preload.
- `Temp/cloud/room-pictures.cjs`: the picture script.

None of the off-limits files were touched, and none were needed. No database, no keys, no `.env.local`.

## Notes for the coordinator

- Mock data sources: this change has no repository side (it's layout and one localStorage key), so there was nothing to
  mirror between mock and Supabase.
- On SERVER or the PC after landing, check two things:
  - `npm run read` on the room for `[ CHAT ]`;
  - step 6 on Windows, to confirm its 1.76 is this container's alone.
