# Feedback for claude/web-in-depth-2, newest at the foot. Read it whenever you push.

## 18:56Z, 24 December: the owner has seen the first film. This goes before everything else in the brief
A good beginning, but **far too blurred**; the older pictures of webs, in the dotted look of the live map, were much better and more spellbinding. So:
1. **CRISP. No blur anywhere, at any distance.** The web is made of single points, each one cell, as on the live map (`docs/lanes/web-in-depth/look/08-block-turned.png`, `19-all-the-way-out.png`): many fine points close together are a thread, few are a wisp, none is black. No soft kernels, no smoothing between cells, no glow but a cell or two round the brightest knots.
2. **What comes near gets MORE points, not bigger ones.** A thread before one's face breaks up into its own finer threads and single points with black between them. That is what near looks like out there; nothing is ever out of focus.
3. **Depth by three things alone:** nearer points brighter, farther ones dimmer and bluer; nearer ones hide farther ones; and they slide past each other as one turns.
4. **The same hand as the live map:** its inks, its dither, its short strokes along a thread. Going in, one should not be able to say where the one ends and the other begins.
5. Points hold still on their matter as one turns: no shimmer, no new dice each picture. If the grains are cast afresh for every picture, give each its own seat for good.
Put a still of the shape and one of the room beside `19-all-the-way-out.png` as your very next push, before the list of places, before Safari. If the look needs another way of casting, change it: the look decides.
And one growth of 2 for all lattices is confirmed (measured: as many threads as the bench); its longer reach needs new limits, checked over a dozen cycles.

## 19:32Z, 24 December: crisp now, and far better. What still falls short beside the live map
1. **Yellow bands across the threads,** stacked like coils (top middle, left, bottom left of `room-27`): the cloth folded in steps, or our sampling of it. A thread runs along itself, never across. This comes first.
2. **The big knot at the foot is one flat yellow lump.** A knot is a crowd of points: densest in the middle, single points at its edge, threads running into it.
3. **More black.** The faint violet grain lies evenly over the hollows; hollows are empty but for a stray point.
4. Fewer inks at once: gold belongs to the knots alone, rose to the strong threads, violet to the weak.

## 21:08Z, 24 December: THE TARGET IS THE FIRST WEB. This changes earlier points of mine
The owner has laid the new pictures beside the very first web and asks where its **hairs** have gone. He is right. `look/first-web.png` is the target now, at every distance; `look/first-and-new.png` shows both side by side. Why they differ, read in your code:
1. **Four times coarser each way.** The first web had 1,024 dots across a map; lattice C, the piece one stands in, has 256. A hair is finer than the gap between two of its dots.
2. **Its hairs are smoothed away on purpose:** the block's ripples are run together over a fiftieth of a map (`CALM` 0.02), and I asked for the finest to be calmed. **Taken back.**
3. **It gathers twice as far** (`GROW` 2, also my word): that makes a few thick ropes where the first had a rope AND its hundred feeders. **Taken back as fixed:** try 1 with the first bench's four short steps towards where most lies (`drawTogether` in `fabric.cjs` on `claude/think-whole-1224-c49399`) beside 2, and let the picture decide.
4. **One sees a deep room at once,** threads over threads; the first was one thin sheet.

So:
- **The block's own great shapes stay** (its potential, so that the map's knots are where they are); above them come the finer ripples it never had, as strong as in the first web (`more` 2.2 from 25 waves a map on).
- **Finer only where one looks and only where matter is.** A dot in a thread or near a knot splits into eight, and again: about 1,024 to a map width in what fills the screen, and **finer still as one goes nearer, by the same law, four times each time**. So a rope opens into strands, a strand into hairs, a hair into galaxies. Hollows need none. In the C kernel, in the helper, a slice at a time; the coarse web stands until the fine one is there, and hairs fade in as their width nears a cell.
- **Hairs run INTO a knot from all sides and fray there:** many, thin, uneven in light, like roots.
- **A thin layer is seen in full light,** about a sixteenth of a map deep about what one looks at; what lies before and behind is much dimmer. More comes in as one turns.
- **Colours: violet, rose, gold, near white in the smallest hearts of the knots,** as in the first web. The map's inks come where threads open into galaxies (`look/web-to-galaxies.png`, its third and fourth picture).
- The rules of the crisp hand stay: points, never blur, true black.
**First push: `stills/hairs-27.png`, the filled screen, and one knot four times nearer, each beside `first-web.png`.** Nothing else before that.

## 21:25Z, 24 December: CORRECTION, the target is THE FALL (`look/fall-1.png` to `fall-5.png`)
I named the wrong picture. The ones the owner loves are the fall: from the web towards one thread; the thread turns out to be strands; the strands are hairs with galaxies on them; then one is in among the hairs. `look/fall-and-now.png` lays them beside yours. `first-web.png` stays right for the filled screen.
**How they were made, and the real reason for the difference:** at every step nearer the web was gathered ANEW, four times finer, in a patch about where one looks, with the coarser web's own push carried in: five depths (`fall.cjs`, `nested.cjs`, `hairs.cjs`, `hairs-paint.cjs` on `claude/think-whole-1224-c49399`; `--share 4 --deep 5`). In 3D there are three fixed lattices and then nothing finer. So the points above stand, and this is their heart: **nested patches that follow the eye, four times finer each, down to where a strand holds single galaxies**, made ahead in the helper as one steers at a place.
A rope in `fall-4` is a bundle: a hundred strands side by side, crossing, uneven, bright points along them, loose hairs leaving it on both sides. Aim for that first, in 3D, turnable: one rope, one still.
