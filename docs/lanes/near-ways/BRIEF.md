# NEAR WAYS: from among the suns to a world's first air, every stretch a place

From `main` when you start; merge it whenever it moves. The bench is `origin/claude/think-near-ways-1225` (never merge it: read it, take what is right, leave the rest). One switch, `NEAR_WAYS.on`, **off**, with a part for each of the four below, so each can be looked at alone.
Read first: `docs/omega-files.md` (which file for what), `starfieldplus/near-ways.ts` on the bench, `docs/lanes/the-posts/`, `docs/lanes/round-ground/` (it begins where this ends, at about 400 km).

**What is seen:** rolling on from the crowd of suns, the galaxy falls back and stays behind as the band of a night sky. One point of light ahead grows with every roll. It opens into a tilted disc of dust with lanes in it. One goes through its plane, it closes round on every side, and a world comes out of it: a point, a half-lit ball, a horizon. The same way back out.

**The rule for each stretch:** wherever a hand stops rolling, the picture is as good as before and after it, and says where one is. Everything seen is matter or light that is there, at its size. Nothing comes or goes at once; no mode, no key.

## What is wrong today (measured on `main` 2af9501cf, 600 x 323, three suns: young and blue, like ours, old and red)
| | Measured | Cause |
|---|---|---|
| **1. System to world** | one roll: 95.8 million km to 0.1 million. Flown to by a click, the world is under one cell for about 7 of 8 seconds, then 2 to 40 to 60 cells in under a second | `hands-picks.ts` `wheelAt`: a world under the pointer is a flight. `step-visit.ts` `roundSun`: paced by the distance from the sun, not from the world |
| **2. The gulf** | some thirty rolls, one glow, and it shrinks on the way in: 49 cells to 33 | `draw-systems.ts` `SUN_ABOUT`, `bloom.ts` `part.within`, `whereabouts.ts` `bloomStretch`: a share of the distance. `draw-behind.ts` `NIGHT_BODY` puts the galaxy out with nothing in its place |
| **3. The system** | dotted paths, no matter in the plane | nothing draws it |
| **4. A world's colour** | at 5 cells' radius an ice world goes from (146, 178, 161) to (145, 128, 250) in one roll | near, the terrain's own land; far, `true-colour.ts` `trueInk`, another rule |

## The four parts
**1. One roll is one roll (`way`).** First: **a world is taken by the wheel only once it stands 12 cells clear of its sun.** Today the nearest cell to the pointer wins, so far out a hand kept on the SUN takes up a world and the whole system is skipped (`pickedInVisit`; seen in six of nine rides in the built page). A roll at a world follows it from where the camera stands: as far off as it is, one roll nearer, no flight. Straight at it until nine of its arrival distances off, then round to its day side at `keepDay`'s pace. Out, the world's zoom reaches to where its whole system is in view, and there the sun takes over: in and out are one way. Where nothing is near (a world over six arrival distances off; the gulf) a roll carries 1.6, not 1.25, and sets off no faster than a short one (`CALM`: 0.04 a step): by its first pictures alone a sun close by was flung out of the view. A click: nearer to the WORLD by the same share every moment (`heartFlight` does it already).
*Still to do:* the flight must not pass through or close by the sun (`roundSun` saw to that; the bench does not); the same 1.6 in and out to the digit, so a roll out undoes a roll in; a world that goes round fast.

**2. The gulf: one light ahead, the band behind, suns that pass (`light`, `band`, `way`).** The worst stretch of all today, so it decides. Its measure is a photograph of our own band from inside: thousands of points that run together into light, torn black lanes through it, black over and under it. No mist.
- **The sun ahead is a hard point with rays, the brightest thing in the picture from the first, and larger with every roll.** A bright point on a plate grows with the logarithm of its light: `rays = 10 + 4.4 * (log10(light / au^2) + 10.2)` cells on a picture 600 wide, 7 at the least; close by, half the eye's own veil on top (`40 * (light / au^2)^(1/4)`). So a red sun's rays go from 9 cells to 35 through the gulf, a blue one's from 22 to 55. A white middle, `0.6 + rays * 0.085` cells, a rim of its own colour, and a little haze of that colour out to 0.22 of the rays. **Only the sun one goes to has that haze:** given to all of them they ran together into a red mist. The suns that pass have arms of three cells at the most and four fifths of the light.
- **The band is suns.** For 55,296 ways round, the field's suns are summed along the line (20 steps, each 1.245 times the last, out to 2.4 radii), dimmed by the **dust** before them (the field's `dust`, which outlasts its gas: an old galaxy has its black lanes still; so `at` is asked for everything, not for the `sky`'s part), which lies in threads: `hides 48`, `9 f^6`, f the folds of `nebula/folds.ts` read at the size an eye makes out from where it stands (a block nine tenths as wide as it is far off, going over from one size to the next: `threadsAt`), and 2.2 times flatter than wide, as a disc's gas lies. 800,000 fixed grains are dealt over the sky, each with its own turn at being lit; lit where the light of its way comes before its turn (`1 - exp(-0.45 (2 x)^3.4)`), the brighter the more suns stand behind it; and each asks the finest threads for itself, on two shells about one, for they are finer than the table's ways, a degree apart. Kept by the part of the sky they lie in, so those behind one cost nothing.
- **Hardly any smooth light under them** (`most 38` of 255, and by the square of how full the sky is there). Smooth light, however true, was a brown smoke before one: a table with a way to a degree can only be soft. The band is points and black.
- **It is the sky of the sun one GOES TO,** begun when that sun is chosen: seven hundred ways and 11,000 grains a picture, the block of folds forty rows a picture (better: from the clouds' helper thread, which makes the same one). Made for wherever the camera stood it began again with every roll and was never done. It comes in over fifty pictures; when the hand goes over to another sun, the last sky stands until the next one is made and that comes over it, so there is no moment without one (it went out first, and on a slow machine the whole band was gone for three rolls).
- **The eye opens** to the part of the sky it looks at: up to 2.2 times, a fortieth of the way a picture, by what the light in view comes from on the whole (not by its brightest corner). Farther than that the whole sky fills with points evenly, like snow, and there is no band.
- **The view comes level** with the galaxy's plane while a roll plays out (0.006 a step at the most; a drag ends it; at rest nothing turns). Looked down on, the band is out of the picture.
- **Dark clouds have no light of their own in the gulf** (`blackThere` in `nebula/live.ts`; and light fainter than 36 of 255 is none in a birth cloud's dark body, `floor` in `kept.ts`), so none is lighter than the dark; what stands behind their dust is not drawn (`dustStands`: the band was laid over them); with a glowing torn rim they are black holes in the band; and far ones give way to the band, which is dimmed by all the galaxy's dust, theirs too (`outOfTheWay`; `claude/last-gulf` changes that file as well: lay the two together by hand).
- **Suns that pass** (`passingSuns`): by the galaxy's own ruler the gulf runs from some 1,700 light-years to about ten. From far only the great suns show, from nearer lesser ones too, and there are the more of a kind the less it shines; so one sun to a box of space on every scale, each in its fixed place for everybody. Those at one's own distance from the goal go by; the greater ones farther off hang back.
*Still to do:* the first two rolls of the gulf, where the glow all suns have among the arms draws in to a point (it is smaller for them than before); rolling out by the same pitches as in.

**3. The dust of the worlds' plane (`dust`).** Grains that comets and belts leave. As thick as `r^-0.9`, 0.036 of the distance high, and none within half the first world's distance (a grain there goes up as smoke): a dark hole with the sun alone in it. Each world sweeps a lane, nearly bare and with a sharp edge, `a * (0.045 + 0.1 * its radius)` to each side, and what it throws out lies heaped along the outer side. So nobody takes it for a galaxy: a galaxy is brightest in the middle and has no rings with worlds on them. A world too small for a disc is a point of its own colour three cells wide with a short cross, on its lane. The belt in the widest gap (where `crowd/seed.ts` lays it) heaps it. Its light is the sun's, as `1 / r^2`, thrown on forward more than back. Summed along each line of sight: straight where the line lies in the sheet is solved (a square equation: `along` on the bench), and nine places are read on each stretch from outside, 26 from inside (by few, the lanes' sharp edges came out as a row of scallops), evenly by the angle seen from the sun. The eye grows used to the light where it is.
How much: `left = 1 / (1 + years since its sun's birth / 126 million) + 0.012`, the birth from the galaxy's book; the belt `1.2 left + 1.6 sqrt(left)` on top, for a belt goes on grinding: a young system's is thick, an old one's nearly bare but for one thin ring. In the dark between the lanes the eye opens to what little there is: twenty times at the most, three hundredths a picture.
**On the way to a world the view comes level with that plane** while a roll plays out, by the shortest turn (`levelOf`), 5 degrees over it: one is in the plane by then, and the band stands behind the world, not over one's head.
*Still to do:* lanes narrower than the sheet's tiles break into dashes on a small disc: read a softer table there; a comet's own trail where one has passed; a warp where a neighbour pulls; the shadow of a world and of a giant's rings in it.

**Light adds to light** (`layFaint`): dust and band are added to what stands there already, the less the brighter that is; never on a world. Laid on empty cells alone they left dark lines along the sun's rays and a hard edge where a dead star's shell began.

**4. One colour, near and far.** The ink of a far world is the mean of its own near disc: the terrain draws it once, small, out of sight, and that mean is kept. No second rule for the far one.

## Order
1. Part 1 without the 1.6, with its film. It alone mends the worst. 2. Part 3. 3. Part 2. 4. Part 4. 5. The 1.6, last, by hand: does a hand find its way back?

## The bar
Against `main`, in three windows (384 x 216, 480 x 258, 600 x 323), DETAIL high: under 14 ms in the middle, 18 for one picture in twenty, none over 35; where `main` is over already, at most a twentieth more. Never timed on the home server.
What the bench took on a hosted Linux computer, 600 x 323, new beside `main` in turns in one process (middle picture, one in twenty), everything in. The middle sun is timed on the last commit; the other two just before one sky went over into the next and before the dust from inside was asked at 26 places in place of 9:

| | In the gulf | The system whole | In the dust | At the world |
|---|---|---|---|---|
| young | 9.6 (12.6), `main` 8.2 (11.4) | 12.9 (14.6), 7.3 (8.5) | 7.2 (7.8), 3.2 (4.0) | 10.8 (11.7), 6.8 (7.5) |
| middle | 6.1 (6.7), 4.4 (5.1) | 9.3 (9.7), 3.7 (4.3) | 9.1 (11.2), 3.5 (4.7) | 10.7 (12.8), 5.4 (7.0) |
| old | 5.4 (6.4), 4.2 (5.0) | 7.6 (9.3), 3.3 (3.5) | 5.6 (6.6), 3.6 (4.8) | 8.2 (9.3), 5.4 (7.7) |

It says what the parts cost beside each other, not whether they are fast enough on a visitor's machine: time that.

## Show
- A strip, one still a roll, for the same three suns, each still beside today's, near-black, in and out.
- A film of ten seconds from the system whole to the world, by the wheel; one of a click. Go through both picture by picture before anybody sees them.

## Proof: `Temp/check-omega-near-ways.cjs`, each with a planted fault seen red
1. Off: every picture as `main`, cell for cell.
2. From the system whole to the world's arrival no roll brings the world nearer by more than 1.61, and none makes the sun's veil smaller. (The old flight; the old glow.)
3. Rolled in and out again: the same zoom to a thousandth, the same thing followed.
4. On a click the world's radius never grows by more than a third in a tenth of a second. (`roundSun`'s pace.)
5. The dust from inside has no ring about the sun but at a world's lane: along a circle round it, the light does not step by more than a tenth between neighbours. (Its twelve places spread over the whole line.)
6. A world's mean colour changes by less than 12 of 255 in any channel between 3 and 8 cells' radius. (`trueInk` put back.)
7. Black stays black: 60 degrees off the galaxy's plane, out in the gulf, 95 of 100 cells are 0 but for the stars.
8. No sun, no light: a system whose sun is out has no dust to be seen.
9. No cell under a cloud's dust is lighter than the empty sky beside it, in the gulf. (`floor` 0.)
10. From one sun to another by the wheel the band's light never falls under two thirds of what it was. (The old sky let go before the next is made.)
11. **The band is THERE:** rolled in at a hand's pace (a roll in 0.3 s), it is whole before the third roll of the gulf, and the gulf holds at least three times `main`'s light in its area. (Its block made one row a picture: it was so for three versions of the bench, and nobody saw it, for the old grain looked like a band.)

## An open question
A hand reaches blue suns less often than there are: 2 to 11 of 100 taken, against 13 to 15 of 100 in the galaxy (three galaxies, 600 places each at three depths). Taking the sun whose light is strongest at the pointer (`sunSeenAt` on the bench) changed one count in nine. The cause isn't known; hot embers may be counted as blue suns. Find it before mending it; leave `sunSeenAt` out until then.

## Not yours
The suns' glows among the arms, a cloud from near, the ground below 400 km, a giant's bands close up.

## Rules
Same picture for everybody: no `Math.random`, no clock but the universe's. No page or file named after a person. Push your branch within twenty minutes and after every step; never `main`. Look at every still yourself before you say it is done.
