# FEEDBACK for TERRAIN READABLE (coordinator, 2026-12-22 20:50Z), after 14559f84

The films are good: the ground reads at a glance and stays put. Luke has them; nothing goes to `main` before his yes. Two things before then.

# 1. What it costs on Luke's laptop
Timed there, alone, two passes in opposite orders. The ground alone, moving, the middle picture in ms, `READ.on` off to on:

| view | DOT SIZE 5 | DOT SIZE 4 |
|---|---|---|
| temperate, many clouds, 1.012 radii | 9.2 -> 10.1 | 10.7 -> 11.3 |
| ice, 1.005 | 8.2 -> 9.8 | 9.7 -> 10.7 |
| temperate, 1.5 | 6.5 -> 8.6 | 5.9 -> **9.2** |
| temperate, 2.2 | 4.4 -> 6.2 | 4.6 -> **7.5** |

The slow pictures (one in twenty) low down are no worse than before; higher up 8 to 10 became 10 to 11.
- **From 1.5 to 2.2 radii it nearly doubles.** Find out what the time goes to there (one part off at a time: the edge worked out for every square, the shadows on land and sea, the clumps, the clouds' samples), and bring it down to at most 1 ms over what it was. From that high a square covers much ground: which of these can't be told apart by eye there?
- Low down it takes 0.6 to 1.6 ms of very little room. Win back what you can without giving up the look; the aim is 0.5. If something has to go, the clouds' shadows low down go last, not first: Luke asked for good shadows.
- Every change of the picture is looked at in motion, and the flicker table is measured again. Nothing that was mended comes back.

# 2. The rest of ADDENDUM point 4
Clouds go on drifting when time is stopped, because their drift runs on the screen's clock. STORMS (`claude/storms-land`) holds `draw-bodies.ts` and is about to land. If it is on `main` when you get here: hand the ground the world's own time beside `clock: state.clock`, use it for `const drift = v.clock * 0.004` in `globe.ts`, and claim it (paused, no cloud and no shadow moves; run back, they go back). Mind `claude/one-world-clock`, which gives that time a sign and the same start for everybody. If STORMS isn't there yet, leave it and say so.

Merge the newest `main` first. The last commit's subject says TERRAIN READABLE 2 READY. Your last message: the table above again as you measure it on your own machine, old against new; what you gave up and what you didn't; whether point 2 is in.

# ADDED 20:50Z: a fresh review of 14559f84 joined with `main` (read, not run)
No fault in what is drawn. GASES and HEAT go through this ground everywhere, soft snow's tones sit in the right place, `READ.on` off is the old ground. Lines are of `terrain/globe.ts` at 9f282f24 (the join) unless said.

## Where the time goes, the biggest first
1. **From about 1.7 radii out, moving, every sample asks for its cloud** (`:1559`). `!(read && D - 1 > 0.7)` turns the every-other-sample cloud off; samples were 4 apart there before too, so this is about four times the `cloudAt` calls, in the very range that doubles. Drop that clause and look at STEADY and MOVES again (it was added to hold the clouds still); if it must stay, start it much farther out.
2. **Clumps are worked out cell by cell from orbit** (`:1554`, `:2769`, `:3371`, `:3439-3441`). `marksAt(0)` pushes only the marks that aren't green out of reach; forest, jungle, grass and savanna keep theirs at 2.2 radii, where a square covers far too much ground for a clump to be read. For those blocks `over < 1` calls `grainAt` once or twice a cell, and `tLow` down by 1 switches the one-tone block fill off. Fade the green ones out with height too. It changes the look from orbit a little: look at it once, beside the films Luke has.
3. **Shadows on the night side** (`:2041`, and the fallback in `betweenRow`): `sunward` runs where `mu <= 0`, and nothing is drawn from it. `mu > 0 ? sunward(...) : 0`.
4. **A world with no cloud at all** (`:1536`): with an empty grid `cast` is still set, and every fourth sample pays `asin`, `atan2` and two reads. Look the weather's grid through once a picture; under 0.02 everywhere, no `cast`.
5. **The steep-face path** (`:1208`): `cliff >= 0` sends every block of mixed ground to the per-cell `kindAt`, flat ground too. Only when the steepest of its four samples is over 0.45: nothing between them can be steeper.
6. **Night and dusk in `cloudRow`** (from `:2943`): a block with shadow values, all four `mu <= 0` and no cloud loops every cell and draws nothing; and a block wholly under cloud at dusk goes cell by cell where the old code filled it flat.
7. **Ground drawn under half a cloud** (`:2529`, `:3320`): `weather` is null for the block paths now, so blocks partly under cloud take the whole ground path, low down the cell-by-cell one, and `cloudRow` paints over much of it. Probably a good part of the cost low down. No small mend keeps the one look: measure it before you touch it.
Smaller: `parentSlopes` (`:1930`) runs for about 60 in 100 samples, by night too; at rest `deckWhole` asks `deckAt` for every sample (`:1557`); `general()` (`:2735`) works out storm, haze and eight blends with no cloud and no shadow; `flowOf` (`:301`) blends all 512 squares every picture, also when the blend is over.

## Two that aren't about cost
8. **The four inks go stale after SPIN or AXIS is edited** (`:449`): the edit moves the kinds of ground, `made` doesn't hold the two, and a family that had no sample before keeps inks of its own: more than four land colours until the theme changes. Put both into `made`. Claim it.
9. **BANDS doesn't test the drawing** (`Temp/check-terrain-readable.cjs:248`): it calls `strataBetween` by itself; with the sample loop back on `cliffStrata` it stays green. Compare a drawn steep view either side of a doubling.
Worth a claim too: no shadow with the sun under the horizon. And while the clock stands, `flowOf` keeps showing the old weather if the weather changes: see what a paused edit does.
