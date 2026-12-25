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

## What isn't right

1. **The ending still costs more than without:** 1.6 to 2.1 times at 46:00 (it was three and more), 1.3 to 1.6 at 47:48 and 50:12. The resting map 1.4 to 1.6 times. What is left: the stars on their way in, bending, and the arcs behind the holes. The knobs are as before: `STARS` in `one-hole-map.ts`, then how many holes bend.
2. **At 46:00 many rings are still gold.** They differ now in width and warmth, but at that hour nearly every hole is feeding hard. From 47:00 on they differ plainly: white, gold, dull red, none.
3. **Starved holes** are found by the threads that bow round them and the second images inside. Where nothing stands behind one, it is still only a dark disc.
4. **The thin blue arcs** round some holes at 46:00 are single galaxies right behind. They now have gaps and fade at their ends, but side by side they still hint at a circle.
5. **When a hole's bend grows a step** (a hundredth or so), what is bent round it moves by up to about half a cell at once, where it used to creep.
6. **The beam** near a hole on the live map is a few lumps, far less than today's white jet: little goes in there at a time.
7. **Pointing:** a falling galaxy is pointed at where the rails have it, not where its stream is; and in the ending two holes that are one are still pointed at as two places. On the live map one that has become one with another is found where it stands.
8. **In THE BLOCK** a hole is now a bare disc, without a ring. In **WEIGHT** the live map draws its holes as before.
9. **In a galaxy, from very near, `grand.ts` still draws the matter**, passing over gradually: there light goes by its true ways, which a flat picture can't do. The streams and shreds round that hole are as before and stand out more than the ring.
10. **The bent thread's faint second picture** under a great hole (see `bench.mp4`) is a half circle. It is the thread's own light.

## Since the feedback of 23:07Z

1. **Cost.** No small kernel (WebAssembly) was needed:
   - where each cell round a hole has its light from is kept in a table, shared by all copies of a hole, and lasts many pictures;
   - stars settled in a ring go by a shorter way: the same dots to the last bit (SHORT WAY in the check);
   - a ring gets its dots by the cells it covers: the flatter or thinner it is seen, the fewer. What is off the picture is passed over sooner;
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

`node Temp/check-omega-one-hole.cjs` (about 2 minutes): green, and its 17 planted faults red.

- **Off** is main cell for cell with today's ending, and `claude/drawing-out` with that one: 72 pictures. In a galaxy's heart: 50 pictures (`Temp/SPLIT-OMEGA/same-sky.cjs`).
- **Steps**, 44:00 to 50:36 at 30 pictures a second. The most from one to the next:

| | This | film-2's code |
|---|---|---|
| The edge of the dark, in any row | 1.65 cells | 10.13 |
| A hole's place and size (cells by the root of its half width) | 1.14 | 25.06 |
| The light of a ring wholly on the picture | 6.1 in 100 | not measured |

  (film-2's code was asked for the first 42 seconds of each quarter only.)

- The limits (2 cells; 1.5; 12 in 100) I set after the first measurement, not before. A hole with less than a cell still showing may go, and light counts from the least that is drawn. film-2's code is many times over the first two.
- **The same for everybody:** in the two new files nothing that places a dot is a built-in sine, power or exponential. But what they stand on has them, as before this lane: the web's growth and the spread of the map, the fall of the ending (`** 1.5`), and the bulge of the edge.

## Cost

Milliseconds a picture, middle / 95th in 100, with and without in turns, DETAIL HIGH, a cycle of 10 minutes, on this small 4-core machine. No verdict.

| Size | Moment | Without (middle / 95th) | With |
|---|---|---|---|
| 384 x 216 | the map, resting, 33:00 | 9.7 / 20.0 | 15.2 / 28.0 |
| 384 x 216 | the map, nearer, 33:00 | 8.0 / 21.8 | 9.8 / 25.3 |
| 384 x 216 | the ending, whole, 46:00 | 20.1 / 22.9 | 41.7 / 60.6 |
| 384 x 216 | the ending, whole, 47:48 | 24.7 / 30.4 | 38.2 / 47.2 |
| 384 x 216 | the ending, whole, 50:12 | 13.3 / 15.4 | 18.7 / 21.2 |
| 480 x 258 | the map, resting, 33:00 | 10.2 / 26.2 | 16.7 / 31.0 |
| 480 x 258 | the map, nearer, 33:00 | 8.8 / 24.0 | 10.2 / 22.3 |
| 480 x 258 | the ending, whole, 46:00 | 22.2 / 23.4 | 41.9 / 49.5 |
| 480 x 258 | the ending, whole, 47:48 | 18.7 / 20.7 | 27.6 / 31.0 |
| 480 x 258 | the ending, whole, 50:12 | 14.2 / 15.6 | 19.8 / 24.6 |
| 600 x 323 | the map, resting, 33:00 | 10.7 / 25.2 | 15.3 / 30.8 |
| 600 x 323 | the map, nearer, 33:00 | 14.7 / 34.2 | 19.9 / 37.8 |
| 600 x 323 | the ending, whole, 46:00 | 32.6 / 33.9 | 51.9 / 58.1 |
| 600 x 323 | the ending, whole, 47:48 | 26.7 / 29.6 | 35.5 / 40.2 |
| 600 x 323 | the ending, whole, 50:12 | 19.5 / 20.9 | 26.2 / 32.7 |

Finding out who meets whom (about 50 ms for the map, 240 for the ending) is done ahead, two steps a picture; whoever opens the page in the middle of a cycle has it at once.

## Other checks

The 208 older OMEGA, galaxy and hole checks were run once, before the feedback's changes, with the switch off as it ships. 197 passed. The other 11:

| Check | Why |
|---|---|
| `rolls`, `cyclical-dive`, `cyclical`, `starfieldplus`, `starfieldplus-descent`, `starfieldplus-grand` | red as well on the commit before this lane's work, on this machine (three of them are times) |
| `cyclical-nbody`, `cyclical-prefetch` | a race between two sums and a count of memory, in code this lane doesn't touch; `nbody` was red here twice and green once on the old commit, `prefetch` was green when run again |
| `cyclical-uv1a`, `brief` | could not run: they read old commits this clone hasn't got |
| `seeing` | mine: a line it looks for stood twice. Mended, green |

## Not looked at

A real browser; HEAT and GASES; PARALLEL's panes; other universes' films (only their "off" is as before).

## Questions for the owner

1. Should a hole that has eaten nothing for long be as hard to find as it is?
