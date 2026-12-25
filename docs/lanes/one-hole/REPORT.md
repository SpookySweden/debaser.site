# One black hole, everywhere

One law of a black hole (`cyclical/one-hole.ts`), used by the live map, by the ending (THE DRAWING OUT) and in a galaxy. One switch, `ONE_HOLE.on`, **off**.

| Film | What | |
|---|---|---|
| `bench.mp4` | one hole alone; a galaxy passing behind; a galaxy going in (3,000 stars); two becoming one | 25 s |
| `sizes.mp4` | the same hole filling the picture, 30 cells across, 6 cells | 12 s |
| `map-rest.mp4` | the live map at rest, minutes 30 to 36: today left, this right | 60 s |
| `map-near.mp4` | the same, near one hole | 60 s |
| `ending.mp4` | the ending, 44:00 to 52:00: without it left, with it right | 80 s |

All by the site's own engine, universe 456, a cycle of 10 minutes; no browser.

## Cost, with everything in

**Not READY:** the ending is not within 14 / 18 ms at 600 x 323. It takes 28.5 / 31.4 at 46:00 on this machine.

Milliseconds a picture, middle / 95th in 100, all by turns, DETAIL HIGH, a cycle of 10 minutes, on a small 4-core machine whose own pace swings by a third or more. Compare along a row only. "Live": both switches off, which draws what main draws.

| Size | Moment | Live | Drawn out, without one hole | With one hole |
|---|---|---|---|---|
| 384 x 216 | the map, resting, 33:00 | 10.1 / 28.6 | the same | 11.2 / 30.5 |
| 384 x 216 | the map, nearer, 33:00 | 9.4 / 29.0 | the same | 11.9 / 28.7 |
| 384 x 216 | the ending, whole, 46:00 | 7.9 / 14.3 | 22.9 / 25.7 | 35.1 / 38.2 |
| 384 x 216 | the ending, whole, 47:48 | 4.7 / 8.6 | 17.1 / 24.4 | 22.3 / 31.4 |
| 384 x 216 | the ending, whole, 50:12 | 3.1 / 5.5 | 14.1 / 18.6 | 18.3 / 22.7 |
| 480 x 258 | the map, resting, 33:00 | 12.7 / 28.3 | the same | 15.7 / 38.3 |
| 480 x 258 | the map, nearer, 33:00 | 11.1 / 34.4 | the same | 14.2 / 31.9 |
| 480 x 258 | the ending, whole, 46:00 | 9.1 / 14.4 | 26.1 / 32.2 | 37.2 / 45.7 |
| 480 x 258 | the ending, whole, 47:48 | 4.8 / 11.6 | 19.9 / 27.2 | 24.4 / 34.5 |
| 480 x 258 | the ending, whole, 50:12 | 3.1 / 5.0 | 15.0 / 18.1 | 19.3 / 22.3 |
| 600 x 323 | the map, resting, 33:00 | 12.3 / 33.9 | the same | 14.3 / 33.0 |
| 600 x 323 | the map, nearer, 33:00 | 10.4 / 29.7 | the same | 15.8 / 36.1 |
| 600 x 323 | the ending, whole, 46:00 | 6.0 / 10.9 | 25.1 / 26.9 | 28.5 / 31.4 |
| 600 x 323 | the ending, whole, 47:48 | 5.7 / 11.3 | 25.1 / 37.3 | 28.6 / 44.5 |
| 600 x 323 | the ending, whole, 50:12 | 3.4 / 6.5 | 19.0 / 24.4 | 23.6 / 34.7 |

**What still costs** (600 x 323, 46:00, about 30 ms):

| Part | About | Whose |
|---|---|---|
| The rings' stars: kernel 5.5, what is asked and laid round it 5 | 10.5 | one hole |
| The dust | 6.5 | the drawing out |
| Bending | 2.7 | one hole (without it: 6.2, the old bending) |
| How far each galaxy and hole has fallen, their places, the rest of the step | 5 | the drawing out |
| Single galaxies behind holes | 2 | one hole |
| The galaxies' own loop | 1.5 | the drawing out |

Even with every hole left out, some 13 ms would remain. So the limit can't be met by the holes alone.

**Not tried yet:** the kernels two sums at a time; the dust every second picture (it would lag by about a cell); fewer dots a ring.

## What isn't right

1. **The ending is about twice over the limit.** One hole adds 14 to 24 in 100 to the drawn-out ending at 600 x 323, and 22 to 53 in 100 in the smaller windows. It was three times and more.
2. **The resting map costs 11 to 24 in 100 more than today** (1 to 3 ms), where it should cost nothing more; near a hole 27 to 52. What is left at rest: the stars on their way in, and looking up which dots stand behind a hole.
3. **At 46:00 many rings are still gold.** They differ in width and warmth, but at that hour nearly every hole feeds hard. From 47:00 on they differ plainly: white, gold, dull red, none.
4. **Starved holes** are found by the threads that part round them and the small ring of bent light close by. Where nothing stands behind one, it is still only a dark disc.
5. **The thin blue arcs** round some holes at 46:00 are single galaxies right behind. They have gaps and fade at their ends, but side by side they still hint at a circle.
6. **When a hole's bend grows a step** (a hundredth or so), what is bent round it moves by up to about half a cell at once, where it used to creep.
7. **The beam** near a hole on the live map is a few lumps, far less than today's white jet: little goes in there at a time.
8. **Pointing:** a falling galaxy is pointed at where the rails have it, not where its stream is; and in the ending two holes that are one are still pointed at as two places. On the live map one that has become one with another is found where it stands.
9. **In THE BLOCK** a hole is now a bare disc, without a ring. In **WEIGHT** the live map draws its holes as before.
10. **In a galaxy, from very near, `grand.ts` still draws the matter**, passing over gradually: there light goes by its true ways, which a flat picture can't do. The streams and shreds round that hole are as before and stand out more than the ring.
11. **The bent thread's faint second picture** under a great hole (see `bench.mp4`) is a half circle. It is the thread's own light.

## Since the feedback of 01:46Z and 03:10Z

1. **Two small kernels, as `COST.md` advises,** for the ring's stars and for the dust: our own few sums, 7 kB together. Copies that can't fall into the picture are left out beforehand. The plain way stays beside each and draws the same cells (KERNELS in the check). The sources are `Temp/one-hole/kernel/stars.c` and `dust.c`.
2. **The dust's kernel also draws the drawn-out ending when one hole is off.** It draws the same cells (SAME in the check). The live map does not use it.
3. **Bending needed no kernel.** Every hole's push on a cell is added up, then each cell is looked up once, however many holes there are. That is also how light goes by several holes, and it looks better: threads now flow round a row of holes.
4. **A hole's bend reaches less far** (2.6 of its rings, was 3.2), and a small hole's a little less again.
5. **The stars' table** is 5 MB, not 30.

## Since the feedback of 23:07Z

1. **Cost:**
   - stars settled in a ring go by a shorter way: the same dots to the last bit (SHORT WAY in the check);
   - a ring gets its dots by the cells it covers: the flatter, thinner or smaller it is, the fewer. What is off the picture is passed over sooner;
   - a side sum that was done anew for every hole is done once.
2. **Rings that differ, by one law:** what fell in lately, against the hole's own weight. One that has just taken much for its size is wide and nearly white; a hungry one thin, sparse and dull red.
3. **Starved holes:** a second image is laid as bright as the eye would see it (the root of its light), so threads and dots behind a hole are seen doubled.
4. **The square corner at 32:00** is gone: the dust near a hole thins out in larger, uneven wisps.

## Since the feedback of 20:17Z

1. **Heat, by one law:** far out in the galaxy's own colour, then deep red, orange, gold, nearly white at the inner edge; the side that comes towards us brighter and a touch hotter.
2. **No whole circle:** every cell behind a hole is bent by its own place, and light is no longer made in bending: drawn out over more cells, it lights fewer. In the check nothing goes farther than 60 in 100 of the way round.
3. **A near galaxy gives way to its own stars** over half a second, star by star.

## What was wrong in film-2

**The pop is found.** A hole was drawn free until a fixed moment before the edge reached it, then at the edge. The edge comes on far faster than that was timed for, so holes leapt 20 to 50 cells in one picture, and the bulge of the edge jumped up to 10. Now only where a hole truly stands against the edge says how far in it is.

**Holes went through each other** on the live map too: in universe 456 three pairs before the turn (19:44, 23:13, 27:40), in the ending dozens. Now they circle, flow together and are one from then on.

## How it goes

- **The ring is nothing but what fell in.** A galaxy has one path, from its place on the web into the ring; each of its stars runs along it at its own time, the near side ahead. So it is itself, a stroke, a stream, the ring, with no change in between. Then slowly inward, hotter, and gone; where many go in together some are thrown out along the axis.
- **How many dots:** by the cells the ring covers and by how many galaxies it took lately; none after about 8 minutes of an hour without a meal. The great unseen matter that falls in gives no light, so it makes no ring.
- **Far away a galaxy is 6 dots**, down to 2 where hundreds go into one hole at once. (The brief says 6 to 10.)
- **A small hole's ring and bend stand farther out for its size** than a big one's (3 cells: 1.8 times). Strictly that is untrue; without it nothing could be read.
- **When two meet** goes by the rails alone, so it is the same for everybody.
- **A record** in the edge is faintest nearest to it, and none begins or ends at once.

## Proof

`node Temp/check-omega-one-hole.cjs` (about 2 minutes): green, and its 19 planted faults red.

- **Off** is main cell for cell with today's ending, and `claude/drawing-out` with that one: 72 pictures. In OMEGA's galaxies: 1,604 pictures in 27 scenes, against main (`Temp/SPLIT-OMEGA/same-sky.cjs`).
- **Steps**, 44:00 to 50:36 at 30 pictures a second. The most from one to the next:

| | This | film-2's code |
|---|---|---|
| The edge of the dark, in any row | 1.65 cells | 10.13 |
| A hole's place and size (cells by the root of its half width) | 1.14 | 25.06 |
| The light of a ring wholly on the picture | 6.5 in 100 | not measured |

  (film-2's code was asked for the first 42 seconds of each quarter only.)

- The limits (2 cells; 1.5; 12 in 100) I set after the first measurement, not before. A hole with less than a cell still showing may go, and light counts from the least that is drawn. film-2's code is many times over the first two.
- **The same for everybody:** in the new files nothing that places a dot is a built-in sine, power or exponential. But what they stand on has them, as before this lane: the web's growth and the spread of the map, the fall of the ending (`** 1.5`), and the bulge of the edge.

## Finding out who meets whom

It takes little (about 50 ms for the map, 240 for the ending) and is done ahead, two steps a picture; whoever opens the page in the middle of a cycle has it at once.

## Other checks

Joined with main of 25 December, the switch off as it ships.

- **On the finished code:** `npm run verify` passes, and so do this lane's check and the two of the drawing out. Just before the last step (copies left out beforehand) 25 checks nearest to what was changed were run: 24 green. `slide` is red in one of its four parts: it builds main's own kernel anew and compares the bytes, and this machine's compiler gives others. This lane doesn't touch that kernel, and all it draws is the same.
- **Before the last changes for the cost:** `checks:changed` ran 176 checks, 169 green, one not judged (`build-trace` wants a finished build). So were OMEGA's galaxies compared (1,604 pictures). They were not run again after it. The other six:

| Check | Why |
|---|---|
| `cyclical-dive`, `cyclical`, `starfieldplus` | times: red on main as well, run alone and in turn on this machine |
| `starfieldplus-descent`, `starfieldplus-grand` | red on main as well |
| `cyclical-prefetch` | a count of memory: green when run alone |

The whole suite says it is due (`FULL RUN DUE`); it was not run here.

## Not looked at

A real browser; HEAT and GASES; PARALLEL's panes; other universes' films (only their "off" is as before).

## Questions for the owner

1. Should a hole that has eaten nothing for long be as hard to find as it is?
