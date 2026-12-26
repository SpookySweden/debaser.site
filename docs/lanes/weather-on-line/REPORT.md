# THE WEATHER ON THE LINE: report

One layer of clouds with a height, joined to the land behind one switch, `CLOUDS_ON` (`round/clouds-switch.ts`), **off**. On the ball from orbit; still under one at 75 km; one falls through it; from the ground it is overhead. On `claude/round-ground` ad49ce481 (THE COUNTRY 18 with it), with `claude/clouds-cheap` 216376a48 in it.

## What isn't right
1. **No time is known.** This machine has no card. What is owed stands in `docs/lanes/round-ground/TIMES.md`, with a page ready for it.
2. **The films show the land WITHOUT the country.** The worlds of the hour live on `claude/land-for-all`, which hasn't taken the country in yet; joined there it clashes in twelve files, and that is its keeper's work, not mine. With the country the clouds are proved and looked at on the bench only.
3. **While the world's time runs fast (from orbit) clouds change in small jumps,** some two or three a second: a new map takes the helper a third to a half of a second and is laid on over 27 pictures. From orbit only the ball's own map is made now, no longer all four, so it is as quick as one helper can be. Not smooth.
4. **From 150 to 400 km a great field is one white plate** with a torn edge; its middle has no form. The climate's own map tells nothing finer there, and opened gaps were crumbs.
5. **From the ground, looking level, far clouds lie in long flat bars.**
6. A tree that stands in a lake behind a raised rock, and that lake's own face, take no cloud's shade (their programs are made late and have no second make-up).
7. A world whose helper dies has no clouds of either kind until the page is loaded anew. (`has` then says no, and today's come back overhead; the dots over the ball only where `land-for-all` draws them.)

## Kept, better
**Kept:** off, the line, cell for cell. The look of the clouds as it was let rest at 14:03Z, for their own sake: from 4, 8 and 15 km the two ways differ in 0.6 to 2.6 of 100 cells. **Better:** below.

## Step by step
| Step | |
|---|---|
| 1. The join | `round.ts` knows the clouds only as a type. Their inks (once in `look.ts`), programs and the land's words with a cloud's shade in them live in their own files, sent for by one `import()`. `look.ts` is the line's again, so the country didn't clash there |
| 2. The unit | Asked of the linked programs: the land's cells read 12 pictures, 13 with a cloud's shade; the country's paper 12 and 13; with a rock and its lake 14 and 15. So nobody shares: corners at 16, the shade at 0, the lakes keep 4. The crowns' map still fits: 16 at the most |
| 3. Who calls them | `round/weather-hand.ts`, one place for both hands. `land-for-all` takes it by `for-land-for-all.patch` (tried dry on its newest: applies) |
| 4. One weather | With these on, today's are silent wherever the new land is what one sees. The list is below |
| 5. Ahead | All of their programs by `programs.ts`, asked for with the first picture; the kept sky's stores and its three programs' first use one a picture, from 100 km down |
| 6. The world of the hour | `film-523.mp4`, `film-501.mp4`, the stills beside them |
| 7. Cheaper from high up | below |

**What of today's sky asks where clouds are:** the dots over the ball (`land-for-all-clouds.ts`; `globe.ts` under the old ground), the deck overhead and its shade (`globe.ts`, `DECK`), a storm seen from inside with its rain, hail and lightning (`inside.ts`), lightning over the horizon (`sky.ts`), the storms' rings (`storms.ts`). All silent; the wind is still heard. None asks the new ones instead yet: rain from a new cloud is a step of its own.

## What the join asked for besides
- **How tall a cloud stands.** With the country a place is drawn the taller the farther off it lies. One height for the whole picture let far ranges stand out through a deck they lie under. Clouds, their shade and where a look begins now go by the land's own law (`squares.ts`, `standAt`).
- **The wind.** The air's clock never slows by the ground, and the pattern drifts a quarter of the world in a minute: 160 km a second. Seen from orbit that is today's sky; from the bank it was a new sky in every picture, and trees and ground stood in the shade of two different moments. Now its pace goes by how near one is: today's from 1,000 km up, ten metres a second for who stands a kilometre under the deck. The climate itself is untouched, so a storm stands where it stood.
- **A ball beside the picture's middle** is drawn with an eye that leans; the clouds took the lean the wrong way round and lay some cells aside.
- **Of the look, points 10 and 7:** ground, grass, trees, stones and water take one shade ink under a cloud, the country's (0.40 of its deep blue, 0.44 of a thing's own), and each asks for it at its own place, by one look into the shade's map. A shade's edge runs over meadow and trees alike.
- From orbit the pattern's finest threads stood out of a field's edge like a comb; they are evened out on the ball's map. From 100 to 400 km a field's edge stays torn, its middle closes.

## Cheaper from 15 km down (counted, not timed)
A quarter of the cells find and light their cloud as before. A cell between begins a step before what the four round it found and only looks whether that holds; where they don't agree it walks by itself, and where they have another light each it finds its own. Asks a cell, all passes together (`Temp/weather-way/two.cjs`), at three hours of this world:

| from | the lumps, before | now | the air, before | now | off the fine walk of 400 looks, of 100 cells, before | now |
|---|---|---|---|---|---|---|
| 4 km | 8.6 / 19.5 / 9.8 | **4.3 / 9.5 / 4.8** | 6.2 / 2.9 / 5.2 | **1.9 / 1.0 / 1.4** | 1.0 / 1.5 / 0.6 | 1.3 / 2.1 / 1.1 |
| 8 km | 13.3 / 19.0 / 18.6 | **6.1 / 10.3 / 10.0** | 12.5 / 9.1 / 8.5 | **4.0 / 3.4 / 3.3** | 2.3 / 3.4 / 2.6 | 2.7 / 4.0 / 3.4 |
| 15 km | 10.0 / 15.8 / 14.3 | **4.8 / 9.3 / 8.0** | 12.6 / 11.3 / 12.1 | **3.9 / 5.2 / 4.6** | 4.3 / 9.4 / 8.5 | 4.4 / 9.3 / 8.5 |

I can't tell one from the other side by side. It runs wherever the sky isn't kept by direction (250 m up and higher).

(The proofs are filled in with the last push.)

## For the keeper
- Clashes with the line of today: none, the newest is in. `land-for-all` takes it with the line, and then the patch.
- With the switch on: some 65 MB more on the card, a helper's thread, and 22 MB for the maps in the page.
- The switch may go on for the owner's film. For visitors only when the laptop's row is there.
