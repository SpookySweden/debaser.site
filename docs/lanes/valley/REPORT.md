# ONE VALLEY, from the feet up: report

**What there is to see.** One valley at true size, made from one number (3). A river some 11 m wide from brim to brim, in summer water; one sees the stones under it and where it gets deep. A cut bank with its layers. A rock face with what has fallen from it lying below. A meadow at evening. A ditch dug into the meadow that fills from the river. And the same valley from the river's edge to 3 km up in one going.

Look at, in this order: `stills/1-feet.png`, `films/walk.mp4` (25 s), `films/dig.mp4` (10 s), `films/up.mp4` (24 s), then the other stills. Each still is there at 600 x 323 and (`-384`) 384 x 216.

It is a bench in `Temp/valley/`. Nothing of the site is touched. `npm run verify` was not run, for no file the site is built from has changed.

## What isn't right, first
1. **It is far too slow for the page.** A picture takes 1.7 seconds (384 x 216, one thread, with three other pictures being made beside it), making the valley about 40. Numbers below.
2. **The walk's law holds over the whole walk, not at every moment of it.** 2.7 cells in 100 change though the same place is in them (limit 5), but one moment of the twelve measured is over it by itself, in thick grass on the slope (9.3 in 100 of the few cells that could be asked there). Blades thinner than a cell do it. Water and wind are held still for this check: they are things that move.
3. **The river is wider than the brief's "a few metres":** 11 m from bank to bank, the water itself 7 to 10, half a metre deep in the middle of its reaches and a little over one in the pools. The place was chosen by its slopes, and that is the river that had cut them (39 square km of rain).
4. **The valley's steep sides are short of small shapes.** The gullies are there now, but between them a slope is still smoother than land is. Beyond the valley's own 2.5 km square the land has a column every 12 m only: from high up it is plainly softer than the valley.
5. **The rock is right from thirty metres and only fair from three:** its ledges are true shapes, its finer beds and cracks are tones on the face, without depth, and where they cross squarely the face looks a little like masonry. In the cut bank the stones now sit deeper, with hollows and fallen ones, but the gravel between them is still too even.
6. **From above the plants stop being things and become a tone at 95 m,** by thinning out evenly. The patches of dry grass and low scrub have harder edges from the air than on foot.
7. **In the ditch:** the water has no mud in it, though it carries earth along; stones lie over the silt that has just settled instead of under it; grass does not fall with the bank it stood on, it goes. The valley runs eight times as fast as the film there, or one would wait more than a minute.
8. **The stream is hardly shown.** There are three; none is in a still or on the walk.
9. **Snow** is in the columns and in the rules, but no place in this valley is high enough to have any that one sees.
10. **From the air:** between some 30 and 150 m up the cut bank's edge is a row of small teeth, for the ground's mesh is coarser there than the bank; and from 2 km up the wet lines of the wide land make a net that is finer and more even than real streams are.
11. Pebbles and tufts grow in, evenly, as one comes near. Nothing pops, but who looks for it on the gravel bank will find it.
12. The three films were made just before a last small change (the cracks in the rock run straighter); the stills have it.
13. The sky's dither stands on the screen, as the site has it. The ground's tones do not.

## How it is made: in the order of causes
`make.cjs`, each step from the one before it:
1. **Rock:** beds of hard and soft stone, one over the other, tilted, not equally hard everywhere.
2. **Water cuts it,** over 12 x 12 km: rock rises, rain gathers, cuts more where there is more of it and where the stone is soft; ground creeps downhill. The valley is then found by what a valley needs (below).
3. **The river wanders** over the floor it has worn: it eats the outer bank and leaves gravel at the inner one; in floods it lays sand near by and mud farther off. That is why a cut bank has layers.
4. **What falls:** a face steeper than its debris can lie sheds stone, which slides until it lies at its own angle; single great blocks roll on, the bigger the farther.
5. **Soil** where it can lie; then how wet each place is, and how much sun its slope gets; then what grows, by those three.

For each spot of the valley (one a metre): the top of the rock, of the gravel, the sand and the soil on it, whether the river worked there, how wet, how sunny, how much snow. What one sees is the top of that. Every stone, tuft and reed has its own place, asked of the ground there: round stones where the river was, broken ones under the face, reeds where it is wet. Under a cell's size they go over into the tone of their ground.

## Proved (all in `Temp/valley/`; faults planted on purpose were seen by all three: in `law.cjs` for the sums and for the earth kept, not for its other lines)
| Check | What it says |
|---|---|
| `law.cjs` | No sine, power, exponential, clock or chance in the four files that decide a place. Made twice in two processes: the same to the last bit. Of 96 cubic metres dug nothing is missing. The ditch fills only once its last bank is through. Wet banks slide about twice as much as banks that never get wet. The wet ground grows with the water. Eighty seconds in one go or in eighty: the same bits. |
| `steady.cjs` | The walk's law, as above: 2.7 in 100. |
| `place.cjs` | From 6 m to 3 km up, one bend, one rock face and one meadow are looked at from nine heights: at least 98.5 in 100 of what is seen there is what lies there. The bend is asked only up to 300 m, the meadow up to 1.8 km: higher they are narrower than a cell with its edges. |

Same bits were proved on one machine and one engine only (Node 22). That another browser agrees follows from the sums used (+ - * / and the root); it was not tried.

## Questions the brief asked
**How is a valley found on a round world?** The same way as here, one step coarser first. The world's own rivers (the site has them: `rivers.ts`) say where water runs and how much. One takes a place on a river with enough rain behind it, land rising on both sides, a hard bed in one of them, a stream near by. Here that search is over a million places and takes 0.05 s. The place's name is the world's number and that spot. Around it a flat square of 12 km is laid on the ball; over that width the ball bends away by under 3 m at its edges (on a world of Earth's size), which can be added to the heights. **Not solved:** the square's own land must begin from the world's heights and its rivers must come in where the world has them. Here it begins from nothing but its number.

**How is it made again from nothing but its number?** It is: `node Temp/valley/make.cjs 3`, and so for the numbers 1 to 5, all tried. An earlier state of the maker found no fit place for number 4 and stopped; nothing catches that yet, so it can happen with another number. Only number 3 has been walked through and looked at from the ground in its final state.

**What does a visitor's change cost to keep?** The whole ditch changed 4,384 columns. Packed: 6 kB for the ground and the loose earth to a centimetre with its water, 13 kB with everything to a millimetre and the wetness. Or 59 bytes, if one keeps the order given ("a ditch from here to there, at such a time") and lets every machine work it out again: 1 to 6 s for this one, and it comes out the same to the bit. The second is what several people at once would want: orders in one agreed row, and now and then the ground itself as a fresh start.

**What does it cost in time?**
| | |
|---|---|
| Making the valley | about 40 s: 18 the wide land, 7 the valley's rock, 5 to 6 the river's wandering, the rest small. It can be kept: 142 MB as it lies, unpacked. |
| A picture of the walk, 384 x 216, 16 looks a cell | 1.7 s in the middle, one in twenty 2.4 s, the longest 5.7 s |
| A picture of the way up | 1.6 s in the middle, one in twenty 3.1 s, the longest 6.4 s |
| The first picture at a new place | 4 to 10 s: the ground and every stone near by are worked out then |
| The ditch, 80 seconds of the valley's time | 1 to 6 s, by how busy the machine is |

All on one thread each of a rented machine without a graphics card. **What makes it slow** is sixteen looks for each cell, each asking the ground anew, and hundreds of thousands of small stones drawn as shapes. What could make it quick, not tried: the graphics card for all of the drawing, which is what these shapes and shadows are made for; keeping the ground's colour with its place; making the valley on a helper thread while one flies in.

## If it goes on
The wide land finer near the valley; the picture on the graphics card; the start from the world's own heights. And the questions left open on purpose: bigger plants, animals, people, houses.
