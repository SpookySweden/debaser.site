# NO BARS 2: report

Branch `claude/no-bars-2`, from `main` at be969355e, 24 December 2026. No switch. No database, no artwork, `main` not touched.

## What isn't right, or is yours to say
- **A pattern in the web still stands twice** at the top and at the foot when the page's strip isn't there: 7 in 100 of the picture's height at 2400x1290 (3.5 at each side), 11 in 100 at 1920x1080. Black holes don't; a bright knot of the web can. Seen on the stills if you look for it.
- **Where a hole is left out, the web round it isn't filled in.** The empty patch it has eaten, or the blue cloud round it, goes on without its ring and disc.
- **A hole that has only one place on the window can still be cut by the window's edge** (1000x1400 at 39:00, at the left). There is nothing twice about it, and a drag brings it in.
- **While you drag, a hole near the edge changes sides** dot by dot, in a fifth of a second.
- **In the opening**, between 1:12 and 1:39, the glowing places left out come up at the other side as the light pours out everywhere.
- **The crunch is `main`'s picture**, small copies and all, as the brief asks.
- Not looked at in a real browser: the pictures are the site's own engine, without the page round it.

## What you will see
- **WHOLE (the key W): the web to all four edges in one light.** No dotted line, no dimmed strip, no fade, no dark corner. It goes on behind the page's bars; the map stands where it stood.
- **A black hole is there once**, whole, on the side where more of it stands, ring and light with it. HOME's ring and the click's bracket are whole on the seam too.
- **The opening's glowing places** are there once as well, and no longer cut flat where the map went round.

| Window | Universe seen, today | New | There twice, today | New |
|---|---|---|---|---|
| 1920x1080 | 100 in 100 | 100 | 11 in 100 (dimmed) | 11 |
| 2400x1290 | 100 | 100 | 7 | 7 |
| 2400x1290 with the page's strip (yours) | 100 | 100 | none over the strip | none |
| 3440x1440 | 100 | 95 | 16 | 12 |
| 1000x1400 | 100, a third of the height | 41, all of the height | 64 | 12 |

## What I decided
- **"12 in 100 on a side" is both ends together.** Counted at each end alone, 3440x1440 would be 8 and not need coming nearer, and the brief names it as one that does.
- **Every hole, not only the great ones, is there once**, also where both places would hold all of it: one rule, and nothing to give the loop away.
- `fitBox` in `survey.ts` is still the one function that says where the universe lies; `x0` or `y0` is under 0 where it is larger than the window. `block.ts` is not touched; `SURVEY.dim` and `SURVEY.line` stay only for it.

## Proof
All on this lane's own machine, code as of 056010142 (after it only this report).
- `Temp/check-omega-no-bars-2.cjs`: 119 claims in six parts (one light, no line, each hole once, how much is seen, hands, nothing left on the resting web); nine planted faults, each seen red.
- The resting web and closer in, all hours, and WHOLE in the crunch: 331 pictures, `main`'s cell for cell (`Temp/NO-BARS-2/same.cjs`). STARFIELDPLUS and OMEGA by `same-sky.cjs`: 1,604 pictures in 27 scenes, all the same.
- **Time:** never dearer than `main`, 2 to 70 in 100 cheaper, at four windows and seven hours, turn about in one process (`Temp/NO-BARS-2/cost.cjs`).
- `npm run verify` passes here and in a fresh clone (after `npx next typegen`).
- `checks:changed`: 136 of 138 green. `check-starfieldplus-descent` is red on this branch's starting point too, with the same words. `check-starfieldplus-grand` was red once among the others (one claim of 165; which one I did not keep), and green twice alone, here and on the starting point. It asked for a full run because this machine never had one; not done.
- THE BLOCK's own check: 82 claims, green, not changed.
- **Claims changed on purpose:** WHOLE's check (`check-omega-survey.cjs`, 133 claims) said the strips are the map dimmed; now that they are the web in its own light, and that a window of another shape is come nearer to. Two of its planted faults and one of the black ending's were given their new lines.
- `main` has moved since: it merges without a clash (tried, not pushed); the merged code was not run.

Stills, BEFORE beside NEW, full size, four windows, five hours, brown and near-black: `Temp/NO-BARS-2/stills/`. The film, 15 s (out, stand, drag, in): `Temp/NO-BARS-2/whole.mp4`.
