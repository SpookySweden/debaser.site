# FIRE AND TIME: the woods burn, and grow again
Branch: `claude/fire-and-time`, cut from the newest `main` once WHO LIVES WHERE is on it (switched off is enough). Behind `GROWN.fire` (new, in `terrain/grown/fire.ts`), **off**; works only where `GROWN.on` is on. It doesn't wait for grown land; it is better on it (more rivers to stop at). It meets `claude/hand-on-a-world` in one file, see "The hand".

Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures and biology and ecosytems"; of the ten lands (9, FIRE KEEPS THE WOODS IN PATCHES): "i like all"; passing on his girlfriend's idea: "slowed right down, engaging with the life sim on individual planets". The coordinator: the same fire, whether lightning, a hand or a person lit it.

**What he will see:** woods of every age side by side: black ground, then pale grass, then light young wood, then dark old wood. In a dry spell a thin glowing line eats its way through one of them for half a minute, stops at a river, dies in young growth. He looks away and comes back in ten minutes: that scar is green, and there is another. Time run back, the line runs back and the wood stands again. Two people see the same fire. When people live there, or a hand strikes a light, it is this fire.

## The law
`Temp/living-ground/fire.cjs` on `origin/claude/laughing-tesla-a81b0e` (`atOnce`, `Stepper`, `historyOf`; section 4 for borders). Take its laws, not its style.
1. **A fire is a record:** place, moment, who lit it (SKY, HAND, PERSON, LAVA), a number of its own. Everything else follows from that and from the land. Nothing is played step by step, so any moment can be asked for, forwards or back.
2. **How it goes.** A place that catches judges each of its eight neighbours ONCE, against a number fixed to the two places and the fire: by its fuel (its kind, and how long since it last burnt), its damp, and how dry the time is. If it goes over, it arrives after a wait in whole steps of 0.05 world seconds: shorter down the wind and uphill, 1.41 times longer aslant. A place whose five neighbours have burnt goes too: no specks. No leap between two waters that meet at a corner.
3. **When the sky lights one.** Dry spells come and go by a law of the place and the time (not by the weather drawn: nobody can ask yesterday's weather). In one, lightning now and then; it takes hold if there is fuel. One fire lives 38 world seconds at the most.
4. **After it:** black for 45 world seconds; grass to 200; then broadleaf where broadleaf or rainforest stood, and **in needle wood too: light young broadleaf first, needle wood again from 620.** That is how such woods come back, and it needs no new ink: ASH, GRASS, FOREST, BOREAL are there; what burns glows as LAVA does (heat is the only thing that glows).
5. **World time** (`cyclical/world-clock.ts`): the AIR's hand of the line, which the ground doesn't slow. The history begins at one fixed moment, 960 before the cycle's start, **never at so long before now**: my first cut did that, and whoever came later found other old scars.
6. **Borders.** The ground is laid out in fire countries on the cube's faces. FIRST each country by itself, its fires free to run out over its border, finding only each other's scars. THEN the truth: each fire is worked out once more, on the ground as the first round's earlier fires of its own country and the eight about it left it. A country's ground is what the true fires of the nine leave. So it hangs on the 5 x 5 about it and nothing else, and nobody's way there matters. No fire goes farther than a country is wide.

| Bench: 18 squares of six green worlds, three cycles' moments | |
|---|---|
| At once and a step at a time | the same on 48 of 48 fires, 128,202 places, half of them rained on half way |
| Any moment asked for, or run back to from later | the same ground, 8 of 8 |
| A country and its neighbour asked in either order | the same ground; scars cross borders with no straight edge |
| Old wood | 69% of the wood (44 to 99); black or grass 7% |
| Fires that took hold | mostly 1 to 10% of a square 0.1 radians wide; the largest 20% |
| Burnt again too soon | 3.4%; over borders 0.01% (a square with much sea) |
| A square burns somewhere | at 27% of moments |
| Specks left in great fires | none |
| One country's history from nothing | 40 to 50 ms alone; with its 24 neighbours' first round 0.8 s (fleet) |

The research's numbers (`3-model-map.md`): 40 to 70% wooded, the largest fire 1 to 10% of a region, no fire over 15%. Mine burns a little too wide at the top: the first number to tune is `TAKES`, then the 38 seconds.

## The hand (with THINK PLANET HAND; its yes or no comes to you as feedback)
- The FIRE hand writes a record, at its stroke's beat. Its `burn` (`terrain/hand/fire.ts`) becomes the step-by-step way of this same law, on awake tiles, so that he can pour rain on a fire that runs. In "worked out afresh" it is done at once.
- A fire's cell is proposed as 4 x 4 of the hand's places, on the cube's faces, with its `beside` for the edges.
- Until the hand lane has landed: keep the law in one file with no picture and no clock in it (`fire.ts`: land in, record in, moments out), and prove both ways of running it. That file is what the two lanes share.
- **People:** the same door, `lightFire(place, moment, who, why)`. Nobody calls it yet but the sky. A line of words tells who: `LIGHTNING`, `A HAND`, later a name.

## Build. Push after each
1. The law in one file, both ways of running it, and the countries, with their proofs. No picture.
2. The history in a helper, nearest country first, quietly while one is in orbit; kept marks every 600 world seconds, so that going on costs only the new fires and going back needs no fresh start.
3. In the picture, from COUNTRY down (a sample under 0.001 radians; from orbit nothing): a tile keeps the kinds it was baked with, and what fire makes of them lies over that. No tile is baked again for a fire. Only tiles that a front or an age's border passes are gone over, a few times a second.
4. The front: drawn between cells by the moment each caught, so it is a smooth ragged line, two cells of the picture at the least; a faint light on the ground beside it by night. Black ground behind it at once, no fade. Smoke is not yours.
5. The flash: if he is there at the moment the sky lights one, a flash falls on that spot.

## Prove (each with a planted fault, seen red; about a minute a check, long ones split and side by side)
- Off: the base, cell for cell; STARFIELDPLUS always (`Temp/SPLIT-OMEGA/same-sky.cjs`).
- At once and by steps the same, on fifty fires, with rain on half (plant: a leap judged twice).
- A moment asked for alone, lived through, and run back to: the same ground (plant: the history begun at so long before now). At world time 100 and at 3,500.
- The same from every road: a country reached from any side, on two pages opened 40 seconds apart, in a helper made from a copy (plant: the second round left out of one neighbour).
- No fire crosses a river that is drawn, or water (plant: the corner's leap let in). None runs in wet ground.
- No straight edge on a scar at a country's border or a cube's edge (plant: fires held in their own country).
- 40 to 85% of the wood old at any moment on twelve worlds; no fire over 15% of a square 0.1 radians wide; no specks.
- WHO LIVES WHERE's own checks with fire on, at a moment before any fire. `check-terrain-*`, the laws check, `npm run verify`.
- **A fresh clone of the pushed branch, your checks run THERE,** before READY (`git add -f` for new files under `Temp/`). **A build with the switches ON** (`node Temp/switch-on.cjs`, on `main`), a start, a look; off again for the last commit. Say so in the report.

**Time.** Luke's laptop: 16.7 ms a picture at 600 x 323, all in. The dear part is coming to a world: some thirty countries in view low down. Sums that need cutting: what fuel there is is read once for each country and kept. Say how long until the ground near him is right, and what shows until then (old wood everywhere; then the scars come in over 0.8 s, never a fire starting late). While he watches: nothing over 1 ms in a picture. Leave a `laptop.cjs` for the coordinator (arrive at a green world, a fall of 3 s, stand by a fire, run time back; on and off).

**Film:** 40 s, `-crf 16`, under 25 MB: down onto woods of many ages; a dry spell, one fire from its flash to its end at a river; time run on ten minutes in five seconds; then back. Beside it the same way without. Four stills first. The readable ground has one ink for all greens: film it with the new ground or with inks for the kinds, or old and young wood look alike; ask the coordinator which is there.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md`, `docs/lanes/who-lives-where/REPORT.md`, `docs/lanes/one-world-clock/BRIEF.md`, `docs/lanes/hand-on-a-world/BRIEF.md`. Whole numbers for waits and chances; only `+ - * /`, `floor`, `sqrt` and the world's own noise else; ties by the lower number; no draw from a world's `random()`, never the machine's clock. Your own machine for every test, nothing on SERVER; never push `main`; no pull request; no database; no artwork by code: a fire is a line of glowing ground, no drawn flames. Red twice on the same thing: last commit STOPPED. Don't end your turn while a test still runs. Read `docs/lanes/fire-and-time/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/fire-and-time/REPORT.md`, short, with what looks wrong. Last commit's subject starts with exactly **FIRE AND TIME READY**.

# From the coordinator (2026-12-23)
- **This session does steps 1 and 2 only:** the law in one file with both ways of running it, the countries, their proofs, and the history in a helper. No picture: on today's ground old and young wood share one ink, so the drawing waits for the new ground. WHO LIVES WHERE is on `main` now, switched off (ac867c9d).
- **The dear part is yours to settle:** one country with its neighbours took 0.8 s on a fast machine, and some thirty lie in view low down. Measure what a real arrival costs with the neighbours shared, on one helper, and bring it down: his laptop is slower than your machine, and a busy helper slows its page by a third. Aim: the country under him within a second or two of standing low over it, the rest quietly after, nearest first; nothing at all while the view moves fast. Say your numbers before and after.
- Leave a plain bench picture of one square at eight moments (straight from above, the colours of the thinker's picture) so that a person can judge the law without the site.
- `node Temp/switch-on.cjs` (on `main`) for the build with the switch ON. New files under `Temp/` with `git add -f`; your checks in a fresh clone before the end. Feedback, if any, in `docs/lanes/fire-and-time/FEEDBACK.md` on `main`: look whenever you push.
- Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED. Steps 1 and 2 done and proved: the last commit's subject starts with exactly **FIRE AND TIME 1 READY**.
