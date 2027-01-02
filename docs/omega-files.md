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

**From among it: the light stays** (`docs/lanes/light-stays/REPORT.md`): one switch, `STAYS.on` in `starfieldplus/light-stays.ts` (off: every picture as it was). As the disc goes, the same light is told sun by sun, each in its place, off the same maps.

| File | What it does |
|---|---|
| `starfieldplus/light-stays.ts` | the suns by place (`crowdsOf`), the dust round one (`dustRound`), dealing them in sizes and keeping them between pictures, the drawing (`drawStays`) |
| `hearth-live.ts` `STAYS_HANDS`, `lent`, `amongShare`, `drawAmong` | from where to where the disc gives way, how much of its light it has lent, and what the suns need, made a piece a picture |
| `draw-behind.ts` `BODY_LENT` | how much of today's body steps back for them |

Proof: `Temp/check-omega-light-stays.cjs` (`--plants`); the ride `Temp/light-stays/ride.cjs`, its cost in Chromium `Temp/light-stays/browser.cjs`, strips and films `Temp/light-stays/show.cjs`.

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

## The picker (WORLDS in the settings, off as it comes; `docs/lanes/picker/REPORT.md`)
A sun one is at says its worlds: numerals in the sky, a list at the left, orbits that never break, a press that glides there. Switches: `starfieldplus/picker.ts`; `?picker=1`: all of it for one tab.

| File | What it does |
|---|---|
| `starfieldplus/picker.ts` | the switches; where the last picture wrote its names, so that a name is its world |
| `starfieldplus/orbit-dots.ts` | where the dots of an orbit go (pure); `draw-orbits.ts` draws them |
| `cyclical/system-names.ts` | the names and rings over the finished picture |
| `cyclical/system-says.ts` | which system is read, what is listed, picked and ringed, what the page is told |
| `system-list.ts`, `system-away.ts`, `SystemList.tsx` | the words between sky and page; `[ WORLDS ]`; the list |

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
`cyclical/dive.ts` (the map's steps, its click, its words), `mark-live.ts` (`markStar`), `marks.ts`. Proof: times `Temp/posts/browser.cjs`; what pops `Temp/posts/slow.cjs`; the film
`Temp/posts/film.cjs`; one look at the way `Temp/posts/strip.cjs`, at a map `Temp/posts/map.cjs`.

## Into a galaxy (GALAXY ARMS and GALAXY SUNS, 2026-12-25)

One switch for both, `ARMS.on` in `starfieldplus/arms.ts`: on with GALAXIES THAT LIVE (`?galaxies=1`) and never without; `POSTS.on` goes with it. NATURAL only, a lit spiral (and a small galaxy, `arms-small.ts`). What is not right yet: `docs/lanes/galaxy-arms/REPORT.md`.

| File | What it does |
|---|---|
| `starfieldplus/arms-clouds.ts` | where a galaxy's dark and lit clouds lie (`CLOUDS`; dealt once, some at a time: `cloudsReady`), how many it has by its gas and young suns, and one picture of them |
| `starfieldplus/arms-kernel.ts` | how they are drawn, from `Temp/arms/clouds.c` by `Temp/arms/build.sh`; never edited by hand |
| `starfieldplus/arms-seam.ts` | what the clouds leave for the suns: how much light comes through at a dot, and from how far off (`through`) |
| `starfieldplus/arms-suns.ts`, `arms-knots.ts`, `arms-suns-kernel.ts` | the suns (docs/lanes/galaxy-suns) |
| `starfieldplus/posts.ts` | the way down with them on (`PATH_ARMS`, `HAND_ARMS`, `LEAVES_ARMS`, `cloudsNow`) |
| `starfieldplus/posts-haze.ts` | the far haze behind them (`LOOK_ARMS`, by age and by how high one is) |

Benches (December's checks, not in the whole run): `Temp/arms-claims.cjs`, `Temp/arms-suns-claims.cjs`; times `Temp/arms/browser.cjs`; a ride roll by roll `Temp/arms/ride.cjs`; flashes against the dear truth `Temp/arms/count.cjs`; the film `Temp/arms/film.cjs`.
## The galaxy's map (2026-12-25)

One switch: `GALAXY_MAP.on` in `starfieldplus/posts.ts` (off: every picture as it was; `?galaxymap=1`: on for one tab). NATURAL only. Rest at a galaxy and its map comes; the first roll puts it out.

| File | What it does |
|---|---|
| `starfieldplus/posts.ts` | the switch, and where one stands to read it (`POST`) |
| `cyclical/post-map.ts` | when it comes and goes (`COMES`), the view's own turn stopped for it (`HOLDS`), what is in it, its dots, what steps back beside them (`BACK`) |
| `post-names.ts` | pure: its words, how large (`lettersOf`), and where each goes (`placeNames`) |
| `components/backdrops/PostNames.tsx` | the words on the page; a great sun's name takes a click |

Hooks: `cyclical/dive.ts` (its steps, its click, its words), `mark-live.ts` (`markStar`), `marks.ts`, `--text-map-name` in the tokens. Proof: `Temp/check-omega-galaxy-map.cjs` (`--plants`); times `Temp/galaxy-map/browser.cjs`, `steps.cjs`; where it comes `stops.cjs`; one look `map.cjs`; the real page `copy.sh` and `page.cjs`; the film `film.cjs`.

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
| `nebula/helper.ts`, `nebula.worker.ts`, `boot.ts` | the helper thread, its messages, where it starts |
| `nebula/volume.ts`, `makers.ts`, `march.ts` | a cloud: its gas, when its suns' front reaches each place, its light; the kinds; what a line of sight goes through |
| `cyclical/nebula-hookup.ts`, `nebula-deal.ts` | which clouds stand in a galaxy at this moment of the cycle |
| `cyclical/gas-there.ts`, `sun-lives.ts` | what they are asked of: how much gas is where, which sun lives when (both stand-ins for now) |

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

## One light on the ball (ONE LIGHT, on since 2026-12-27: `ONE_LIGHT.on` in `starfieldplus/terrain/one-light.ts`)

A rocky world seen from space is lit in four flat steps that cross land, sea and cloud alike, and its air is dotted steps outside the edge; from 0.75 to 0.18 radii up it gives way to the ground's own light. The law, its
inks and its tables are in `one-light.ts`; `globe.ts` draws with it (`one`: how much of it a picture has) and `two.ts` asks it for two suns. **The drawer reads its dots and its clouds' inks from those tables with the switch
off too.** Proof: `Temp/check-terrain-one-light.cjs` (`--plants`); pictures, film and times: `Temp/world-light/`; the report: `docs/lanes/one-light/REPORT.md`. (`Temp/ONE-LIGHT` is an older piece's, about galaxies.)

## Into a gas world (2026-12-25)

One switch, off: `GAS_WAY.on` in `starfieldplus/gas/way.ts` (off: today's striped disc, cloud tops and stop, cell for cell). On, a gas world has one drawer from the ball seen whole to where no light is left. The facts it
goes by: `docs/lanes/gas-world/FACTS.md`; what isn't right yet: `REPORT.md` beside it.

| File in `starfieldplus/gas/` | What it does |
|---|---|
| `way.ts` | the switch; how high the camera stands for a roll (`heightAt`), how deep the way is (`DEEP`) |
| `grow.ts`, `curls.ts` | pure: a world's air grown (its belts by its turning, `beltsOf`; its storms by whirls eating each other), and the square of stirred air that makes its edges finer. No built-in sines: the same in every browser |
| `helper.ts`, `boot.ts`, `hand.ts`, `gas.worker.ts` | the helper thread that grows it (5 to 8 s), its page side, and the thread's own |
| `ahead.ts` | What is made ready out of sight on the way to one, a piece a picture (`live.ts` `gasAhead`, called by `sim.ts`): its air ordered as one sets off, the drawing practised on a small world of no name, the threads told, the kernel laid out. Its proof: `Temp/check-omega-gas-air.cjs`; a visitor's flight timed, and what each long picture did: `Temp/gas-air/flight.cjs` |
| `skin.ts` | the air at every nearness: the whole map, and ten windows round the camera, each twice as fine, filled a few rows a picture; what tone its tops have from over them (`topOver`: streets along the wind, the same for the light on them), from how near which towers' heads stand out (`GREAT`), and the sun on it, worked out once a square (`lightRow`) |
| `streets.ts` | pure: the two squares those tops are laid of, long soft lenses of cloud and the swellings they are heaped of; made in the helper |
| `looks.ts` | which clouds a world has: by its warmth (`cyclical/variety.ts` `warmthAt`, the EDIT card's own) and its size; and those in the world's own colour, the page's ink for it (`dyedBy`) |
| `draw.ts` | the drawer: the ball and its tops, its haze, its ring and that one's shadow (`ringLets`), its lightning; every cell of a picture, by a small painter for each kind of block (keep them small: in one piece the browser kept throwing its quick version away) |
| `near.ts` | pure: the clouds round one: heaps of round heads worked out as a ring of columns, for one place and moment (`column`): soft rims, veils as a layer of their own, a tower white only where it has risen clear of its deck; far off the heads sink into their deck and take its tone (`sunkAt`) |
| `rings.ts`, `ring-hand.ts`, `ring.worker.ts`, `ring-boot.ts` | those rings kept: two helper threads make one for every picture, for where the camera will be then (`zoomfx.ts` `HEARD`: near the clouds the view sets off six steps after the wheel, so that is known); with no threads the page makes them, half as fine |
| `rows.ts`, `rows-hand.ts` | the windows' rows (`skin.ts` `tend`), made by the second of those threads |
| `tops.ts`, `tops-kernel.ts` | the tops from afar painted four cells at a time in WebAssembly (from `Temp/gas-way/tops.c`, by `build-tops.sh`); without it `draw.ts` does it. **Change `topsBlock` or `levelsOf` in `draw.ts`, and `tops.c` must follow** (`Temp/gas-way/same.cjs` says whether they agree) |
| `live.ts` | what the page asks: `drawGasWorld` (`draw-bodies.ts`), `gasDistance` and `goesIn` (`step-visit.ts`, `framing.ts`), `gasSaid` (the corner's words: `readout.ts` `GAS_WORDS`) |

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

## The near ways (2026-12-25)

From among a galaxy's suns to a world's first air. One switch: `NEAR_WAYS.on` in `starfieldplus/near-ways.ts` (off: every picture as it was), and a part for each of its rows. Brief and report: `docs/lanes/near-ways/`.

| File | What it does |
|---|---|
| `starfieldplus/world-way.ts` | `way`: a world rolled at is followed from where one is, one roll nearer, and rolled out of the same way (`Visit.way`); round to its day side while it is still a point, and time slowed near it so that the view can go round with it (`turnOnWay`, `nearEase`, which `step.ts` asks); a click is a flight round its sun (`flyToWorld`) |
| `starfieldplus/long-roll.ts` | `long`: a roll carries 1.6 where nothing is near; one out undoes one in to the last digit |
| `starfieldplus/one-light.ts` | `light`, `pass`: the sun ahead as a hard point with rays; the suns one goes by |
| `starfieldplus/sky-band.ts` | `band`: the galaxy one is in as the band of a night sky: how it comes in, its drawing; the galaxy's heart as light and as suns (`heartInto`, `heartSuns`) |
| `starfieldplus/band-make.ts`, `band-hand.ts`, `band.worker.ts`, `band-boot.ts`, `band-helper.ts` | that sky being made (1.3 seconds' work), the helper thread it is made on, and the page's side of it; with none the page makes it itself, slowly |
| `starfieldplus/system-dust.ts` | `dust`: the dust of the worlds' plane, smooth light and grains; the sheet all faint light is laid by (`layFaint`) |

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
| `world-pace.ts` | ONE TIME (`ONE_TIME.on`: its one switch, off; `?onetime=1`): one calm day for each world, so nothing is slowed near its ground. What goes round on a rail asks `orbitTime`, what turns and its weather `dayTime` (`state.ts`); dates, ages, flights and gas keep `simTime`. Its proof, with the list of what may still ask `simTime`: `Temp/check-omega-one-time.cjs` | worlds with no ground (`giants.ts` `deckEase` still slows there); a quicker year (`YEAR_SCALE`) |
| `shared-pace.ts` | THE SHARED PACE, its first step (`PACE.on`: its one switch, off; `?pace=1`): the universe runs quick while nobody acts in it and sinks to a calm pace while somebody does. One list, "from when, how far down"; the universe's moment (`cycle.ts` `universeMs`, behind `CYCLICAL_CLOCK.now`) and its rails are its closed sums. Here a page writes its own list; later one list for all | |
| `step-visit.ts` | the camera on a visit | |
| `step-ground.ts` | the camera near the ground, a world's day | the floor coming down (TERRAIN) |
| `terrain/let-go.ts` | WORLDS LET GO: which worlds' ground stays (`WORLDS_KEPT`: 40 MB), what goes when, and a world flown back to made again on the way; an edited one is put aside whole (`globe.ts` `asideOf`). Proof: `Temp/check-terrain-let-go.cjs` | |
| `loose.ts` | a system off its rails (BODY EDITOR) drawn, lit and visited as itself, from where its loose bodies are. The picture asks its `gone(sb, k)`, never `how === GONE`; what moves things still asks `how` | |
| `../even-wheel.ts` | EVEN WHEEL (`EVEN_WHEEL.on`: its one switch, on since 2026-12-26): how the eye goes after the wheel, one law for the web, the suns, the worlds and the ground. Where a roll goes stays each stage's own. Ask it `glideEnds`, `glideAt`; its proof `Temp/check-even-wheel.cjs` | |
| `../cyclical/looking-back.ts` | nothing: LOOK BACK's law (`../look-back-key.ts` `LOOK_BACK.on`: its one switch, off; `?lookback=1`): when the light of a thing so far off set off, how red it comes, and which galaxies stand behind the map. Listed and pointed at in `nightmap.ts`, worded in `light-words.ts`, inked in `seeing/looking.ts` `stretchedInk`; its proof `Temp/check-omega-look-back.cjs`, its report `docs/lanes/look-back/REPORT.md` | the map's own galaxies looked back at too; the far ones as places to fly to |
| `whereabouts.ts` | where a thing stands: the ruler, the gears, the galaxy camera | true sizes |
| `framing.ts` | how near the camera stands, how far the zoom goes | THE FRAMINGS |
| `flights.ts` | flying to a system, a world, the heart, and back | MARK AND GO |
| `hands-picks.ts` | what is under the pointer; clicks and the wheel | CLICK A STAR, MARK AND GO |
| `../cyclical/mark-live.ts` (its sums: `mark-go.ts`) | MARK AND GO: a star clicked is marked, the wheel goes to it and back; who has the camera when is written at its top. Its one switch: `MARK_LIVE.on` | |
| `hands.ts` | taking hold, throwing, POWERS | |
| `keys.ts` | the action buttons and keys | |
| `storms.ts` | the storms you can follow: finding, naming, ringing and riding them (`docs/lanes/storms.md`; its weather is `climate.ts`) | a storm that turns, feeds itself, darkens the sky |
| `storm-record.ts` | ONE TIME, THE SAME STORM FOR EVERYBODY (behind `ONE_TIME.on`): a world's storms worked out from its weather since the cycle began, never from a reader's coming: where each stands, its name, its wind, its dice for lightning. `step.ts` asks it instead of `stepStorms`; `inside.ts` draws by it (`Storm.law`) | |
| `hear.ts` | what SKY SOUND and SPACE SOUND read | |
| `inside.ts` | INSIDE A STORM (`INSIDE.on`: its one switch): what you see through a storm's cloud, its decks, rain and lightning, over the planet just drawn; from orbit its flashes by night. Reads `storms.ts` and TERRAIN's last rays, changes neither (`docs/lanes/storm-inside/REPORT.md`) | how a storm looks |
| `veil.ts` | which squares of a giant's disc lie under a storm's thick cloud: a row in eight of them is drawn and copied down. `inside.ts` writes it, `closeup.ts` and `ground.ts` read it | |

## How the universe ends

| File | What it does |
|---|---|
| `../cyclical/drawing-in.ts` | THE DRAWING IN, the law: when each galaxy and each grain of dust is taken, and whether a hole or the dark's edge takes it. `DRAWN`: its switch, and the first cycle that goes by it. The rails import it and it imports them: nothing in it may be read as the file loads |
| `../cyclical/rails.ts` | the dates themselves (`patchRailsOf`, `makeCycle`): `by` (hole or edge), `joins` (when the edge is at each hole), `takes` (what each hole weighs) and `feeds` (only what falls into it: its light, its pull and its words go by this) |
| `../cyclical/rim-look.ts` | how the edge looks: what it is coming for dims, turns along it and is drawn out (`BAND`), the dust thins (`dustShown`), a hole it has reached goes (`holeThere`), the heaviest last (`leftAt`), and from POINT B nothing is seen (`blackAt`) until the crunch's lights rise (`ENDS.rise`; the rise itself: `darkmatter.ts` `riseOf`, `drawRise`) |

### THE DRAWING OUT (2026-12-24, `MASS.on` in `drawing-in.ts`, **off**: a film for Luke first; `docs/lanes/drawing-out/FILM.md`)

From the turn the whole map falls towards one side, and one straight edge of dark comes from there. With it off every picture is as it was.

| File | What it does |
|---|---|
| `../cyclical/drawing-in.ts`, its second half | the law: `massSide`, `fallen`, `drawnOut` (a place's way along the fall, and the share left of its ways across), `massEdge`, `massDate`. Who meets whom goes on by the dates without it (`meetRailsOf` in `rails.ts`) |
| `../cyclical/drawing-out.ts` | where everything is drawn: `massPlace`, and `seenRails`, the rails as every picture, pointer and click reads them then (`state.rails`; the true ones: `trueRails`). `mapSpread` for `spreadAt` wherever the MAP is meant. `VIEW`, `massMiddle`: how far in from the side the dark's edge stands on the picture, so that it grows and the whole way into it still fits beside it |
| `../cyclical/mass-draw.ts` | how it looks: the dust, the copies beside and behind, the band and its last flare (`BAND_OUT`), the great darks (bent light, and what they eat), the dark with no line, the dust where a hole went in |
| `../cyclical/sheet.ts` | whether the map goes round: every place of it is folded and measured by `foldOn` and `wayOn` |

Proof: `Temp/check-omega-drawing-out.cjs` (the law) and `Temp/check-omega-drawing-out-look.cjs` (the pictures); stills and films: `Temp/drawing-out/`.

## Black holes: one law (ONE BLACK HOLE, 2026-12-24, `ONE_HOLE.on` in `one-hole.ts`, **off**: films first; `docs/lanes/one-hole/REPORT.md`)

What one sees of a hole is what falls into it and what stands behind it, everywhere: on the live map, in THE DRAWING OUT, in a galaxy. Off, every picture is as it was.

| File | What it does |
|---|---|
| `cyclical/one-hole.ts` | the law of one hole: the one path every star of a galaxy goes, at its own time (`starsOf`: itself, a stream, the ring, gone or thrown out as a beam); the bend (`bent`, `behind`); two becoming one (`meet`); the discs. Its numbers: `RING`, `BEND`, `BEAM`, `MEET_HOLES`; what makes a ring be SEEN to turn: `PIECES` (stretches of one arm that keep together; dealt once, in `starInto`), `weightOf` (few galaxies are heavy); a small ring's body and strokes: `SMALL`; how many stars a ring has: `roomIn` (`FULL`) |
| `cyclical/one-hole-fast.ts`, `one-hole-kernel.ts` | the same stars by a small kernel, a whole ring in one call (`FAST`), and that kernel as text; made by `Temp/one-hole/kernel/build.sh` |
| `cyclical/mass-holes.ts` | THE DRAWING OUT's holes and the law at one moment (`Now`, `onesOf`, the edge of the dark): for the picture and for the helper thread alike | |
| `cyclical/mass-rings-hand.ts`, `-helper.ts`, `-boot.ts`, `mass-rings.worker.ts` | ONE BLACK HOLE's rings on the next picture of THE DRAWING OUT, worked out by a second helper thread with a cycle of its own; what is asked, taken, and when the picture does it itself (`ringsAhead` in `mass-draw.ts`) | `check-omega-ending-rings.cjs` |
| `cyclical/mass-dust.ts`, `mass-dust-kernel.ts` | THE DRAWING OUT's dust (`mass-draw.ts`, `dustOf`) by a small kernel (`DUST_FAST`): its count and its dots (`Temp/ending/dust.c`, `build.sh`; `Temp/check-omega-ending-dust.cjs`) |
| `cyclical/one-hole-map.ts` | on the map: who becomes one with whom and when (`bodiesOf`, made ahead by `bodiesAhead`), what each has taken (`mealsOf`), what there is now (`shownNow`), and its drawing (`bendRound`, `layBehinds`, `drawBodies`). AT REST little is worked out, and everybody still sees the same: small rings go by steps of the universe's own time, cell after cell from one to the next (`TINY`, `goesOver`); the arcs behind holes by eighths of a cell (`Kept`; who stands there is found by `drawMatter` in `sim.ts`); the sums of the bend stand while no hole moves by a cell (`SUMS`, `pairsOf` in `one-hole.ts`). What is kept hangs on the cycle by a `WeakMap`, or the next universe holds the old one |
| `cyclical/mass-draw.ts` `onesOf` | the same in the ending: how a hole goes into the edge of the dark |
| `starfieldplus/one-heart.ts` | the same in a galaxy, until one is so near that `grand.ts` takes over (its own switch, `ONE_HEART.on`, is off: there `grand.ts` draws all of them) |

Its times beside today's page: `Temp/holes-times.cjs`; cell for cell beside a commit: `holes-same.cjs`; the tick `holes-tick.cjs`; as the wheel stops `holes-stop.cjs`; what is held `holes-memory.cjs` (all in `Temp/`).
Proof: `Temp/check-omega-one-hole.cjs`, and for the pieces, the small rings, the growing dark and THE BLOCK `Temp/check-omega-one-hole-dark.cjs`; with today's ending (`MASS.on` off), the first landing: `Temp/check-omega-holes-first.cjs`, its cost and memory `Temp/one-hole/cost-holes.cjs`; one hole at three sizes: `Temp/one-hole/turns.cjs`; films, stills and cost: `Temp/one-hole/`.

## Another line of causes (`?through=1`, `?through=-1`; off without the address)

The same universe again from its start, with one cause changed: the same web, and every galaxy made from another number. Without the address every picture is as it was.

| File | What it does |
|---|---|
| `cyclical/through-switch.ts` | the switch (`THROUGH.line`, 0: everybody's), what the address asks for, and the words of the corner and of the page's top line |
| `cyclical/through.ts` | the law: the one cause of a line (`causeOf`; below everybody's: the last galaxy the line above takes in, `lastTaken`) and a galaxy's number in it (`inLine`), which `galaxies.ts` `patchSeed` asks for |
| `through-here.ts` | on a page: pins the tab to the universe's start, at the reader's own CYCLE |

Proof: `Temp/check-omega-through.cjs`; in a browser `scripts/drive-omega-through-key.cjs`. The six stills of the whole road, not built: `Temp/THROUGH/`.

## One system that outlives its universe (THE DEVICE, `?device=1`)

In SANDBOX alone, kept in that browser alone (`localStorage`, `debaser.omega.device.v1`). The address opens SANDBOX with the device's row; without it no key, no word, and the sky waits for a word that never comes. The shell is held up
by the light that can't leave it: its energy is what its own sun has left to burn, by the shell's own clock. Nothing else is spent, and dragging the strip moves nothing within.

| File | What it does |
|---|---|
| `cyclical/device-switch.ts` | the switch (`DEVICE.on`), the words between the page and the sky (`DEVICE_SAYS`), where one stands (`WHERE`) |
| `cyclical/device.ts` | the law, pure: its clock (`ownAt`, `goesOn`), its energy (`energyAt`, `burnsTo`), its sun's lines in its galaxy's book (`bookFor`, `readAt`), what comes through an end (`patternOf`, `gathersAlong`, `grownFrom`), the record read back (`readHeld`) |
| `cyclical/device-live.ts` | the sky: sealing, the shell with its galaxy round it or nothing (`stand`), what shines in once that is gone (`shinesIn`), the empty place outside (`emptied`), the pattern in another universe (`layDown`, `laidHere`) |
| `cyclical/device-store.ts` | the page's half, no React: the one that keeps and writes the record, follows SANDBOX's clock, tells the sky each second, does the keys, and runs the universe through its end with time for the black and the opening (`PARTS`) |
| `app/components/backdrops/DeviceShelf.tsx` | the row: what it shows, the years large |

`dive.ts` asks it in about a dozen places (`isWithin`, `isAlone`, `deviceStep`, `ownSun`, `clockHere`, `laidHere`, ...), each of which gives the old answer while there is no record. Its end is asked of `goneAt` (`way-out.ts`) and of
nothing else, so a new law of the ending reaches it by itself. One flag in the sky itself, `StarState.alone` (`draw-behind.ts`): space is as black about its sun as about any, with no galaxy round it. Not built: several at once, others seeing it, its way back into the universe there is now. Its picture is a slot (`assets/sprites/omega-device.png`).

Proof: `Temp/check-omega-device.cjs` (`--plants`); the same pictures without it `Temp/THE-DEVICE/same.cjs`; stills `Temp/THE-DEVICE/bench.cjs`; in a browser `scripts/drive-omega-device-key.cjs`.

## Worlds grown old and young, and what a dried sea left

DROWNED, SALT and SHATTERED worlds are each behind a switch of its own: `NEW_KINDS` in `terrain/planet.ts` (all off).

| File | What it does | Whose next work is here |
|---|---|---|
| `terrain/past.ts` | WORLD PASTS (`PASTS.on`, off; `PASTS.wet` beside it, for worlds with water whose crust stands still): what a world went through as one list, oldest first (`pastOf`: hits, floods of lava, a mountain, a gorge, trenches, scarps), and the ground with all of it laid on in that order (`pastAt`, asked by `planet.ts` `sampleBefore`); rays, frost and blown sand (`rayAt`, `frostAt`, `sandAt`) | proof: `Temp/check-world-pasts.cjs`; stills, films and numbers: `Temp/world-pasts/` |
| `terrain/climate-first.ts`, `terrain/by-cause.ts` | CLIMATE FIRST (`CLIMATE_FIRST`, six parts, all off): a world's sea, warmth, ice and fire by cause and its name read off at the end; what asks for a cause and no longer for the name | proof: `Temp/check-climate-first.cjs`; the clouds' lean and belts: `windRows` in `globe.ts`, `riseRows` in `../climate.ts`; what a lake keeps: `paidLakes` in `rivers.ts` |
| `terrain/sea-ice.ts` | what one sees of a frozen sea from orbit (`CLIMATE_FIRST.ice`): long cracks, ridges, old and dusty ice, each by its cause | |
| `terrain/kept.ts` | the worlds no new law may change, by the body's own name: one list for every lane | |
| `terrain/round/paper-dead.ts`, `paper-dead-card.ts` | the six inks of a world without water, which lies where, the three lights; the same as a table for the card (`paper.ts`' look stays as it is) | |
| `terrain/salt.ts` | a SALT world: its pans, its old shores in steps | |
| `terrain/grown/reefs.ts` | strings of sinking islands with their coral rings, and the reef along warm coasts (`GROWN.reefs`: its one switch, off). `reefsAt` lays it over the ground in `planet.ts` `sampleRaw`; `LAID` says what of it lies at a place, which `biome.ts` and `tiles.ts` read. How warm the sea is stands here once more (`seaWarmth`), as the climate is made from the heights: the check's HEAT holds it to `biome.ts` | islands as ground for the rain to run on |
| `terrain/grown/dry.ts` | the dried and cracked sea in a pan (`GROWN.dry`: its one switch, off). `layAt` is TOLD what lies at a place (`LAID`: how deep the mud, how far from the salt to the last water) and answers with the kind of ground and its relief; `panAt` tells it for a SALT world's pans. Its inks: `isDried` in `palette.ts` | the shrinking seas of sand worlds: tell `layAt` the same |

## The whole universe on the screen (WHOLE, the key W)

`cyclical/survey.ts`: the way out and back, and the chart. `fitBox` is the ONE function that says where the whole universe lies on the window (`x0` or `y0` under 0
where it is larger than the window; `REPEATS`: how much may be there twice before it comes nearer). `drawChart` lays the web round its box to every edge; `standing` and
`leftOut` see to it that a black hole, or a glowing place of the opening, is there once. For that the picture without them is kept as it is drawn (`Round` in
`darkmatter.ts`, `Root.round`, set by WHOLE for its own picture alone). Proof: `Temp/check-omega-no-bars-2.cjs`; is the seam to be seen: `Temp/NO-BARS-2/seam.cjs`.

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
| `cyclical/threads-hand.ts`, `-helper.ts`, `-boot.ts`, `threads.worker.ts` | the web's threads, laid anew every 97 pictures of the map: the laying itself (`nextThreads`, one hand for page and helper), and the helper thread that lays the next set beside the picture (`threadsBeside`; switch `threadsThread.on`). No thread, or one that fails or is silent: the page lays them, a piece a picture |
| `cyclical/twins.ts`, `twins-kernel.ts` | which specks of a set lie too near another, eight at a time; the kernel is made from `Temp/map-at-rest/twins.c` by `build.sh` beside it, never written by hand |

The opening before it (0:00 to 3:00) seen from inside, and who is taken in at the turn: `cyclical/opening-inside.ts` (`OPENING_INSIDE.on`, its one switch; what glides on after 0:14: `COAST` in `darkmatter.ts`) with `stayStep` and `waitStep` in `dive.ts`; its proof `Temp/check-omega-opening-inside.cjs`.

Its proofs: `Temp/SOUP-2/` (`clearing.cjs`, `jumps.cjs`, `film.cjs --prove`, `cost.cjs`).

## No hitch: work over many pictures (2026-12-24)

What takes long is written once as steps with a pause between (`shared/slices.ts`: `...Steps`, a generator), and used two ways: a few steps a picture ahead of time, or all at once by
whoever needs it now (the plain name). What comes out is the same. So are a galaxy's making (`structure.ts` `buildSteps` and all it calls), the map's threads (`threads-hand.ts` `nextThreads`,
its bites counted, not timed) and the warm-up (`dive.ts` `warming`; one small picture a stage at a time: `sim.ts` `renderSteps`, which is why `drawBehind` and `drawGas` have pauses).
Who is worked for, and how much a picture: `dive.ts` `lookAhead`, `aheadNow`, `madeFor` (a galaxy is never made whole in the picture of the dive). A new long piece of work goes the same way.
Its proof: `Temp/check-omega-no-hitch.cjs`; its times, old beside new: `Temp/no-hitch/laptop.cjs`; which function a long picture is: `Temp/no-hitch/prof.cjs`.
The map at rest: `Temp/check-omega-threads-helper.cjs`, `check-omega-twins.cjs`; its times `Temp/map-at-rest/ride.cjs`; on the real page, and with a thread that fails, `scripts/drive-omega-map-at-rest.cjs`.

## Rules that keep it working

- **No rings.** A file never imports one that (by any road) imports it. `sim.ts` is imported by none of them.
- **`.is`:** a variable that one file writes and another reads is a small box (`moonHold.is`), because a file can't change
  another's variable.
- **The checks** ask `Temp/omega-sim.cjs` for the text or for the file that holds a line, never for a file by name. A piece's
  first line says "Cut from `sim.ts`"; that is how they, and `npm run checks:changed`, know it. Keep it.
- **A change that must not change the picture** is proved by
  `node Temp/SPLIT-OMEGA/same-sky.cjs <a commit from before> .` (or a few scenes: `--only system,ground`).

## THE WHOLE: out past the whole map (`?whole=1`, 2 January 2027)

| File | What it does |
|---|---|
| `whole-door.ts` | what the page and the thread run: OMEGA's own door, and nothing of the whole fetched, until the page says it is wanted (`OmegaWhole.tsx`) |
| `whole-journey.ts` | the way out and home: the wheel, the hand that turns it, when there is a whole to be seen (`SEEN`) |
| `whole-view.ts` | one camera, by how far out one is alone: what of the map, of the web and of its depth is there |
| `whole-body.ts`, `whole.worker.ts`, `whole-boot.ts` | the helper that fetches a universe's file, deals its points and ends |
| `whole-points.ts` | a file read; the cloth between its dots dealt as points |
| `whole-paint.ts` | light and ink (`PAINT` is the whole look); the map's own picture carried out as dots on its sheet |
| `whole-kernel.ts` | made from `scripts/whole-kernel/lay.c` |
