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
