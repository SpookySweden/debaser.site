# The laws of food (LIFE THREE, FOUR and FIVE), and where each number comes from

The code is `app/lib/life/core/sim/Farming.ts` and `Sky.ts`; the numbers are in `data/farming.json`. The rule for all of
them: a number is taken from the world or from what was already in the game, never from how many people it saves. No rule here
looks at whether anybody is starving in order to help them. The counts are in `YEAR-FOOD.md` (LIFE THREE) and
`YEAR-STORE.md` (LIFE FOUR).

## A measure
One measure is one meal's worth of grain: a fifth of a kilo, and 3 of a heart's 26 pixels. The game's own hunger takes 10.4
pixels a day, so a person living on bread alone eats three and a half measures a day, 255 kilos a year. That is what a grown
person who lives on bread does eat.

## A strip of ground
| Law | Number | From |
|---|---|---|
| Size | 2 by 2 tiles, called a tenth of an acre | what one household can work by hand is counted in tenths of an acre |
| Seed it takes | 30 measures, 6 kilos | about 60 kilos an acre by hand |
| Least seed anybody opens a strip for | 15, half | thinner than that, the reaping isn't worth it |
| What a seed gives back at best, on middling soil | 6 | old hand-tilled grain gave from 3 to 10 for one |
| Work by hand | new ground 18 hours, old ground 12, sowing 1, weeding 4 at worst, reaping with binding, carrying and threshing 13 | about 30 hours for a tenth of an acre by hand tools |
| Warmth to ripen | 1,000 degree-days over 5 degrees | barley |
| What a crop takes out of the ground | a quarter of its goodness; half of what's missing is back in a year of rest | why fields used to lie fallow |
| Soil | 0.5 to 1.3 | the game's own, the same that its bushes grow by |

Weeds, drought, standing water, frost and birds (once it stands ripe) each take a share a day. The unsown gives nothing.

## The weather
Worked out from the seed and the day; nobody rolls for a bad year. The place's own warmth and wetness are the ones its ground
was generated with. Summers and winters lie far apart in a cold land (16 degrees either way at a mean of zero) and hardly at all
in a hot one (2), as on the real Earth. On top of that, dry and wet spells of about six weeks and showers of about a week drift
over each other. A drought is some of them happening to meet. The wild bushes feel the same weather (below).

## A store
| Law | Number | From |
|---|---|---|
| What founders bring | a sack of 60 measures (12 kilos) each | what somebody can carry a long way beside everything else |
| Grain that spoils | about 20% in a year; five times faster if it came in soaking | mice and damp in a plain granary |
| Dried fruit | keeps three quarters of what was picked, and loses about 40% in a year | drying by hand, and moths |
| Drying a bush's worth | half an hour | |
| Wild grass | 2 measures a tuft, in August and September | the tufts already on the generated ground |

Who may eat from it: whoever keeps it, their partner, children, whoever raises them, and their band. When the last keeper dies it
goes to those same people; with nobody, to whoever finds it. Anybody else has to ask, or steal. Stealing goes by the theft rules
that were already there (guilt, who is watching, how desperate).

## A mind
- **What it knows.** Half of grown newcomers come from people who farm (by their name, not a roll) and have 40 to 400 hours behind
  them. Below 40 hours nobody sows. Hours come by doing, and a quarter as fast by watching from close by. Children learn that way.
- **What it believes.** One number: how much a seed gives back. Each harvest moves it halfway to what really came in; a
  neighbour's harvest a little; talk with somebody it likes a little. One who believes a seed only comes back once doesn't sow.
- **What it fears.** One number, dread of the lean months. It grows with every day spent under half a heart and every death by
  hunger in the village, and halves in two years. Founders and strangers arrive with their own; children with none.
- **What it decides.** How many strips to want: the days it dreads, times the mouths at its table, over what it believes a strip
  gives. Then working the land is weighed against everything else it might do, with the same sums as before, and the weight the game gave its
  own work (making armour).
- **Laying by.** Dread again: with more on the bushes than it can eat, it dries fruit for the store. It needs no craft.
- **Sparing the store.** While any bush within a walk still bears, whoever dreads more lean days than the store would last goes to
  the bush. Whoever dreads nothing just eats.
- **The seed.** The surer somebody is that the ground pays, the emptier their heart must be before they touch it: half empty for
  one with no faith in it, a tenth left for one who is sure.
- **Sharing a store.** The one asked decides: how fond they are, how they hold sharing and life, whether the other knows the land,
  how long it would last with one more, and their own dread. No roll.

## Eating less (LIFE FOUR)
| Law | Number | From |
|---|---|---|
| What a body burns as its heart empties | up to 40% less | the Minnesota starvation experiment of 1944 to 1945: after half a year on half rations, men burned about 40% less at rest |
| Shivering | 2% more for each degree of frost, and only as far as the heart is empty | a thin body loses its warmth faster. The size is a guess |
| The emptiest anybody goes beside food | a heart 30% full | the game's own: below it people used to set off to find food |
| Winter, as they know it when they come | 60 to 150 days a year when the bushes don't feed them | two to five months, from mild to cold country |
| What a winter teaches | halfway to what it really was | the same as a harvest |

- **When it's lean.** Every morning at seven: if what hangs on the bushes and what was picked since yesterday would not have fed the people who
  live there, that was a lean day. Everybody counts them for themselves. At the height of summer they know what the winter was.
- **How far each goes.** Each grown-up sets the days the store will hold against the lean days they expect. If it's short, they are
  ready to go hungry by their dread; less with no faith in another harvest; more with a child at the table; more or less by
  what they think of the others there.
- **What is said.** Those who keep the store agree on the middle of it. Nobody cuts a child under 13.
- **What is done.** How far each holds to it goes by loyalty and fondness, and then by how firm they are: the young, the hungry and the unhappy
  give in sooner. Whoever eats well over what was said, and is seen, is remembered for it by those who live by that store.
- **What it costs.** They work slower, are cold in frost, and quarrel sooner (up to twice as readily with an empty heart). Under half a
  heart the older rules take over too: they beg, band together and steal,
  even with their own rationed store beside them.
- They may be wrong, both ways. Once a winter has gone on longer than any they knew, they expect as much again as it has overrun.

## The bushes and the weather (LIFE FOUR)
By the field's own thresholds. In dry ground a bush grows less, the drier the less; in ground that stands in water too, but not while it's asleep in
the cold. What hangs on it is lost at the same share a day that a crop is. A frost hurts it by how much harder it is than that time of year usually
brings there. The usual cold is in the bushes' calendar already.

## A store that ends (LIFE FOUR)
When one of those who keep a store hasn't been able to stand another for a week of mornings, it can't go on. Family counts for as much as it
always did (5). The rest of the table decides by whom they'd sooner keep; if they don't mind, whoever was there first stays. The one who goes takes
the children they are raising. Whoever has kept the store longest says whether they get their share, by the same sums as letting
somebody in. If not, they take it anyway when their need is bigger than their guilt (the theft rules that were there). The strips stay with the store.
Nobody asks to come back to somebody they can't stand, and a housemate's hatred weighs against anybody who asks.
Whoever was put out may still fetch food there for a child of theirs who belongs there by the other parent.

## Looking at the bread (LIFE FOUR)
- **What each knows.** The store they live by. Anybody else's as it was when they last stood beside it, or as a friend told them. It can be out of date.
- **What they make of it.** In the lean months: what's there, for the days they think are left. The rest of the year: what's there or
  the fruit they laid by last year, whichever is more, and what they believe the ground will give over the seed, against the whole of the
  next lean months.
- **A stranger** asks whoever is nearest and awake. That one decides as they would for their own store.
- **A child:** both parents must reckon that it lasts for as much of the winter as they dread it. Somebody who dreads nothing doesn't look.

**What is left of the old crowding sum.** It added up what the ground could feed and compared it with the people. It no longer decides who comes in,
who has a child, or who dies: nobody dies of crowding any more, so whoever would have, now lives or starves. It's still used where
somebody looks at the ground and not at bread: a stranger who comes to an empty village, where in a village to build a house, moving house in hard
times, and which other village to walk to. And two gates stay: nobody moves in and no child is conceived while somebody there is starving
with nothing in reach, because that can be seen; and only people who are looked after have children. Where there are several
villages, somebody nobody looks after sets off for another once the lean months are on and they don't think the bread will last them.

# LIFE FIVE: the stranger at the door

Where a number below is a guess, it says so. None of them was changed after a count.

## Being alone
There was a need for company already, and it didn't speak at the door for three reasons. It was full after half a day without a word, so one alone for two years needed
people no more than one alone since breakfast. All it could do was send somebody to a friend, and there was none. And nobody asked it when a stranger came. It
stays, as the need of a day. The new one is slow.

| Law | Number | From |
|---|---|---|
| How it grows | half of it is there after 15 days with nobody to speak to | 15 days is where the United Nations' rules for prisons say solitary confinement becomes prolonged |
| By who they are | twice as fast in the most loyal, half as fast in the least | the size is a guess |
| How it eases | half of it goes in 5 days of company | a guess: slower than one talk, quicker than it came |
| At the door | up to 0.5, as much as the worst doubt about the bread | the two needs are set equal, on purpose |

It also makes them walk up to twice as far for company, go to somebody who isn't a friend yet, stay up to twice as long, talk more readily, and go to their dead
oftener. A stranger at the door is somebody to speak to, whatever the answer.

## Leaving
Only whoever is the last grown-up in a village can shut the door, or two with nothing in store. Every morning they weigh it. **What pulls:** being alone, and bread that
won't last. **What holds:** a grave, by its hold on them; a field sown, by their faith in it; bread, by how they dread being without; the road, by half their dread, or all of
it in the lean months. After a week of mornings that all say go, they go. The week is the one it takes to end a shared store. Nobody leaves for less than
the 0.2 it takes to say yes to anything.
- **They carry** a sack of 60 measures each, the same as a founder brings. Half is seed if they know the land.
- **Two who are each other's** go together or stay together. Small children go along.
- **Where to.** To the nearest other village, if this world has one. They ask at the door as any stranger does, and go on if they're refused. With no other village they walk out of
  the told world, and what becomes of them isn't known. The twenty counted villages are all alone in their worlds.

## A stranger
| Law | Number | From |
|---|---|---|
| What they still have with them | anything up to a sack | they set off with a sack, and have been eating |
| Their heart | 30 to 100% full | 30% is where people here set off for want of food |
| A small child along | about one in six | a guess |
| Two hands | 0.15, times how strong they look; half of a pair is taken up by a child | the weight "they know the land" already had |
| Knowing the land | 0.15, or half that if the one asked knows nothing of it | the same |

- **Offers.** After a plain no they offer their seed, then their work, then to live by no store. The last is offered only by somebody who doesn't dread the lean months much, or is weak.
- **In the cold months** there's no work for two hands. They count only as far as the bread would last until there is.
- **The bushes.** Whoever has seen the cold months through remembers what the bushes gave: all that was picked, and what still hung at the end. That is shared out over every mouth.
  They use the same knowledge when they think of having a child.
- **Lies.** Nobody in the village lies to another yet, so nobody lies at the door.
- **A child on the arm** is a second life to one who holds that life matters, and a second mouth.
- **Whoever could go themselves** fears less for the bread, by up to half.

## What a winter teaches
When the lean months are over, each looks back. Whoever starved lays by up to twice as much for the next, and whoever only feared to, up to half as much again. One winter teaches once,
by the worst of it. After an easy one half of what was learned is forgotten, and those who dread little lay by less than before (down to half). That is the days they plan for:
strips, seed kept back and fruit dried all follow from it, as far as hands, seed and faith go. Nobody plans for longer than a year, and nobody
walks more than twice as far. The halves are the same half that a harvest or a winter always counted for. People who share a store come to the middle of what each would do,
and each works to that as far as they hold to what is said, just as when they eat less together.

## The ground they worked
A strip belongs to whoever leaves if more than half of the hours in it were theirs. The one who speaks for the store decides by the same sums as over the food, with one difference: somebody who
holds that everybody should keep their own lets them have it for that very reason. A grudge can outweigh it, and that is remembered. What was reaped already stays.

## A land's own calendar
The seasons the bushes grow by were written down for a mild land (a yearly mean of 10 degrees, as in north-west Europe). Plants grow from 5 degrees up, the same line as barley's. Any land's growing days are now laid
over the mild one's growing days, from midsummer outwards, and its cold days over the cold ones. In Longroad (2 degrees) spring comes five weeks later and
autumn five weeks sooner. A land that is never cold never sleeps, so hot lands gained by this.

## Found by looking at who starved
- **They didn't know the way home.** Somebody who had strayed far for food thought only of stores within a walk of where they stood, and starved with 190 measures of their own at home. One death in LIFE FOUR's
  count had the same cause. Now whoever lives beside a store can always go back to it.
- **Two hands in January.** In the first count strangers were let in for their hands in months when there's no work for any. That was wrong as a law, and is mended as said above.

## Corrected on the way
The first drafts were wrong as laws, and were mended before the count: the ground never drained; children decided who shares a store
and emptied it all summer; a store was opened in August because the nearest bushes were bare, with fifty more a minute further on;
thieves came back all day for crumbs; and just after a harvest the next one was reckoned three weeks off. Dried fruit was added
after the first villages showed that food could only be kept as grain, which isn't so anywhere. It is counted apart in
`YEAR-FOOD.md`, so that what the fields did and what the drying did can be told apart.

In LIFE FOUR, too, some first drafts were wrong as laws, and were mended before the count:
- **Winter was counted twice.** Nothing grew in frost, and every frost stripped the bushes, on top of a calendar that already gives a bush a quarter of
  its summer pace in winter. All seven founders of Longroad were dead in three weeks. The death was not the reason to change it, but it is how the
  mistake was found. The same went for wet ground in winter, when roots sleep.
- **A marriage ended over one bad day.** It takes a week now, and family counts.
- **People moved back in** with somebody they couldn't stand, three days later, again and again.
- **One good morning** ended the lean months. Now the last week counts.

And two more, found when the finished laws were counted again, by looking at everybody who starved with food in reach:
- **A carer slept while a small child starved beside food.** Going to bed outweighed feeding, so babies died before dawn next to 239 measures of
  seed. Now a small child who is starving gets whoever raises it up, at the same line at which hunger wakes a grown-up, if there is food they would give it.
- **The starving stopped at a line.** People looked for a bite within 20 tiles of home, but walked 30 to dry fruit. A child of five starved with
  five bushes bearing just past that line. Whoever is starving now goes all over the village's own ground, day or night.

# LIFE SIX: a child's hunger, and one's own word

No new number was made up: each one below was already in the game. None was changed after a count.

## A child's hunger is its carer's hunger
Whoever raises a child (and either parent in the village) feels its want as their own, before their own heart is low.

| What | How | From |
|---|---|---|
| How hungry it feels to them | the same line as their own: nothing at 55% of a heart, all of it at 12% | hard times' own curve |
| How close they are | their own child or their own blood: wholly (0.9 to 1). Somebody else's child they raise: by their fondness for it, and by how they hold life and sharing | the sums by which a child is taken in |
| Who they are | a loyal one feels all of it; one who holds to nobody, half as much | loyalty counts as much here as in holding to what a table said |
| When it isn't felt | while they or the child have food on them, or there is food for the child the usual way (a bush by the door, their own store) | the test their own hunger goes by |

- **Feeding comes before their own lesser hunger.** A child's hunger weighs as their own would, as far as it is theirs, against eating the food themselves: the same weight and curve as their own eating.
- **What is in their hand is the child's first.** While a child of theirs is hungry with nothing, they don't give it away, share it or get asked for it, as when they are hungry themselves.
- **Then hard times are open to them** for the child: looking farther, moving, trading, asking, stealing, banding together, asking to live by a store. Guilt, grudges and refusals work as they did.
- **Asking a neighbour for a child** is also asking somebody with nothing in their hands but a store. They give one measure of it, never the seed, and in the lean months by that much less readily as their store falls short of them.
- **Whoever is asked** adds what a life is to them: up to 0.2 likelier, the weight a life has in letting somebody share a store. One to whom a life is nothing gives as they would to anybody.
- **Asking to live by a store**, the children count: more lives in the balance, and more mouths against the bread, as at the door.
- **At night**, a carer is up for a starving child when what they feel for it is as sharp as what would wake them for themselves.
- **A carer may fail.** They may not care enough (another's child they aren't fond of, or no loyalty), may be refused, may hold taking to be wrong, may be asleep, too far, or too late.

## A ration is a promise to oneself
Somebody hungry whose own store is shut to them weighs opening it against robbing. Two things shut it: a ration, and a store with only the seed in it, not yet to be touched.
- **What opening it costs:** how short they think the store will fall of the lean months, times how far they were ready to go hungry so it wouldn't. At a table they share, how far they hold to what was said counts if that's more, and the others' eyes count as a watcher's do at a theft.
- **What it gives:** food, surely. Like guilt, the cost weighs less the more desperate they are.
- **It comes to mind first:** they rob only if robbing still looks the better. Then the log says why: taking doesn't trouble them, the others at the table would see them at it, or their own has to last.
- **Until the morning.** A new morning is a new promise.
- **A child** was never held back by a ration. The seed could keep them from it, so the same choice is open for a child's sake.

**What the count showed about this one:** under LIFE FIVE's laws, what people left shut while they robbed was, in the four villages looked at, always the seed, never a ration. See `REPORT-six.md`.
