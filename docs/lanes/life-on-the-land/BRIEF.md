# LIFE ON THE LAND: something lives here, and the land shows it
Read `docs/land-goal.md` first; it stands over this. Branch `claude/life-on-the-land` from the newest `claude/round-ground`; it goes back into the line through its keeper (`docs/lanes/the-line`). No database, no page switched on, no drawer of your own.

**What one will see.** A herd comes down to the river in the morning, drinks, and grazes a meadow short while the one beside it grows tall again. Its path to the water is worn into the grass. Birds go up from the wood at dawn. The meadow is fresh in spring, high in summer, straw in autumn. **And it is the same herd at the same drinking place for everybody who looks at that moment,** also for one who comes two days later and finds only the short grass and the tracks.

**Why:** the land is there to be lived in. Animals are the first thing on it that uses it, and they show at a glance where water, grass and good ground are.

**Yours:** a new folder `app/lib/backdrops/starfieldplus/terrain/alive/`, its checks, `Temp/alive/`. In the files of others only the few lines in section 5, named in the report.
**There already, not to be built again:** what grows where (`grown/life.ts`, `shares.ts`, `leads.ts`), rivers and their water (`metre/`, a square's `lines`), wetness, soil and slope (`metre/make.ts` `Metre`), trees one by one (`metre/lists.ts`), how a world turns and its tilt (`turns.ts`), dice and the laws of food (`app/lib/life/core/sim/`: `Rng.ts`, `FoodGrowth.ts`; `docs/lanes/life/FOOD-LAWS.md`). People are `docs/lanes/life`'s.

## 1. The one rule: a herd's year is written, not played
Two people must see the same herd, with nothing sent between them. So a herd's year is a list, worked out from the land once when somebody comes near, and any moment is looked up in it:
- `yearOf(world, herd, year)`: day by day, on which grazing ground it is, where it drinks, by which way it goes. **Each year begins with the new grass and needs no year before it**, so year 40 is asked for as quickly as year 1.
- `herdAt(herd, year, day, hour)`: where the herd is and what it does. `grassAt(place, year, day)`: how high the grass stands: full height, less what was eaten, grown back by the days since. Both plain sums.
- **Whole numbers in everything that decides** (places in steps of the land's own samples, days, kilos): two browsers may differ in a sum's last digit, and one other choice in March is another herd in May.
- The time is handed in (`year, day, hour` of that world). The visitor's own clock decides nothing here.
- It reads the land's coarse levels for choosing and never the camera, the screen or DETAIL.

## 2. Where they go, and why
No path and no place is set. Everything follows from the land:
1. **Is there a herd?** A piece of land some 8 km across feeds as many as its grass allows: meadow and steppe by their share, rain and warmth. A grazer the size of a cow eats some 10 kg of dry grass a day; good meadow gives 3 to 4 tonnes a hectare a year, and half of it may be taken. Then room for hunger years: about a third of what the land could feed. That is some 500 in a good valley, so they part: more than a grazing ground feeds for a week (about 100) go as two herds, each with grounds of its own, and they meet at the water. Too little for ten animals: no herd. Dry or cold land has few, wood and rock none.
2. **Grazing grounds:** meadow of 3 to 10 hectares, gentler than 15 degrees, no farther than 5 km from water.
3. **Drinking places:** river or lake that can be reached: bank under 1 in 4, gravel and sand before a cut edge. There are few of them, and that is why paths come together.
4. **Night:** dry, higher than the floor, open to three sides, out of the wind if there is a lee.
5. **The day:** at first light to the water, then grazing, at a hot noon in the shade of the wood's edge, grazing again, once more to the water if it is hot, up to the night's place. In cold weather one drink and no shade.
6. **The next ground** is the one that gives the most grass for the walk. So they come back when it has grown, and nobody made them a round.
7. **The way** is the easiest over the land: round the steep, round thick wood, through a river only where it is shallow.
All numbers from general knowledge; look each one up, write its source beside it, and change it if it is wrong. **None of them is there to make the picture fuller.** If a valley feeds no herd, it has none.

## 3. What they leave behind
- **Short grass:** a grazed ground is a few centimetres high and paler, with a crisp edge, torn by where single animals went. It grows back in weeks.
- **Paths:** a stretch walked every day is bare soil, a hand to a metre wide, several side by side on a slope; one walked now and then is only pressed grass; left alone it goes in a season. They run together towards the water, and there the bank is trodden down.
- **Dust** behind a herd on dry ground, drawn as the land's own dust is.
- **Seasons:** the sun's height over the year by the world's tilt gives each place its warmth and thirst of the day. From that: when the grass begins, how high it gets, when it turns to straw, when snow lies. A world without tilt has none. This moves the wetness the meadow is drawn by, and so its dry crests grow in a dry summer. It adds no ink.

## 4. What is drawn, and what is not
**No figures.** An animal is a dot of one ink with its shadow, near by at the most three dots in a row for a long body; no legs, no head, no outline. Those drawings are the owner's alone. Leave an empty, named place for each (grazer, young one, bird; from the side, from above), and as long as it is empty the dots stay.
| From | One sees |
|---|---|
| **the bank** | dots that move as animals do: heads down each for itself, a step now and then, now and again one looks up; on the way in a line, 1 m a second; at the water side by side. Long shadows. The path, the trodden bank, the short grass |
| **300 m** (a cell is about 1 m) | the herd as some dozens of small dots with shadows, all going one way; the grazed ground against the tall one; the paths as threads that meet at the river |
| **the map** | the grazed grounds as paler pieces, the great paths as a thin line, and one mark for a herd, 3 x 3 cells and never less, where it stands now. Nothing else |

**Each animal has its own place by a sum** (its number and the time), so nothing is kept and all see the same one step aside. None stands in another, in a tree or in deep water; none slides.
**Birds:** a roost is a wood by open ground, larger the more wood there is. At first light they leave for the water and the meadows, at dusk they come back in turns over the wood. When and how many is written like the herds. The turning of a swarm itself may be played live, each bird minding its nearest six or seven: it decides nothing. A herd that comes by puts them up. From 300 m a bird is smaller than a cell: the swarm is then a grain that moves and never single crumbs.

## 5. What you ask of others' files
Through one door, `alive/ask.ts`: `grassAt` for the meadow's height and ink, `pathAt` for bare soil, `seasonAt` for warmth and thirst. `ground-words.ts`, `words.ts` and `near.ts` read it in as few lines as can be, with a switch `ALIVE.on` (off: not one cell different). `docs/lanes/calm-meadow` is at work in the same two files: **a grazed ground has a reason, and it still keeps that lane's rules:** decided and never mixed, no patch under 8 cells across, the floor calm.

## 6. In this order, a push after each
1. **Within three hours: one film and one map, on the board's own place.** One herd's year from straight above in 40 seconds, dots only: where it goes, the grass sinking and growing, the paths appearing. This shows whether the laws are right before anything is drawn. If the herd does something foolish, mend the law and not the film.
2. The short grass and the paths in the land, from 300 m and on the map.
3. The animals from 300 m and from the bank, by day, with shadows. 4. The seasons: the same view in spring, high summer, autumn, winter. 5. The birds.
What isn't done by morning waits; steps 1 to 3 are worth having alone.

## 7. The proof (`Temp/check-alive.cjs`, each with its fault planted and seen red)
| Claim | Fault |
|---|---|
| The same year twice, asked in any order, in slices of any size, and with every sum nudged in its last digits | no whole numbers where it decides |
| Day 200 asked first is day 200 after days 1 to 199; year 40 asked first is year 40 | grass carried over from the year before |
| At every hour of a year each animal stands on land it can stand on: no water over a metre deep, no slope over 35 degrees, no trunk | the way straight across |
| No animal moves faster than 2 m a second, and none jumps, over whole days | grounds changed at midnight |
| Each day it drinks (the hot ones twice), and no herd eats more than has grown | a drink left out; grass that never ends |
| Take the river's water away in a trial and the herd goes; put a meadow under rock and it is not grazed | herds set by dice |
| Grazed on the map is grazed from 300 m and from the bank: 95 of 100 places | two sums for one thing |
| Switched off: the ten views of the board unchanged to the last cell | |

**Cost:** a herd's year under 20 ms in the land's helper threads, never in a picture; in a picture at the most 0.5 ms for the page and 1 ms for the small chip from the bank. At most 200 animals and 500 birds drawn at once, the nearest first.

## 8. What isn't in it
**Hunters come second.** They need years that hang on one another, and grass eaters alone already show the land. The way is known: hunters follow some weeks behind the herds, movement by whole animals and by the day, an "extinct here" floor, or everything flattens or dies. Also not now: sickness, fire's part, fish, people, anything a visitor does to an animal.
**After this lane, people's marks:** paths between villages, fields, fallow land and herds that belong to somebody, out of `docs/lanes/life`, through the same door, `alive/ask.ts`.
**And then one world shared by all who visit it:** what somebody planted, dug or burnt is kept and seen by everybody. That needs the database, and so the owner's yes first. He would be asked:
> **"Shall what you do to a world stay, for everyone?"** (a) Yes: each deed is kept with its place, its day and who did it; everybody sees it, only you can take yours back. One new table with a row for each deed, nothing else touched. (b) Yes, but the land heals: a deed nobody looks after fades in some weeks, as a path does. (c) Not yet: only you see it, on your own computer.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `art.md`, `frontend.md`. All proof on GitHub's computers (`docs/sessions.md`, "The fleet"), checks of about a minute, split and side by side. Read `FEEDBACK.md` here at each push. The repository is public: no names, no private paths, no quotes. Never push `main` or `claude/round-ground`, no pull request. `REPORT.md`: "Kept: ...", "Better: ...", then what isn't right. Last commit: `LIFE ON THE LAND READY`.
