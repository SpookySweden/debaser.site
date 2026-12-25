# LAND WITHOUT WATER: the new ground for the dead worlds
Read `docs/land-goal.md` first, then `docs/lanes/world-pasts/REPORT.md` whole. Branch `claude/land-without-water` from the newest `main`, with `claude/world-pasts` (d51511831) joined into it, **now, not after land-for-all.** Behind a switch of its own, `LAND_WITHOUT_WATER.on`, off in every push. `claude/land-for-all` makes the door by which the ground is changed on the page: until that is there build your own way in as small as you can, then take its. Back through the line's keeper. No database.

**What one will see.** One rolls to a dead world. It is a printed ball in its own colour, with a basin, a dark flood, pale rays; one falls onto the rim one saw, stands there under a black sky with stars by day, and the shade of the wall opposite comes over the floor like a tide. No step, no other style on the way.

**Why it is needed.** Strangers shown fifty worlds remember the dead ones best of all once they have a past: a vast dark floor with a ragged shore, one enormous basin, a ringed crater. That was on paper. On the page the same worlds are drawn by today's ground, in blocks three cells wide with torn edges, and look far worse (`stills/fifty-4.png` beside `fifty-5.png` there). The line's own drawer can do them; nobody makes its squares for a world without water.

**Yours:** a new `terrain/round/dead-land.ts` (the source and its helper), `dead-land.worker.ts` and its line in a boot file of its own, `Temp/land-without-water/`, `Temp/check-land-without-water.cjs`. **Shared, few named lines:** `fly-the-land-on.ts` (which worlds; later `land-for-all.ts`), `round/look.ts` (which table of inks), `land-at.ts` (heights). `terrain/past.ts`, `paper-dead.ts` and `paper-dead-card.ts` belong to `claude/worlds-2`, which goes on with them beside you: read them only, take its newest from time to time, and write into your REPORT under FOR WORLDS 2 what you need changed.

## 1. Why this is easier than living land
Green land has to be grown: rain, rivers, a record, each square out of its parent. **Here nothing flows.** `sample(world, place, fineness)` in `planet.ts` gives the height of any place at any fineness by itself, past and all. So:
- **Any square at once, in any order, without its parent,** levels 0 to 8: SIDE x SIDE = 18,496 heights. No file, nothing fetched, nothing prepared.
- `Temp/world-pasts/card.cjs` does it already on the bench, word for word what is wanted: heights lifted by `LIFTED` (the card lays level whatever is under nought), `paper` from `deadPaper(kinds)`, no rivers, no wood, `look.paper` from `deadTable(...)`.
- So a dead world may well be the first of ALL worlds to have the new ground everywhere without waiting. **Measure first what a square costs** (that bench prints it): at 224 squares a view and two helpers it must stay under some 25 ms each to beat 3 s.

## 2. The rules
1. **`Source`** (`round/round.ts`: `get`, `ask`) is the door, as `RecordLand` is one: names go out, squares come, what isn't there yet is its parent. A level comes in whole (its comment says why).
2. **`isDead(world)`:** no sea and air under a tenth, whatever its name is. Rock, metal and, when these stand, moons. Never the kept worlds' LAND changed (`terrain/kept.ts`): they get the new drawing of the ground they have.
3. **The rules of `docs/lanes/land-for-all/BRIEF.md` (step 2) hold here too:** nothing before one is near; today's ground until the ball stands, never exchanged under anybody's feet; who can't, doesn't; no picture later than 200 ms.
4. **One land:** what stood on the ball stands under one, within two cells. Whoever asks for a height (eye, sound, homes, marks) gets it by `land-at.ts`, with LIFTED taken off again.

## 3. From the map down to the feet
| Height | What is there | What is to be made |
|---|---|---|
| ball and map, levels 0 to 3 | six inks, three lights, shade an ink of deep blue | nothing: `paper-dead-card.ts`. Lines of height only if they help; rivers none |
| 700 m to 6 m a sample, levels 4 to 8 | the drawer's own look asks `kind` | the six kinds of ground told in its numbers (ROCK, SCREE, SOIL, GRAVEL, SAND, ICE), and **its inks from the world's own colour**, by the same steps of light the map has, so that nothing changes hue on the way down |
| craters under some 90 m | `planet.ts` ends there | the same law of sizes goes on: twice as wide, about a quarter as many; young ones sharp, old ones soft hollows. In the square itself, so that the shade knows them |
| 6 m to 2 cm, `finer.ts` | bends and roughness, no craters | small craters down to a hand's breadth, blocks thrown out and lying where they fell, most of them round the youngest. The bench of `docs/lanes/valley-3` (A MOON WITHOUT AIR) has dust and blocks; its FEEDBACK says what was still wrong |
| the air | none | black sky, stars by day, the ball's edge sharp, no haze with distance. **What tells how far something is is then shade and size alone:** a rim beyond a rim |

**The light is the whole picture here.** No air softens it: shade is hard-edged and long, and it is the hand's deep blue, never black and never a darker paint of the world's own colour. With the sun at 5 to 15 degrees such a world has a shape, at noon it has none. So the great shadow (`far.ts`) matters more here than on green land; look what it does where a wall is 3 km high.

## 4. In this order, a push for each
1. **What a square costs:** levels 0 to 8, a world with many hits and one with few, quiet machine, one helper and two; and how long until ball, map and a view of 224 squares stand. One still of a basin world from 8,000, 1,800 and 400 km. **Within two hours; the word COST in the commit's subject.** Under 25 ms a square: go on with 2. Over it: say where the time goes and what would halve it, try that, and push COST again before anything else.
2. On the page, by rolling, real hour, the world turning; 20 seconds from the system to 100 km.
3. Levels 4 to 8: the fall onto a rim, and the same onto a gorge's edge; no change of hue or style. Film 12 s.
4. Standing there: the foot of a wall, a flood's shore, open dust with small craters. Three stills, sun at 8 degrees.
5. Metal worlds (their own inks stay). 6. Moons. 7. "Please time" on the small chip: ball, map, fall, rim, foot.
Every report begins: Kept: ... Better: ...

## 5. Prove (`Temp/check-land-without-water.cjs`, each with its fault planted and seen red)
| Claim | Fault |
|---|---|
| Switch off: as before, no thread more; on: living worlds not touched | `isDead` true for a world with a sea |
| A square made twice, in another order, by another helper: the same to the last bit | a throw that hangs on what was asked before |
| At 2,000 places of ten worlds the square's height is `sample`'s; where two squares or two levels meet no step over what the finer one adds | LIFTED forgotten; a level by its own noise |
| 100 rims: from space, at 400 km and at 4 km within two cells of each other | craters added in the drawing and not in the square |
| Hue of ball, map, land and foot within 10 degrees of each other | the green land's table of inks |
| Of small craters those twice as wide are about a quarter as many, down to 1 m | all of one size |
| By rolling evenly from the system to a rim in 25 s: no wait over 1 s on four cores, no picture over 200 ms | one helper stopped |

**Cost:** nothing in a picture beyond the line's own at the same height; memory as `RecordLand` has it (60 MB), let go two minutes after one has left.

## What isn't in it
Which worlds are dead (`docs/lanes/climate-first`; air by cause stays off), what happened to them (`world-pasts`), ice worlds (their land is `grown/ice.ts`), dust storms, life.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`. Own machine or GitHub's (`docs/sessions.md`, "The fleet"), checks of about a minute, split and side by side. Only `+ - * /`, `floor` and `sqrt` in what decides land. Stills and films at CYCLE 10, NATURAL, DETAIL HIGH, 600 x 323, on your branch only (`docs/lanes/README.md`). `Temp/` by `git add -f`. The repository is public: no names, no private paths, no quotes. Never push `main` or `claude/round-ground`, no pull request, no database, no artwork by code. Read `FEEDBACK.md` here at each push. Branch `claude/land-without-water`. Last commit's subject starts with exactly **LAND WITHOUT WATER READY**.
