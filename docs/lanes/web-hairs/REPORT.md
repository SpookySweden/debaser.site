# THE WEB'S STRANDS AND HAIRS: report
Branch `claude/web-hairs`. Look first: `stills/rope.png`.

## 1. One rope
**What falls short of `fall-4.png`:** the hollows beside the rope have fewer and straighter hairs than the target's fine net; the rope carries a few bright knots, the target's has fewer; it is thinner in body, more bundle than cloth; the single galaxies lie over the whole rope, too little gathered onto the strands.

**What is there:** a rope of many strands side by side, crossing, uneven, loose hairs leaving on both sides, single galaxies, black hollows. All in space: the second picture is the same dots, turned by 30 degrees.

| | dots | one dot to | time here |
|---|---|---|---|
| the whole block, once a cycle | 4.2 million | a 256th of a map | 12 s |
| a quarter of a map | 2.2 million | a 512th | 9 s |
| a sixteenth | 0.6 million | a 1,024th | 6 s |
| the rope, a 64th of a map across | 2.8 million | a 4,096th | 10 s |

Memory: 308 MB at most in the kernel (WebAssembly, one thread, a slow machine), besides what a finer run keeps of the one before.

**How:** every depth is a run of its own by real steps of gravity (20). It deals out anew only the dots that ended near the place looked at, so a hollow costs nearly nothing; it adds ripples the coarser run could not hold; and it carries in the coarser run's push at every step. One thing is not nature's: what lies very thick pulls by less than its weight (`tame` in `web-zoom.ts`). With its full weight a rope breaks up into round beads and the strands are gone; I saw both.

## 2. The five depths, one place (`stills/five.png`)
**What falls short:** at depths 1 and 2 the hollows are emptier than the target's: its fine net between the ropes is only hinted at, since a whole block in depth has fewer dots to a map's width than a flat sheet. Depth 1 has fewer bright knots. At depth 5 there is one bundle of hairs and few others about it, and its light burns out along the middle.
**What is there:** rope, then strands, then hairs, in the same place, each depth gathered anew out of the one before. 1.9 to 3.3 million dots a depth, 7 to 9 s each here.

## 3. The way in (`film/the-way-in.mp4`, 25 s)
Depth 1 to 5 at one place; at the fourth depth the view turns by 75 degrees. **Nothing pops:** measured from picture to picture over all 500, no step stands out from its neighbours (a first cut had one, at 19.0 s, where a coarser run was let go at once; it now thins away). A finer run comes in by its points joining, inside its own ball, while the coarser one thins there. **What falls short:** where the ball ends, near the picture's corners, one sees a fine grain in the hollows for a second or two while the next depth comes.
