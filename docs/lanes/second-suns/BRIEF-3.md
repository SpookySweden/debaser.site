# SECOND SUNS, third part: two suns from the ground (coordinator, 2026-12-23)

You go on from `docs/lanes/second-suns/REPORT-2.md` (all of it is on `main` now, both switches off: `BRIEF.pass` and `BRIEF.caught` in `cyclical/fated.ts`). What waited for the new ground can be done: TERRAIN READABLE is on the branch `claude/ground-and-clouds`, proved and waiting for Luke's yes. **Cut `claude/second-suns-3` from the newest `claude/ground-and-clouds`**, not from `main`.

Luke's own picture, 2026-12-12: "imagine tattoine with two suns".

# Do
1. **A rocky world lit by both suns**, from orbit and from the ground (`terrain/globe.ts`; `twoAt` in `draw-lists.ts` has the second sun's direction, colour and brightness). Each lights its own half in its own colour, as the gas giants do now. By the new ground's rules: flat clear steps, few colours, nothing dithered against the screen, and it stays steady (STEADY in `Temp/check-terrain-readable.cjs`). Worlds BORN with two suns too: that part shows with the switches off, so it is what Luke sees first.
2. **Two suns in the sky, from the ground.** The second one's disc and its glow by its true size and light there, rising and setting with the world's turn. The sky takes its colour from whichever is up: one down and one up is a day of its own colour. Where the light of both falls, both; where only one reaches, that one's colour: this is what makes it look like two suns, more than the discs.
3. **Shadows:** the clouds' shadows from the brighter sun as today. A second set only if it costs next to nothing and doesn't make the ground busy: try it, look, and leave it out if in doubt.
4. **Moons and a ringed giant's shadow on its ring** still go by the first sun alone. If the same one or two numbers give them the second, do it; else leave it and say so.
5. A system born with two suns that a third passes: a world there is lit by its first sun and the brighter of the other two, so its second side could change suns in one step. Make it ease.
6. How common is it? Count, over 40 spirals: worlds born with two suns with ground you can stand on; how long a day there has two suns up, one, none. Say it in one line Luke can use ("about one world in N").

# For Luke, in `docs/lanes/second-suns/`
A film of 40 seconds, H.264 MP4 under 15 MB: standing on a world born with two suns, an evening from both up to both down, time running fast enough to see it. And two large stills: both suns low over land, and the same world from orbit, lit from two sides. Look at every one yourself first: is it beautiful, and can you read the ground?

# Prove
Your check's claims for each of these, every plant seen red. With both switches off, every world with ONE sun is the same picture to the bit as on `claude/ground-and-clouds`. Then one last commit with the switches ON (the PASS and the CAUGHT sun), and the browser drive on it: `scripts/drive-omega-second-suns.cjs` on Windows through the fleet, one run. That commit is where the branch ends; say which commit is the last with them off.

# How to work
Push within 20 minutes and after every step. `claude/ground-and-clouds` gets small commits on top while you work (it is never rewritten): merge it before each step; when it lands on `main`, merge `main`. `claude/new-worlds` adds three kinds of world at the same time and changes a few lines of `terrain/globe.ts`: keep yours together. Read `docs/lanes/second-suns/FEEDBACK-3.md` on `main` before each step if it exists.
Run tests on your OWN machine: GitHub's queue is full. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). The whole proof once: `npm run verify`, `npm run checks:changed`, every `check-terrain-*`. Don't end your turn while a test still runs in the background. Never push `main` or another lane's branch, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop on that one and write what you know. A fresh review by a helper that hasn't seen your reasoning, 0 must-fix left. You can't judge speed: name the views to time.

`REPORT-3.md` there, short and in plain words. The last commit's subject says **SECOND SUNS 3 READY**.
