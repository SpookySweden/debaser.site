# SECOND SUNS 5: the sea at dusk, clean (coordinator, 2026-12-23)
Branch: `claude/second-suns-5`, cut from `claude/second-suns-4` at 163c7a95 (its report: `docs/lanes/second-suns/REPORT-4.md`; read it whole first), newest `main` merged in.

**What stands and stays as it is:** the sky, the suns' glow, the streaks, shadows that go out with their sun, moonlight, and the coast the right way round. It is splendid. Only the water and two small things on land keep the film from Luke. He has poor eyesight and names artifacts first: "those visual artifacts detract from the gains".

## 1. The water, from about 22 s of two-sun-evening-2.mp4 to its end
- **Black dashes all over the sea.** The waves are drawn as single dark cells, near black on orange, everywhere at the same strength: it reads as noise, not as water. And they stand still: over a whole second hardly one of them moves.
- **What a sea at dusk does:** each wave is a small tilted mirror, so it shows a piece of sky a little higher or lower than the water beside it. The difference is therefore SMALL where the sky changes slowly and larger only near the glow, where the sky changes fast. No wave is darker than the darkest sky it could mirror. Let the wave's cell take the colour of the drawn sky at its own tilt, and the black goes by itself.
- **Far off waves blend:** toward the horizon many waves share one cell, so the sea is even there; single waves may show only near you, longer and fewer. Under each low sun a broken path of light, as by day: that is where the sparkle belongs.
- **They move:** slowly, along the wind, in the world's own time; at rest, paused, they stand.
- **At 34 to 40 s the near sea turns black at one hard line,** a stair across the picture. The mirrored sky must thin out as softly as the drawn sky does: in the same even dither, never in three flat bands. Straight upright edges in the water's bands (about x 490 of 1920 at 28 s) go with it.
- **By day** nothing changes, to the bit.

## 2. On the land, small
- Woods stay a full green after everything round them has gone grey (28 to 36 s). In failing light all colours leave together: woods keep their darkness, not their colour. Same law as the sand beside them.
- The step between sand and sky-lit sea at night: the land may not look brighter than the water that mirrors the brighter part of the sky.

## Proof
- Claims, each with a plant seen red: a wave's cell is never darker than the darkest of the sky it can mirror; the largest step between two neighbouring cells of open sea away from the suns' paths, by dusk and by night, is small (say your number, and the old one beside it); the share of cells that change over a second is above nothing and below a flicker; far sea is even; by day the picture is the same to the bit; the woods' colour strength falls with the light as the sand's does.
- Your checks beside it: `check-terrain-night-light`, `check-terrain-sun-air`, `check-terrain-two-suns`, `check-terrain-readable`, `check-terrain-eye`, `check-omega-laws`.
- One `npm run build` and a start with the switches ON (switched off, the packer throws the code away and a green build proves nothing). Beware `[a.x, a.y] = [x, y]` on a memory written nowhere else: the packer broke that in another lane.
- **Speed:** a picture has 16.7 ms on Luke's laptop, at 600x323. The sea is most of the picture here: count the work per cell; the sky's colours as a small table by height and direction, never the sky worked out again per wave.
- Files that are new under `Temp/` need `git add -f`. Before READY: a fresh clone of the pushed branch, and your checks run there.
- **Look yourself** at 22, 26, 29, 33 and 36 s at full size, and at six pictures of one second, before you call it done. If you would not hang it up, it isn't done.

## Hand over
Film `docs/lanes/second-suns/two-sun-evening-3.mp4` (the same evening, the same 40 s, under 20 MB) and one still of the sea at 29 s, OLD beside NEW. Report `REPORT-5.md`, short: what a person sees, the claims, what isn't proved. The switches stand as in 163c7a95. Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Red twice on the same thing: stop, last commit's subject starts with STOPPED. Done and proved: it starts with exactly **SECOND SUNS 5 READY**. Feedback, if any: `docs/lanes/second-suns/FEEDBACK-5.md` on `main`; look whenever you push.
