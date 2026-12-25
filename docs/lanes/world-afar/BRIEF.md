# A WORLD FROM AFAR: one world from a point to the map
Read `docs/land-goal.md` first. Branch `claude/world-afar` from the newest `claude/record-alive` (map and record are in it) with `claude/fly-the-land` and `claude/near-ways` merged in. It goes back INTO the line through its keeper (`docs/lanes/the-line`); it holds up none of those three.
**Yours:** a new `terrain/round/afar.ts` (the small ball and its sheet), `Temp/world-afar/`, `Temp/check-world-afar.cjs`. **Shared, a few named lines each:** `fly-the-land-on.ts` (from how far out the card draws), `terrain/globe.ts` (one question at the head of `drawOnce`, beside the one that is there), `own-ink.ts` (what a point's colour is), the packing tool. No look: inks, lights, seas and rim are `paper.ts`'s, read and never copied.

## What will be seen
A point of light with a colour of its own. It gets a lit and a dark side; the white is a pole, the blue is sea; coasts; ranges with a sunlit flank. Then it fills the picture and is the map. **Nothing changes hands on the way:** no roll after which it is another world, or the same in another style. Today it changes at 2.4 radii at once, from today's own ball to the paper one.
The ball at its best: `docs/lanes/ball-and-map/stills/1-ball.png`. Small, the same few inks, only fewer pieces.

## The rule: by the size of the disc on the screen, never by the way to it
Told in cells of its radius, so it holds whatever size a world is drawn against its sun (`docs/lanes/true-worlds`), for every lens and every window.

| Radius, cells | About, at the usual lens | Who draws | From what |
|---|---|---|---|
| **over 40** | nearer than 10 radii | the card, the paper ball as it is, the WHOLE ball, all six faces | level 0: 128 x 128 a face, some 100 km a sample |
| **40 to 2.5** | 10 to 160 radii | the page's own thread, in `afar.ts`, so that dust, rings and moons can lie before and behind it | THE SMALL SHEET: level 0 halved again and again, 64, 32, 16, 8 a face |
| **under 2.5** | | a point, as `near-ways` has it | the mean ink of the lit half as it would be drawn |

Why 40: there a sample of the 64 sheet is just one cell. Going over at a sample a cell nothing can jump. From 2.4 to 10 radii the card's ball needs nothing new: its drawer always has all six roots. Find why it only begins at 2.4, and let it begin at 40 cells.

## The small sheet
For each sample one ink and how the land leans, read broad: two bytes. All four sizes together 32,640 samples, 65 KB, packed some 25: small enough for any world at any time.
- **Halving is done with the shares, never with inks:** four samples' shares are summed, then family first, then kind (`leadOf`). So a wooded land stays wooded and no colour is born that isn't in the table.
- Coasts first: a sample is land or sea by which has more; an island or a lake that would vanish and was over a cell wide stays one more size. Snow of a pole as it is.
- **Lean:** the mean of the four slopes, counted as steep as the ball counts its own (60 times), so ranges keep a lit and a dark flank while they are three cells wide.
- Lights, shallows' rim (one cell at least down to 15 cells of radius, then none), night side, rim of air: the ball's own rules by the same numbers. No lines, no rivers.
- Between two sizes the finer one comes in by a patch fixed to the ground, a patch at a time; never a mixed ink. As the world turns nothing flickers: a cell takes the ink most of its four quarters have.

## Which worlds
**Whoever draws a world near says how it looks from afar.** Worlds the new land draws get the small sheet; all others keep today's ball at every distance, to the last bit, until the new land has them.
1. **The prepared world, now:** its level 0 lies in the record's files already (`claude/record-alive`, 49b4ca615, 1.0 MB). The small sheet goes in as a file of its own, some 25 KB, fetched first with the key; the ball is there long before the land's coarse file (1.6 MB).
2. **Any living world:** made by the helper out of level 0 when `record-alive` can tell level 0 by itself (its part 2). Until then that world is today's ball, near and far. For a system's other worlds only the mean ink and the small sheet are needed, never their land.

## In this order, a push for each
1. **The prepared world at 40, 20, 10, 5 and 2.5 cells, beside the card's ball made small by plain counting.** Within two hours. 2. The card's whole ball from 40 cells in; the change between the two. 3. The point's colour. 4. The way in and out by the wheel, 12 seconds, from a point to 1,000 km, dust and moons before and behind. 5. Any living world. 6. Clouds, when `docs/lanes/weather-way` has them from space: the same ones, in three lights.
Every report begins: Kept: ... Better: ...

## Bounds
The small ball 0.6 ms of the page's thread at 40 cells, under 0.1 at 10 · nothing fetched or made without the key · 25 KB a world.

## Prove (each with a planted fault seen red)
At 40 cells the two drawers' pictures of one ball differ in at most 6 cells of 100, none of them by a family (sea, wood, open, bare, cold), the rim aside (fault: halving by inks) · rolling in and out no roll changes more than the size does: against the last picture made larger, at most 8 cells of 100 unlike (fault: today's change at 2.4 radii) · the point's colour within 6 of 255 of the disc's mean at 3 cells · a world turning: a cell changes its ink only when a border passes it · without the key, and at every world the new land doesn't draw: every picture as before · the same at a third and at nine times the world's size against its sun (fault: a change counted in kilometres).

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`. Own machine, checks of about a minute, split and side by side. `Temp/` by `git add -f`. Never push `main` or `claude/round-ground`, no pull request, no database, no names, no typed words of the owner. `docs/lanes/world-afar/FEEDBACK.md` on `main` at each push. `REPORT.md`: first what isn't right. Last commit's subject starts with exactly **WORLD AFAR READY**.
