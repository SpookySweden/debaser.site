# GALAXIES MEET: report (2026-12-22)

**To look at** (1920 x 1080, H.264, 40 seconds, under 2 MB each): `film-1-near.mp4` (two spirals near), `film-1-near-tails-stronger.mp4` (the same,
faint grains one step stronger: Luke's choice), `film-2-map.mp4` (a real meeting in the real map: hour 412, minute 21.5). Stills: `film-1-near.jpg`,
`film-2-map.jpg`. `sheet.jpg`: five stages by four kinds. The clock in the films is the event's own (8 minutes, then 2:24 for the tails to
fall home), run about 13 times too fast; the approach faster still.

**Right:** the first tails and the bridge; the blue burst as they fall together; one round gold galaxy with its tails falling home.
**Not beautiful yet:** in the map the tails are a few faint dots; the two shells beside the new galaxy read as brackets; the new galaxy's edge is a
regular dither, as the map's round ones are now; it is 1.8 times as long as the old oval but thin outside, so it doesn't look much larger.

**Kinds:** all in. Two spirals are the best; a round one with a spiral is good (only the spiral throws a tail); big with small and dwarf with spiral
are quiet. Two giants and two dwarfs draw soundly but are plain, and are not on the sheet. A round galaxy has no one way of turning, so it
answers as a disc turning against the pass.

**Speed, counted** (time it: `node Temp/check-omega-pair-draw.cjs --time`): 30 cells wide, 127 to 155 grains drawn and 22 worked out a frame; 200 wide,
about 5,400 and 550. Made in 569 slices, at most 402 reads of the tide in one. On this cloud machine the slowest slice took 7 to 11 ms, over the
few ms asked: `MAKE.slice` is the number to turn down if the PC says so too. 2.24 MB a pair, 3 kB once let go.

**How much disc is left,** 200 pairs: least 0.05, a quarter under 0.42, half under 0.57, three quarters under 0.70, most 0.89.

**A fault mended in `fold.ts`** (its own commit): a grain that swung close by its heart was whipped round at 0.16 of a radius a frame; now at most 0.055.

**Checks:** `check-omega-pair-draw` (12 claims, 13 plants red), the tide, fold, great and structure checks, typecheck, lint, build: pass. `same-sky`: 1,576
pictures, no difference. `checks:changed`: 86 of 89; `check-floating-player` and `check-starfieldplus-descent` fail the same on `main` untouched, and
`check-build-trace` passed once there was a build. A fresh-eyes review found two must-fixes (the whip, and a check that missed it): both mended.

**Not proved:** speed on Luke's machines; most of the hook (`HOOK.md` says which steps were tried); three pairs at once; the short, four-minute form by eye.
