# CLIMATE FIRST: a world's weather comes from its sun and its air, and its name last
Read `docs/land-goal.md` first. Branch `claude/climate-first` from the newest `claude/round-ground`; back into the line through its keeper (`docs/lanes/the-line`). No database.

**What one will see.** Worlds that can't be named in one word: ice at the poles, forest in the middle, a desert behind a range, and nobody chose it. A warm ice world whose equator is open sea. And the sheet of fifty worlds (section 5) with more different balls on it than before.

**What is wrong today.** It runs backwards. `terrain/planet.ts` `kindOf` picks a kind from the sunlight and **a throw of the dice** (ocean or temperate, desert or temperate, volcanic or desert). Then `terrain/biome.ts` reckons the warmth rightly, from sunlight and air, and **holds it between two limits set for that name** (`KIND_HEAT`; temperate never under 8 or over 20 degrees). `WATER` gives each name its share of sea. So the name makes the climate. By the goal page everything has a reason; a name is none.

**Yours:** `terrain/planet.ts` (`kindOf`, `WATER`, what a `World` holds), `terrain/biome.ts` (`KIND_HEAT`, `bakeSteps`), a new `terrain/climate-first.ts`, its checks. Others' files: only where they ask for the kind, few lines, named in the report.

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

**Two feedbacks do honestly what the limits do by force:**
- **The rock's thermostat.** On a world with sea and moving rock, warm rain washes the air's carbon into the sea and cools it; cold stops that, and fire mountains warm it again. So wet worlds stay mild over a wide span of sunlight. That is why there are many temperate ones, and a dry or dead one has no such help.
- **Ice breeds ice.** White ground throws the light back. Below a certain light a world tips over and freezes to the equator, or keeps an open belt. So there are few half and half, and those are worth finding.

Look up the numbers (inner and outer edge for wet and for dry worlds, the tipping point, warmth per doubling of light) and write each one's source beside it. If the first reckoning makes three worlds in four frozen or boiled, a cause is missing or wrong. **Don't mend it with a limit.**

## 3. The name, read off at the end
`nameOf(world)`: from shares of the finished ball. Sea over 80 of 100: ocean. Ice and snow over 60: ice. Dry ground over 70 of the land: desert. Open fire over a share of your finding: volcanic. Else temperate. A word for the mixed ones comes from the two largest shares.
- **Nothing that shapes or colours a world may ask for the name.** Find every place that does (`w.kind`, `kindOf`) and sort them in the report: asks for a CAUSE and must be given it (warmth, water, air), or is only a WORD on the screen and may keep the name.
- Until a place is changed it gets the name read off, so nothing breaks half-way.
- `salt`, `drowned`, `shattered` and `eye` have causes of their own (years, a face always to the sun). They stay as they are, but for their limits of warmth.

## 4. Worlds that exist and are liked
A world somebody has visited, named or edited must not be another tomorrow. So:
1. The switch stays off until the sheet has been looked at and a yes has come.
2. When it is turned on, it holds for worlds nobody has been to. Say in the report how that can be known without a new table (what a visitor's own store keeps already), and what can't be known.
3. `KEPT_WORLDS` is where a liked one is written in, by hand, one line each.

## 5. In this order, a push after each
1. **Within two hours, numbers only:** over 1,000 worlds, how many are held by a limit today, which kinds, and by how many degrees. That says how large the fault is.
2. The causes and the feedbacks, off. A table: 1,000 worlds, warmth, sea, ice, dry, and the name read off, before and after.
3. **The picture:** fifty worlds from orbit on near-black, before and after side by side, the same fifty, without names. Look at it yourself: are there more kinds of ball, and does any look broken?
4. The places that asked for the name. 5. The mixed names.

## 6. The proof (`Temp/check-climate-first.cjs`, each with its fault planted and seen red)
| Claim | Fault |
|---|---|
| Off: 200 worlds unchanged to the last bit. On: the two kept ones too | the list of kept worlds empty |
| The same world twice, and on another order of asking, to the last bit | a throw that hangs on what was asked before |
| Move a world nearer to its sun and it gets warmer, farther and colder, never the other way (but at the tipping point, where it jumps) | a limit put back |
| Take its air away: wider between day and night, pole and equator; its sea goes | air that does nothing |
| No shaping or colouring code reads the name | one such place put back |
| Of 1,000 worlds each name occurs, none over 60 of 100, and at least 1 in 10 is a mixed one. **A range to notice a fault by, never a number to steer to** | the old dice |
| Fire mountains don't follow the sunlight | the old rule for volcanic |

**Cost:** once a world, in the helper, no more than 5 ms over today; nothing in a picture.

## 7. What isn't in it
Sea currents and moving plates: they come later and will read the same causes. No new kind of life, no new ink. The land's shape changes only through its sea and ice.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `art.md`. All proof on GitHub's computers (`docs/sessions.md`, "The fleet"), about a minute a check, split and side by side. Only `+ - * /`, `floor` and `sqrt` in what decides land. Read `FEEDBACK.md` here at each push. The repository is public: no names, no private paths, no quotes. Never push `main` or `claude/round-ground`, no pull request. `REPORT.md`: "Kept: ...", "Better: ...", then what isn't right. Last commit: `CLIMATE FIRST READY`.
