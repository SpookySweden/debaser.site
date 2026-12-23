# LIFE FIVE: what is done, what isn't, and what came out

The branch is `claude/life-five`, cut from `main` (LIFE FOUR was there already). Nothing of it shows on the site. The story to read is `YEAR-DOOR.md`; every village by itself is in `SEEDS-five.md`;
the laws, and where each number comes from, are in `FOOD-LAWS.md`.

## What came out
**The last one in a village isn't left alone any more, and nearly three times as many people starve** (380, against 136 in LIFE FOUR). People let strangers in now, for their hands, their sack or their company:
307 came in, against 41. The bushes and fields can't feed them all through the winter.

One law does it, the stranger as two hands and a sack. With only that one switched off, 110 starve and no village ends with one person. **Nothing was tuned to change this.** Whether it's true to people is for Luke to judge.
Something to weigh: the one at the door reckons how long the bread lasts, and then lets the hands and the kindness outvote it. 147 of the 248 who were let in by somebody were let in by one who did not think it would last the lean months.

## The brief, law by law
All six are built. Each has a claim in `Temp/check-life-door.cjs` that fails when the law is broken.
1. **Being alone.** There was a need for company already. It was full after half a day, it could only send somebody to a friend, and nobody asked it at the door.
2. **They may leave.** Each of the twenty villages is alone in its world, so whoever leaves walks out of the story. In a world with more villages they ask at the next door, and are let in or sent on. That part is proved by the check only, not counted.
3. **A stranger is a mouth, two hands and what they carry.** With offers, and with what the bushes gave last winter. Nobody in the village lies to another yet, so nobody lies at the door.
4. **A winter teaches the next year's work.** Shared stores plan in common.
5. **A claim to the ground.** 51 people who left a store had worked some of its ground; 39 of them were given it.
6. **A cold land's own calendar.** It holds for every land, so hot lands lost a winter that was never theirs.

## Who starved with food in reach, one by one
- **With food of their own, or fruit they could walk to: nobody** in the final count. The first count had six, all with seed of their own in store. They had strayed, and thought only of stores near where they stood. It's an old fault (LIFE FOUR had one such death), and it's mended.
- **Beside a neighbour's store: 18.** Seventeen were under five. A parent who isn't starving yet doesn't beg, ask or steal for a child. I followed three of them hour by hour and it was so each time; the other fourteen I didn't follow.
  It's a gap in the older laws and wasn't in this brief, so I left it alone. It should come next.
- The eighteenth was Mira, 49, in village 19. Mira had been stealing from that store, was refused a place at it, and then kept away from one of its keepers, whom they couldn't stand. They died within two days.
- (Counted: neighbours' stores with more than 30 measures in all.)

## Changed after a first count, and why
- **Hands in January.** Strangers were let in for their hands in months with no work for any. It was wrong as a law. It was mended before the count above.
- **The way home**, as said above. It isn't one of the six laws.
- A reviewer who hadn't seen my reasoning found four faults, all mended before the count: people sent on could still ask at a door after they were gone; a child could belong to two stores; food that somebody meant
  to live on alone was counted as the village's; and a sentence about an easy winter could say the opposite.

## The proof
Only documents changed after these ran.
- `npm run verify` passes.
- `npm run checks:changed`: 92 picked, 90 pass. **The two reds are not this lane's**: `check-floating-player` and `check-starfieldplus-descent` fail the same way on `main` alone, at the commit this branch was cut from (b6cf0f09).
- `Temp/check-life-door.cjs` passes, and all 50 ways of breaking it are caught. So are all 131 in `check-life-core`, `-food` and `-store`. The pinned days in `check-life-food` were restated: the laws they follow have changed.
- The counting tool gives LIFE FOUR's own table back exactly. With all six laws and the way home switched off, four villages (1, 2, 10 and 17) come out with LIFE FOUR's yearly figures.
- A second reviewer read the code (nothing to fix) and the story against the events. The story was wrong about Mira of village 19, and is put right.
- `checks:changed` also says a full run is due, because this machine has never had one. The whole suite was not run.
- `main` has moved on since the branch was cut. The newest of it isn't merged in.
