# THE WEAVE, A: report
## THE MAKER: lane C's cloths as a kernel for the page
`scripts/web-kernel/cloth.c` (gathering and laying down), `Temp/WEAVE-A/maker.cjs` (the steps), `Temp/WEAVE-A/door.cjs` (`make` and `lay`, shaped for web-fidelity's `DOOR.md`). Nothing under `app/` is touched.
**Look at:** `Temp/WEAVE-A/stills/door-weighed.png`: depths 3, 4 and 5 from two sides, three cloths each, with the parts of a moving picture.

### What isn't right
1. **Laying is over the bar at depths 4 and 5.** Bar: 12 ms at 600 x 323. Middle and slowest of 20 views, three cloths: depth 3 8.2 and 9.2 ms, **depth 4 13.2 and 22.0, depth 5 14.8 and 19.3**. The parts alone take 6 to 12; the rest is galaxies and handing over. The machine swings by a third from run to run. Four cloths were not timed.
2. **Not the same in every browser yet.** The kernel's own sums are plain ones, but the steps round it (`maker.cjs`, `door.cjs`) use the browser's sine, exponent and power. `web-same.ts` must stand under them. I never ran it in a browser at all, only in node.
3. **The door lacks two things this needs:** the coarse web's hills and flow at each step, and the list of cloths (where each began, its ways). On the bench they come from lane C's `web.cjs`. `lay` ignores `runs` (between now and a step on), so the cloth stands still while the minute runs on.
4. **From depth to depth is not in it:** lane B's glide. No film was made with this kernel.
5. Not the same dots as with 24 steps: with 14 single small threads in the hollows lie elsewhere. They are the same elsewhere for everybody, but not yet shown to be the same from depth to depth.
6. Depth 4 is a little too bright, with white knots; depth 5 has grain in the rope. Depths 1 and 2 were not run.
7. One place, one minute (cycle 456, 27).

### The bars
| | bar | now |
|---|---|---|
| four cloths gathered, two helpers | 6 s | **6.1 s**; the first one after 2.9 s |
| the same, one helper; three helpers | | 10.5 s; 5.5 s |
| six cloths, one, two, four helpers | | 16.2, 8.6, 6.6 s |
| laid at 600 x 323 while moving | 12 ms | **8 to 15 ms** (above) |
| kept in memory, three cloths | | 14 to 18 MB |

(Gathering at depth 4. The coarse web's own time comes on top.)

### Does the rope stand on the page's own 14 steps? Yes
`stills/fourteen-steps.png`: lane C's 24 steps upper left, the kernel with 24 upper right, on a coarse web of 14 steps lower left, 15 taken out of 24 lower right. Rope, knots and feeders stand where they stood.

### Woven, through the door, from 0, 30, 60 and 90 degrees (`woven.cjs`)
| | threads in ten cells | width | gaps | followed | over 0.9 in 100 |
|---|---|---|---|---|---|
| original 3 | 0.93 | 4.13 | 0.62 | 39 | 0.14 |
| 3 | 0.97 to 1.07 | 2.8 to 3.0 | 0.56 to 0.59 | 28 to 41 | 0.05 to 0.07 |
| original 4 | 1.28 | 2.42 | 0.57 | 23 | 2.21 |
| 4 | 1.14 to 1.37 | 2.2 to 2.6 | 0.60 to 0.66 | 27 to 33 | 1.4 to 1.8 |
| original 5 | 0.68 | 2.74 | 0.57 | 24 | 0.20 |
| 5 | 0.70 to 1.00 | 2.1 to 2.7 | 0.50 to 0.54 | 14 to 17 | 0.10 to 0.19 |

Within a fifth: threads (but for depth 5 from 90 degrees) and gaps. Not: threads at depth 3 are thinner than the original's; followed too far at 4, too short at 5.

### Proved
- Turned and turned back: the same numbers, all three depths.
- A ball and what it leaves out make the whole (1.0000), so a finer patch can take over from a coarser one without a hole or a double.
- Galaxies are dealt by where on the cloth they began: the same ones from every side.
- A dot weighs its wedge of the beginning (lanes B and C), in its light and its galaxies. **Its pull does not have that weight yet;** `gather` takes one (`weight`), untried.

### How it is laid down
A cloth is cut ONCE into parts of ten bytes each, ordered by boxes. A picture only throws them, four at once, box by box; nothing is made anew in it. In a rope far more parts lie in a cell than one can see: there only so many stay and weigh more, passed on along the thread, so no matter is lost.

### Gathered here, or made at home and fetched
| | gathered here | fetched |
|---|---|---|
| one place at one depth, four cloths | 6.1 s on two helpers, and the coarse web before it | 2.6 MB packed to half a cell, 3.3 to a quarter (23 raw): 2 s at 10 Mbit/s, 0.4 s at 50 |
| three depths of one place | about three times that | about 8 MB (reckoned from depth 4) |
| pays for | any place one happens to go to | the places many go to |
| can't do | be there at once | every place: they are without number; and each minute is another picture |
| until it's there | the page's points, then the plane nearest the eye | the same |

**My advice: gather here.** Fetch only for a few known places at one minute, if ever. The sizes are measured at depth 4; the times to fetch are sums, not tried.

### One cloth, one core
| | lane C's Python | first | only what is seen | **fewer steps, wider gap** |
|---|---|---|---|---|
| seconds | 48.7 on four cores (124 of computing) | 25.3 | 6.8 | **3.1** |
| dots, millions | 2.7 | 2.7 | 1.04 | 0.66 |
| steps | 24 | 24 | 24 | 15 |
| ripples | | 2.4 | 0.4 | 0.3 |
| the coarse web copied in | | 1.6 | 0.8 | 0.5 |
| its push and flow | | 5.9 | 0.5 | 0.2 |
| the strips laid | | 3.1 | 0.8 | 0.3 |
| the strips' waves | | 5.8 | 2.5 | 1.0 |
| the strips' pull and slowing | | 5.8 | 1.4 | 0.5 |
| memory, MB | | 241 | 141 | 105 |

`stills/maker-faster.png`: lane C's upper left, "only what is seen" upper right, 15 steps lower left, 15 steps and gap 0.0028 lower right. The rope and the net stand; single small threads in the hollows lie elsewhere with fewer steps.

### What was saved, and how
- **Only what is seen.** A cloth is kept in blocks of 32 x 32 dots, and the coarse web tells beforehand where each ends. 6 in 10 dots end outside the picture and are not gathered.
- **The coarse web is far smoother than the cloth:** read at every fourth dot and drawn straight between.
- **Strips lie over one another by a quarter,** not wholly; the squares of their shares still sum to one.
- **Both ways of the pull out of one transform back;** meshes chosen so that little is wasted on rounding up to a power of two.

---
# Way A, over and under
From 07:44 lane C's cloths are the way (`FEEDBACK.md`). Below: what way A came to. Its pieces stay ready.

## Way A: what isn't right
1. Depth 3: the rope has threads now, but between them still a broad even body.
2. Grain in some hollows near a rope (depth 3 below it, depth 4 round the knot).
3. A rope far thicker than any in the originals stays half a wash; depth 5 was never good (a place inside a rope).
4. The exposure goes by depth and is set by hand.
5. No film was made.

## What was found
- **The suspicion is right.** My first test said "half": it was made on a narrow rope. Lane B's, on a broad one, is the good one.
- **Light by the square of the thickness, near before far:** true for a gas, and it brings the threads out where they lie one behind another (`over.cjs`). Galaxies are not dimmed: the web's gas takes its own line of light and hardly any starlight.
- **In a thick rope that isn't enough:** many cloths fill the same ROOM there. Letting what lies close together fall together, on a mesh about a cell wide that stands still in space (`settle`, `hills`, `pulled` in `over.c`), made the threads. Lane B found the same by its own way.
- **Refuted:** a coarser net where the cloth is pressed together. It brought fewer threads, not more.
- **In a rope all three ways of a piece of cloth run along it:** whoever cuts it by each way's length lays length cubed parts where one length is covered. Cutting by what it covers (`fills`) made the later rounds of the pull some three to four times faster.

## Numbers (`woven.cjs`; `stills/3-and-4.png`, `stills/sides-3.png`, `stills/sides-4.png`)
| | threads on a cut | in ten cells | width | gaps | followed | over 0.9 in 100 |
|---|---|---|---|---|---|---|
| original 3 | 3.8 | 0.93 | 4.13 | 0.62 | 39 | 0.14 |
| A, 3, five sides | 8.4 to 11.2 | 0.88 to 0.98 | 3.0 to 3.9 | 0.51 to 0.55 | 17 to 24 | 0 to 0.05 |
| original 4 | 13.1 | 1.28 | 2.42 | 0.57 | 23 | 2.21 |
| A, 4, five sides | 10.3 to 15.3 | 1.20 to 1.45 | 2.1 to 2.2 | 0.55 to 0.59 | 25 to 36 | 0.34 to 0.72 |

Within a fifth: threads in ten cells, width and gaps, but for depth 3's width from two sides. Not within it: how far a thread is followed at depth 3 (too short), and threads on a whole cut there (its rope is about twice as broad).
Time: 24 to 26 s on four cores to weave a place once, then about 1 s a side on one core, at 384 x 216.
