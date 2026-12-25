# TRUE SIZES: report

Branch `claude/true-sizes`, cut from `17410caa6`. Three pieces, three switches, all off: `TRAILS.on` (`starfieldplus/trails.ts`), `TRUE_BODIES.on` (`starfieldplus/true-bodies.ts`), `TRUE_DECK.on` (`starfieldplus/terrain/deck.ts`). Each stands alone; they were filmed as **1**, **1 + 2** and **3**.

## What is not right
- **Rolling out of a world is long.** Sizes true, a roll is 1.25 times and nothing leaps, so from a world back to its sun is 33 rolls (15 today). Going in it is one flight. A click on the sun still flies there at once. If that is too long, `SUNWARD` in `framing.ts` is the one number.
- **The way there is mostly dark:** true worlds are far apart. The one you go to has a cross of light that lengthens as you near it, so it is never lost; without that it was.
- **The mountains are still five times too tall** (row 9, the new ground's), so near high land peaks stand out through the clouds. The deck follows the ground under you so that you still come down through it.
- **The wheel goes lower than before**, to 0.0011 of a world's radius (7 km on an Earth, 19 before): at the old floor one never got under a true deck. The ground at that height has had only a few looks.
- **Low down, the clouds' shapes drift slower** than the shared clock says, or they would race over one's head. Where there is cloud is still the same for everyone; their exact outlines may not be.
- **Storms are eleven times lower too.** From above a storm is now cloud with no rain in it; from under it, as today. I also put cloud over a storm wherever the climate had a gap there.
- **Two views are a little over the time you allowed** (3 in 100): about 4 in 100 dearer in the middle, high over a world (458 km) and in its orbit; one in twenty there 4 to 7. All the others are inside it in the middle; one in twenty the system reads 3.8 and under the clouds 3.1, which is within what the measuring itself sways. I brought it down from 28 and stopped.
- **The checks take 75, 112 and 115 seconds**, not the minute asked for: most of it is the planted faults.
- **`main` has moved on since this was cut** (HOT DISC, GALAXIES MEET). It has not been joined with them; everything below is against `17410caa6`.
- **The other jump of the ruler stays:** coming to a system (light-years to AU, 34,000 times). It is not on the way to a world.
- **The film of the clouds runs with TIME at a fifth:** at its own pace the place turns into night within ten seconds.
- **A comet's own trail was not filmed or seen with a real comet**: the check throws a world and finds its trail where it flew; a comet is drawn by the same lines.
- **Not looked at in a browser.** Everything is OMEGA's own code run by itself, near-black and dark brown. Not built with a switch on (`Temp/switch-on.cjs`): that is for before it goes live.

## What you see
1. **A system** (`stills/1-*`, `1-trails-black.mp4`): each world draws its own way behind it in dots of its colour, brightest at the world, thinner and fainter a whole round back, and is a small spark. Point at one, or follow it, and its trail is a step brighter. It is where the world was: one that sinks into its sun leaves a spiral, a thrown one the way it flew. It fades as a world comes to fill more than a few dots.
2. **Arriving** (`stills/2-*`, `2-arriving-black.mp4`): the world stays in the middle, a spark, then a lit ball in glowing air, then as large as today. Never more than 1.03 times nearer in a picture by a click (today up to 1.20, and it slid off the middle). It bows round the sun if that is in the way. The corner's ruler goes along with it.
3. **The clouds** (`stills/3-*`, `3-clouds-black.mp4`): from 240 km the sky is clear and the clouds lie below, white toward the sun, their shadows beside them on land and sea. Down through them it is pale for about 17 pictures, then the land is there and they are overhead.

## What I decided
- "The dark brown a visitor has" is the page as the site darkens it (`theme.ts`), not the flat orange of the first sheet.
- A flight to a world takes as long as today, unless it would then come nearer by more than about a ninth in a picture: by the wheel it is 2.1 s in place of 1.3.
- The trail's ink is the world's own, lifted toward white where it is too dark to see.

## Checked
**Piece 1, the trails.** `Temp/check-omega-trails.cjs`: green, every planted fault seen red. Times with all three on: a system 1.8 in 100 dearer in the middle, 3.8 one in twenty.

**Piece 2, arriving.** `Temp/check-omega-true-bodies.cjs`: green, every planted fault seen red. Times: at a world -0.4 / 2.4, among its moons 1.6 / -1.3.

**Piece 3, the clouds.** `Temp/check-omega-true-deck.cjs`: green, every planted fault seen red. The hand (`Temp/TRUE-SIZES/hand.cjs`): dragged above, in and under the deck, the ground goes exactly as far as today and the picture's light never leaps. Times (middle / one in twenty): 458 km 3.7 to 4.5 / 3.5 to 7.2, orbit 3.9 to 4.2 / 4.0 to 5.9, 240 km 1.4 / 1.5, lower -15.0 / -12.6, under them 1.2 / 3.1, at the floor -9.4 / -2.9.

**All three.** With the switches off: `same-sky.cjs` against `17410caa6`, 27 scenes, 1,604 pictures, STARFIELDPLUS too, every cell the same. `npm run verify` and the three checks pass in a fresh clone of `d777d9525`; only this report changed after it. Of the older checks I ran those nearest to this: the ruler's (stretch, stretch-law, stretch-seam, gear), true-moons, true-sun, readable-sky, second-suns, suns-live, fated-live, seeing, inside-storm, world-clock, omega-rolls, starfield-terrain, starfield-ground, terrain-readable, terrain-two-suns: green. `check-omega-ground-words` was red once beside other work, on its own timing claim, and green alone. The whole suite was not run. One planted fault in `check-terrain-readable.cjs` had its line rewritten to match the new code (and still goes red).

## Make it again
Stills: `Temp/TRUE-SIZES/system.cjs`, `arriving.cjs`, `low.cjs`. Films: `film.cjs 1|2|3 out.mp4`. Times: `cost.cjs <main's tree> trails,bodies,deck <view>`.
