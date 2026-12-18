# G2 claims for `check-omega-stretch` (draft, TRUE BODIES, 2026-12-18)

UPDATE 2026-12-18 ~16:30Z: G1 step 1 is on main (frame design: the followed system is drawn at today's size, every other system `gearG`
times farther; gear OFF = nothing changes), so claim 1 below reads the DRAWN sun disc's radius (`s.rad` at the sun's draw, sim.ts ~4298)
against the world's drawn distance from it, both in the followed system's own ruler: angle = 2 atan(R / (d x SUN)) needs no STARS
term at all. The gear-on scene is `SR.gearStars(true)` (see `Temp/check-omega-stretch.cjs` `visit(gear, omega, kind)`); SUN is set in
the check alone as G0's seam check did STARS (`SR.RATIOS.SUN = 52`, restored in a finally). Every claim below must also hold "cell for
cell as today" with SUN 1 (the shipped value): that is claim 6.

Status when first written: no G1 branch existed yet (checked `git worktree list` and the branches on 2026-12-18 ~11:50Z), so `check-omega-stretch` itself
does not exist; these claims are written to be added to it, in `Temp/check-omega-stretch-seam.cjs`'s style (tsc-compile
sim/def/stretch/knobs/engine into `Temp/...-out`, `ST.newStars`, `goTo`, `arrive`, `S.RATIOS.SUN = 52`, restore after). Each is
marked with what it needs from the wiring and what the PURE check (`check-omega-true-bodies.cjs`) already proves, so the sky claim
only has to prove the WIRING, not the law.

| # | Claim (card 7) | Read from the sim | Pure twin (already green) | Needs |
|---|---|---|---|---|
| 1 | The sun's angle at a world is within a tenth of true | the visit's first world, broadside: sun's drawn radius in cells / its gap from the world in cells, compared with `2 atan(R/(d x SUN))` (the law) within 5% (perspective); 0.53 deg within 10% for d/R 3.8-4.5 | `SUN:` (both claims) | `sizeSeen` wired for the sun's radius (G1), `stretched` handing `sunRadiusOf x size` (G2) |
| 2 | A thing falling into the sun is drawn meeting it | `addFree` a body at the sun's radius + its own, step one frame, render: the body's cell sits on the sun's disc edge (within 1 cell), not 52 radii out | `TOUCHING: a body falling into the sun` | G2 passes free bodies through `seenNear` (sun as anchor) |
| 3 | Two worlds that touch are drawn touching | two planets put on one rail (an edit/`addFree` pair, or the seam check's crossing orbit) touching; their drawn gap = (r1 + r2) x focal / (depth x STARS x SUN) within 1 cell | `SPHERES: two touching worlds drawn touching` | G2 `seenNear` for sister planets, the bigger anchoring |
| 4 | The lit side is unchanged | render the visited world's disc at SUN 1 and SUN 52 with the same camera: the lit side's tone (`night` vs `colour` of the disc, `toDaySide`) equal pixel for pixel on the disc | none (a sim claim) | `toDaySide`'s camera distance routed through the stretch (G1) |
| 5 | Rings and orbits at SUN 52 are as wide as the law says | a world's dotted orbit radius on screen = `a x SUN / (STARS x SUN)` of its place | `seen` (G0 law check) | none |
| 6 | SUN 1 is today (nothing moves) | every pinned STARFIELDPLUS picture dot for dot at the shipped ratios | G0's checks | none |

Plants for the sky claims (each must turn exactly its claim red): the ramp off (`sunRamp` returns SUN everywhere: claim 2 fails,
a crash drawn 52 radii away); a sphere with a hard edge (claim 3's sweep jumps); the sun radius left at `system.radius x size` for a
GROWN sun (claim 1 fails on a swallowed-heavier sun: `sb.grown`); free bodies not passed through `seenNear` (claim 2).

Pinned pictures G2 changes on purpose (re-pin only these, say why): the opening of a system (worlds as coloured cells on wide dotted
orbits: `check-starfieldplus-omega`, `-dots`, the beacons check's section 6 rolled-out skies), and nothing else; every other
picture must stay.

Open for 1218 (not for Luke): claim 4 needs a "same camera" at two ratios; with SUN 52 the system is 52 times wider, so the camera
must be placed by `toDaySide` in each; G1 owns that routing.
