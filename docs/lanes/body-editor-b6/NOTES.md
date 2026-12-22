# BODY EDITOR B6: notes and report (cloud lane, 2026-12-22)

Both steps are built. `claude/body-editor-b6`, from `main` at 040d468.

## What a person sees
- **A sun's MASS up:** it swells and burns hotter, live while dragged; SIZE, DENSITY, SURFACE and CLASS say FOLLOWS MASS. HOLD on
  SIZE changes the mass alone. If the change lets the system loose, the camera stays on the sun, close enough to see it.
- **A world's MASS up:** it swells, DENSITY held. A gas world at 26,636 EARTHS (0.08 suns) becomes a small red star with one flash;
  under it again it goes dark. Rock, ice, metal and ANOMALY only get heavier, till they are dense enough to fall in.
- **The held row** is dim, reads [ HELD ], its keys are off; a line under the rows says which two move together.
- GRAVITY and ESCAPE on every body but a black hole.

## Choices, where the brief left room or two lines rubbed
- **A sun nobody has touched shows no HELD row.** By the universe's rule its density must change with its mass, so DENSITY
  can't truthfully be held. Set SIZE or SURFACE, or press a HOLD, and from then on exactly one is held. Every other body: always one.
- The rule covers the suns the universe makes (0.6 to 3.2); under and over, a sun keeps its density (the cube root).
- **Top of DENSITY: 1,000 G/CM3.** The densest white dwarf the card can make of a made sun is 36.5. A collapse is undone by dragging MASS
  back down, by AS MADE, by RESET or by TYPE.
- Units go by what a body was made as: a lit world still reads in EARTHS, a dark sun in SUNS, so a drag means one thing on
  both sides of a line. The page also keeps a slider's ends still while it is dragged.
- A world's MASS row now ends at 332,946 EARTHS (one Sun) and SIZE at 60, but never past where the third number can follow.
- TYPE has STAR for a world and GAS for a sun. A world made a HOLE by hand keeps its real mass: it used to jump to several SUNS, so it
  now pulls far less. A white dwarf by hand still sheds 40% of its star's mass, and gives it back, as before.
- An ice world stays ICE when its sun is edited (rock or ice was decided again from the sun's warmth at every reading).

## Consequences to know
- SIZE with DENSITY held changes the mass by the cube: SIZE x2 is MASS x8, and moons fall in. HOLD MASS for a change of looks only.
- A sun x1.3 loosens 6 of 319 one-sun systems, x1.5 66, x2 304, x3 all: worlds keep their place and speed, so they fall in. As before B6.
- A gas world is drawn nine times as wide as the star it lights as (worlds and suns are drawn on two scales).
- Moons of a world that lights are held by 0.08 suns and may leave.

## Faults found outside these files (not touched)
1. `starfieldplus/whereabouts.ts` `freeInFrame`: a loose SUN's own drift is drawn about 11,000 times too far, its worlds' 52 times, so in
   the picture it slides away from them. The camera now follows the sun as drawn; [ FOLLOW ] shows the whole system as before.
2. `dive.ts` `sceneIn`: a loaded scene of a loosened system is not put back in that system's ruler, so a close view is not kept.
3. For `claude/sandbox-faults`: `resetLive` on a lone added body leaves its HOLD pressed (clear `live.es.book`'s sets there).
   What a sun swallowed stays through RESET until that lane lands.

## Files outside the brief's list
`Temp/cyclical/mutate-edit.cjs` (the plants, now side by side). In `Temp/check-cyclical-dive.cjs` and `Temp/check-cyclical-moon-weight.cjs`,
steps that read a SIZE edit as a look, or a sun's old size, first say which row is held; the camera's place is read as drawn; two steps press FOLLOW first.

## Time this
A sun's MASS dragged up and down with its system in sight, DOT SIZE 4. Not judged here.

## Proof
- `check-cyclical-edit.cjs`, new section 13 (a to g): held. 78 planted faults, all red (`Temp/cyclical/mutate-edit.cjs`).
- GitHub's computers: 123 of the 128 checks this change can affect, typecheck, lint, tokens, build: all passed.
- The other five, run here: `check-cyclical-dive.cjs` with speed left out (551 held), true-colour and omega-rolls passed;
  `check-build-trace.cjs` could not be judged (it wants a fresh build); `check-floating-player.cjs` fails, and fails the same on `main`'s files.
- `same-sky.cjs` against 040d468: 23 of 24 scenes cell for cell, STARFIELDPLUS's among them; only `edit` differs, by the card's new words
  in the first picture. (That ran before the last change, ice staying ice, which only the card reads.)
- `drive-cyclical-edit.cjs`: OK here and on GitHub's Windows, at its default moment (0.4). At `--at 0.52` it stops part way: how lit the
  sun's place is varies with the sky it lands on. B5's own drive also stopped at some hours, for want of a world.
- `ui-ux-auditor`: one must-fix and four should-fix, all fixed. Fresh-eyes review: two must-fix, fixed; three should-fix, two fixed, one handed to
  `claude/sandbox-faults` (above). Neither was run again on the fixes.
- **Not proved:** speed; how it looks to Luke; anything on the live site.
