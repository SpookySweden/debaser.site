# ONE WORLD CLOCK: the report (2026-12-23, branch `claude/one-world-clock`)

The rule: the same for everyone; stopped is stopped; backwards is the same pictures in reverse.

## What Luke will see
- Two people at one world see the same side of it lit, the same land and the same clouds. So does one person who leaves, comes back or reloads.
- PAUSE stops all a world does, and the gas round it. A ride on a storm stands too, and goes on from there without a jump.
- TIME BACKWARDS runs days and clouds back the way they came, and stops at the start of the cycle.

## The question for Luke: the word in the corner
While time runs back the corner says `BACKWARDS` today. This branch says `REPLAY`: it is a moment gone by, seen again (`replay-corner.png`). `REPLAY`, `BACKWARDS`, or a word of his own?

## The two ways to take it
- With the word `REPLAY`: the branch as it is.
- Without it: revert `21613b4e`, `f50d832c` and `9a84f737`, in that order (tried in a copy at `012ebfbe`: all three come out clean, and the readout's check holds). `replay/web/back/marked` then goes back into `Temp/omega-laws/known.cjs`, as the F bar is no longer marked. The two pictures of the corner go too.
- **The word waits for Luke.** `REPLAY` stands where `BACKWARDS` stood, and F's bar says `THEN` while the strip is dragged back: `replay-corner.png`, `replay-page.png`.

## What two people now see alike
Every world's place, its lit side, its clouds and their drift, the hour of its lightning, the fated crashes. Paused, all of it stands, with the gas of the sky, the gas round the great hole, the camera's wake in it, the glitter on a sea and the polar lights. Run back, it goes back, and no further than the start of the cycle.
`two-pages.png` (two pages opened 30 s apart), `day-forwards-and-back.mp4` (15 s).

## What they still don't
- **The storms' names.** The clouds under them are the same to the last bit, but STORMS names a storm by the moment you first saw it (`starfieldplus/storms.ts` `nameFor`), so two people who came at different moments read other names: it shows in `two-pages.png`. Not mended: how a storm is followed would have to start from the shared weather, not from your arrival. STORMS' to take up.
- The way each is facing: your heading is your own.
- Near a planet's ground time runs slow for whoever is there; up again, their worlds catch up at three times the pace at most.
- With TIME off 1, BACKWARDS or SANDBOX, until they have caught up.
- With another SIZE, moons stand elsewhere; changing SIZE puts them aside at once.
- The near wisps' and streamers' places; HOME, over the turn of a cycle.
- By design, [ NOW ] from far off and a dragged strip jump to their moment.

## The view to time, on Luke's machines
Arriving at a system with four worlds with air, DOT SIZE 4, just before a multiple of 100 s of world time. The weather to work out there is about 1,000 steps a world on average, 1,900 at most, never more than 8 a frame: some seconds without clouds, then clouds.

## Not proved
- Speed on Luke's machines, and any browser on Windows.
- That two makes of browser work out the same weather to the last bit: their sums may differ, and weather is chaotic.
- The film and the two pictures of the corner were made before STORMS and OUT BEFORE THE END were merged in; `two-pages.png` after.

## The proof, on this machine (Linux, no graphics card)
| What | Result |
|---|---|
| `npm run verify` | passes, on `a104d8a9` (after it only documents changed) |
| `check-omega-world-clock` | holds; all 37 plants seen red, on `a104d8a9` |
| `check-omega-laws` (all 726 cells) | 697 hold, 29 red, every one on the known list, on `00bf59bd` and again on `93faf53b`. FEEDBACK's 19 cells are green and off it |
| `checks:changed` (210 checks) | on `00bf59bd`, `93faf53b` and `a104d8a9` together (the machine restarted half way): all pass but the five below |
| STARFIELDPLUS against `main` | 579 pictures in 8 scenes, all the same to the cell |

Red, and red on plain `main` here too: `check-floating-player`; `check-starfieldplus-descent` (a print pinned on another machine); `check-starfieldplus` and `check-starfieldplus-grand` (their speed limits: 8 and 17 ms a frame, `main` takes 9.6 and 22).
Red in the full run and green when run alone, here and on `main`: `check-cyclical-prefetch` (memory grown over a million calls; the machine was busy).

Found by the laws' check on the way, and not this lane's: `0.3/burning/in|out/cut`, a world's whole ground changing colour in one picture (LOOSE ENDS has it).
Three reviews by helpers who had not seen the reasoning, all their faults mended; what came after the third (the air's own hand, the camera's wake, the glitter, the merges) has the checks alone.

## The proof a second time, by the finishing session on another machine
Two sessions finished this branch side by side and joined their work. The sky's code is the same in every commit named here.
- `npm run verify` passes on `7194afdd`, the build too. `checks:changed` there: 197 green, 3 red (`check-floating-player`, `-descent`, `-grand`), the same three as plain `main`; the ten that time themselves were run alone, most on `a4457c0b`.
- On `a4457c0b`: the 134 cells of the laws' check for PAUSE and REPLAY all hold; STORMS' planted faults are all caught; two browser pages opened 30 seconds apart: under 0.001 s apart, clouds the same to the last bit, 0.8% of the picture different (91% for one page 20 s later).
- Speed limits only, over and under them in turns on this machine, and `main` the same: `check-cyclical`, `check-starfieldplus`.
- A fourth helper who had not seen the reasoning read the join with STORMS: one clock, no second one left.
