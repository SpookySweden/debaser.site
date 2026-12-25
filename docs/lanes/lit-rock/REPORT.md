# LIT ROCK: report

Kept: the gorge's place, its heights, rivers, floor and the dark wall opposite. Better: its sunny wall is pale rock again, in pieces, from 3 km down to 143 m.

`stills/1-gorge-3km-700m-143m.png`: left the base below, right now. Sun 10 degrees up, the country's evening.

## What isn't right yet
1. The coarse land (over 97 m a sample) still promises by the old sums. That is step 3.
2. No rubble, no beds yet (steps 2 and 4).
3. On the floor at 143 m some wood to the right of the river became meadow: how much wood there is was told above, and it is dealt anew.
4. The proofs of the brief aren't written yet; so far only `Temp/lit-rock/walls.cjs` counts both walls.

## The base this branch stands on, and why it isn't only `claude/country`
`claude/country` and `claude/round-ground` had both rewritten how land is chosen and drawn. `claude/the-line-waiting` (the line with the record 989818ace, the map and the calm meadow, held back for just this lane's mend) had most of that joined already. So: `country` + `the-line-waiting` + `round-ground` + `main`. Joined by hand in `round.ts`, `squares.ts`, `words.ts`, `choose.ts`, `land-helper.ts` and `Temp/round-ground/stage.cjs`: country's changes were carried over one by one, the height law (`standAt`) went into the new choice (`within`, `nearest`, `moved`, `leave`), and a helper's square carries the calm ground. **The country's and the line's own checks haven't been run over that join yet.**

## The law (`grown/leads.ts`, `bareAt`, `hangsAt`, `wallsOf`)
Rock is told first, by how steep the hillside is and which way it looks; wood takes its share of what is left. Soil lets go at 0.5 in the sun and 0.75 in shade, as the brief has it, of the ground under one's feet. Read over 48 m a third of the ground is over those at 0.4 and 0.58 (measured, `Temp/lit-rock/fine.cjs`), and from a third on it is told as rock, in one piece.

## Lines touched in shared files
- `round/paper-country.ts`: the import of `rockWords`, the word itself before `lightOf`, one line before the three lights: `rockInk`.
- `round/words.ts`: the import of `ROCK_NEAR`, and in `skinF` where a kind's ink is taken: `kind == 8`.
