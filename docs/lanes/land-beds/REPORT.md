# THE LAND'S BEDS: report
Branch `claude/land-beds`, from `claude/land-bones` (685c7945) with `main` merged in. Switch `GROWN.pile` in `grown/pile-switch.ts`, off. It needs `GROWN.deep` and `GROWN.bones`.

## 1. One wall and one table (`stills/1-wall-and-table.png`; the same stands without beds: `stills/0-before.png`)
From 15 km, 3 km, 300 m and from the foot, sun 10 degrees high from the side. Left the dry high land, right the green mountains.

**Kept:** the bare land under the beds, to the last bit: rivers, their lines, ways, water and depth (39 pieces at the two places, `Temp/land-beds/same.cjs`). Nothing grows from the beds.
**Better:** in the dry land, where there was an empty plain, one table with a whole top, one crisp rim some 40 km long, a wall of 250 m, a paler foot of loose stone, side canyons cut back into it by its own water, no two alike.

### What isn't right
1. **The green wall is restless from 3 km.** Its bands are of unequal height now, but between them the gullies of the bare land still show as flecks. From 15 km some four bands can be counted.
2. **By great rivers the canyon walls have a small sawtooth** (left, 3 km and 300 m): the river's own line goes in steps of a sample there.
3. **Upright folds in the walls look a little alike** from 300 m. Not measured yet: that is the next push.
4. **The mean over 25 km** holds to 1 in 100 of the land's spread at most windows of the green place (0.1 to 0.7), but not in the dry one: 1 to 4 in 100, 7 at the worst (`means.cjs`).
5. **Who reads rivers still gets the heights from before the beds.** Lesser rivers have to be lifted and lowered with their ground. Not done.
6. **Cost:** some 15 to 60 ms a piece more in the usual case, up to 125 seen, on a busy machine with cold code. The bound is 40. Not measured properly yet.
7. Off, the land is meant to be as before; the bones' own check for that hasn't been run on this branch yet.

### How it is built, and why
- `grown/pile.ts`, asked once in `deep.ts` where a height is final. A piece keeps the bare height for finer land to grow from, and hands out the bedded one. So no level lays beds on beds.
- A wall follows a CALM height, not every gully: following the gullies is what made rows of windows. Spurs and bays come from the land's own valleys and from four waves of unequal length, strong here and nearly absent there.
- What the beds take is measured where a level first lays them and given back over some 25 km.
- Lesser rivers don't hold the beds down; one with 12 square km of full rain does, and lies as deep as it did.

### For THE LAND'S BONES
**Old ice lies on the two places everybody is asked to look at.** `Temp/land-bones/lib.cjs` opens the land with ice; then the dry place (21 degrees at the sea, 1,500 m up) is a smooth cap: 25,389 of 25,600 samples of its PARISH piece say ICE. The geography bench has no ice, and its figures are from the land without. So this lane looks without ice. Ice there is a fault of its own, not looked into.
