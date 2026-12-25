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

## Second push: levels 2 to 7, made as one flies
`RecordLand` (`starfieldplus/terrain/grown/record-live.ts`) is a `Source` like your `Files`, and stands behind it: what your files have is taken from there, the rest is made by the two helpers that grow land. Heights, kinds, rivers, inks, cuts: the bench's squares, byte for byte.

    import { RecordLand } from './starfieldplus/terrain/grown/record-live';
    import { startGrower } from './starfieldplus/terrain/grown/record-boot';                // (fetch both only with the key)
    const s = await file('shares.bin');
    const land = new RecordLand(place.world, { head: JSON.parse(s.head), body: s.body }, files, startGrower);
    round = new Round(land, look);      // in the place of `files`
    land.end();                         // when the world is left
    // land.failed: null, or why both helpers are gone; what is there stays. land.told: how many came, how many are wanted.

- `place.world` is just what your `ball.bin` has: `{ body, sun, seed, age }`; put `locked` into the body as you do for `makeWorld`. **Give the ingredients, not the finished World:** the helper makes its own, with the fallen seas of the new ground, whose switch is off on the page and stays off.
- Level 8 and finer aren't made here: your packed ones, or `finerOf`, as now.
- Level 2 is slow (its coasts are asked of the level below: some seconds a square). Keep your packed squares of level 2, and 3 if there is room.
