# WORLDS LET GO: brief (26 December, 01:20Z)

**What one feels today, on the live page:** whoever looks around for a while makes the tab bigger and bigger. Every world one looks at costs some 14 MB, and nothing comes back: 340 MB over 24 worlds (measured from outside, the whole process; the proof on newest `main` is still running elsewhere).

**The cause, read in the code, not yet proved by taking it away:** `app/lib/backdrops/starfieldplus/terrain/globe.ts` keeps every world ever looked at in `ts.seen` (its tiles, its clouds' grid, its inks). Only a world that has been EDITED is ever taken out (`forget`, near line 192). There is no limit. Look beside it at whatever else is kept by a world's key and never let go: `ts.worlds`, `ts.made`, `ts.madeDetail`, `ts.firstWorlds`, `ts.madeFrom`, `ts.bodies`, and what the helper threads that bake the tiles keep for the same worlds.

## The aim
1. **The last few worlds stay, the others' ground goes.** Which stay: every world in the picture or being flown to, always; beside them the ones looked at last, up to a limit in BYTES, not in number (a world is as big as its tiles). Say which limit and why: whoever goes to and fro between a planet and its moons, or between two planets, must find both.
2. **What goes can be made again exactly:** the same world, to the last cell. Whatever is NOT made again from its seed stays: edits, what somebody has set or named, a changed climate. A world that has been edited loses its tiles like any other, but never its edit.
3. **Coming back is as good as coming for the first time:** no bare ball longer than at a first visit, no hitch. If coming back can be told ahead (one flies there), its ground is asked for as one sets off.
4. **Letting go costs nothing one feels:** a piece a picture, never while a flight or a fall goes on if it can wait. After five minutes and 24 worlds at most 60 MB over the page that has seen one world; the second round over the same 24 no more than the first.

## The proof
- First of all: see it yourself on newest `main`, 24 worlds one after another, the process from outside and the heap beside it. Only worlds whose sun shines at that hour and whose ball is in the picture count (print the ball's size: an earlier ride measured empty sky). Then take the cause away and measure again.
- A check, red first on today's `main`: after 24 worlds no more than the limit is held, by what the stores say of themselves; the world in the picture is always there; an edited world comes back edited; a world come back to is the same cell for cell as at the first visit at the same moment. Plant one fault for each.
- Pictures: `main` and yours, the same journey over ten worlds, 0 cells apart but for the pictures while ground is being made again; say how many those are.
- Types, lint, `check-structure`, the checks that touch `globe.ts`, `npm run verify`.

## Rules
- Branch `claude/worlds-let-go`, from newest `main`. This is for the page as it is live, so no switch: it lands by itself as soon as it is proved. Small: only what the aim needs.
- `globe.ts` is being changed on other branches too (`worlds-2`, already on `main`; `land-for-all`; `land-without-water-2`): keep your lines together in one place, in a file of its own if that can be.
- No speed claimed from a rented machine but by turns, six pairs. No names, no private paths.
- Last subject: **`WORLDS LET GO READY`**, or STOPPED and why.
