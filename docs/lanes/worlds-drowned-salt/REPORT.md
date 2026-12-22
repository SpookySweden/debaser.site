# DROWNED and SALT worlds: what was built

Nothing is on `main`. Luke decides from the pictures.

## The pictures (in this folder)
- `drowned.jpg`: DROWNED world s199p0 beside the ocean world it would have been, five views each.
- `salt.jpg`: SALT world s63p0 beside the desert world it would have been, five views each.
- `orbits.jpg`: all twenty from orbit, their clouds taken off so the ground shows.

All were drawn AFTER the missing white was mended (`claude/missing-white` is merged in here) and BEFORE `claude/terrain-readable`,
which had not said READY. They must be drawn again once it lands.

## The rule, and how many
A rocky world with air whose own numbers make it an ocean, in a system older than 0.6, is DROWNED; one they make a desert is SALT.
Ten of each, in 18 of the 320 systems (s192 and s238 have one of each):
- DROWNED: s14p2 s132p1 s159p1 s191p1 s192p1 s198p1 s199p0 s238p1 s252p2 s259p0
- SALT: s63p0 s128p0 s129p0 s130p0 s138p0 s192p0 s203p0 s207p0 s238p0 s248p0

No new dice throw. To come across one a visitor follows a planet in one of those systems; no button leads there yet.

## Worth knowing
- Some SALT worlds have pink, green or yellow land round their pans: that is the site's own rule that tints a dusty world. The salt stays pale.
- The pans are kept off pure white and dusted, but by day they are still a large pale area.
- A world let loose from its orbit loses the name on its card, as an EYE world does, though its ground stays.
- A SALT world's hills are rounder than a desert's, and its cliffs brown, not rust.

## Lines in shared files
`planet.ts` (kind, age, sea share, the one call for the shape and its slope), `biome.ts`, `finish.ts` (no flat planes on these two),
`palette.ts` (salt and its dust keep their colour), `atmosphere.ts`, `skycover.ts`, `globe.ts` (fog), `true-colour.ts`,
`home-arrival.ts`, `edit-model.ts`. The rest is in `drowned.ts` and `salt.ts`. SHATTERED must add its own line in `kindOf` after the EYE one.
`Temp/terrain-eye-others.json` was pinned from `origin/main` at d681a91a: whoever lands second pins again.

## Views to time (coordinator, on the real graphics card)
s199p0 (DROWNED) beside a young ocean world, and s63p0 (SALT) beside a young desert world: from orbit, at 1.12, 1.02 and
1.006 radii.

## Not proved
Speed; the live site; how it looks with `terrain-readable`; a daylight landing on a SALT world in the browser (that flight came down at night).

## Checked
- `Temp/check-terrain-drowned-salt.cjs`: 10 claims hold, each of its 15 planted faults seen red.
- `checks:changed` on GitHub's computers: 138 of 138 passed, with typecheck, lint, tokens and build. `check-terrain-subrivers` here too.
  The last change (the dust on the pans) came after that run: this check, EYE's, TRUE COLOUR's, typecheck, lint, tokens and build ran again on it.
- `check-cyclical-true-colour` and `check-starfieldplus-omega`, said to be red on `main`, are green on `main` and here.
- STARFIELDPLUS: 1576 pictures in 27 scenes, cell for cell as `main` has them (before the dust change, which touches SALT worlds only).
- A real browser, one of each kind from orbit to 1.008 radii and up again: no jump seen, no page error.
- A fresh-eyes review: 0 must-fix.
