# BODY EDITOR B6: notes and report (cloud lane, sessions 1 and 2, 2026-12-22)

Both steps, the FEEDBACK's must-fix, A, B, C and the KINDS are built. `claude/sandbox-faults` was on `main` before A was begun.

## What a person sees
- **A world's MASS up:** it swells where it stands, DENSITY held. However far it is taken it keeps its ground, air, clouds, rings and the
  moons it can hold (the rest fall in); the corner still says PLANET, and RESET leaves you at the same world. Before: a smooth ball,
  the word GALAXY, and RESET flew off to its sun.
- **A sun's MASS up:** it swells and burns hotter, live while dragged; SIZE, DENSITY, SURFACE and CLASS say FOLLOWS MASS. It stays in the middle,
  its system round it, the corner says SYSTEM. A world it swallows while you are at it: you are flown to the sun.
- **AS MADE** gives back the made numbers from any order of steps, in a press or two. What only followed a row comes home with it.
- **The card's line says what the ground is:** OCEAN, TEMPERATE, DESERT, ICE, VOLCANIC, METAL, AIRLESS or EYE WORLD.
- **One count of moons** on the card and on the label under the pointer.
- The held row is dim, reads [ HELD ], its keys are off; a line under the rows says which two move together. GRAVITY and ESCAPE on every
  body but a black hole. A gas world at 26,636 EARTHS (0.08 suns) becomes a small red star with one flash; under it, dark again.

## Pictures (this folder)
`A-world-before.png` / `A-world-after.png`, `B-sun-before.png` / `B-sun-after.png`, `C-moons-before.png` / `C-moons-after.png`: the same universe, `main` against this
branch, after ten presses of [ + ] on MASS (C: before any). From session 1: `1-sun-as-made.png`, `2-sun-mass-x3.png`, `3-gas-just-before.png`, `4-star-just-after.png`.

## How A and B work (`app/lib/backdrops/starfieldplus/loose.ts`)
An edit no rail fits still sets the system loose under real gravity. Each loose body now carries which body it is (`Free.part`), and after every step
the system's own numbers are written from them, so the code that draws, lights and visits a system on its rails goes on doing so. It holds while the sun burns: a sun
made a hole, gone dark or fallen into something leaves its worlds as plain balls, as before, with the camera held on what you edited.

## The FEEDBACK, answered
- **Must-fix.** The fault was wider than the one route: whenever the held row was itself off its made number, two rows pushed each other away for ever, on suns, worlds and
  moons alike. Now what is home stays home. 70,000 random routes and the named ones (HOLD, SURFACE) all end as made, to the last bit.
- **1.** A gas world lit by its SIZE no longer says FOLLOWS MASS. **2.** Rock, ice and metal made a STAR by hand are themselves again when their MASS changes, never a gas giant.
- **3.** SIZE dragged while MASS is held changes DENSITY, so it is read as DENSITY changed: TYPE by hand gives way then too.
- **4.** Over the top of DENSITY and back in one drag: meant. A hole has no DENSITY row. The card now says LESS MASS, OR [ AS MADE ] ON TYPE, BRINGS IT BACK.
- **The drive's red (0.601 became 1.26, not 1.20):** the mass itself moved. The number typed was right; twice as heavy, that sun swallowed a world and loose grains before it was
  read. The step types x1.2 and reads to a hundredth.
- **KINDS, where the two rules differed:** the ground goes by the light that reaches a world, its air and a roll of its own; the card went by cold alone. Of 1,125 worlds 196 said ICE over
  sea, green land, sand or bare rock, and 28 said ROCKY over ice. The card now asks the ground's own rule. No ground changed. Those worlds' MASS reads differently,
  since it goes by what they are made of. A moon has no ground to land on and is ICE by cold, as before.
  ICE or ROCK pressed by hand changes the stuff and not the ground: the line then reads, say, OCEAN WORLD · MADE OF ICE.

## Choices
- **A sun nobody has touched shows no HELD row.** By the universe's rule its density must change with its mass. Set SIZE or SURFACE, or press a HOLD, and exactly one is held.
- **Top of DENSITY: 1,000 G/CM3.** The densest white dwarf the card can make of a made sun is 36.5.
- **The camera stands still while a world is edited** (it backed off by as much as the world grew, so it looked the same). It eases back when the world is over twice as big as a visit shows it, in when under a third.
- A rocky world grown past 4.5 EARTHS keeps its ground: it was drawn as a banded gas giant.
- What the pointer is on covers what is behind it (OMEGA only): a sun behind a world's face was named, and its card opened, through it.
- Units go by what a body was made as. An ice world stays ICE when its sun is edited.
- The drive now always flies to one universe (`--cycle 426`): "the next hour's" put it in a galaxy with no lit sun.

## Consequences to know
- SIZE with DENSITY held changes the mass by the cube. HOLD MASS for a change of looks only.
- A sun at x2 loosens 304 of 319 one-sun systems, and worlds then fall in. As before.
- With its whole system in view a sun is a dot with a cross at any mass (true sizes): there MASS shows as the colour of its glow and its worlds falling in. Roll in to see it swell. Session 1 flew the camera in when a sun came loose; now the view stays where you had it.
- A loose sun goes on swallowing what falls in, so its MASS can creep up after AS MADE; it is then marked, truthfully.
- In the RAINBOW and NIGROSINE colour sets a sun's colour is dealt by its heat, so it changes hue as its MASS is dragged, off its rails as on them. In TRUE COLOUR it goes red to blue.
- [ + ] pressed many times very fast can lose a press or two: each press adds a tenth to the last number the sky sent back.

## Files outside the brief's list
`starfieldplus/`: `loose.ts` (new), `edits.ts`, `step.ts`, `draw-added.ts`, `draw-systems.ts`, `draw-worlds.ts`, `draw-moons.ts`, `framing.ts`, `whereabouts.ts`, `powers.ts`, `universe.ts`, `turns.ts`, `layers.ts`, `hands-picks.ts`, `step-ground.ts`; one line
each in `draw-open`, `draw-behind`, `draw-gas`, `draw-dust`, `flights`, `step-fly`. `cyclical/`: `dive.ts`, `road.ts`, `scenes.ts`, `scene-live.ts`. `Temp/check-cyclical-dive.cjs` section 13 restated.

## Time this
A sun's MASS dragged up and down with its system in sight, DOT SIZE 4. And a world's, at the world. Not judged here.

## The review
A helper with fresh eyes: two must-fix and three should-fix, all mended; asked again, one more must-fix and one should-fix, both mended, each with a claim and a plant.
Mending them turned up three more, mended the same way: RESET after a sun had been a hole put it where it had drifted; RESET straight after a rewind left copies flying; a galaxy
opened afresh showed the last one's loose system.

## Proof
The whole proof ran on `33f84572`. After it: a path nothing reached taken out of `edit-live.ts`, one claim made stronger, the drive's rolling in, and `main` merged once more (two files clashed, in their import lines only).
On the merged code these ran again: `check-cyclical-edit`, `-dive`, `-moon-weight`, `-true-colour`, `-live-step`, `-scenes`, `check-terrain-eye`, `check-omega-fated`, `-fated-live`, `-rolls`, the build and its trace, typecheck, tokens, and the drive.
- `check-cyclical-edit.cjs`: all held; new sections 13a2 and 14a to 14g. Plants (`Temp/cyclical/mutate-edit.cjs`): 116, all red. (On `33f84572` two stayed green. One showed a weak claim, now stronger and red;
  the other broke the path taken out, and went with it.)
- `drive-cyclical-edit.cjs`: OK on GitHub's Windows, and here, quiet and with every processor busy. It had failed now and then on "bigger in the sky": it stopped rolling in while the sun was still a dot, its orbits counting as light.
  It now rolls in until the sun's disc fills the middle.
- `checks:changed`: 198 of 202 passed. Red: `check-floating-player.cjs` and `check-starfieldplus-descent.cjs` (red on `main` here too) and `check-cyclical-dive.cjs` for its frame times only: all 567 of its other claims hold, and
  `main` misses frame times here too. `check-build-trace.cjs` had no fresh build there; run on one, it passed.
- `same-sky.cjs` against `main`: 25 of 27 scenes the same, STARFIELDPLUS's among them. `edit` differs by the card's words. `ground` differs only in what the pointer names (the hidden sun): every picture in it is cell for cell the
  same, and with that one mend taken out so are the words.
- Build, typecheck, lint, tokens: passed.
- **Not proved:** speed; how it looks to Luke; anything on the live site. FATED crashes leave a system off its rails alone (read in the code, not run). Going down to the ground of a loose world was not flown.
