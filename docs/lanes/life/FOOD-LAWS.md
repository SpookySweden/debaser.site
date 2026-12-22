# The laws of food (LIFE THREE), and where each number comes from

The code is `app/lib/life/core/sim/Farming.ts` and `Sky.ts`; the numbers are in `data/farming.json`. The rule for all of
them: a number is taken from the world or from what was already in the game, never from how many people it saves. No rule here
looks at whether anybody is starving in order to help them. The counts are in `YEAR-FOOD.md`.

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
over each other. A drought is some of them happening to meet. The wild bushes don't feel this weather yet: they go by the
calendar, as before.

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

## Corrected on the way
The first drafts were wrong as laws, and were mended before the count: the ground never drained; children decided who shares a store
and emptied it all summer; a store was opened in August because the nearest bushes were bare, with fifty more a minute further on;
thieves came back all day for crumbs; and just after a harvest the next one was reckoned three weeks off. Dried fruit was added
after the first villages showed that food could only be kept as grain, which isn't so anywhere. It is counted apart in
`YEAR-FOOD.md`, so that what the fields did and what the drying did can be told apart.
