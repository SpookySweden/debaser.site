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

## Galaxies meeting on the map (2026-12-23)

The hour's great collisions, drawn where they happen, true to size. One switch: `MEET.on` in `cyclical/pair-map.ts` (off: the map as it was, cell for cell). What the
rest of the map asks: `pairsAt` (what is on now), `pairPlace` and `pairCam` (where a galaxy of a pair is drawn, and the camera for it), `oneWith` (the lighter, once it is one with the other).

| File | What it does |
|---|---|
| `cyclical/great.ts` | which galaxies meet, and when |
| `cyclical/pair-map.ts` | which of those the map shows, where the two stand, whose grains are made when, the mark, the ride |
| `cyclical/pair-make.ts`, `tide.ts`, `fold.ts` | one pair made, in slices: `planPair` (its path: quick) and `makePair` (its grains: about half a second of work) |
| `cyclical/pair-draw.ts`, `stamps.ts` | one moment of a pair drawn; the galaxy that is left |

## The near ways (2026-12-25)

From among a galaxy's suns to a world's first air. One switch: `NEAR_WAYS.on` in `starfieldplus/near-ways.ts` (off: every picture as it was), and a part for each of its rows. Brief and report: `docs/lanes/near-ways/`.

| File | What it does |
|---|---|
| `starfieldplus/world-way.ts` | `way`: a world rolled at is followed from where one is, one roll nearer, and rolled out of the same way (`Visit.way`); a click is a flight round its sun (`flyToWorld`) |
| `starfieldplus/long-roll.ts` | `long`: a roll carries 1.6 where nothing is near; one out undoes one in to the last digit |
| `starfieldplus/one-light.ts` | `light`, `pass`: the sun ahead as a hard point with rays; the suns one goes by |
| `starfieldplus/sky-band.ts` | `band`: the galaxy one is in as the band of a night sky: how it comes in, its drawing |
| `starfieldplus/band-make.ts`, `band-hand.ts`, `band.worker.ts`, `band-boot.ts`, `band-helper.ts` | that sky being made (1.3 seconds' work), the helper thread it is made on, and the page's side of it; with none the page makes it itself, slowly |
| `starfieldplus/system-dust.ts` | `dust`: the dust of the worlds' plane, smooth light and grains; the sheet all faint light is laid by (`layFaint`) |
| `starfieldplus/dust-passing.ts` | `dust`: the nearest crumbs of that dust, going by as one goes through it |
| `starfieldplus/dust-specks.ts` | `dust`: from inside it, its light as grains all round, thick toward the sun |
| `starfieldplus/own-ink.ts` | `colour`: a far world wears the mean of its own near disc |

Hooks: `draw-last.ts` (band, dust, passing suns), `draw-systems.ts` (the sun ahead), `draw-worlds.ts` (a small world's point), `draw-bodies.ts` (colours learnt), `draw-behind.ts` (the old body goes as the band comes), `hands-picks.ts` and `cyclical/road.ts` (the wheel), `step-visit.ts` (the camera), `nebula/live.ts` (far dark clouds have no light of their own).
Proof: `Temp/check-omega-near-ways.cjs` (`--plants`); strips, films and costs: `Temp/near-ways/`; in a built page `Temp/NEAR-WAYS/page.cjs`.

## True worlds (2026-12-25)

A world as big against its sun as it is (nine times smaller than it was drawn), and its way behind it in dots. One switch: `TRUE_WORLDS.on` in `starfieldplus/true-worlds.ts` (off: every picture as it was; it does nothing unless
`NEAR_WAYS.on` is), with two parts, `size` and `trails`. Brief and report: `docs/lanes/true-worlds/`.

| File | What it does |
|---|---|
| `starfieldplus/true-bodies.ts` | the one number, `worldShare`: whoever draws a world, its rings, its moons or stands the camera by it asks it, and nobody who moves them; how near things are still drawn (`setNear`, asked before each picture); the sunlight a far world throws at the eye, by which it is found (`lightOff`, `worldRays`, `lightOfWorld`) |
| `starfieldplus/trails.ts` | each world's, moon's, thrown world's and comet's way behind it: worked out only where it is in view |

Something new told in a world's radii: `planet.radius * size * worldShare(state)`, or `radiusOf` and `followedRadii`, which have it in them. Proof: `Temp/check-omega-true-worlds.cjs` (`--plants`); stills, films, cost: `Temp/true-worlds/`.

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
