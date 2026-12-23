# MARK AND GO: what was made, and what it stands on (2026-12-23)

**Luke sees first:** `mark-and-go.mp4` (30 s, 7 MB) and `light.png` (the marked star's own light beside the lifted one). It ships on his yes. One switch: `MARK_LIVE.on` in `cyclical/mark-live.ts`.
The mend of `fromDot` stands in a commit of its own, first on the branch, and can land before the rest.

## What a click does now, inside a galaxy
| Where | Nothing marked | A star marked |
|---|---|---|
| Another star | marks it, no flight (it flew there) | marks that one instead |
| The star followed, seen from out in the galaxy | marks it (it flew back down) | the same |
| A world, a moon, the sun of the system you are in | as before | as before; the mark stays till a flight is taken on the way |
| A world of another system | flies there, as before | flies there, the mark is let go |
| Empty sky | as before | lets the mark go, nothing else |
| A star's EDIT card | opens on the press, as before | the first ESC closes the card, the next lets the mark go |
| A crash mark, a comet, SHIFT, the POWERS, a drag | as before | as before; a flight or a comet ends the mark, a drag ends the way but not the mark |
| The web of galaxies, a world's ground | as before | none there |

## Rolls
To a near star 13 (10,700 LY), to a far one 15 (57,000 LY), up to 16 with a turn. From out in the gulf 10. Rolls past the end of the way, in one flick, end with it.

## Lines in `dive.ts`
`markBefore` and `markAfter` round the galaxy's step, `markAct` in `actOmega`, `drawMark` at the end of `renderOmega`, and the import. For `fromDot`: `backOnRoad`, its call, and `galaxy.pending = null` in `climb`.
The fault of `fromDot` was a press made in the galaxy and let go on the web: a click there dropped the star followed.

## Choices for Luke
1. A press on a star opens its EDIT card, as always, so a marked star has a big card beside it. Keep it, or no card on a click that marks?
2. At a star the view turns slowly by itself, as always, so a marked star drifts and may leave the screen after some seconds (an arrow of dots then points to it). Keep it, or hold the view still while a star is marked?

## Not perfect, not mine to mend
- The gas round the star followed takes its colour at once, half way there, as at any pick today: `nebulae.ts` (`layBloom`, the hollow) would need to be told how much of it, 0 to 1. The check says so and asks for all else.
- On `main`, no star marked: a roll that ends a flight to a world swings the view 34 to 36 degrees as it lands (24 of 27 tries): `keptAt` and `turnCamera` put the world's sun on its cell. `check-omega-rolls` rule 15 leaves that one frame out.
- Red on plain `main` too: `check-floating-player`, `check-starfieldplus-descent`.

## To time
Half way to a marked star in a full spiral, DOT SIZE 4, on SERVER. No speed was judged here.
