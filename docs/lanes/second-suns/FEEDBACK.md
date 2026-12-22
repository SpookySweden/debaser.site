# FEEDBACK for SECOND SUNS (coordinator, 2026-12-22 20:50Z), after 9608d6b0

The films are good. With both switches off (63883117) a fresh review found nothing that differs from today's site, so that commit lands as it is. This is what comes before the switches go on. Read, not run; lines at 63883117, files under `app/lib/backdrops/cyclical/` unless said. `claude/k1-one-life-1222` (one life for each galaxy) must be on `main` first: merge it.

# 1. Mend, each with a claim seen red first
1. **Must: old age counts as a push** (`fated-live.ts:589, 600`). The host's sun goes out of old age while a PASS is there: `how` goes from WHOLE to DWARF, and the pass is "pushed off" and kept as stopped for that reader for good. Somebody who comes later sees it go by. Use the one-life branch's `untouched(sky, k)` there and in `sunPress` (`:680`), which now refuses a dwarf, so that a caught sun there can't be stopped.
2. **A second sun isn't drawn at a dead host, or when its host is off the screen** (`fated-hookup.ts:334`; `starfieldplus/draw-systems.ts:178, 209`). Turn toward a caught sun until the first sun and its worlds leave the screen, and it blinks out while you look at it: `reach` doesn't hold the wanderer. Draw it alone for any host with no pair picked and no disc drawn.
3. **A born second sun is dimmed by mistake** (`fated-hookup.ts:367-374`): in a system born with two suns, while the wanderer brightens off the screen, the last `pairPick` is the born one, and its middle is faded. Fade only when as many are picked for the system as it has suns.
4. **Its size at a dwarf**: at most 0.8 of the sun as it was, where a dwarf is drawn at 0.3: then the "small second sun" is the bigger one. Decide by what is true (a red dwarf IS bigger than a white one) and say so.
5. One life deals events over a galaxy's whole life, the long red glow too: many more second suns come to dwarfs. Run your check, the counts of the report and the view to time again.
6. `check-omega-second-suns.cjs:673` passes when the mark has vanished altogether; and a PASS grabbed and let go while time runs back vanishes at once (`looseAt` gets a negative time).

# 2. A world lit by both suns
In your film the caught sun is the brighter glow, close on the right, and the side of the world facing it stays black: a world that is FOLLOWED is lit by its first sun only, born pairs too. That is the first thing a person sees. Light a followed world by both, each by its own colour and nearness, from orbit and from the ground; a gas giant's second lit side comes up with the sun and not in one step (one number on `Companion`, how much it shows). The ground's own drawing is being changed by `claude/terrain-readable`: do everything outside `terrain/globe.ts` first, and that part once it is on `main`; if it isn't there when you come to it, stop there and say so.

# 3. Two suns in the sky, from the ground
Luke's own picture (2026-12-12): "imagine tattoine with two suns". From the ground the second sun is one cell with no glow. Give it a disc and a glow as the first has, by its true size there, rising and setting with the world's turn; two shadows only if they cost next to nothing.

# Pictures and films for Luke
In `docs/lanes/second-suns/`: a caught sun beside a rocky world and beside a gas giant, both lit on two sides; and a film of a two-sun evening from the ground, 30 seconds. Large, H.264 MP4 under 15 MB. Look at them yourself first.

Both switches stay off on the branch but for one last commit. The last commit's subject says SECOND SUNS 2 READY.
