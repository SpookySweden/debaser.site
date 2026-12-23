# NEBULA LOOK: the clouds as rich as the great photographs, out of the same laws

Branch `claude/nebula-look-1223-ec32a9`, cut from `claude/ground-and-clouds` with `claude/nebula-edges` (NEBULA EDGES 2) merged in. **Not on `main`; the switch `NEBULAE.on` is for whoever lands it: Luke sees it first.**
Luke, 2026-12-23: "for the nebula, it isnt quiete close enough to the referance pictures, it is a bit fizzled and messy, we can work on the nebula".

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

## What it costs
On Luke's laptop, alone, DOT SIZE 5 (480 x 258), CYCLE 10, DETAIL HIGH, ms a picture, middle of 3 rounds; the old coloured gas, the new clouds, the old again (measured at 542ebd6e; after it only the helper's work and the look changed):

| Place | Middle | Slow 1 in 20 | Over 16.7, of 420 |
|---|---|---|---|
| beside one | 6.3, 6.9, 6.2 | 7.6, 9.0, 7.3 | 0, 1, 0 |
| in one | 6.2, 9.2, 6.4 | 7.6, 12.9, 7.6 | 0, 3, 0 |
| turning in one | 6.4, 8.7, 6.3 | 8.4, 11.9, 8.2 | 0, 2, 0 |
| star to star | 11.8, 12.4, 12.0 | 19.6, 19.3, 19.6 | 56, 57, 50 |

So +0.6 beside, **+2.9 in one** (4 was allowed), +2.3 turning, +0.5 in flight. It is more than the clouds before because they now cover the view.
The helper thread, the same laptop, old clouds against new (`Temp/NEBULA-LOOK/cost.cjs`, before the last changes): a picture from outside 717 and 562 ms at the same dots; it now asks for finer ones, 989 ms.
Its table of folds is made once, 0.7 s (0.4 before).
