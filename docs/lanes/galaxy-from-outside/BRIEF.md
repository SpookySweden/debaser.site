# THE GALAXY SEEN FROM OUTSIDE: why is it no longer clearly the brightest thing? (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds, a small universe drawn in dots; STARFIELDPLUS, another background, shares its galaxies. Luke, the owner, doesn't write code, has poor eyesight and judges by looking. What he wants of a galaxy seen from outside: you see at once which thing it is, against a sky that stays quiet and black.
House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

# What is wrong
`Temp/check-starfieldplus-portrait.cjs` has been red on `main` since bec9d547 (2026-12-22 15:18Z: "OMEGA opens in NATURAL" merged into the long red glow); it is green on 38dea37b, before that merge. Three claims fail, one behind the other:
1. line 320, giant: "the brightest patch is its heart": it lies 11 cells from the middle, 3 are allowed. (Likely harmless: a giant has a black hole's disc in its very middle, and the light beside it is the brightest.)
2. line 571, `spiral 4711 (age 0.4): the brightest thing at its far end`: 10324 against 2546 of sky, 4.05 times, 4.5 are asked.
3. line 636, the same spiral with no sun lit, held in the free colours: 2373 against 2546: the sky beside it is brighter than the galaxy.
So something in the SKY beside a galaxy seen from outside is brighter than it was, or the galaxy is dimmer.

# What to do
1. **Find it.** Make each picture on 38dea37b, on bec9d547 and on today's `main` (the check's own kit, `Temp/omega-crowd/portrait-kit.cjs`), side by side and large, with the patch the check found marked. Which layer is the bright patch: a far galaxy, a star, a cloud, the first glow? Take the two parents of the merge apart too: which of them brings it, or only both together? Do the same in OMEGA itself, where people see it, in NATURAL and in the free colours, with a spiral, a giant and a dwarf, at three ages.
2. **Say whether it is a fault to the eye**, picture by picture, before you touch anything. The check's numbers were set in the old free colours; in NATURAL inks have other strengths. Three outcomes are possible for each claim: the picture is worse and is mended; the picture is as good and the claim measures the wrong thing, so it is restated with its reason beside it, no looser than it must be; or both.
3. **Mend what is a fault**, at its cause and as small as it goes. The galaxy may not be made brighter to win: if the sky is too bright beside it, the sky is the thing to mend. STARFIELDPLUS's own pictures change only where the fault is there too.
4. No claim is loosened to get green. A restated one is seen red on a planted fault: a far galaxy drawn twice as bright beside it.

# Others at work (merge `main` often, few lines in their files)
The night sky near a star or a world (`starfieldplus/nightsky.ts`, `faraway.ts`, `cyclical/websky.ts`: `claude/night-sky-1222-d84432`; most far galaxies are becoming single dots there), clouds seen from inside (`claude/nebulae-3-1222`), one life for each galaxy (`claude/k1-one-life-1222`, about to land), AUTO's steps (`claude/auto-everywhere`), WEIGHT (`claude/seeing-4-weight`). If the cause lies in the night sky's files, write what it is and stop there: that lane mends it.

# Proof
The check green, or red only on what you leave to the night sky's lane, by name. Its plants (`node Temp/omega-crowd/mutate-portrait.cjs`) all red. `check-starfieldplus`, `-body`, `check-omega-nightsky`, `check-omega-never-darker`, `check-cyclical-true-colour`; `npm run checks:changed`, typecheck, lint, build; `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`, every picture that differs explained. One check: `npm run checks -- --names x.cjs`; without `--names` the whole suite runs. A fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.

# Done
Branch `claude/galaxy-from-outside`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database, draw no artwork. Red twice for the same reason: stop and say so. Pictures, large and labelled, in `docs/lanes/galaxy-from-outside/`; a look he knows that changes is shown to him first: say so plainly.
The last commit's subject says **GALAXY FROM OUTSIDE READY**. Your last message: what the bright patch was; which claims were faults and which weren't, and how you know; the sha; what isn't proved.
