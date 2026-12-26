# THE JOURNEY: report

**The key: `?journey=1`** (`app/lib/backdrops/journey-key.ts`; `&land=soft` without a real card). Newest ride on top. Ride 6 is on `claude/journey-6`, ride 5 on `claude/journey-5`, ride 4 on `claude/journey-4`; `claude/journey` rides no more.

## Ride 6, 26 December, 00:26Z to 01:12Z: `rides/2026-12-26-0020/`, on `claude/journey-6`
**From the whole web in the dark to a river bank in a true world, by one wheel: 202 stills, NOT ONE CUT, in or out, no page error.** Universe 523, the galaxy, sun and world that are in it by themselves, the land of the hour made ahead on this machine. Beside ride 5 in `beside-1.png` and on (another galaxy; `beside.tsv` says for every roll which of ride 5's lies beside it); `marks.tsv` says what isn't right and whose it is.

**Is the way whole? From the galaxy down, yes.** The CUT at the sun is gone, the ball turns no other face to one, no stone stands among the arms, and no flat green lies to the horizon. **Between the rope and the galaxy, no:** from 18 on the web's finer depths don't come, and from 29 to 31 there is nothing but a speck on black. That is the one hole left on the way in. **Ridden once more with a lost leaf of the web heard, that hole is closed** (`6b-web-goes-on/WHY-NO-LEAF.md`), and with that web the film is made. **On the way out the web outside the map never comes:** at 1.05 maps wide the page waits for ever, and there I ended the ride. The whole in the dark was not reached again.

| Marks | As it shall be | Nearly | Not yet | Black |
|---|---|---|---|---|
| Way in, ride 5 (147) | 58 (39 of 100) | 76 (52) | 13 (9) | 0 |
| **Way in, ride 6 (0 to 153, FEEDBACK 01:00Z)** | **50 (33)** | **89 (58)** | **12 (8)** | **3 (2)** |
| Way out, ride 5 (49 stills) | 8 | 30 | 1 | 10 |
| **Way out, ride 6 (156 to 201, 46 stills, this lane's marks)** | **25** | **15** | **5** | **1** |

| Count, by the number alone | Ride 5 | Ride 6 |
|---|---|---|
| CUTs | 2 | **0** |
| Black on the way in (under 3 cells of 100 brighter than 24 of 255) | 6 | 17: 29 to 31 the hole in the web; 35 to 43 the galaxy small in the dark; 108, 109, 113 to 115 a world before its band. To the eye only the first three |
| Black on the way out | 10 | 5: 186 to 190; to the eye only 190 |
| LATE | 15 | 10: 31, 32, 125, 139, 150; out 184, 189, 190, 200, 201 |

**The way out was judged at 01:54Z:** 23 as it shall be, 17 nearly, 5 not yet, 1 black (this lane had put 167 and 168 one higher).

### THE FILM: `film/the-whole-film.mp4` (1 minute 49) and `film/second-half.mp4` (its last 1 minute 16), 1,920 x 1,080
**One take, from the whole web in the dark to a clear river in full day, without a cut.** The second half is the same take from 0:32.9 on, the galaxy whole. Sheets beside them.

**Not right in it, the worst first**
| Second | What | Whose |
|---|---|---|
| **1:28.7** (0:55.8 of the second half) | **the ball jumps down by 14 of 270 rows in one picture,** and back by 9 to the side within the next three: the orbit's camera has its middle at row 121, the ground's at 135, and one hands over to the other. `the-one-jump-1.28.7.png`. In the trial the ball was larger than the picture there, so nobody saw it | the hand-over from orbit to the ground (`step-visit.ts`, `step-ground.ts`; read off the picture, not tried in the code) |
| 0:21 to 0:24.7 | a blue rim comes about the two holes and goes again; by the code the realm's pulse. A dotted yellow loop beside the larger: by the code (`drawStreams`) a galaxy winding into its hole, so the page's and not the pointer's; left in | the map |
| 0:22 to 0:26 | the great rope slides out of the picture, up and to the left; the galaxy hangs on finer threads | `claude/the-seam` |
| 1:21 to 1:28 | today's clouds lie over the ball and are gone as the finer one comes | `land-for-all` |
| 0:07.2 | one faint leap on the map, 1.5 of 255 | `one-cloth` |

- **`leaps.py`:** two in 3,282 pictures: 0:07.2 and 1:28.7. The wheel's beats: none.
- **Looked at** as sheets of one to three pictures a second all the way, the jump picture by picture; not as a running film, which I can't see.
- **The conditions of 02:28Z and 03:13Z:** day all the way down, the sun rises from 0.25 at the ball to 0.77 at the bank (its sine; 0.6 was asked for); no clouds overhead; no bracket, no words; `?wheel=1`; three rolls a second from the arms to the sun and in the empty stretch before the galaxy, coming on and going off by a picture or two a roll; six seconds at the bank.
- **Its web:** `claude/the-seam` 562adbe49 with four lines of this lane (`--hear`: a lost leaf is heard), the limit on. With it `the-sky` ee6420b95, `land-for-all` 66e15cb8a and of it 171f6b36e and `globe.ts` of 68c8f9ff5. **All of that, the bracket left out and the switches on, in a copy alone; nothing of it is committed as code.**
- **Waits cut out:** 46, 414 s, in `film.json`; 182 pictures of the web waited for the page's helpers, 20 s at the most. It shows a page that keeps up. This machine didn't.
- **Why another minute than the ride's (25.31):** that world's year is 149 seconds. At the ride's minute the sun never stands higher than 0.38 over the landing; half a year on it goes up to 1.
- **To make it again** (19 minutes): the hour's files, `ride.cjs --build --hear --bare --lift 0 --hours <folder>`, `film.cjs <folder> --in --way Temp/JOURNEY/way-523.json`. `film.cjs --scout --minute <m>` reads the sun beforehand, 4 minutes.

**What went in**
| | |
|---|---|
| `claude/the-web` ef155e7b4, round 11 | the only source of the web |
| `claude/the-seam` c191cbb0c | joined on top |
| `claude/the-sky` bfbf7ad5a | no stones; its kernel for the smoke. **Not in the ride:** e8b28c9c3 (no grey blotches in a small galaxy), which came while it rode |
| `claude/land-for-all` aef02e95b | the world of the hour, with `main`'s memory of the land |
| `main` 38b7a15eb | |
| **In the ride's own copy alone, never committed** | `LAND_FOR_ALL.on`; a card the processor imitates counts; the land isn't given up for slowness; `HOLDS.most` 600 to 1600, as told at 00:15Z |

**What the joins had to decide**
- `nebula/live.ts`: the sky's side, whole. `grown/record-live.ts`, `fly-the-land-file.ts`, `round/round.ts`: land-for-all's own join of `main`. `shade.ts`, `land-helper.ts`: land-for-all's. `light-way.ts`: the web's width and land-for-all's words, both.
- `backdrop.worker.ts`: the journey's key and the watcher for the world of the hour stand side by side.
- `journey-key.ts`, one line: where `LAND_FOR_ALL` is on, the key asks for no prepared world. With the switch off it is as it was.
- Types green, lint green over the files joined by hand. The key's claim holds with its seven planted faults (`check-journey.cjs --plants`). **Not run:** the lanes' own checks over the whole, and the page without the key against `main`.

### The page's memory (the one tab from outside, GB; every still has its own in `rolls.tsv`)
| | The whole web | The map | In the rope | At the galaxy's door | The galaxy whole | Among the arms | At one sun | The ball | The bank |
|---|---|---|---|---|---|---|---|---|---|
| Ride 5, in | 5.4 | 8.3 | 8.5 | 10.2 | 10.3 | 10.3 | 10.3 | 10.4 | 10.9 |
| **Ride 6, in** | **0.9** | **0.9 to 1.2** | **1.0 to 1.2** | **1.8** | **1.8** | **1.8** | **1.7** | **1.6** | **2.0 to 2.1 (3.0 for one still)** |
| Ride 5, out | 11.9 | 11.8 | 11.6 | 11.6 | | 10.4 | 10.8 | 10.6 | 10.6 |
| **Ride 6, out** | not reached | 1.6 to 1.8 | 1.8 to 1.9 | 1.7 | 2.1 | 2.3 | 2.2 | 2.0 | 2.3 |

**The web gives back what it holds now:** a fifth of ride 5's at the bank, where it had 10.9 GB, and out at the map again one has 0.8 GB more than at the start and not 6. (`claude/web-memory` is in the web since round 11.) From 129 to 199 a trial film ran in a tab of its own, and the number is the larger of the two tabs. The limit was lifted to 1600 for this ride, so the web's places are no measure of what a visitor's page holds there. And there is no graphics card here: what would lie on one lies in another process and isn't in these numbers.

### Three things of my own making, so that nobody looks for them in the page
1. **The first try (rolls 0 to 32, pushed at 00:24Z) was partly my tool's fault.** The ride's stopped clock made the page throw the way to one galaxy away at every step. Mended, and ridden anew from the whole. The black at 29 to 31 stayed, so that is the page's.
2. **Day and night at 119 to 127, and 163 to 167 on the way out, go by leaps.** A day of this world is 18.6 seconds and goes by the page's own running time, which this ride doesn't stop; where it waited 20 to 60 s for the land, one to three days went by. Lower down the page itself slows the day, and from 1,500 km on the light stands.
3. **LATE at 125, 139 and 150** comes from four processors that imitate a card; a trial film ran beside the ride from 129 on.

### Better than ride 5
- **No CUT.** 93 to 125, from the sun in its rings of dust along the edge of its disc to a point, a marble, a ball with islands: one way, one sky, and out again past the same sun and out of the same galaxy.
- **50 to 66: no stone,** in this galaxy and in ride 5's young one (`young-beside.png`: its stills 16 and 24, ride 5 left, now right; all 50 in `young-1.png`, `-2`).
- **128 to 153: the land.** Coasts and rivers from 1,500 km, golden ranges with ribs, a gorge, a clear river, trees, evening light on rock and snow. Ride 5 had two flat greens to the horizon at its 129 to 131.
- **174 to 178 out:** the galaxy's whole band with its glowing heart behind the sun; ride 5 had grey blotches there.
- **191 on, out:** the web is there again after one black still, where ride 5 had six.

### Not right, the worst first (rolls as in the strip; `out` from 156 on)
| Rolls | What | Whose |
|---|---|---|
| **200, 201 out** | **The web outside the map never comes.** At 1.05 maps wide there are only the map's points on black. The page says it waits (`out.waits`), `wideCloth` gives nothing, both helpers have been without work for two and a half minutes. Whoever rolls on goes nowhere. The hour stood at 26.9 | the-web: one-cloth (`out-journey.ts`, `under-pane.ts` `wideCloth`); `claude/the-seam` |
| **20 to 34; 190 to 193 out** | the finer depths never come: the coarse web blown up into one smooth beam, at 28 a band with steps, 29 to 31 nothing at all, 32 to 34 another web in specks, a minute late. The map's web is gone by 25 million light-years, the galaxy's own begins at some 12 (`PANE.comes`), and nothing stands between. At roll 21's place for two minutes the web says that all its depths are there and asks for nothing: `stand-at-21/` | `claude/the-seam` (THE WEB GOES ON) |
| 67 to 93 | suns at every roll, but strewn evenly; from 77 to 83 no band at all | the arms' hand-over, `near-ways` |
| 133 to 137; 161 out | clouds stand over one who is 75 km up, all at once, in coarse dots | `fly-the-land` |
| 121 to 122; 164 to 165 out | today's clouds lie over the ball while it is far off and are gone in one roll as the finer one comes; out again the same way back | `land-for-all` (its clouds from above) |
| 143 to 144 | the valley's floor goes from olive to bright green in one roll, between 200 and 100 m | `land-for-all` (told already) |
| 130 to 131 | the sky goes from black to violet in one roll, between 445 and 245 km | `fly-the-land` |
| 172, 173 out | flat brown patches with an edge in the band | `near-ways`; the sky's e8b28c9c3 may have it |
| 189 to 194 out | a hole's companion's way as a dotted yellow loop, unlike anything about it | the map |
| 9, 10 | the finer web comes in as a field whose edge one sees, right | `one-cloth` |
| 55 to 63 | nine rolls nearly alike: 10,900 to 7,300 widths of the system | the arms' stride |
| `young-1.png`, 0 to 9 | the web in giant blocks behind the young galaxy. **That build had round 11 without the-seam's newest;** in the great ride, with it, no such block was seen | cured, it seems, by c191cbb0c |

### In motion, from the galaxy to the river: `trial-galaxy-to-river.mp4` (1 minute 20, 1,920 x 1,080), for the builders
**Not the film, but the trial before it** (the film is above). This is the second half of a take that began at the whole (0:33 of it, `trial.json` has its rolls, waits and the sun's height). Two rolls a second, `?wheel=1`, by day; the lanes' newest (`the-sky` ee6420b95, `land-for-all` ed2aeb38a, `main` as of 01:14Z).
- **`leaps.py` finds not one leap in these 80 seconds.** Ride 5's film had its CUT and the ball's turn here. The beats of the wheel are gone: 2 pictures by the count, 184 before.
- **Looked at** as sheets of one to three pictures a second, the ball's coming picture by picture; not as a running film, which I can't see.
- **The bare grey ball with a ring** (FEEDBACK 00:23Z): not here. A grey-blue point turns blue within some eight pictures (at 0:49 of the piece), four of them with a pale rim.
- **The ground changing colour over the bank:** no leap; between 200 and 100 m (1:10 to 1:11) the valley's floor still goes from olive to bright green, evenly now.
- **Clouds overhead from 75 km down** (1:04) are still there, in coarse dots. *`fly-the-land`.*
- **The sky's shade goes over the snow range** at 1:06; from there to 1:10 much of the land lies in shade, for the sun is only 0.36 high (its sine).
- **The sun is too low in it** (0.38 at the bank); how the film has a higher one stands above.
- **Two faults of the film's own, mended** (both were in ride 5's as well): it never waited for the way to one galaxy; and it never asked whether a picture of the web was still being drawn. How much of ride 5's cut at 0:26.9 was the page's is open.
- **To make it again:** `ride.cjs --build --hours <folder>`, `film.cjs <folder> --way Temp/JOURNEY/way-523.json`.

### How it was ridden
`way-523.json`: minute 24 as in ride 5, the galaxy by its seed, the same stages and strides; from where one follows its world on a roll takes a tenth of a second of the hour instead of a whole one.
**To make it again:** the hour's files (`LAND_HANDS=4 node Temp/land-for-all/hour.cjs 523 --minutes 60`, 7 minutes here), then `node Temp/JOURNEY/ride.cjs --build --hours Temp/land-for-all/out/hours` (`--lift 0`: the web's limit as it is), `node Temp/JOURNEY/ride.cjs --part all --way Temp/JOURNEY/way-523.json --to <folder>` (46 minutes), `strip.cjs`, `marks.cjs`. `--most 21 --stand 120`: stands at a roll and writes down what the web says.

## Ride 5, 25 December, 22:37Z to 23:24Z: `rides/2026-12-25-2237/`, on `claude/journey-5`
**The whole way once more, by one wheel, in ride 4's own galaxy: 197 stills, 2 CUTs (both the land's), no page error.** Beside ride 4 in `beside-1.png` and on; `marks.tsv` says for every roll what isn't right and whose it is.

**Is the dark cured? Yes, on the way in.** 61 to 72 have 4.2 to 7.7 cells of 100 brighter than 24 of 255, where ride 4 had 1.1 to 3.4: single suns, thousands of them, and from 69 on a band among them. They lie rather evenly, like snow, so there is light all the way but till 69 little to steer by. **On the way out it is worse than ride 4:** once out of the galaxy there is no web at all for six stills.

| Marks | As it shall be | Nearly | Not yet | Black |
|---|---|---|---|---|
| Way in, ride 4 (0 to 146) | 53 | 77 | 6 | 11 |
| **Way in, ride 5 (0 to 146, FEEDBACK 23:17Z)** | **58** | **76** | **13** | **0** |
| Way out, ride 4 (50 stills) | 10 | 27 | 7 | 6 |
| **Way out, ride 5 (49 stills, this lane's marks)** | **8** | **30** | **1** | **10** |

| Count, by the number alone | Ride 4 | Ride 5 |
|---|---|---|
| Black on the way in | 18 | 6: 39 to 44, the galaxy small in the dark, which is no black picture to the eye |
| Black on the way out | 6 | 10: 180 to 189 |
| CUTs | 2 | 2: 88 in, 157 out |
| LATE | 9 | 15: 32, 61 to 63, 141 to 147 at the bank, 148, 175, 184, 185 |

**What went in**
| | |
|---|---|
| `claude/the-sky` 1bfb1e2bc | the light, the door, the neighbours' place, near ways 3 |
| `claude/the-web` feefb8628, round 10 | the only source of the web |
| `main` 6f1002355 | with the land's memory |
| **Left out** | `claude/the-seam` and `claude/web-memory`: neither said READY when the ride set off (22:37Z), and `web-memory` wasn't in the web |
| Switches, by the key only | the sky's own ONE switch for the arms and the near ways (`wayIn`), true worlds, the gas way, one cloth with the way to one galaxy |

**What the joins had to decide**
- `cyclical/dive.ts`: `skyNow` as the sky's report says. **More than text:** the door that never stands measured how far one has crept from `ZOOM.most`; with the way to one galaxy on the web goes farther in than that, so it would have stood still there and eaten the rolls. It measures from `deepestOf` now, in both places. Not proved by a check of its own; in the ride nothing stood.
- `terrain/round/land-helper.ts`: `main`'s store with a limit in bytes, beside the things that stand on the land; the squares they stand on are kept as well. **`claude/land-for-all` has made the same join its own way, and a little better** (it also lets go of a dropped square's land): take that one.
- `fly-the-land-on.ts`: two cures for the same fall that stood still; `main`'s stands.
- `starfieldplus/nebula/`: the sky's side, as told. **So `main`'s cure for a dead sun's glow (c3f7f0e89) is not in this ride:** the sky joined `main` before it. This way meets no such cloud. For the sky to take in.
- Types green, lint green over the files joined by hand, the key's claim holds with its seven planted faults (one of them looks at the sky's switch now); of the land's checks `check-choose-land` REST and SPARE hold, in a tree where nothing stands on the land. **Not run:** the lanes' own checks over the whole, and the page without the key against `main`.

### The page's memory (the one tab from outside, GB; every still has its own in `rolls.tsv`)
| | The whole web | The map | In the rope | At the galaxy's door | The galaxy whole | Among the arms | At one sun | The ball | The bank |
|---|---|---|---|---|---|---|---|---|---|
| In | 5.4 | 8.3 | 8.5 | 10.2 | 10.3 | 10.3 | 10.3 | 10.4 | 10.9 |
| Out | **11.9** | 11.8 | 11.6 | 11.6 | | 10.4 | 10.8 | 10.6 | 10.6 |

As in ride 4, half a GB less at the end. It is the web's still: 10.2 of it are there before one is in a galaxy. `claude/web-memory`, which cures it, isn't in here.

### Better than ride 4
- **61 to 72: the dark is gone** (above). 73 to 87: one calm band of single suns, no grey in it.
- **88 to 121: the grey blotches behind one's world are gone,** or a faint haze at most.
- **1 to 4:** the map's dust comes up on its threads; no oblong patch.
- **31:** no yellow tubes over everything.
- **179 to 183, out:** the row of grey discs that stood still beside a shrinking galaxy is gone. (From within, at 175 to 178, it still lies over the sky.)

### Not right, the worst first
| Rolls | What | Whose |
|---|---|---|
| **184 to 189, out** | **No web at all, six stills, from 9.5 to 270 million light-years wide:** a few points on black. The page knows of its web here (`under` has six depths, the way to one galaxy says `row 1:` and has no picture) and is making that of the hour's NEXT moment (`next` has all six depths) while nothing is laid for this one. The same fault as ride 4's 189 to 192, now from the galaxy's edge on. 184 and 185 waited a minute each. Then 190, one flat violet tube with stepped edges | the web under the map and the way to one galaxy (`under-pane.ts`, `toward-*.ts`); `claude/the-seam` has it in hand |
| **51 to 58** (and 49, 50, 59, 60) | **New: the stones.** Round balls of loose dots, black, rose and blue, come up over the galaxy whole; among the arms they are flat grey, green and brown lumps with an edge, before the glow. Read in the code, not tried: `hearth-live.ts` `clouds: ARMS.on ? (1 - plain) ** 1.5`, by which the clouds come in little by little from far out (the sky's join 19) and are laid as a share of their dots | `the-sky` |
| **30** | from 79 cells of 100 lit to 9 in one roll: golden ropes to dark powder. The seam of ride 4 (31 to 32), one roll sooner | the way to one galaxy; `claude/the-seam` |
| 32 | another drawing of the web in one roll, brown with yellow dashes, after a minute; from 33 on a closed yellow ring hangs beside the galaxy | the same |
| 129 to 131 | two flat greens to the horizon | `fly-the-land` |
| 88; 116 to 117; 157 out | the CUT; the ball turns another face to one in one roll; the CUT on the way out | the land's key; gone with `land-for-all`, says FEEDBACK |
| 141 to 148 | **New: at the bank the two helper threads never get done.** The picture stands and is whole, but they go on being asked and answering: at the bank some 6,000 answers each, where 18 m up they had 2,300, and in ride 4 all was quiet after 8 to 24 s at rest. What is thrown away for the limit's sake seems to be asked for again at once; I haven't tried whether it is `main`'s limit alone or my join of it | the land's memory (`kept.ts`, `land-helper.ts`) |
| 158 to 169, out | the grey blotches are still there, behind the ball by night and all round its sun. One comes out at another sun than one went in by, in a small galaxy | `near-ways` (its band there) |
| 122 to 125 | from stars to blue in one roll, at 250 km; the clouds are there in one roll and over one who is 76 km up | `fly-the-land` |
| 100 to 110 | ten of these eleven rolls change under 2 cells of 100 | `true-worlds` with `near-ways` |
| 39 | the galaxy's threads are gone in one roll (ride 4: at 43) | the way to one galaxy |
| 61 to 63, 175 | a minute late: a cloud still being looked at | `nebula` |

### The stretch from the arms to the first sun, in a young and in an old galaxy (`young-1.png`, `-2`, `old-1.png`, `-2`; every roll in numbers in `young.tsv`, `old.tsv`)
Same universe and hour's length, another minute: `way-young.json` (minute 18, galaxy 9201, sun 197) and `way-old.json` (minute 29.1, galaxy 8813, which is the one of the great ride, grown old; sun and world stand in the file). The stills were taken from the galaxy whole on; on the web before it the ride waited 6 s a roll at the most.

| | Lit cells of 100, among the arms to the sun | The most the light falls from one roll to the next | |
|---|---|---|---|
| Young | 55 to 8 (at 9,250 widths of the system off), up again to 41, then evenly down to 3.2 at the sun | 0.49 at 11,600, 0.68 at 9,250, 0.48 at 113, 0.67 at 71 | two torn blue clouds one flies past (25 to 28) are the finest thing on this way; **the stones are here too:** balls of loose dots at 11 to 19, from 21 to 34 one flat grey-brown stone in the middle of the band |
| Grown (the great ride, 49 to 87) | 54 to 4.2, up again to 12.7 | 0.43 in cells, at 15,950 (26.8 to 11.4) | the stones, 49 to 60 |
| Old | 45 to 6.4, up again to 9 | 0.70, at 131 | **the evenest of the three:** red glow, torn lanes, then a broad band of suns all the way; one rose cloud of loose dots at 9 to 11, no other stone |

- **No roll is black among the arms in any of the three.** Under 3 cells are only the galaxy itself while it is still small (young 3 and 4, old 0 and 1).
- **The young one is the poorest at the sun:** 3.2 to 3.9 cells of 100, a thin band over an empty lower half, where grown and old have 9 to 10. There the light falls to half in one roll at 113, where the arms hand over. *`near-ways`, with the arms.*
- **New, and ugly: old 2 to 7, coarse yellow and grey blocks over the whole sky behind the galaxy,** for six rolls, gone in one at 8. The way to one galaxy had only its pictures for 4 and 2 million light-years ready (`row 1: 4.00 2.00`) and stretched the last of them to a view several times narrower. This ride hurried on the web, so it isn't in the great one, which waited; but whoever rolls straight in is just as quick. *`toward-*.ts`.*

### The film, in and out: `film-in.mp4` (1 minute 42) and `film-out.mp4` (1 minute 14), 1,920 x 1,080
One take of 5,298 pictures, no page error, laid down as two files for their size; **the seconds below go through both,** so `film-out` begins at 1:42.2. Two rolls a second, rests as in ride 4: the whole (0:00), the map (0:10), a rope (0:18), the galaxy whole (0:35), its arms (0:39), the sun (1:00), the world (1:19), the bank (1:38); on the way out none but the last (2:53). 480 x 270 cells of four screen dots; the corner's words aren't in it.
**What was cut out:** only waits, as in ride 4: 48 on the way in, 280 s, and 42 on the way out, 267 s, each with its second in `film.json`. Most lie between the ball and the bank, both ways, 6 s a roll, for the two helper threads that never get done.
**Looked at** as sheets of two pictures a second all the way, and the hardest leaps picture against picture; not as a running film, which I can't see. **The film goes faster than the ride waits, so it shows some things the stills don't,** and the other way round.

| Second | What leaps | Whose |
|---|---|---|
| all along | the movement goes in beats, two a second, as in ride 4 (184 pictures by the count) | the wheel's law |
| 0:09.9 | on the map one picture is a shade darker and the next is back | `one-cloth` |
| **0:26.9 to 0:26.93** | **the hardest cut on the way in, the same as in ride 4:** the web swells to thick yellow in one picture, with the other one seen through it, and in the next there is only the other, dark, lying another way | the way to one galaxy; `the-seam` |
| 0:28.6; 0:29.7 | the ropes lose a third of their light in one picture; then half of it in three | the same |
| 0:38 to 0:46 | the stones come up, grow, and go by as grey and brown lumps | `the-sky` |
| 0:46.0 | the glow drops by a sixth in one picture | the arms |
| **1:07.0 to 1:07.5** | the CUT: from the sun in its band to a sky all but empty, which spins; half a second later the band is there at once, **and it is the old one with its grey blotches, with a red cloud,** behind one's world till 1:24. The stills had them on the way out alone | `fly-the-land` (the CUT); `near-ways` (the blotches, in a small galaxy) |
| **1:23.3** | the ball turns another face to one in one picture | the land's key |
| 1:27 to 1:27.5 | the clouds are there at once | `fly-the-land` |
| 1:38 to 1:42 | at rest on the bank the clouds go in steps, every fourth picture, and nothing else moves | see below |
| 2:15 to 2:15.5 | a grey band becomes an even field of suns within half a second | galaxy arms (small galaxies) |
| 2:22 on | star-birth clouds, the finest thing on the way out | |
| **2:26.7** | the web is behind the galaxy in one picture: coarse, blurred, yellow | the way to one galaxy |
| **2:31.7** | **all of it is gone in one picture; for four seconds a speck on black** (the stills' 184 to 189) | the web under the map and the way to one galaxy; `the-seam` |
| **2:35.9 to 2:36.3** | a web comes in three pictures, swells to white and yellow, and is another one, finer and torn, a third of a second later | the same |
| 2:43.0; 2:46.0 to 2:46.8 | the web is an oblong in the black for a moment, twice; then the wider one is there at once (2:43.3, 2:46.8) | the web under the map |
| 2:52.3 | the map's points go out in one picture | `one-cloth` |

**The clouds that go in steps (asked at 21:10Z): read in the code, not tried on the plain page.** The land draws a new picture only when the card has finished the last one (`rested` in `fly-the-land-on.ts`), and till then the old one stands. The card is imitated here and slow, so that would be this machine and not the page's clock.

### How it was ridden
`way.json` as at ride 3. One page, nothing beside it but strips and sheets made of stills already taken. 47 minutes; the two stretches five minutes each; the film 20.
**To make it again:** `node Temp/JOURNEY/ride.cjs --build`; `node Temp/JOURNEY/ride.cjs --part all --to <folder>`; `node Temp/JOURNEY/strip.cjs <folder> docs/lanes/journey/rides/<date-time> --before <the last ride>`; `node Temp/JOURNEY/marks.cjs <the ride> <a list>`; `node Temp/JOURNEY/ride.cjs --part stretch --way Temp/JOURNEY/way-young.json --to <folder>` and `stretch-strip.cjs`; `node Temp/JOURNEY/film.cjs <folder>`; `leaps.py <film.mkv> <film.json>` (new: the wheel's own beat is counted apart); `film-sheets.py`; `look.cjs` (stills in full size beside the last ride's).

## Ride 4, 25 December, 20:04Z to 20:47Z: `rides/2026-12-25-2004/`
**From the whole web in the dark to the grass on a bank and out to the whole again, by one wheel: 198 stills, 2 CUTs (both the land's), no page error.** Beside ride 3 in `beside-1.png` and on; `beside.tsv` says for every roll which of ride 3's lies beside it, `marks.tsv` what isn't right and whose it is.

**Is the dark cured? No, not in this galaxy.** Between its arms and its first sun, black by the count (under 3 cells of 100 brighter than 24 of 255): ride 3 had 14 rolls (96, 97, 100 to 111), this one 11 (62 to 72). The band comes up four rolls sooner (at some 700 widths of the system instead of 220) and evenly, and suns stand all the way. But from 62 to 72 there are 1.1 to 2.8 cells of 100 lit, and nothing to steer by. This is a **grown** spiral; the sky's own table has only 1.2 to 3 of 255 of light for one there, and 10 to 20 for a young one.

| Count | Ride 3 | Ride 4 |
|---|---|---|
| Black on the way in, same places (whole web past the map to the bank) | 20 of 145 | 18 of 148: 38 to 44, the galaxy small on black; 62 to 72, the dark |
| Black on the way out | 7 of 44 | 6 of 50: 181 to 184, 190, 191 |
| CUTs on the way in | 3 | 1 (88, at a point) |
| LATE | 12 | 9 |

Marks on the way in as FEEDBACK gave them at 20:41Z (0 to 146: 53 as it shall be, 77 nearly, 6 not yet, 11 black); 147, the same bank once more, and the way out are this lane's own: 10 as it shall be, 27 nearly, 7 not yet, 6 black of 50.

**What went in**
| | |
|---|---|
| `claude/the-sky` **65b3cf1d6** | Three minutes newer than the 316b943bc asked for, which it holds. Taken for the near ways' newest in it: the band no longer ends upright, a fault the sky itself names first. Also the gas world's fourth round and `nebula-near`'s newest. |
| `claude/the-web` 148fa4946, round 8 | the only source of the web |
| `main` 448a99441 | the land with its cures |
| Switches, by the key only | ONE for the arms and the near ways together (`openGalaxy`), true worlds, the gas way, the web's one cloth with the way to one galaxy. **Off:** the galaxy's map, the torn galaxy, `nebula-near`'s three ways to meet a cloud: this way goes through none. |

Clashes, all additions side by side but these: `terrain/round/shade.ts` (the frame's own axes from here, `main`'s early start of the nets), `cyclical/sim.ts` `dotAt` (the web's true place of a galaxy, then the torn one's), and in the galaxy's own files the sky's side everywhere. Types green, lint green over the files joined by hand; the key's claim holds with seven planted faults, one of them new (the arms without the near ways). **Not run:** the lanes' own checks over the whole, and the page without the key against `main`.

### The page's memory (the one tab from outside, GB; every still has its own in `rolls.tsv`)
| | The whole web | The map | In the rope | At the galaxy's door | The galaxy whole | Among the arms | At one sun | The ball | The bank |
|---|---|---|---|---|---|---|---|---|---|
| In | 5.4 | 7.3 to 8.4 | 8.2 | 9.4 to 9.9 | 10.0 | 10.0 | 10.1 | 10.2 | 10.9 (11.3 at most) |
| Out | **12.5** | 12.1 to 12.5 | 11.6 | 11.8 to 12.5 | | 11.2 | 11.2 | 11.0 | 11.2 |

**It is the web's, and it is never given back:** 9.9 of the 10.9 GB are there before one is in a galaxy, and out at the whole again there are 7 GB more than at the start. From the galaxy to the grass and back it adds some 1.3 GB. The clock stands between two rolls here, so a visitor's page may do otherwise. The machine has 16 GB and a swap file; 0.6 GB of it were used at the end.

### Better than ride 3
- **5 to 29: one web, 25 rolls in a row.** The map lies on its own threads, where blue bands lay beside them; one rope to follow, finer at each roll. No CUT, no powder, no rags (62 to 66 in ride 3).
- **89 to 108: a world to steer by at every roll.** With true worlds on it is a point of light from the first roll on. Ride 3 had seven rolls with nothing to go to.
- **117 to 121 and 132 to 147:** the ball with its rivers, the gorge with its wood, grass and stones before one's feet.
- The way out from the bank to the ball shows the same places as the way in.

### Not right, the worst first
| Rolls | What | Whose |
|---|---|---|
| 62 to 72 | the dark before the first sun (above); 61 and 62 LATE, a cloud still being looked at | the arms, `galaxy-judge-2-1225`: their hand-over in a grown galaxy |
| 189 to 192, out | **the web is gone for four stills:** at 189 its last picture lies as an oblong in the black, 190 and 191 are black, 192 has the old map's blue threads. Ride 3 had a web there. The page was making the web of the hour's NEXT moment then (`next` has all six depths, the helpers owe answers) and says nothing is missing for this one, so this ride did not wait. A hand that rolls out would see the same. | the web under the map (`under-pane.ts`) |
| 185 to 187, out | out of a galaxy: a brown web over everything in one roll, then coarse blocks, then a patch with torn edges | the way to one galaxy (`toward-*.ts`) |
| 31, 32 | thick yellow tubes, 96 cells of 100 lit; one roll later 9, another web, after a minute's wait | the same |
| 176 to 183, out | **new to the strip: a row of grey discs and leaves that stays as large and where it is while the galaxy shrinks to a speck.** By the code these are the galaxy's neighbours along its thread, drawn at infinity (`drawFarGalaxies` in `galaxy.ts`, from `websky.ts`): right from within, wrong from outside. Read in the code, not tried. Ride 3 came out of another galaxy. | `main`; nobody has it |
| 129 to 131 | two flat greens to the horizon | `fly-the-land` |
| 122 to 125 | from stars to a blue sky in one roll, at 250 km; the clouds are there in one roll and stand over one who is 76 km up | `fly-the-land` |
| 88 to 116 | grey-blue blotches like camouflage behind the world, for 29 rolls: the band seen from the land's own world | `near-ways` |
| 100 to 107 | eight rolls in which under 2 cells of 100 change: the world grows from a point to 30 cells and nothing else moves | `true-worlds` with `near-ways` |
| 157 | the CUT on the way out: another sky in one roll, the ball by night with its lands as outlines | `fly-the-land` |
| 50 to 60 | the lanes like cut-outs on a smooth glow, which turns from gold to salmon at 53 | the arms |
| 3, 4, 9 to 11 | a patch of finer or yellower web comes in as an oblong whose edge one sees | `one-cloth` |

### How it was ridden
`way.json` as at ride 3. One page, nothing beside it but the making of strips from stills already taken. Every still waited for its page as in ride 3, the second of the hour passing at its true pace after each roll. New in the tools: the memory at every still; `strip.cjs --before` lays a ride beside one that went by other parts, by place.
**To make it again:** `node Temp/JOURNEY/ride.cjs --build`, `node Temp/JOURNEY/ride.cjs --part all --to <folder>` (44 minutes), `node Temp/JOURNEY/strip.cjs <folder> docs/lanes/journey/rides/<date-time> --before <the last ride>`.

### The film of the way in: `rides/2026-12-25-2004/film.mp4` (1 minute 44, 1,920 x 1,080, 60 MB)
Two rolls a second, three seconds' rest at the whole (0:00), the whole map (0:10), a rope (0:18), the galaxy whole (0:36), its arms (0:40), the sun (1:00), the world (1:21) and four at the bank (1:39). The page's own picture and nothing else, 480 x 270 cells of four screen dots; the corner's words aren't in it.
**To make it again:** `node Temp/JOURNEY/ride.cjs --build`, then `node Temp/JOURNEY/film.cjs <folder>`: 15 minutes in all here. `python3 -I Temp/JOURNEY/leaps.py <folder>/film.mkv` lists where it leaps.
**What was cut out:** each picture has its own thirtieth of a second, however long the machine takes over it; and where the page's helpers still owed something, the moment stood till they had answered, 6 s a roll at the most (more at a rest). 51 such waits, 272 s, each with its second in `film.json`: 34 s on the map and into the rope (0:04 to 0:16), 13 s before the galaxy whole (0:33), 32 s at the ball (1:20 to 1:21), some 180 s in every roll from there to the bank. In most of those last the 6 s ran out before all squares of land had come; no hole is seen for it. What came in during a wait stands there at once.
**Looked at** as sheets of pictures (one to three a second, all the way) and every leap picture against picture; not as a running film, which I can't see.

| Second | What leaps | Whose |
|---|---|---|
| all along | **the movement goes in beats:** each roll starts at its fastest and dies away before the next, so at two rolls a second the way pulses twice a second, most in the web (0:07 to 0:28) and among the arms (0:43 to 0:47) | the wheel's law, everybody's |
| 0:09.5, 0:15.9 | thick threads turn to thin ones, a finer web laid over (both at a wait) | `one-cloth` |
| 0:24.8 | the same web sharper at once | `one-cloth` |
| **0:26.8 to 0:26.9** | **the hardest cut in the film:** the web swells to thick yellow in one picture, then in one other web, dark, lying another way, with two seen through each other between | the way to one galaxy (`toward-*.ts`) |
| 0:28.6 | the same threads at half their light, in one picture | the same |
| 0:35.9 | the faint red veil round the galaxy goes out in one picture | the web about a galaxy |
| 0:49 to 0:55 | the dark: six seconds of thin suns | the arms |
| **1:08.4** | the CUT: from the sun's dust to an all but empty black sky; the band of the new place comes a good second later | `fly-the-land` |
| **1:24.9** | **the ball turns another face to one within two pictures,** and the sky behind it with it | `fly-the-land` |
| 1:39 on | at rest on the bank the sky's clouds go in steps, every fourth picture, and nothing else moves: neither water nor grass. (Whether the film's own clock has a part in it wasn't tried.) | `fly-the-land` |

The web in the film stands at another second of the hour than in the stills, so its threads lie otherwise about the galaxy.

## Ready for ride 4, 25 December, 19:55Z: this lane rides no more, `claude/journey-4` goes on from here
Ride 4 was begun here at 19:13Z, before the word of 19:18Z was read, and stopped at 19:44Z. **It is a trial and counts for nothing:** the sky's cure for the dark isn't in it. Its strips are kept, for they show the join (`rides/2026-12-25-1913-trial/`).

**What this branch holds now** (all of it joined, types and lint green):
| | |
|---|---|
| `one-cloth` eeeb9b8a0, the only source of the web | The key opens one way of the web, one wheel (`webWay` in `journey-key.ts`: `cloth`); `&web=in` still opens the older one, `&web=out` and `=under` are gone. The way to one galaxy is on with it. |
| `galaxy-arms` 9c39a805e, `galaxy-suns` 266539ea9 | They draw their suns themselves; the key fills no slot. |
| `fly-the-land` 11762be0f, `main` as of 17:15Z | Two mends were needed, below. |

**Two things whoever joins the land must keep**
1. **The land sets the whole sky's clock to its own hour (503) as it starts.** With the journey's key that is another universe than `way.json`'s. Now only without the key: in `backdrop.worker.ts` and `CanvasBackdrop.tsx`.
2. **The land draws its first pictures unseen, close to the ball, and the ground's camera stays there:** one stood before the ball in one roll, straight from the sun, and sixteen rolls were missing. `journey-land.ts` lets go of it (`visit.terrain = null`). Seen in the trial: from the sun to a point to the ball, step by step, and the ball no longer spins under one.

**The ride's tools** (`Temp/JOURNEY/`)
- `--part all`: the whole way as one part, by one wheel, from the whole in the dark to the bank and out to the whole again. `--build`, then `--part all --to <folder>`, then `strip.cjs`. Some 50 minutes, alone on the machine.
- **The clock is mended.** Given its second in one jump at each roll, the page took the hour for a hurrying one, began the next moment's web too early, and while that waited for its minute nothing finer was made. Now the second passes at its true pace after the roll, and then the clock stands. **Rides 3 and 3b were made with the jump.** 3b's faults at 35 and 38 to 41 weren't there any more in the trial; whether by this or by one-cloth's own newer pushes, I can't say. Ride 3's web in depth came out alike twice, so nothing speaks against it there.
- `black`: under 3 cells of 100 brighter than 24 of 255. `rolls.tsv` has the page's memory at every tenth still.
- `way.json` is as at ride 3.

**Not done:** one switch for the arms and the near ways together (they are two lines in `SWITCHES`); true worlds; the web's round 8; `the-sky`. Tried in git against this branch at 19:55Z, clashes in code:
- `the-web` 148fa4946: `backdrop.worker.ts`, `terrain/round/shade.ts`.
- `main` ccc9a3ddd: `terrain/round/shade.ts`.
- `the-sky` 316b943bc: `Backdrops.tsx`, `cyclical/road.ts`, `cyclical/sim.ts`, `draw-last.ts`, `posts.ts`, `step-visit.ts`, `terrain/round/shade.ts`.

**What the trial showed** (`strip-1` to `strip-4`: down to the bank; `way-out-1`, `-2`: the way out of a run just before, whose way down has the hole at the sun)
- **From the whole in the dark to one galaxy, no CUT.** One CUT is left on the way in: the land's (88), at a point.
- **Black by the new count: 24 of 142 on the way down.** 62 to 77 is the old dark between the arms and the sun: sixteen rolls. 37 to 44 are the galaxy whole, small on black with its streams about it: black by the number, not to the eye.
- **New, and the worst on the way out (148 to 158):** one comes out of another galaxy than one went into, and the web made for the *first* one lies swollen over the whole sky, four stills; then seven black ones, for nothing has been made about this place. *`toward-*.ts` and the web under the map.*
- 28 to 31: a reddish haze over everything, and in one roll it is gone. 118 to 119: black sky to blue in one roll, as before.
- **Memory of the one tab:** 5.2 GB at the whole, 9.7 at the map, 10.4 among the arms, 10.9 at the ball, 11.5 at the bank, 11.9 on the way out. The machine has 16, and once ended the page at 9.5 with others beside it. I gave it a swap file.

**The switch check, told straight.** Without the key all pictures are `main`'s: 1,604 in 27 scenes, cell for cell (at 00ddde33c, against `main` d92069b70; since then one line has changed, in `journey-land.ts`, which only the key reaches). **But `check-journey.cjs --same` is RED in 20 of 27 scenes** (run at ride 3's commit): it also compares what the corner and the hover say, and those differ. The likely cause is `rope-to-galaxy`'s: the map is told 2 billion light-years wide for everybody, without a switch. I compared the cells apart; the words I haven't gone through one by one. The key's claim and its six planted faults hold.

## Ride 3, 25 December, 18:15Z: `rides/2026-12-25-1700/`, beside ride 2 in `beside-1.png` to `beside-8.png`
**From the whole web to the grass and out to the map again: 224 stills, 4 CUTs.** Same way as before. Built from c447fde85.
**Black, by the count asked for at 18:09Z (under 3 cells of 100 brighter than 24 of 255): 27, of them 20 on the way in** (96, 97, 100 to 111, 129 to 131, 139 to 141) and 7 on the way out. By the old count, which took a veil for light, it was 4 and none on the way in. Ride 2's figures in the table are by the old count: don't lay the two beside each other.

**What went in, on top of what is told below under "Joined for ride 3":** `galaxy-arms` 9b6de7b9f (the page draws the suns itself), `galaxy-suns` 266539ea9 (the small galaxies), `the-web` ca323568c (round 5) and `rope-to-galaxy` 7895a4304, whose way to one galaxy is on with the key's way under the map. **Left out:** `true-worlds` (by the feedback, ride 4), `one-cloth` (ride 3b), `main` after 15:20Z, `the-sky`. The galaxy's map stays off: it shows at rest, and every still is taken at rest.

| Stretch | Stills | Black (ride 2, old count) | Same | CUT | LATE |
|---|---|---|---|---|---|
| the whole web, web behind web | 7 | 0 (0) | 0 | | 0 |
| in the web | 28 | 0 (0) | 3 | | 0 |
| the whole web again, past the map | 5 | 0 (0) | 0 | 1 | 0 |
| the map | 8 | 0 (0) | 0 | 1 | 1 |
| into a rope | 10 | 0 (0) | 0 | | 0 |
| to a galaxy | 16 | 0 (0) | 0 | | 4 |
| among the arms | 42 | 14 (4) | 0 | | 1 |
| its suns, one sun | 8 | 0 (0) | 0 | | 0 |
| its worlds | 16 | 4 (0) | 0 | 1 | 1 |
| the ball | 15 | 2 (0) | 0 | | 0 |
| clouds, country, bank | 25 | 0 (0) | 0 | | 2 |
| out again, every third roll | 44 | 7 (9) | | 1 | 3 |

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
**By one wheel from the whole in the dark to one galaxy whole, and back out: 84 stills, no CUT, 5 black** (39 to 43, by the new count; 41 to 43 are the galaxy small on black). Told apart from ride 3 and not counted into it. Built from `claude/one-cloth` 5f53ed2a8 alone (the web's line up to round 6 is in it), `?journey=cloth`. That switch leaves the way to one galaxy off; in the ride's own copy it opens it as well, for the lane says that it goes on from it.

| Stretch | Stills | Black | Same | CUT | LATE |
|---|---|---|---|---|---|
| the whole web, past the map | 5 | 0 | 0 | 0 | 0 |
| the map | 8 | 0 | 0 | 0 | 0 |
| into a rope | 10 | 0 | 0 | 0 | 0 |
| to a galaxy | 16 | 0 | 0 | 0 | 0 |
| the galaxy whole | 3 | 3 | 1 | 0 | 1 |
| out again, every roll | 42 | 2 | 0 | 0 | 0 |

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
