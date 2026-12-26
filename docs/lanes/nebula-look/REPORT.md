# NEBULA LOOK: the clouds as rich as the great photographs, one solid thing at every zoom, out of the same laws

Branch `claude/nebula-look-1223-ec32a9`, joined with `main` of 2026-12-24 (SUNS LIVE AND DIE, SOUP, the pause mend). NEBULA LIGHT's light and NEBULA BODY's solid body are in it.
Luke, 2026-12-23: "for the nebula, it isnt quiete close enough to the referance pictures, it is a bit fizzled and messy, we can work on the nebula"; and of the live ones: "they are really buggy and zip around as you zoom and dont look cohesive at all".

## THE SWITCH (for whoever lands it)
`NEBULAE` near the top of `app/lib/backdrops/starfieldplus/nebula/live.ts`: `true` on this branch. Luke, 2026-12-24: "the nebula may go live, the pictures sent yesterday were great". THE COMMIT TO LAND: `c1340f880`. Off again: `false` there, and the line for `0.3/burning/gulf/still` goes back into
`Temp/omega-laws/known.cjs` (two old near wisps drift while paused; they are not drawn beside these clouds: 0.029% of the picture against 0.843%).

## What was mended last (2026-12-23 and 24), and where
| What was seen | Why | Now |
|---|---|---|
| Dots scattered as one picture gave way to another | Cell by cell, by chance | In brightness, all of it at once (`kept.ts` `crossOver`) |
| Another outline going out than coming in | The picture for the way out was seen from too near | Two pictures from outside and the sky round your star, made ready on the line to it, the same both ways (NEBULA BODY) |
| Level hairs across the cloud as you left it | Every other row was still a picture behind | All of it every picture while one gives way and you fly (`live.ts` `big`). The check "flight in and out" had been red for this: 8.1% before, 2.6 and 2.7% now, 6.5 allowed |
| Smooth smoke in dark crumbs | Each line of sight began a little deeper or shallower than the next, and met a thin veil or missed it | All begin alike (`kept.ts` `ALIKE.jitter` 0) |
| Straight upright edges in the soft sky round you | Wide dots run into each other, but not over a tile's edge | Each tile one dot wider all round (`kept.ts` `within`) |
| Dark clouds like holes, and only on the way out | Their dust was so thick that all of the gas was black to its rim; and they had no picture of the right side as you set off | Dust 1.2, 20 before (`makers.ts` `DUST`): veils and a black heart; a first small picture in a roll |
| On the site's brown page dark clouds were holes, their edge broken up in rows | They gave no light of their own, and the veil's dots stood in step with the dots of the glow behind | A dark cloud is something in front of light: the galaxy's own starlight falls on its dust (`march.ts` `SKYLIT`), light rim, dark heart, folds; the edge thins out by a scatter with no pattern; what shines through is reddened; large near ones are paler. The cold dust of star-birth clouds has the same |
| A pale line round small dark clouds | The lit rim, drawn small | From far off all their dust has the same light (`SKYLIT.far`, `plain`) |
| A cloud torn into level stripes beside a great hole | Only some rows are gone over each picture; turning just between two paces, some never had their turn | Every round of rows is gone through from its first to its last (`live.ts` `from`, `behind`) |
| The old clouds for a whole visit (seen once, cycle 463; why the helper was lost there is NOT known) | A helper silent for 20 seconds, or failing once, was given up for good | See "A slow helper" |
| A cloud was a thin torn strip for some seconds on the way in, then suddenly whole (2026-12-25) | You had set off before the picture for afar was made, and `takeReady` looked at no other: an old one from quite another side stayed up, seen nearly edge on, while the one for close by lay ready | Where what is shown is more than 37 degrees aside, either ready picture that shows the right side is taken (`live.ts` `asideOf`). Check: "off before its pictures are all made", planted fault `strip` |
| Just before a cloud's skin its edges were combed in level hairs (2026-12-25) | Rows are gone over by turns while a cloud hardly moves. Its size on the screen is told no greater from 1.32 of its sizes on, and how far you have gone counted only from 1.0 on: between the two it was held to stand still while it grew | How far you have gone counts from 1.32 on (`live.ts` `slid`). Check: "straight in to its skin", planted fault `comb`, which it sees at 1.22 sizes |
| In a dark cloud beside a bright one, the bright one lost two thirds of its light (found by SUNS, 2026-12-25) | A dark cloud is paled as you come near. In the sky round you all there is was paled where it is laid, if the nearest cloud in it was a dark one | Each cloud is paled by itself as it is painted, once its dots are made (`kept.ts` `sight`, `paled`): before that, the faint veil of a dark cloud was too faint for any dot. Checks: "between a dark cloud and a bright one", "in a dark cloud its veil"; planted faults `beside`, `veil` |
| On the way into a bright cloud it ran like wax, and on some ways tore in straight-edged holes (found by SHIPPER, 2026-12-25; live since the clouds came on) | A kept picture is bent to where you are by how far off each part of it is, and here it was bent much too far. After a turn of the wheel the sky round you was made for where the wheel's speed would have taken you, up to half a cloud farther in; you came to rest, and it was bent back. The picture from outside was bent on past the skin, and one from another side to yours | At rest the sky is made for where you stand (`live.ts` `COASTS`), the one made for your star is taken only near it (`AT_HOME`), and no picture is bent farther than it stays whole (`kept.ts` `BENDS`, measured with `Temp/NEBULA-LOOK/bend.cjs`): past that it is laid whole and a little old, however late the next one is. A cloud you leave is let go of a little sooner (`TOO`). Check: "the way in by single turns of the wheel", planted faults `wax`, `coast`, `early` |
| CURED (SHIPPER and NEBULA LOOK; live since 2026-12-25 20:25Z, 69edbb6ce): the gas was still blown up and drawn out in several flights | How steep the depths of a picture change between a near fold and a far one, times how far it is moved: there a patch was blown up and its rim squeezed. Not how near you are: stopped farther off, the worst corner went from 43% out of shape to 41 only. Before: Twelve flights on the built page. THE HOLES ARE GONE, 12 of 12 (`main` before: 3 of 3 torn, a hole through the middle). THE WAX IS NOT: in several of the twelve, some from nearly two of the cloud's sizes off, patches stand as round boxes with bright rims, mostly toward the edge. The measure used (cells on STRAIGHT edges, 40 allowed) sees only the straight ones: one flight had 97 at 0.91 of the cloud's size, the commit's "11 of 12" is by that measure alone and says too much. Landed as "much better, not finished" by the coordinator's word. The limit stays 40. To come: the cure by its cause, and a measure that sees round boxes, red on this state. | A picture works out how far its steepest place would be drawn out where you are, and has its depths made as much smoother as that takes (`kept.ts` `steady`, `STEEP`); its dots stay as sharp. The worst corner: up to 42% before, 0% now (claim "keeps its shape in every corner", planted fault `boxes`). Eighteen flights on the built page, judged blind by SHIPPER: boxes in 6 of 6 of the site as it was, in 0 of 12 with the cure. With it: every eye and tile of one build (`Stand`, `Piece`), or the browser threw the clouds' quick code away the first time you saw one from within; and what bending needs of a picture is made by the helper and comes with it (`Tile.levels`), none of it on the page. On the owner's machines no slower than before the cure (one in twenty, ms): laptop, six pairs, way in 17.3 to 16.9, at rest 16.6 to 15.8, way out 16.1 to 16.1; his window, four pairs, 17.3 to 16.6, 14.1 to 13.1, 13.3 to 15.0 |
| Close to a dead sun in its dark cloud the red gas stood in soft level bands, more so the longer one paused (2026-12-25; cured and live since 23:33Z, ea4572a32) | Not the bending, and not the cloud: where nothing was bent they were there all the same, and the truth from that very place has slanting folds. As the sun's light fades a picture's dots go to the next light in runs of eight side by side; in the coarse sky by the star a dot is some five cells wide, so each run was a level bar | A tile of up to 64 dots goes dot by dot in a scattered order, in no more steps than the runs had, and small steps are rounded fairly, or the gas goes grey (`kept.ts` `dotByDot`, `COARSE`). Two forms before it took more steps and were too dear for the page: one kept ready catches up a fiftieth of its way in every picture. Check: dead-lamp's STRIPES, plants `strips`, `grey`, `coarseatonce`. Left: a fine grain, and now and then a small reddish blotch the second time in |
| The sky went dark on the way through a dark cloud | Its whole outside picture stayed before you, what was behind you too | Only what is still before you hides (`live.ts` `passedBy`) |

## A slow helper is never a dead one (`helper.ts` `createHelper`)
Silent for 20 seconds, failing, or not to be started: another after a pause, asked for less each time; after three, small still pictures by the page's own thread (2 ms asked of each picture); then a helper again, all visit long. The old clouds only when that hand fails three times too.
Measured by the check on GitHub's machines, two to four runs: slowed 10 times, the cloud is there after 5 to 6 s; 30 times, 15 to 19 s; one that never answers, the page's own after about 70 s; not to be started, 7 to 10 s. The old clouds in none.
The page's own hand: nineteen pieces in twenty within 2.9 ms, the longest 6 to 7. A look that takes more than 8 s also makes the page ask for less. `NEBULAE_SEEN.why` and `.less` say what became of the helper.

## Which law was missing, for each thing that was not like them
| What was seen | The law that was wrong | Now | Where |
|---|---|---|---|
| Only a thin skin shone | Gas a sun had torn lost 94% of its glow at once | It spreads into the hollow beside it and glows there, as the square of how thick it is, until the sun's own wind has swept it out (so an old cloud is a bubble) | `volume.ts` `tearing`, `WIND`; `march.ts` `hollow` |
| Dark things on black | There was no bright gas behind them | Nothing was added: cold lumps before the glow are dark lanes by themselves. From outside the eye is set by the bright gas, so they stay dark | `kept.ts` `DUSTY` |
| Smooth lumps | The finest shapes were a cloud's own block, and grain at its front | Stirred gas, folded over itself at every size, read at two sizes (three on a wall right before you). It tears the front, thickens the threads and lights them | new `folds.ts`; `march.ts` `folds`, `threads`, `close` |
| One pink, one grey | Oxygen only shone in a corner; light through dust kept its colour | Oxygen where the light is hard, by how near a hot sun is; dust takes the blue out of what gets through it; a thread's sunny side is warm and its shade blue | `march.ts` `hard`, `oxygen`, `faces`; `volume.ts` `REDDENS` |
| Little light in all | Brightness was cut off early | An ink goes by the logarithm of the light, and what is very bright goes pale | `kept.ts` `INK` |
| "Fizzled" | Ten tones, every dot between two of them by chance, and lines begun at random places | Sixteen clear steps, and only one dot in six is two tones by turns. A wall is entered by short steps. Dots between two alike are what lies between them | `kept.ts` `INK.clear`, `paint` |
| A small thing in the middle | A cloud was as big as its cold gas | Torn gas reaches 1.3 times as far | `nebula-deal.ts` `BIRTH` |
| Inside: one flat veil | At most 30% of a full ink was allowed in there | 80%, and at most 90% of what is behind hidden, with an eye that closes a little: walls, hollows and lit ridges all round, black between | `kept.ts` `VEILED` |

Two of these are choices and not laws, and are marked so in the code: how far the eye closes inside, and how much dimmer it takes dust from outside than among the walls.

GASES and HEAT follow by themselves: GASES is gold, sulphur red and teal; HEAT shows the dust red to gold with the gas blue behind it. In HEAT and NATURAL a cloud's dust is taken brighter
than elsewhere (`Eye.dusty`); everything else that asks `seeing/layers.ts` is as it was.

## What it costs now
On the gaming PC, scaled to the laptop (by 1.39 and 1.36), three runs, the middle one (NEBULA BODY, 2026-12-24, on `09d4b0901`), ms a picture, middle / one in twenty; 14 / 18 allowed:

| Flight | in | out |
|---|---|---|
| bright cloud | 12.0 / 17.3 | 11.5 / 15.8 |
| dark cloud | 11.1 / 16.3 | 11.4 / 16.5 |
| a dark cloud's edge | 9.7 / 15.6 | 9.6 / 15.5 |
| beside the great hole | 16.5 / 24.2 (over) | 15.6 / 24.6 (over) |

Beside the great hole today's page is over as well; the clouds alone take 0.4 ms there, today's old ones 1.6.

On Luke's laptop, DOT SIZE 5, a zoom into the star cloud (galaxy 3, 3329552733) after a short stand, pictures over 16.7 ms of about 510 (NEBULA BODY, at 4c572c09c; today / allowed / these): in 17/42/12, 31/56/7, 4/29/90 (over; the whole page was slower in that run, why is not proved); out 4/29/7, 2/27/8, 7/32/27. The middle run counts.

## What it cost at 542ebd6e (older)
On Luke's laptop, alone, DOT SIZE 5 (480 x 258), CYCLE 10, DETAIL HIGH, ms a picture, middle of 3 rounds; the old coloured gas, the new clouds, the old again (measured at 542ebd6e; after it only the helper's work and the look changed):

| Place | Middle | Slow 1 in 20 | Over 16.7, of 420 |
|---|---|---|---|
| beside one | 6.3, 6.9, 6.2 | 7.6, 9.0, 7.3 | 0, 1, 0 |
| in one | 6.2, 9.2, 6.4 | 7.6, 12.9, 7.6 | 0, 3, 0 |
| turning in one | 6.4, 8.7, 6.3 | 8.4, 11.9, 8.2 | 0, 2, 0 |
| star to star | 11.8, 12.4, 12.0 | 19.6, 19.3, 19.6 | 56, 57, 50 |

So +0.6 beside, **+2.9 in one** (4 was allowed), +2.3 turning, +0.5 in flight. It is more than the clouds before because they now cover the view.
The helper thread, the same laptop, the clouds before against these (`Temp/NEBULA-LOOK/cost.cjs`, on the last code), ms:

| | before | now |
|---|---|---|
| a picture from outside, 320 dots across | 702 | 588 |
| ...at 480, which it now asks for | 1487 | 994 |
| all round, four clouds, the worst there is | 3298 | 5477 (half as many dots again each way) |
| a cloud made | 902 | 750 |
| its table of folds, once | 397 | 748 |

## Is it calm (`Temp/NEBULAE/landing.cjs`, DOT SIZE 4, 5 and 6)
- Held still: 0.00% of the dots flicker. Turning, at five speeds: 0.33% at the worst up to a hundredth of a turn's radian a picture; 1.05% in one picture at the wildest (3 times that) at DOT SIZE 6. Rolling: 0.56%.
- Flying in: for about eight pictures as you arrive, the picture made in flight and the new one stand dot beside dot, and that is a short fizz (8,000 to 9,000 dots of 193,000 at the worst; 1,100 with the dimmer clouds before).
- The most the light changes in one picture of a flight: 482%, 497% on the branch this was cut from. Not from the clouds.

## The claims that were restated, and why
- Standing in a cloud: 80% of a full ink and 90% hidden, 30 and 50 before. Luke wants walls round him in there.
- Dimming as you come in: to under 0.8 of what it was, 0.6 before, for the same reason.
- Between two ticks a quick and a slow machine may differ in 13% of the cells, 10 before: a cloud covers more of the view. At a tick they share: none, as ever.
- The sky round you is there when it has 85% of the cells it will have, 95 before: the finer look that follows finds threads the first is too coarse for.
- Straight cuts: 14 of 90 allowed, 20 before; there are 11. The fine folds tear cuts by themselves, so the planted fault now makes 19.
- "Drawn out" is asked of the gas without the fine folds (0.378; 0.373 asked): with them the same clouds say 0.33, for so many small threads run every way.
- New: the gas glows through and through; clear steps of tone; no wrong guesses between looked-at dots; no gas at a cloud's wall. Each with a planted fault that turns it red.

## Not done, and open
- FIRST, after the landing: of three laptop runs one was slow with these clouds up, in the parts nobody touched as well. Not explained (the coordinator's order is in the lane's notes: twenty short runs on the gaming PC, memory held small).
- The cold dust of some star-birth clouds ends in a smooth round edge (cycle 466): the ball the cloud is worked out in shows.
- Small dark clouds seen from far off are one plain patch with a clear outline.
- **Dead suns' clouds** are SUNS' own drawing at every distance (2026-12-24; its look is being changed), and come by themselves. In HOME, whose suns live by no book, no dead sun has a shell once these are on.
- Between two ticks one moment gives way to the next cell by cell; on a blast's edge that shows as slanted rows of dots. By brightness, for all clouds: next.
- On the way in a dark cloud can stand before the star cloud, and it is dim for about two fifths of a second. It is really in the way.
- On a slow machine the inside is soft for some seconds before it sharpens.
- With the suns' book far fewer clouds stand than before: at one moment 6, 2, 1 and 2 in four galaxies.
- Reflection clouds (switched off on the site) were not worked on. DOT SIZE 4 was not timed since the last changes.
- Dark clouds' gas laid out otherwise: four ways tried, none plainly finer; dropped.
