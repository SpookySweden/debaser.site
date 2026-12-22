# LIFE THREE: read this with your starting message (coordinator, 2026-12-22 17:35Z)

Your task came in your starting message: food that is made and kept (sowing, harvest, stores), by laws and not by outcomes. This page adds what a fresh review of LIFE TWO (4a220068, the code you are cut from) left open. All six were found by reading, not by running; 1 to 3 need two villages to happen.

1. `core/sim/Raising.ts` about line 54: `Crowding.walkTo` can give a carried baby a journey of its own; the carer arrives and the baby stays behind unfed. Clear a baby's journey and carry it.
2. `Raising.ts` about line 63: somebody in another village can take a baby, which then jumps to them. Ask only in the child's own settlement.
3. `core/sim/Settlements.ts` about line 318: a child under 5 on a journey picks its own food. Not when it can't forage.
4. `Temp/check-life-core.cjs`, claim 8: the check puts the food in the baby's pouch itself, so it could pass while no food ever reaches a baby. Add a claim that a hungry baby with an empty pouch is fed by its carer. THIS MATTERS MOST FOR FOOD WORK: do it first.
5. `core/sim/Social.ts`, gossip: a grudge whose reason can't be told blocks every other story that person has.
6. `tell.ts`, `tie()`: "Oswin doesn't care about loyalty (+7)" is printed right after Oswin visits the dead, so it reads as a contradiction. It is the wording, not the mind: print such a line only when it says what the number means.

Each mend with a claim seen red first. They are bugs, not quirks: mend them. What reads as a human oddity stays, and is listed.
Before each step: merge `main` and read this folder again; feedback for you is put here.
