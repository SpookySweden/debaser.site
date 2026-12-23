# LIFE FIVE: the stranger at the door, and a plan for next year (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). `app/lib/life/` holds the minds of a small simulated village: needs, fears, friendships, children, a year told in words. Nothing of it shows on the site yet; one day such villages live on the worlds of the site's universe. Luke, the owner, doesn't write code. He reads the year as a story and judges whether it is true to people.
**His rule for all of it (2026-12-22):** "It should be dictated by what's going on ... same as real life. All this stuff should be emergent and simulated". So: never set a number to reach an outcome; get the law right and tell him what came out. What is strange but human stays, and is told to him.
House rules: `AGENTS.md`, `.claude/rules/core.md`. Read first: `docs/lanes/life/REPORT-four.md`, `YEAR-STORE.md`, `FOOD-LAWS.md`.

Branch `claude/life-five`, from `claude/life-four` (0f7ec68a) with the newest `main` merged in; if LIFE FOUR is on `main` already, from `main`.

# What LIFE FOUR showed
Four of twenty villages ended with one person, and in those four every stranger who asked was sent on, 92 of 92. The law that does it is true as far as it goes (they ask whether the bread will last), but it leaves out half of what a person weighs at the door: that they are alone, that a mouth is also two hands, that the bushes feed people too, and that they could go themselves. It isn't that the villages must be fuller: if they still turn everybody away with all of that weighed, that is the answer.

# The laws
1. **Being alone is a hunger of its own.** Whoever has had nobody to speak to for a long time needs people, as they need warmth: it grows with the time alone, by who they are, and eases with company. It weighs at the door against the dread, and in what they do: they talk longer to somebody passing, walk to where people are, dwell on the dead. Use the needs that are there; if there is one for company already, say why it didn't speak here.
2. **They may leave.** A person left alone, or a pair with nothing in store, can shut the door and walk to people, as a stranger there: with what they can carry, asking as others ask, and refused as others are. Who stays at an empty hearth stays for a reason that is theirs (a grave, a field sown, dread of the road).
3. **A stranger is a mouth, two hands, and what they carry.** The one at the door reckons all three as far as they can see them: food and seed brought, a craft shown or told of, weakness, a child on the arm. A stranger can offer (seed, work, to sleep outside the store). They count what the bushes gave in the last cold months as well as what lies in the store. They may reckon wrong, and be lied to only if lying is in the minds already.
4. **A winter teaches the next year's work.** Whoever starved or feared to in March sows more, dries more, goes farther for it, as far as their hands, their seed and their hope let them; a good winter makes some careless. Shared stores plan together badly, as they eat together badly.
5. **Who leaves a store has a claim to the ground they worked.** A strip sown by their own hands can be theirs to reap; it can be refused them, by the grudges that are there.
6. **A cold land has its own calendar**: its bushes flower and bear by its own weather, not by a mild land's dates.

**Leave alone:** they rob a neighbour before they open their own rationed store. Luke is being told of it; don't mend it.

Everything by the village's own seeded stream; the same seed, the same year. Food is counted at both ends. Nobody scripts a famine or a rescue. Nothing is added to stop a village dying or to fill one.

# Proof
- A claim for each law, seen red first by its plant; the older life checks green, their pinned years restated with the reason; `npm run verify` and `npm run checks:changed` once, on the last commit. One check: `npm run checks -- --names x.cjs`. No page imports anything new.
- **The same twenty villages, three years,** beside LIFE FOUR's table, each law switched off by itself in a second table. Say plainly what got worse. Of everybody who starved with food in reach: why, one by one, as LIFE FOUR did; that is how it found its two real faults.

# What Luke reads
`docs/lanes/life/YEAR-DOOR.md`: Longroad again (village 88), and one of the four lonely villages (1, 2, 3 or 5) as a second, shorter story. Told as `YEAR-STORE.md` is: short, plain, by name, what happened and what it did to them, nothing that isn't in the events. Nobody's sex is said in the core: write "they" or the name. Then the odd things nobody planned; then the table. Read it against the events line by line before you hand it over.

# Done
Branch pushed within 20 minutes and after every step. Run tests on your OWN machine. Don't end your turn while a test still runs in the background. Never push `main`, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop and say so. A fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left. A line in `docs/STATE.md`, and `docs/lanes/life/REPORT-five.md`, short.
The last commit's subject says **LIFE FIVE READY**.
