# THE GREAT SHADOW IN THE LINE: report

**Kept:** the bank up the river, the landing's valley by day and in the last hour, every claim of `check-ground-shadows.cjs`. **Better:** the town has the land's shade, one edge runs over its wall instead of a smear, and one sees into the shade: gullies, scree and beds on the dark half, the bank at a low sun.

## What isn't right
1. **The eye opens to 1.85 and not to 1.6.** With 1.6 the wall stood at 6.6 times and the meadow at 0.23 of its noon, for the wall opposite hides a part of the sky, which level open shade doesn't know. With 1.85 both of the brief's figures hold. The price: the near slope is lighter than the bar's (0.084 against 0.057). It is one number, `SHADED` in `air-lit.ts`.
2. **Nothing is timed.** Drawn here by a processor imitating a card. The row for each push comes in ONE measuring page at the end, not in a page a push: that file is some 35 MB each time.
3. **The town has no trees, grass or stones:** those are made ready at one landing only.
4. **The newest `main` isn't merged:** it clashes with the line in seven files that aren't this lane's (`globe.ts`, `read.ts`, `tiles.ts`, `backdrop.worker.ts`, `BackdropThreads.tsx`, `check-terrain-dusk-sea.cjs`, `docs/INDEX.md`). The line's keeper has to say which side holds. This branch has `main` as of eb670e427, and the newest line.

## Point 1: the land's shade without a prepared landing
- `Far` belongs to the drawer now (`Round.far`), and the near things read the same one. Its frame stands on the middle of the ladder's 12 km square under the eye, so everybody there has the same; near the prepared landing (taken up within 8 km, left after 12) it is the landing's own, as before.
- Eleven km from its middle a frame is left. The new one is made two passes a picture; until it is whole the old one is shown, turned into the new.
- A net whose land hasn't come is left out until it has; before, all four had to be there.
- **Two faults seen by the pictures, and cured:** the skins' soft edge lay over the sharp one (where the far reach knows the place, a skin now darkens only from its own middle down); and a grey cliff got the meadow's green thrown back at it (rock gets grey now; item 7 of the shadows' report).

| Claim | Found | Its fault, planted |
|---|---|---|
| RAY: at the town, 1,500 places out to 9 km, three suns, no near things | 0.5 to 1.5 in 100 otherwise than a ray walked step by step | the old switch-off: no shade; the frame 200 m aside: 7 to 9 in 100 |
| GOES: 20 km sideways, one change of frame | no picture without shade; at the most 1.5 in 100 places fall otherwise from one picture to the next, and that isn't where the frame changes | the old frame read as the new: 79 in 100; the old thrown away: 23 pictures without |
| GOES: down from 2.6 km | none without, nothing moves | (from 40 km: with point 4) |

See `stills/point-1.png`: the bar, the line before, now.

## Point 2: a look into the shade
`air-lit.ts` (new): sixteen places within 500 m of the eye are walked toward the sun over the squares already in memory, two a picture; by the share in shade the sky's light is taken 1.1 to 1.85 times, gliding over a second. Sunlight stays. After sunset it goes back to 1. Water gets the same sky light as the land.

| Claim | Found | Its fault, planted |
|---|---|---|
| SEES: the town, last hour, light as an eye counts it | rock in the sun 5.7 times as light as rock in the shade (asked: 4 to 6; the bar, taken the same way: 5.1); the meadow in shade 0.31 of its own noon (asked: 0.3) | the eye never opens |
| OPENS: 4.8 km across the valley, a picture each 16 m | from 1.10 to 1.85, at the most 0.013 a picture; in a high sun 1.10; of 688 places 10 told otherwise than by the card | opened at once: 0.09 a picture |

See `stills/point-2.png`.

**Lines touched in shared files.** `round.ts`: imports; `far`; second line of `lost`; first line of `prepare` (and `far.dt`); `shadeFor`, `thrown`, `shaded`; two lines in `draw`; the last line of `land`. `words.ts`: in `landF` the two lines under "What stands on the land". `near-words.ts`: `farLit(inLand(r))` in the stones, `uOpens` in the water's `li`. `near.ts`: imports, `far`, `uOpens` where there is no shade, `shaded`, the call of `shade.prepare`, `back`.
