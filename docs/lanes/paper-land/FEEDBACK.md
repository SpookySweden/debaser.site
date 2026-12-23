# FEEDBACK for PAPER LAND (coordinator, 2026-12-23 03:14Z)

**Luke has seen two more styles as ideas for this one and says: "i like long shadows, keep working on strata im not sure about it yet."**
1. **Long shadows are a yes: after the base they come before everything else.** Each sheet throws its own outline on the sheets below, from the sun that is really there: by its height and direction at that hour, short at noon, long at morning and evening, reaching over several sheets when it is low. Fixed to the ground, soft-ended at most a cell or two, one clear cool tone (not black), and gone where the sun is down. The bench has a drawing of it: `longLight` in `terrain/ground-looks.ts` on the `claude/ground-styles*` branch, for the look; its light there is lowered by hand, yours is the true one. A world has most hours with a high sun: make the sheets' own steps tall enough to throw something at noon too.
   Steady: a shadow's edge moves with the sun, never with the camera, and doesn't crawl or flicker as sheets split.
2. **Strata (every sheet its own colour) is NOT decided. Don't build it in.** Only leave room: a sheet knows its number and its age, so that a colour by either can be tried later.
3. The first film: include one world at evening.

# 03:20Z: when the sun is down (Luke, of another film: "i think i still see some strong shadows after the sun is set tho, if those exist they should come from moonlight")
A sheet's shadow is as strong as the light it blocks: faint and long as the sun sinks into the haze, gone with its disc. Then dusk, soft light from the whole sky, nothing cast. Then a moon if one is up, by its phase and height, cool and dim, with shadows of its own; else starlight, nearly flat. `claude/second-suns-4` works out these lights; take them as a short list (direction, colour, strength), and until it is there, use the sun alone and no shadow at all once it has set.

# 03:28Z, on the first film (6836c757), which is with Luke now: a real, calm, map-like ground in the engine in twenty minutes. Splendid. What the bench's still has and the film hasn't, most missed first:
1. **Height.** On the bench the relief is 1.5 times the site's own and a sheet is a step with a wall you can see; in the film the edges are thin pale and dark lines on a nearly flat land, so it reads as a drawing OF a map and not as a land of sheets. Near the ground a sheet's wall should be several cells tall. Taller steps at the same number of sheets, and walls lit or dark by the sun.
2. **The mountains** at the lake have lost their peaks and lie as low domes of close white lines. They are what the eye goes to: thinner sheets there, sheer sides, a summit.
3. **White on white:** the pale upland is a tangle of pale lines on a pale ground. There the edge has to be dark, not light, or fewer.
4. **Lakes** have straight, cut-out corners in places (the bench had them too): their shore is the edge of a sheet and should wander like one.
5. In orbit it is very good already. Keep it.
Your long shadows (cf44e38a) come on top of that; film again when 1 to 3 stand, same path, **PAPER LAND FILM 2** in the subject.

# 03:41Z, LUKE has watched the first film: "i can see a lot of visual artificts in the paper video, its definetyl far more readable than what is currently live, but lacking some substance and those visual artifacts detract from the gains of readability"
**So the artifacts come first now, before any new idea.** Looked at picture by picture (times in the film):
1. **The far land breaks into dashes and specks** (sand at 13 s, the green world's uplands at 4 s): sheets thinner than a cell each light one now and then. This is the worst.
2. **On the white mountains (2.6 to 4.2 s) fine grey and white lines run through each other like a moire** and are other lines in the next picture.
3. **Soft smudges of light with no dots,** a blurred glow on the same mountains (3.0 s): nothing else in the picture is blurred.
4. **Crumbs along every shore and edge:** ticks, single cells, a red or brown cell here and there where two kinds of ground meet, edges with a pale and a dark line side by side.
5. **Lines that end in the middle of nowhere** (the pale ones on the sand): an edge goes all the way round or meets another; it doesn't stop.
6. **Square lakes and a river that turns at right angles** (4.2 s, foreground).
**One law cures 1, 2, 4 and most of 5: nothing is drawn that isn't at least two cells wide and as long as a hand can point at.** The step between sheets is chosen by how large it is ON THE SCREEN at that place, not once for the whole view: near, a sheet's wall is several cells tall; toward the horizon the sheets are fewer and taller, joining two by two along a line that doesn't move over the land as you go; the last of them before the horizon are three or four broad silhouettes, each paler than the one before. On a steep mountain the same: broad facets with one lit and one dark side, few edges. A speck or a tick smaller than that is left out, and its cell takes the sheet it lies in.
A measure for it, seen red on this film's code: in one picture, the share of lit or dark cells of an edge that belong to a piece of fewer than six cells; lines that end free; cells that are neither a sheet's tone, its edge's nor its shadow's. And picture to picture: an edge cell that comes and goes within three pictures.
**Then the substance** (he says it lacks some): height you can feel, walls, the long shadows, and what lies on a sheet. In that order.
FILM 2 only when 1 to 6 are gone: no need to hurry it out with them in. Look at it yourself at full size, still by still.
(The blocks in the sky are the film's own packing, not yours: use a better quality, `-crf 16`, even if the film is shorter.)

# 03:45Z, what the bench has that the film lacks, in its own numbers (the substance; after the artifacts)
The bench's newest PAPER LAND has walls, real peaks and shadows. (The picture itself can't be pushed; here is how it is made.)
- **Relief 1.5 times** the site's own. One sheet for every **0.075** of height, the sheet's top flat, and the step up taken within **3% of a sheet**: so it is a wall and not a slope.
- **A wall is known by how steep the stepped ground is, not by a line drawn on it.** Lit wall: its sheet's tone 62% of the way to white. Dark wall: the same tone times 0.62. So near the ground the wall is as tall as it really is, and no line has to be drawn.
- **The rim** (half way to white) only where there is no wall to see: a sheet's edge under two cells wide.
- **Tones by height:** low sheets dark and full of colour, high ones pale (up to 46% white at the eleventh), every second sheet 6% darker.
- **The height is read smoother the farther it is**: over 2.2 cells of ground near, over 4.2 far. That keeps its shores and walls from crumbling. Yours can go farther than that: see the law of 03:41Z.
- **Shadow:** the same tone, cooler, times 0.6. It lies on the sheet below, from the light alone.
- **The sea is sheets too**, one for each 0.09 of depth, four of them, each darker.
- The mountain at the lake is a peak of two clean sides, one lit, one dark, with its sheets as fine steps in them.
The bench has faults you must not copy: dashes near its horizon, ticks along its walls, thin rings crowding together in orbit. Your orbit is the calmer one: keep yours.

# 03:55Z, LUKE on mounds: "the planets and their terrain needs to be pretty intricate, so trees like that dont suit, i want a way of terrain gen that accounts for natural structures and biology and ecosytems"
No round heaps, no clumps that look like bushes. A separate piece works out what lies on the land and why. Yours is the paper: clean sheets, walls, shadows. Leave one clear place in the code where another map (what covers the ground here, and how much) can give a sheet its tone and an edge, and say in REPORT.md where it is.

# 05:17Z, what the bench has learned since, in case it saves you a round
- Sheets are thinned by what the screen can hold: edges at least three cells apart, a wall at least two cells tall. The slope that decides this is read BROAD, over a wide piece of ground: read cell by cell, neighbours decide differently and edges break into crumbs.
- Slanting faces only where the land is high AND steep (the great peaks). On every steep slope they turn hills into slabs and the paper is gone.
- Water is not read broad, or a stream becomes an estuary.
- Light at dusk changes evenly, not in steps: steps laid straight bands over the land.
- Shadow colour by the hour: at noon the sheet's own tone, darker; late, bluer; just before sunset violet, and what the sun still reaches turns warm.

# 05:20Z, LUKE has picked: **STRATA C** ("C"), colour only where the land is really cut
Its numbers and those of the walls, the shadows and the thinning are in docs/lanes/paper-land/NUMBERS.md, with the branch to read the code from.
In short: where the BROAD slope is over 9, a wall takes its bed's colour (from the world's own rock, sand and iron, by the sheet's number and the world's seed); two beds to a wall over 12 cells tall; a lit wall is whitened 30% and not 56%, or the colour is lost. Everything else stays plain paper.
Order unchanged: the artifacts, then walls and shadows, then C. FILM 2 with all three, clean.

# 05:21Z, on film 3 and the stills of 04:46Z (not shown to Luke: one thing first)
Better: the horizon is calm, the speckle has gone, orbit is fine, shadows lie where they should. Good work on a hard one.
**What still keeps it a drawing of a map: the walls are painted, not standing.** still-2: the green hillside is a smooth slope with dark lines on it, the shore is an outline, the peaks are plain cones. On the bench the HEIGHT ITSELF steps, before anything is drawn (`sheetShape`): the ray or the sample meets a flat top or a sheer wall, so a wall hides what is behind it, has its own face to the light, and the skyline is cut in steps. Then no line has to be drawn at all.
So: near the ground (where a step is three cells or more on the screen) let the stepped height be what is stood on, seen and shaded; farther off, where a step is under two cells, your painted edges take over, and the two meet where a wall is about two cells tall. The shadow falls from the stepped height too.
- An outline round water and land in dark blue: goes. A shore is a wall half a sheet tall, lit or not.
- Peaks: high and steep land shows two clean faces, one lit, one dark, with fine level steps in them.
- The lake is one flat light tone, brighter than everything: darker, and in two or three sheets of depth.
- White uplands: lines cross each other there (left, middle).
If the stepped height can't be paid for in the engine as it is, say what it would cost and where, in REPORT.md, before building round it.
STRATA C after that: NUMBERS.md.
