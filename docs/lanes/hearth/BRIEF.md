# J2: HEARTH, a galaxy seen from outside
From `main`. One switch, `HEARTH.on`, **off**. **A film first.** Why a galaxy is as it is: `docs/cosmology.md`, "A galaxy's life".

**The look is decided:** the owner has seen `HEARTH.png` (one galaxy: grown, among its arms, young, old, its arms coming, on edge) and `NINE-WAYS.png` beside this brief and said yes. Match them.

**He sees:** rolling out of a galaxy or in towards one, instead of grey dots a gold heart, black lanes before the light, blue-white arms, a few rose fires where suns are born, thin violet gas between. Rolled on in, it opens into today's view among its suns, without a seam.

## Start from (`docs/lanes/hearth/start/`, bench code: read it, don't ship it)
| File | What |
|---|---|
| `swift.cjs.txt` | **the drawing**: `dress`, the heart's table, `draw`, `sunsOn`; `dressBy` and `tableBy` for any other look |
| `gas.cjs.txt` | **the gas**: it runs into the galaxy's own arms, piles up, bears suns |
| `fast`, `looks`, `light`, `plain`, `who`, `paint`, `load` | what those two lean on. `plain`: the same light with no gas run |
They run as they are on the branch `claude/think-galaxy-1224-955730`: `node Temp/GALAXY/swift.cjs <out>`.
The gas eight times as fast: `Temp/FAST/gasfast.cjs`, `gas.c`, `gas.wasm` on `claude/think-fast-1224-e6a391` (0.76 s a galaxy). It lacks `great` (few great births, many small) as yet: without it the arms look like beads.

## Step 1: HEARTH from outside
**Hour one, before all else:** `draw` and `dress` in a real browser on your own machine (Chromium), beside `drawBody` of `main` in the same run, in turns. Known so far, plain node, 384 x 216: 2.0 ms a picture on a Google computer, 5.2 on the gaming PC (one run). More than `main`'s own body takes, by over 2 ms: stop and say so. The owner's laptop is out of use; the coordinator has the gaming PC time it once you name a commit: leave `node Temp/hearth/laptop.cjs` ready for that, a minute long, old and new in turns.
- **New:** `starfieldplus/hearth.ts` (dress, tables, drawing; pure), `cyclical/hearth-map.ts` (five maps of 256 x 256; pure), a helper for the gas. **Hook:** beside `drawBody` in `draw-behind.ts`; how much of it is there goes by `outside` (the wave).
- **Once a slant** (a fiftieth's change): the dress. **Every picture:** one look into it, one into the heart's table, the page's 4 x 4 pattern in 20 steps, the suns on top.
- **Stays as it is:** every sun one can visit, its place, name, marks and pointer; the oval on the map; the far end's size and tilt; an unlit galaxy's gas; STARFIELDPLUS's own sky. **Of the grains** only the 700 brightest that show from far, dimmed by the gas before them. Today's great clouds fade as HEARTH comes.
- **Kinds:** a giant is its glow and its grains, no gas run. A dwarf comes from `field.ts` until the run can do dwarfs. **Age:** `fate.ts` scales young suns, births and gas, and turns the old suns' ink from cream to apricot to light red.
- **Coarse at once, never a jump:** in the first picture the maps come from `fieldFor` (smooth: same arms, lanes, heart). The gas runs in the helper from when the galaxy is made ahead. When ready, **the maps are mixed place by place over two seconds, not the pictures**, a new dress each tenth. Motion off: when one looks away. Kept with the galaxy after.
- **The hand-over to today's view among the arms:** the disc is a flat sheet, true only from outside. Whole while one looks down at 14 degrees or more and the nearest gas is over half a radius off; gone at 8 degrees or a quarter; evenly between. What HEARTH loses today's body gains, in the dress's ink while both are there. First read the true angles off three galaxies.

**Film (25 s, near-black, today left, HEARTH right, the same rolls):** a spiral from a sun out to the whole and back; a dwarf and a round one, still; a spiral met for the first time, its gas arriving. Four stills, at most 2,400 x 2,500.

**Proof:** `Temp/check-omega-hearth.cjs`, each with a planted fault seen red:
1. Off: every picture as `main`, STARFIELDPLUS among them.
2. Lanes and arms within two dots of `armAngle`, ten spirals. (Fault: arms mirrored.)
3. In and out, three kinds: the light changes by no more than 5 in 100 a roll; every dot comes back. (HEARTH cut off at one roll.)
4. The gas arriving: no dot leaps by more than a tenth between two pictures. (Maps swapped at once.)
5. The same maps on two machines and at every DETAIL. The gas's beginnings still use the browser's `sin`, `exp`, `tanh`: tables first. (One `Math.exp` left in.)
6. In your browser, whole and rolling: no picture over 16.7 ms that isn't on `main` too.

**Known faults of the bench, don't copy:** in two of five spirals the births hardly lie at the suns one can visit (light them where a listed sun is young, let the run fill the rest) · the young one's clouds have edges like cut foam · it was judged on one galaxy most of all (cycle 456, place 5974): look at ten. Seen on edge it has no fast way yet: under 8 degrees from outside keep today's body, and say how that looks.

## Step 2: nine ways to see it (after the film's yes; own push)
Each is another dress over the same maps: 1 to 3 ms a picture, 10 to 80 ms once.
- **The four of the V key, same names, same meaning** (`seeing/`): NATURAL is HEARTH. GASES: gold hydrogen at births, teal oxygen where the light is hard, red sulphur at the edges. HEAT: through the dust to the old suns, warm dust glows. WEIGHT: contour lines, as today.
- **Five new ones, the key I,** round and round; V goes back. WHAT IS LEFT: blue where gas and young suns are, red where it is spent. WHAT IS HAPPENING: one fire from ember to white: births, gas running into gas. THE GOO: a soft grey round cloud far wider than the picture, the light only a ghost. WHAT IS SEALED: nearly black, the great hole and the eleven others as black discs with a thin rim (**the rim shows weight, not size: say so**); keep it the quietest. HOW HOT: cold gas blue, births gold and white, a thin wide red glow.
- The name in large words for two seconds, one at a time. Where one has nothing to show, it says so.

## Step 3: the map (own push)
The chart is worked out for every galaxy already (`skeleton.ts`, `chart.ts`, `CHART.on` is off). Bench: `Temp/GALAXY/chart.cjs`.
- **Built in, always:** the great suns stand out a little; a thin dotted thread in the dark lane (from seat to seat along the arm, `armAngle` + 0.075, never straight across); the uncharted part in shadow; a name only at the pointer.
- **By the key C, over any way of seeing:** the light steps back; names, rings, roads, the uncharted part hatched with its reason, a scale bar. **No net of small lanes** but near the pointer. Names keep off one another and off the heart. The built-in thread rests meanwhile.

## Not in this lane
Among the arms, clouds one can enter, a galaxy's life as one run, meetings, the way to the great hole.
