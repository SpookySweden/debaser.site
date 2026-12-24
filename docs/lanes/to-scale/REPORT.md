# TO SCALE: report

Branch `claude/to-scale`. No code of the site changed: a bench (`Temp/TO-SCALE/`), its pictures, and the ladder.

**The sheet:** `sheet-brown-1.png` to `-5.png` (the plain brown page a visitor has), and the same on near-black, `sheet-black-1.png` to `-5.png`. TODAY · TRUE · TRUE BUT READABLE. Mark it row by row.

## What is not right
- **It is nine rows, not eight.** "A world arriving, then low orbit" is two views, so it has two rows (7 and 8).
- **TRUE BUT READABLE is a sketch, not built.** Its light is laid over the finished picture by the bench: in row 4 the glow, the dust lane and 2,600 extra suns are the bench's, not suns the site knows. To build it, the galaxy's own suns would have to thicken toward the middle. Nothing here has been seen moving, or timed.
- **A cloud's true size is the brief's (a hundredth of the galaxy's width), not the engine's**: the engine has no true number for clouds. Each is drawn 26 times smaller. Under row 3 "a tenth" is this galaxy's largest.
- **A hole's true size here is "a million times smaller"**, not its exact one, which is smaller still. Either way it is far under a dot.
- **Row 1, TRUE:** a galaxy under a dot would strictly be nothing at all. I used one rule: what shines and is under a dot is one faint dot, what does not shine is not drawn. How faint (a third) is my choice.
- **Row 3, TRUE** still has a white spot at the heart, five dots wide: the site's own glow there, light and not size. I left it.
- **Row 6 hardly changes, and that is the finding:** with a whole system in view its worlds are under a dot already. Nine times smaller shows only close up (row 7). The glow's least width changes little here too.
- **Row 7:** a world at its true size, from where the site stops today, is six dots wide. The marks find it, but there is little to look at. If you like TRUE there, the site should also stop nearer.
- **Row 9** changes the mountains only. From 92 km up the clouds should be below you too (row 8's change), and the lowest the site goes is still tens of kilometres up on a world this big.
- The pictures are of a window 312 x 176 dots, smaller than yours, so that a dot is big enough to see on the sheet.

## What tells the eye instead of size, and whether it does
| Row | What tells it | Does it? |
|---|---|---|
| 1 the web | light adds up where galaxies crowd; a great hole is a spark | Yes, the best of the nine: the threads read at once |
| 2 deep in the web | a small soft glow, four corner marks | Yes, alone in the dark; quiet on brown |
| 3 a galaxy | light climbing to one point; clouds as pink sparks | Yes. The sparks are small |
| **4 the heart** | **finer and fainter suns crowding to one point, behind dust** | **Yes: it reads as very far off, and you know where it is. In TODAY the hole hangs beside the star** |
| 5 the gulf | nothing needed | Same as today |
| 6 a system | each world's dotted trail, brightest at the world | Yes, much clearer than today |
| 7 arriving | a bright day side, glowing air, corner marks | Only just: you find it, you do not admire it |
| 8 low over a world | each cloud's bright edge and true shadow | Partly: the clouds are clearly below, the shadow is subtle |
| 9 the ground | true height, today's strong shading | Yes: the ridge still reads as a ridge |

If I had to choose: READABLE for 1, 2, 3, 4, 6, 8 and 9; TODAY for 5 and 7.

## Found on the way (`LADDER.md`)
- **There are three hidden leaps, not one.** Into a galaxy: 1,611 times in one roll (the brief had 1,430). From a system to its world: 820 times, in the flight. And coming to a system the RULER jumps 34,468 times in one roll (86 light-years to 160 AU) while the picture glides on.
- Those three are worth about 110 rolls, which is about what the brief found missing (213 by the sum, 106 on the page).
- **The numbers in the brief and in today's code differ in one place:** mountains are drawn 5 times too tall near the ground, not 4 (`RELIEF_NEAR`).
- With the whole web in view the corner and the ruler disagree: 219 and 246 billion light-years.
- The gulf is honest only while the great hole is out of view. Turned toward the middle, the hole and the clouds are there, too big, so row 5 looks away from it.

## Checked, on this machine
- With no flag set, the copy draws the very cells the site's own code draws, in all nine places (54,912 cells each); with one flag set in the row of the heart, 5,975 differ, so the check can fail.
- Every brown picture looked at by itself at full size. That found four faults (a strip at an edge, stray dots, a heart too solid, a world in the wrong colour), all mended. On near-black the row of the heart was looked at that way, the rest in the sheets or beside each other.
- Not checked: the site in a real browser (the bench runs the sky's code by itself), other galaxies, other hours, movement, speed. `npm run verify` was not run: no file of the site changed.
- From a fresh clone of the pushed branch (with this machine's installed packages): all 54 pictures drawn again, and all ten sheets and the ladder come out byte for byte the same; the nine places the same as the site again.

## To make it again
`node Temp/TO-SCALE/bends.cjs <copy>`, then `Temp/TO-SCALE/all.sh <copy> <out> brown`, then `node Temp/TO-SCALE/sheet.cjs <out> brown docs/lanes/to-scale`. The ladder: `node Temp/TO-SCALE/ladder.cjs <copy>`.
