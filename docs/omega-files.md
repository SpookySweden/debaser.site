# OMEGA's galaxy: which file for what

`app/lib/backdrops/starfieldplus/sim.ts` was one file of 6,300 lines, needed by nearly every OMEGA piece, so they waited for
each other. Since the split (2026-12-22, Luke's OK the same day) it is a conductor of about 110 lines, and the code lives in
the files below, in the same folder. It was moved, not rewritten. Everyone outside still imports from `starfieldplus/sim`,
which passes the names on: a new name the rest of the site needs gets one line there.

## The picture, in the order it is drawn

`sim.ts` `drawStars` calls these one after another. Each stage is handed the picture so far (`f`), takes what it needs from it
on its first line, and hands on what later stages need in its last line (`return { ... }`).

| File | What it draws | Whose next work is here |
|---|---|---|
| `draw-open.ts` | nothing: the colours, the camera, the sizes, how many systems | |
| `draw-behind.ts` | the galaxy's own body, its jets, the far stars, the old nebulae, the moments | a galaxy torn by a collision (GL5, GL8), the visitor growing in the sky (GL9) |
| `draw-holes.ts` | nothing: which black holes bend the sky | |
| `hole-far.ts` | nothing: how big a galaxy's great hole is, by its mass (`HOLE_FAR.on`: its one switch, on since 2026-12-24), and how long the way in to it is (`HOLE_FAR.way`: 1, all of it) | what one meets on the way: a ring of gas, a dense crowd, the last whirling suns |
| `faraway.ts` | nothing: NIGHT SKY's law, how much farther off every far thing is drawn as you come to a star (`AWAY.on`: its one switch) | |
| `on-page.ts` | nothing: the page behind the sky, and the one rule that no light is drawn darker than it (`overPage`, `laidOn`; `PAGE` is told by `draw-open.ts`) | |
| `nightsky.ts` | how dark the empty sky is by the universe's hour, the field of faint stars, the small far galaxies | galaxies reddening, then turning blue (R1222-08); DARK WEB's bending |
| `draw-gas.ts` | clouds, wisps, novas in the gas, the heart's veils, an unlit galaxy's gas | the burst and the blow-out of a collision (GL9) |
| `draw-sparkle.ts` | THE SPARKLE: the great suns too many and too short-lived to go to, each its own colour and size, and the white prick of one's end (which, where and when: `cyclical/sparkle.ts`) | the crowds in glowing clouds are here too |
| `draw-ends.ts` | how a sun ends: swollen (`giant.ts`), its shells (`shellnear.ts`), its blast, and what answers it on the worlds near | NEBULAE takes the wide shells over (`HANDED`) |
| `quiet.ts` | a sun in its long quiet life, close up: fine restless grain, a dark rim, now and then a spot or a loop; the heavy ones smooth | drawn by `draw-ends.ts` `drawShining` |
| `cradle.ts` | a sun's birth, close up: a clump glowing from inside, its ring of dust, which the new sun clears | drawn by `draw-ends.ts` `cradleOf` |
| `draw-systems.ts` | the suns: far cell, spark, glare, halo, the streaks of a jump | the CHOSEN sun and its rivals (RT4); the galaxy's LINES (`lanes.ts`) after its loop |
| `draw-worlds.ts` | nothing itself: one open system's worlds, listed | the ring at a system's edge (RT5) |
| `draw-orbits.ts` | the dotted orbits and the moons' rails | the CHOSEN world's orbit, its rivals' at 0.6 (RT4) |
| `draw-moons.ts` | a world's moons, their rails, their halo | the ring at a family's edge (RT5) |
| `draw-added.ts` | loose bodies, the crowd's dots, sparks, flashes | crashes |
| `draw-bodies.ts` | every body, farthest first: suns, worlds, weather, rings, air, ground, the heart | STORMS; what a world's weather looks like |
| `draw-last.ts` | the bracket, the eye's exposure, the order of glow, dust and bloom | the CHOSEN's breathing bracket (RT4) |
| `draw-glow.ts`, `packed.ts`, `draw-dust.ts` | the afterglow; its kernel (text in `packed-kernel.ts`); the near dust | |
| `grand.ts`, `around.ts` | a galaxy's great hole and its disc; what is round it. Their kernels: `disc.ts`, `around-quick.ts` (text in `disc-kernel.ts`, `around-kernel.ts`) | |
| `draw-marks.ts` | the small shapes the others use: a dot, a disc, a dotted ring | |
| `draw-lists.ts` | the lists they share: the bodies in view, what can be picked | |

## A galaxy seen from outside (HEARTH, 2026-12-24)

One switch: `HEARTH.on` in `starfieldplus/hearth.ts` (off: every picture as it was). Seen from far enough, and steeply enough, a galaxy is drawn as one: gold heart, dark lanes, blue-white arms, rose
births; nearer, today's body (`body.ts`) takes its place, dot by dot. NATURAL only; an unlit galaxy, STARFIELDPLUS's own sky and every sun one can visit are untouched.

| File | What it does |
|---|---|
| `starfieldplus/hearth.ts` | pure: the inks, the disc coloured for a slant (`dress`), the heart's table, the drawing (`drawDisc`) |
| `starfieldplus/hearth-live.ts` | how much of it shows from where (`HANDS`, `outsideNow`), its maps and dresses as they come (`readied`), the gas arriving (`ARRIVES`), the 700 suns on top; `hearthSteps`: what its first picture needs, made with the galaxy |
| `cyclical/hearth-map.ts` | the five maps, 256 x 256: a spiral's smooth ones off `field.ts`, a dwarf's off its own grains, the light of the young suns one can visit |
| `cyclical/hearth-gas.ts` | a spiral's gas, two seconds' work: it runs into the arms, piles up, bears suns; then laid on the arms' own lines (`onTheirArms`) |
| `cyclical/hearth-kernel.ts`, `hearth-sums.ts` | its moving part (from `Temp/hearth/gas.c`, by `build-gas.sh`), and sines and exponentials that are the same in every browser: no built-in ones in the gas's files |
| `starfieldplus/hearth-helper.ts`, `hearth-boot.ts`; `hearth-hand.ts`, `hearth.worker.ts` | the helper thread the gas runs on: the page's side, and the thread's own; with none, the smooth maps stay |

**Its nine ways of seeing** (`docs/lanes/hearth-ways/`): V goes round NATURAL, GASES, HEAT, WEIGHT; I round five more, what a galaxy IS. All off with `HEARTH.on`.

| File | What it does |
|---|---|
| `starfieldplus/hearth-ways.ts` | pure: the same maps dressed for a way (`dressIn`), the light in the middle, the dark part and the thin hot gas far round it (`drawRound`), the marks of WHAT IS SEALED. No built-in sine, exponential or power |
| `starfieldplus/hearth-lens.ts` | the five over OMEGA's picture: how much (`lensNow`), and today's view in the layer beside it coming in its place as one goes near (`lensOver`). GASES and HEAT go NATURAL's own way, by `hearth-live.ts` |
| `starfieldplus/ways-ahead.ts` | every way of seeing practised on a small sheet nobody sees, while one rests in a galaxy: without it the first press of WEIGHT, GASES or THE GOO was one picture of 30 to 47 ms |
| `seeing/layers.ts` `LENS_UNDER`, `SEEING.lens` | which of the four is under each of the five |
| `seeing/switch.ts` `LENSES`, `lineNow` | their names and lines; what is said nearer, and where there is nothing |
| `seeing/passage.ts` `passageFades` | one way going over into the next, evenly, half a second; the old picture stands while the new dress is made |
| `components/backdrops/WayName.tsx` | the name in large words for two seconds; the I key is `CyclicalReadout.tsx`'s, beside V |

**How misty it is** (`docs/lanes/dots-and-glow/`): one switch, `GLOW.on` in `cyclical/glow.ts` (off: every picture as it was).

| File | What it does |
|---|---|
| `cyclical/glow.ts` | pure: the law, a galaxy's `{ gas, dust, glow }` at a moment, by its patch (`glowOf`); its four estimates; `glowValues`, `glowIn`: how a galaxy's values carry them |
| `starfieldplus/hearth-dots.ts` | its suns as dots: which, in what order (`dotsOf`), what they wear with a dress (`sow`), the drawing, and how bright, so that the light stays the same (`drawDots`) |
| `cyclical/dive.ts` `mistAt` | asks the law for the galaxy one is at; `pair-map.ts` `passOf`: how a meeting's pass lies; `sim.ts` `allMeetings`; `surroundings.ts` `countAround` |
| `hearth-live.ts` `misted`, `leftNow`, `sown` | the numbers on their way to what they are, a dress's steps of them, its dots made with it |

Proof: `Temp/check-omega-glow.cjs` (`--plants`); what it costs `Temp/glow/paired.cjs`; the sheet and the film `Temp/glow/show.cjs`.

Proof: `Temp/check-omega-hearth-ways.cjs` (`--plants`), in a browser `Temp/hearth/ways-browser.cjs`, the sheet and the film `Temp/hearth/ways-show.cjs`.

Hooks: `draw-behind.ts` (beside `drawBody`; `f.hearth` says how much), `draw-gas.ts` (the great clouds go as it comes), `draw-last.ts` (no afterglow of it), `cyclical/galaxies.ts` (`buildAll`).
Proof: `Temp/check-omega-hearth.cjs` (`--plants`), in a browser `Temp/hearth/browser.cjs`, times `Temp/hearth/laptop.cjs`, the film `Temp/hearth/film.cjs`.

## The posts (a galaxy's map at rest, and the way down through its disc)

One switch: `POSTS.on` in `starfieldplus/posts.ts` (off: every picture as it was). NATURAL only.

| File | What it does |
|---|---|
| `starfieldplus/posts.ts` | pure: where the post is (`POST`), the lower path by how far off one is (`PATH`, `wayDown`), what a visit remembers of it (`Visit.low`), the way out taken up again as the way in (`wayBack`), and whose hand draws a galaxy from where (`HAND`: the flat disc, the march, today's body) |
| `starfieldplus/posts-haze.ts` | the march through the disc: what its kernel is told (`LOOK`: every number of its look), HEARTH's maps put in, which rows are new, the eye (`EYE`), the grains that stand in it |
| `starfieldplus/posts-haze-kernel.ts` | the kernel, from `Temp/posts/haze.c` by `Temp/posts/build-haze.sh`; never edited by hand |
| `cyclical/post-map.ts` | the map: when it comes and goes (`COMES`), the bed (`BED`), the great suns, roads, uncharted part, arms, ruler; its dots |
| `post-names.ts` | pure: the map's words and where each goes (`placeNames`) |
| `components/backdrops/PostNames.tsx` | the words on the page; a great sun's name takes a click |

Hooks: `step-visit.ts` (the slant; no view turns by itself out there), `cyclical/road.ts` (what is followed on the way), `hearth-live.ts` (`throughNow`; the drawing), `draw-gas.ts` and `draw-last.ts` (no bloom in the march),
`cyclical/dive.ts` (the map's steps, its click, its words), `mark-live.ts` (`markStar`), `marks.ts`. Proof: `Temp/check-omega-posts.cjs` (`--plants`); times `Temp/posts/browser.cjs`; what pops `Temp/posts/slow.cjs`; the film
`Temp/posts/film.cjs`; one look at the way `Temp/posts/strip.cjs`, at a map `Temp/posts/map.cjs`.

## The galaxy's map (2026-12-25)

One switch: `GALAXY_MAP.on` in `starfieldplus/posts.ts` (off: every picture as it was; `?galaxymap=1`: on for one tab). NATURAL only. Rest at a galaxy and its map comes; the first roll puts it out.

| File | What it does |
|---|---|
| `starfieldplus/posts.ts` | the switch, and where one stands to read it (`POST`) |
| `cyclical/post-map.ts` | when it comes and goes (`COMES`), the view's own turn stopped for it (`HOLDS`), what is in it, its dots, what steps back beside them (`BACK`) |
| `post-names.ts` | pure: its words, how large (`lettersOf`), and where each goes (`placeNames`) |
| `components/backdrops/PostNames.tsx` | the words on the page; a great sun's name takes a click |

Hooks: `cyclical/dive.ts` (its steps, its click, its words), `mark-live.ts` (`markStar`), `marks.ts`, `--text-map-name` in the tokens. Proof: `Temp/check-omega-galaxy-map.cjs` (`--plants`); times `Temp/galaxy-map/browser.cjs`, `steps.cjs`; where it comes `stops.cjs`; one look `map.cjs`; the real page `copy.sh` and `page.cjs`; the film `film.cjs`.

## Into a galaxy (GALAXY ARMS and GALAXY SUNS, 2026-12-25)

One switch for both, `ARMS.on` in `starfieldplus/arms.ts` (off; `?arms=1` turns it on for one tab, and `POSTS.on` with it). NATURAL only, a lit spiral. What is not right yet: `docs/lanes/galaxy-arms/REPORT.md`.

| File | What it does |
|---|---|
| `starfieldplus/arms-clouds.ts` | where a galaxy's dark and lit clouds lie (`CLOUDS`; dealt once, some at a time: `cloudsReady`), how many it has by its gas and young suns, and one picture of them |
| `starfieldplus/arms-kernel.ts` | how they are drawn, from `Temp/arms/clouds.c` by `Temp/arms/build.sh`; never edited by hand |
| `starfieldplus/arms-seam.ts` | what the clouds leave for the suns: how much light comes through at a dot, and from how far off (`through`) |
| `starfieldplus/arms-suns.ts`, `arms-knots.ts`, `arms-suns-kernel.ts` | the suns (docs/lanes/galaxy-suns) |
| `starfieldplus/posts.ts` | the way down with them on (`PATH_ARMS`, `HAND_ARMS`, `LEAVES_ARMS`, `cloudsNow`) |
| `starfieldplus/posts-haze.ts` | the far haze behind them (`LOOK_ARMS`, by age and by how high one is) |
| `components/backdrops/ArmsAsked.tsx` | tells the sky what the address asks |

Proof: `Temp/check-omega-arms.cjs` (`--plants`); times `Temp/arms/browser.cjs`; a ride roll by roll `Temp/arms/ride.cjs`; flashes against the dear truth `Temp/arms/count.cjs`; the film `Temp/arms/film.cjs`.

## Suns' lives (2026-12-23)

ONE switch, `SUNS_LIVE.on` in `starfieldplus/sun-now.ts` (on since 2026-12-23): off, every sun is as it always was. On, a galaxy's suns live by its book.

| File | What it says |
|---|---|
| `cyclical/sun-fate.ts` | how long a sun lives and how it ends, from what happened to it |
| `cyclical/book.ts`, `book-held.ts` | the book: every birth and death of a galaxy, each with its cause, the same for everyone |
| `cyclical/suns-hookup.ts` | gives a sky its book and the moment; marks the dead; lets a hand's work be |
| `starfieldplus/sun-now.ts` | a sun at a moment |
| `cyclical/purse.ts` | the gas its suns have left, which NEBULAE's clouds stand on (`nebula-hookup.ts`) |

## The clouds (NEBULAE, 2026-12-22)

A galaxy's star-birth and dark clouds are made and looked at on a helper thread; the page only looks up kept pictures. One switch: `NEBULAE.on`
in `nebula/live.ts` (off, or with no helper thread: the old clouds of `nebulae.ts`, which still draws the dead suns' shells and the near wisps).

How bright a cloud is goes by where you are (`VEILED` in `kept.ts`: standing in it, the most it may add and hide, and how far the eye closes; `NEAR` in
`march.ts`: gas close to the eye counts for little). Its fine shapes are `folds.ts` (one block of stirred gas, read at two sizes); how light becomes dots is `INK` in `kept.ts`
(by its logarithm, sixteen clear steps, few dots of two tones); `Temp/NEBULA-LOOK/still.cjs` draws one cloud alone, with any of these numbers changed. No ink of a cloud is under the page (`on-page.ts`), nor what is seen through
one; the shell of a dead sun before one dims it evenly, as they dim each other (`soft` in `nebulae.ts`): in dots it left black specks. What lights a cloud is only in `volume.ts` and `march.ts`, so that can change without touching this.

| File | What it does |
|---|---|
| `starfieldplus/nebula/live.ts` | the page's side: which picture is shown of each cloud, how one takes another's place, what the helper is asked for |
| `nebula/kept.ts` | a kept picture: painted by the helper, laid on the screen by the page |
| `nebula/laying.ts` | the kernel that lays pictures kept in depths and looks through soft gas (text in `laying-kernel.ts`; from `Temp/nebula-near/laying.c`, by `build-laying.sh`) |
| `nebula/helper.ts`, `nebula.worker.ts`, `boot.ts` | the helper thread, its messages, where it starts |
| `nebula/volume.ts`, `makers.ts`, `march.ts` | a cloud: its gas, when its suns' front reaches each place, its light; the kinds; what a line of sight goes through |
| `cyclical/nebula-hookup.ts`, `nebula-deal.ts` | which clouds stand in a galaxy at this moment of the cycle |
| `cyclical/gas-there.ts`, `sun-lives.ts` | what they are asked of: how much gas is where, which sun lives when (both stand-ins for now) |

## Into a gas world (2026-12-25)

One switch, off: `GAS_WAY.on` in `starfieldplus/gas/way.ts` (off: today's striped disc, cloud tops and stop, cell for cell). On, a gas world has one drawer from the ball seen whole to where no light is left. The facts it
goes by: `docs/lanes/gas-world/FACTS.md`; what isn't right yet: `REPORT.md` beside it.

| File in `starfieldplus/gas/` | What it does |
|---|---|
| `way.ts` | the switch; how high the camera stands for a roll (`heightAt`), how deep the way is (`DEEP`) |
| `grow.ts`, `curls.ts` | pure: a world's air grown (its belts by its turning, `beltsOf`; its storms by whirls eating each other), and the square of stirred air that makes its edges finer. No built-in sines: the same in every browser |
| `helper.ts`, `boot.ts`, `hand.ts`, `gas.worker.ts` | the helper thread that grows it (5 to 8 s), its page side, and the thread's own |
| `skin.ts` | the air at every nearness: the whole map, and ten windows round the camera, each twice as fine, filled a few rows a picture; what tone its tops have from over them (`topOver`: streets along the wind, the same for the light on them), from how near which towers' heads stand out (`GREAT`), and the sun on it, worked out once a square (`lightRow`) |
| `streets.ts` | pure: the two squares those tops are laid of, long soft lenses of cloud and the swellings they are heaped of; made in the helper |
| `looks.ts` | which clouds a world has: by its warmth (`cyclical/variety.ts` `warmthAt`, the EDIT card's own) and its size; and those in the world's own colour, the page's ink for it (`dyedBy`) |
| `draw.ts` | the drawer: the ball and its tops, its haze, its ring and that one's shadow (`ringLets`), its lightning; every cell of a picture, by a small painter for each kind of block (keep them small: in one piece the browser kept throwing its quick version away) |
| `near.ts` | the clouds round one: heaps of round heads seen once as a ring of columns, looked up as the camera moves (`lookAll`), one ring passing into the next; a cloud's folds, round swellings on swellings (`heapOf`) |
| `live.ts` | what the page asks: `drawGasWorld` (`draw-bodies.ts`), `gasDistance` and `goesIn` (`step-visit.ts`, `framing.ts`), `gasSaid` (the corner's words: `readout.ts` `GAS_WORDS`) |

Proof: `Temp/check-omega-gas-way.cjs` (`--plants`); its times in a browser `Temp/gas-way/browser.cjs`, one stretch rolled over and over `rolling.cjs`; before and after `beside.cjs`, the page's own worlds `worlds.cjs`; the bench `bench.cjs`, the page in stills `page.cjs`, the film `film.cjs`, all there; `measure.html` beside them (made by `measure.cjs`) times it on any machine by a double click.

## Land grown by rain (`starfieldplus/terrain/grown/`, 2026-12-23; off: `GROWN.rain` in `by-rain.ts`)

Hills, valleys and rivers made by rain, in pieces, by a helper thread that bakes tiles too. The tiles read it at ONE place, `landUnder` in `terrain/tiles.ts`; whatever draws or stands on the tiles
(either look of the ground, the camera's floor, lights, weather) has it from there. Only `cyclical/ground-words.ts` asks besides. All but `switch.ts` is loaded only with the switch on. Its checks: `Temp/check-land-by-rain.cjs`
(the land), `Temp/check-land-in-the-picture.cjs` (the tiles); the reports: `docs/lanes/land-by-rain/REPORT.md`, `docs/lanes/land-by-rain-2/REPORT.md`, `docs/lanes/land-by-rain-3/REPORT.md` (ranges at their own height).

| File | What it does |
|---|---|
| `switch.ts`, `boot.ts`, `land.worker.ts` | the switch and the one place the globe calls it from; where it is loaded; the helpers' own start |
| `pieces.ts` | the one door: the whole world's coarse land and the pieces REGION and COUNTRY, each in short steps; which worlds have it |
| `way.ts`, `rain.ts`, `beds.ts`, `doors.ts`, `rough.ts`, `lines.ts` | a law each: where water goes; how rain, solved and not rained, cuts, and beds open into valleys; old rivers keep their beds; how water comes in over a piece's rim; the hills between rivers (`STRONG`: how strong the land is), and the coast; rivers as lines |
| `ball.ts`, `coarse.ts`, `grid.ts` | the ball cut in pieces and who has a say at a place; the coarser land's rivers as a piece needs them; small tools |
| `ground.ts` | what a tile's sample reads: height and slope by a smooth curve, the river there and how wide it is |
| `ask.ts` | what else is at a place: water, rain, warmth (for who lives where) |
| `strata.ts`, `canyon.ts` | CANYONS IN BEDS (off: `GROWN.beds` in `bedded.ts`): hard and soft beds, a curve the height is drawn through (`ground.ts` asks it for each sample), and how much of them a place shows; how far a dry river is cut. Last steps that no rain reads. `bedAt` in `ground.ts` says which bed comes to light. Its check: `Temp/check-canyons.cjs`; `docs/lanes/canyons/REPORT.md` |
| `frost.ts` | ICE's one switch, `GROWN.ice` (off), and the rock of an ice world's bare ground, by its seed: the one table for it (`palette.ts` and `read.ts` ask it). Apart from `ice.ts`, so that the page's own files don't take that in |
| `flow.ts` | an ice world's tongues of ice as smooth lines on the ball, worked out once for the whole world: where they run, how wide, where two meet; `tongueAt` says which one a place is in |
| `ice.ts` | ICE (2026-12-24; off: `GROWN.ice` in `frost.ts`, and it asks for `GROWN.rain`): where ice lies on ice worlds and green ones, what a colder time carved, and the lakes it left; a last step on each piece after its rain. A piece's `h` stays the ground BEFORE ice, for its children; what is seen is its `top`. What lies at a place (snow, ice, tundra, bare rock) is its `iceKind`, asked by `tiles.ts` through `landUnder.ice`. Its check: `Temp/check-ice.cjs`; its tools: `Temp/ice/`, the laptop's stopwatch `Temp/ice-laptop/`; the report: `docs/lanes/ice/REPORT.md` |
| `live.ts`, `helper.ts` | which pieces are wanted and when, what is kept, which tiles a piece changes; the helper's side, tiles first |

## Sand (DUNES, 2026-12-23, off)

`GROWN.dunes` in `terrain/grown/life.ts` is its one switch; a world keeps what it was made with (`World.dunes`).

| File | What it does |
|---|---|
| `terrain/dunes.ts` | where sand lies (`sandOf`), on or off; today's dunes (`dunesAt`), off |
| `terrain/grown/dunes.ts` | on: ridges, horned dunes, thin sheets and bare ground by the world's own wind (`combedAt`, `groundUnder`); the belts of wind are `biome.ts`'s (`beltsOf`, `beltWind`) |

Its proof: `Temp/check-terrain-dunes.cjs`; its bench and film: `Temp/dunes/`.

## The lands together (LANDS TOGETHER, 2026-12-24, off)

Five lands on one world, each with its own switch, all off: rain (above, `GROWN.rain`), who lives where (`GROWN.on`, `grown/life.ts`), dunes (above, `GROWN.dunes`), thirst (`GROWN.thirst`, `grown/thirst.ts`: bands of
green where rain falls short), a SALT world's dried sea (`GROWN.dry`, `grown/dry.ts`), and fire (`GROWN_FIRE.on`, `grown/fire.ts`; nothing of it is drawn yet). Every kind of ground is in `biome.ts` `BIOME`, once; a new one
goes at its end and `Temp/check-lands-together.cjs` says which list hasn't got it. Its bench, with every switch by name: `Temp/lands-together/lib.cjs`.
Who asks whom: every life, dune and fire asks the land that is drawn through `terrain/under.ts` (`landUnder`, `lieOf`: height, water, slope; a file of its own so that nothing loads in a ring). `grown/banks.ts` says where a grown
river's low banks and reeds lie, `grown/fire-grown.ts` lets the fire's helper thread grow the same land. One order in a sample (`tiles.ts` `bakeSample`): water, dried floor and salt, damp banks, loose sand, who lives there, bands.
`grown/live.ts` grows the land early (from orbit, the middle of the picture first, kept for three worlds); no world is shown before its coarse land is in. By a low sun (`nightlight.ts` `lowBy`, `toneNear`; `globe.ts` `broadSlopes`) only the broad lie of the country is evened out. Checks: `check-lands-together.cjs`; the laptop's: `Temp/lands-together/fall.cjs`, `laptop.cjs`.

**With five more (LANDS TOGETHER 2, 2026-12-24, off):** seas that shrink, beds and cuts, ice, deltas, reefs. The order of causes and who asks whom: `docs/lanes/lands-together-2/CAUSES.md`, one table, each line with a claim in `Temp/check-lands-together-2.cjs`.
**Whoever wants to know the land at a place asks `terrain/land-at.ts`** (`landAt`: height, slope, kind, water, ice, river; `heightOf`: the height alone; `rockAt`, `inkOfBed`: the bed of its rock) and nothing under it. It is the tiles' own reading (`readPlace` in `tiles.ts`), so it says what is drawn.

## Into a gas world (2026-12-25)

One switch, off: `GAS_WAY.on` in `starfieldplus/gas/way.ts` (off: today's striped disc, cloud tops and stop, cell for cell). On, a gas world has one drawer from the ball seen whole to where no light is left. The facts it
goes by: `docs/lanes/gas-world/FACTS.md`; what isn't right yet: `REPORT.md` beside it.

| File in `starfieldplus/gas/` | What it does |
|---|---|
| `way.ts` | the switch; how high the camera stands for a roll (`heightAt`), how deep the way is (`DEEP`) |
| `grow.ts`, `curls.ts` | pure: a world's air grown (its belts by its turning, `beltsOf`; its storms by whirls eating each other), and the square of stirred air that makes its edges finer. No built-in sines: the same in every browser |
| `helper.ts`, `boot.ts`, `hand.ts`, `gas.worker.ts` | the helper thread that grows it (5 to 8 s), its page side, and the thread's own |
| `skin.ts` | the air at every nearness: the whole map, and ten windows round the camera, each twice as fine, filled a few rows a picture; what tone its tops have from over them (`topOver`: streets along the wind, the same for the light on them), from how near which towers' heads stand out (`GREAT`), and the sun on it, worked out once a square (`lightRow`) |
| `streets.ts` | pure: the two squares those tops are laid of, long soft lenses of cloud and the swellings they are heaped of; made in the helper |
| `looks.ts` | which clouds a world has: by its warmth (`cyclical/variety.ts` `warmthAt`, the EDIT card's own) and its size; and those in the world's own colour, the page's ink for it (`dyedBy`) |
| `draw.ts` | the drawer: the ball and its tops, its haze, its ring and that one's shadow (`ringLets`), its lightning; every cell of a picture, by a small painter for each kind of block (keep them small: in one piece the browser kept throwing its quick version away) |
| `near.ts` | pure: the clouds round one: heaps of round heads worked out as a ring of columns, for one place and moment (`column`): soft rims, veils as a layer of their own, a tower white only where it has risen clear of its deck; far off the heads sink into their deck and take its tone (`sunkAt`) |
| `rings.ts`, `ring-hand.ts`, `ring.worker.ts`, `ring-boot.ts` | those rings kept: two helper threads make one for every picture, for where the camera will be then (`zoomfx.ts` `HEARD`: near the clouds the view sets off six steps after the wheel, so that is known); with no threads the page makes them, half as fine |
| `rows.ts`, `rows-hand.ts` | the windows' rows (`skin.ts` `tend`), made by the second of those threads |
| `tops.ts`, `tops-kernel.ts` | the tops from afar painted four cells at a time in WebAssembly (from `Temp/gas-way/tops.c`, by `build-tops.sh`); without it `draw.ts` does it. **Change `topsBlock` or `levelsOf` in `draw.ts`, and `tops.c` must follow** (`Temp/gas-way/same.cjs` says whether they agree) |
| `live.ts` | what the page asks: `drawGasWorld` (`draw-bodies.ts`), `gasDistance` and `goesIn` (`step-visit.ts`, `framing.ts`), `gasSaid` (the corner's words: `readout.ts` `GAS_WORDS`) |

Proof: `Temp/check-omega-gas-way.cjs` (`--plants`); its times in a browser `Temp/gas-way/browser.cjs`, one stretch rolled over and over `rolling.cjs`; before and after `beside.cjs`, the page's own worlds `worlds.cjs`; the bench `bench.cjs`, the page in stills `page.cjs`, the film `film.cjs`, all there; `measure.html` beside them (made by `measure.cjs`) times it on any machine by a double click. The film's own ride is `ride.cjs`; single moments of it `moments.cjs`, its faults `faults.cjs`, to look it through `sheet.cjs`, how far near clouds are bent `bent.cjs`; one stretch's times `stretches.cjs`, the threads' `helpers.cjs`.
Proof: `Temp/check-omega-gas-way.cjs` (`--plants`); its times in a browser `Temp/gas-way/browser.cjs`, one stretch rolled over and over `rolling.cjs`; before and after `beside.cjs`, the page's own worlds `worlds.cjs`; the bench `bench.cjs`, the page in stills `page.cjs`, the film `film.cjs`, all there; `measure.html` beside them (made by `measure.cjs`) times it on any machine by a double click. The film's own ride is `ride.cjs`; single moments of it `moments.cjs`, its faults `faults.cjs`, to look it through `sheet.cjs`, how far near clouds are bent `bent.cjs`; one stretch's times `stretches.cjs`, the threads' `helpers.cjs`. The real page: a copy built with mock data and the switch on `built.cjs`, driven by a mouse `page-drive.cjs`, weighed beside `main`'s `page-memory.cjs` (both by `page-open.cjs`, which sets the site's clock: before some minute of the hour a world isn't born yet).

## Galaxies meeting on the map (2026-12-23)

The hour's great collisions, drawn where they happen, true to size. One switch: `MEET.on` in `cyclical/pair-map.ts` (off: the map as it was, cell for cell). What the
rest of the map asks: `pairsAt` (what is on now), `pairPlace` and `pairCam` (where a galaxy of a pair is drawn, and the camera for it), `oneWith` (the lighter, once it is one with the other).

| File | What it does |
|---|---|
| `cyclical/great.ts` | which galaxies meet, and when |
| `cyclical/pair-map.ts` | which of those the map shows, where the two stand, whose grains are made when, the mark, the ride |
| `cyclical/pair-make.ts`, `tide.ts`, `fold.ts` | one pair made, in slices: `planPair` (its path: quick) and `makePair` (its grains: about half a second of work) |
| `cyclical/pair-draw.ts`, `stamps.ts` | one moment of a pair drawn; the galaxy that is left |

## The seas that shrink (`starfieldplus/terrain/grown/`, 2026-12-24; off: `GROWN.seas` in `seas.ts`)

On sand worlds, and a little on green ones, a sea is as large as its rain can pay for; the rest of its floor lies dry. The height is moved, never the water: whoever asks "under 0?" is still right. Its check:
`Temp/check-seas-that-shrink.cjs`; LAND BY RAIN's two with `SEAS=1`; the report: `docs/lanes/seas-that-shrink/REPORT.md`.

| File | What it does |
|---|---|
| `seas.ts` | the switch; how far each sea fell, read at a place; the height moved. `planet.ts` `sample` asks it for every height; `sampleBefore` is the height without it (the climate's) |
| `seas-book.ts` | which seas fall and how far, once a world, in slices (`World.seas`, so a helper's copy has it) |
| `floor.ts` | what lies on a dry floor: `biome.ts` asks it, in the words of `dry.ts` |
| `lakes.ts` | the few large lakes of grown land that are paid for: one shore and one level for every piece and tile (needs `GROWN.rain` too) |

## Deltas (`starfieldplus/terrain/grown/`, 2026-12-24; off: `GROWN.deltas` in `deltas.ts`; needs `GROWN.rain`)

Where a great river ends it builds land out into the shallows, four to nine arms through it. Its check: `Temp/check-deltas.cjs`; its bench and film: `Temp/deltas/`; the report: `docs/lanes/deltas/REPORT.md`.

| File | What it does |
|---|---|
| `deltas.ts` | the switch; a delta as it is kept (`World.deltas`) and read (`fanAt`, `landed`, `liesOn`). `planet.ts` `sample` and `ground.ts` both lay it on their height; `sampleBare` is the height without it: whatever is worked out once and kept (rain, rivers, inks) asks that |
| `deltas-make.ts` | which rivers have a mouth (`mouthsIn`, once a world), which pieces of land one needs (`fanNeeds`), and one worked out in short steps (`fanSteps`) |
| `live.ts`, `helper.ts` | when: in orbit, after REGION; the one he may come down by before COUNTRY, the others after it; it eases in over 0.8 s as late land does |


## A world from afar (2026-12-25; with `?land=1` alone)

From a point to the map one world: over 40 cells of radius the card draws the ball, from 40 to 2.5 the page's own thread, under that it is a point of the same ball's mean colour. Told by the disc's cells, never by the way to it. Brief and report: `docs/lanes/world-afar/`.

| File | What it does |
|---|---|
| `starfieldplus/terrain/round/afar.ts` | the small sheet (`smallSheet`: level 0 halved by its shares to 64, 32, 16, 8 a face) and the small ball (`drawAfar`); inks, lights and air read out of `paper.ts` and `one-air.ts` |
| `fly-the-land-on.ts` | `afar` (who draws, and the card's ball read back into the page's cells at its turn), `small`, `ink` (a point's colour), `litOver` (for which place the light is told), any other living world wholly by the record's helpers |
| `public/land/small.bin`, `inks.bin` | the prepared world's small sheet (19 KB, fetched first); the inks of its squares of levels 2 and 3 on the way down (189 KB). Made by `Temp/fly-the-land/pack.cjs --small`, `--inks` |

Hooks: `terrain/globe.ts` `drawOnce` (one question at its head), `draw-bodies.ts` (which world, from 2.5 cells on), `own-ink.ts`, `draw-open.ts`, `draw-worlds.ts` (the point's colour).
Proof: `Temp/check-world-afar.cjs` (`--plants`); stills, film, times: `Temp/world-afar/`.

## The way in: one switch, and a door that never stands (2026-12-25)

`WAY_IN.on` in `starfieldplus/way-in.ts` (off) turns the arms (`ARMS`), the way down (`POSTS`) and the near ways (`NEAR_WAYS`) on together, as `?arms=1` does for one tab: the arms without the near ways end in the dark.
A galaxy's neighbours seen from outside it: `cyclical/websky.ts` `skyOf` gives each its place, `galaxy.ts` `seenFrom` sees it there; from within they are infinitely far. Proof: `Temp/check-omega-neighbours.cjs` (`--plants`).
From the arms to the first sun: `light-stays.ts` tells the disc's glow sun by sun between the arms' own glow and the near ways' band (`hearth-live.ts` `amongShare`, `drawAmong`), with the arms alone; `Temp/check-omega-arms.cjs` claim 9.
A galaxy rolled in on before it is made: `cyclical/dive.ts` `dueStep`, `creepOn` (the web goes on toward it), `owedStep` (the rolls made meanwhile), `folds-helper.ts`, `folds-boot.ts`, `folds.worker.ts` (what the arms' clouds are cut from, made in the web by a thread asked once; with none, `foldsOn`). A tool that begins INSIDE a galaxy has to make that itself first (`posts-haze.ts` `foldsAhead`), or its first pictures have no clouds. Proof: `Temp/check-omega-door.cjs` (`--plants`); on the page `Temp/the-sky/door-stands.cjs`.

## The near ways (2026-12-25)

From among a galaxy's suns to a world's first air. One switch: `NEAR_WAYS.on` in `starfieldplus/near-ways.ts` (off: every picture as it was), and a part for each of its rows. Brief and report: `docs/lanes/near-ways/`.

| File | What it does |
|---|---|
| `starfieldplus/world-way.ts` | `way`: a world rolled at is followed from where one is, one roll nearer, and rolled out of the same way (`Visit.way`); round to its day side while it is still a point, and time slowed near it so that the view can go round with it (`turnOnWay`, `nearEase`, which `step.ts` asks); a click is a flight round its sun (`flyToWorld`) |
| `starfieldplus/long-roll.ts` | `long`: a roll carries 1.6 where nothing is near; one out undoes one in to the last digit |
| `starfieldplus/one-light.ts` | `light`, `pass`: the sun ahead as a hard point with rays; the suns one goes by |
| `starfieldplus/sky-band.ts` | `band`: the galaxy one is in as the band of a night sky: how it comes in, its drawing; the galaxy's heart as light and as suns (`heartInto`, `heartSuns`) |
| `starfieldplus/band-make.ts`, `band-hand.ts`, `band.worker.ts`, `band-boot.ts`, `band-helper.ts` | that sky being made (1.3 seconds' work), the helper thread it is made on, and the page's side of it; with none the page makes it itself, slowly |
| `starfieldplus/system-dust.ts` | `dust`: the dust of the worlds' plane, smooth light and grains; the sheet all faint light is laid by (`layFaint`), dimmed by the share the clouds before it hide (`dustLets`; counted by `nebula/kept.ts` `putSheet`, handed on by `live.ts` `dustShares`: the mark `VEIL` is for points alone) |
| `starfieldplus/dust-passing.ts` | `dust`: the nearest crumbs of that dust, going by as one goes through it |
| `starfieldplus/dust-specks.ts` | `dust`: its light as grains, thick toward the sun: how much of it is, by how large the disc is and how flat one sees it: `grainedOf` in `system-dust.ts` |
| `starfieldplus/own-ink.ts` | `colour`: a far world wears the mean of its own near disc |

Hooks: `draw-last.ts` (band, dust, passing suns), `draw-systems.ts` (the sun ahead), `draw-worlds.ts` (a small world's point), `draw-bodies.ts` (colours learnt), `draw-behind.ts` (the old body goes as the band comes), `hands-picks.ts` and `cyclical/road.ts` (the wheel), `step-visit.ts` (the camera), `nebula/live.ts` (far dark clouds have no light of their own).
Proof: `Temp/check-omega-near-ways.cjs` (`--plants`); strips, films and costs: `Temp/near-ways/` (its kit goes by the told clock; what times pictures says `told: false`); in a built page `Temp/NEAR-WAYS/page.cjs`, on one's own machine `page-here.sh`.

## True worlds (2026-12-25)

A world as big against its sun as it is (nine times smaller than it was drawn), and its way behind it in dots. One switch: `TRUE_WORLDS.on` in `starfieldplus/true-worlds.ts` (off: every picture as it was; it does nothing unless
`NEAR_WAYS.on` is), with two parts, `size` and `trails`. Brief and report: `docs/lanes/true-worlds/`.

| File | What it does |
|---|---|
| `starfieldplus/true-bodies.ts` | the one number, `worldShare`: whoever draws a world, its rings, its moons or stands the camera by it asks it, and nobody who moves them; how near things are still drawn (`setNear`, asked before each picture); the sunlight a far world throws at the eye, by which it is found (`lightOff`, `worldRays`, `lightOfWorld`) |
| `starfieldplus/trails.ts` | each world's, moon's, thrown world's and comet's way behind it: worked out only where it is in view. A moon's: once its world is a disc, a third of a round |

Something new told in a world's radii: `planet.radius * size * worldShare(state)`, or `radiusOf` and `followedRadii`, which have it in them. Proof: `Temp/check-omega-true-worlds.cjs` (`--plants`); stills, films, cost: `Temp/true-worlds/`.

## A galaxy torn by a hole (2026-12-25)

One switch: `TORN.on` in `cyclical/torn.ts` (off: the map as it was, cell for cell; `?torn=1` for one tab). At each hole now and then one galaxy is seen torn: its own stars, falling. All others go as they always did, and every date is the rails'.

| File | What it does |
|---|---|
| `cyclical/torn.ts` | pure: the law (`TORN`), one galaxy's 384 stars worked out (`tornSteps`, slices) and kept at 40 moments, where they are at any (`standAt`), the way in (`heartAt`) |
| `cyclical/torn-draw.ts` | one moment drawn: each star a small clump drawn out with its neighbours, light bent behind the hole (`TORN_LOOK`); from far off a stroke of ten |
| `cyclical/torn-live.ts` | which galaxies and when (`fallSteps`, the same for everybody), what is seen of them from where (`NEAR`), the way in from the web, the neighbours that stir (`STIR`), the ring after it (`TORN_MEAL` in `hole-look.ts`) |
| `cyclical/torn-helper.ts`, `torn-boot.ts`; `torn-hand.ts`, `torn.worker.ts` | the helper thread: the page's side, and the thread's own; with none, galaxies go as they always did |
| `cyclical/torn-word.ts`, `components/backdrops/OmegaTorn.tsx` | `?torn=1`, said to the sky's thread (`block-door.ts` hears it) |

The galaxy on its way in is drawn after the sky is bent round the holes (`drawHeld` in `sim.ts`, `seenBent` in `lensing.ts`), or it and its own stars stand in two places. Proof: `Temp/check-omega-torn.cjs` (`--plants`); what it costs `Temp/TORN/cost.cjs`; the stills `Temp/TORN/four.cjs`, `moments.cjs`; the film `Temp/TORN/film.cjs`.

## What moves

| File | What it does | Whose next work is here |
|---|---|---|
| `state.ts` | everything a sky keeps (`StarState`), a visit (`Visit`), the shared numbers | anyone adding a field: one line here, one in `new-stars.ts` |
| `new-stars.ts` | makes a sky; its age; which systems have been found | |
| `step.ts` | one step: the clocks and who moves | STORMS' one line |
| `step-fly.ts` | RUSH and the fly-bys | |
| `../cyclical/world-clock.ts` | ONE WORLD CLOCK: where a galaxy's worlds are in time, the same for everybody, and how a sky gets back in step without a leap | |
| `step-visit.ts` | the camera on a visit | |
| `step-ground.ts` | the camera near the ground, a world's day | the floor coming down (TERRAIN) |
| `loose.ts` | a system off its rails (BODY EDITOR) drawn, lit and visited as itself, from where its loose bodies are. The picture asks its `gone(sb, k)`, never `how === GONE`; what moves things still asks `how` | |
| `whereabouts.ts` | where a thing stands: the ruler, the gears, the galaxy camera | true sizes |
| `framing.ts` | how near the camera stands, how far the zoom goes | THE FRAMINGS |
| `flights.ts` | flying to a system, a world, the heart, and back | MARK AND GO |
| `hands-picks.ts` | what is under the pointer; clicks and the wheel | CLICK A STAR, MARK AND GO |
| `../cyclical/mark-live.ts` (its sums: `mark-go.ts`) | MARK AND GO: a star clicked is marked, the wheel goes to it and back; who has the camera when is written at its top. Its one switch: `MARK_LIVE.on` | |
| `hands.ts` | taking hold, throwing, POWERS | |
| `keys.ts` | the action buttons and keys | |
| `storms.ts` | the storms you can follow: finding, naming, ringing and riding them (`docs/lanes/storms.md`; its weather is `climate.ts`) | a storm that turns, feeds itself, darkens the sky |
| `hear.ts` | what SKY SOUND and SPACE SOUND read | |
| `inside.ts` | INSIDE A STORM (`INSIDE.on`: its one switch): what you see through a storm's cloud, its decks, rain and lightning, over the planet just drawn; from orbit its flashes by night. Reads `storms.ts` and TERRAIN's last rays, changes neither (`docs/lanes/storm-inside/REPORT.md`) | how a storm looks |
| `veil.ts` | which squares of a giant's disc lie under a storm's thick cloud: a row in eight of them is drawn and copied down. `inside.ts` writes it, `closeup.ts` and `ground.ts` read it | |

## How the universe ends

| File | What it does |
|---|---|
| `../cyclical/drawing-in.ts` | THE DRAWING IN, the law: when each galaxy and each grain of dust is taken, and whether a hole or the dark's edge takes it. `DRAWN`: its switch, and the first cycle that goes by it. The rails import it and it imports them: nothing in it may be read as the file loads |
| `../cyclical/rails.ts` | the dates themselves (`patchRailsOf`, `makeCycle`): `by` (hole or edge), `joins` (when the edge is at each hole), `takes` (what each hole weighs) and `feeds` (only what falls into it: its light, its pull and its words go by this) |
| `../cyclical/rim-look.ts` | how the edge looks: what it is coming for dims, turns along it and is drawn out (`BAND`), the dust thins (`dustShown`), a hole it has reached goes (`holeThere`), the heaviest last (`leftAt`), and from POINT B nothing is seen (`blackAt`) until the crunch's lights rise (`ENDS.rise`; the rise itself: `darkmatter.ts` `riseOf`, `drawRise`) |

## Worlds grown old and young, and what a dried sea left

DROWNED, SALT and SHATTERED worlds are each behind a switch of its own: `NEW_KINDS` in `terrain/planet.ts` (all off).

| File | What it does | Whose next work is here |
|---|---|---|
| `terrain/salt.ts` | a SALT world: its pans, its old shores in steps | |
| `terrain/grown/reefs.ts` | strings of sinking islands with their coral rings, and the reef along warm coasts (`GROWN.reefs`: its one switch, off). `reefsAt` lays it over the ground in `planet.ts` `sampleRaw`; `LAID` says what of it lies at a place, which `biome.ts` and `tiles.ts` read. How warm the sea is stands here once more (`seaWarmth`), as the climate is made from the heights: the check's HEAT holds it to `biome.ts` | islands as ground for the rain to run on |
| `terrain/grown/dry.ts` | the dried and cracked sea in a pan (`GROWN.dry`: its one switch, off). `layAt` is TOLD what lies at a place (`LAID`: how deep the mud, how far from the salt to the last water) and answers with the kind of ground and its relief; `panAt` tells it for a SALT world's pans. Its inks: `isDried` in `palette.ts` | the shrinking seas of sand worlds: tell `layAt` the same |

## The whole universe on the screen (WHOLE, the key W)

`cyclical/survey.ts`: the way out and back, and the chart. `fitBox` is the ONE function that says where the whole universe lies on the window (`x0` or `y0` under 0
where it is larger than the window; `REPEATS`: how much may be there twice before it comes nearer). `drawChart` lays the web round its box to every edge; `standing` and
`leftOut` see to it that a black hole, or a glowing place of the opening, is there once. For that the picture without them is kept as it is drawn (`Round` in
`darkmatter.ts`, `Root.round`, set by WHOLE for its own picture alone). Proof: `Temp/check-omega-no-bars-2.cjs`; is the seam to be seen: `Temp/NO-BARS-2/seam.cjs`.

## The web in depth (behind a switch: `JOURNEY.on` in `web-words.ts`, or an address ending in `?journey=1`; 2026-12-24)

One web, seen as a shape in black, as web behind web, and as a room one is in. It lies over today's OMEGA, which goes on beneath it; off, not a file of it is fetched. All in `cyclical/`:

| File | What it does |
|---|---|
| `web-door.ts`, `web-far.ts`, `web-boot.ts` | the way in: what the page and the sky's thread run (over `block-door.ts`) |
| `web-ripples.ts` | the ripples: one box that goes round (`SIDE`: the one place that says how wide, and that the whole closes), two lattices one inside the other (the far one 256 squares each way), the site's own block in it; the free waves are dealt so that they agree with the block (`agree`), or walls stand at its faces |
| `web-hull.ts` | where it gathers, in one step ("what meets, sticks"): no gravity run. The sums as written |
| `web-gather.ts`, `web-gather-kernel.ts`, `web-helper-kernels.ts` | a lattice gathered as the page does it: that one step, then what has met DRAWS TOGETHER in two small ones (`TOGETHER`), by a kernel (made from `scripts/web-kernel/gather.c`). It and the points' kernel work in one memory: the far lattice's places are read where they were written, and are gone when the next moment is asked for (`lent`) |
| `web-cloth.ts` | the cloth at a minute; `GROW`: how far it gathers against the map, one number for all of it; `carry`: where any piece of it is (the galaxies go on it next); the centre: which knot it is, and its mass from 20:00 on |
| `web-life.ts` | place and minute in, place and light out: all of the cloth goes through it. It changes nothing yet; the life of the shape and the ending come in here |
| `web-points.ts` | that cloth as SINGLE POINTS, at two finenesses, one reading for every way to it (`READINGS`): each has a seat of its own in the cloth, the same at every moment; how far each piece of cloth has fallen in (wall, thread, knot) says how much it shines (`foldsOf`); in each box they come in ranks, so that from far the first few stand for all |
| `web-points-fast.ts`, `web-points-kernel.ts` | the same sums by a kernel, for the helper (made from `scripts/web-kernel/points.c`) |
| `web-places.ts` | the door for places: a list of where in the cloth things began, handed back with every moment; `placeOf` says where one is now, in step with the picture. For the galaxies to come: nothing is drawn by it yet |
| `web-paint.ts` | a picture: every point into ONE cell however near it is (never a soft one), from near to far; the dyes, the shape's soft edge. Near things get more points, not bigger ones; `PAINT.budget`: about so many a picture. What is meant is written here |
| `web-cast.ts`, `web-kernel.ts` | the same sums by a kernel (made from `scripts/web-kernel/kernel.c` by `node scripts/web-kernel/build.cjs`; change both, the check holds them together) |
| `web-eye.ts` | the hand and the eye: in, out, round; what is held stands still |
| `web-zoom.ts`, `web-zoom-law.ts`, `web-zoom-kernel.ts` | strands and hairs, how they are gathered: the web run anew about one place, four times finer at each of five depths; `further`: the same run one step on (kernel made from `scripts/web-kernel/zoom.c`) |
| `web-hairs.ts`, `web-near.ts` | the same for the page: the helper's patches (points with two places each, now and a step on), and the page's side: which are there, which is wanted next, how far one may go in, one after another without a leap |
| `web-galaxies.ts`, `web-births.ts` | the web's galaxies: always the same ones, each with its own light; when each lights and how it burns, by the cloth it began on |
| `web-journey.ts` | the engine: what is asked of the helper (always one moment ahead, farther apart where the hour runs quicker than it works), one moment going over into the next, the keys |
| `web-moment.ts`, `web-thread.ts`, `web.worker.ts`, `web-room.ts` | the helper: a moment of the web made, on a thread of its own; what is made once a cycle is made by a second one, which is then ended |
| `web-same.ts` | one sine for everybody, in the helper alone. `block-fields.ts` is built with a step that lets it reach `**` too (`scripts/web-kernel/same-power.cjs`, `next.config.ts`): without it Firefox made another web |

Its proof: `Temp/check-omega-web-depth.cjs` (a minute; `--plants`: each fault). Benches: `Temp/WEB-DEPTH/` (`browser.cjs` a real browser, or an engine alone; `sheet.sh` the shape through the hour; `reach.cjs` how far dots go, cycle by cycle; `ride.cjs` the page by the hand, `speed.cjs` old against new, `film.cjs`).

## Into the rope: the web under the map (behind a switch: `UNDER.on` in `under-words.ts`, or an address ending in `?journey=under`; 2026-12-25)

Rolled into the map, its threads turn into ropes, strands and hairs. The map stays in charge (camera, wheel, pointer, words, falls); the web only lies beneath its galaxies.

| File | What it does |
|---|---|
| `under-words.ts`, `under-door.ts`, `under-far.ts` | the switch; the way in: `sim.ts` `renderPane` asks `underNow` once a picture (null: the map alone, cell for cell); nothing is fetched before it is wanted |
| `under-pane.ts` | the page's side: which patches there are and which is wanted next, how the map's camera sees them (`PANE`); the woven cloth stands under the map from its whole width on. `settle`: the last few cells between the galaxy steered at and its strand; `wideCloth`: the same cloth for the way out |
| `under-strand.ts` | where the nearest strand lies in a picture of the leaves, looked for by the helper that made it |
| `under-hairs.ts` | the helper's side, a run and the bend that belongs to it for a place, a depth and a minute, handed to the looms (`web-loom.ts`), which weave the leaves and lay them by that bend (`bentLeaf`). Depth 0 is the whole box the map lies in (`boxRun`, `boxLawOf` in `web-zoom.ts`). A chain of patches with one bend, which goes on as the hour runs |
| `under-bend.ts`, `under-cloth.ts` | the bend: across, the map says; a smooth field over places, nowhere steeper than a quarter, so no thread breaks or doubles. The cloth laid into squares, in which each galaxy looks for its thread |

How deep a galaxy's thread lies goes to the map's own depth (`keepLifts`), once a cycle, while the view is so far out that it doesn't show. The map draws its places apart as the hour runs (`spreadAt`): the web goes by the true width, so the map's zoom 48 is depth 4.5 at 27:00.
Its proof: `Temp/check-omega-under.cjs` (`--plants`: each fault). Benches: `Temp/INTO-THE-ROPE/` (`still.cjs` the bend at rest, `rolls.cjs` every roll, `speed.cjs`, `helper.cjs`, `film.cjs`).

## One cloth, one wheel (behind a switch: `JOURNEY.cloth` in `web-words.ts`, or an address ending in `?journey=cloth`; 2026-12-25)

Both ways at once, INTO THE ROPE and ONE MORE ROLL OUT, and all of it the same woven cloth: from the shape in the dark through the whole map into a rope at depth 5 and back out, by the wheel alone. What lies outside the map (depth 0, one leaf of the box after another, thrown round it: `throwRound` in `web-throw.ts`) is woven while one only stands at the opening view. Past the map `out-journey.ts` then has no web of its own (`out-web.ts` rests): it asks `wideDoor` in `under-door.ts`. A picture of the leaves is INKED BY ITS HELPER (`ink` in `web-still.ts`), and the page only carries it along (`carry` in `web-cast.ts`).
Its proof: `Temp/check-omega-cloth.cjs` (`--plants`). Benches: `Temp/ONE-CLOTH/` (`page.cjs` the page in plain node with its helpers, `way.cjs` and `film.sh` the whole way as a film, `out.cjs` and `stand.cjs` stills, `speed.cjs` what a picture costs, `patch.cjs` what a patch does).

## From the rope to one galaxy (behind a switch: `TOWARD.on` in `toward-words.ts`, or an address ending in `?journey=toward`; 2026-12-25)

Rolled in past the map's last zoom the wheel goes on, a true roll at a time, along the web's threads into one galaxy's halo, till it stands whole, HEARTH's own. It turns the web under the map on with it.

| File | What it does |
|---|---|
| `toward-words.ts`, `toward-door.ts`, `toward-far.ts` | the switch; the way in, which `sim.ts`, `dive.ts`, `survey.ts`, `pair-map.ts` and `light-way.ts` ask; nothing is fetched before it is wanted |
| `toward-way.ts` | the wheel: how near it goes, the galaxy held at its place, sizes, and `wayNow`: which galaxy, how wide the picture is (one function), how it lies |
| `toward-pull.ts` | law 1: the galaxy's halo pulls in the web's own run (`web-zoom.ts`), riding the way its matter went, so strands run to any galaxy |
| `toward-haze.ts` | law 2: how much of what has lost so much speed is thread, and how much is haze; both, and the falling gas, are dealt out of the same leaves |
| `toward-halo.ts` | law 3: from some 1 million light-years in the cold falls on as strands, by distance alone; dwarfs, and the stream of a torn one, by the galaxy's own number |
| `toward-draw.ts` | those drawn: gas into the web's own sums, the ink's rise, haze, stars |
| `toward-make.ts` | the helper's side (the web under the map's own helper): fifteen pictures, half a doubling apart, each inked once |
| `toward-pane.ts` | the page's side: the pictures about where one is, carried by depth; the web under the map goes out as they come |

Its proof: `Temp/check-omega-toward.cjs` (`--plants`: each fault). Benches: `Temp/ROPE-TO-GALAXY/` (`way.cjs` every roll, `six.cjs` and `kinds.cjs` the cloth without the page, `speed.cjs`, `film.cjs`, `as-main.cjs` off against main, `wheel*.cjs` the wheel).

## One more roll out: past the whole map (behind a switch: `JOURNEY.out` in `web-words.ts`, or an address ending in `?journey=out`; 2026-12-25)

At the whole map (W, or rolled out as far as it goes) one more roll takes the view on, by ONE camera, into the web the map lies in, till that hangs in black as a shape; rolled in, or by W or ESC, one is home and the map stands as it was left. The chart (`survey.ts`) stands beneath it all the while, untouched. Off, not a file of it is fetched. All in `cyclical/`:

| File | What it does |
|---|---|
| `web-door.ts`, `out-far.ts` | the way in: the files are fetched once the chart has stood for a second, or at the roll itself; then `outEngine` is what runs |
| `out-view.ts` | the way, pure: everything goes by `k` alone, how many times larger the view is than the map (its logarithm). The camera, how much of the depth is in, how much of the map's dust, of its dots' light, of the web's. The numbers to turn are here (`OUT`, `ROLLS`) |
| `out-map.ts` | the map's own part: the chart taken apart into its galaxies and all the rest (`takeApart`), the rest laid in the map's plane (`layDust`), and the galaxies as that camera sees them, each as deep as it stands in the block (`dotsOf`). At `k` = 0 the two are the chart. ONE MATTER, ONE INK: a galaxy one can tell apart keeps its own colour, a crowd one can't has the web's; so has the dust that is going over (`dustOf`): their light joins the web's before its ink is chosen (`joined` in `web-cast.ts`) |
| `out-web.ts` | the web's moments asked of the helper, one ahead of the other; `clearSeats`: where one list for all galaxies is to go |
| `out-bend.ts`, `under-bend.ts` | the web bent to the map: a smooth field over places brings its threads under the galaxies that stand on them, whole at the map's plane, nothing from an eighth of a map on. The field is INTO THE ROPE's own file; here its first level alone, found anew every two minutes of the hour and laid on the cloth in the helper |
| `out-journey.ts` | the engine: the hands, the hour, the way home, when a picture is made |

Its proof: `Temp/check-omega-out.cjs` (`--plants`: each fault). Benches: `Temp/ONE-MORE-ROLL/` (`law.cjs`, `self.cjs`, `layer.cjs`: does the web lie on the map; `shape.cjs`: the shape at any hour beside another checkout's; `crisp.cjs`: how long its threads are; `moment.cjs`: what a moment costs; `six.cjs`, `film.cjs`, `rests.cjs`; `bend.cjs`: before the bend and after; `speed.cjs`; `drive.cjs`: the page in Chrome).

## Where everything stands on the web (THE MAP GATHERS GENTLY, 2026-12-24)

`cyclical/rails.ts` `GENTLE`: from cycle `GENTLE_FROM` on, the galaxies come to stand in their threads and stay there. How far along its way a hole is: `movesAt(n, t)`; a galaxy or a grain:
`carriedAt(n, t)`, never `growthAt` (that is WHEN things light). There a dot's `d1` and `d2` say where its way ends; its folds are `foldsAt`'s. The block goes by the same (`block-life.ts`). Proofs:
`Temp/check-omega-gentle-map.cjs`, `-gentle-block.cjs`, `-gentle-from.cjs` (the number, as it lands); its times `Temp/gentle/laptop.cjs`.

## What it is seen through

`app/lib/backdrops/seeing/` (FOUR WAYS OF SEEING, 2026-12-22): one description of what is there, and layers that look at it.

| File | What it does |
|---|---|
| `matter.ts` | what a thing says about itself (its light and heat, the light on it, its dust, its glowing gas, its weight): never a colour |
| `layers.ts` | NATURAL, GASES, HEAT and WEIGHT looking at that; their dyes; `tone` |
| `looking.ts` | where the drawing asks: a sun's ink, a grain's, a cloud's, a galaxy's on the web; `seeThrough` sets the layer for one picture; HEAT's ground by how warm each kind stands (`groundInks`) |
| `passage.ts` | one layer passing into the next, dot by dot, in 0.7 s |
| `switch.ts` | what each layer is called, its line, its tip, which comes next: the corner's words, the V key and SEEN IN in the settings read it |
| `weigh.ts` | WEIGHT inside a galaxy: its halo and disc, a sun and its worlds, as a chart of steps with dotted edges |
| `weigh-web.ts` | WEIGHT on the web: the map of its hidden sheet, laid 2 ms a picture and kept (`../cyclical/darksheet.ts` works out how strongly each place shows: `LEADS`), with the solid dark matter's shape in it in the dark ages (`BODY`; `../cyclical/darkweb.ts`) |
| `seen-in.ts` | which one is on: the reader's own choice, in this browser only, never one of OMEGA's settings (`store.ts` lays it over them) |

A file that makes a thing never asks which layer is on: it fills the description in. The layer is set for one picture of OMEGA's (`cyclical/dive.ts`) and off again after it. What is kept between pictures and holds a colour must know the layer it was made in: `around.ts`, `cyclical/sim.ts`, `darkmatter.ts` (its inks, and the far light kept at rest), `darkweb.ts`, `nebulae.ts`, `draw-gas.ts`.

## The hot soup (3:00 to 4:58 of the hour)

| File | What it does |
|---|---|
| `cyclical/soup.ts` | the soup: colours loose, bubbles, first elements, sound, cooling. `SOUP.on` is its one switch, and the clock's (`cosmology.ts`, `HOT_AGES`) |
| `cyclical/clearing.ts` | its end: when each place clears, the bright lip, the light that flies off, the web coming out of the dark |
| `cyclical/soup-grid.ts` | the squares it is worked out on; where each cell looks: on the map a row at a time, from inside on coarse nets (`aimRound`, `readRound`, `rowRound`; how coarse: `stepOf`); `WORKED` counts it (`Temp/SOUP-FAST/work.cjs`); what GASES makes of its light |
| `cyclical/darkmatter.ts` | `drawUnseen` lays it on the map, `soupSky` on a galaxy's own sky (`dive.ts` hands it to `draw-last.ts`); making it, and coming up after a jump |

The opening before it (0:00 to 3:00) seen from inside, and who is taken in at the turn: `cyclical/opening-inside.ts` (`OPENING_INSIDE.on`, its one switch; what glides on after 0:14: `COAST` in `darkmatter.ts`) with `stayStep` and `waitStep` in `dive.ts`; its proof `Temp/check-omega-opening-inside.cjs`.

Its proofs: `Temp/SOUP-2/` (`clearing.cjs`, `jumps.cjs`, `film.cjs --prove`, `cost.cjs`).

## No hitch: work over many pictures (2026-12-24)

What takes long is written once as steps with a pause between (`shared/slices.ts`: `...Steps`, a generator), and used two ways: a few steps a picture ahead of time, or all at once by
whoever needs it now (the plain name). What comes out is the same. So are a galaxy's making (`structure.ts` `buildSteps` and all it calls), the map's threads (`darkmatter.ts` `nextThreads`,
its bites counted, not timed) and the warm-up (`dive.ts` `warming`; one small picture a stage at a time: `sim.ts` `renderSteps`, which is why `drawBehind` and `drawGas` have pauses).
Who is worked for, and how much a picture: `dive.ts` `lookAhead`, `aheadNow`, `madeFor` (a galaxy is never made whole in the picture of the dive). A new long piece of work goes the same way.
Its proof: `Temp/check-omega-no-hitch.cjs`; its times, old beside new: `Temp/no-hitch/laptop.cjs`; which function a long picture is: `Temp/no-hitch/prof.cjs`.

## Rules that keep it working

- **No rings.** A file never imports one that (by any road) imports it. `sim.ts` is imported by none of them.
- **`.is`:** a variable that one file writes and another reads is a small box (`moonHold.is`), because a file can't change
  another's variable.
- **The checks** ask `Temp/omega-sim.cjs` for the text or for the file that holds a line, never for a file by name. A piece's
  first line says "Cut from `sim.ts`"; that is how they, and `npm run checks:changed`, know it. Keep it.
- **A change that must not change the picture** is proved by
  `node Temp/SPLIT-OMEGA/same-sky.cjs <a commit from before> .` (or a few scenes: `--only system,ground`).
