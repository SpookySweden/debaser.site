# LIFE SIX: what is done, what isn't, and what came out

The branch is `claude/life-six`, cut from `main` (4f077a5e3). Nothing of it shows on the site. The story to read is `YEAR-CHILD.md`, with the table; every village by itself is in `SEEDS-six.md`; the laws, and
where each number comes from, are in `FOOD-LAWS.md`.

## What came out
- **Children no longer starve beside a neighbour's store**: 1 in twenty villages over three years, against 18 (LIFE FIVE's laws with other luck: 17 to 29).
- **Fewer under-fives starve**: 65 against 82 (with other luck 65 to 78, against 82 to 97).
- **As many people starve as before** (389 against 380). The difference is no bigger than luck.
- **Fewer people rob while their own food sits there**: 1,667 thefts of that kind against 2,261.
- **Longroad's year is worse than last time**: eight starve, where it was two. It is one village and one run of the dice.

## Both laws, built
1. **A child's hunger is its carer's hunger.** Felt on the carer's own scale, times how close they are (their own or their own blood: wholly) and who they are (the disloyal feel less). Then:
   feeding comes before their own lesser hunger; what is in their hand is kept for the child; they ask (a neighbour's store too), trade, steal, band or ask to share a store; the one asked adds what a life
   is to them; they are up at night for it. A child that begins to starve says in the log who raises it and, if its hunger isn't wholly theirs, why.
2. **A ration is a promise to oneself.** Somebody whose own store is shut to them, by a ration or because only the seed is left, weighs opening it against robbing, and the log says why when they rob first.

## One thing to judge, and one settled
- **The seed, not the ration.** The law was asked for rations. Under LIFE FIVE's laws, of 2,261 thefts by people with food of their own, 2,260 had only seed corn. So the law covers the seed too. The ration half
  fired once in the whole count. `--off seed` gives the numbers without the seed half: the same as with the law off.
- **A shared store is weighed, not protected.** It can still be opened past the ration, or into the seed, without asking: it costs more (how far they hold to what the table said) and the others' eyes count.
  The coordinator judged this right as it is. It happens in the story: Oswin, Gale and Pell each open a store they share, asking nobody.

## Who starved with food in reach, one by one
- **With food of their own, or fruit they could walk to: nobody** in this run (one in each of two of the three other-luck runs; one in one of LIFE FIVE's).
- **Beside a neighbour's store: one.** Dagny, 1, village 17, day 320. Orin, raising them, was at 15% and far out from the village, over 900 px from every store.
- **LIFE FIVE's seventeen small children**, each lived again from three days before with the new laws on (`scripts/life-again.cjs`): eight live (villages 2, 5, 8 NILS, 11 IVO, 12, 13 EDNY, 17, 18). Nine
  starve 2 to 26 days later (3, 4, 8 TOVA, 8 ROWAN, 11 DAGNY, 13 THANE, 19 TOVA, 19 SIGNE, 88). All nine: no store in the village had anything left.

## Changed after a first count, and why
None of these is a number.
- **Feeding lost to the carer's own mild hunger.** A three-year-old starved while whoever raised them had some 400 measures to hand. The child's hunger now weighs as the carer's own would.
- **Carers gave bread to neighbours while their own child starved.** Food in hand is now the child's first.
- **The seed for a child.** A carer with only seed robbed before opening it for the child.
- A first fresh review found three faults, all mended: an opened seed was still spared while bushes bore; a child's bread could be asked away; "sooner than another's" was said with nobody to take from.
  And four small ones (which child wakes them, who comes along to a shared store, the seed in a store only the child belongs to, a cause on the record).

## The coordinator's three additions (`scripts/life-count.cjs`, in its table)
- **A plan is not a deed.** Feed a child: taken up 114,176, finished 101,719, given up 11,045 (the child had food by then 7,703; none to be had or found 3,342). Taking for a child: 1,010 and 781. Asking for a
  child: 81 and 47. Proof that a goal never finished shows: with `--off nofeed`, village 88 takes up 698 feedings and finishes none.
- **On a limit.** No value sits on -100 or 100 more than 0.7% of the time. A carer's closeness is wholly theirs 99.1% of the time (nearly everybody raises their own child), and the child's hunger wholly
  theirs 90%: "who they are" only takes something off the disloyal, and nothing adds for the loyal.
- **How much is luck.** Each of LIFE FIVE and LIFE SIX run again three times with rolls thrown away at the start: the spreads are beside the table in `YEAR-CHILD.md`. LIFE FIVE's 380 against LIFE
  FOUR's 136 is far outside its spread (380 to 418).

## Found, not mended
- Somebody turned down by a band asks again at once, over and over (540 times in the count). Older than this round.
- A few still starve wandering far from the village.

## The proof
- `Temp/check-life-child.cjs`: a claim for each law and each mend, every planted bug caught. The older life checks and their planted bugs pass.
- Restated, with the reason beside each: the pinned days in `check-life-food`, and the night claim in `check-life-store` (a carer is now up for a starving child food or none).
- With the two laws off, the count gives LIFE FIVE's table back village for village (20 of 20).
- `npm run verify` and `checks:changed`: run on GitHub on the last commit; the result is in the hand-over.
- `main` may have moved on since the branch was cut. Nothing under `app/lib/backdrops/` changed.
