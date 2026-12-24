# ICE: report, second session (2026-12-24)

**The ice worlds have ice now, not roads. Still off** (`GROWN.ice`; it has moved to `terrain/grown/frost.ts`, and it asks for `GROWN.rain` too). Nothing Luke sees has changed.

**For Luke, in this folder:** `film.mp4`, 20 s, BEFORE beside NEW, an ice world. Four stills of ice worlds (1 orbit, 2 from 1.1, 3 low, 4 before a snout) and the two green ones as they are now (5, 6). No clouds in them, so that the ground is seen.

**What he will see:** white sheets with a lobed edge over grey, blue grey, violet grey or rust rock. Where there is a valley, a tongue of blue ice runs out of the sheet, bends slowly, narrows, and ends in a round foot between two dark lines of rubble, with pale bands bent across it.

**A road or ice?** I looked at eight worlds from orbit to standing: ice, at every height. The bands do most of it: they are not in the feedback, I added them (real tongues have them), because a white strip between two dark lines still read as a road from close by.

## The six points
1. **A tongue flows.** Its middle line is worked out once for the whole world, not in each piece: the river's way drawn smooth. No bend is tighter than three of its widths.
2. **Its width is what it carries,** wider where it leaves the sheet, narrowing to a round foot that spreads on flat ground. Two that meet run on as one with a seam of rubble, wandering and broken: ruled straight it was the middle line of a road.
3. **It lies in its valley,** lit on one side and in shade on the other. No valley, no tongue: the sheet ends in lobes.
4. **No green.** One table by the world's seed, `ROCKS` in `frost.ts`.
5. **Domes:** thicker the farther from the sheet's own edge, and the hills under it go.
6. **No blots.** They were not shade but the grit and clumps drawn on all ground; none on snow or ice now. Shade on ice is blue grey; none where it falls less than one in twenty, as it is drawn.

## What looks wrong
1. **The green worlds' tongues are as they were,** drawn cell by cell from the rivers. From 1.1 one of them (`temperate 3`) still shows a straight strip with a corner: a road. You called the green half good, so I left it; the lines of `flow.ts` would do for it too. That is the next piece if you want it.
2. **From orbit an ice world is many patches,** few of them one great dome. A sheet is broad enough for a dome on all twelve worlds looked at, but on most it is a tenth of a radian from edge to middle.
3. Rubble breaks into bits at the far end of a tongue's edge, for a second or two of the fall (film, 7 s and 9 to 12 s).
4. One tongue in twelve places lies where the land is higher on one side only.
5. The dark foot of rubble round a snout has some square corners from close by.
6. A faint straight line over the bare ground, where the light goes down a tone (film, 15 to 20 s). BEFORE has it too.
7. The frozen sea is a flat lilac, as today: next to the new ice it is the loudest thing from orbit.

## Proved
Newest `main` merged in. All on my own machine. The first line and `npm run verify` ran in a fresh clone of d61c2167, the commit before this one (only this report changed since); same-sky, the laws, the terrain checks and the build with the switch ON ran one merge of `main` earlier, which brought nothing in `app/lib/backdrops`.
- **`node Temp/check-ice.cjs`, in a fresh clone of the pushed branch: 19 claims, 3 minutes; `--plants`: 22 faults, all seen red.** Five claims are new (FLOWS, VALLEY, DOMES, ROCK, LEVEL: `Temp/ice/flows.cjs`), each with its fault.
  - FLOWS: 837 tongues on twelve worlds, no bend tighter than 3.6 widths, the middle long one twice as wide at its widest as at its narrowest. VALLEY: at 36 of 424 places the land is no higher to one side. DOMES: 0.29 thick in the middle, 0.10 at the rim, the top half as rough as the land under it. ROCK: 4800 inks, none green. LEVEL: 0 of 228,096 cells of level ice in shade.
- **Two claims I changed.** JOINTS on ice worlds: its worst step was a cliff that both pieces have, so there it asks how much steeper the blend makes a step (0.010 at the most). And its fault was tried on three worlds only, where the claim is red **without any fault**: the first session's red proved nothing. Now it runs on all ten, and is caught by how far apart neighbours are before the blend. ENDS follows a tongue's own line on ice worlds.
- **Off:** `same-sky.cjs origin/main .`: 1604 pictures in 27 scenes, all `main`'s, STARFIELDPLUS among them.
- `npm run verify` passes. The laws and TRUE COLOUR pass. Of the terrain checks, LANDS TOGETHER's, fire's and `land-in-the-picture`: all but the four below.
- **Switch ON** (rain and ice, in a throwaway clone): builds, 881 built files are good JavaScript, starts, 120 pictures drawn, no error. It opens on the map: a world's ground was not flown over in the built site, only in the site's own drawing in Node.

**Red, and not by ice:**
- `check-terrain-drowned-salt` and `-shattered`, claim OTHERS: they hold 22 worlds to a fingerprint taken on 23 December, and `main`'s light has changed since. Taken anew from today's `main`, it is this branch's to the letter.
- `check-thirst` and `check-who-lives-where`: planted texts gone, and four claims of thirst. LANDS TOGETHER BASE alone gives thirst's reds, number for number; that lane has mended them since.
- `check-land-by-rain`, VALLEYS: 13 of 18, the one you know of (`darkens`). Its claim OFF I set right: the page's own files hold `frost.ts` now too.

`checks:changed` as a whole was not run. **LANDS TOGETHER is not merged in:** at 07:32Z its last commit (d9141467) did not say READY.

## Time
**Not on Luke's laptop.** Please, alone on it: `node Temp/ice-laptop/laptop.cjs` (384 x 216, a minute and a half). All it needs is in that folder and the site's own files; nothing is fetched and no archive or film tool is named. (`Temp/ice/laptop.cjs` is gone.)

On my cloud machine, a pointer only (it drew 384 x 216; the film was not running beside it). Milliseconds a picture, middle and one in twenty slower:

| | Orbit | Fall of 3 s | First 3 s down | Slow drag |
|---|---|---|---|---|
| Ice world, on (off: today's ground) | 2.5, 7.5 (2.2, 4.6) | 6.7, 30.7 (5.9, 29.0) | 15.3, 30.0 (12.0, 19.7) | **20.1, 25.5 (14.8, 18.0)** |
| Green range, on (off: rain alone) | 2.6, 6.3 (2.7, 6.4) | 7.6, 34.1 (7.9, 30.4) | 14.8, 22.7 (17.0, 32.1) | 20.4, 23.7 (20.8, 24.2) |

**The slow drag over an ice world costs a third more than today's ground there.** That is grown land against today's; the green range, grown on both sides, costs nothing more for its ice. Look at that number on the laptop.
A piece with ice against its rain alone, ice world: REGION 25 to 31% longer, COUNTRY 12%. (It was 32 to 40% and 28 to 32%.) Green as before: 20 to 34%.

## For whoever goes on
- The lines: `WorldLand.flow`, ten numbers a point (`flow.ts` says which). `UNDER[11..15]` has the tongue at a place; `UNDER[10]` is 2 on a frozen world. Whoever keeps a copy of `UNDER` takes `UNDER.length`.
- To change the look: `HALF_FULL` (how wide), `VALLEY` (how much of a valley a tongue asks for), `LOBES`, `DOME`, `BAND_EVERY`, all at the top of `flow.ts` and `ice.ts`.
- Numbers of the first session that still hold (green worlds, lakes, joints there) are in this file's history, d3978b95.
