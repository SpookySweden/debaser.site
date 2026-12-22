# LOOK AT IT: see CYCLICAL OMEGA the way its owner does, and list what is wrong (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots that you travel without a cut, from the web of galaxies into a galaxy, to a star, a world and its ground, over an hour-long cycle that ends in a crunch and begins again. Luke doesn't write code, has poor eyesight and judges by looking at the live site. Lanes prove their own piece in the states they thought of; he keeps finding faults in the states between. On 2026-12-22 he found three in an hour:
- at a planet, with large galaxies all round it (`docs/lanes/look-at-it/luke-near-sky-1.png`, `-2.png`): "these do not really follow our design ... i believe this close to a planet that the outer universe shouldnt be so visible or look so close?" The rule (`starfieldplus/faraway.ts`): close to a star or world every far thing is drawn far off, and the sky reads as a night sky. He had probably stayed inside a galaxy while the cycle turned over.
- on the ground (`docs/lanes/terrain-readable/`): "really buggy and messy looking especially in motion ... the terrain itself is also not readable yet"; "the clouds actually look okay its just the shadow they cast can seem to be buggy".
- on the map: far galaxies bent round the web were "too messy visually" (now off).
House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

# The goal
A ranked list of what a person would notice is wrong, each with a picture or film and the way to see it again, found by LOOKING in a real browser across the states nobody tested. And the tools left behind so that any lane can film "before and after" of its own view. YOU MEND NOTHING: other lanes hold the files.

# His setup (use it for everything)
A window 1920 x 1080, DETAIL HIGH, colours NATURAL, CYCLE 10 (the hour runs in ten minutes), DOT SIZE 4 and again 5, the theme SIGNAL (page ground `#030705`) and once the default theme. The site on mock data from this repository (`Temp/run-mock-drive.cjs` starts it and a real browser; `scripts/drive-omega-journey.cjs` and `Temp/missing-white/eye-look-2.cjs` show how to fly to a world; WebGL needs `--use-angle=swiftshader`). Use ordinary galaxies: HOME is being switched off.

# The journeys
First, his three (push them as soon as they are filmed, with LOOK FIRST READY in that commit's subject):
- J1 STAY THROUGH THE TURN: at a planet with FOLLOW on and its card open, from two minutes of the hour before the crunch to four minutes into the next cycle. What is in the sky at each moment? What do the corner's lines say?
- J2 THE SKY CLOSE UP: at a star, at a world, low over ground, in a young, a middle-aged and an old galaxy, at six moments of the hour. How large is the largest far galaxy drawn? Is the galaxy's own hole seen?
- J3 THE GROUND IN MOTION: four kinds of world; from orbit down; a slow drag low over land; standing still while clouds and their shadows pass; through dusk into night.
Then the rest:
- J4 THE WEB through the whole hour: opening, the first minutes, first suns, the long middle, drawing in, the crunch, the turn. Rolled in and out at each.
- J5 IN AND OUT: from the web into a galaxy, to a star, a world, the ground, and back out, without stopping, at three moments. Anything that jumps, pops, or changes colour on the way.
- J6 ODD GALAXIES: one not yet lit, one being taken by a hole, one after it, one in a meeting.
- J7 SANDBOX: pause, every speed, time backwards, the edit card on a sun and a world.
- J8 THE SWITCHES at one view each: every way of seeing, DETAIL LOW and MEDIUM, DOT SIZE 3 to 6, reduced motion.

# What to measure, so that "messy" has a number
- FLICKER: with the camera still and time stopped, the share of cells that change from one picture to the next. With time running: the same for cells whose ground hasn't moved.
- JUMPS: the largest change in any drawn thing's size or place between two pictures of a steady flight.
- TOO NEAR: at scale SYSTEM or nearer, the largest far galaxy in cells (the rule wants specks).
- DARKER THAN THE PAGE: cells darker than the page's ground that are neither a hole nor something in front of light.
- WORDS: any moment where two lines on screen disagree.
- SPEED: frames slower than 20 ms on your machine, only as a pointer (speed is judged elsewhere).

# Hand in, under `docs/lanes/look-at-it/`
- `FAULTS.md`: ranked by how much a person would notice. Each: one plain sentence, the picture or film, the state (galaxy, world, moment, settings), the command that shows it again, the number, the file you believe holds the cause, and whether a running lane already has it (branches `claude/*` on origin; each has a brief under `docs/lanes/`).
- Pictures as JPG contact sheets with LARGE labels; films as H.264 MP4 under 15 MB each.
- `Temp/look-at-it/`: the drive and the measures, each usable alone: `node Temp/look-at-it/film.cjs --journey J2 --at 0.4 --out x.mp4`, `measure.cjs --flicker`, with a README of ten lines.
Look at every picture yourself before you write a line about it. Don't report what you didn't see. Where something looks odd but may be meant, say "may be meant" and why.

# Done
Branch `claude/look-at-it`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, schedule no check-ins, change no database, mend no site code. If a journey can't be driven, say why and go on to the next.
The last commit's subject says **LOOK AT IT READY**. Your last message: the ten worst faults in plain words with their pictures' paths; the numbers for his three; what you couldn't reach.
