# LAST HAND: the finished picture goes over the graphics card, and nobody can tell
**What one will see:** nothing at all. That is the proof. It is the door through which the card will later lay a world's ground into the simulation's own sky, cell on cell, with no change of drawer on the way down.

**Start** from the newest main; branch `claude/last-hand`. **Yours:** a new `app/lib/backdrops/last-hand.ts`, `Temp/last-hand/`, `Temp/check-last-hand.cjs`, `docs/lanes/last-hand/`; and in `app/lib/backdrops/backdrop.worker.ts` only the line in `draw()` that puts the picture on the canvas, with its import: another lane has work in that file, so keep it to those lines. Not `CanvasBackdrop.tsx` (another lane has it), not the engines. **Read first:** `backdrop.worker.ts`; `CanvasBackdrop.tsx` (who owns the canvas, what happens when the thread fails); `starfieldplus/photo.ts` (it copies the canvas); `cyclical/gpu-gravity.ts` (how the site looks for a card, and a lost one). For the card's side: `Temp/valley/page/card.cjs` on `origin/claude/valley-2`; and the bench, `git fetch origin claude/think-paper-fits-48e9d8 && git worktree add ../bench db200dbb8`, `Temp/whole-world/look.cjs` (which layer lies over which). They are there to be read; they don't ship.

## How
Today the engine fills a picture (384 x 216 to 600 x 323 cells) and `putImageData` shows it. A canvas belongs to one kind of drawing for good, so changing the visible one would mean a new canvas and a world begun anew whenever the card is lost. Therefore:
- **The visible canvas stays as it is.** The card draws on a canvas of its own in the same thread: the picture goes up as a texture, comes out cell for cell, and is laid on the visible one with `drawImage`. Card lost, or slow: the next picture goes the old way, the world runs on.
- **Exactly the same:** nearest cell, no smoothing, no dither, no blending, no colour conversion; and empty cells stay empty (a cell of 0 is see-through where the theme gives no ground).
- **The door, for later:** `lastHand(behind, land, front)`: the sky behind, then whatever `land` draws with its own depth, then what lies before it (clouds seen from above, words). `land` is null for now and nothing calls it but your check.
- **Who counts as having a card:** WebGL2 with `failIfMajorPerformanceCaveat`; a card imitated by software counts as none. The site's test elsewhere doesn't notice that; leave it as it is and say so in your report.

## Order, a push after each
1. **Within your first two hours: `Temp/last-hand/measure.html`,** one file, opened by double-click, no server: it shows one moving picture three ways, a minute in all, and says in large letters what each costs a picture at 384 x 216 and 600 x 323, the middle and one in twenty: (a) today's, (b) by the card and `drawImage`, (c) a visible canvas that belongs to the card. It is run on a real laptop for you; your machine has no card, so claim no speed. Is (b) over 0.5 ms dearer than (a) there, stop and write down what (c) would ask.
2. `last-hand.ts`, the line in the worker, the switch. 3. The check. 4. The door with a stand-in for land: one flat triangle between a sky and a cloud, as a still at full size (`stills/door.png`), every cell either the one or the other, no mixed edges.

## The first proof (`check-last-hand.cjs`, a real browser)
| Claim | Planted fault that must turn it red |
|---|---|
| 1,000 pictures of a running simulation, theme ground on and off, two sizes: equal to today's, cell for cell | smoothing on; then colours multiplied by their own see-throughness |
| The card taken away at picture 500 (`WEBGL_lose_context`): 501 is right, the world's clock hasn't jumped | the lost card not noticed |
| PHOTO, a new window size and a new theme give today's picture | the last picture not kept when the size changes |
| No card, or a software one: today's way, no error, nothing more loaded | the software card taken for a real one |

**Nothing switched on:** `LAST_HAND.on`, off; off, not one byte of it is loaded. `REPORT.md` begins with what isn't right. Push early and often, read `FEEDBACK.md` here whenever you push, add files under Temp by their own names. The repository is public: no names, no private paths, no quotes. No drawn artwork. Last commit: `LAST HAND READY`.
