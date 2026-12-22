# TERRAIN READABLE: what was done, and what is left

The switch is `READ.on` in `terrain/finish.ts` (off: the ground as it was, to the bit; a world keeps the switch it was made with). Merged in: `main`, and SOFT SNOW READY
(`claude/missing-white` 7d238e5). Not merged: the storms lane, and FOLLOW going to an EYE world.

## The films (all H.264, 1920 x 1080, no sound) and the sheet
| file | what it shows |
|---|---|
| `ice-before-after.mp4` | An ice world, today's ground on the left, the mended one on the right, the very same moment and path: down from orbit, sliding low over the land, sliding higher up, standing still |
| `temperate-before-after.mp4` | The same for a green world with seas and many clouds: watch the clouds' shadows, on the right only, as it comes down |
| `real-browser-before.mp4` | The site itself in a browser, as it is today: ice, temperate, desert, airless |
| `real-browser-after.mp4` | The site itself in a browser with the mend (other worlds of the same four kinds) |
| `sheet-before-after.png` | Stills, large: ice and temperate, from orbit and low, before beside after |

In the two side by side films and the sheet BEFORE already has the missing white (it ships on its own), so the difference seen is this lane's. The real-browser BEFORE hasn't.

## How much less flickers (share of the ground that changes colour from one picture to the next)
| | slow drag, low | slow drag, higher (1.05) | coming down | standing still |
|---|---|---|---|---|
| ice | 5.9 -> 1.3% | 2.8 -> 1.9% | 30.3 -> 12.1% | 0.04 -> 0.2% |
| temperate | 2.1 -> 1.1% | 1.2 -> 1.0% | 39.8 -> 19.0% | 0.6 -> 1.0% |
| desert | 2.2 -> 0.4% | 3.9 -> 2.7% | 35.1 -> 14.7% | 0.7 -> 1.1% |
| airless | 1.4 -> 0.8% | 1.3 -> 0.7% | 14.8 -> 8.3% | 0 -> 0% |

Standing still a little MORE changes: the clouds now have shadows low down and over the sea, and those move with them. Most of what is left coming down on a cloudy world is the
clouds' own dots, which are left as they are (with the clouds drawn clean too, temperate came down at 10.6%).

## The clouds' shadows (temperate, share of the ground by day in shadow)
| height | 2.2 | 1.3 | 1.1 | 1.05 | 1.035 |
|---|---|---|---|---|---|
| land, before -> after | 20.5 -> 6.9% | 23.9 -> 10.7% | 10.8 -> 19.2% | 1.9 -> 14.8% | 0.3 -> 9.7% |
| sea, before -> after | 1.3 -> 6.8% | 0.8 -> 10.7% | 0.1 -> 8.4% | 0 -> 7.2% | 0 -> 7.3% |

(From orbit there is less than before: a shadow now begins where its cloud's soft edge ends, not under it.) The clouds themselves are the same picture as before, square for square
(99.9% or more in six views).

## Each mend, and the claim that goes red without it (`Temp/check-terrain-readable.cjs`, 13 planted faults)
- Tones and kinds of ground take flat steps; nothing on the ground is dithered against the screen: STEADY.
- An edge between two kinds is worked out for every square from the ground's own map, not the picture's samples: STEADY.
- Detail comes in evenly over each doubling, never as a ring; samples as far apart moving as still: STEADY, MOVES.
- Shadows worked out on the world, on land and sea, one soft kind (a share of the light gone, not a darker slope): SHADOW. The clouds as they were: CLOUD, FLOW.
- At most four land colours and two of water; what grows is told by clumps; clear steps between shaded, level and lit: INKS, STEPS. Snow held under white: SNOW.
- One colour all the way down: KEEPS. The line into night a fade with its warm band: DUSK. No stripe where the ground map's faces meet: SEAM.
- No world moved: heights and river cells the same to the bit: GROUND.

Two reviews by a helper that had not seen the reasoning: three must-fix in the first (haze over clouds on coloured worlds, the warm band at dusk lost, patterns broken along the map's
edges), all mended; none in the second. Older checks: `check-terrain-eye` OTHERS and `check-terrain-r8-step` hold the ground from before this lane, so they make their worlds with the
switch off; `check-terrain-snow` now waits until its last tiles are snow too.

## What it costs
On this machine (never the laptop), a picture of the ground: the heaviest views, low over the land, cost the same as today within the noise (-10% to +10% moving, about 10% LESS at rest).
Views from higher up, which were light, cost 1.3 to 1.7 times what they did, and stay at or under what the low ones cost.
**To be timed on Luke's laptop:** (1) a temperate world with many clouds at 1.03, moving; (2) an ice world low at 1.005 to 1.012, moving.

## Still messy, or a matter of taste
- Clouds' soft edges are still dots fixed to the screen, so they crawl a little as the view moves. Left on purpose: "the clouds actually look okay".
- A cloudy world from about 1.05 to 1.1 is mostly cloud; the land shows in patches.
- Thin things low down and far off (a stream, a strip of beach) still break into short pieces.
- The page's own lines and dots still show through flat ground (they are the page's, not the sky's).
- Up close, very flat plains are plain: clumps lie on them, but there is little shape there to show.
- `raycast.ts` still sets tall ground a few squares aside of its true place low down (FINDINGS.md): steady, so left alone.

## Not proved
- Speed on Luke's laptop. EYE worlds and moons were looked at in stills only, never in motion. Night on the ground was looked at in three stills.
