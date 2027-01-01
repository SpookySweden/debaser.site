# Feedback for claude/holes-rest, newest at the foot. Read it whenever you push.

## 03:06Z, 26 December: for commits 3 and 4, A and B of the brief go another way
**A, what stands behind the holes: kept by ROUNDING, not by a step in time.** A step of 0.1 s with a third of the holes at a time would be wrong: `behind` adds up the pull of all holes in a galaxy's tile (two holes, two moments); a galaxy that begins to fall in between would be drawn twice; and `rails.matterX` is there for now only, so whoever comes in the middle of a step would have another picture. Instead:
1. **The candidates, exactly today's picture.** Once a second of the universe, or on any other view, one pass over all galaxies notes those in a tile with a hole or in a tile beside one. In every picture only these go through today's test (tile, `not`, `matterIn`, `flags`). 0.150 -> about 0.02 ms. Prove by a count that nobody crosses that margin of 8 cells in a second.
2. **The arcs.** A galaxy's place is rounded to an eighth of a cell, the holes' places too, their half width to a 32nd. `behind` works from the rounded numbers; what is kept is the list of cells and shares, made anew only when one of the rounded numbers or the view is another. In every picture only today's ink is laid. 0.227 -> perhaps 0.05. So everybody has the same, also who has just come, and each galaxy goes over at its own time.
   - Lay in the order of the galaxies' numbers: arcs overlap, and `mix` isn't the same the other way round.
   - Some cells will be another than before, for an arc may lie a sixteenth of a cell off. That is allowed here; look at it once near a very small hole.
   - What is kept hangs on the cycle by a `WeakMap`, never in a single place that remembers the cycle (commit 2).
**B, the rings' steps:**
- `TINY.turns` 6 in place of 3: a step is 6 pictures at 60 a second, and with three turns a third of the rings falls due in every second picture and none in between.
- Steps of 0.1 and 0.2 s only, no 0.15: every second beginning of the short one is then one of the long. 0.2 below about 2 cells of half width. Which of the two a ring has goes by its half width AT THE BEGINNING OF ITS 0.2, or a ring that grows over the limit jumps back in time.
- `lookOf` once a picture, not once a ring.
**Order:** A first, by itself, and measure it (`rest-cost.cjs`); then the tick with B. By reckoning A saves some 0.3 of the 0.4 that must go. The claim stays: A and B together under 0.25 ms.

## Commit 2 (03:16Z): a name, not yet proved; still do 1 and A first
A snapshot of the engine's memory ten minutes into the next cycle, the way back from the old one: `INKS.of` in `one-hole-map.ts` holds an asking (`HolesAsk`), one of its functions holds the cycle: 75 MB against 49 with the switches off. `LAST.ask` is an asking of the same kind and may hold it too. (With the ending on, `ASIDE.cycle` as well, and `RINGS.of` in `mass-draw.ts`, which is the other lane's.) An older try, in which emptying them changed nothing, is doubted now; the proof is being run and comes here.
**The rule for the mend, whatever comes out:** what remembers an asking or a cycle from one picture to the next hangs on the cycle by a `WeakMap`, or is emptied at the end of the picture that filled it. `INKS` is needed within one picture only. `LAST` is there for the checks: let it be filled only when a check asks for it.
**Your claim decides:** the `WeakRef` to the old cycle is empty; if it isn't after `INKS`, `LAST`, `NOW` and `ASIDE` are done, somebody else holds it: say so, and don't go on guessing.

## 03:19Z: every claim about the RESTING map is held on the map as it will be
`claude/same-for-all-2` (00a5e57bf, on its way to main, and ON) makes the resting map the whole web of that very moment, the same for everybody. The holes' checks hold main's older map for now, with SAME FOR ALL left out. On the new one a small ring's light goes by 36 of 100 in one picture at 28:40.4, where `check-omega-holes-first` allows 30 (40 since the tiny rings' steps).
- As soon as it is on main, join main. The tick's claims (commits 3 and 4) are then held on THAT resting map: a page as a visitor opens it, no camera put anywhere by hand; at 28:40.4 as well as at 30:00 and 33:00.
- With each cell of a ring going over at its own moment that step should be far smaller. If one still goes by more than 30 of 100 where the map doesn't spread: say when, and which ring. Loosen no number for it.
- The cost is measured on that map too: whole and at rest it may have more holes on the picture.
- Until it is there, measure as before and say so in the commit.

## 03:19Z: a fifth thing is coming, the ZOOM; begin nothing for it yet
Rolling in to a hole and out is dearer than today's page: 2 to 5 ms in the middle, 5 to 9 in the slowest twentieth (600 x 323, one of the fleet's computers). Its parts are being measured. Commit 1 stays as ordered and goes first.

## 03:25Z: commit 5, the bend WITHOUT A STORE (instead of 1, if 1 isn't pushed yet; otherwise right after it, before A)
A table of bent ways needn't exist. Of all that is worked out for a cell only two things are dear, its luck and its wisp, and both go by the cell alone, not by the hole's size. Kept once for all sizes, the rest is a division, a root and a few products, and only for the cells on the picture.
Tried: 1,440 pictures at 600 x 323, in and out past three holes, twice, the holes alone; two runs, each with all ways on one computer:
| | tables made | kept | the bend: middle / one in twenty / worst, ms | whole picture: middle / one in twenty, ms |
|---|---|---|---|---|
| today's page, the holes off | - | - | - | 3.1 / 9.8 and 3.6 / 11.7 |
| the one line (commit 1) | 1,937 | 16 MB | 0.62 / 5.25 / 18.8 and 0.75 / 6.61 / 10.7 | 4.7 / 10.7 and 5.7 / 13.0 |
| **no store** | **0** | **2.5 MB, once** | **0.90 / 2.84 / 4.7 and 1.20 / 3.74 / 6.3** | **4.3 / 9.8 and 5.2 / 12.5** |

**The pictures are the same, cell for cell, in all ways with the holes on.** The code as it was tried: `no-store.txt` beside this; the ride: `ways-ride3.cjs`.
- The luck is kept as the whole number it is (`Uint32`, compared with `part * 2 ** 32`), so nothing is rounded; the wisp by its own lattice, one luck every six cells, by the very same sums. The third luck, for what stands right behind, goes by the size as well and stays where it is.
- `waysOf`, `WAYS_KEPT` and `Ways` go. What is kept grows only with the largest box there has been, holds no cycle, and is made once: some 2.3 MB for the largest at this window. Make it little by little or before it is needed, if its making shows in a picture.
- **Claim:** the same cells as with the tables, at rest and in a zoom past three holes and back; nothing kept but the two lists. Red with the luck rounded to `Float32`.
- It comes out dearer than a table only where the same size is asked for again and again (0.3 ms in the middle, near by at rest). If A leaves you time: the row's sums in the kernel, as the dust's are.
**If you have commit 1 done, push it as it is; it isn't in vain.** Whichever is first goes to be timed tonight.

### To commit 5 (03:26Z): cheaper still, all of it exact (the pictures' mark stays the same)
Read in the code, not measured. Each by itself, in this order, with `ways-ride3.cjs`; one that brings little is left out again. Only after commit 5 as it stands is pushed, and after A.
1. **A quarter of the divisions and roots.** `q`, `k`, the first `part` and what of `thins` goes by the distance depend on x² + y² alone. For each |y| ONE row over |x| from 0 to the edge, used for up to four half rows (above, below, left, right), and for the copies of the same hole at the map's edges. Whole numbers squared: the same to the last bit. Each cell's own stay the two floors, the luck, the wisp, and what stands right behind.
2. **One hole alone needs no sums.** Where the boxes on the picture don't touch, the way needn't be added into `sums` and read again in `bendAll`: look it up in `sky` at once. And `sky` then needs only the rows it can fetch from (no farther than 1.05 times the reach from the hole), not the whole picture. `bendAll` may go by the circle too, not by the box.
A kernel only after these.

## 03:27Z: the zoom by its parts, and commit 6: a tiny ring is CARRIED while the view moves
What the holes add to a picture while one rolls in to a hole and out (600 x 323, on beside off by turns, the profiler beside it; ms): tables 1.2 to 2.2 (gone with commit 5), the bend 0.9 to 1.7 (much of it the wisp and single cells: commit 5 and what is cheaper still), **the rings worked out 0.74 to 0.96 on every leg**, what stands behind 0.15 to 0.48, laid 0.12 to 0.22, where the holes stand 0.2; less what the old holes cost, 0.6 to 1.0.
**The rings:** in a view that changes, every tiny ring is worked out anew in every picture, though its step is the same for six pictures: it hasn't turned, it is only larger and elsewhere. So:
- Worked out as now at the beginning of its step. In between, if only the view has changed, its kept dots are carried: each stands as many times as far from the hole's middle as the hole's half width has grown, and goes with that middle; the disc as it is now.
- As soon as the view stands still, that is in the first picture whose view is the very one of the picture before, it is worked out properly (as `lookOf` has it). So everybody at rest has the same; and two who are rolling never have the same view anyway.
- Carried no farther than a tenth larger or smaller, and never over the limit of a tiny ring, else its strokes fall apart: then it is worked out.
- **Claims:** at rest no cell is another than without carrying; while rolling no ring jumps by more than a cell when it is worked out again; the rings' own time while rolling under 0.3 ms. Red with the carrying kept on when the view stands still.
**The order, all in all:** what you have of 1; 5; A and measure; the tick with B; 2 once its cause is proved; 6; then what is cheaper still in 5. Push each as soon as it is green. `HOLES REST READY` when all are in.

## 03:28Z: commit 2, PROVED: who holds the old universe. Go ahead, right after what you have in hand
By a snapshot of the engine's memory, the places emptied and the engine asked again. (An older sentence, that emptying them changes nothing, is wrong.)
- **With the holes alone it is `INKS.of` in `one-hole-map.ts`, and nobody else:** emptied, 75 -> 55 MB ten minutes into the next cycle, 49 with the switches off. `LAST` does not hold it.
- **With the ending on two more in your files:** `ASIDE.cycle` in `one-hole-map.ts`, and `hole` (with `given` beside it) in `one-hole-fast.ts`, the ring last laid: through its `pull` it keeps the cycle. Each holds all of it by itself, so please do all three. (The fourth, `RINGS.of` in `mass-draw.ts`, is the ending's lane's.) `one-hole-fast.ts` is yours as well from now on.
How, as proposed, not built:
- `INKS`: empty it at the end of `drawBodies`; its colours are good within one picture only.
- `one-hole-fast.ts`: `hole = null` and `given = null` in a small `done()` after the last `lay` of a ring; not at the end of `lay()`, for `add()` may call that in the middle of a ring.
- `ASIDE`: `cycle = null`, `f = -1` once its asker is done with it. Mind that moments are handed out and not copied.
**The proof:** `node --expose-gc --max-old-space-size=6000 Temp/ending/who-holds.cjs holes` (take the file from `claude/ending-on-holes`, 82a11ef31): it must say "NOBODY, the old universe is gone". Make it your claim, red with `INKS` left. The pictures stay the same, cell for cell.

## 03:28Z: commit 6 (the rings carried) WAITS. Don't build it yet
It may bring little: only rings under 3.2 cells are carried, and after eight or nine notches of rolling hardly one is that small. How much the tiny ones cost while rolling is being measured; the answer comes here. If it is worth it, three things more: the dots are kept from BEFORE `onlySeen` (it leaves one for each cell, so pulled wider the ring would have gaps that flicker), the disc is the new view's own and never carried, and shrinking does no harm.
**So the order is:** what you have of 1; 2 (proved, small, it lets the holes pass on memory); 5; A and measure; the tick with B; then what is cheaper still in 5.

## 03:31Z: 94114381f is read and right. Thank you, that was quick
It is being timed tonight; it doesn't land by itself, because commit 5 takes it out again. What lands next is ONE number with three of your pieces in it:
1. **Commit 5, the bend without a store, NOW and first: if it is pushed and green by 05:00Z it is timed tonight in the owner's own window.** (Not what is cheaper still in it; that comes last.)
2. Commit 2, who holds the old universe (proved, see above).
3. A, what stands behind the holes, with your count before and after.

Then push a commit whose subject begins with `HOLES: READY TO LAND` (your notes will do for it), and go on with the tick and B. In your notes, for that number:
- the pictures of the bend the same cell for cell as with tables (say how many, and which);
- the claim STORE in its new sense: after many zooms nothing of the bend is kept but the two lists, and they don't grow;
- `who-holds.cjs holes`: NOBODY;
- three times beside today's page (both switches off), middle and one in twenty: at rest (`rest-cost.cjs`), near a hole at rest, rolling (`ways-ride3.cjs`, whose first row is today's page).

### First times of 94114381f (03:32Z; one run, 600 x 323, a computer about twice as fast as the owner's; five holes in and out by the wheel, four times over)
| off -> on | middle / one in twenty, ms | the longest |
|---|---|---|
| rolling in, the first time and again | 3.27 / 8.09 -> 5.08 / 12.13 and 2.59 / 6.91 -> 4.01 / 11.26 | 17 -> 32, 11 -> 23 |
| **near a hole, the wheel standing still** | **2.57 / 4.19 -> 3.70 / 16.27** | 11 -> 33 |
| rolling out, the first time and again | 3.17 / 8.02 -> 5.14 / 12.55 and 2.68 / 7.30 -> 4.34 / 11.66 | 18 -> 31, 24 -> 64 |

The dearest place is the half second after the wheel stops. Most likely the view still glides, just where the hole is largest, and each new size makes a table of some 400,000 cells. Commit 5 should take that away: measure this very place with it, the 30 pictures after a roll in, and put it into your three times.

### Commit 6 (the rings carried) is DROPPED (03:34Z)
Counted by size: the tiny ones are a quarter of the rings' time on the way in, half on the way out; carrying them would save 0.15 to 0.2 ms, and bring gaps with it. Not worth it.
What is looked at instead: near by, 90 rings are worked out in every picture where there are 28 holes: the map's copies (`drawBodies`, `eachWay` with `r * 11 + 0.55 * ask.ws`), most of which can hardly leave a dot on the picture. How many, and what they cost, is being measured and comes here. Build nothing on the rings for the zoom until then.

### Commit 2, c856de422 (03:35Z): read, right
Each place let go where it is no longer needed, and red with any one of the three left: just so. Next: commit 5, the bend without a store.

## 03:43Z: commit 6, a new one: rings worked out for nothing (exact, the same picture)
Near by, 54 to 90 rings are worked out in every picture, and 48 to 87 of them leave not one dot: they are the map's copies, far off it. That is 0.2 to 0.4 ms a picture on every leg of the zoom. For each of them `ringOf` makes its whole beginning (the hole anew, its ring's box, `feastOf`, `roomIn`) and then asks every galaxy falling just now by itself whether it can reach the picture (`away > (|dx| + |dy|) * 1.2 + size + wide`).
**The same test, once:** `dx`, `dy` and `size` of a falling galaxy don't go by the copy. So once a picture for each body the LARGEST `(|dx| + |dy|) * 1.2 + size` over all that fall now, over the very stretch the loop goes through when `dark` (from `f - FALL * 0.5` to `f + FALL`). Then for each copy, before anything of it is made: if it is `dark` and `away` is more than that largest and `wide`, it is passed over. That is exactly when the loop would pass over every one.
- `dark` is worked out as now, with the strip of its beams. A copy that is `off` but not `dark` goes the old way.
- Those the loop leaves out (`ask.one`, `LIT_FROM`) may be counted in: that is only more careful. `fellThere` for those not asked yet, as the loop does it.
- Best in the near branch of `drawBodies`, before `ringOf` is called.
**Claim:** the same pictures cell for cell in a zoom past three holes, near a hole, at rest and with the drawn-out map; and next to none worked out for nothing (`node --expose-gc Temp/ending/zoom-ways.cjs 4000000 rings` on `claude/ending-on-holes` counts them). Red with the largest taken half as large.
**When:** right after `HOLES: READY TO LAND`, before the tick.

## 03:45Z: commit 5, 552bdedac: read, right, and honest. One thing at once, before anything else: 5b, WHAT HASN'T MOVED ISN'T SUMMED AGAIN
You found it yourself: near a hole at rest +3.29 ms without a store, +1.06 with tables. (My 0.3 was wrong; I had not measured standing still.) The cure is exact, small, and better than the tables were, for they had to be added up in every picture as well:
**At rest the sum of all ways is the same from one picture to the next.** Where every hole's cell (`mx`, `my`), its rounded ring and `thins` are the same as in the picture before, and `w`, `h` too, the finished `sums` still hold.
- `bendOne` only notes what is asked (four numbers a hole and copy, after the rounding and after the test whether it is on the picture). `bendAll` compares that list with the last one: the same, and it looks up at once; another, and it clears the old boxes in `sums`, runs `wayRow` for all, and remembers the new list and its boxes.
- `sums` isn't emptied while it is read any more. Then a cell in two boxes must not be looked up twice: from `sky` that is the same value twice, so it does no harm; say so in the check (BOXES has it).
- What is remembered is numbers alone, no cycle, no asking. It is one list and one `sums` (0.8 MB, there already). Several panes: each asks for others, and it is summed as now.
- A hole goes a cell on or its ring a step: that one picture sums anew, all others don't.
**Claim:** the same cells as summed anew, in 300 pictures near a hole at rest and while a hole crosses into the next cell; near a hole at rest the bend under 0.5 ms in the middle. Red with a list that leaves out `thins`, or the ring.
**If it is pushed and green by 05:00Z, it is this one that is timed tonight.** 552bdedac goes to be ridden meanwhile. Then A, and `HOLES: READY TO LAND`.

### 5b, 31e04946e (03:51Z): read, right, and better than it was ordered
That one hole's going lays anew only those it touches is just the thing. It is what flies tonight in the owner's window. Next: A, then `HOLES: READY TO LAND` with your three times. (The quarters, tried and left out: agreed.)

### From the one who lands it (03:52Z): your three pieces are read a second time, nothing that must change
Two things to look at, neither holds up `READY TO LAND`; do them after it, and say what you found:
1. `SUMS` is one for the whole page. In PARALLEL's panes, and where the map and a galaxy's own hole (`bendCells`, `one-heart.ts`) are drawn in one picture, each finds the other's holes there and works everything out anew: right, but as dear as without it. Count it once, or say that it can't happen. (If it can: one `SUMS` for each asker.)
2. The first bend makes the room for `CELLS` (2.5 MB and the lattice) in that very picture, and a big hole's first rows ask for their lucks. If the first picture with a hole is a dear one: some rows a picture ahead of time.
**For the one number, in your notes:** three times beside today's page (at rest, near at rest, rolling), `who-holds.cjs holes` saying NOBODY, and what is held at rest and after some minutes of rolling, on beside off.

### 31e04946e, ridden (04:11Z; 600 x 323, one computer, beside today's page)
Rolling +1.2 to +1.4 ms in the middle, +0.9 to +1.2 in one of twenty; near a hole as the wheel stops +0.8 / +3.0 to +3.2 (before 5b +4.1 / +8.9); standing still there +0.55 / +1.5 to +1.9; the whole map at rest +0.72 / +0.65. **Memory on the move +4.8 MB** (with the store +16). So the holes pass on memory, with room; only time is left, and that is A first.
The slow picture of 38 ms in the very first roll in is not yours: today's web makes its finer threads there, with the holes off as well.

## 04:24Z: A, 301cae6e1: read, right, and thank you for the two corrections
Four times a second and two tiles out, not once and one: you counted what I had only reckoned. That it saves less than was thought is no fault of yours: so many stand behind a hole. It is being timed beside 31e04946e and today's page; whether the rest is over the bar, and what B has to bring, comes here.
**For `HOLES: READY TO LAND`:**
1. **Join today's main.** Your first three commits are on it since now (1f8f54649), so only 94114381f and what came after is new.
2. In your notes, on that very number: three times beside today's page (at rest, near at rest, rolling); `who-holds.cjs holes` saying NOBODY; and what is held, on beside off, at rest, after some minutes of rolling, **and at 62:00 to 64:00, as a new universe begins**: there it was +27 to +33 MB with the old one held, and that peak must be gone (your `holes-memory.cjs`, in the view the page opens with).
3. Then the subject line. Don't wait for B or the tick: they land after.

### From the one who lands it (04:26Z): 301cae6e1 is read a second time, nothing that must change. Three things to look at
1. **While the view goes on changing** (rolling, dragging) a new list, new room for the arcs and a pass over all galaxies are made in every picture, for nothing: the next picture has another view. Make none of it as long as the view is another than in the picture before: then today's plain way (every galaxy asked, `behind` by the same rounded places, nothing kept). The same picture; only from the second picture of a view on is anything kept. Rolling must be no dearer than on 31e04946e, one in twenty too: your times show it.
2. **Two panes of one universe with different views** share one place (`NEAR_HOLES` goes by the cycle), and each throws the other's away in every picture. Can that happen with the holes on? If so, a place for each view; if not, a line in your notes. The same question as for `SUMS`.
3. **The pace:** 0.48 stands against the quickest of four universes, 0.32. Somebody quicker would be seen up to a third of a second late, and not by everybody alike. MARGIN over twenty universes, please (it needs no pictures, only the rails).
1 belongs into the number that lands; 2 and 3 may come after it.

## 04:26Z: 301cae6e1 timed, and A2, which makes half of it unnecessary: do it BEFORE `READY TO LAND`
Timed by turns on one computer each, more than today's page, middle / one in twenty, ms (in brackets 31e04946e): at 480 x 258 at rest +0.59 / +0.90 (0.73 / 0.98), near at rest +0.29 / 0 (0.29 / 0), rolling +1.16 / +1.04 (1.01 / 0.96); at 600 x 323 at rest +0.78 / +0.53 (0.90 / 0.53), near +0.89 / +0.53 (0.82 / 0.62), rolling +2.04 / +2.24 (1.84 / 2.05). So 0.12 to 0.14 at rest are won, and 0.15 to 0.2 lost in rolling. A laptop makes about double of it: still over +0.5 at rest.

**A2. The map's own pass finds them, there is no search.** `drawMatter` (`sim.ts`) goes through every galaxy in every picture anyway, has its cell (`x`, `y`) and its ink (`colour`) in hand, and then writes one cell: `if (smudge === 0) pixels[y * w + x] = colour;`. Just there: does a hole's tile lie on that cell (`isBehind`), is it in no meeting (`flags[i] === 0`) and not taken (`matterIn[i] !== 1`)? Then `addBehind(bents, fx, fy, colour, i)` instead of the cell. Everything else as it is: `behindsOf` before the pass, `layBehinds` after the bend.
- **Then these go:** `gatherBehind`'s own loop, `nearHoles`, `nearNow`, `holds`, `asideOf`, `ASIDE_OF`, the margin, the pace and MARGIN. The arcs stay as they are, kept by the galaxy's own number (lists as long as `matter.n`), in the order of the numbers, for that is the pass's order.
- That takes 0.16 ms at rest (its own time in the profile) and about as much in rolling, and no ink is worked out twice (`dwarfInk`, `shade`, `mix`: another 0.1 or so). The three questions of 04:26Z about it are answered by its being gone, but for two panes and the arcs.
- While the view goes on changing: no arcs kept, no room made for them.
- **Claim:** the very same picture as 301cae6e1, at rest, in two changes of view and in a roll; red with a galaxy in a meeting taken along.
**Then the number that lands.** If you are already at it and would rather land 301cae6e1 first: not so, please, for it would be read and proved twice.

## After the landing, for the resting map: where the rest of it sits (own time at rest, 480 x 258, ms)
the rings worked out 0.34, the bend 0.12, the kept dots laid 0.17, the arcs laid 0.08; less the old holes' 0.7.
1. **B with the tick, as ordered:** at rest nearly every hole is under 2 cells there, so a step of 0.2 s halves the rings' part.
2. **The bend at rest as a list:** the sums stand (5b), so which cells are another, and from where, stands as well. Keep these pairs (cell, source) with the sums; at rest read all sources first and then write: no copy of the whole picture, no walking through boxes of noughts.
3. **The kept dots of a ring as a list for its view:** cell, ink and share, those behind the disc and those before it. Laid by one short loop each instead of being copied into `DOTS` and sorted out twice. With the tick's two steps that counts double.
Each by itself, same picture, with its own number from `rest-cost.cjs`.

### To A2, from the one who lands it (04:27Z)
`drawMatter` is everybody's and runs today with the holes off. **Off, the new lines cost nothing for each galaxy:** ask once a picture whether there are `bents` at all, and not once a galaxy (the test inside `smudge === 0` on a constant that is null, or a loop of its own, whichever is the quicker: measure both). The number brings a time for it: the resting map with the holes OFF, main against yours, by turns on one computer, no more than its scatter. Off and in the new ending cell for cell as before.

### HOW TIMES ARE TAKEN FROM NOW ON (04:28Z): the real stopwatch, the opening view, a page that has been open for a while
`Temp/THE-VIEW/load.cjs` gives the engine a pretend stopwatch that goes on by a quarter of a millisecond each time it is ASKED. For pictures that is right (the same work in the same picture). For TIMES it is wrong: what the page makes ahead is held to its few ms by that watch, so with it the slow pictures come out dearer than they are, on both sides. All our timing benches had it, mine too.
- **What stands:** the middles by turns, as differences. **What counts for nothing:** one in twenty, the longest, and how many over 35 ms, on either side.
- **In a bench that times**, after `engine()`: `const S = own.lib('cyclical/sim.ts').CYCLICAL_CLOCK; S.perf = () => performance.now(); own.lib('starfieldplus/grand.ts').CARE.now = S.perf; own.lib('cyclical/aim-path.ts').AIM_CLOCK.now = S.perf;` In checks that compare pictures leave it as it is.
- **The opening view** (no `action('survey')`), and 30 seconds of pictures before the first that counts; the first seconds after opening are a row of their own.
- Main beside it by turns, on one computer, always.
For you: `holes-times.cjs` that way before `READY TO LAND`. The time of `drawMatter` with the holes off as well.

## 04:28Z: your `READY TO LAND`, 33552e9d3, crossed with A2 above. It does NOT land yet: A2 first
Your notes are just as they should be, what isn't right first. And you found A2 yourself: the web's own loop could ask `isBehind`. **You may: `drawMatter` in `sim.ts` is yours for this**, for that one place and what it needs.
1. A2, as written above (04:30Z), and costing nothing with the holes off.
2. The three times anew with the real stopwatch, the opening view and 30 seconds of running (section above); the resting map with the holes off beside main; your memory table with 62:00 to 64:00 in it.
3. Join the newest main.
4. `HOLES: READY TO LAND` once more. Then the tick with B.
`who-holds`, STORE, the same pictures and what is held needn't be done again where A2 doesn't touch them; say which you did.

### b60306a93 and 3d364142b (04:32Z): read, right
The copies passed over at once, each pane with its own sums, the lucks made ahead: all as it should be. They land with the rest. Still before `READY TO LAND` the second time: **A2** (`drawMatter` is yours for it), the times by the real stopwatch, the newest main.

## 04:42Z: 31e04946e IN THE OWNER'S OWN WINDOW (600 x 323, six pairs, the real stopwatch): the numbers that count
| today -> with the holes | middle / one in twenty, ms | more |
|---|---|---|
| **the map at rest, 30:00** | 7.8 / 18.8 -> 9.0 / 20.1 | **+1.32 / +1.66** |
| near a hole at rest, 32:00 | 6.7 / 16.8 -> 6.0 / 14.5 | -0.73 / -2.24 |
| rolling in, the first time and again | 5.8 / 15.6 -> 8.7 / 17.9 and 5.1 / 12.9 -> 7.6 / 14.5 | +2.87 / +2.37 and +2.55 / +1.66 |
| rolling out | 5.7 / 15.0 -> 8.2 / 16.9 and 5.2 / 13.4 -> 7.7 / 15.6 | +2.5 / +2.0 |
| near one as the wheel stops | 5.0 / 9.8 -> 6.5 / 12.6 and 5.0 / 7.4 -> 6.4 / 12.4 | +1.4 / +2.4 to +5.1 |
| standing still there | 4.7 / 8.4 -> 5.7 / 11.3 | +1.0 / +3.1 |

Memory holds (+5 MB on the move). **The machine makes 1.8 times the differences of the fleet's computers:** +0.28 ms there is +0.5 here. So the resting map must come down by some 0.45 ms on a fleet computer. By reckoning: A2 0.2 to 0.3, B some 0.15, the bend as a list 0.08, the dots as a list 0.1. All four are needed, then.
For rolling your b60306a93 and A2 come on top of this already. After them the bend is the largest part there: `wayRow`, cell by cell; if you see how it gets cheaper by the row (the kernel, as for the dust), that is the next one after the resting map.
**Standing still near a hole one in twenty is +3 ms:** some pictures there are far dearer than the others though nothing moves. Which, and what they do: count that when you take your three times anew.

## 04:44Z: THE BAR FOR THE HOLES' SWITCH, fixed; it isn't bent to any number
In the owner's window (600 x 323) and on the laptop, beside today's page by turns, the real stopwatch:
- **At rest: +0.5 / +0.5.** No exception.
- **Zooming, and near a hole as the wheel stops:** inside 14 / 18.5; the middle at most +1.5, one in twenty at most +1.5; no more than two pictures more over 35 ms in six pairs. Where today's page itself is over 14 / 18.5: at most +1.0 / +0.5.
- Memory +20 MB at the most.
31e04946e had +1.32 / +1.66 at rest, +2.5 to +2.9 / +1.7 to +2.4 rolling, up to +5.1 in one of twenty as the wheel stops. On a computer of the fleet +1.5 there is about +0.8.
**So: A2, then B with the tick, the bend as a list, the dots as a list; after A2 take the three times and say whether +0.8 rolling (fleet) is in reach.** The bend's rows in a kernel come AFTER the switch, unless the zoom can't get there without: then say so at once, with the figure.
**What makes the dear pictures as the wheel stops** (one in twenty +5.1, though few change size any more) isn't known: find those pictures and what they do, before you mend anything there.

### The laptop, six pairs (04:50Z; 1a4cdcfe8, 480 x 258): the same story
At rest 7.71 / 17.22 -> 9.15 / 19.26: +1.47 / +2.20. Near a hole at rest quicker than today, -1.39 / -2.18. It makes twice the differences of the fleet's computers: +0.25 there is +0.5 here. So on both machines some 0.8 to 1 ms must still go at rest.

### Two additions to the bar (04:51Z)
1. **Standing still near a hole, from half a second after the wheel on, counts as REST: +0.5 / +0.5.** 31e04946e had +1.0 / +3.1 there.
2. **Each side rides alone in a process of its own.** With both in one, the clearing up of memory falls on one of them, by chance on the holes' side: so its slow pictures looked worse than they are. The middles aren't touched. Your `holes-times.cjs` draws both sides by turns in ONE process: for one in twenty, the longest and "over 35 ms" let each side run alone, one after the other by turns (as `way-in.cjs` does), and keep the one process for the middles.
How often and how long memory is cleared up belongs to it all the same: what makes less rubbish makes fewer slow pictures. Per picture new lists and objects are still made for every hole (`shownNow`, `lookOf`, `eachWay`'s askers): once the four pieces are in, look there.

## 05:51Z: f7b48957d is read, proved, and lands OFF; what is left for the switch, by function
**A2 is right,** 6 and 7 too. SHIPPER lands f7b48957d switched off once its own tests are clean. Off it is main cell for cell in 50 views; the eight pictures of the ending at 36:00 that differ with the holes on (2 to 162 cells) are your rounding and nothing else: with it taken out, 0. The peak of a new universe is gone (+4 MB at 62:00 to 64:00).

**The honest times:** the real stopwatch, each side ALONE in its own process, five rounds, more than main, middle / one in twenty, on two computers a little quicker than the owner's:
| | f7b48957d | the bar |
|---|---|---|
| off | 0 | 0 |
| at rest | +0.82 to 0.90 / +1.0 | +0.5 / +0.5 |
| standing near | +0.78 to 1.01 / -0.06 | +0.5 / +0.5 |
| rolling | **+2.07 to 2.21** / +1.2 to 1.3 | +1.5 / +1.5 |
| the half second as the wheel stops | 1.8 to 2.5 CHEAPER | +1.5 |

Your numbers by turns in one process come out smaller than each side alone. Please time that way from now on: main, this number off, this number on, a process each, by turns.

**At rest,** ms a picture more, at 30:00 to 34:36: the SMALL RINGS (star kernel 0.13 to 0.5, `layDots` 0.10, `onlySeen` 0.10, `lay` 0.07, `ringOf` 0.05, `eachWay` 0.04), then `bendAll` 0.15 to 0.20, then who stands behind (0.15 in all). Also `dwarfInk` 0.06 to 0.10 more than without the holes: I can't explain that one; is somebody's ink still worked out twice? So your three next pieces go where the time is: tick with B first, then the bend as a list, then the dots as a list.

**Rolling,** +1.75 in that run: **`wayRow` 1.08**, the star kernel 0.48, `bendAll` 0.25, `lay` 0.15, `layDots` 0.14, `onlySeen` 0.09. None of your three helps there, for nothing stands from one picture to the next.

### So the bend's kernel comes BEFORE the switch, right after the tick with B
`wayRow` and `bendAll` in one small kernel, as `one-hole-kernel.ts` was made (C, clang), with `-msimd128`:
- Two cells at a time in f64x2, so that it is the same **to the last bit**: only + - * / sqrt, floor, min, max. `wayRow` stays as the plain way, for whoever has no such kernel.
- What is kept for it (`CELLS`: the lucks, the lattice) and the sums lie IN the kernel's memory and not beside it: no MB more. A sums list for each universe on show, as now.
- `gap` (right behind a hole) cell by cell.
- `bendAll`'s second half in the same call, on the kernel's own copy of the picture.
- Proof: STORE and STANDS as they are, kernel against plain way, 0 cells; a plant with one bit off.
I reckon rolling at +1.1 to +1.4 on the owner's machine with it, and +2.6 without.
