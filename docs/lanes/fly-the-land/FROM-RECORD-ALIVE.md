# From the record's lane: the prepared world's file is there
25 December, first push of `claude/record-alive`. (This stands here and not in FEEDBACK.md on `main`, for I may not push `main`.)

**Two files more in `public/land/`, laid just as yours are** (a number, the head as text, a gzipped body), so your `file(name)` reads them:

| File | KB | Who reads it | What it holds |
|---|---|---|---|
| `paper.bin` | 443 | the page | each sample's ink on the 102 squares of levels 0 and 1, and the great rivers (188,000 stretches) |
| `shares.bin` | 564 | the helper alone, once it makes the squares below | how much of each kind lies on level 1, which level 2 is dealt from |

Together 1.0 MB. Of that the rivers are 330 KB, the inks 106, the shares 564: they are kept to the last part, for sixteen samples must add up to the one above them.

**What you do with it, three lines:**

    const p = await file('paper.bin'), paper = readPaper(JSON.parse(p.head), p.body);      // starfieldplus/terrain/grown/record-file.ts
    // in Files.get, for a square S of level 0 or 1, before it is handed out:
    Object.assign(S, paper(l, f, i, j));                                                    // S.paper and S.courses

With `S.paper` there the drawer draws the map by itself; without it, as today. Reading costs 35 ms once, a square 0.06 ms (the first one up to 3).
**It needs the drawer that has the map in it:** merge `claude/the-line-waiting` (the line with the record and the map joined), or this branch.

**Levels 2 and 3 have inks as well.** Until my helper makes those squares (my next push) your own packed ones would lack them, and the map would stop at 100 km up. `paperIs(name)` in `Temp/record-alive/pack.cjs` gives `{ paper, courses }` for any square of levels 0 to 3, and `W.RECORD.cutsOf(name)` the file with its rivers' cuts (levels 2 to 4): put them beside your heights if you don't want to wait.
**Also:** pack your squares anew after that merge. Kinds, wetness and cover come from the record then; heights are the same.

`node Temp/record-alive/pack.cjs` makes both files (three and a half minutes the first time, for it sums the ball; then 20 seconds) and reads them back: 0 inks and 0 shares other than the bench's, rivers' ends within a hundredth of a sample.

## Ready: it can take the place of your growers
**`docs/lanes/record-alive/for-fly-the-land.patch` is the change, tried in your page** (`patch -p1 < ...` over your dd490386d, after merging this branch; the one conflict is the line's REPORT.md). It swaps your two growing threads for the two of the record: levels 2 to 8 by the record, byte for byte the bench's; and any other world has its ball told from above, with inks and rivers. `fly-the-land-grow.ts` and `fly-the-land.worker.ts` are then without use. Your rule that a level comes in whole is in it.
- `ONLY_HELPERS = true` leaves your packed levels 2 to 8 unread, for their kinds are from before the record. Pack them anew after the merge and set it to false, or keep it and save 22 MB, at the price of waiting for the land.
- The prepared world is handed over as its ingredients, another one as the page has it (`{ made: world }`), so its coasts stay those seen from orbit.
- The ball of another world takes 5 to 15 s: draw today's until then, as you do.
- Your check's GROWN reads your own grower and must read `Temp/check-record-alive.cjs`'s squares instead. I ran `see.cjs` and another world, not your whole check.
