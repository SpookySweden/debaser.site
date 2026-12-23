# NEW GROUND, piece 0: the night
**What he sees:** coming down on the night side, starlight comes up over the dark ground little by little. It no longer lights up in one picture.

One line of drawing, in `globe.ts` (`nightOn`): the night's own ink goes into its starlit one by how much starlight there is (`starIn`, from 0.16 down to 0.08 radii). `darkInks` still goes at the first starlight, but that no longer shows: with none, both ways give the same ink.
The switch is `GROUND.on` in `terrain/ground-on.ts` (off). On, the ground is paper with every piece built so far; `GROUND.night` takes this one out by itself.

| Film 4's evening world, coming down, share of the land that changes in one picture | worst picture | a middling one |
|---|---|---|
| paper as it was | 13.96%, at 0.159 radii | 0.71% |
| **now** | **1.62%** | 0.33% |
| the old switch planted back | 13.96%: seen red | 0.71% |
| **the ground that is live** | **6.06%, at 0.111 radii** | 1.75% |

**The live ground has a milder form of the same fault: that is another push, and I changed nothing there.** It picks one of three whole starlight tones, so when starlight is about half in, much of the night side goes from the first tone to the second at once (from reading the code the sea does so together; the 6% is measured, which part of the land it is was not looked up).

**Proved, in a fresh clone of the pushed branch:** `node Temp/new-ground/night.cjs` (8 s, with the plant) · switch off, the same sky as `main` cell for cell in all 25 scenes of `same-sky.cjs` (1,604 pictures; STARFIELDPLUS among them) · lint and tokens · a build and a start with the switch ON: 60 pictures, no error (that view is the sky, not the ground: the ground itself was looked at in the bench's pictures).
**Not done:** timed. It is one more mix a night cell, only between 0.16 and 0.08 radii.
**Still wrong in the pictures, and paper's own:** teeth and dashes along the far edge of the land. The net (piece A) is for those.
