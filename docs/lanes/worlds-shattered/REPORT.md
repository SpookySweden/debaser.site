# SHATTERED WORLDS: the report (2026-12-22)

**Nothing is on `main`. Luke decides from the pictures.**

## The pictures (here, after the soft snow of `claude/missing-white`; before `claude/terrain-readable`, which wasn't READY)
1. `4-slabs-with-the-clouds-off.jpg`: six of them from orbit, clouds off. The shape reads best here: look at this one first.
2. `1-beside-temperate-and-volcanic.jpg`: one beside a temperate and a volcanic world, six views.
3. `2-two-more-shattered.jpg`: two more, the same views.
4. `3-all-of-them-from-orbit.jpg`: all 21, with their clouds.

The sun stands about 60 degrees round from where you look, so walls facing it are lit and walls turned away are in shade.

## Which worlds, how many
21 of the 320 systems' worlds. A young world (the first tenth of its life) that gets at least four fifths of an Earth's light, and would otherwise
have been a temperate or a desert world. Ocean, volcanic, ice and EYE worlds stay what they were.
s11p0 s11p1 s12p0 s18p0 s30p0 s32p1 s37p0 s39p1 s69p0 s87p0 s88p1 s89p0 s221p0 s222p0 s223p1 s225p0 s226p0 s237p1 s240p0 s245p1 s246p0.

**To come across one:** go into a galaxy, visit suns (NEXT, or a click), and look at the inner planets (first or second out) for a dark world with glowing lines.
Its card says SHATTERED WORLD.

## Checks
- `check-terrain-shattered.cjs`: all claims hold; all 25 planted faults seen red on the final code.
- STARFIELDPLUS and every other scene: 1576 pictures the same as `main` with `missing-white` in it.
- `check-terrain-eye` and the other `check-terrain-*`, `check-starfield-ground`, `check-starfield-terrain`, `check-cyclical-home-arrival`, `check-cyclical-edit`: pass.
- Of the checks this can affect, five failed in the big run. Alone, `check-cyclical` and `check-cyclical-prefetch` pass. Three fail the same way without this work
  (`main` + `missing-white`, same machine): `check-floating-player`, `check-starfieldplus-descent` (a pinned print), `check-cyclical-dive` (a speed limit).
  They were not tried on plain `main`.
- Typecheck, tokens and build pass; lint has no errors in the backgrounds' folder (the whole repo was linted on GitHub on an earlier commit only).
- A real browser: from orbit to the ground and up again, twice (a day leg and a night leg), no page error. The world turns as you fly, so the day leg reached the ground at dusk.
- Two fresh-eyes reviews. The second had two must-fixes (the tilt and the seams didn't read by day; two claims could pass wrongly). Both were reworked after it;
  nobody fresh has looked since.

## Not proved
- **Speed.** Not judged. The torn edges cost extra noise near a plate's edge, and the look past the horizon reaches five times as far on these worlds.
- **No jump** was judged from still pictures a second or so apart, not from film. In one flight, where the world lit up while the camera was already low, the
  first picture was a broad field of orange (coarse ground, seams drawn wide) and the next was right.
- Clouds still break up the seams from orbit on the cloudiest: s225p0, s245p1 and s221p0 are the busiest of the 21.
- From orbit a seam is drawn wider than it is, so it stays one line; it narrows as you come down.
- On ground over about 4 height units the overhead clouds thin out, because the camera stands near their deck (about 1% of the land at the last count).

## Views to time (coordinator)
s12p0 from orbit, then at 1.12, 1.02 and 1.006 radii, beside temperate s71p0 at the same heights; and s237p1 at 1.006 along a seam at night.

## Lines in shared files
- `planet.ts`: the kind, its water, one line in `kindOf` and its age argument (as agreed with DROWNED and SALT), the calls into `shattered.ts`.
- `biome.ts` (its ground), `finish.ts` (one brush; no flat planes on it; the plate's lift carried), `hue.ts` (its colour by height), `palette.ts` (dark rock, lava in its own colour),
  `globe.ts` (how tall it stands; how far the horizon looks), `true-colour.ts`, `home-arrival.ts`, `edit-model.ts` (the card). More than one line in `planet.ts`, `biome.ts`, `hue.ts`, `palette.ts` and `edit-model.ts`.
- `Temp/eye-digest.cjs` leaves the kind out; `terrain-eye-others.json` was made again from `main` + `missing-white`. DROWNED and SALT must make it again after merging.

## Worlds shattered by a crash (not built)
A crash leaves nothing on a world that its ground can read. It would take a record kept with the world (when, where on it, how hard), saved with the universe and
handed to `makeWorld`, and the same ground made from it on every visit.
