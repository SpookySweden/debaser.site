# SECOND SUNS: report (2026-12-22)

**To ship before Luke's yes (both off, every picture as today): `63883117`. With both on: `006fc006`.** The switches are one word each in
`app/lib/backdrops/cyclical/fated.ts` (`BRIEF.pass`, `BRIEF.caught`), a commit each.

## To Luke first
- `pass.mp4` (38 s, 5 times real speed): a PASS seen from its system. A red star brightens at the upper right, goes by over the top, and fades.
- `caught-from-a-world.mp4` (28 s, 4 times real speed): a caught sun and the first sun either side of a world.

By itself a second sun is one cell, like any star behind it: nobody would have noticed it. So it has a glow and a cross of its own, and with
those it is plain in both films. No nearer one was needed.

## What it does
- The second sun is always a red dwarf (0.59 to 0.72 across, at most 0.8 of its host) that gives at most two thirds of its host's light:
  those are by far the commonest stars, and the first sun stays the one that lights the day.
- It pulls nothing, on its rails or off. No world can be lost to one, and RESET has nothing to undo.
- At a system born with two suns it goes clear outside the other one, and never sinks there.
- One that would sink stays wide where a world on a stretched orbit comes near the pair: the list's "safe" is worked out from how far that world is
  on the whole, not from its nearest (8 of 40 sinking ones looked at).
- Hold a CAUGHT one and pull it out past 1.1 of its orbit: it leaves. On its orbit it goes back; inwards it will not go. A PASS taken hold of, pulled
  by the WELL, or pushed by a NOVA of its own sun goes its own way. Other pushes don't touch it. One that has become a close pair can't be stopped.
- The mark is red and on the sun while it is there; a click on it flies to both suns and keeps them in the picture.
- How often: about one caught sun an hour in a spiral, 15 minutes of that hour, in one of its 224 systems (40 spirals of one cycle: 40 caught, no
  passes: their suns were lit only 21 minutes of the hour, and the list deals the caught one first). Lit the whole hour: 1 caught and 2 passes.

## Did the lead hold?
For its place, its disc and its light on a world, yes. For **brightening, no**: the drawing shows any sun as at least one whole cell. That is done
over the picture instead, in `drawFated`, with no `draw-*.ts` changed. What is left would need the drawing:
1. **A gas giant's second lit side comes on in one step** when the sun is a whole star (about a 44 degree cap, seen only while that giant is followed
   close). It needs one number on `Companion` (how much it shows), read in `twoLight` (`draw-lists.ts`).
2. A **rocky world followed** is lit by its first sun only: true of every pair today, the terrain takes one sun.
3. From the ground a second sun is a cell with no glow.

`crash-go.ts` (not on the lane's list) has three small changes: how a flight finds a second sun, and how far back it stands.

## For one that stays (not built)
Three places read one sun today. `conditionsOf` (`starfieldplus/climate.ts:119`) works out a world's sunlight from its own sun's heat and distance: the
second sun's would be added there from the moment it settles, by the shared clock. `warmthOf` (`cyclical/edit-model.ts:457`), the EDIT card's SURFACE,
would add it the same way. What a world's ground and life are made from is worked out once per world, so those would have to be made again then.
(Read in the code, not tried.)

## Proof
- `check-omega-second-suns`: 17 claims, and 30 plants, every one seen red.
- In a real browser on GitHub's Windows computer (`scripts/drive-omega-second-suns.cjs`): green, a whole PASS from its mark, and a CAUGHT one held, let
  go, gone, and still stopped after a reload. An earlier run here found the glow punching a black disc in a theme's tinted sky; mended, with a claim.
- Both off against `main` (`same-sky.cjs`): all 1,576 pictures the same, cell for cell. Both on: the same too, as none
  of those scenes has a second sun in it at its moment; what one looks like is in the films and the check.
- Build, typecheck and lint clean. `checks:changed`, with `CYCLICAL_SPEED=off`: 125 checks, five red. Three are red on plain `main` on the same computer
  too: `check-cyclical-dive` (its pinned DRIFT), `check-floating-player`, `check-starfieldplus-descent`. Two were this change's and are mended:
  `check-omega-stretch` (a stand-in without the new field) and `check-sandbox-faults` (it looks for a crash whose slot a second sun may now have).
- A fresh review: two must-fix (the camera fought the hand; a mark could be lost while its sun was there), both mended, each with a plant.

- `main` merged again at the end (`3ee27258`, 131 commits; both on): the 17 checks nearest this one green, typecheck, lint and build clean, and with both off
  every picture still that `main`'s own. The browser drive and the 125 checks ran before that merge.

## Not proved
- **Speed.** To time: a world followed with a caught sun near, DOT SIZE 4 (galaxy 1350277008 of cycle 200, DANBEL VEXTEL II, about 5 minutes after it is caught).
- HOME (it is being switched off). A second sun seen from the ground of a world. The step in point 1 was read in the code, not measured.
- `check-omega-fated-marks` has a plant, `no-cap`, whose text is no longer in the code, so it plants nothing. It was so before this lane; left alone.
