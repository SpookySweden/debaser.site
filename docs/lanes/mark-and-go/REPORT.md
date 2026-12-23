# MARK AND GO: what was made, and what it stands on (2026-12-23)

## Second session: the click that flew
- **Why.** The press opened the star's big card. The card takes desk, the view slides to the middle of what is left, and the star had gone from under the hand when he let go; it was then that the click asked what was there. Out at GALAXY a click on nothing leaves the visit, so it flew off: star 4 seen from 26, seen in the browser (`hit: null` at the release).
- **Now** the press says which star, and the click marks that one (`markPress`).
- **A second cause, on `main` too:** looking steeply down, a mere press tipped the view by up to 7 degrees. One line in `step-visit.ts`, OMEGA only, and it stands with the switch off too.
- **The walk:** every star that can be hovered from 12 systems in each of 4 galaxies, in a system, just out of it, between the suns and at GALAXY, at 1920 x 1080 and 800 x 600. Before: 24,303 of 24,929 clicks wrong, 7,345 of them flown (the card is laid at once there, the worst case; on the page it comes some frames later, so fewer failed). Now: 0 wrong of 37,200, one more held a sinking moon in his own system, as such a press always did. There is no round kind of galaxy in the code (spiral, giant, dwarf), so the fourth is another spiral.
- **The check in other galaxies:** mostly the check (stale places, few stars in a dwarf, corners wider round an open system, a sun edited that was no sun after). Two were the code: the steep press, and a mark let go on the way, where the view went on turning round the far star. It stands now.
- **Your two choices,** a line each in `MARK_LIVE`: `quiet` (no big card on the click that marks; a second click opens it; another body's open card is put away by it) and `hold` (the view stands still while a star is marked and nothing is rolled).
- **Known and left:** a click on empty sky at GALAXY with nothing marked still leaves the visit, as before, so a click well beside a star does. A click on a crash mark's x is the crash's, star or no star under it. No world of another system could be hovered anywhere in the walk; the rule that it marks its sun is there but was never tried.

**Luke sees first:** `mark-and-go.mp4` (30 s, 7 MB) and `light.png` (the marked star's own light beside the lifted one). It ships on his yes. One switch: `MARK_LIVE.on` in `cyclical/mark-live.ts`.
The mend of `fromDot` stands in a commit of its own, first on the branch, and can land before the rest.

## What a click does now, inside a galaxy
| Where | Nothing marked | A star marked |
|---|---|---|
| Another star | marks it, no flight (it flew there) | marks that one instead |
| The star followed, seen from out in the galaxy | marks it (it flew back down) | the same |
| A world, a moon, the sun of the system you are in | as before | as before; the mark stays till a flight is taken on the way |
| A world of another system | marks its star | marks that star instead |
| Empty sky | as before | lets the mark go, nothing else |
| A star's EDIT card | not on the click that marks | a second click on the marked star opens it; the first ESC closes it, the next lets the mark go |
| A crash mark, a comet, SHIFT, the POWERS, a drag | as before | as before; a flight or a comet ends the mark, a drag ends the way but not the mark |
| The web of galaxies, a world's ground | as before | none there |

## Rolls
To a near star 13 (10,700 LY), to a far one 15 (57,000 LY), up to 16 with a turn. From out in the gulf 10. Rolls past the end of the way, in one flick, end with it.

## Lines in `dive.ts`
`markBefore` and `markAfter` round the galaxy's step, `markAct` in `actOmega`, `drawMark` at the end of `renderOmega`, `markPress` in `press` (which now comes before the sinking moon's and the card's lines), and the import. For `fromDot`: `backOnRoad`, its call, and `galaxy.pending = null` in `climb`.
The fault of `fromDot` was a press made in the galaxy and let go on the web: a click there dropped the star followed.

## Not perfect, not mine to mend
- The gas round the star followed takes its colour at once, half way there, as at any pick today: `nebulae.ts` (`layBloom`, the hollow) would need to be told how much of it, 0 to 1. The check says so and asks for all else.
- On `main`, no star marked: a roll that ends a flight to a world swings the view 34 to 36 degrees as it lands (24 of 27 tries): `keptAt` and `turnCamera` put the world's sun on its cell. `check-omega-rolls` rule 15 leaves that one frame out.
- Red on plain `main` too: `check-floating-player`, `check-starfieldplus-descent`.

## To time
Half way to a marked star in a full spiral, DOT SIZE 4, on SERVER. No speed was judged here.
