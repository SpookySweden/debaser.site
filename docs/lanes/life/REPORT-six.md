# LIFE SIX: what is done, what isn't, and what came out

The branch is `claude/life-six`, cut from `main` (4f077a5e3). Nothing of it shows on the site. The story to read is `YEAR-CHILD.md`, with the table; every village by itself is in `SEEDS-six.md`; the laws, and
where each number comes from, are in `FOOD-LAWS.md`.

## What came out
- **Nobody starves beside a neighbour's store** in twenty villages over three years, against 18 (with other luck: 0 to 1, against 17 to 29).
- **Fewer under-fives starve**: 63 against 82 (63 to 71, against 82 to 97).
- **As many people starve as before** (364 against 380): no bigger than luck.
- **Fewer people rob while their own food sits there**: 1,249 thefts of that kind against 2,261.
- **Worse: fewer children are born**, 33 against 40. That comes with the child law (45 with it off). Not traced why.
- **Longroad's year is much worse**: fifteen starve, where it was two. One village, one run of the dice.

## Both laws, built
1. **A child's hunger is its carer's hunger.** Felt on the carer's own scale, times how close they are (their own or their own blood: wholly) and who they are (the disloyal feel less). Then:
   feeding comes before their own lesser hunger; what is in their hand is kept for the child; they ask (a neighbour's store too), trade, steal, band or ask to share a store; the one asked adds what a life
   is to them; they are up at night for it. A child that begins to starve says in the log who raises it and, if its hunger isn't wholly theirs, why.
2. **A ration is a promise to oneself.** Somebody whose own store is shut to them, by a ration or because only the seed is left, weighs opening it against robbing, and the log says why when they rob first.

## One thing to judge, and one settled
- **The seed, not the ration.** The law was asked for rations. Under LIFE FIVE's laws, of 2,261 thefts by people with food of their own, 2,260 had only seed corn. So the law covers the seed too. The ration half
  did nothing in the final count. `--off seed` gives the numbers without the seed half: the same as with the law off.
- **A shared store is weighed, not protected.** It can still be opened past the ration, or into the seed, without asking: it costs more (how far they hold to what the table said) and the others' eyes count.
  The coordinator judged this right as it is. It happens in the story: Oswin, Gale and Pell each open a store they share, asking nobody.

## Who starved with food in reach, one by one
- **With food of their own: nobody.**
- **Near bearing bushes: one**, Kestrel, 2, village 2, day 741. Whoever raised them had gone at nine the evening before, nobody took Kestrel in, and a two-year-old can't pick. (With other luck one or two of these;
  one in one of LIFE FIVE's runs.) Three like it in an earlier count led to two of the mends below.
- **Beside a neighbour's store: nobody.**
- **LIFE FIVE's seventeen small children**, each lived again from three days before with the new laws on (`scripts/life-again.cjs`): eight live (villages 2, 5, 8 NILS, 11 IVO, 12, 13 EDNY, 17, 18). Nine
  starve 2 to 20 days later (3, 4, 8 TOVA, 8 ROWAN, 11 DAGNY, 13 THANE, 19 TOVA, 19 SIGNE, 88). All nine: no store in the village had anything left.

## Changed after a first count, and why
None of these is a number. Each was found by following somebody who starved, or by a fresh reviewer.
- **Feeding lost to the carer's own mild hunger**, and, below half a heart, hunger overrode the choice, so the carer ate what they had taken for the child. A child emptier than its carer is now fed first, except as below.
- **Both very low, it was a coin toss**, so an emptier carer gave food away and then took it back out of the child's hand. The child's hunger now counts only where it is the sharper, and nobody takes from their own hungrier child.
- **Carers gave bread to neighbours while their own child starved.** Food in hand is now the child's, and can't be asked away or left at a grave.
- **An opened seed or ration was still spared while bushes bore**; a carer with only seed robbed before opening it for the child; "sooner than another's" was said with nobody to take from.
- Small ones: which child wakes a carer, who comes along to a shared store, the seed in a store only the child belongs to, a cause on the record when a child begins to starve.

## The coordinator's three additions (`scripts/life-count.cjs`, in its table)
- **A plan is not a deed.** Feed a child: taken up 125,108, finished 110,147, given up 12,074 (the child had food by then 8,377; none to be had or found 3,697). Taking for a child: 870 and 674. Asking for a child: 66 and 36.
  Proof that a goal never finished shows: with `--off nofeed`, village 88 takes up 698 feedings and finishes none.
- **On a limit.** No value sits on -100 or 100 more than 0.7% of the time. A carer's closeness is wholly theirs 97% of the time (nearly everybody raises their own child), and the child's hunger wholly theirs 92%:
  "who they are" only takes something off the disloyal, and nothing adds for the loyal.
- **How much is luck.** Each of LIFE FIVE and LIFE SIX run again three times with rolls thrown away at the start: the spreads are beside the table in `YEAR-CHILD.md`. LIFE FIVE's 380 against LIFE
  FOUR's 136 is far outside its spread (380 to 418).

## Found, not mended
- **"Child first" doesn't always hold.** A carer who already has a food errand of their own under way finishes it, and once feeding is given up (after 30 minutes) they eat. Village 88, 30 March: Oswin (12%) sets out to
  feed Fenn (8%), eats at 19:37 with nothing given to Fenn, and at 22:36 Fenn takes berries from Oswin. Found by the last review; mending it means counting everything again, so it was left and said.
- Somebody turned down by a band asks again at once, over and over (164 times in the count). Older than this round.
- A starving grown-up still takes out of their own child's hand when the child is the better fed. Older than this round.
- The ration half of law 2 did nothing in this count: what people held back was always the seed.
- A few still starve wandering far from the village.

## The proof
- `Temp/check-life-child.cjs`: a claim for each law and each mend, every planted bug caught. The older life checks and their planted bugs pass.
- Restated, with the reason beside each: the pinned days in `check-life-food`, and the night claim in `check-life-store` (a carer is now up for a starving child food or none).
- With the two laws off, the count gives LIFE FIVE's table back village for village (20 of 20).
- `npm run verify` and `checks:changed`: run on GitHub on the last commit; the result is in the hand-over.
- `main` may have moved on since the branch was cut. Nothing under `app/lib/backdrops/` changed.
