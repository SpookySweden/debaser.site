# FEEDBACK (coordinator, 2026-12-22 19:15Z)

Read in the code on `origin/claude/inside-at-the-end` at a589842b, not run. Paths are under `app/lib/backdrops/`.

**Keep, it is right:** `shareNow` answers 1, never Infinity. `goneAt` (`cyclical/way-out.ts`) as it is. The picture goes dark, then `climb` runs. After the turn the camera is `HOME_CAM`. A saved scene of a gone galaxy opens on the web. Motion off: one still, then the next.

**Change one thing.** What a person should see: taken by its hole, you look at the hole; at the end of the cycle, you look at everything. Today both ways out leave you close over one hole, so the crunch and the next opening are watched from there.

1. `overHole` (`cyclical/dive.ts` on this branch) puts the camera over the hole at `WAY_OUT.zoom` (6) also when the reason was the hour reaching `STILL_FROM`. Wanted: over the hole only when the galaxy's own `SWALLOW_AT` came before `STILL_FROM`. When the reason is the hour (`f >= STILL_FROM`) or a turned cycle: `HOME_CAM`, `roamed` false.
2. Somebody put over a hole earlier, who has not touched the web since (wheel, drag, key, click), is eased to `HOME_CAM` between `STILL_FROM` (0.85) and `RESCALE_FROM` (0.92). So the shrink (`drawSmall`) and the fall (`drawEnding`) are seen in the whole view, and so is the next cycle's opening. A view that was touched is left where it is.
3. `climb` leaves no `stand` when the hour is at or past `STILL_FROM`: from there on no picture of that galaxy is drawn at all.
4. `wayOut` says WHY it put you out: `'hole'`, `'end'` or `'turned'`. Nothing else uses it yet; a later piece will.
5. The light coming back (`WAY_OUT.back`) onto the web at 0.85 must not flash: the web there is nearly dark itself.

**Add to the check:** an untouched stay from 0.80 of one cycle to 0.05 of the next. At 0.93, 0.99 and 0.002 the web's camera is `HOME_CAM` (zoom 1). From 0.85 on no cell is drawn by the galaxy's engine and `state.stand` is null. The corner never shows two cycle numbers. Plants, each seen red: `overHole` left zooming at 0.86; a stand left at 0.86.

Put a short film of that stay beside the others (H.264 MP4 under 15 MB). The last commit's subject stays as the brief has it.
