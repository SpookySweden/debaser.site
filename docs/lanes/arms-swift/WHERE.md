# Where the time goes, from 26,000 light-years to a sun
Code `2a492b6bf`, 600 x 323, plain Node 22, one rented computer with nothing beside it. The three casts of `Temp/the-sky/cast/` (young: 21 minutes into the hour, grown: 28, old: 42), rolled out and in, five pictures a roll at 30 a second, one round after one that isn't counted.
Bench: `node Temp/arms-swift/where.cjs young|middle|old`. **Times in ms: middle / one in twenty / slowest.** The bar: 14 / 18.5 / 35.

**The stopwatch is true** (`prove.cjs`): 3 ms of waiting put into one part show as 3.01 in that part, 2.76 in the whole picture (noise 0.3); between two pictures the clock goes by exactly what it is told; the parts by name add up to 99 in 100 of the picture.

| Light-years off | Young | Grown | Old |
|---|---|---|---|
| over 9,000 | 18.5 / 25.5 / 31 | 23.8 / 31.3 / 35.4 | 11.7 / 15.0 / 16 |
| 9,000 to 2,500 | **22.8 / 29.5 / 34** | **21.9 / 25.0 / 26** | 12.0 / 13.6 / 16 |
| 2,500 to 1,000 | **22.6 / 27.8 / 28** | **22.3 / 25.0 / 26** | 16.1 / 17.1 / 18 |
| 1,000 to 125 | **22.7 / 25.0 / 28** | 18.1 / 25.3 / 27 | 14.9 / 17.7 / 18 |
| under 125 | 6.7 / 8.5 / 9 | 7.1 / 12.5 / 13 | 6.7 / 9.1 / 9 |

**The grown galaxy is over the bar too.** The report before had 11 to 13 for it. Its bench drew each picture twice and timed the second, when nothing had moved, and it had no helper for the gas, so the galaxy wore its smooth maps. Here each picture is drawn once, in motion, with the gas in.

## The parts, by name (mean ms a picture)
| Part | Young 9,000-2,500 | 2,500-1,000 | 1,000-125 | Grown 9,000-2,500 | 2,500-1,000 | 1,000-125 | Old 2,500-1,000 |
|---|---|---|---|---|---|---|---|
| **Dark lanes and rose clouds** (one kernel) | **10.0** | **9.7** | **8.4** | **6.5** | **4.2** | **3.8** | 0.7 |
| ...laid on the page | 0.6 | 0.6 | 0.5 | 0.6 | 0.3 | 0.3 | 0.2 |
| The disc's light, sun by sun ("the light") | 2.8 | 2.1 | 1.2 | 2.6 | 2.0 | 1.3 | 1.3 |
| Smooth glow, laid on the page | 1.8 | 1.9 | 2.0 | 2.0 | 2.0 | 2.0 | 1.9 |
| Smooth glow, worked out | 0.9 | 1.0 | 1.1 | 1.1 | 1.4 | 1.3 | 1.3 |
| Single suns of the arms | 2.2 | 1.8 | 1.2 | 2.6 | 2.5 | 1.6 | 3.0 |
| The near ways' band, its suns and dust | 0 | 1.6 | 2.9 | 0 | 2.0 | 2.8 | 1.6 |
| The galaxy's glowing clouds (NEBULAE) | 1.6 | 0.3 | 0.3 | 0.5 | 0.3 | 0.4 | 0.2 |
| Afterglow, bloom, wisps, the rest | 3.4 | 4.4 | 5.0 | 4.0 | 5.5 | 5.0 | 6.0 |

## What the clouds' kernel does
Of the young galaxy's 10 ms, 7.4 go to asking how a cloud is torn, 2.5 to laying it on the dots. Nearly all of it is dark clouds; the rose ones are 0.4. At 2,500 to 1,000 there are 41 clouds: 150,000 places asked for 194,000 cells, and laid over the window **17 times**.

## What is worked out that nobody sees
1. **All of it again while nothing moves.** At rest the camera is the same to the last digit in 20 of 20 pictures, and the clouds are worked out anew in each: 6 to 12.5 ms young, 3 to 6.5 grown. The arms' suns too (1.5 to 3).
2. **Clouds that hide next to nothing, asked as finely as those that hide all.** Come close, a cloud gives way so that one can see: at 1,000 to 125 light-years **3.7 of 8.7 ms go to clouds that take less than an eighth of the light behind them**, and 1.0 more to those under a quarter. At 2,500 to 1,000: 3.3 of 10.
3. **A third to a half of the places asked have no cloud at all** (33 to 48 in 100): that is known from the great folds, but the small ones are asked first.
4. **Each cloud is laid twice,** once on each of its two shelves, also where no other cloud stands between.
5. **Suns of the disc's light:** 14,500 to 23,000 asked a picture, 5,700 to 11,600 stand in it. Of the arms' suns 37,000 asked, 2,000 to 10,000 on the list.
6. **Cells behind clouds** that let less than a tenth by: 54 in 100 at 9,000 to 2,500, 40 at 2,500 to 1,000. The glow is laid on all of them first (1.9 ms).

## The order
The clouds first: at rest (1), then by how much they hide (2), nothing there (3), once and not twice (4). Then the disc's light (5), then the glow's laying. The band is its lane's: what it costs stands above.
