# THE JOURNEY: report

Branch `claude/journey`. **The key: `?journey=1`** (`app/lib/backdrops/journey-key.ts`; `&land=soft` without a real card). Newest ride on top.

## Ride 1, 25 December, 14:10Z: `rides/2026-12-25-1410/`
**One gets from the whole web to the grass on a bank and out again, in one strip: 213 stills, 4 CUTs, 21 of them black.** Built from commit d63549296.

**What went in:** `the-web` 1af031153, `near-ways` 3dc92aa92, `gas-world` 3924e50c2, `round-ground` 0f0eb9703, `fly-the-land` 0fab6157f, `main` a542e404d. **Left out:** `rope-to-galaxy` (its keeper has to put `the-web` under it first), `the-sky` (nothing pushed yet).

| Stretch | Stills | Black | Same | CUT |
|---|---|---|---|---|
| the whole web, web behind web | 8 | 0 | 0 | 1 |
| in the web | 37 | 0 | 0 | |
| past the map | 6 | 0 | 0 | |
| the map | 7 | 0 | 0 | 1 |
| into a rope | 10 | 3 | 1 | |
| to a galaxy | 6 | 4 | 1 | |
| among the arms | 37 | 4 | 1 | |
| its suns, one sun | 7 | 0 | 0 | |
| its worlds | 14 | 0 | 0 | |
| the ball | 16 | 0 | 0 | 1 |
| clouds, country, bank | 25 | 0 | 0 | |
| out again, every third roll | 40 | 10 | | 1 |

**The worst three seams**
1. **The map to the rope (58 to 62).** The map's blue bands fade out to black over three rolls; then a rope in another ink, lying another way, is there at one roll. The slow machine may add to it: a still waits some 4 s for the web under the map, no longer. *The web's.*
2. **The galaxy falls apart (85 to 95).** At 85 a great disc, at 87 a few brown patches and dots, at 93 another ground altogether, at 95 a third. The arms one was flying to are never entered. At 105 to 106 it changes once more. *Between the galaxy from outside and `near-ways`' band; today's page, for nobody has built there yet.*
3. **The ball (141 to 142, CUT).** A blocky blue world becomes another, smooth one. On the way out (182, CUT) there is no ball at all for a moment, and at 183 a third one by night. *`fly-the-land`'s one prepared world.*

**Smaller**
- 14 to 16: the web's points go out before its strands are there; 15 is nearly empty. Then the strands stand another way than the points did.
- 13 and 14, 25 and 26, 33 and 34, 40 to 43: the web stands still while finer strands are made (this machine is slow). They don't count as `same`: over 2 cells in 100 still change.
- 74 and 75: going into the galaxy takes a roll in which nothing happens; the distance told there (546) is of a camera not yet come over.
- 120 to 125: seven rolls through brown dust with nothing to fly to: the world isn't yet a cell.
- 147: over the ball's rim the sky turns from stars to a flat dark blue in one roll.
- **The way out isn't the way in backwards.** The land has its own hour, so one comes out in another galaxy, 195 to 209 nearly all black.
- The map tells its width by 93 billion light-years, the web in depth by 2 billion: the numbers jump at 44 and 51.

**What isn't right with the ride itself**
- The way out ended at its time, some 36 billion light-years wide: the last few rolls to the whole map are missing.
- Some rolls were taken before the picture had quite come to rest (under the map, in the deep web, near the ground).
- **No gas world in it:** the way goes to a world one can stand on. `gas-world` is joined and its switch is on, but this strip doesn't show it.
- Page errors: none.

## The key
- It sets each stretch's switch in the page before its sky is made, and in the sky's own thread with its first message. A new stretch is one line in `SWITCHES`.
- **The web's three ways:** `?journey=1` opens the one from the shape inward; `&web=out` and `&web=under` open the others under the same key. Without that word nobody could come to the map: the web lies over it. It goes as soon as the web is one way.
- **The land** is sent for only when one has come down to a world with ground. Its files put the page over their own world the moment they arrive, and would otherwise throw one out of the web.
- `?land=1`, `?journey=under` and `?journey=out` do what they did. `?journey=toward` is left alone.

## The way, fixed in `Temp/JOURNEY/way.json`
Universe 0, cycle 500, minute 24 of 60, the clock at a twentieth of its pace; galaxy 8813 (a grown spiral), sun 8, its world 3 (temperate); the land's own landing. Never changed without a word here.
To ride: `node Temp/JOURNEY/ride.cjs --build`, then `--part in|out|under --to <folder>` side by side, then `strip.cjs <folder> <rides/date-time> --before <the last ride>`.

## Proved
- **Without the key the page is `main`'s, cell for cell:** the whole as it stands on this commit (newer than the ride: `near-ways` a52c4daf4, `gas-world` 83b4e1ab1, `round-ground` 715a4ea52, `fly-the-land` dd490386d) against `main` ae6d9d4b0: 1,604 pictures in 27 scenes, none differs. `NEAR_WAYS` left on, on purpose: seen at the first picture.
- **With it every switch is on before the sky makes its world;** five planted faults, each seen: a switch forgotten, the thread never told, the land sent for too early, two ways of the web at once, a switch left on. `node Temp/check-journey.cjs --plants [--same <a folder with main in it>]`.
- Types, lint (no error), tokens and build: green. The lanes' own checks over the whole are still running: next push.

## Clashes
Files with words: `FEEDBACK.md` always as `main` has it, `docs/omega-files.md` with both sides. In code: `backdrop.worker.ts` (the land's messages and the web's door: both kept) and, with the newest `main`, one line of names in `cyclical/dive.ts`.
