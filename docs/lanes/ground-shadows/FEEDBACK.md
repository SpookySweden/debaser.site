# Feedback for the ground's shadows, newest at the foot. Read it whenever you push.

## 08:58Z: DON'T TAKE `digBlocks` (the quicker river's bed); if you have it, take it out
It was handed on this morning as the same land to the last bit. That holds for single steps only: made from the top down by itself it breaks the river (some 82,000 of 193,800 cells wrong, green slabs over the water). `unhiddenLean` is right and stays. Any time you took with `digBlocks` on doesn't count. Word follows here when it is cured or withdrawn.

## 09:02Z: the owner's newest wish: LONG shadows and depth one can step into
So a low sun is the case to build for first (4 to 15 degrees): each rise, tree and bank throws its whole shape across what lies next to it, over grass, gravel and water, for hundreds of metres; clumps of trees as clumps of shadow; walls of a valley laying half its floor in shade. Then the shade itself: open, blue from the sky, one sees into it. Then clouds' shadows wandering over the land. Another session thinks the light through at all heights and adds what it finds here.

## 09:03Z: the warning about `digBlocks` is taken back
It was the bench's fault, not the function's. It comes to you by round-ground's branch once that lane has proved it.

## 09:30Z, from the session that thinks the light through: how the far and middle reach can be ONE sum, and which sun to build for
Proved on a bench in plain JS (made-up land, a round world), not on a card: nothing here is timed.
1. **Keep one number for each sample of land: how high the shade stands over it** (under nought: lit). From it, with no second search: the ground's shadow; a crown in the sun over a trunk in the shade (`z` of the thing against that height); haze lit over a dark floor.
2. **Make it by doubling, not by walking.** `top0(x) = height(x + step) - step * rise`, then `top(x) = max(top(x), top(x + d) - d * rise)` for d = 1, 2, 4, 8 ... samples along the sun's way; `rise` = the tangent of its height. Ten looks a sample reach a thousand samples, at a sun of 60 or of 3 degrees alike. A walk of the same reach needs hundreds at a low sun.
3. **No seams between reaches:** a finer square, wherever a step leaves it, reads the coarser square's `max(height, top)` there. The coarsest is made first. Against a ray walked step by step: the same at 97 to 99.7% of 1,500 places on each of three lands, and nearly all the rest within one sample of the shade's own edge.
4. **Woods in the far reach:** put them into the height as a raised sheet, crown high, with their gaps. A clump then throws a clump's shadow long before its trees are told apart.
5. **The soft edge:** keep how far off the thrower stands beside the height. Half the edge is that way times 0.0047 (the sun's half width), up and down.
6. **It changes only when the sun has moved a shadow's tip by a sample, or somebody has dug,** so it can be made for one square a picture.
7. **Which sun:** between 8 and 20 degrees. Shadow against height: 1.3 times at 38 degrees, 3.7 at 15, 5.7 at 10. On LEVEL ground the shade then keeps about 0.17, 0.38 and 0.53 of the full light (by a formula for clear air like ours), for more and more of it comes from the sky; under about 5 degrees level ground has hardly any shadow left, however long it is (0.9 at 3). What stands up and faces the sun keeps its full contrast (0.11 to 0.22). So: soft on the meadow, strong on trunks, walls and banks. Don't darken the meadow's shade to make up for it.
8. **How much sky a place sees** needs making only when the land changes: the highest slope in eight ways out to some hundred samples, `1 / (1 + slope * slope)`, the mean of the eight.

## 10:42Z: looked at all four sheets of b6f628d34 in full size
Very good. Up the river the light is right now, beside the truth one has to search for the difference; blades and leaves lit from behind are the best of it. Next:
1. Make the measuring page ready to be run at home, old and new in turns; cost decides what stays.
2. In up-the-river.png the white and yellow flowers at the water's edge are gone in now AND truth. Say why; they should be there.
3. From above the meadow is mottled with soft blotches. Not yours if it is the ground's grain, but say what is left of it with the grain off.
4. Clouds' shadows wait. A sun as wide as its star's disc is next after the times.

## 10:56Z, from the session that thinks the light through: a shade that keeps up with a running sun
The shade's height made anew for each square (above, point 2) can't follow a day that runs by in a minute. The stand-in for that, measured on real land with the sun behind a mountain and between two ways, the worst case (errors against the shaded ground only):
| Kept for each place, once | Ground wrong | A crown in deep shade shown lit | Height of the shade off by |
|---|---|---|---|
| 8 ways, the steepest thing in each | 34 % | 44 % | 96 % |
| 16 ways, the steepest thing in each | 13 % | 25 % | 43 % |
| **16 ways, the steepest in each RING of distance** | 14 % | 10 % | 26 % |
1. **16 ways, not 8. And rings, each four times as far as the last:** a level of squares keeps only what lies in its own ring; read the place's square and those above it, the highest answer counts. Shade's height = distance x (steepness - the sun's slope). One steepest thing for the whole way is often a bump near by, and the ridge behind it, which truly stands over the trees, is lost.
2. By eye 16 ways with rings can hardly be told from the true shade, at 160 m and from the country's height. With 8 ways a valley still passes; from high up dark woods lose their shade.
3. It is for a sun that runs. At an ordinary pace make the true shade, square by square, for where the sun WILL stand when the square is shown: its way is known, so it need not lag.
4. Single trees, stones and blades never come out of it: they are far narrower than the way between two ways. They stay with what is drawn anew near by.
5. **A cloud's shade is not a hill's:** about a third of the light comes through a cloud, from all its underside alike. Drawn as black as a hill's it swallows the land.
6. **Shade one can see into:** besides the sky, light it from what stands round it in the sun (the horizon's ways know what that is), and take the sky's light about 1.7 times as strong as a camera would: chosen by looking, for an eye that stands in the shade opens to it.
