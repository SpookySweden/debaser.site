# The missing white: before and after

Taken 2026-12-22 in a real browser (Chromium, the site's dev server on mock data, 1366 x 768, no windows). In each pair the same
frozen moment is drawn twice, about 3 seconds apart: left with the colours the site has today, right with white and black
let in. Drawn a third time as today, it came back the same as the first (at most 0.02% of the picture differed: the clock's words).

1. `1-snowy-world-from-orbit.jpg`: a world by day from space. Its snow is grey today; with the mend it is white.
2. `2-warm-world-from-orbit.jpg`: a warm green world by day. Its sunlit land is speckled dark today; with the mend it is
   smoother and paler. This is the one to judge: brighter, but a little less strong in colour.
3. `3-snow-on-the-ground.jpg`: down on the snow of the first world. Dark grey today, like tarmac; white with the mend.
4. `4-sand-oil-in-desert-colours.jpg`: another background, SAND, with the site theme switched off and COLOURS on DESERT (MONO
   does the same). Its OIL is pale today and dark with the mend. This is the missing BLACK, which arrives with the white.

Where: an ordinary galaxy (not HOME), half way through the cycle, 8.9 billion years in.

# What else the black changes
- SAND's OIL in DESERT and MONO, as in picture 4, only with the site theme switched off.
- HOME's name plate (off for now): the backing behind the planet's name is mixed toward white today, and toward black with the mend,
  as it was designed. Read from the code, not photographed.
- Nothing seen in OMEGA's web, a galaxy from outside, or the same galaxy with the NATURAL, GASES or HEAT layer asked for: drawn both ways, the pictures
  differ no more than the same picture drawn twice. (The layers barely showed at that view, so for them this rests on the code.)
- Measured over the 690 rocky, metal and airless worlds of the plain universe: the brightest tone of their grassland goes from about 75 to about 166
  (of 255), and no world's own colour turns into another.

# The two FOLLOW films (nothing on the site is changed by them)
The real sky in a real browser at the speed OMEGA opens at, in an ordinary galaxy, on an EYE world that goes round its sun in about 8 seconds. Each is 13
seconds, cut to begin as the flight there ends (the whole flight takes about 8 seconds). Both already have the white in.
- `5-follow-a-keeps-up.mp4`: (a) the view goes round with the world. The eye stays in sight and the stars turn behind.
- `6-follow-b-falls-behind.mp4`: (b) the view turns as fast as it may today and falls behind: about half the time you look at the
  dark side, then the eye comes round again.
The pick here is (a).

# How a visitor comes across an EYE world in an ordinary galaxy
Counted in 40 living galaxies at one moment, round suns that are still whole: 43 EYE worlds among about 7,200 planets. 26 of the 40 galaxies had at least
one (most one or two, the best six), 14 had none. Each is the planet nearest its sun.
- Nothing points to them. You have to be at their sun, then click the innermost planet or roll in over it. Holding the pointer or opening its card says EYE WORLD.
- FOLLOW skips about three in four of them. A correction to the brief: 11 of the 43 lie far enough out that FOLLOW already goes there today.

# Proof, and what is not proved (the mend and the films, before soft snow)
- `Temp/check-dyes-read.cjs` (new): red without the mend, green with it, also on a real build's stylesheet. A real browser on the built site hands the sky all 26
  colours, white and black among them, where it had 24.
- On GitHub, all green: types, lint, tokens, build, the 142 checks the change can touch (less those kept at home), and check-terrain-eye with every planted fault.
  No pinned picture moved; `Temp/terrain-eye-others.json` did not move. check-cyclical-true-colour, run here: green on `main` and on this branch.
- A fresh review: 0 must-fix.
- NOT proved: speed. check-cyclical-dive is over its limit on this machine for `main` too (95th 12.25 ms against 12; this branch 14.98 in one run each), so it needs
  a run alone at home. Not looked at: the live site, HOME's name plate, phones.
- Left over: the throwaway branch `fleet/WHITE-mxyy2ncx`. GitHub refused to delete it from here (403).

# Soft snow (Luke: "Yes, softer snow")
Left: the mend with snow at its full white. Right: soft snow, the same frozen moment. Taken in a real browser as the first four were.
- `7-soft-snow-near.jpg`: low over the snow; low over a world whose land is its own colour (pink here); low over an ice world.
- `8-soft-snow-from-orbit.jpg`: from space, where snow stays white beside the clouds.

What changed: near the ground a view full of sunlit snow has 0.71 to 0.77 of white's light (it had about 0.9), by turning a pale blue, not grey. Its shaded side is as it
was and stays clearly darker. From orbit it has 0.82 or more. It eases from one to the other on the way down.
- ICE and the FROZEN SEA are held too, close up only, just under the snow. Without that they would now be brighter than the snow, and an ice world is ice from pole to
  pole: the same near-white screen he asked to soften. The coordinator should look at the ice world in picture 7.
- `Temp/check-terrain-snow.cjs` (new) holds all this, with nine planted faults, each seen red.
- Pinned pictures: three of the 22 in `Temp/terrain-eye-others.json` moved (s1p1, s3p1, s5p0: frozen ground in view) and are pinned again. Read first: with the
  softening switched off all 22 match the old pins, so only its colour moved, no ground.
- Not touched, for the coordinator to know: SALT flats close up are as light as snow was (about 0.9).
- The two heaviest views to time: a clear day over snow at 1.02 radii (the cell-by-cell ground at its widest), and the way down from 1.8 to 1.05 radii over a
  temperate world, where the snow's colours are worked out anew each frame (eighteen colours, nothing per cell).

Proof of soft snow: on GitHub types, lint, tokens, build and 136 checks green (run 51130515439); check-starfieldplus-omega and check-cyclical-true-colour green on this
machine, on `main` and here (both are on the stay-home list as red on `main`). Reviewed by two helpers: 0 must-fix left. NOT proved: speed (check-cyclical-dive,
check-omega-rolls, check-starfieldplus-grand stay home), the live site, phones.

# FOLLOW goes to an EYE world (his pick, film a)
`9-follow-goes-to-an-eye-world.mp4`: 12 seconds of the real sky in a real browser, FOLLOW pressed for real at its sun, in an ordinary galaxy at the speed OMEGA opens
at: the last two and a half seconds of the flight, then nearly one whole round (10 seconds) of the world. The eye stays in sight; the stars turn behind.
- Only EYE worlds stop being skipped. The other skipped inner planets stay skipped, and so does an EYE world whose sun, drawn that big, has swallowed it.
- The view turns with it at up to 1.5 times the world's own average speed (never over the old limit for any other planet). On a stretched orbit it lets the world get a
  little ahead where it rushes past its sun, and catches up after. Its turning always changes gently: setting off, arriving, let go by a drag, TIME changed.
- A click on an EYE world, or rolling in over one, gives the same view: it is the same flight.
- With TIME up so high that the world would whirl (more than about one sixth of a round a second) it is still come to by day, then the old limit holds and it falls behind, as
  every fast planet does today.
- Not new, for the coordinator to know: a scene saved at a planet and loaded again does not keep to its day side, on any world, so not on these either.
- `Temp/check-follow-eye.cjs` (new), with ten planted faults, each seen red. Over 18 EYE worlds, 30 seconds each: the eye well round to the front 97% of the time, out of
  sight 1% or less (the most stretched and steepest orbits).
- The two heaviest views to time: an EYE world followed for a whole round from the distance FOLLOW comes to (the sky turns under every star each frame), and the same with
  the glow and the galaxy's middle in view. The new sums themselves are a handful a frame.

Proof of FOLLOW: on GitHub types, lint, tokens, build and 137 checks green (run 51130515364); the same two stay-home checks green here. Reviewed by a fresh helper, which
found one fault (come to on the dark side with TIME up), mended and claimed: 0 must-fix left. NOT proved: speed, the live site, phones. Small and left: EDIT setting a
followed EYE world turning changes the view's turning in one frame, and so may TIME raised that high in the middle of the flight there.
