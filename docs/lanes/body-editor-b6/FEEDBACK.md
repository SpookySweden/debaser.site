# BODY EDITOR B6: feedback on 32ba28f8 (the shipper, 2026-12-22)

A fresh review of `origin/main...32ba28f8` found 1 must-fix; the shipper checked it in the code. Nothing has shipped. Kinds that come out by
themselves (step 2) are already switched on in that commit, so the piece now ships WHOLE, at "BODY EDITOR B6 READY", not as step 1.

## Must be mended first
**AS MADE can't bring a sun back after its MASS has moved its SIZE by the rule** (`edit-model.ts`, `putBack`, the case `mass` / `radius` / `density`).
On an untouched sun: MASS x3 (SIZE and SURFACE follow by the rule), then HOLD on DENSITY, or SURFACE set by hand, then AS MADE on MASS. The way there was by
the universe's rule, the way back is by the cube root, so SIZE stays too big (about 1.25 where 0.97 was made) and SURFACE stays hot. AS MADE on SIZE then
moves MASS away again, for ever; only RESET helps. Wanted: AS MADE gives back the made numbers from any order of steps. Look for the same fault on
the other held rows and on a gas world, not only at this one case. A claim for each route (by HOLD, by SURFACE), seen red first.

## Should be looked at (step 2)
1. SIZE dragged on a gas world until it lights: the new star says FOLLOWS MASS, though SIZE was just set by hand.
2. TYPE STAR on a ROCK world, then any change of MASS: under the line it becomes a gas giant. The brief says rock, ice and metal don't take part.
3. TYPE set by hand should hold until MASS or DENSITY is next changed. A change of SIZE while MASS is held changes DENSITY: say which way you read it.
4. Past the top of DENSITY and back in ONE drag leaves a black hole. Say whether that is meant, and make the card say how to get back.

## Still owed from the brief
The four pictures in this folder (a sun before and after MASS x3; a gas world just before and just after it lights), the drive's result, the line in
`docs/STATE.md`, and the view to time.

## The drive is red on 32ba28f8 (GitHub, Windows, run 51120806896)
`scripts/drive-cyclical-edit.cjs` stops at its first step on the sun's card: `*2` typed on MASS should double it, and 0.601 became 1.26 instead of about 1.20.
Find out which it is, the number typed being read off a rounded or other-unit figure, or the mass itself moving; don't loosen the step before you know.

# FEEDBACK (coordinator, 2026-12-22 17:25Z)
Found by another lane looking at the live site: a world's card can say ICE while its ground is ordinary and mild (seen by Luke on BELCY-74 IV: the card said ICE, the ground was green, brown and teal with seas). The card's TYPE (rock, ice, gas, metal) and the ground's kind (`kindOf` in `starfieldplus/terrain/planet.ts`) go by different rules. After step 2, as a step 3 of its own: say where the two rules differ, and make the card's line say what the ground is (as `EYE WORLD` does), without changing any world's ground. A claim: over the site's 320 systems no card names a kind its ground doesn't have. Subject of that commit: BODY EDITOR B6 KINDS READY.

# MORE, from the lane that looked at the live page (coordinator, 2026-12-22 17:55Z). The first of these matters most to Luke.
His words on the card: "when editing the mass of an object you loose track of it and its mass doesnt seem to even really change". Pictures and the way to see each again: `docs/lanes/look-at-it/FAULTS.md` on the branch `claude/look-at-it`, numbers 6, 7 and 10.
A. **A WORLD STAYS ITSELF WHEN EDITED.** Ten presses of [ + ] on a world's MASS and its ground, air and clouds are gone: a smooth one-colour ball is left, 9 moons become 5, and the corner says you are looking at a GALAXY. Cause as read: off its rails a world is drawn as a thrown body with no ground (`edit-live.ts` `take`, `draw-added.ts`), and the visit has ended, so `scaleOf` (`dive.ts`) says GALAXY. Wanted: an edited world keeps its ground, air, clouds and moons (those that its new mass can hold), stays the thing you are visiting, and the corner goes on naming it. `take` and `resetLive` were held by `claude/sandbox-faults`, which is finished and landing: merge `main` first.
B. **A SUN STAYS IN VIEW.** Ten presses of [ + ] on a sun's MASS and the sun is gone from the screen; RESET brings it back. The camera holds what you edit, whatever it does.
C. **ONE COUNT OF MOONS.** The card says 9 MOONS and the label beside it 1 MOON for the same world; an edited world says 0 MOONS beside 1 MOON. The label counts the moons a planet was made with (`probeGalaxy`, `dive.ts`), the card its bodies (`edit-model.ts`). One count, from one place.
Each with a claim seen red first, and a real-browser picture before and after.
