# LIFE FOUR: what is done, what isn't, and what came out

The branch is `claude/life-four`, with `main` of 23 December merged in (nothing had to be joined by hand). Nothing of it shows on the site. The story to read is
`YEAR-STORE.md`; every village by itself is in `SEEDS-four.md`; the laws are in `FOOD-LAWS.md`.

## The brief, point by point

**Step 1, the review's eight points: all done.** The first seven each have a claim in `Temp/check-life-store.cjs` that fails when the mend is taken out: a baby born on the road
is carried; nobody is turned away from a "full" store that wasn't; a baby is fed out of the store when the bushes are bare; the same name in two villages is two minds;
a theft is told of a keeper who is at home and old enough; a half-reaped harvest isn't lost or counted twice; the season's line says it counts the seed. The eighth, the
seed figure in `YEAR-FOOD.md`, was counted again and corrected: 28,500 measures, most of it from a few hot villages.

**Step 2, the four laws: all built**, each with its claim.
1. *Eating less to make a store last.* Done, with people reckoning wrong, learning from the winter, and being seen when they take more.
2. *Wild bushes feel the weather.* Done, by the fields' own weather.
3. *A shared store can end.* Done.
4. *They look at the bread first.* Done. The old crowding sum decides nothing about who comes, is born or dies. It is still asked where somebody
   looks at ground and not at bread: an empty village, where to build, where to move. `FOOD-LAWS.md` says why.

**Two faults found in this last session, and mended.** They showed up by going over everybody who starved in the counts with food in reach. Each got a claim that was seen failing first.
- **Carers slept while a small child starved beside food.** Babies died before dawn next to 239 measures of seed. The carer would have fed them by day, but bed
  outweighed it. Now a starving small child gets its carer up, if there is food they would give it.
- **Starving people stopped at a line.** They looked for a bite within 20 tiles of home, but walked 30 to dry fruit. A child of five died with five
  bushes bearing just past the line.

After that, in 60 counted runs, nobody starved with a store they could eat from, and no child was born without two parents.
In the twenty villages as they are now, nobody starved with fruit standing within their walk either.

**Not done, or not proved**
- "Step 1" and LIFE THREE in the tables don't have those two mends. Only the last column was counted again.
- The table of what each law did, one on top of another, is from just before the two mends.
- Eating less and the starved body burning less were never counted apart.
- What nobody does yet is listed at the end of `YEAR-STORE.md`.

## What the twenty villages show
After three years 89 people are left of 152 (LIFE THREE: 92). 136 starved, where 273 starved or died of crowding before. 32 were born, against 51.
**Four villages end with one person: 1, 2, 3 and 5. Ten have three or fewer.** Before these laws no village ended a year with fewer than two.

### Which law does it
Those four villages were run again with one law switched off at a time. The numbers are the people left after three years.

| Village | All laws on | Strangers not asked about the bread | No weather on the bushes | Couples not looking at the bread | The old crowding sum back for who goes or dies | No eating less | Stores never end |
|---|---|---|---|---|---|---|---|
| 1 | 1 | 8 | 7 | 1 | 1 | 2 | 5 |
| 2 | 1 | 4 | 4 | 2 | 8 | 1 | 1 |
| 3 | 1 | 5 | 5 | 7 | 4 | 3 | 5 |
| 5 | 1 | 4 | 6 | 1 | 1 | 1 | 1 |

**Two laws do it together.** Only those two change all four villages.
- **The weather on the bushes empties them.** One bad winter takes nearly everybody. Village 5 is the plainest: nine people, one left by December, whatever else is
  switched off. Without the weather it has eleven after a year.
- **Asking a stranger by the bread keeps them empty.** The one who is left decides alone, and says no. In those four villages 92 strangers asked the last
  person living there, and **all 92 were sent on**. 29 times that person themselves reckoned there was bread enough for two. They said no out of dread.

The other four laws change some of these villages and not others. Every change deals the dice again, so a single village proves little.
So the stranger law was switched off in all twenty:

| | All laws on | Strangers not asked about the bread |
|---|---|---|
| Villages that end with one person | 4 | 1 |
| Villages with three or fewer | 10 | 2 |
| People after three years | 89 | 107 |
| Strangers who came in | 41 | 248 |
| Starved | 136 | 323 |
| Middle village's days of food, third winter | 50.5 | 11.5 |

So that law is what makes the small, lonely villages, and it is also what more than halves the starving. Without it a village fills up again from outside, and they die in its place.

**Nothing was tuned.** These are the laws as written, and Luke can judge what came out. Two things about the law itself, for him to weigh:
- They count only what is in the stores. Somebody alone finds enough on the bushes nearly all winter (one or two lean days in all the time each had been alone), and still reckons
  a second mouth by the bread alone.
- Being alone counts for nothing when a stranger asks. Nobody says yes for company.

## What nobody planned
- **Oswin opened the door.** In Longroad everybody sent strangers on for two years. Then five people died in two days, and twelve days later Oswin, one of the two left, let
  a stranger in, and three more after that. The village was back to seven.
- **Put out for eating too much.** Sable put Orin out on New Year's Eve for taking more than was said. Orin was expecting a child, was given nothing, and took a share anyway.
- **Odo, fourteen, lives alone in village 2** and has sent 13 strangers on.
- **Rations make thieves.** 2,120 thefts in the twenty, against 1,513. People rob a neighbour before they open their own rationed store.
- **Mending two small faults changed whole histories.** Before them Longroad ended its first year with one person. Now it ends it with six.

## The proof
Run on b8f1c915. Only this section and a line of `docs/STATE.md` came after it.
- `npm run verify`: passes (lint, tokens, typecheck, build).
- `npm run checks:changed`: 92 picked, 89 pass. **The three reds are not this lane's.** `main` alone, at the very commit merged in here (8cdf1659), fails all three too:
  - `check-floating-player`: the folded-away player. Red every time on both.
  - `check-starfieldplus-descent`: a pinned print of the ground. Red every time on both.
  - `check-cyclical-prefetch`: it measures memory, and comes and goes. On `main` alone it was red twice in five runs; here it was red in the full run and then green five times out of five.
- The lane's own checks (`check-life-core`, `-food`, `-store`, `-where`): all pass. With the code broken on purpose, 131 ways in the first three, every break is caught.
- `check-life-core` was red after the merge: it didn't know the new things the year tells. It does now. The pinned days in `check-life-food` were restated, because the starving now find bushes
  they used to stop short of.
- `checks:changed` also says a full run is due, because this machine has never had one. The whole suite was not run.
