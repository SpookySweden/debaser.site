# SECOND SUNS, fourth session: an evening worth staying for (2026-12-23)

**The last commit with both switches off is `bb6fea79`, the one just under SECOND SUNS 4 READY; READY has them on.** Nothing went to `main`; Luke sees it first. The branch is cut from `c25db895`, with `main` merged in.

Your feedback (03:20Z and 04:21Z) is in: section 6, below.

**Read this before showing it:** the new sky (glow, colours, streaks) shows for everyone. What is new on the ground (land after sunset, the sea as a mirror, moonlight) shows only with the readable ground, `READ`, on: `main` has had that
switched off for visitors since today. The film and the stills have it on.

## To Luke first
- `two-sun-evening-2.mp4` (40 s): an evening over the island sea of EN DANKOR's second world. A white sun high and a red one low, each with its own path on the water. The red one goes down, the sky turns orange,
  the white one follows, the sea carries the sky's fire with the islands dark in front of it, and the stars come out.
- `4-noon-with-both.png`, `4-red-one-low-white-one-high.png`, `4-both-setting.png`, `4-one-gone.png`.
- `4-full-moon.png`: a full moon behind you, on snow and meadow, each slope lit from its side. It is another world (PHOQUO PHOGAL, two suns as well): EN DANKOR has no moon.
- **"i think i still see some strong shadows after the sun is set tho, if those exist they should come from moonlight":** they were there, and now they go out with their sun. After that the light is the sky's, then the moon's, and
  only a moon throws shadows by night.

The world was found by the numbers: in about 500 galaxies of cycle 200, every world with air and sea was set against each other sun of its system, some 14,000 times, and the best thirty or so were looked at from the
ground. EN DANKOR (galaxy 131268107) has a white sun and one of the coolest, reddest there are.

## What it does (`terrain/sunair.ts`, new; one sun or several, every world with air)
1. **By day** a sun has a white-hot core a few cells wide in a wide soft glow, and the whole sky is lighter for it. Its disc is still its true cell or two.
2. **Low down** its light comes through up to 40 times the air: it goes gold, orange, red. The glow lies wide and flat along the horizon, streaks of haze cut across it, and clouds catch fire.
3. **Two (or three) suns:** each by its own height, colour and brightness. Where the glows cross, both colours. A red sun has an orange middle, never a white one.
4. **Air:** thin, a small hard sun in a dark sky; deep or dusty, a great soft one. With no air, and from orbit, nothing changes, to the bit.
5. **The land** takes a low sun's colour on the side of every rise that faces it, in six flat steps. Not under a cloud's shadow, nor on clouds seen from above.
   For the other ground (`claude/paper-land`): `SUNLIGHT` is the list of suns (the way to each, colour, how bright, how red), and `sunlightAt(sun, height, out)` gives its colour and strength at any place. Neither knows
   how a ground is drawn.

6. **The light that is left** (`terrain/nightlight.ts`, new; from the coordinator's feedback):
   - **A shadow is as strong as the light it blocks:** a cloud's takes 29% of the ground's light by a high sun, 10% by a low one, nothing once it is down.
   - **Then the whole sky lights the land,** in its own colour. Slopes differ by a hair, woods and rock stay a little darker.
   - **The sea is a mirror** of the very sky that is drawn, broken by its waves, and comes to it evenly. The brown sea is gone.
   - **Moons, each where it is drawn,** by its width there and how much of its lit side is seen; another world of the system if it is wide enough, and a galaxy's heart. The strongest one up lights the slopes that face it and throws
     the clouds' shadows, short when it is high, long when it is low. While two are nearly as bright neither does, so nothing flips. No moon: starlight.
   - **The brown patches from 9 to 15 s were neither cloud shadows nor cast ones:** they were gentle slopes turned from the sun, which dropped a whole tone at once. A gentle slope counts as level ground by a low sun now, and
     level ground's light goes down evenly, not a tone at a time. The film's largest step on the ground, from one picture to the next, was 27 of 255. It is 2.3.
   - **For the paper land:** `LIGHTS_THERE` is every light in that sky, its way, its colour there and its strength, the strongest first.

## Three faults found on the way, each mended in a commit of its own
- **The flash at sunset with one sun: `00d3848f`, cut from `main`** (at 4e2abb4e), so it can land by itself. It is on `main` now. The sky brightened by 21 of 255 in a third of a degree; now by 1 at most.
- **The ground jumps to another place for a few pictures: `814e4650`.** Last time I had seen "one picture in 200" of this and not known why. A view at rest kept its world's turn by pointing into the
  list of bodies being drawn; when a moon came into view the list moved up, and the ground was drawn with another body's turn, and the sky at another hour. One line in `terrain/rest.ts`. It is on `main` now too.

- **The view from a second sun's mark flipped between two places on every picture** (this lane's own, behind the switch; the commit "The view from a second sun's mark stands still"). If you visited a system and then clicked the mark of a
  sun caught there, the sun jumped by 52 cells of 320 from picture to picture, and could not be taken by hand. The view stood back by how wide the two suns are drawn, and that goes by how far back the view stands. It comes to its
  distance a little at a time now: 0.003 of a cell. The Windows run before the last merges had missed it; the drive found it because a click on the way in now marks a star (MARK AND GO).

## Not mended, seen on the way
- Soft blurred patches on some ground at evening. They were there with my light switched off. Left for the ground's own lane.
- By night a shadow is a cloud's only: the ground itself (hills, trees) casts none, by day or by night.

## The browser drive gets into its galaxy
It lacked two things the newer drive has: the sky's thread has to wait until its clock is moved, and you go in by two clicks, not the wheel. It also asks the page itself for its list, where the sky is drawn there.
- **On GitHub's Windows computer (run 51243431593), switches on: 17 lines ok, 1 BAD.** It looked for the caught sun's mark once, on arrival, and not again (it found it itself 4 seconds later). The suns were all green. That run is
  from before the light that is left, the last merges and the flipping view; one Windows run was the brief, so there is no second.
- **Here, on Linux, switches on, with all of that in: all green, 18 of 18.** The passing sun is in the picture in 640 of 640 looks; the caught one is taken hold of, pulled out, stopped, and still stopped after a reload.
  `main` was merged once more after it (STORM INSIDE, off, and NEBULA BODY LIVE).

## Proof
On the code with `main` of bb4b4345 in it, unless a line says otherwise. `main` of ffb06b16 (SOUP FAST, off) was joined last: `verify`, and the six checks nearest to this lane, green again; not the whole list nor the drive.
(`main` has new packages, `better-sqlite3` and two more: `npm install` before a typecheck.)
- `npm run verify`: green.
- `checks:changed` (`CYCLICAL_SPEED=off`): 142 of 145. The three red ones are red the same way on plain `main`: `check-floating-player`, `check-starfieldplus-descent`, `check-starfieldplus-grand`.
- `check-omega-laws`: all 726 cells as listed.
- Two new checks: `check-terrain-sun-air` (16 claims, 21 plants) and `check-terrain-night-light` (13 claims, 19 plants). `check-terrain-two-suns` 19 plants, `check-omega-second-suns` 54. Every plant was seen red, just before the last merge;
  that merge did not touch the ground's drawing or the second suns' code.
- **Limits I moved, so look at them:** `check-terrain-readable`'s LINE from 5 cells to 20 of 1.5 million (nine cells differ by 4 of 255, by rounding; its two plants give 43 and 150). In `check-terrain-two-suns` three claims were tuned to the old halo
  and flash and are set anew, and one limit is tighter. `check-terrain-eye`: five worlds pinned anew; with no sun given to the air their old pins came back exactly. `check-starfield-terrain` asks whether the daytime moon and stars can be
  seen, not for their exact colours.
- Two fresh reviews, seven points and five; all mended. The mends of the second, and the flipping view, were not reviewed again.
- `check-starfieldplus` (a full rush under 8 ms) and `check-cyclical-nbody` are speed limits and go red here when the machine is busy; the first did on plain `main` too.

## To time (nobody can judge speed here)
Cycle 200, DOT SIZE 4, against c25db895, the sky filling half the screen or more: EN DANKOR's second world (galaxy 131268107) from 1.006, both suns low; the same under many clouds; and any one-sun world with deep air at sunset.
The glow is worked out for each cell of sky, once a sun. With `READ` on, also the same worlds after sunset, over land and over sea: every cell of ground is gone over once more there.

## Not proved
- Speed. A phone. HEAT was read in the code, not looked at.
- `main` is merged as of ffb06b16; `claude/ground-and-clouds` has nothing this branch lacks.
