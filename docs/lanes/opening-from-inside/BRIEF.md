# OPENING FROM INSIDE: the universe starts again round you, and you stay to watch the first galaxy light (stands alone; everything named is in this repository)
Branch: `claude/opening-inside`, cut from the newest `main`. The last commit leaves it **off** (`OPENING_INSIDE.on` false): it goes on with Luke's yes to the film.

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots that you travel without a cut, from the map of all its galaxies into one galaxy, to a star, a world and its ground, over an hour-long cycle that ends in a crunch and opens again. Luke doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

# His words
- Asked what somebody who is inside a galaxy should see when the universe starts again, he took this one (2026-12-23): **"It rushes out past you, and you stay inside to watch the first galaxy near you light."**
- 2026-12-22: "make it depend on the chosen view, slice or 3d". On the map (the slice) the opening stays exactly as it is: he loves it.
- 2026-12-11, how a journey should feel: "you pick a spot and you really feel yourself going to it and becoming surrounded by everything that surrounds it".

# The gap this closes
Since OUT BEFORE THE END (live), nobody is inside a galaxy that is gone: when its hole takes it, or at the cycle's end, the picture goes dark and you are put above the map. So at the opening everybody is on the map, and the view from inside that he said yes to has nobody to see it. The hot soup (minutes 3:00 to 4:58 of a 60-minute cycle, `SOUP.on`, off until his yes) already has a view from inside; before 3:00 there is none.

# What stands (read these first)
| File | What is there |
|---|---|
| `cyclical/way-out.ts` | `Why = 'hole' \| 'end' \| 'turned'`, `whyGone`, `drawnOut` (a view left over a hole eases to the whole map between `STILL_FROM` 0.85 and `RESCALE_FROM` 0.92) |
| `cyclical/dive.ts` | `overHole` (puts you on the map), `wayOut`, `drawOut`, `state.parked` (a view left over a hole and not touched since), `dive` (into a galaxy's dot), and near `farSky.soup` the hook that hands the soup to the sky of the galaxy you are in |
| `cyclical/darkmatter.ts` | `OPENING` (`flight` 0.004: the flight out ends; `full` 0.05), `drawOpening` (the map's opening), `drawEnding(…, next, …)` (the crunch: the NEXT cycle is already made while it runs), `soupSky` (the soup from a place on the map, the way an eye looks; it answers false before `SOUP.from`) |
| `cyclical/soup.ts`, `cyclical/soup-grid.ts` | the soup, its switch and its times; `SoupView`, `RoundView`, `aimRow`, `rowOf`: how a picture is read along the way each cell looks |
| `starfieldplus/galaxy.ts`, `draw-behind.ts` | `farSky`: what the cycle hands the sky of a galaxy (`hour`, `soup`, the far galaxies) |
| `cyclical/rails.ts`, `cyclical/fate.ts` | each galaxy's fate: `ignite` is the share of the cycle at which it lights (Infinity: never) |
| `Temp/look-at-it/` | film a journey in a real browser and measure it; `Temp/check-omega-laws.cjs`: the laws as a check |

Times below are for a 60-minute cycle; Luke runs CYCLE 10, where they are a sixth.

# What to build
One new file, `cyclical/opening-inside.ts`, pure where it can be, and a few lines in `dive.ts` and `darkmatter.ts`. Keep out of `soup.ts`, `soup-grid.ts` and `clearing.ts` (the lane `claude/soup-fast` holds them): read them, don't change them.

**1. Who is taken inside at the turn.** Whoever the way out put on the map, by any of its three reasons, and who has not touched the map since (no wheel, drag, key, click or WHOLE). `state.parked` covers only the 'hole' case today: carry one mark for all three, cleared by the first touch. Somebody on the map by their own hand is a map viewer and sees the map's opening, as now. A tab that slept through the turn comes back to the whole map, as now.

**2. Where.** In the NEXT cycle (it exists during the crunch), at the place on the map where the hole that took your galaxy stood (put out by the end with no hole: where your galaxy's dot last stood). Among the galaxies there that will ever light (`ignite` finite), within 0.02 of the map's width, the one that lights FIRST; nearest wins a tie; none in reach: double the reach until there is one. By the rails alone, read from patches and not from dots (`patchRailsOf`), so it is the same for everyone and at every DETAIL.

**3. What is seen, and when.** The viewer is at that galaxy's far end (the view `holdFar` sets), looking at its middle, free to turn by hand. Nothing moves the view for them.
| When | From inside |
|---|---|
| 51:00 to 60:00 | As today: the whole map, dark and still, then the crunch. Not this lane's |
| 0:00, the turn | The crunch ends as one point in the middle of the screen. The first picture from inside has that point in the same cells, the same light. No black frame, no flash, no map picture between |
| 0:00 to 0:14, THE RUSH | Streaks in the opening's own colours come out of that point and fly past you, off every edge, slowing as the flight ends. The point drifts to one side and is carried away. Each streak ends where one of the opening's coloured areas will stand, in the direction the map has it from your place: a streak is that area, on its way |
| 0:14 to 3:00, IN THE COLOUR | The opening's colours all round you, each in its direction and as large as it is near; the nearest fills much of the sky. They pulse and run together as they do on the map. No star, no galaxy, no hard point, no black disc |
| 3:00 to 4:58 | The soup from inside, as built (`soupSky`). At 3:00 the picture just before and just after are the same picture. With `SOUP.on` false: the colours thin to the page's own dark, with the faint first glow the near sky already has |
| 4:58 until it lights | Dark. An unlit galaxy from inside, as today: no star, a little gas, no far galaxy |
| Its own first light (`ignite`: 15:00 at the earliest) | It lights round you, as today's code lights a galaxy when its stage changes. You are already there |

**4. One picture for a place and a moment.** `openingSky(cycle, f, x, y, eye)`: what the opening looks like from the map's place (`x`, `y`) at share `f`, the way `eye` looks, read from the same things the map's opening is drawn from (its areas' places, inks and sizes; nothing dealt afresh). Hang it on the hook `farSky.soup` uses, for `f` under `SOUP.from`. Then somebody who rolls in from the map onto that dot at 1:30 sees what the one who stayed sees at 1:30.

**5. In and out.** Out: the wheel, ESC or WHOLE, at any moment, the rush included, as from any galaxy: the map at that dot, at that moment, nothing moving by more than one roll. In: rolling in on a dot during the opening, as always. No new key.

**6. Words.** Fewest possible, and they are Luke's to choose: build `NO GALAXY HERE YET · ONE LIGHTS AT 15:20` for the corner's galaxy line and say so in the report. The lane `claude/one-story` owns the corner's words.

# Hold
- **Nothing of the old galaxy, ever:** no sun, world, star or sky of the one you were in, from the cycle's end on. `Temp/check-omega-laws.cjs` stays green, its claim about the end included.
- **The map's crunch and opening, cell for cell as `main`,** for everybody on the map. With the switch off everything is `main`, cell for cell. STARFIELDPLUS always (`node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`).
- **By the cycle's share alone:** the same for everyone. Paused, it stands still. Dragged back inside the opening, the same pictures in reverse; nothing runs back past 0:00. Motion off: no rush, one whole still, then the next.
- **His eyes:** no full screen of flat white, no flash at the turn, nothing that flickers: with time stopped not a cell changes.
- **His laptop is the floor** (a picture has 16.7 ms there). From inside, where a cell looks changes only when you turn: work that out again only then. The rush is a few hundred streaks, not a field. You can't time the laptop: measure on your machine, beside the soup's own view from inside at 3:34, and stay under it. Name the two heaviest moments for the coordinator to time.
- Dots, lines and dyes only. No artwork by code, no picture loaded.

# Proof
New `Temp/check-omega-opening-inside.cjs`, each claim seen red first with its planted fault:
1. Carried and untouched at the turn: inside, at the galaxy the rule in 2 names, at 0.0005 of the next cycle. Touched once on the map: still on the map. (Plant: the mark not cleared by a touch.)
2. The first picture from inside has its brightest cell within 2 cells of the crunch's last point. (Plant: a map picture between.)
3. At 0.002, nine lit cells in ten move away from the point between two pictures. (Plant: the streaks run inward.)
4. At 0.03 the brightest colour lies within 10 degrees of the direction the map has its nearest coloured area. (Plant: directions dealt by chance.)
5. Just before and just after `SOUP.from`, no more than 12 in 100 lit cells differ. (Plant: the colours cut to the soup.)
6. No star, sun or far galaxy cell before that galaxy's `ignite`. (Plant: the far stars left on.)
7. Rolled in from the map at 0.03, the picture equals the carried viewer's at 0.03, the same way looked. (Plant: a clock of its own.)
8. The wheel out at 0.002, 0.03 and 0.2: the map at that dot, nothing moving more than one roll's worth. (Plant: the camera left at the hole.)
9. Paused: no cell changes in 60 pictures. Motion off: one still a step.
10. The work done a picture is counted (cells aimed, streaks drawn), and falls to nothing at rest but the streaks. (Plant: aiming every picture.)
Then `npm run verify`, the changed checks, the laws check, and a fresh review by a helper that hasn't seen your reasoning, 0 must-fix left.

# Film (for Luke, before anything ships)
With `Temp/look-at-it/film.cjs`, 1920 x 1080, DETAIL HIGH, NATURAL, CYCLE 10, DOT SIZE 4, the theme SIGNAL. MP4 (H.264), under 20 MB each, in `docs/lanes/opening-inside/`:
- **a.** One untouched stay, from 9:40 of a cycle to 0:35 of the next: the dark, the crunch, the turn, the rush, the colour, into the soup. Beside it, the same minutes for somebody on the map.
- **b.** 0:45 to 1:00: the soup clearing into the dark, from inside.
- **c.** The galaxy lighting round you, from half a minute before its first light.
- One still sheet with LARGE labels at twelve moments, and one of the wheel out during the rush.
Look at every one yourself first and say honestly where it is not yet right.

# Rules
Your own machine for every test; never push `main`; no pull request; no database. Push within 20 minutes and after every step. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). Red twice on the same thing: stop on that and write what you know. Others in `dive.ts` today: keep your lines few and merge `main` before the last proof. Read `docs/lanes/opening-inside/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/opening-inside/REPORT.md`, short: what a person sees now, in plain words; each claim with the fault you saw red; the two heaviest moments; what isn't proved. Last commit's subject starts with exactly **OPENING INSIDE READY**.

## From the coordinator, before you begin
- Decided, for the film (Luke may choose otherwise then): in the dark the view waits pulled back with the whole gas cloud in sight; taken inside are only those who were inside a galaxy at its end and have not touched since; the corner's line as written here.
- The soup is on `main` since df753cb0, switched off (`SOUP.on` in `cyclical/soup.ts`): your bench turns it on; you don't.
- `.gitignore` leaves out what is NEW under Temp/: `git add -f` for every helper, tool and plant of yours, and before READY run your checks in a fresh clone of your pushed branch.
- On Luke's laptop any busy helper thread slows the page by a third, and a picture has 16.7 ms: count the work a picture.
- Read `docs/lanes/opening-from-inside/FEEDBACK.md` on `main` whenever you push, if it exists.
