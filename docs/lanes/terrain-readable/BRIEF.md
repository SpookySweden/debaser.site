# TERRAIN READABLE: ground you can read at a glance, still and in motion

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is its universe backdrop: you fly from the web of galaxies down to the ground of one world. The ground is code: `app/lib/backdrops/starfieldplus/terrain/`. Luke doesn't write code, has poor eyesight and judges by looking.

# Luke's words
- 2026-12-22, with the two pictures beside this file (`luke-1-low.webp`, `luke-2-orbit.webp`, an ICE world on the live site): "the terrain is getting somwhere, and looks better sometiems than other times, i like the geometry but overall its really buggy and messy looking especially in motion, and with the shadows and clouds, the terrain itself is also not readable yet"
- 2026-12-22, a little later, and IT WINS over everything below about clouds: "the clouds actually look okay its just the shadow they cast can seem to be buggy"
- 2026-12-12: "an artistic cross between planetary annhialation titans, in regards to its gemoetry and cleanliness, while preserving some of the messiness in our current rendering that allows it to be so dynamic ... dynamic and emergent while still resulting in something often cohesive and understandable and usable"
- 2026-12-13: "weve lost some of the cool detail on the terrain and mousntians now so we need it back ... i want it to feel a lot more intricate when getting close, while also feeling vast and continental"

# What he is after (the coordinator's reading)
One look tells you: this is high, this is low, this is water, this is a slope facing the sun, that is a cloud above it. And it stays put when you move. KEEP the geometry (round eight's flat planes); he likes it. Don't smooth it into plainness: detail that follows the shape is what he misses, detail that ignores it is the mess.

# What the coordinator sees in his pictures (look for yourself; the causes are guesses)
1. LOW: patches of teal, brown and near-black lie over the land like camouflage. Their edges don't follow slopes, so nothing says what is high. One slope carries four or five unrelated colours.
2. Near-black patches in full sun. Part of this may be a fault with a known cause: the site's white never reaches its sky, so sunlit tones come out too dark. Lane `claude/missing-white` mends it (`docs/lanes/missing-white/BRIEF.md`). START from that branch if its mend is there, else make the same one-line mend locally, so you don't tune against a bug.
3. (Struck out: this called the clouds flat slabs. Luke says they look okay. LEAVE THE CLOUDS' LOOK AS IT IS.) Their SHADOWS on the ground are what is buggy: find out how, in motion. Do they flicker, crawl, jump, slide away from their cloud, or fall the wrong way from the sun?
4. Cloud shadow, slope shade, haze and biome edges are all dithers of the same grain laid over each other, so none can be told from another.
5. The page's own lines and dot grid show through big flat areas.
6. An ICE world that is green and brown. Say whether that is right by the world's own numbers, or a kind and a ground that disagree.
7. IN MOTION, which is his main complaint and can't be seen in a still: look for dithers that crawl or swim, patches that change colour or edge as the detail level changes, shadows that flicker, tiles that pop in, clouds that slide against their shadows.

# The rule to build by
Shape first: SHAPE is clean and stays put; SKIN is alive and never hides the shape. In order of loudness: water against land, then lit slope against shaded slope, then height, then kind of ground, then weather. A quieter thing never out-shouts a louder one. Every dither is fixed to the ground (or to the cloud), never to the screen, unless you can show that it doesn't crawl.

# Do, in this order
1. SEE IT MOVE. Film today's ground in a real browser at 1920 x 1080 and his settings (DETAIL HIGH, NATURAL, DOT SIZE 4 and 5): (a) from orbit down to the ground, (b) a slow drag low over the land, (c) standing still while the clouds pass. Four worlds: ice, temperate, desert, airless. Measure the mess: the share of ground cells that change from one picture to the next though the same ground is under them, per layer (switch the layers off one at a time). Write `FINDINGS.md`: each fault, its cause in the code, how much of the flicker it makes. Commit it with "TERRAIN FINDINGS READY" in the subject.
2. MEND THE BUGS, the biggest first: whatever flickers, pops, swims or is drawn in the wrong place. Each with a check that goes red without the mend.
3. MAKE IT READ: light and shade from the slope itself, with strong tone steps between faces; at most four land colours and two of water in view on one world, their edges following height and slope; ground kinds told apart by pattern more than by colour; the clouds themselves stay as they look today; one soft, steady kind of shadow for a cloud, not to be confused with a slope's shade. The hue rule (`terrain/hue.ts`: natural, graded or one colour by age, air and water) is Luke's choice and stays.
4. FILMS FOR LUKE: before beside after, the same world, moment and path, large, for ice and temperate at least; MP4 (H.264), under 20 MB each; and one still sheet, before and after, low and from orbit. In `docs/lanes/terrain-readable/`. Look at every one yourself first and say honestly where it is still messy.

# Fixed
- The missing white and black ARE mended soon: Luke said yes on 2026-12-22, with SNOW held a little below white near the ground, for his eyes. Merge `claude/missing-white` when it says READY (or `main` after it) and keep that limit: never a screen full of near-white.
- No world moves: the same seed gives the same heights, coasts and rivers.
- EYE worlds (`terrain/eye.ts`) keep their rings. STARFIELDPLUS's own skies don't change.
- His laptop is the floor: today a low view holds 60 pictures a second there only just. Count what each step adds; what adds work has to save it elsewhere. You can't time it on his laptop: name the two heaviest views, and the coordinator times them.
- Dots, dithers, lines and colour only; no picture of a thing.
- Everything is worked out from the world and the moment, the same for every visitor.

# Files
Yours: `app/lib/backdrops/starfieldplus/terrain/**` (but `eye.ts`: ask nothing of it) and its checks. Others at work: storms and weather in `draw-bodies.ts` (`claude/storms-land`), the white in `engine.ts`, `CanvasBackdrop.tsx` and `terrain/palette.ts` (`claude/missing-white`). Merge theirs as they land. New kinds of world wait for you.

# Learnt the hard way
- Many checks plant faults by exact source text: `const next = ...`, `const gx = ...`, `const deck = ...` in `globe.ts` and `planet.ts` must stay word for word, or their plants move with you.
- `Temp/missing-white/` flies a real browser to a chosen world and keeps pictures. `Temp/check-terrain-r8-look.cjs` and `check-terrain-r8-step.cjs` pin round eight's look: a pin that moves needs its reason beside it.
- Fleet logs whose first 60 letters are the same overwrite each other: start each command with its own `echo NAME &&`.

# Done
The whole proof green on the last sha with the newest main merged, a fresh-eyes review with 0 must-fix left, and "TERRAIN READABLE READY" in the last commit's subject. NOTHING goes to `main`: Luke sees the films first.
