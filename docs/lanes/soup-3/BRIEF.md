# SOUP 3: the clearing at 4:50, and everything it needs to go live (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots that you travel without a cut, from the web of galaxies into a galaxy, to a star, a world and its ground, over an hour-long cycle that ends in a crunch and begins again. Luke doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

`claude/soup-2-1222` (568ace66) has the soup: `cyclical/soup.ts`, switched off (`SOUP.on`), and `Temp/SOUP-2/` (`film.cjs`, `stills.cjs`, `close.cjs`, `cost.cjs`). From 3:00 to 4:58 of the hour the opening's rainbow comes loose into a spectrum, bubbles into white, the first elements form, sound runs through it, it cools to gold and orange, it clears, and the web is there. Luke has seen the film and says yes to it, but for one part (typed, 2026-12-23): **"the clearing part needs work at 4:50"**.

# 1. The clearing (4:43 to 4:58), first and most
What is there now: the whole glow dims evenly, like a picture faded out, and blue threads that lie somewhere else than the gold ones are faded in under it. Nothing happens; one picture is swapped for another. What did happen, in truth: a glowing fog in which light could go nowhere turned to clear gas, and the light it held flew free in every direction at once. Make that an event with a cause, in the same one field as the rest of the soup:
- **It clears in places, not everywhere at once.** Fog turns clear where it has cooled enough: it opens in holes and lanes that grow and join, with a soft bright lip where the change is going on, until the last of the fog lies along the thickest threads and goes.
- **The light goes free:** as a place clears, its glow doesn't dim where it stands, it leaves. Find how that reads in dots (a front of pale gold light running outward through what is already clear, crossing others; the last scattering as a thin bright skin), and keep it gentle: no flash.
- **The web is what was under it all along:** the gold ridges of the last fog and the web's threads must be the SAME threads. Today they aren't. The rings of the sound stay where they stopped, as faintly more matter on circles, for whoever looks.
- **It ends in true dark,** and the first thing seen in it is the web at its faintest, not a jump. At 4:58 today's web, dot for dot, as now.
Try three ways, films of 4:36 to 5:05 at the pace of an hour's cycle and at ten minutes', look at them yourself, and keep the best; put the other two beside it in the report. It may take from 4:36 to 5:00 if it needs the time.
# 2. What it needs to go live
- `main` has moved by 800 commits: join it (`darkmatter.ts` clashes; the dark web and WEIGHT are new there).
- The corner's clock through these minutes (`AGES` in `cyclical/cosmology.ts`): a millionth of a second at 3:00, 20 millionths at 3:35, 3 minutes at 4:00, then evenly to 380,000 years at the clearing. Every reader of `yearsAt` before 0.08 of the hour looked at. No new words on the screen but those that are there: list any that no longer tell the truth.
- A page opened between 3:00 and 4:43 must not show the soup coming in with a jump; reduced motion, SANDBOX's speeds and running time back; the other ways of seeing (GASES, HEAT, WEIGHT): decide what each shows and say why.
- From inside a galaxy's place and close up it is the same soup, and looking round turns it (`close.cjs`).
- DETAIL below HIGH, and what it costs: at DOT SIZE 4 it was just over the budget near 3:09.
- Still switched off at the end, one switch; the last commit turns it on, by itself, so it can ship alone.
# For Luke
`docs/lanes/soup-3/`: the film of 4:30 to 5:05, 25 seconds, and the whole soup, 45 seconds; four large stills of the clearing. H.264 MP4 under 15 MB each. Look at them yourself first.

# How to work
Branch `claude/soup-3` from the newest `claude/soup-2-1222`, pushed within 20 minutes and after every step. Run tests on your OWN machine: GitHub's queue is full; the fleet (`node scripts/fleet.cjs`) only for what needs Windows. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). Before each step merge `main` and read `docs/lanes/soup-3/FEEDBACK.md` on `main` if it exists. STARFIELDPLUS, the other background, stays cell for cell: `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`. The whole proof once, on the last commit: `npm run verify`, `npm run checks:changed`. Don't end your turn while a test still runs in the background. Never push `main`, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop on that one and write what you know. Every new claim is seen red first. A fresh review by a helper that hasn't seen your reasoning, 0 must-fix left. You can't judge speed: name the views for the coordinator to time on the laptop.

`docs/lanes/soup-3/REPORT.md`, short and in plain words: what a person sees, what isn't proved. The last commit's subject says **SOUP 3 READY**.
