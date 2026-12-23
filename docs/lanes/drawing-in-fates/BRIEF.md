# THE DRAWING IN, step 3: the universe ends by its new law (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots that you travel without a cut, from the web of galaxies into a galaxy, to a star, a world and its ground, over an hour-long cycle that ends in a crunch and begins again. Luke doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

Steps 1 and 2 are done: `cyclical/drawing-in.ts` holds the law, switched off, with its check and counts (`docs/lanes/drawing-in-law/`, branch `claude/drawing-in-law`), and a second film shows it: as the universe draws in, everything falls sooner; one dark edge spreads from the heaviest hole, reaches out to every other hole with bays, and has no drawn rim. **Luke has seen that film and says: "new one looks good"** (2026-12-23). This step makes the universe do it, behind one switch.

# 1. The fates (`rails.ts`)
**Do.** `rails.ts`: `makeCycle`'s `when` and its twin in `patchRailsOf` go through D1 from a named cycle (`DRAWN = { on, from }`, as `SCARS.from`), for matter and goo alike. New columns `by` (hole or horizon) for matter, goo and patches. `takes`: a dot the horizon took is added to its owner's list at the later of its own date and its owner's joining, so **every hole's final weight is today's**. A dot the horizon takes does not spiral into its hole (`fallInto`): it stays on the web until its date.
- Everything that reads `swallow`, `owner` or `takes` keeps its code and gets new numbers: `great.ts`, `great-stages.ts`, `fated*.ts`, `places.ts`, `surroundings.ts`, `hole-look.ts`, `web-bend.ts`, `stream-look.ts`, `web-crash-marks.ts`, `last-blue.ts`, `sim.ts` (`swallowWords`, `galaxyLine`, the hover's NEXT IN).
- **Count again and report:** meetings a minute (`Temp/cyclical/gl2/count.cjs`), great collisions kept, fated crashes that still fit, the red glow's claims.

**Proof.**
- No galaxy stands or lights differently before it is taken (places and `ignite` equal to today's, all 18,050, 20 universes).
- Every hole's weight at f 0.85 equals today's; **every picture from 51:00 on is today's, cell for cell** (`node Temp/SPLIT-OMEGA/same-sky.cjs`-style, on the cyclical scenes).
- MEDIUM and LOW agree with HIGH on every patch's date and `by`.
- A cycle before `DRAWN.from` is today's to the last number.
- **Broken on purpose:** one date read from a dot and not its patch; one hole a hundredth heavier at POINT B; `takes` filled at the dot's own date.
- Timed on the laptop at minutes 36, 40 and 44 against main (`Temp/red-glow/laptop.cjs`): the web no dearer than main's at minute 32.


Changes to the above, decided after the second film (these win):
- `REACH_OUT.share` is 1 and `BAND.lead` 0.06, the lead of a thing capped at its date less the turn, so that nothing dims before the turn. If `drawing-in.ts` on `main` doesn't have them, set them, count again and write the figures in.
- **Only what a hole takes falls into it.** `fallInto`, `stream-look.ts`, `web-bend.ts` and `hole-look.ts` read hole-taken dots only. What the edge takes stays where the web has it until its date.
- `takes`: an edge-taken dot is still added to its owner's list, at the later of its own date and its owner's joining, so every hole's weight at 0.85 of the hour is today's. From its joining on a hole is quiet: `holeLookOf`, `pullOf`, `bubbleOf`.
- A hole that has joined takes no more. A hole whose end lies within the two discs' radii of the heaviest is its twin and is drawn and undrawn with it.

# 2. The band at the edge, and the dust (`cyclical/rim-look.ts`, new; `sim.ts` `drawMatter`; where dust is counted)
- `BAND = { lead: 0.06, after: 0.005, kind: { dwarf: 0.75, spiral: 1, giant: 1.25 } }`. Through its lead a galaxy the edge will take keeps `0.25 + 0.75 * shown` of its light, a little cooler (through `seeing/matter.ts`, never a colour set by hand); its oval turns along the coast and is drawn up to three times as long. For `BAND.after` past its date it stays as a dotted stroke, fading.
- Dust dots the edge will take count `shownAt(date, lead, f)`, not 1, wherever they are counted into squares (`countGoo`, `countSlice`, `fieldOf`).
- Nothing is drawn inside the dark: no ring, no glow, no line. A joined hole's disc and ring fade over 0.01 from its joining.
- **THE RULE THE ENDING HANGS ON: from 0.854 of the hour every hole of the cycle is back, drawn exactly as `main` draws that frame, and from 51:15 on every picture is today's, cell for cell.** The crunch and the opening he loves don't change.
- Proof: at 42:00, 43:00 and 44:00 on the whole map, three universes, along 72 lines out from the heaviest hole, lit cells climb from a tenth to nine tenths over at least 12 cells, and the rim's distance differs by a quarter of its mean or more.

# 3. What else has changed since this was designed
ONE LIFE (a galaxy ages the same for everybody), OUT BEFORE THE END (`way-out.ts`: you are put out over the hole that took your galaxy, by minute 51), WEIGHT, second suns' dates. Go through every reader of a galaxy's date. For a galaxy the EDGE takes while you are in it: today's way out, with the picture going dark, but out over the place where it was (there is no hole that has it). The hover's words for a galaxy (`swallowWords`) must stay true: no new sentence, leave a word out rather than say something false; list what you left out.

# For Luke, in `docs/lanes/drawing-in-fates/`
The site's own page, not a sketch: a film of minutes 34 to 60 in one minute, the whole map, and a second from the view at rest; four large stills. H.264 MP4 under 15 MB each. The switch is `DRAWN.on`; the branch ends with it on in a last commit of its own. Name the views to time: the whole map and the resting view at 44:00 to 46:00, DETAIL HIGH.

# How to work
Branch `claude/drawing-in-fates` from the newest `main`, pushed within 20 minutes and after every step. Run tests on your OWN machine: GitHub's queue is full; the fleet (`node scripts/fleet.cjs`) only for what needs Windows. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). Before each step merge `main` and read `docs/lanes/drawing-in-fates/FEEDBACK.md` on `main` if it exists. STARFIELDPLUS, the other background, stays cell for cell: `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`. The whole proof once, on the last commit: `npm run verify`, `npm run checks:changed`. Don't end your turn while a test still runs in the background. Never push `main`, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop on that one and write what you know. Every new claim is seen red first. A fresh review by a helper that hasn't seen your reasoning, 0 must-fix left. You can't judge speed: name the views for the coordinator to time on the laptop.

`docs/lanes/drawing-in-fates/REPORT.md`, short and in plain words: what a person sees, what isn't proved. The last commit's subject says **DRAWING IN FATES READY**.
