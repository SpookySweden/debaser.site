# INSIDE A STORM: dark and close (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots that you travel without a cut, from the web of galaxies into a galaxy, to a star, a world and its ground, over an hour-long cycle that ends in a crunch and begins again. Luke doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

Since 2026-12-22 the storms of gas giants and rocky worlds have names and can be ridden: click one, the view goes with it (`starfieldplus/storms.ts`, `weather/`, `docs/lanes/storms/`). **But inside a storm it isn't stormy:** there is lightning, and no darker sky, no thicker cloud. Luke has said yes to this (2026-12-23): in one it is **dark and close, the light going greenish grey, cloud racing past, lightning lighting it from inside.**

# Build
The law first: what you see depends on how deep in it you are and how strong it is there, by the storm's own numbers (its strength, your distance from its eye, your height under its cloud), so it comes on and goes off by itself as you go in and out, or as it grows and dies round you. Nothing is switched by "riding".
1. **The light goes:** the sun's share dims under thick cloud, the sky's colour shifts by what light passes through that much water or gas (greenish grey on a water world; by the giant's own gases on a giant). Never pitch black by day: you can still read the ground's great shapes.
2. **Closeness:** you see less far; the far land goes first, then the middle. Cloud torn low, racing past in the wind's own direction, faster and nearer as it gets worse; layers at two or three depths that move at their own speeds.
3. **Rain, hail, dust or ammonia** by the world and its cold, slanting with the wind, in few clear strokes, not a screen of noise.
4. **Lightning from inside:** a flash lights the cloud round it from within, near ones light the ground for an instant with hard shadows; its rate by the storm's strength. No picture brighter than the page can take: a flash is short, at most a few in ten seconds, none at all with reduced motion (a slow glow instead).
5. **The eye:** where a storm is strong enough to have one, you come out into still, clear air with a wall of cloud round you.
6. From orbit nothing changes but that the flashes can be seen on the night side.
It must stay READABLE and steady: he has asked for no messy, boiling ground. Hold the share of cells that change from picture to picture, apart from rain and flashes, under what the same view has today plus a small amount you name. Paused, all of it stands still.

**Mind:** the new ground (`claude/ground-and-clouds`: `terrain/globe.ts`, `finish.ts` with `READ.on`) lands on `main` switched off while you work: make this work with it on and off. `claude/second-suns-3` changes the ground's light and `claude/one-world-clock` the clock (`airClock`): keep your lines together and merge often.

# For Luke, in `docs/lanes/storm-inside/`
A film of 40 seconds riding into a strong storm on a water world, through its eye and out, and 20 seconds in one on a gas giant; four large stills. H.264 MP4 under 15 MB. He sees it before it goes live, behind one switch.

# How to work
Branch `claude/storm-inside` from the newest `main`, pushed within 20 minutes and after every step. Run tests on your OWN machine: GitHub's queue is full; the fleet (`node scripts/fleet.cjs`) only for what needs Windows. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). Before each step merge `main` and read `docs/lanes/storm-inside/FEEDBACK.md` on `main` if it exists. STARFIELDPLUS, the other background, stays cell for cell: `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`. The whole proof once, on the last commit: `npm run verify`, `npm run checks:changed`. Don't end your turn while a test still runs in the background. Never push `main`, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop on that one and write what you know. Every new claim is seen red first. A fresh review by a helper that hasn't seen your reasoning, 0 must-fix left. You can't judge speed: name the views for the coordinator to time on the laptop.

`docs/lanes/storm-inside/REPORT.md`, short and in plain words: what a person sees, what isn't proved. The last commit's subject says **STORM INSIDE READY**.
