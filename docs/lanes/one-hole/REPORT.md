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

1. **It still costs too much in the ending**: three to three and a half times as much at 46:00 (table below). A third of the dots are no longer worked out (those off the picture) and what never changes of a star is kept, but bending by the cell, which the thin dust and the broken circles need, took much of that back. The knobs: `STARS` in `one-hole-map.ts` (dots of a ring), then how many holes bend.
2. **Starved holes are only dark discs.** On near-black they can hardly be seen. The rule asks for that.
3. **A square corner in the dust** can still be made out beside one hole at rest at 32:00 (left of the middle): it is thinner now, but the web itself has a straight edge there.
4. **The beam** near a hole on the live map is a few lumps, far less than today's white jet: little goes in there at a time.
5. **Pointing:** a falling galaxy is pointed at where the rails have it, not where its stream is; and in the ending two holes that are one are still pointed at as two places. On the live map one that has become one with another is found where it stands.
6. **In THE BLOCK** a hole is now a bare disc, without a ring. In **WEIGHT** the live map draws its holes as before.
7. **In a galaxy, from very near, `grand.ts` still draws the matter**, passing over gradually: there light goes by its true ways, which a flat picture can't do. The streams and shreds round that hole are as before and stand out more than the ring.
8. **The bent thread's faint second picture** under a great hole (see `bench.mp4`) is a half circle. It is the thread's own light, a third as bright.

## Since the feedback of 20:17Z

1. **Heat, by one law:** far out in the galaxy's own colour, then deep red, orange, gold, nearly white at the inner edge; hotter where much fell in lately, dull red where little does; the side that comes towards us brighter and a touch hotter. The small rings on the live map are found by it.
2. **No whole circle:** every cell behind a hole is bent by its own place, and light is no longer made in bending: drawn out over more cells, it lights fewer. In the check nothing goes farther than 60 in 100 of the way round.
3. **The dust** round the holes at rest was the same fault: bending filled it up. It is as thin as before now, or thinner, and thins out unevenly towards the hole.
4. **Cost:** see 1 above and the table.
5. **A near galaxy gives way to its own stars** over half a second, star by star.

## What was wrong in film-2

**The pop is found.** A hole was drawn free until a fixed moment before the edge reached it, then at the edge. The edge comes on far faster than that was timed for, so holes leapt 20 to 50 cells in one picture, and the bulge of the edge jumped up to 10. Now only where a hole truly stands against the edge says how far in it is.

**Holes went through each other** on the live map too: in universe 456 three pairs before the turn (19:44, 23:13, 27:40), in the ending dozens. Now they circle, flow together and are one from then on.

## How it goes

- **The ring is nothing but what fell in.** A galaxy has one path, from its place on the web into the ring; each of its stars runs along it at its own time, the near side ahead. So it is itself, a stroke, a stream, the ring, with no change in between. Then slowly inward, hotter, and gone; where many go in together some are thrown out along the axis.
- **How many dots:** by the hole's size and by how many galaxies it took lately; none after about 8 minutes of an hour without a meal. The great unseen matter that falls in gives no light, so it makes no ring.
- **Far away a galaxy is 6 dots**, down to 2 where hundreds go into one hole at once. (The brief says 6 to 10.)
- **A small hole's ring and bend stand farther out for its size** than a big one's (3 cells: 1.8 times). Strictly that is untrue; without it nothing could be read.
- **When two meet** goes by the rails alone, so it is the same for everybody.
- **A record** in the edge is faintest nearest to it, and none begins or ends at once.

## Proof

`node Temp/check-omega-one-hole.cjs` (about 2 minutes): green, and its 14 planted faults red.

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
| 384 x 216 | the map, resting, 33:00 | 7.2 / 15.4 | 15.1 / 25.3 |
| 384 x 216 | the map, nearer, 33:00 | 7.8 / 18.6 | 15.1 / 23.7 |
| 384 x 216 | the ending, whole, 46:00 | 23.4 / 26.6 | 80.9 / 88.8 |
| 384 x 216 | the ending, whole, 47:48 | 16.0 / 23.9 | 42.5 / 60.7 |
| 384 x 216 | the ending, whole, 50:12 | 11.2 / 13.2 | 31.4 / 35.8 |
| 480 x 258 | the map, resting, 33:00 | 9.2 / 17.6 | 18.4 / 27.6 |
| 480 x 258 | the map, nearer, 33:00 | 7.3 / 15.0 | 15.8 / 22.0 |
| 480 x 258 | the ending, whole, 46:00 | 18.8 / 25.4 | 66.1 / 89.0 |
| 480 x 258 | the ending, whole, 47:48 | 16.0 / 22.2 | 47.3 / 55.5 |
| 480 x 258 | the ending, whole, 50:12 | 12.8 / 17.0 | 37.2 / 41.9 |
| 600 x 323 | the map, resting, 33:00 | 9.3 / 21.0 | 17.9 / 34.7 |
| 600 x 323 | the map, nearer, 33:00 | 7.5 / 15.9 | 18.3 / 25.7 |
| 600 x 323 | the ending, whole, 46:00 | 26.1 / 30.7 | 76.3 / 92.5 |
| 600 x 323 | the ending, whole, 47:48 | 21.7 / 31.3 | 56.6 / 71.9 |
| 600 x 323 | the ending, whole, 50:12 | 17.7 / 27.7 | 45.9 / 66.0 |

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
