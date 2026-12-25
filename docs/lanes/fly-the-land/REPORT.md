# FLY IT: report

**To fly it:** open the site's board with `?land=1` in the address (`/forum?land=1`), put the site's window away, roll the wheel. The page opens over the prepared world; 26 rolls take one to a river's bank; the arrow keys walk. Any other living world of OMEGA has the new land too. Without the key nothing is different.

**Kept:** the drawer's own picture, cell for cell. **Better (since FLY IT 1):** a printed map from space down, a clear sky, the panel's hour is the picture's, the ball is the card's from farther out too, any living world, land in the picture within 5 seconds on a line of 20 megabits.

## What isn't right
1. **On a first visit the page stands still for half a minute on the small chip.** The coordinator flew `dd490386d` there: 34 s while the card translates the land's programs, first land after 53 s. A second visit is spared it. The cure goes into the line first, so it isn't in here. What was mine of that flight is done, **but not flown again on the chip:** all files are asked for at once instead of behind the standstill; the sky's own thread draws no sky behind land any more (at 600 x 323 cells in Node: 3.7, 3.4, 6.6, 6.0, 4.4 ms from orbit to the bank, before 6.0, 11.2, 11.0, 12.2, 10.4); the corner counts anew when one comes to another height. On the card the land itself took 1.7 ms from orbit, 13 at the bank and 17 turning, on a busy machine and with fewer, larger cells than the line's table has.
2. **It stands on `claude/the-line-waiting`, not on the line itself.** The map isn't in the line yet: its keeper holds it back, for **from 3 km the gorge has lost its lit rock face** with the record's land. That is in this page and in the film too (4th row's view before the valley). Wanted at once, and the record's lane pointed there, so I took it; when the line takes the map in, merging is enough. If the owner should first see the line as it is, `0fab6157f` is that state.
3. **The things at the landing are the record's too:** more trees. One stands before the river's bend and hides part of it, and from 160 m the floor is full of dark specks. That is the line's to judge; the page draws what the lists hold.
4. **47.5 MB, only with the key:** the ball, its map and rivers 4.0; the land below 20.5; what stands at the landing 23 (it was 13 before the record's trees).
5. **By night the new land is black.** The drawer has no starlight and no moons. On another world the fall takes longer than on the prepared one, a world's day is short high up, and one may arrive in the dark.
6. **The drawer lays the sea at the height of its floor,** kilometres down. My eye rides on the water as it is drawn, so one sees nothing of it out at sea, but a coast then stands over the water. The level belongs into the drawer.
7. **Other worlds and all land away from the prepared fall look as the line did before the map:** the record is made only beforehand yet. Their coasts from space are the world's own coarse ones and shift a little as the next level comes in. No near things there until `claude/things-anywhere` is ready (it wasn't when I ended). Worlds of ice, lava, dried seas and without air keep today's ground.
8. **The fall waits for its land** on other worlds: no lower than nine samples of the finest square under one. By software some 40 to 90 seconds to the ground, two threads growing; a real machine should need much less, not measured. Without it one stood between walls of fine land beside coarse (seen, and planted in the check).
9. **As one rolls out past 2.4 radii the page itself swings the camera round,** by up to 59 degrees off the world's middle, for about a second; meanwhile the rim of air stands beside the land. At rest it fits. The change of hands itself is exact.
10. **The day stands still** over the prepared world, at its prepared hour, and OMEGA is always at the same hour of its clock when it opens: the universe is another every hour, and in some hours no sun is lit.
11. Moons' and second suns' light on the land, and shadows of clouds, are missing. Clouds are off wherever the card draws, as asked.
12. Going from one world to another leaves the first one's pictures on the card until the browser clears them away.
13. Walking straight on from the landing one comes into the river after some metres and wades on its bed.
14. QUIET counts threads where none runs yet in `main` either (on the map). With the key two threads grow land and two make it finer.

## What there is
- `films/fall.mp4`: the real page, from orbit to the bank and on foot, by the wheel and the arrow keys alone, let go one picture at a time for the machine is slow; its bars and panel out of sight.
- `stills/five.png`: page left, bench right, at five heights. `stills/other-worlds.png`: an ocean world and a temperate one on the way down.

## On a line of 20 megabits (`FLY_MBIT=20 node Temp/fly-the-land/line.cjs`, the wheel rolled all the while)
| After | One sees |
|---|---|
| 1 s | the page as ever |
| 4.8 s | the printed ball (2.3 s of it is the page's own work of opening the galaxy) |
| 10 s | the coast, 109 km up |
| 15 s | the gorge, 800 m up |
| 25 s | the valley, 250 m up; the things of the landing are still on their way |

Nobody waited for land on the way. The things came after 20 to 25 seconds; until then the bank is bare.

## Proved: `node Temp/check-fly-the-land.cjs --plants` (each part alone: `--only SAME,QUIET,BENCH,LAND,ANY`)
| Claim | Found | Its fault, planted |
|---|---|---|
| SAME: without the key, six journeys (the map, a system, down to an orbit, the ground, on foot there, STARFIELDPLUS) | 1,008 pictures, none differs from `main`'s in any cell | the card asked for with no key: 157 of 168 pictures on the way to the ground |
| QUIET: without the key, the page's own thread file in a browser | of the land only the switch file is there, nothing fetched, as many threads as `main`, no hand made | sent for without the key: 17 files and more |
| BENCH: the page's picture and the bench's at one eye, sun and moment | 0.06, 0.02, 0.00, 0.00, 0.00 of 100 cells at 400 km, 40 km, 4 km, 160 m, 1.7 m | the eye a hundredth of its height aside: 7.2, 7.1, 7.7, 24.3, 56.8 of 100 |
| RIM: from orbit nothing stands out into the sky | 0 cells in 30 pictures | a whole face drawn at once: 24,763 cells |
| LAND: a fall by the wheel, nothing waited for | 108 pictures, none without land, none with a hole at the foot | every ninth picture's land left out: 12 |
| LOST: the card taken away | that very picture is drawn again with today's ground, and the corner says so | put there as it was |
| NONE: only a card the processor imitates | words, today's ground, no error | taken for a real one: it draws |
| GROWN: the page's own grower beside the bench's | levels 2 to 8, not one number differs | one size of wood a kilometre wider: 51,190 numbers |
| ANY: another living world by the wheel to the ground | none without land, none with a hole | the fall not waiting: @ANY |

`npm run verify` passes; in the built site all that comes with the key are files of their own.

**How BENCH is held:** both read the same files, the bench by its own unpacker, the map's part by its own sums; both have settled, their shadows laid at that eye.
**Two things the proofs taught:** the journeys of `Temp/SPLIT-OMEGA/same-sky.cjs` go down to a world whose sun isn't lit at that hour, so **their ground is never drawn** (mine pick a lit one and count that ground was drawn); and the bench's picture hangs on how one came there (19 cells of 100 at the bank) until near things and shadows have settled.

## For the lanes beside this one
- **The switch is `fly-the-land.ts`,** all that comes with the key `fly-the-land-on.ts`, the growing threads `fly-the-land-grow.ts`, `.worker.ts`, `-boot.ts`. Lines that ask it: `backdrop.worker.ts` (a message, before a step, after a picture), `globe.ts` (one question at the head of `drawOnce`; where the card draws nothing is baked and the ball's cells are left alone), `CanvasBackdrop.tsx`, `Backdrops.tsx`, `last-hand.ts` (`CARE.soft`).
- **`record-alive`:** its two files are read as its note says; levels 2 to 4 lie in `maps.bin`. When its helper makes squares alive, `Grower.make` is the one place.
- **`things-anywhere`:** hang it on `round.near` in `over_` (`fly-the-land-on.ts`); the helpers are there already.
- Files anew after a change of the land: `Temp/land-record/ball.cjs --ready`, `Temp/fly-the-land/pack.cjs`, `Temp/round-ground/things.cjs`, `pack.cjs --things`.
