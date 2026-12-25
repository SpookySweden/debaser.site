# LAND FOR EVERYBODY: the new ground on, without a key
Read `docs/land-goal.md` first, then `docs/lanes/fly-the-land/REPORT.md` whole. Branch `claude/land-for-all` from the newest `claude/fly-the-land` (the line, the record alive, the hand, a world from afar are in it), then join `claude/things-anywhere` (b9c0c6ee5). **The first of all lanes just now:** the owner wants the new land switched on.
**Yours:** `app/lib/backdrops/fly-the-land*.ts`, a new `land-for-all.ts` (the one switch, `LAND_FOR_ALL.on`, **false** in every push until told otherwise), `Temp/land-for-all/`, `Temp/check-land-for-all.cjs`. **Shared, a few named lines:** `terrain/globe.ts`, `draw-bodies.ts`, `backdrop.worker.ts`. No look of the land, no law.

## What will be seen
The page opens as it does today, at the real hour. One rolls to a world with life on it, or clicks it. While one nears, its ball turns into the printed map; one falls, and stands on the bank of one of its rivers, in ITS morning, evening or night, under ITS clouds. Nothing asked for it, nothing announced it, nothing stood still.

## WHICH world: two steps, and the first is small
**The prepared world of `?land=1` is in no ordinary universe:** the page puts it in some world's place (`settle` in `fly-the-land-on.ts`). It isn't given a place of its own either: nothing here is placed, all comes from causes; and the one galaxy that was the same in every hour, HOME (seed 1998, where that world is a true body), was switched off by the owner.

# STEP 1: THE WORLD OF THE HOUR, prepared before anybody comes
**The universe is a new one every hour, but which one is known beforehand:** it follows from the clock (`cycleAt` in `cyclical/cycle.ts` says which hour `n` it is, `makeCycle(0, n, ...)` in `rails.ts` makes that hour's universe, `galaxySeed` its galaxies, `world-clock.ts` where their worlds stand), the same for everybody. So the worlds of the coming hours can be looked through today. **For each hour one living world that IS there by itself is chosen, and its land is made ahead,** by the same bench that made the prepared one. Whoever flies to it finds it ready; nobody waits; nothing was put anywhere. And every hour it is another land.
**A galaxy is named by its PATCH (column, row, `patchSeed`), never by its dot:** which dot it is hangs on the visitor's DETAIL. Try LOW, HIGH and what lies between. Who has set an hour of another length, or a universe of his own, has no such world: today's ground.
**1. Choosing** (`Temp/land-for-all/choose.cjs <hour>`): all living worlds (temperate, ocean, desert) of the twenty galaxies nearest to where the page opens, whose sun shines the longest part of that hour; of the best thirty the landing by the bench's own rule (`fall.cjs`), and a mark for each: a bank with a view up the river, walls or a range in sight, day at the landing for most of the hour. The best one; ties by seed. Say its marks, so one sees why. **Its light is that world's own:** its sun, its day, its lean, nothing is held still.
**2. Making** (`make.cjs`): ball, map, record, the squares of the way down, by `pack.cjs`. On GitHub's free computers (`node scripts/fleet.cjs`), 24 hours in one go; say what one takes. The files of one hour: **3 MB until one sees ball and map** (`small`, `ball`, `paper`, `shares`: 2.9 today), **the rest while one falls:** squares in the order they are met, near things in rings, the bank first; 12 MB in all at the most. As soon as `things-anywhere` is in, near things are grown on the page and fall away.
**3. Lying ready:** a folder of the site's own for each hour, beside an `index.json` that says hour, galaxy, system, planet, landing and sizes. **Never in the repository:** another lane brings them to the site's machine; until then the check and the films read them from a local folder. Yours is the form and the maker, and `index.json`. Old hours are let go after two.
**4. On the page:** the index is asked for once OMEGA has stood for ten seconds (under 1 KB); the 3 MB only when somebody has chosen that world or its galaxy, or stands within 40 cells of its disc. No index, no file for this hour, a file that doesn't fit the body that is there (its seed and id are in it): today's ground, no word.
**5. Finding it:** on the web and in its galaxy that world has a mark and its name, by the words and signs the map has already (`map-marks.ts`, `light-way.ts`: LAND, and how far). Quiet; it goes when one is there. Its look goes to the coordinator before it goes on.
Rules 1 (nothing before one is near), 4, 5 and 6 below, the light at every hour, the clouds and the other worlds beside it hold for this one world, and are far smaller so. Rule 2 as well: today's ground until its 3 MB are there.
**A push for each:** (a) three coming hours chosen, their worlds shown from space and at the bank, by the bench: within three hours. (b) one of them on the page at its real hour, no key, by a script's clock; a film of 20 s from the web to the bank. (c) the light of its whole day there. (d) 24 hours made on the fleet, with times and sizes. (e) mark and name.
**Prove, besides what stands below:** the body in the file is the body in the sky, in 48 hours of 48 (fault: one hour later) · a page that never goes near fetches the index and nothing more · each of 24 landings stands dry, by a river, and isn't in the dark for most of its hour.
Last commit's subject for this step: **LAND OF THE HOUR READY**.

# STEP 2: ANY LIVING WORLD, grown on the page, no file at all
(`isGrown`: temperate, ocean, desert. The code is there: `source.grow({ made: w }, null)`, `sheetOf`.) What step 1 has settled holds here too; what is new is rule 3. All other worlds keep today's ground, to the last bit.

## The rules
1. **Nothing before one is near.** The land's code, its two helpers and the card's programs begin when a living world is FOLLOWED (clicked, or taken by the wheel) or its disc is wider than 40 cells, whichever is first; never on the map, never for a world that only passes. One world at a time; two minutes after one has left it, it lets go of everything but its small sheet.
2. **Today's ground stands until the new one can.** It is what one sees, walks on and falls onto. The new land comes over it by the patch when its ball stands and its programs are ready, **only from 100 km up or higher, never under somebody's feet.** Who is lower by then stays on today's ground until he rises again.
3. **How long that takes is the hardest thing here.** `record-alive` counts 5 to 15 s for a new ball and 41 to 47 s for a view of 224 squares with two helpers. A visit is quicker than that. So, in this order, each measured: begin at the choosing, not at the arrival (a click flies 5 to 9 s) · ask for the squares under the way down first, coarse before fine, the rest of the view after · a third and fourth helper on machines with eight cores and more · what is not there yet is its parent, plainer (the drawer does that by itself). **Aim: by rolling evenly from the system to a bank in 25 s no wait over 2 s, on four cores.** Say what you reach, for a sea world, a green one, a desert.
4. **No picture later than 200 ms.** The programs are translated in the background (`round/programs.ts`); the claim FIRST holds here too, from a page that knows nothing yet.
5. **Who can't, doesn't:** no such card, a card the processor imitates, a phone, less than 4 GB, the card lost, a helper that dies: today's ground, without a word. **And by itself:** pictures over 25 ms in the middle for three seconds with the new land: back to today's by the patch, for this visit; twice: for this session.
6. **What stands on today's ground stands on the new one too.** `land-at.ts` is the door for the eye's height, water words (`cyclical/ground-words.ts`), homes and marks, sound. While the new land is shown the door answers with ITS height and water. Make the list of who asks, and look at a home on a hill, before and after.

## THE LIGHT AT EVERY HOUR
Today the day stands still over the prepared world, and all that was looked at and timed had the sun 32 degrees up. Near the ground a day lasts some ten minutes, 0.6 degrees a second; higher up it goes faster.
| What | How it is now | What it needs |
|---|---|---|
| Colour of sun and sky, air | worked out anew when the sun has moved (`lookAt`) | nothing; every picture if it costs under 0.3 ms, else ten times a second and gliding |
| **Hills' shade in the skins** | made with the sun as it stood; glides as it goes on | all skins of a view made anew within 3 degrees of sun: some 300 at two a picture are 2.5 s, 1.5 degrees behind on the ground, 4 at 100 km: right, if it costs under 2 ms. Dearer: one a picture, near ones first |
| Shade squares near by, far nets | made anew bit by bit | the same bound, 3 degrees; never whole in one picture |
| The map's three lights | asked at the look | nothing |
| **The world turning** | held still with the key (`locked`, `spin` 0) | it turns under one as today's does: eye and sun in the land's own frame each picture. The year too |
| **NIGHT** | hardly ever looked at | light from what stands in that sky (`terrain/skycover.ts`: its mean light and colour: moons, a galaxy's heart, a second sun), so that one makes out river, wood and hill, blue and dark, never black. Lamps, if today's ground has them there |
| Dawn and dusk, the sun 0 to 8 degrees up | the shades run off the nets' end | they fade evenly over the last two degrees; no edge where a net stops |
| Another sun's heat, two suns | one sun, heat 0.4 | the greater sun throws the shade, the other only gives light: write that down |

**Look at nine:** the sun at 60, 32, 11, 4, 0, -4, -30 degrees, one red sun, one pair of suns; each from space, 400 km, 4 km, 160 m and the bank. One sheet. **The owner has said yes to the land as it stands on the board, by day. Night, dawn and strange suns he sees first:** the sheet goes to the coordinator before the switch does.

## Clouds
Today's ground shows its clouds from above; the new land has none yet, and that would be a step back. Until `docs/lanes/weather-way` joins, today's own clouds (`cloudAt`) are laid over the new ball and map as they are over today's, down to where one is under them. Their shades on the land wait.

## Beside other worlds
A moon, a gas world or an ice world in the same picture keeps today's ball. Look once at such a sky: if the two styles hurt each other, say so with a still; don't mend it.

## In this order, a push for each
1. **Any living world with the switch on and the key off,** real hour, the world turning: from the system to the bank, by day. Within three hours; film of 20 s on the page's own thread. 2. Rules 1, 2, 4, 5. 3. How long it takes (rule 3), with numbers. 4. The light at every hour, the sheet. 5. Clouds, the door (rule 6), near things. 6. "Please time": the six views on such a world, at three suns.
Every report begins: Kept: ... Better: ...

## Prove (each with a planted fault seen red)
Switch off: 1,008 pictures as before, no file, no thread more (as SAME and QUIET have it) · switch on, the opening view and six journeys that go near no living world: the same · near one: nothing FETCHED at all, ever · 30 living worlds of three hours' universes by dice: each lands, by day or night, no hole, no wait over the bound told in the report · the same world by two visitors: one height, one river · today's ground under somebody's feet is never exchanged (fault: the 100 km left out) · sun going on for a whole day in fast motion from 160 m: no shade more than 4 degrees behind, no picture over 200 ms · card lost at every stage: today's ground in the next picture · memory after ten worlds, one after another: as after one.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`. Own machine, checks of about a minute, split and side by side. `Temp/` by `git add -f`. Never push `main` or `claude/round-ground`, no pull request, no database, no names, no typed words of the owner. `docs/lanes/land-for-all/FEEDBACK.md` on `main` at each push. `REPORT.md`: first what isn't right. Last commit's subject starts with exactly **LAND FOR ALL READY**.
