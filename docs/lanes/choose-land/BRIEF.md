# Lane brief: CHOOSING THE LAND (the page's own thread, under 2 ms)
**Branch:** a new one off `claude/round-ground`'s newest; merge that and `claude/call-up` at each push. **Yours:** a new `round/choose.ts` and `round/land-helper.ts` (with its worker), `Temp/check-choose-land.cjs`; in `round.ts` the bodies of `prepare`, `fetch`, `pick`'s call, `ready`, `touch`, `slotFor`, `noShade`; in `squares.ts` `pick` and `unhidden`; in `bed.ts` `dig`. The look is the ground lane's: change no ink, no shape, no shader but where this page says so. Never `main`.
**The bench:** `Temp/swift-ground/` on `claude/think-swift-ground`: `choose.js` (all of it), `quick.cjs` (the bed by blocks, hiding), `chosen.js`, `late.js`, `same.js`, `bedfault.js` (tests). Fetch the branch and read by `git show`; no merge needed.

## Why
For every picture the page chooses which pieces of land are drawn and makes ready what is new. The site round it needs that thread too, and what one feels as a hitch is there. Measured on a machine 93 in 100 busy, with the bed by blocks in both:
| ms: middle / one in twenty | as it is | the bench | over 5 ms | cells of 193,800 unlike the finished land, in the middle |
|---|---|---|---|---|
| walking | 4.3 / 15.4 | 1.9 / 4.3 | 98 of 290 -> 7 of 299 | 0 -> 0 |
| turning, 38 degrees a second | 5.2 / 18.3 | 2.0 / 4.1 | 151 of 296 -> 5 of 300 | 81 -> **957** |
| falling, 4 km in 7 s | 5.8 / 20.6 | 1.2 / 3.1 | 171 of 286 -> 0 of 300 | alike |

**The bar: under 2 ms in the middle, never over 5, and nothing seen later than today: walking, turning, falling.** Falling holds. Walking nearly. **TURNING IS THE OPEN ONE:** its land comes late.

## What to build, a push each
1. **One line, now:** `noShade` asks `gl.isTexture` in every picture without near things, so all the way down from orbit. That question waits for the card, some 12 ms a picture. Leave it out; `lost()` forgets the texture.
2. **The river's bed by blocks** (`digBlocks`), if the ground lane hasn't taken it: a finer piece 27 -> 8 ms, the same to the last bit. In `quick.cjs` the body of `among` is only a mark, `/*AMONG*/`: it is `lineAt`'s own loop, from `let best = MOST` to before `return true`. Prove it from the top level down, each way from its OWN piece above, at ten places by dice, as numbers and as pictures you look at.
3. **The same choice, sooner.** A piece remembers its skin; a skin given up or made anew marks itself as gone. No text name is looked up twice, nothing new is made in a picture, a piece plainly beside the picture is told by its size alone. 1.5 to 1.8 -> 0.8 to 1.0 ms, the same choice in 135 of 135 eyes. `unhidden` without new arrays: 0.9 -> 0.2.
4. **Two helper threads** make the finer squares, their numbers side by side ready for the card (a skin then costs the page 0.2 ms, not 0.8), and the corners as finished rows. Each helper has its own stretch of land, by the square of level 8. The page only passes on: nearest first, so many milliseconds a picture for all of it, one piece at least.
5. **Choosing and making ready in turns,** a picture each. The choice looks 0.06 radians wider than the picture; who turns or goes farther than that is chosen for anew at once. No land was missing at 170 and 400 degrees a second. The strip nobody sees needs faces of its own in the budget (1.2 times), else the land in sight grows coarser.
6. **Asked for ahead.** The whole flight of stairs under a missing piece at once, not a level at a time. Who walks: the ring up to 1.15 times the distance at which a piece is wanted, soonest first, laid on the card before it is needed. Who turns: first what lies past the picture's edge, the ring only when nothing else waits.

## Turning: what is known
- A new skin costs 1.0 ms of the card, a finer square a helper 5 to 8 ms; a turn of 76 degrees wants some 200 skins.
- The card holds 400 skins and 4,096 rows of corners. Standing still uses 300 to 380 skins: in a turn what was given up is soon wanted again. **Look there first:** what is given up (the oldest seen, or the one farthest past the edge on the side one turns away from?).
- Not tried: a coarser stand-in kept for all round one, so that a turn never shows less than one level too coarse; asking by how fast one turns, on that side alone; a third helper.

## Traps the bench fell into
- Asking the helper for forty squares when one a picture can be laid down: it threw them away and made them again. Ask for what can be used soon.
- "Late" counted in the strip beside the picture: judge both ways by the same eye, the picture's own.
- Finished land is only a measure at the same fineness (`faint`, `step`) and begun from nothing: old skins stay in memory.
- An empty function that passed for an hour, for the tests held the new land against itself. Hold it against the lane's own drawer, and look.

## Proof
`chosen.js` (the same choice; times old and new in turns; the edges) and `late.js` (what one SEES late: pictures kept in motion, held against the finished land) as a check, by software for rightness; a page with the ruler beside every number for the times. Plant: a choice kept though one turned 7 degrees a picture; a skin given up and still believed there; the ring ahead left out. Memory told in the report: a helper keeps some 110 squares, the page 60.
**The same land for everybody:** a helper makes it by the same sums; nothing is read back from the card.
Report what isn't right first.
