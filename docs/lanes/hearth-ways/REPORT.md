# HEARTH's nine ways to see it

**Look at:** `WAYS.png` (beside `docs/lanes/hearth/NINE-WAYS.png`), then `ways-film.mp4` (25 s, straight out of the engine: all nine at one galaxy, then in and out in two).
**`HEARTH.on` is still off** and everything here hangs on it: off, there is no key I, no name in large words, and no picture differs.

## What isn't right
1. **Beside the picture you said yes to:**
   - GASES is thinner: its gold comes in beads, where the picture has whole banks of cloud with more red-brown between them.
   - HEAT's red arms are thinner and darker, and the blue-white light round the heart reaches less far out.
   - WHAT IS HAPPENING has fewer middling oranges: more beads, less glowing gas between them.
   - Much of this is the galaxy, not the way: the picture was made of another one, by a bench whose maps were finer.
   - WHAT IS SEALED: the small holes stand in one clump, for that is where this galaxy has them. The picture had them spread. It shows as many as OMEGA lets be there at the galaxy's age: the great one and four or five here, seven round a dying one, not eleven.
2. **Roll while one way goes over into the next, and the old picture stands still as it fades** (half a second), while the new one moves. With the view at rest nothing shows of it.
3. **THE GOO's soft lumps are dealt, not found.** The great round cloud is WEIGHT's own halo, but nothing in OMEGA knows of lumps in it, so each galaxy's come from its own number: the same for everybody, always in the same places.
4. **The heart's shape is a formula, as in step 1**; the map says only whether old suns are there. With none, HEAT has no heart; with half of them it has half.
5. **A round one is black in WHAT IS HAPPENING.** That is right (it has no gas) and the words say so. In GASES it is nearly so.
6. **In the five ways the far stars and the neighbouring galaxies are left out** while a galaxy is seen whole, as on your picture. They come back as one nears it.
7. **Among its arms three of the five have a near view of their own** (HAPPENING shows GASES, THE GOO shows WEIGHT, HOW HOT shows HEAT). WHAT IS LEFT and WHAT IS SEALED have none: NATURAL is shown, and the words say so. On the map it is the same.
8. **Step 1's own faults are all still there** (its `REPORT.md`): murky half way in, nothing new on edge, a real Firefox not asked.

## What you see
- **V** goes round NATURAL, GASES, HEAT, WEIGHT as before. **I** goes round WHAT IS LEFT, WHAT IS HAPPENING, THE GOO, WHAT IS SEALED, HOW HOT; V from any of them goes home to NATURAL. The five are in the settings' SEEN IN row too.
- The name stands in large words for two seconds with a short line under it, one at a time, whichever key or button was used.
- One way goes over into the next evenly in half a second, WEIGHT too. While the new one is being made (four pictures) the old one stands.
- An old spiral is red in WHAT IS LEFT, nearly dark in WHAT IS HAPPENING, blue and cold in HOW HOT. Nothing was told to do that: it follows from its gas.
- A hole lets no light by in any way, rolling in or out.

## Where I left the brief
| Brief | Now | Why |
|---|---|---|
| WHAT IS SEALED: the great hole and the others | and a faint rose dot where a sun went dark whole | OMEGA knows which did (`sun-fate.ts`); none has yet in the galaxies on the sheet |
| The rim shows weight | its area goes by the weight, down to the least ring one can see | A true one would be far under a dot |
| WEIGHT as today | the chart is; only going to and from it is new | Seen whole it goes over evenly, not dot by dot |

## Proofs: `node Temp/check-omega-hearth-ways.cjs` (56 s), and `--plants` (12 faults, each seen red)
| | Result | Planted faults |
|---|---|---|
| 1. The four are as they were wherever no galaxy is seen whole; NATURAL everywhere | cell for cell against 62042e8ce, HEARTH off and on, in all four; off, one of the five asked for is plain NATURAL | another ink; the five let in while off |
| 2. Each reads the maps | gas gone: HAPPENING 27 to 0. Old suns gone: HEAT's heart 255 to 0. Gas and young suns gone: LEFT 48 in 100 blue to 0 | births without gas; a heart without suns |
| 3. Only the light changes | view and suns the same in 150 pictures; greatest leap of a dot 13 of 255; 0.52 to 0.55 s | the view moved; at once; begun before it is made |
| 4. Rolled in and out, seven ways | at most 13 in 100 of all the light a way changes by, in one picture | cut off half way |
| 5. The same for everybody | no built-in sine, exponential or power in `hearth-ways.ts`; the same bytes with them shaken | one `Math.exp`; one `**` |
| 6. Keys, words, rings | five round, V home, nine names; rings in WHAT IS SEALED alone | rings elsewhere; I stuck |

- **Not covered by 1:** WEIGHT in the 0.7 seconds as one comes in from the map, which goes over in the new way.
- **4 counts from a tenth of the way on.** Nearer than that it is today's own view that changes.
- **1 was empty at first:** the settings' reader dropped the way asked for, so it compared NATURAL with itself. Two planted faults it did not catch showed that.

**Times** (`node Temp/hearth/ways-browser.cjs`, Chromium on a cloud computer, 384 x 216, NATURAL and the other in turns; ms for the middle picture, step and drawing together):
| | GASES | HEAT | WEIGHT | LEFT | HAPPENING | GOO | SEALED | HOT |
|---|---|---|---|---|---|---|---|---|
| NATURAL beside it | 2.6 | 2.2 | 1.9 | 1.9 | 1.9 | 1.9 | 1.9 | 2.0 |
| the way | 2.5 | 2.1 | 1.4 | 1.0 | 1.0 | 0.8 | 1.0 | 1.5 |

The five cost less than NATURAL, for no light is worked out under them. The longest picture as a way is asked for: 4.7 ms (the least of six tries); none over 16.7. A single long one of 170 ms came once in GASES
and in no other run. While one rolls between the two views both are drawn: that was not timed by itself. The gaming PC has not timed any of it.

**In the real page** (a dev server with mock data and HEARTH switched on for it, everything outside blocked): I five times and on, V twice, each name up and gone after two seconds, no error. That was on the map, not
at a galaxy seen whole: there only the engine was looked at.

**Verify** in a fresh clone, the newest main merged in: green, the site builds. (It needs `npx next typegen` first and the kept fonts, as the fleet does it.)

**The older checks:** the 96 of OMEGA, STARFIELDPLUS, the backgrounds, the worlds' ground and the settings, HEARTH off. 92 green, four red: `check-cyclical-dive`, `check-starfieldplus` (time limits, on this slow
computer), `check-starfieldplus-descent` and `check-starfieldplus-grand` (one pinned number each). The same four are red at 62042e8ce here. They were run before the last merge of main,
which brought a second sun's light and new marks behind the windows; the ten checks that read those files, this lane's and step 1's were run again after it: all green. Step 1's eight faults: caught. **The whole suite was not run.**

## For the coordinator
- The sheet and the film again: `node Temp/hearth/ways-show.cjs <folder>` (35 s). One galaxy for the eye: `node Temp/hearth/ways-see.cjs <out.png> --kind dwarf`.
- Which file does what: `docs/omega-files.md`, "A galaxy seen from outside".
- `Temp/no-hitch/kit.cjs` now keeps compiled files in the computer's scratch folder, by what they say: an engine starts in 1 second, not 6. Every check that uses it gains.
- No pull request, as asked.
