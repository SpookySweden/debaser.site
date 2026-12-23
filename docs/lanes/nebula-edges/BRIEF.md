# NEBULA EDGES: no cloud ends in a cut (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, with nebulae you can fly into (`app/lib/backdrops/starfieldplus/nebula/`, on the branch `claude/nebulae-3-landing`, not on `main` yet: Luke sees them first). Luke doesn't write code, has poor eyesight and judges by looking. He asked for them to "simulate how they truly form and act": a cloud's shape comes out of its laws (gas, a front that eats it, light), and nobody draws a shape. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

**What is wrong.** In `docs/lanes/nebulae-3/5-in-the-browser.png` the lower lump of a cloud ends in straight edges and square corners, as if cut with scissors. Real clouds don't. Possible reasons, none looked into: the gas reaches the wall of the block it is worked out in (it goes from -1 to 1 each way, and outside it there is nothing); the fan of light has six faces, and a shadow follows the edge between two; the little cubes that say where there is nothing (`CUBE`, `bare`) leave out gas at their edge; a look taken from outside is cut by its own frame.

# The work
1. **Find out which.** Find that cloud again (`scripts/drive-omega-nebulae.cjs` says which galaxy it was in), draw it large from several sides and at several ages, and show the reason: with it switched off the edge must go.
2. **How common is it?** A measure of straight edges that needs no eye (a cloud's outline, or the edge of its light, running straight for longer than its own lumps are wide), over at least two hundred clouds of every kind, from several sides. Say how many have it.
3. **Mend the law, not the picture:** no blur over the edge, no mask of a nice shape. If the gas runs into the wall, it is the gas that has to thin out before it, as a cloud's own weight and the turbulence would have it. Clouds that had no such edge should stay as they are, as nearly as can be, and say how much they change. The time it takes to make a cloud, and what a picture costs, no more than now.
4. **A claim** in `Temp/check-omega-nebulae.cjs` with that measure, seen red on the clouds as they are, and a plant for each reason you mended.
5. Pictures for the coordinator, before beside after, large: the cloud of `5-in-the-browser.png` and the three worst of your two hundred. Look at each one yourself. If a cloud now looks like a ball, it is wrong too.

# How to work
Branch `claude/nebula-edges` from the newest `claude/nebulae-3-landing` (NOT from `main`), pushed within 20 minutes and after every step. If that branch has landed on `main` meanwhile, merge `main`. Node 24 (its report says why). Run tests on your OWN machine: GitHub's queue is full. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). Before each step read `docs/lanes/nebula-edges/FEEDBACK.md` on `main` if it exists. The proof once, on the last commit: `npm run verify`, and the checks this can reach. Don't end your turn while a test still runs in the background. Never push `main` or `claude/nebulae-3-landing`, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop on that one and write what you know. A fresh review by a helper that hasn't seen your reasoning, 0 must-fix left.

`docs/lanes/nebula-edges/REPORT.md`, short and in plain words. The last commit's subject says **NEBULA EDGES READY**.
