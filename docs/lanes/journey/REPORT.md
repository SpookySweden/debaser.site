# THE JOURNEY: report

Branch `claude/journey`. **The key: `?journey=1`** (`app/lib/backdrops/journey-key.ts`; `&land=soft` without a real card). Newest ride on top.

## Ride 3, 25 December, 18:15Z: `rides/2026-12-25-1700/`, beside ride 2 in `beside-1.png` to `beside-8.png`
**From the whole web to the grass and out to the map again: 224 stills, 4 CUTs, 4 black (13 in ride 2), none of them on the way in.** Same way as before. Built from c447fde85.
**Don't read "none" as "never dark".** 100 to 111 have a veil just over the bar for `black`; to the eye they are black: 0.7 to 2.4 cells of 100 are brighter than 24 of 255, where 92 has 54.

**What went in, on top of what is told below under "Joined for ride 3":** `galaxy-arms` 9b6de7b9f (the page draws the suns itself), `galaxy-suns` 266539ea9 (the small galaxies), `the-web` ca323568c (round 5) and `rope-to-galaxy` 7895a4304, whose way to one galaxy is on with the key's way under the map. **Left out:** `true-worlds` (by the feedback, ride 4), `one-cloth` (ride 3b), `main` after 15:20Z, `the-sky`. The galaxy's map stays off: it shows at rest, and every still is taken at rest.

| Stretch | Stills | Black (ride 2) | Same | CUT | LATE |
|---|---|---|---|---|---|
| the whole web, web behind web | 7 | 0 (0) | 0 | | 0 |
| in the web | 28 | 0 (0) | 3 | | 0 |
| the whole web again, past the map | 5 | 0 (0) | 0 | 1 | 0 |
| the map | 8 | 0 (0) | 0 | 1 | 1 |
| into a rope | 10 | 0 (0) | 0 | | 0 |
| to a galaxy | 16 | 0 (0) | 0 | | 4 |
| among the arms | 42 | 0 (4) | 0 | | 1 |
| its suns, one sun | 8 | 0 (0) | 0 | | 0 |
| its worlds | 16 | 0 (0) | 0 | 1 | 1 |
| the ball | 15 | 0 (0) | 0 | | 0 |
| clouds, country, bank | 25 | 0 (0) | 0 | | 2 |
| out again, every third roll | 44 | 4 (9) | | 1 | 3 |

**The worst three seams**
1. **97 to 111: out of the arms into the dark.** Fifteen rolls in which the light goes out and nothing comes, then at 112 to 116 another band of another making, with grains. *Between `galaxy-arms` and `near-ways`; `light-stays` isn't in here.*
2. **62 to 67: the rope falls to pieces.** The thick yellow strands of 62 are lumps and rags at 63 to 65, at 66 thin powder, at 67 a violet web that lies another way. *Between the web under the map and `rope-to-galaxy`.*
3. **209 to 215, on the way out:** a small galaxy alone in black for four rolls, then at one roll an orange ball of strokes over the whole picture. *The web under the map, about a small galaxy.*

**Next worst:** 41 to 45, the map's flat blue bands, and the strands that come lie beside them and not on them; 126 to 132, seven rolls through dust with no world to go to; 154 to 155, black sky to grey violet in one roll; 187 to 188, the ball by day, one still later by night.
**Smaller:** a purple corner cut off straight at 81 to 83, upper right and lower left; the ball turns so fast between two rolls (143 to 149) that one never sees the same coast twice.

**Better than ride 2:** from the map to the galaxy whole there is always a web (68 to 71 were black); the galaxy has threads and torn streams about it; among the arms one flies through torn dark lanes over glowing gas (84 to 94) where brown patches were; one and the same drawn ball from a point to the bank; the CUT to the land lies at a point (125) and can't be seen but for the sun's place; a small galaxy is there on the way out.
Page errors: none.

### How a ride is made now, so that two can be laid beside each other
1. **The page is waited for, not the clock.** A still is taken when the page has nothing left to make for that place, 60 s at the most; then it says `LATE`, and `rolls.tsv` says what was missing. Outside a galaxy the picture must also stand still, and that very picture is the still.
2. **The sky's clock stands** and goes on by one second of the hour at each roll (`step` in `way.json`; it ran at a twentieth before). So a slow machine sees the same hour.
3. **One fixed place in the web in depth** (`web.aim` in `way.json`): the pointer is on it at every roll. The wheel goes to the nearest thread under the pointer, which lies before that place, and so it slid out of the picture; in the ride's copy the place itself counts as what is under the pointer.
4. Every still has its number in the strip in its name. `rolls.tsv` has four columns more, behind `mark`: seconds waited, what was missing, how many cells of 100 move by themselves, and in the web in depth where one stands (`web.stand`), for the web's keeper.
- **Proved** (`web-twice.tsv`): the web in depth ridden twice. 29 of 35 rolls are the same picture (under 1 cell of 100 apart, most of them none). Not the same: 5 (LATE the first time), 23 (32 of 100) and 31 to 34 (16, nearly all of it faint). On one machine, once with other work beside it and once with little; a second machine there was none.
- **Which stretch can't say when it is done:** the galaxy, its suns and its worlds. There only the helpers are asked (whether one still owes an answer), and suns, worlds and dust go on moving by themselves, so there two rides stay alike only in the large.
- **Not laid beside ride 2 one to one:** 0 to 34, for the aim is new.
- Two things LATE that are no fault: 66 to 69 (a row of finer pictures, some two minutes here) and 173 to 181 (squares of land far off; the picture stood still). A rented machine without a card; it says nothing about a visitor's.
- **The web's page grows large:** 10 GB in one tab at the end of the way in. Whether the ride does it (its clock stands) isn't known.

## Ride 3b, 25 December, 17:35Z: the top alone, `rides/2026-12-25-1700/top-1.png` to `top-3.png`
**By one wheel from the whole in the dark to one galaxy whole, and back out: 84 stills, no CUT, 2 black.** Told apart from ride 3 and not counted into it. Built from `claude/one-cloth` 5f53ed2a8 alone (the web's line up to round 6 is in it), `?journey=cloth`. That switch leaves the way to one galaxy off; in the ride's own copy it opens it as well, for the lane says that it goes on from it.

| Stretch | Stills | Black | Same | CUT | LATE |
|---|---|---|---|---|---|
| the whole web, past the map | 5 | 0 | 0 | 0 | 0 |
| the map | 8 | 0 | 0 | 0 | 0 |
| into a rope | 10 | 0 | 0 | 0 | 0 |
| to a galaxy | 16 | 0 | 0 | 0 | 0 |
| the galaxy whole | 3 | 2 | 1 | 0 | 1 |
| out again, every roll | 42 | 0 | 0 | 0 | 0 |

**The worst three seams**
1. **35 and 38: a coarse web swells up over the whole picture,** thick yellow bands and grey rags, for one roll each. At 35 two thirds of the picture changed again half a second after the still. Between them, and on the way out at the same widths (44, 47), all is fine: so a picture made for a far wider place is stretched to here before the right one is laid. *The way to one galaxy, `toward-*.ts`.*
2. **39 and 40: black.** The galaxy alone; its threads and torn streams only come at 41, after a minute's wait, and from there on they stay (42 to 44). They are made too late, not missing.
3. **31 to 32:** golden strands in one roll, brown powder in the next, another web about the galaxy. On the way out the same change is at 52 and 53, and 53 is dimmer than both beside it.

**Smaller:** 2 to 4, the map's yellow points come up as an oblong patch in the middle of the cloth, before the map does; 78 to 79 the same the other way. 5 and 6 are nearly one picture.
**Way out against way in:** from 44 to 77 they are the same places with the same strands. The feedback's old point (nothing on the way in, a rich net on the way out) is gone, but for 32 to 40.
**The page grows large:** its one tab held 5.2 GB at the whole and 9.8 GB at the galaxy; twice it was ended by the machine (16 GB) with a second ride beside it. Whether some of that is the ride's doing (its clock stands, so the same rest is made over and over) isn't known. Somebody should measure it on the plain page before it goes on.
Page errors: none.

## Joined for ride 3, 25 December, 15:50Z
**What went in:** `the-web` e731ed442 (round 4), `galaxy-suns` f8fccaf25 with `galaxy-arms` a779c403f, `world-afar` 0ac89665c, `fly-the-land` 35ab02d31, `near-ways` 3cd0d2dba, `main` as of 15:20Z. **Left out:** the newest `the-sky` (1e270bb31: `nebula-near` in it clashes with `near-ways` in three files; its keeper has a patch for just that, it goes in next), `rope-to-galaxy`, `galaxy-map`.

- **The arms need three things on, and the key does all three:** `POSTS.on` (the way down), `ARMS.on` (the clouds), and the suns' drawer put in its place (`SUNS.in = sunsIn`), a line that is in neither lane yet. The older map of a galaxy stays off (`GALAXY_MAP`).
- **Arms and near ways:** nobody gave way. The clashes in `marks.ts`, `draw-last.ts` and `step-visit.ts` were additions side by side: both kept. Which of the two turns the view is settled by the sky's own two mends (`docs/lanes/the-sky/mends/galaxy-arms/`), laid over it by hand where they had moved.
- **`terrain/round/words.ts`:** one line, both wants kept: the dig only where somebody has dug, and the skirt with an end.
- **The land comes earlier now** (`app/lib/backdrops/journey-land.ts`): when one is on the way to a world, mostly while that is still a point, and one stands as far off the prepared world as one stood off one's own. So the CUT should lie at a point, and from there to the bank it is one ball. It is still a jump into another galaxy, and it stays marked.
- Without the key: 1,604 pictures in 27 scenes, none differs from `main`'s. The key's six claims and faults hold, with four switches. Types, lint, build green.
- A ride with ride 2's joins and the web's round 3 was made at 15:05Z and is not kept: it was made the old way, and two such rides can't be laid beside each other.

## Ride 2, 25 December, 14:40Z: `rides/2026-12-25-1440/`, beside ride 1 in `beside-1.png` to `beside-10.png`
**The way is whole now, out to the map again: 210 stills, 4 CUTs, 13 black (21 before).** Same way, nothing in `way.json` changed. Built from c1d5437b6.

**What went in:** `the-web` 1ddc636d7 (round 2), `near-ways` db84b5f39, `gas-world` 83b4e1ab1, `round-ground` 989688ec0, `fly-the-land` dd490386d, `main` adfd17126. **Left out:** `rope-to-galaxy`, as before. `the-sky` pushed while this was ridden: the next ride takes it.

| Stretch | Stills | Black (before) | Same | CUT |
|---|---|---|---|---|
| the whole web, web behind web | 8 | 0 (0) | 0 | 1 |
| in the web | 31 | 0 (0) | 1 | |
| past the map | 6 | 0 (0) | 0 | |
| the map | 7 | 0 (0) | 0 | 1 |
| into a rope | 10 | 0 (3) | 0 | |
| to a galaxy | 6 | 0 (4) | 0 | |
| among the arms | 38 | 4 (4) | 2 | |
| its suns, one sun | 7 | 0 (0) | 0 | |
| its worlds | 14 | 0 (0) | 0 | |
| the ball | 15 | 0 (0) | 0 | 1 |
| clouds, country, bank | 25 | 0 (0) | 0 | |
| out again, every third roll | 43 | 9 (10) | | 1 |

**The worst three seams now**
1. **The galaxy falls apart (79 to 91).** A great disc at 78; two rolls on it is brown patches and dots, and at 91 a pale band of another making. *Nobody has built there yet: the arms' lanes.*
2. **Out of the rope into nothing (67 to 68).** The thickest yellow strands stand round the galaxy, and one roll later there is one small disc in black, for four rolls. *Between `the-web` and the galaxy: `rope-to-galaxy`.*
3. **The ball (135 to 136, CUT; out: 176 to 177).** One world becomes another; on the way out the picture is empty, then a third world stands at the edge of it. *`fly-the-land`.*

**Next worst:** 50 to 51, the map's blue band turns at one roll into yellow and violet strands that lie another way (nothing is black there any more); 53 to 57, those strands fade out and others come; 11 to 12, points turn to strands at one roll and lie another way.

**Better than before:** no black on the way into the rope; `near-ways`' dust between a sun and its world is grains now and no brown beam; the woods and bare rock on the land have edges.

**How far two rides can be laid beside each other**
- 181 of 210 stills differ by more than 1 cell in 10, but not all of that is the lanes' work. **Where the page waits for something to be made, the ride goes by the machine's pace:** ride 1 had other work beside it, this one had none. The three black rolls at the rope in ride 1 may have been that alone.
- The web in depth and the galaxy's band are met at other places than in ride 1 for the same reason. From the ball down the two rides are the same way.
- The first try at this ride broke off: the machine had run out of memory under my own checks. Nothing of it is kept.

Page errors: none.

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
Universe 0, cycle 500, minute 24 of 60, one second of the hour a roll; the web's place `web.aim`; galaxy 8813 (a grown spiral), sun 8, its world 3 (temperate); the land's own landing. Never changed without a word here.
The clock of rides 1 and 2 is no more: see ride 3. To ride: `node Temp/JOURNEY/ride.cjs --build`, then `--part in|out|under --to <folder>` side by side, then `strip.cjs <folder> <rides/date-time> --before <the last ride>`.

## Proved
- **Without the key the page is `main`'s, cell for cell:** the whole of ride 2 against `main` adfd17126: 1,604 pictures in 27 scenes, none differs. `NEAR_WAYS` left on, on purpose: seen at the first picture (at the first join).
- **With it every switch is on before the sky makes its world;** five planted faults, each seen: a switch forgotten, the thread never told, the land sent for too early, two ways of the web at once, a switch left on. `node Temp/check-journey.cjs --plants [--same <a folder with main in it>]`.
- Types, lint (no error), tokens and build: green. The lanes' own checks over the whole: `near-ways` and `gas-world` green over ride 1's whole; the web's four follow with the next push.

## Clashes
Files with words: `FEEDBACK.md` always as `main` has it, `docs/omega-files.md` with both sides. In code: `backdrop.worker.ts` (the land's messages and the web's door: both kept) and, with the newest `main`, one line of names in `cyclical/dive.ts`.
