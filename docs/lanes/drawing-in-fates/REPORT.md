# THE DRAWING IN, step 3: the universe ends by its new law

Branch `claude/drawing-in-fates`. The switch is `DRAWN` in `app/lib/backdrops/cyclical/drawing-in.ts`; the branch's last commit turns it on. It starts with
cycle 456, the hour that begins at midnight UTC on 24 December (at CYCLE 60), so the universe people are in does not change under them. At a shorter CYCLE the count is
higher, so it is there at once: set CYCLE to 10 to see it in minutes. **If this goes live after that hour, move `from` on.**

## What a person sees

- Until the turn (36:00) the web fills the map as it did, but three quarters of its galaxies are still shining at the turn, where it was half.
- From about 37:00 a dark opens round the heaviest black hole and reaches out to the others, one by one. It has no line round it and is no circle: the galaxies near it
  dim to a quarter of their light, redden a little and thin out, and the blue dust thins away with them.
- Rolled in close, a galaxy the dark is coming for turns to lie along the dark's edge and is drawn out up to three times as long. For 18 seconds it is a dotted stroke, then gone.
- A black hole the dark has reached fades with its ring in half a minute. It does not flare first. What a hole takes still streams and spirals in as it always did.
- By about 50:00 only the heaviest hole is left. From 51:00 the others come back, all there by 51:15.
- **From 51:15 on, the crunch and the next opening are the old ones, cell for cell.**
- Inside a galaxy the dark takes: the picture goes dark as today, and you come out over the place where it was.

`film-whole.mp4` (WHOLE) and `film-rest.mp4` (nothing touched): minutes 34 to 60 in one minute, the site's own page. `stills/`: four large ones.

## The words

No new sentence. Left out where they would have been false:

| Where | Was | Now, for a galaxy the dark takes |
|---|---|---|
| A galaxy's hover | `TAKEN BY KNOT 5'S HOLE AT MINUTE 43` | `TAKEN AT MINUTE 43` |
| Its place, once taken | `TAKEN BY ITS HOLE` | `TAKEN` |
| What pulls it | `ITS HOLE` | `A HOLE` (and a hole the dark has reached pulls nothing) |
| The red and purple crosses on the web (a hole takes it soon, or just did) | on every galaxy | only on those a hole takes |
| A hole's hover: EATING, NEXT IN, SWALLOWING, HOLDS YOUR SPIRAL | everything counted to it | only what falls into it |

## Proved

`check-omega-drawn-fates.cjs`: ten claims, 23 breaks, each seen red. In short: no galaxy stands or lights differently before it is taken (all 18,050, 20 universes); every hole
ends as heavy as today; a cycle before 456 is the old one to the last number; LOW, MEDIUM and HIGH agree on every date; nothing dims before the turn.
`check-omega-drawing-in.cjs`, the law's own, holds at the wider reach with 22 breaks. The counts: `COUNTS.md`.

`same-sky.cjs` against `main`: 1,604 pictures in 27 scenes, all the same (STARFIELDPLUS, and OMEGA before cycle 456). `npm run verify` passes. `npm run checks:changed`: 156 of 161 at the first go. Three of the red
are red on `main` too (`check-floating-player`, `check-owed-renders`, `check-starfieldplus-descent`); `check-starfieldplus-grand` times itself, and passes run again alone. (`check-structure` was the fifth: the law
was still on its list of files waiting to be wired. Mended, and green.) Four older checks were brought up to the new law: `check-omega-way-out`, `-red-glow`, `-seeds`, `check-structure`. A fresh
review found three things, all in THE BLOCK: two mended, the third is below.

All of that is on `main` as of `dc25babc`, merged in. `main` has moved on since: joined with it in a copy, nothing conflicts, and `check-omega-drawn-fates`, `-way-out`, `-nightsky` and `check-structure` pass there; the rest wasn't run again.

The softness of the edge, at 42:00, 43:00 and 44:00 in three universes along 72 lines: the light climbs from a tenth to nine tenths over 15 to 50 cells in all nine.
**Counting lit cells, however dim, it is 8, 11 and 11 cells in three of the nine, where the brief asks 12** (the nine together: 22). A galaxy at a quarter of its light still
counts as a lit cell. With no band at all it is 5 to 7. The rim's distance differs by 0.40 to 0.66 of its mean (asked: 0.25).

## Not proved, and what to know

- **Speed: to be timed on the laptop.** The whole map and the resting view at 44:00 to 46:00, DETAIL HIGH; and minutes 36, 40 and 44 against `main` (`Temp/red-glow/laptop.cjs`), which this
  machine can't do. Here, only as a pointer (`Temp/drawing-in-fates/speed.cjs`, a step and a picture, off / on): 36:00 5.0 / 6.5 ms;
  40:00 4.7 / 4.6; 44:00 6.1 / 4.0; 46:00 7.6 / 3.5; the old law at 32:00, 5.6. So 36:00 is the one to look at: more galaxies are still there. A universe takes a quarter longer to make (127 ms for 102).
- **More happens late in the hour:** 49 meetings a minute for 31, and 40 great collisions an hour for 31. If that is too many it is one number (`GREAT.thin`).
- **The heaviest hole stays on the map to the end, with its ring**, as in the film Luke liked. So does a hole that ends right on top of it.
- THE BLOCK (the hidden test page where the map is turned) has galaxies of its own off the map; those still go by the old dates. The map's own in it are right.
- A saved scene of a galaxy a hole took opens over that hole even after the dark has it: a dark place, nothing false said.
