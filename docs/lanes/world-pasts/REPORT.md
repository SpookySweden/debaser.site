# WORLD PASTS: report

**Kept:** with the switches off every world is as it was (200 worlds, 24,000 places: height, slope and kind to the last bit); the 71 kept worlds also with them on; each world's own colour (on paper, shade and all, within 2 degrees of today's highland). **Better:** a world without water has a past, told as one list from the oldest thing to the youngest, and its ground is what that list left: ringed basins, dark floods, rays, one great mountain, a gorge, trenches side by side, scarps, frost. One comes down from orbit onto the very rim one saw.

Three switches, all off: `PASTS.on` (worlds without water, rock and metal), `PASTS.wet` (beside it: worlds with water whose crust stands still), both in `terrain/past.ts`.

| Picture | What it is |
|---|---|
| `stills/1-basin-flood-rays.png` | one world today (left) and with its past, on paper |
| `stills/2-on-the-card.png` | a dead world by the line's OWN drawer (`round/round.ts`), 8,600, 4,000 and 1,800 km up: not a word of its look changed |
| `stills/3-causes.png` | mountain, mountain, basin; gorge, gorge, rays; three kneaded worlds |
| `stills/4-air-0-01-05.png` | two worlds under no air, a tenth, half: the same past, worn (FEEDBACK, 1) |
| `stills/6-metal-and-water.png` | rows 1 and 3 today, 2 and 4 with their past: three dry worlds with water; metal, ice, ice |
| `stills/7-moons.png` | six moons: they get a past by the same laws |
| `films/fall-gorge.mp4`, `films/fall-basin.mp4` | twelve seconds from orbit to the rim, by the site's own drawer; beside each its twelve moments |
| `stills/fifty-1.png` to `-5.png` | the fifty: 1 as today; 2 and 3 the first push; 4 and 5 now. 2 and 4 by the site's own drawer, 3 and 5 with the worlds without water on paper |

## What isn't right, or not known
1. **The site's drawer of today shows a past far worse than paper does.** From orbit it works in blocks three cells wide and tears each edge (sheet 4 beside sheet 5). The cure is the line's drawer. The table and the numbers for it are there (`round/paper-dead-card.ts`), and the bench draws with them; **who makes the line's squares for a world without water is not built** (`land-helper.ts` only knows grown land). On the page one sees sheet 4 until then.
2. **The sheet's own count of twins hasn't fallen: 19 before, 18 to 26 after as I went, 24 (sheet 4) and 19 (sheet 5) now.** It weighs colours, and those stayed on purpose. Whether the worlds are known again only the two who look can say.
3. **Every world is seen from one side in the sheet.** A mountain or a gorge on the other side isn't in it: of its 15 worlds without water that aren't kept, 5 have a mountain and one of them faces us.
4. **Heights are the land's own tall scale, not a true one.** By weight alone the walls of a world three Earths wide would be a few hundred metres; here its peaks are as tall for its size as an Earth's, and so are its walls (`deepOf`). A heavier world does have lower ones.
5. **Not all sources are looked up.** Five were (named at the top of the numbers in `past.ts`); the rest are from memory and marked (m). One changed the numbers: my first count of the Moon's basins was some 1.4 times too low against the 43 over 300 km that a later paper counts in Neumann's list. So there are more hits now than in the first sheets.
6. **Bright tails and belts of sand** have been seen only on worlds given thin air for the test: no world has any today without water. They wait for `claude/climate-first`.
7. **Metal worlds keep their own inks** (METAL, MIRROR, RUST), not the paper's six; dry and icy worlds with water keep all theirs, and their old mountain ranges. On those only the ground's shape is new, and so where their sea lies.
8. Frozen seas: I drew no cracks on them (climate-first has those). Trenches come only on worlds without water.
9. The bench's camera goes no lower than some 28 km over the ground here. From there the gorge's film ends at a wall 8.6 km high that fills the view; the basin's looks over the top step of its wall and shows less of it. Nobody has stood on such ground at eye height yet.
10. No time from a real card. Colour from afar (`true-colour.ts`) still knows the six kinds only as one grey-lit dust: the same hue, so the dot in the sky stays right, but a much flooded world is darker near than far.
11. **STRINGS OF SMALL CRATERS pointing home and blocks near a ray's crater are missing.** Rays are ink and kind, not height.

12. **Half the moons have a great mountain** (274 of 532): by the law as built, a cold face and a crust that never moved are enough, and nearly every moon has both. It may be a cause is missing for small balls. I held none back by a number.
13. **HUE holds for rock worlds without water, on paper.** Metal worlds keep their old inks; where there is water the inks are untouched, but how much sea one sees from a side changes, and with it the ball's mean colour.

## What each world went through (690 with ground; `node Temp/world-pasts/count.cjs`)
| | rock without water | metal | water, crust still | kept | crust moves, or a land of its own |
|---|---|---|---|---|---|
| worlds | 259 | 20 | 141 | 71 | 199 |
| a basin over 0.2 of the radius | 240 | 19 | 133 | | |
| over 0.45 | 83 | 8 | 39 | | |
| a flood over a tenth of the ground | 228 | 18 | (under its sea) | | |
| rays; longer than 0.8 | 188; 57 | 18; 9 | none | | |
| one great mountain | 36 | 5 | 33 | | |
| a gorge | 22 | 1 | 18 | | |
| trenches | 66 | 4 | (not built) | | |
| six scarps and more | 134 | 10 | 85 | | |
| frost for good | 15 | 3 | (its own climate) | | |
| **none of the great things** | **6** | **1** | **7** | | **199** |

- **Moons** (550; `count.cjs moons`): 532 with a past, 18 kept; trenches on 114, where a planet pulls and another moon is in step; rays on 404; frost on 252.
- **Too few with a face?** Among worlds without water six have none of the great things. No die was turned: where the count changed it was because a source was right and I wasn't (5, above).
- "The crust moves": wet, mild worlds. Water lets plates slide, and such a crust is made new every few hundred million years, so by the law nothing great is left on it. No dice, nothing drawn: that is why half the sheet looks as before.

## The causes, as built
| Cause | How it is reckoned |
|---|---|
| Hits | the Moon's basins as the measure; how many fell since the crust stood by Neukum's curve; sizes by D^-2.2, drawn as rain falls; the seed says where and when |
| Rays | hits of the last 900 million years, none from the storm of the beginning; dulled with age, sixty times sooner in full air |
| Flood | melting falls with a world's weight, grows with its years; it stands higher where the crust is thin, and fills what is low THEN |
| Mountain or gorge | only under a cold face (light under 0.6), after 1.5 thousand million years: the crust is thick, so the heat comes out in one place. The lighter world builds a cone, the heavier swells and tears |
| Trenches | a great moon close by, or its sun with a neighbour in step (2:1, 3:2); a moon by its planet, if another moon is in step (Io). `bodies.ts` gives a body its `tide` |
| Scarps | more with years, fewer the larger, for it is still hot |
| Frost | where the sun never stands high enough in a year; or the whole side always turned away |
| Water | a dry or frozen world's crust stands still. After the hits **its sea runs together anew at the same share** (0.7 in 100 off): so a desert has one round sea in a ring of hills |

## Proved: `node Temp/check-world-pasts.cjs` and `--plants` (half a minute each; 15 claims, each fault seen red)
| Claim | Found | Its fault, planted |
|---|---|---|
| OFF | 0 of 24,000 places differ; on, 0 on 71 kept worlds | the kept ones struck from the list |
| SAME | made twice in another order: 0 of 77 lists, 0 of 1,800 heights | a throw that hangs on what was asked before |
| AGE | 68, 80, 81 hits at 0.5, 3 and 8 thousand million years; pocked places 3 in 100 on lava, 31 beside it | the flood under the craters |
| SIZES | within 1.6 times what chance gives, 500 worlds | all of one size |
| CAUSES | seven things, each gone without its cause | trenches without a pull |
| WALLS | 99 of 100 rims have their wall, the least 0.62 of its height | the event in the ink only |
| ORDER | 200 crossings, 0 wrong | the list turned round |
| NAMES | none asked for; no sum a machine may do its own way | one asked for |
| WORN | small hits 1.00, 0.59, 0.23 of their depth at air 0, 0.1, 0.5; basins 1.00, 0.98, 0.92 | air that wears nothing |
| SLOPE | the slope told is the height's own at 360 of 360 places | its sign turned |
| WET | the sea keeps its share; where the crust moves 0 heights differ | the sea left where it stood |
| MOONS | 532: the widest mountain 0.33 of its moon, trenches just where there is a pull | its size told as for a planet: 1.45 |
| SOFT | no ink in full sun over 0.82 of white's light | the limit taken away: 1.00 |
| WIND, HUE | belts as `biome.ts` has them; hue 1.9 degrees off at the most | one rounding; channels changed round |

**A second reader** went through the code and found six things, all mended: a moon's mountain covered nearly half of it (I had counted planets only) · moons were never kneaded · rays lay out of their order, and with many the great ones were left out · HUE said more than it held · with other lanes' shrinking seas on, those were worked out on ground without its past · a list's numbers could have run over a byte.

HUE's fault was NOT seen at first: the bench never read the planted file. Mended, then seen. WALLS leaves out rims whose floor has lava in it since: those are lower, and rightly.

**Older checks, this branch beside the line it began from:** 18 run on both. Green on both: true-colour, true-bodies, seeing, starfield-terrain, turns-ground, bake2, kept, reefs, dried-sea, snow, r8-look, dunes, world-ladder. Red on both, letter for letter the same: SHATTERED (its OTHERS) and DROWNED-SALT. `omega-seeing` ran out of its seven minutes on both, busy as the machine was; given time it passes here. `omega-ground-words` was red on the base and green here, STEADY and WORDS; it was not looked into. **`terrain-readable` was red here and green on the base, and rightly:** my frost and rays had 0.96 of white's light where nothing may have over 0.9 and snow not over 0.82. Both are held as soft as snow now, on paper too (claim SOFT), and it is green. `npm run verify` passes. Those run before the last changes were on an earlier commit of this branch; after them starfield-terrain, true-bodies and omega-seeing were run again, and after the very last (the soft inks) terrain-readable and verify

**Cost** (`Temp/world-pasts/cost.cjs`, this machine): a height costs 52 to 59 in 100 LESS than today's at three fineness levels, for the old ground stamped craters on in three layers everywhere; making a world takes 1 ms more, the worst 5.4 (measured with the machine busy; quiet it was 0.5 and 2.5). In a picture nothing.

## Every line touched, for whoever joins
- New: `terrain/past.ts`, `terrain/round/paper-dead.ts`, `terrain/round/paper-dead-card.ts`. `terrain/kept.ts` is `claude/climate-first`'s, byte for byte.
- `planet.ts`: two imports; `World.past`; `STILL`, `STILL_HILLS`; in `worldSteps` the block before the levels are measured, the one after `scaleEight`, and the line that makes the past (before seas shrink and reefs grow); the end of `sampleBefore`; `tide` in two lists of a body's names. `kindOf` isn't touched.
- `biome.ts`: three kinds (UPLAND, RAY, FROST, 59 to 61), two imports, `pastKind` and its two tables, one line at the start of `biomeAt`. Its warmth isn't touched.
- `palette.ts`: three inks, `deadTones` and its call. `tiles.ts`: one condition (a dark plain's edge was drawn anew by the name `airless`). `finish.ts`: one condition (craters stamped on by a kind's name). `bodies.ts`: `tide`, for planets and moons. `seeing/looking.ts`: how warm the three kinds stand. `docs/omega-files.md`: three rows.
- **For the line:** `look.ts` takes `deadTable(...)` in place of `paperInks(heat)`, and a square's `paper` is `deadPaper(kinds)`; heights go in lifted by `LIFTED`, for the card lays all under nought level. `Temp/world-pasts/card.cjs` does exactly this.
- Of the code no file is changed both here and on the line as of 599562eb; `docs/omega-files.md` is (three rows here).
- **For climate-first:** give a world its air and `thick` does the rest. A world without water is one whose `water` is 0 and whose air is 0.15 or thinner.
