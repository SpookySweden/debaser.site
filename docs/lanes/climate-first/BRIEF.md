# CLIMATE FIRST: a world's weather comes from its sun and its air, and its name last
Read `docs/land-goal.md` first. Branch `claude/climate-first` from the newest `claude/round-ground`; back into the line through its keeper (`docs/lanes/the-line`). No database.

**What one will see.** Worlds that can't be named in one word: ice at the poles, forest in the middle, a desert behind a range, and nobody chose it. A warm ice world whose equator is open sea. Clouds that lie as the winds blow: belts here, one great storm there, a third world wrapped whole. And the sheet of fifty worlds (section 6) with more different balls on it: shown to somebody who didn't know them, 8 of 50 were known again and 25 mistaken for another; of the clouds was said that they are the same flakes everywhere.

**What is wrong today.** It runs backwards. `terrain/planet.ts` `kindOf` picks a kind from the sunlight and **a throw of the dice** (ocean or temperate, desert or temperate, volcanic or desert). Then `terrain/biome.ts` reckons the warmth rightly, from sunlight and air, and **holds it between two limits set for that name** (`KIND_HEAT`; temperate never under 8 or over 20 degrees). `WATER` gives each name its share of sea. So the name makes the climate. By the goal page everything has a reason; a name is none.

**Yours:** `terrain/planet.ts` (`kindOf`, `WATER`, what a `World` holds), `terrain/biome.ts` (`KIND_HEAT`, `bakeSteps`), a new `terrain/climate-first.ts`, its checks; for section 4 `climate.ts` (`conditionsOf`: what is wet) and in `terrain/globe.ts` `cloudOver` and `detailRows`, nothing else there. `claude/world-pasts` (one great event for each world) works beside you in `planet.ts`: it holds `craters` and the past, you hold kind, water and warmth. Others' files: only where they ask for the kind, few lines, named in the report.

## 1. KEPT, and this comes first
- **The two prepared worlds, `temperate:8` and `temperate:2`, don't change by a single cell,** with the switch on as with it off. They are listed in one place, `KEPT_WORLDS`, with the words "taken as they were". The land's board is drawn on the first.
- Everything behind one switch, `CLIMATE_FIRST.on`, **off**. Off: every world as it is.
- What is good stays: the sunshine by height of the sun and tilt (`sunshine`, `heatAt`), wind belts by the turning, rain shadow, the lapse with height, and the law of life (`grown/life.ts`), which already asks for warmth and water and for no name.

## 2. The order of causes
| | Comes from | Decides |
|---|---|---|
| 1 | the sun's light at its distance (is there) | how much warmth comes in |
| 2 | size and matter: how hard it pulls | how much air and water it can hold: a small one loses both |
| 3 | how much water it was given | **the one die that is left,** thrown once from the seed; more for a world born far out, less close in, and boiled off where it gets too warm |
| 4 | its air | how much warmth is kept |
| 5 | its turning and tilt (are there) | belts, seasons, how unlike pole and equator are |
| 6 | warmth inside: young, large, or kneaded by a near neighbour | fire mountains, and not the sunlight |

**Look at row 2 first.** Of 690 worlds with ground 263 have no air, by a throw, and each of them is 1.75 to 4.5 Earths wide: by their pull alone few should have lost it, but close to a hot sun. So by causes there may be far fewer dead ones. Reckon it and say it before you change it: a world's air (`body.air`) is read by much else on the page. Until the word comes, air stays as dealt, and everything after it goes by cause.

**Two feedbacks do honestly what the limits do by force:**
- **The rock's thermostat.** On a world with sea and moving rock, warm rain washes the air's carbon into the sea and cools it; cold stops that, and fire mountains warm it again. So wet worlds stay mild over a wide span of sunlight. That is why there are many temperate ones, and a dry or dead one has no such help.
- **Ice breeds ice.** White ground throws the light back. Below a certain light a world tips over and freezes to the equator, or keeps an open belt. So there are few half and half, and those are worth finding.

Look up the numbers (inner and outer edge for wet and for dry worlds, the tipping point, warmth per doubling of light) and write each one's source beside it. If the first reckoning makes three worlds in four frozen or boiled, a cause is missing or wrong. **Don't mend it with a limit.**

## 3. The name, read off at the end
`nameOf(world)`: from shares of the finished ball. Sea over 80 of 100: ocean. Ice and snow over 60: ice. Dry ground over 70 of the land: desert. Open fire over a share of your finding: volcanic. Else temperate. A word for the mixed ones comes from the two largest shares.
- **Nothing that shapes or colours a world may ask for the name.** Find every place that does (`w.kind`, `kindOf`) and sort them in the report: asks for a CAUSE and must be given it (warmth, water, air), or is only a WORD on the screen and may keep the name.
- Until a place is changed it gets the name read off, so nothing breaks half-way.
- `salt`, `drowned`, `shattered` and `eye` have causes of their own (years, a face always to the sun). They stay as they are, but for their limits of warmth.

## 4. Clouds by the winds, and ice that shows it is ice
**Three causes for one cloud on all worlds, read in the code:**
1. **The weather doesn't know the land.** `climate.ts` `conditionsOf` asks `groundAt` (`closeup.ts`) where it is wet: ONE map of patches for all worlds, only turned a way for each, and not the land one sees. So clouds rise over dry ground, and nearly alike everywhere. Give it the world's own seas (its height at each of the 512 cells, once).
2. **The winds are reckoned and nobody sees them.** They say HOW MUCH cloud there is; WHERE is told by a noise of one size (`detailRows`: 5 waves round the ball) with no direction, and it also pushes the belts about by up to two rows of sixteen.
3. **No sky can be shut.** Where the weather says "all cloud", the ball stays open wherever that noise is under some 0.36.

| Law | What one sees |
|---|---|
| The size of weather comes from how fast a world turns and how thick and warm its air is | fast: many narrow belts, small eddies; slow: one broad cloud under the sun, the rest clear |
| Cloud is **drawn out along its wind**: the noise is asked where that air was some hours before, by the year's mean wind of its row. Told once a world, in the helper | streaks and commas; a clear dry ring where air sinks; a thick one where it rises |
| **One great storm** where the law has one: a warm wide sea, much light, enough turning; or for good between two belts that go opposite ways. It lies where the weather's own `storm` is strongest, and its cloud is wound round it | an eye with arms. Most worlds have none |
| Warm, wet and thick: shut | a world all in cloud, whose ground one finds only by going down |

**One weather for everybody who asks:** `cloudAt` stays the one door; `docs/lanes/weather-way` gives the same clouds a body. Tell that lane at your push. Hard edges, as today.

**Ice.** The law of ice is there (`grown/ice.ts`, `frost.ts`, `docs/lanes/ice`, off): domes, tongues, bare rock between. Don't make another. Missing is what one sees from orbit:
- **A cap with an edge,** where a year's warmth lets ice last: one line, lobed by the land, not at a fixed latitude. After a tilt with long seasons it lies elsewhere.
- **Long white ranges** where wet wind climbs in the cold, bare behind them.
- **Old ice is blue, dusty ice is dark, new snow white,** each where wind and sun make it so.
- **A frozen sea breaks:** long cracks and dark leads, longest where a moon or near sun kneads it. Today it is one flat lilac and from orbit the loudest thing there is.

## 5. Worlds that exist and are liked
A world somebody has visited, named or edited must not be another tomorrow. So:
1. The switch stays off until the sheet has been looked at and a yes has come.
2. When it is turned on, it holds for worlds nobody has been to. Say in the report how that can be known without a new table (what a visitor's own store keeps already), and what can't be known.
3. `KEPT_WORLDS` is where a liked one is written in, by hand, one line each.

## 6. In this order, a push after each
1. **Within two hours, numbers only:** over 1,000 worlds, how many are held by a limit today, which kinds, and by how many degrees. That says how large the fault is.
2. The causes and the feedbacks, off. A table: 1,000 worlds, warmth, sea, ice, dry, and the name read off, before and after.
3. **The picture:** the same fifty worlds, before and after side by side, near-black, without names (`Temp/fifty-worlds/` on `claude/fifty-worlds`: `draw.cjs`, `sheet.cjs`). Look at it yourself: are there more kinds of ball, and does any look broken? **Push it with FIFTY in the subject; it is shown to two who don't know the worlds, not by you.** Hoped for, together with `claude/world-pasts`: 25 of 50 known again (8 today), fewer than 8 with a near twin (19 today). A hope to judge by, never a number to steer to.
4. Clouds: the true seas first (the smallest change with the most to see), then the winds, then the storm. The fifty again. 5. Ice from orbit. The fifty again. 6. The places that asked for the name. 7. The mixed names.

## 7. The proof (`Temp/check-climate-first.cjs`, each with its fault planted and seen red)
| Claim | Fault |
|---|---|
| Off: 200 worlds unchanged to the last bit. On: the two kept ones too | the list of kept worlds empty |
| The same world twice, and on another order of asking, to the last bit | a throw that hangs on what was asked before |
| Move a world nearer to its sun and it gets warmer, farther and colder, never the other way (but at the tipping point, where it jumps) | a limit put back |
| Take its air away: wider between day and night, pole and equator; its sea goes | air that does nothing |
| No shaping or colouring code reads the name | one such place put back |
| Of 1,000 worlds each name occurs, none over 60 of 100, and at least 1 in 10 is a mixed one. **A range to notice a fault by, never a number to steer to** | the old dice |
| Fire mountains don't follow the sunlight | the old rule for volcanic |
| On 40 worlds the weather is wet where the ball shows sea, in 95 of 100 cells | the old map |
| Turn a world faster: narrower belts, never broader; stop its wind: no streaks | the noise without the wind |
| Seen from space, from 110 km and from 3 km the same cloud | a second door to the clouds |
| The edge of the cap moves poleward as a world gets warmer | a cap at a fixed latitude |

**Cost:** once a world, in the helper, no more than 5 ms over today for climate and name, 15 for the clouds' map; nothing in a picture.

## 8. What isn't in it
Sea currents and moving plates: they come later and will read the same causes. Craters, basins, floods and cracks: `docs/lanes/world-pasts`. No new kind of life; no new ink but the two for old and for dusty ice. The land's shape changes only through its sea and ice.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `art.md`. All proof on GitHub's computers (`docs/sessions.md`, "The fleet"), about a minute a check, split and side by side. Only `+ - * /`, `floor` and `sqrt` in what decides land. Read `FEEDBACK.md` here at each push. Films and stills stay on your branch (`docs/lanes/README.md`). The repository is public: no names, no private paths, no quotes. Never push `main` or `claude/round-ground`, no pull request. `REPORT.md`: "Kept: ...", "Better: ...", then what isn't right. Last commit: `CLIMATE FIRST READY`.
