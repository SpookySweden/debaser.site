# LIFE FOUR: a store made to last, and weather for the wild bushes (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). `app/lib/life/` holds the minds of a small simulated village: needs, fears, friendships, children, a year told in words. Nothing of it shows on the site yet; one day such villages live on the worlds of the site's universe. Luke, the owner, doesn't write code. He reads the year as a story and judges whether it is true to people.
**His rule for all of it (2026-12-22):** "It should be dictated by what's going on ... same as real life. All this stuff should be emergent and simulated". So: never set a number to reach an outcome; get the law right and tell him what came out. And on two odd turns in an earlier year: "These two sounds like funny emergent quirks": what is strange but human stays, and is told to him.
House rules: `AGENTS.md`, `.claude/rules/core.md`. Read first: `docs/lanes/life/FOOD-LAWS.md`, `YEAR-FOOD.md`, `SEEDS-three.md`, and `app/lib/life/core/sim/Farming.ts`.

Branch `claude/life-four`, from `claude/life-three` (01ab6e97) with the newest `main` merged in; if LIFE THREE is on `main` already, from `main`.

# Step 1: what a fresh review of LIFE THREE found (0 must-fix)
1. **A baby born on the road** gets a journey of its own (`core/sim/Population.ts:541`), and `Raising.update` skips a child with a journey: nobody carries it. It gets none; its carer carries it.
2. **"TURNED X AWAY FROM A FULL STORE"** is told of a keeper with 30 measures who refused because it would not have lasted (`data/minds.json`, `turnedAway.told`). Say `AWAY FROM THEIR STORE`.
3. **No check covers a baby fed from a store.** Claim 10 of `Temp/check-life-food.cjs` runs in March, with full bushes. Strip the bushes, put grain in the store, empty the pouches: the baby is fed. Plant: the store's path in `Brain.ts` taken out.
4. **Farming minds are drawn from name and id only** (`Farming.ts:215`, `hashText('land|name|id')`): the same name in two villages has the same craft, hope and dread. Put the village's seed in. **This changes every year**, so do it before step 2 and count everything anew.
5. **Told as robbing a baby** (`Farming.ts:396`): `keeperAt` takes the nearest keeper, and heirs and founders' children are keepers. Prefer one who can choose and is at home.
6. **Two rare miscounts** (`Farming.ts:484-516`): `bring` drops `mine.now`; a half-reaped strip that changes store keeps `p.got`.
7. **The season's line counts the seed** (`tell.ts:171, 536`): say so in the line itself.
8. Look again at one figure of `YEAR-FOOD.md`: "31,600 measures of seed" in the second year over twenty villages is about 1,580 a village, where village 88 sowed 294.

# Step 2: four laws, each from a line of LIFE THREE's own "Not there yet"
1. **Eating less to make a store last.** Each mind reckons, from what it has seen, how long the winter is and how long the store will hold; when it won't, they eat less, as far as their dread, their hope and who is at the table let them. Eating less costs: weaker, colder, slower work, worse temper. They may reckon wrong, and learn from the winter they lived through. Those who share a store don't agree by magic: somebody eats more than was said, and may be seen.
2. **Wild bushes feel the weather**, by the same weather the fields have: dry June, wet autumn, hard frost.
3. **A shared store can end.** A lodger or a housemate who has fallen out with its keepers leaves or is put out, by the grudges and bonds that are there already; and takes a share, or takes it anyway.
4. **They look at the bread before they let somebody in or have a child:** the village's own stores as far as each of them knows them, not a sum over the ground. The old crowding sum goes where it only stood in for hunger; say what is left of it, and why.

Everything by the village's own seeded stream; the same seed, the same year. Food is counted at both ends. Nobody scripts a famine or a rescue. Nothing is added to stop a village dying.

# Proof
- A claim for each of the eleven above, seen red first by its plant; the older life checks green, their pinned years restated with the reason; `npm run checks:changed`, typecheck, lint, build. One check: `npm run checks -- --names x.cjs`. No page imports anything new.
- **The same twenty villages, three years,** beside LIFE THREE's table, with step 1 and step 2 counted apart: how many live, starve, are born, come in, leave, and the days of food at midwinter. Say plainly what got worse.

# What Luke reads
`docs/lanes/life/YEAR-STORE.md`: Longroad again (village 88), told as `YEAR-FOOD.md` is: short, plain, by name, what happened and what it did to them, nothing that isn't in the events. Because of step 1.4 these are the same people with other gifts than last time: say so in the first lines. Then the odd things nobody planned; then the table, for whoever likes numbers. Read it against the events line by line before you hand it over.

# Done
Branch pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database. Red twice for the same reason: stop and say so. A fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left. A line in `docs/STATE.md`.
The last commit's subject says **LIFE FOUR READY**. Your last message: the sha; the year in five lines; what each law did to the twenty; what is still missing; what isn't proved.
