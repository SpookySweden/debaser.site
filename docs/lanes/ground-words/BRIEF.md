# WHERE AM I, LOW OVER A WORLD: one line that names what is under you (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, travelled with the wheel from the whole map down to the ground of a world. Luke, the owner, doesn't write code, has poor eyesight and judges by looking. Of the ground he said (2026-12-22): "the terrain itself is also not readable yet". Its drawing is being mended elsewhere; this piece is the words.
House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

# The rule
An empty view is true and stays empty: nothing is painted into it. But you are always told where you are, and where the nearest thing lies. On the map that is done since today: rolled in on an empty part, a dotted line points to the nearest lit galaxy (`cyclical/light-way.ts`). Low over a world it isn't: over open sea, or on a wide plain, the corner says which world, and nothing about where on it.

# What he will see
In OMEGA's corner, only while you are low over a world's ground, one line in the corner's own words and size:
- `OVER OPEN SEA · LAND 400 KM NORTH`
- `A PLAIN · HILLS 60 KM EAST`
- `BY A LAKE · THE SEA 90 KM SOUTH-WEST`
- on a world with no water: `A CRATER FLOOR · ITS RIM 30 KM NORTH`
It changes when what is under you changes, and not at every step: it holds still long enough to be read.

# What to build
1. **What is under the middle of the view**, from the world's own ground: sea, lake, river bank, beach, plain, hills, mountains, ice, desert, forest or whatever grows there, crater, lava. Use the kinds and heights the ground is already made of (`starfieldplus/terrain/planet.ts`, `biome` and river tables), not the picture. At most a dozen words; each true by a rule you write down.
2. **The nearest other thing worth going to**, how far and which way: land when you are over water; hills, coast, river or ice when you are on a plain. Distance along the round ground, in KM, in steps a person would say (10, 20, 50, 100, 400). The way by the world's own north: its axis. Search in rings outward on the coarse ground, a little each frame, kept till you have moved: arriving must cost nothing you can measure.
3. **The line**: beside the others (`cyclical/readout.ts`, `whereLine`; drawn by `app/components/backdrops/CyclicalReadout.tsx`), only from the height at which the ground is drawn as ground. The corner may already hold seven lines at 1280 wide, and `light-way.ts` keeps room for it (`CLEAR`, 580 by 232 pixels): this line takes the place of one that says nothing down there, rather than being an eighth. Say which.
4. An EYE world, a gas giant, a moon, a world with no air: each its own words or no line; never a wrong one. On the night side the same words.

**Not:** marks on the ground, arrows, names for places, anything drawn in the sky; no change to the ground.

# Others at work
`claude/terrain-readable` (`terrain/globe.ts`, the drawing), `claude/worlds-drowned-salt` and `claude/worlds-shattered` (new kinds of world, later), `claude/body-editor-b6` (the card's TYPE follows the ground's kind: use the same word for the same thing), `claude/one-world-clock`. Read their files, edit none of them. Yours: a new pure file `cyclical/ground-words.ts`, your lines in `readout.ts` and `CyclicalReadout.tsx`, a meter or two in `dive.ts`.

# Proof
- `Temp/check-omega-ground-words.cjs`, each claim seen red first: over 200 places on 20 worlds the word is what the ground is there; the way and the distance to the named thing are right within 15 degrees and a fifth, checked by walking there on the world's own ground; over a sea the land named is land; the same words for two readers; it doesn't change twice within three seconds while you drift; no line on a gas giant. Plants: north turned round; the distance measured straight through the world; the word from the picture's colour; a line that flickers.
- `check-cyclical-readout`, `check-omega-one-story`, `check-omega-light-way`; `npm run checks:changed`, typecheck, lint, tokens, build. One check: `npm run checks -- --names x.cjs`. `check-starfieldplus-portrait` is a known red on `main`.
- A real browser at 1920 and at 1280 wide: over a sea, on a plain, by a coast. A fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.

# To Luke first
The words are his to choose. In `docs/lanes/ground-words/`: a table of every word and its rule, and three large pictures with the corner in them. Nothing goes to `main` before he has seen them.

# Done
Branch `claude/ground-words`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database, draw no artwork. Red twice for the same reason: stop and say so. A line in `docs/STATE.md`.
The last commit's subject says **GROUND WORDS READY**. Your last message: the sha; the words; what it costs on arriving; what isn't proved.
