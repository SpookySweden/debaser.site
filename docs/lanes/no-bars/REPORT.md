# NO BARS: report

Branch `claude/no-bars`, from `main` at 270d9c04b, 24 December 2026. No switch. No database, no artwork, `main` not touched.

## What you will see
- **WHOLE (the key W) shows the universe once.** The dotted lines are gone, and so is the dimmed copy beyond them, at every window shape. On an upright window there used to be three universes, one above the other; now there is one.
- **Its edge is the edge of sight.** Over the last tenth of the way out everything gets fainter and redder and thins out in single dots, to the page's own ground. The shape is a soft oval. What does not fit is quiet dark.
- **A black hole that comes to the edge goes as one thing**, dot by dot, ring and all, and is gone before the seam cuts it. The opening's glowing places do the same.
- **Rolling out and in is one move**: the edge closes in with the last roll and opens again with the first one in.
- **In the dark there is nothing to click, name or mark.** A drag still works from there. A roll in from the dark goes in at the middle.

## What I decided
- **The opening.** From the first moment to 0:14 its light fills the whole window as before; only the copies are gone. From 0:14 to 1:12 that light thins out from the edge until the ground is left. Nothing is cut.
- **The crunch is `main`'s picture, cell for cell, with no fade.** Its lights (from about 55:48) are the old holes of many small copies of the universe, so a pattern repeats there. The brief says the fade may not cut it, and one single universe would be a speck in the middle at that size. **This is the one place where a copy can still be seen: Luke's to say.**
- **The oval costs the corners**: about an eighth of the map is in the dark at any moment. A drag brings it in.
- **The last roll takes a little longer** (0.4 s from the furthest web, it was 0.3), so that the edge has time to come evenly.
- In HEAT, GASES and WEIGHT the edge is only fainter, not redder: colours mean something there.
- THE BLOCK (off unless the address asks) had the same lines and copies; it now ends as WHOLE does.

## Where it is
`cyclical/sight.ts` (new: the edge itself, its numbers in `SIGHT`), `survey.ts` (lays it), a few lines in `sim.ts`, `darkmatter.ts` and `block.ts`. `docs/omega-files.md` says so too.

## Proof
(Being finished: the wider checks are still running, what follows is what has ended.)
- `Temp/check-omega-no-bars.cjs`: seven parts, each seen red with its own fault.
- `npm run verify` passed at 4229b3a77; it is run again on the last code.
- `same-sky.cjs` against 270d9c04b: 1,604 pictures in 27 scenes the same, STARFIELDPLUS's among them; run again on the last code.

Stills, BEFORE beside NEW, full size, five hours, four windows, brown and near-black: `Temp/NO-BARS/stills/`. The film, 15 s: `Temp/NO-BARS/whole.mp4`. They are drawn by the site's own engine, not in a browser.
