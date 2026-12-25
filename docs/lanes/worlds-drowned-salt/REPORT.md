# DROWNED and SALT worlds: what was built (second pass)

Nothing is on `main`. Luke decides from the pictures.

## The pictures (in this folder)
- `salt.jpg`: SALT world s203p0 beside the desert world it would have been, five views each. New.
- `salt-way-down.jpg`: the same world, one place, twelve heights from 1.9 to 1.006 radii, no clouds. New.
- `orbits.jpg`: all twenty from orbit, their clouds taken off so the ground shows. New.
- `drowned.jpg`: DROWNED world s199p0 beside its ocean world. Not redrawn: its DROWNED column drawn again now is the same picture.

SALT's were drawn AFTER the missing white and the soft snow (`claude/missing-white` at 7d238e5e, SOFT SNOW READY) and BEFORE
`claude/terrain-readable`. They must be drawn again once that lands. (`missing-white` has one commit more, FOLLOW to an EYE world; it was not needed here.)

## What changed on SALT
- **From orbit:** wide pale pans (six at most, over 37 to 53 % of a world) in place of patches, each with sand round it, a line where its old sea stood, then bare rock.
- **The steps:** the height now follows how far a place lies from the nearest pan, so the old shores run side by side round it. From
  far off there are two great ones; coming down, lesser ones appear between them, then finer ones.
- **Three colours:** the pan, one sand, one rock. A SALT world no longer turns its land to its own pink, green or yellow, only leans a little to it.
- **The salt:** 0.73 to 0.80 of white's light, by a cooler tone, from orbit as from the ground.

## What still falls short (two fresh reviews said the first one; I stopped there)
- **From the ground the steps read as dark lines on level sand, not as higher and lower.** The ground is drawn nearly flat at every
  height a visitor can stand at (a step is 0.0002 of the world's radius), so only the line and its shade can say it. What I would try
  next: a lighter edge along the top of each line, and it is best done with `terrain-readable`'s shading, not before it.
- **At dusk the lines are nearly lost** in the light and dark patches the ground is drawn with. The desert beside it has the same patches; they belong to `terrain-readable`.
- Where two pans lie close, their shores meet, and from orbit that looks knotted, not like two clean rings (s128p0, s192p0).
- Three worlds lean to their own colour still: s128p0 green, s130p0 yellow, s138p0 mauve.

## DROWNED
Not changed. The largest piece of land on each of the ten is 0.03 to 0.07 % of its world (a thin ring), and nowhere on it is one more than 0.018 radians from
water. The claim LAND now holds it under 0.15 % and 0.03. The green lowland in the strip's corner is the near side of such a ring seen from low down.

## The rule, and how many (as before)
A rocky world with air whose own numbers make it an ocean, in a system older than 0.6, is DROWNED; one they make a desert is SALT. Ten of each, in 18 of the 320 systems:
- DROWNED: s14p2 s132p1 s159p1 s191p1 s192p1 s198p1 s199p0 s238p1 s252p2 s259p0
- SALT: s63p0 s128p0 s129p0 s130p0 s138p0 s192p0 s203p0 s207p0 s238p0 s248p0

No new dice throw. To come across one a visitor follows a planet in one of those systems; no button leads there yet. A world let loose from its orbit loses the
name on its card, as an EYE world does, though its ground stays.

## Lines in shared files
`planet.ts` (kind, age, sea share, the one call for the shape and its slope), `biome.ts`, `finish.ts` (no planes on either, no brushes on SALT), `hue.ts` (SALT is
never turned to another colour), `palette.ts` (the salt's limit, its sand and rock keep their hue in the light, its rock's colour), `atmosphere.ts`, `skycover.ts`,
`globe.ts` (fog, cliffs), `true-colour.ts`, `home-arrival.ts`, `edit-model.ts`. The rest is in `drowned.ts` and `salt.ts`. SHATTERED must add its own line in
`kindOf` after the EYE one. `Temp/terrain-eye-others.json` is what `claude/missing-white` at 7d238e5e draws, not yet `main`: whoever lands second pins again.

## Views to time (coordinator, on the real graphics card)
s199p0 (DROWNED) beside a young ocean world, and s203p0 (SALT) beside a young desert world: from orbit, at 1.12, 1.02 and 1.006 radii.

## Checked
- `Temp/check-terrain-drowned-salt.cjs`: every claim holds; each of its 23 planted faults seen red. New claims: STEPS, THREE (colours), GENTLE (the salt's light, and that it is
  held by colour), and the size of DROWNED's largest island.
- `checks:changed` on this machine: 140 of 146 passed, one not judged (`check-build-trace`, no fresh build then). The five red are red without this change too:
  `check-floating-player` and `check-starfieldplus-descent` (red on plain `main` here), and three speed limits this machine is too slow for on both
  (`check-cyclical-dive`, `check-starfieldplus`, `check-starfieldplus-grand`). `check-terrain-rivers`, `-subrivers` and `-bake2` ran beside them: passed.
- Typecheck, lint, tokens, build: passed.
- STARFIELDPLUS: 1576 pictures in 27 scenes, cell for cell as before this pass (against 8dcffc3d).
- Two fresh-eyes reviews. No must-fix left in the code or the check. Left standing: the steps from the ground, and dusk (above).

## Not proved
- **The look in a real browser.** The flight (`Temp/old-fly.cjs`) went from orbit to 1.0076 radii and up again with no page error for both kinds, but its pictures here show only
  sky and no world: the sky's thread never reached the code that draws one. The first session's commit does the same on this machine, so it is not this change, but
  the first report's "no jump seen" rests on the same flight and should be looked at again. The same two flights passed on GitHub's Windows computers (run 51148383435);
  their pictures could not be fetched from here. `salt-way-down.jpg` is drawn by the site's own renderer, outside a browser.
- Speed; the live site; how it looks with `terrain-readable`.

## Left behind
The throwaway branch `fleet/worlds-salt-mxz3ekck`: deleting it was refused from here. Safe to delete.
