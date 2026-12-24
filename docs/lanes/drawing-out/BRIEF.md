
# THE DRAWING OUT: the map falls to one side, one edge of dark comes, and what it reaches is changed (stands alone; everything named is in this repository)

# Background
The why of all this is in `docs/cosmology.md`, "The ending": read it first.
DEBASER_OS is a comic's companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, from its web of galaxies (the map) down to the ground of a world, over an hour-long cycle. The owner doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.
**What is live:** after minute 36 a dark spreads over the map from one of its own black holes (`cyclical/drawing-in.ts`, `rim-look.ts`); from 51:00 black, then the crunch's lights from 55:48.
**What is wanted instead:** the dark does not start on the map. From 36:00 the whole map falls towards one side: it is **drawn out long along the fall and together across it**. Its black holes go on taking what they take today, so by 46:00 it is a map of great darks among the last threads of galaxies. Then **one straight edge of dark comes in from that side**. Before the edge, where threads are pressed together, they **flare gold one last time**; then comes **a band in which things change step by step**, and each hole the edge reaches **joins it; then a thread is drawn out along the edge from that spot, frays and is gone**.
**The look is the site's own, and stays so:** galaxies are its dots and strokes in its inks, dust is its blue dots in its dither. `MAP.png` is in that look. `BAND.png` is near by and has a soft glow of the bench's: take from it the ORDER of the steps and the SHAPES at the edge, not the glow.
**The two pictures to match:** `docs/lanes/drawing-out/MAP.png` and `BAND.png`. Their sums lie beside them as text (`ending.cjs.txt`, `map.cjs.txt`, `band.cjs.txt`, `site.cjs.txt`, so that nobody lints them): copy them with `face-source.txt` to `Temp/drawing-out/bench/` without the `.txt` of the first four, and run `node map.cjs` or `band.cjs` there (about 12 seconds each, the site's own rails of cycle 456). Where this brief and the sums differ, the sums hold; say so in `FILM.md`.

**Branch** `claude/drawing-out` from the newest `main`. One switch, `MASS.on`, **off**: the owner sees a film first, and nothing lands on the strength of this brief. With it off every picture is `main`'s.

# What must not change
- Every picture before 36:00, with the switch on or off.
- Every picture from 51:00 to the end of the opening: the black, the line at POINT B, the lights from 55:48, the crunch.
- Every hole's weight at f 0.85, so the crunch's lights are the same. What the edge takes is still counted to its old hole, as `main` does.
- **Places are drawn out. Things are not:** away from the edge a hole's disc and ring stay round, a galaxy's oval keeps its shape and lean, names stay upright, a pointer's target stays square. Only in the band, and only as below, does a thing change.
- STARFIELDPLUS (`same-sky.cjs`).

# The law (`cyclical/drawing-in.ts`; lengths in widths of the map as it stands at the turn; `t` minutes after 36:00 of a 60-minute cycle, kept as shares of the cycle)
`MASS = { on: false, far: 5, end: 6.5, share: 0.74, first: 0.02 }`
1. **The side.** `massSide(cycle)`: 1 or -1 from `hash(CYCLICAL_SEED, 61, cycle.u, cycle.n)`: the dark comes from the map's right or left. (The pictures have it on the left.)
2. **A place at the turn.** `u` = its way from the NEAR side along the long side (`x` or `W - x`, no shortest way round); `X = MASS.far - 0.5 + u`; `Y = y - H / 2`.
3. **The fall goes by `X` alone,** so the edge is straight. `fallen(X, t) = X * (1 + cos e) / 2` where `e + sin e = pi * t / time(X)`, by a table; 0 once `t >= time(X)`. `time(X) = TU * (X / MASS.end) ^ 1.5`, `TU = (LAST_SWALLOW - WIDTH.turn) / MASS.share`. The place then stands at `r = fallen(X, t)` along, `Y * r / X` across.
4. **The edge.** `massIn(X) = MASS.first + (1 - MASS.first) * (min(X, MASS.end) / MASS.end) ^ 3`; `kappa = fallen(MASS.end, LAST) / massIn(MASS.end)`. At `t` the edge has every place out to `shellAt(t)`: the first `X`, counted outward from 0, where `fallen(X, t) > kappa * massIn(X)`; it stands at `edge(t) = kappa * massIn(shellAt(t))`. One table of 1,600 steps, the same for every cycle. `massDate(X)`: the first `t` with `shellAt(t) >= X`.
5. **Numbers the check holds** (each date within 5 seconds). The edge has `X` 4.5, 5, 5.5, 6, 6.5 at 46:32, 47:57, 49:11, 50:09, 50:42. `edge` is 0.45 at 42:00, 1.22 at 46:00, 1.79 at 47:48, 2.99 at 50:00. The map is 1.28 long and 0.44 wide at 42:00, 2.11 and 0.30 at 46:00. **None of these is ever said on the screen: no width, no distance.**

# Do
**(a) Who takes a galaxy** (`drawnIn`, `byEdgeOrHole`; `rails.ts` for the dots). With `MASS.on` there is no heaviest hole and no edge from it. **A hole takes as it does today** (`byClock` of its own share, within `coast.spacing`), until the edge has the hole itself. What no hole has by the edge's date at its own END place goes to the edge then, `by` the edge. Dust by the same rule. The heaviest hole goes into the edge like every other.
**(b) Where everything stands** (`sim.ts`, `survey.ts`, `lift.ts`). One function, `massPlace(cycle, x, y, f)`, read by every drawing of the map, by what is pointed at, by click-and-go, from the turn to 51:00; not the picture's own drawing in (`spreadAt`). The view keeps the scale it has at the turn. **It follows the map's middle, `fallen(MASS.far, t)`, until the edge stands a third of the picture in (47:48 for a picture one map wide); from then on it holds the edge there,** and what lies behind goes on coming in until the last of it is gone at 50:42. No jump at the change. In the whole view (key W) and the resting view alike.
**(c) What stands beside and behind the map.** Its own copies, as stand-ins. Behind (away from the dark): one more, out to `MASS.end`. Above and below: as many as the picture needs (four each way), **slid sideways little by little from the map's own border** (1.63 of the way beyond it above, 1.21 below), so there is no seam and no pattern is seen twice in one picture. They are drawn, and can't be pointed at or entered. None on the near side.
**(d) The band** (`rim-look.ts`). As wide as the pull is strong: `0.18 * edge(t)`; from 46:00 on, growing in over the minute before. `s` is 0 at its outer side and 1 at the edge; each galaxy's own `s` is moved by up to 0.055 either way (seeded), so no step ends in a ruled line.

| Step | `s` | What happens to a galaxy |
|---|---|---|
| **one last flare of gold** | from 0.2 BEFORE the band to 0.24 in it, fullest from 0 to 0.13 | see under the table |
| 1 drawn long | 0.04 to 0.18 | its dot becomes a stroke along the fall, up to 8 cells |
| 2 it reddens | 0.20 to 0.30 | a deep red, **quieter than the gold before it** |
| 3 its light goes | 0.42 to 0.51 | a dull brown stroke, about half as bright; dust near it goes too |
| 4 its form goes | 0.60 to 0.68 | the stroke falls apart into 5 to 8 dull specks round its place |
| 5 what it was goes | 0.80 to 0.87 | one pale blue dot, all alike, **exactly at its own place** |
| a thin line | 1 | on the edge, three cells, pale: brighter at the very places where something went in during the last 6 seconds; behind it black |

**The flare has a cause and must look like it.** Being pressed together heats: friction has its last peak there, then never again. So how strong it is goes by how much comes together at that place, and by nothing else: `flare = window(s) * smooth((g - 0.12) / 0.95)`, `g` = the galaxies near by (a blur of 3 cells) over the map's own mean at the turn. Where threads meet: white heat; along a thread: amber; a galaxy by itself: hardly at all. The dot's colour goes from its own to a run of heat (ember, rust, amber, gold, near white), up to 1.5 times as bright and two or three cells instead of one. **Never an even stripe of gold down the picture, never a flat patch with a border:** either means that the cause is gone.
**The gold is the brightest thing in the picture, the red quieter, and the dark lies right behind them.** Told apart at a glance is what the steps are for: step 3 has to stay bright enough to be seen.
**(e) The holes.** From 36:00 to 44:00 each disc grows evenly from its size today to `0.004 + 0.005 * sqrt(mass)` of the map's width, so they read as great darks; black, a pale ring brighter on one side, and round it a dithered red haze by how much it took in the last 45 seconds. Where two discs lie over each other **each keeps its ring**. **At the edge, two beats** (`r0` its radius):
   - **It joins.** From `2.6 * r0` off, the edge bulges towards it (to `0.62 * r0`, about as wide as the hole); a neck forms; the round dark flows in, its middle crossing in 0.14 of a minute; the bright rim runs over the bulge without a break. Then a low swell runs along the edge both ways from that spot and is calm after 0.3 of a minute.
   - **Then its thread** (its record: `docs/cosmology.md`). From that spot, close to the edge, a thread lengthens both ways: **the earlier the hole was born the longer** (half its length 0.17 of the map's width for the first born, 0.03 for the last), **the heavier the thicker.** One strand is plain and whole, 1 to 2 cells wide by the hole's weight; up to two more are shorter, each its own length, and wander across it. Never a bundle of even lines. It begins 0.1 of a minute after the hole's date, has its full length 0.23 later, frays from its ends and grows fainter, and is gone 0.57 of a minute after the date. Older ones are fainter than new ones, so that each can be read. Those of the last holes are hurried: all are gone by 51:00.
   - A hole is never pulled into a loop or an egg: it is round until it joins.
   `holeLookOf`, `pullOf`, `bubbleOf`: quiet from its joining on.
**(f) Words.** A galaxy the edge will take says what `main` says for `BY_EDGE`. Pointing into the dark says what `main` says. No new line in the corner.
**(g) The meetings** (`great.ts`) **shown stay about today's number:** count them with `main` and with this over 20 universes; thin the new ones after the turn by `GREAT.thin`'s own way until the most shown at once, and the count a cycle, are within a tenth of `main`'s. Both counts into `COUNTS.md`. The fated crashes likewise.
**(h) From inside a galaxy:** not this lane, but nothing may break: a galaxy the edge takes is not ended while somebody is in it (as `main` for `BY_EDGE`).

# Proof (each with its break: the check must go red)
- Switch off: every picture is `main`'s. Switch on: every picture before 36:00 and from 51:00 to the end of the opening is `main`'s, cell for cell, whole view and resting view, 3 universes, 2 sizes. Every hole's weight at f 0.85 equals `main`'s.
- The numbers of rule 5. Break: `MASS.share` 0.6.
- Universe 456 at HIGH, galaxies lit and in no hole: 8,397 of 16,026 at 44:00, 6,433 of 16,040 at 46:00 (each within 1 in 100). Break: holes that take a tenth after the turn.
- The edge is straight: at 47:48 its place in the top row and the bottom row differ by no more than one cell (holes and threads left out). Break: the fall by `hypot(X, Y)`.
- One side only: at 47:48 no galaxy in the picture's far third has begun to change. Break: the shortest way round left in `u`.
- Round stays round: at 42:00, 46:00 and 47:48 every hole's disc farther than `2.6 * r0` from the edge is as wide as it is high. Break: the cells passed through `massPlace` one by one.
- Earlier is longer, heavier is thicker: over one cycle's holes the threads' lengths go in the order of birth, their widths in the order of weight; none is seen 0.6 of a minute after its date. Break: the two swapped.
- **The flare follows its cause:** over the galaxies in its window, how much brighter each is goes with how many stand near it (rank for rank, at least 0.8), and one by itself is less than a tenth brighter. The brightest cells of the picture at 47:28 and 47:48, holes' rings and the edge left out, are the flare's. Break: the same flare for all.
- The steps come in their order: over the band's fifths, strokes are long first, then red is highest, then light falls, then a galaxy has several specks, then one dot at its own place (to the cell). Break: any two steps swapped.
- No cut: from 47:48 to 50:36 there is something in the picture at every 5 seconds; at 51:00 nothing.
- **A film before anything else:** the whole view, universe 456, CYCLE 10 at its real pace, 34:00 to 52:00, `main` on the left, this on the right; stills at 44:00, 46:00, 47:28, 47:48, 50:12, 50:36 beside `MAP.png` and `BAND.png`. `FILM.md` says where they differ, whether the copies can be told as copies, and whether the threads can be read at the real pace: **each lies on the edge for 28 seconds of the hour, under 5 at CYCLE 10.** If they can't, say by how much longer they would have to.
- You can't judge speed: name the whole view at 46:00 and 47:48 for the coordinator to time. The rim of discs and the edge is worked out cell by cell in the bench; on the site draw each thing into its own box only.

# How to work
Run tests on your OWN machine; the fleet (`node scripts/fleet.cjs`) only for what needs Windows. One check: `npm run checks -- --names x.cjs`. Before each step merge `main` and read `docs/lanes/drawing-out/FEEDBACK.md` if it exists. New files under `Temp/`: add each by its own name (`git add -f Temp/drawing-out/x.cjs`), never the whole folder. Never push `main`, open no pull request, change no database, draw no artwork by code (light, dots and dither only). Red twice for the same reason: stop on that one and write what you know. Push within 20 minutes and after every step: the law and its check first, then (a), then (b) and (c) with the film, then (d) with its flare, (e), the rest. Films, stills, `FILM.md`, `COUNTS.md` in `docs/lanes/drawing-out/`. The last commit's subject starts with exactly **DRAWING OUT READY**.

# A choice of its own: the lean before the turn (second switch, `LEAN.on`, off)
Before 20:00 nothing on the map leans, and nothing at first light points anywhere. From then to 36:00 a lean comes in evenly and stays faint: threads on the near side a little thicker, knots a little bigger, hollows a little wider, at 36:00 by about a tenth. After 36:00 the near side keeps its thicker threads and bigger knots. With it off every picture before 36:00 stays `main`'s. Film it by itself, last.
