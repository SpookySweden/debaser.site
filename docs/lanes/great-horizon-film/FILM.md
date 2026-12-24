# THE DARK FROM ONE SIDE: the film

**In one line.** On the map it works: a long, nearly straight dark comes in from one side and takes everything, and it does not look like a hole grown large. From inside a galaxy it is all there, but too faint for anyone to notice.

LEFT is what is live. RIGHT is this branch. On both sides, for the film only, the whole map goes on to every edge in one light, as the note of 08:36Z asks (no dotted line, no dimmed strips). The refused oval is out of this branch.

| Clip | What | Look at |
|---|---|---|
| `clip1-whole-420.mp4` | the whole map, universe 420, CYCLE 10 at its real pace, 34:00 to 56:30 | 43:00 to 49:00 |
| `clip2-resting-460.mp4` | the resting map, nothing touched, universe 460, the same stretch | the same |
| `clip3-whole-420-cycle-60.mp4` | clip 1 at CYCLE 60, 40:00 to 51:00, four times as fast | |
| `clip4-inside-along-the-way.mp4` | inside a spiral, looking the way the dark comes from, 34:00 to 51:12 | the marked sheet beside it |
| `clip5-inside-turned.mp4` | the same galaxy, turned 60 degrees | the marked sheet beside it |

`stills/SCALE.png` is the sheet of the four widths. `stills/420-inside-far-galaxies-marked.png` and `...turned-60-...` are clips 4 and 5 with a square round every far galaxy: without them you cannot tell those from the stars.

## What isn't right, or is weak
1. **Inside a galaxy nobody would see it.** Near a star every far galaxy is one faint dot among the galaxy's own stars, which outnumber them. Looking towards the dark, 56 far galaxies become 24 (42:00), 3 (45:00) and none (48:00); LEFT still has 26 then. With the squares it is plain; without them it is not.
2. **A big hole can lie across the top edge of the map**, and then a piece of it stands at the foot too. That is so on both sides, and the lane `no-bars-2` is mending it.
3. **The far side empties from about 38:00, four minutes before any dark is seen.** Its soft, thinning end reaches farther in than the slide alone: at 39:00 the slide is 1 in 100 of the width, but the thin part begins about 8 in 100 in.
4. **The slide itself is slow for a long time:** 4 cells by 38:00, 10 by 40:00, of 478.

## What the brief asks
- **Which side?** The LEFT in both 420 and 460, a little from below (6 and 4 degrees).
- **When can the slide be seen without looking for it, at CYCLE 10?** From about 40:00, by my reading of the stills and the numbers. I can't watch a film as you do. The thinning far side shows earlier, about 39:00.
- **Does the edge read as a ruled line?** No, at no minute. It is straight as a whole and ragged close up: it reaches out to each hole ahead. From 44:00 to 48:00 it reads best as one long front. Row by row it lies within 5 to 16 in 100 of the width (420).
- **Can the two darks be told apart?** Yes, from 43:00. The near side has red, dimmed, drawn-out galaxies before it. The far side just thins out in dots of full light. After about 49:00 so little is left that it hardly matters.
- **The emptied far side: "it has moved on" or "the map is broken"?** "Moved on", since I made its end wider and wavy. With a narrow end, as I had it first, it looked cut off with a ruler.
- **Does anything pop?** On the map each galaxy leaves as one dot at the window's edge. I saw nothing larger go at once. In the sky inside, each fades over a degree and a half.
- **How many leave on the near side before the dark reaches them?** 497 of 18,050 in 420, and 420 in 460. Of those, 145 and 153 had not begun to dim.
- **The patch in the sky: an empty place or a drawn disc?** An empty place. It has no outline. See weakness 1.
- **The warmer side in the long middle?** Nobody could see it: at 25:00, 67 dots change, by at most 6 steps in 255.
- **The three values of `GREAT.reach` at 44:00** (`stills/*reach-*`): 0 is the smoothest front, and a hole can stand alone behind it. 1 breaks the front up. 0.5 looks best to me.

## The numbers against the brief's table (420)
| | 45:00 | 47:00 | 49:00 | the end |
|---|---|---|---|---|
| the edge, in 100 of the way across | 15 | 32 | 57 | 70 |
| the brief | 15 | 30 | 50 | 70 |

The edge first stands on the map at about 42:00. The rest is in `COUNTS.md`.

## What I decided
- **The fade.** The brief's one fade for all edges fell with the oval. What is left of point A8 is the far side's soft end (`FAR_END` in `sim.ts`).
- **The slide is done by moving the camera**, in whole cells, not by moving the finished picture. So it holds at every zoom, and a click or the hover still finds the right galaxy. The map still goes round at the top and foot, and if you drag it.
- **The window filmed is 2 to 1**, as yours is, so the map fits with nothing repeated in strips.
- **No numbers of `GREAT` were changed.**
- **A meeting of two galaxies that begins before 36:00** is judged by `main`'s dates, or pictures before 36:00 would differ. For the same reason a galaxy already falling into a hole at 36:00 still falls.
- **The galaxy you are in stays to 51:00.** The brief says `main` does this already. It doesn't: there the edge ends your galaxy and puts you out. So in clips 4 and 5 LEFT goes dark at about 49:54 and RIGHT stays.
- **Clip 5 is turned 60 degrees, not 90.** The view is 84 degrees wide, so at 90 the patch would be just off the picture.
- **"A step redder" is my own measure** for the sky inside: 8 in 100 of the way to deep red.
- **Clips 4 and 5 are drawn by the engine without a browser**, as the others are, so the galaxy's great clouds, which a browser draws on a second thread, may be missing.

## To time (I can't judge speed)
The whole map (W) at 46:00, universe 420; and inside the spiral at 46:00 (dot 474, sun 64).

## Proof
All on the merged code (`main` at 3fc94a8ef).
- `Temp/check-omega-great-horizon.cjs`, run in five parts (`--part map`, `faults`, `faults-2`, `faults-3`, `same`): every claim holds, and each of the seven faults planted on purpose is seen. The brief's "fade by the place now only" is gone with the oval; a ruled far end stands in for it. The seventh is a slip of my own that it caught: the warmer side was never drawn.
- **Switch off:** every picture tried is `main`'s, cell for cell, in 420 and 460, the whole map and the resting one. `same-sky.cjs` against `main`: 1,604 pictures in 27 scenes the same, STARFIELDPLUS's two among them.
- **Switch on:** before 36:00 and from 51:00 to the end of the opening every map picture tried is `main`'s (13 moments, both universes, both views). `same-sky` is the same here too, but its scenes stand in hours before today's law begins, so that says only that older hours are untouched.
- **The slide adds nothing:** no cell of a galaxy or a hole that the unmoved map hasn't, give or take two cells for the dither. The faint specks behind the web are bent anew as the holes pass over them: up to 3 in 100 of the lit cells.
- Ten older checks (the drawing in, the black ending, WHOLE, the night sky, the way out and others) are green with the switch off. I did not run them with it on: they hold today's law.
- `npm run verify` passes.

**Not checked:** the site in a real browser, and speed. The five clips were filmed just before the last merge of `main`; the map's stills were drawn after it.

## If you choose it
`GREAT.on` in `cyclical/drawing-in.ts` is the one switch, true on this branch only. The older checks of the drawing in know only today's law, so they would need this one's numbers.
