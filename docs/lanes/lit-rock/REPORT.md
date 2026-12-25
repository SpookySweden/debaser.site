# LIT ROCK: report

Kept: the gorge's place, its heights, rivers, floor and the dark wall opposite. Better: its sunny wall is pale rock again, in pieces, from 3 km down to 143 m.

`stills/1-gorge-3km-700m-143m.png`: left the base below, right now. Sun 10 degrees up, the country's evening. `stills/2-*`: with rubble, and the wall four times enlarged (143 and 700 m). `stills/4-*`: with beds.

## What isn't right yet
1. The coarse land (over 97 m a sample) still promises by the old sums. That is step 3.
2. Rubble isn't told above 24 m a sample yet, so there it only comes near (step 3). Beds are drawn by the country's hand only; the line's own drawing (cells under 1.2 m) has rock in one ink.
3. On the floor at 143 m some wood to the right of the river became meadow: how much wood there is was told above, and it is dealt anew.
4. The proofs of the brief aren't written yet; so far only `Temp/lit-rock/walls.cjs` counts both walls.

## The base this branch stands on, and why it isn't only `claude/country`
`claude/country` and `claude/round-ground` had both rewritten how land is chosen and drawn. `claude/the-line-waiting` (the line with the record 989818ace, the map and the calm meadow, held back for just this lane's mend) had most of that joined already. So: `country` + `the-line-waiting` + `round-ground` + `main`. Joined by hand in `round.ts`, `squares.ts`, `words.ts`, `choose.ts`, `land-helper.ts` and `Temp/round-ground/stage.cjs`: country's changes were carried over one by one, the height law (`standAt`) went into the new choice (`within`, `nearest`, `moved`, `leave`), and a helper's square carries the calm ground. **The country's and the line's own checks haven't been run over that join yet.**

## The law (`grown/leads.ts`, `bareAt`, `hangsAt`, `wallsOf`)
Rock is told first, by how steep the hillside is and which way it looks; wood takes its share of what is left. Soil lets go at 0.5 in the sun and 0.75 in shade, as the brief has it, of the ground under one's feet. Read over 48 m a third of the ground is over those at 0.4 and 0.58 (measured, `Temp/lit-rock/fine.cjs`), and from a third on it is told as rock, in one piece.

**Rubble** (`RUBBLE` in `leads.ts`): told once, at 24 m a sample. From a slope that lies back (0.24 to 0.6 over 48 m) one goes up the hill, 150 m at the most: is there a face, and is it as high as that? Then a fan lies there, begun at the foot of a gully, broader the farther down. Level 7 is dealt it.

**Beds** (`bedsOf`, `hardIn` in `round/rock-words.ts`): the law of `Temp/geography/beds.cjs` (322043786), by METRE's own pile. Rock in a hard bed is a number of its own among the ground's inks (15, free on the map), so its edge is as crisp as every other; a bed is told where it is a sample and a half wide. A tenth lighter and darker, gone from 20 to 60 m a cell.

## Lines touched in shared files
- `grown/shares.ts` (`deal`): `walls` has a fifth part, rubble; `loose`, `scree`, and the sums that count them. Nothing else in it.
- `round/paper-country.ts`: where the calm ground gets its ink, `rubbleOr`: number 14 of the ground's inks, which the map has free, is rubble; `bedOr`: 15 is a hard bed. `countryOf` takes `hard` as a last, optional word.
- `Temp/round-ground/stage.cjs`: hands `hard` over (`Temp/lit-rock/beds.cjs`). `Temp/land-record/record.cjs`: its last line also gives `L` and `world`.
- `round/paper-country.ts`: the import of `rockWords`, the word itself before `lightOf`, one line before the three lights: `rockInk`.
- `round/words.ts`: the import of `ROCK_NEAR`, and in `skinF` where a kind's ink is taken: `kind == 8` and `kind == 18`.
