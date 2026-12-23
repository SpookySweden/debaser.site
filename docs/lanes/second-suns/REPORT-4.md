# SECOND SUNS, fourth session: an evening worth staying for (2026-12-23)

**The last commit with both switches off is the one just under SECOND SUNS 4 READY; READY has them on.** Nothing went to `main`; Luke sees it first. The branch is cut from `c25db895`, with `main` merged in.

Your feedback (03:20Z and 04:21Z) is in: section 6, below.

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

## Two faults of today's site, each mended in a commit of its own
- **The flash at sunset with one sun: `00d3848f`, cut from `main`** (at 4e2abb4e), so it can land by itself. It is on `main` now. The sky brightened by 21 of 255 in a third of a degree; now by 1 at most.
- **The ground jumps to another place for a few pictures: `814e4650`.** Last time I had seen "one picture in 200" of this and not known why. A view at rest kept its world's turn by pointing into the
  list of bodies being drawn; when a moon came into view the list moved up, and the ground was drawn with another body's turn, and the sky at another hour. One line in `terrain/rest.ts`. It is on `main` now too.

## Not mended, seen on the way
- Soft blurred patches on some ground at evening. They were there with my light switched off. Left for the ground's own lane.
- By night a shadow is a cloud's only: the ground itself (hills, trees) casts none, by day or by night.

## The browser drive gets into its galaxy
It lacked two things the newer drive has: the sky's thread has to wait until its clock is moved, and you go in by two clicks, not the wheel. It also asks the page itself for its list, where the sky is drawn there.
- **On GitHub's Windows computer (run 51243431593), switches on: 1 line BAD of 18.** Everything about the suns is green: the passing one in the picture in 606 of 606 looks, brightening and fading evenly, gone after its
  three minutes; the caught one taken hold of, pulled out, stopped, and still stopped after a reload. The BAD line: it looked for the caught sun's mark once, on arrival, and not again (it found it itself 4 seconds later).
- It looks for up to 9 seconds now. **That was run here, on Linux, switches on: all green.** Not again on Windows, since one run was the brief.
- An earlier run here lost the passing sun from the picture in 40 of 606 looks, with another event. It has not come back since; the drive now says when it happens.

## Proof
- `check-terrain-sun-air` (new): 16 claims, 21 plants, every one seen red.
- `check-starfield-terrain`: a new claim, SUNSET, red on the old line.
- `check-terrain-two-suns`: three claims were tuned to the old halo and the old flash. Two are set anew, and its plants 9 and 19 bite again; the halo's part has moved to the new check. 19 plants.
- A fresh review: two must-fix (hills' light on the clouds over them; with three suns a glow where none stood) and five smaller. All mended; the four that can be seen in a picture have a claim. The mends were not reviewed again.
- `npm run verify`: lint, tokens, typecheck and build, no errors.
- `checks:changed`: 154 checks, four at a time (`CYCLICAL_SPEED=off`), 146 green at once. The other eight:
  - `check-terrain-eye`: five worlds with air are pinned anew. With no sun given to the air their old pins come back exactly, so nothing else moved.
  - `check-starfield-terrain`: it knew the daytime moon and the stars by their exact colours; now the sun's light lies over them. It asks instead whether they can be seen. Its six plants on this are red as they should be.
  - `check-omega-laws`: the ground's own known fault is mended and off the list. Two cells are red: see the top.
  - Red without this work too: `check-floating-player`, `check-starfieldplus-descent`, `check-starfieldplus-grand` (a time limit on this machine), and `check-owed-renders` (red on plain `main`: a film title's words).
  - `check-starfieldplus`: a time limit, only while others ran beside it. Green alone.

## To time (nobody can judge speed here)
Cycle 200, DOT SIZE 4, against c25db895, the sky filling half the screen or more: EN DANKOR's second world (galaxy 131268107) from 1.006, both suns low; the same under many clouds; and any one-sun world with deep air at sunset.
The glow is worked out for each cell of sky, once a sun.

## Not proved
- Speed. A phone. HEAT was read in the code, not looked at.
- `main` is merged as of 4e2abb4e, `claude/ground-and-clouds` at 7a1def9c (nothing newer on it).
