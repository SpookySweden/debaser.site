# LAST HAND: report

## What isn't right, or isn't known
- **No speed is known, so the brief's first gate is still shut.** The machine this was built on has no graphics card. Open `Temp/last-hand/measure.html` on a real laptop (double-click, leave it in front for a minute, copy the text at the bottom). If its large words say STOP, (b) is over 0.5 ms dearer than today's: leave the switch off and read "What (c) would ask" below. Steps 2 to 4 were built without that answer.
- **"Not one byte" is true of `last-hand.ts`, not of its switch.** Something has to hold `LAST_HAND.on` and fetch the file, and that can't be the file itself. So there is one small file more than the brief names: `app/lib/backdrops/last-hand-switch.ts`, some lines of code that are always there.
- **Switched on with no card, `last-hand.ts` itself is still fetched, once.** The test for a card lives in it, so that nothing of the test is there while the switch is off. Nothing further is fetched.
- **Exactness is proved on the software card only,** let through on purpose by the check. A real card's driver is untested. The measuring page therefore also compares the two ways there, cell for cell, and says YES or NO.
- **A lost card is noticed when the browser knows of it.** That is asked before and after each picture. If a driver dies and the browser hears of it a moment later, one empty picture may be seen. Only reading every picture back would rule that out, and that is dear.
- **A lost card isn't looked for again** until the background is started anew. Fine while the card only carries the picture; once it draws land, it will want a way back.
- **"Slow" means that the thread waited over 4 ms.** The next picture then goes the old way, after another slow one the next two, and so on up to 1,024; quick ones bring it back. 4 ms is a guess. A card that is far behind without holding up the thread is not noticed.
- **The planted fault "smoothing on" is not the canvas's smoothing switch.** At one cell to one cell that switch changes nothing (tried: 0 of 60 pictures differ). The fault planted mixes each cell with its neighbour, which is what smoothing would do.
- **The backgrounds tried in the thousand pictures have no half see-through cells,** so on them "multiplied twice" can't show. The check gives that fault a half see-through ground, and a table of every colour with every see-throughness.
- **Two pictures run together only without the helper threads** (ground and nebula bakes), whose work arrives when it likes. In the check they stay away. They don't touch the line that was changed.
- **The site's other test for a card** (`probe` in `cyclical/gpu-gravity.ts`) takes a software card for a real one. Left as it is, as asked.
- **Seen in passing, not looked into:** CYCLICAL OMEGA, some twelve steps after its start, gave no picture for the PHOTO action sent straight to its thread. That was so with the switch off as well. The photo claim is therefore proved on STARFIELDPLUS.
- **Two older checks are red here, and just as red on main without this work:** `check-starfieldplus-descent` (the groundwork's pinned print) and `check-cyclical-dive` (a frame time over its 12 ms on this machine: 16.5 ms on main).
- **Nothing was looked at on the live site,** and the whole suite was not run: only what this work can affect.

## What is there
- `app/lib/backdrops/last-hand.ts`: the card's side. `show` lays a picture on the visible canvas; `lastHand(behind, land, front)` is the door.
- `app/lib/backdrops/last-hand-switch.ts`: `LAST_HAND.on`, off.
- `app/lib/backdrops/backdrop.worker.ts`: the one line in `draw()` and its import.
- `Temp/check-last-hand.cjs` (with `Temp/last-hand/thread.js`): about a minute. `--stills` writes `stills/door.png`.
- `Temp/last-hand/measure.html`; `try-measure.cjs` opens it in the check's browser.

## What was proved (software card, real browser, the site's own thread file)
| Claim | Found | Its fault, planted |
|---|---|---|
| 1,000 pictures, two worlds, two sizes, ground on and off | none differs, all by the card | neighbours mixed: 60 of 60 differ; multiplied twice: 60 of 60 |
| The card taken away after 500 of 1,000 | none differs; all 1,000 are those of the same world run with the switch off | not noticed: every picture after it differs |
| The card lost while it draws | that picture is right too | not noticed: that one and all after it differ |
| PHOTO, a new size, a new theme | today's pictures and photos | last picture dropped: red |
| No card; a software one; one that only its name gives away | today's way, no error | taken for a real one: red |
| The door: sky, a flat triangle, a cloud | 193,800 cells, each one of the three | soft edges: 771 mixed cells |

Besides: `npm run verify` passes. In the built site the card's side is a file of its own (3.7 KB), named only by the code that fetches it on demand. Of the 111 checks this work can affect 108 pass, the two above are red, and `check-build-trace` passed once there was a build to judge.

## What (c) would ask, should (b) be too dear
A visible canvas that belongs to the card. Then:
- `CanvasBackdrop.tsx` has to make a new canvas when there is no card or it is lost, and hand it to the same thread. Today a new canvas means a new thread and a new world, so the thread must learn to take a new canvas with the world kept.
- Keeping the last picture on a new size, and PHOTO, must read from a kept picture rather than from the canvas (a card's canvas is empty once shown).
- The page's own copies of the canvas (the fade between backgrounds) need the same care.
