STATE: done

# API-LANE rewind: the sandbox rewind (CYCLICAL push 4)

Branch `claude/omega-api-rewind`. New files only: `app/lib/backdrops/cyclical/sandbox-rewind.ts`, `Temp/check-cyclical-rewind.cjs`,
`Temp/cyclical/mutate-rewind.cjs` (types imported from `starfieldplus/`, which is untouched). `Temp/api-lane/measure-rewind.cjs`
is a measuring scratch, not committed.

## The API as built
```ts
import { newRewind, rewindTick, rewindBack } from './sandbox-rewind';
const rw = newRewind(1, 120);          // every (s), most; a bad every -> 1, most >= 1
// each frame:  rewindTick(rw, sb, clockS)        // true when it stored
// [ < ] held:  rewindBack(rw, sb, 1)             // false (nothing changed) on an empty ring or NaN seconds
```
- Snapshot = deep copy of free, off, vel, how, grown, moving, well, touched. Not sparks, flashes, grab, stepper.
- "Seconds back" counts snapshots from the newest (newest = 0 s back, then `every` each), `seconds / every` rounded, held to
  [0, oldest]. After a restore the newer snapshots are dropped, the restored one stays, `sb.grab = null`.
  The sandbox's array objects keep their identity (typed arrays via `.set`, `free`/`moving` refilled in place).
- Spacing: first tick on an empty ring stores at once. A clock that goes backwards, or a rewind just made, makes the next tick only
  anchor the clock (stores nothing); then `every` s after it, it stores. Non-finite clock stores nothing.
- After `rewindBack`, CYCLICAL must resync anything it holds from `sb` (e.g. a grab's body is gone; follow targets by index).

## Check output (heavy-step, gaming PC)
`check-cyclical-rewind: all claims held` (9 claims plus: seconds counting, newer dropped, grab let go, identities kept, frozen
sandbox ticks untouched, NaN/-0/Infinity/denormal bit-exact).

## Plants (`node Temp/cyclical/mutate-rewind.cjs`, heavy-step, gaming PC): unplanted green, all 26 turned red
```
green  unplanted: check-cyclical-rewind: all claims held
red  a shallow copy of free (the bodies are shared): 1: 29 s back restores that snapshot to the bit
red  a shallow copy of free on restore (the ring shares its bodies with the live state): 1: rewinding again to the same snapshot is exact (29)
red  grown is not kept: 1: 29 s back restores that snapshot to the bit
red  how is not kept: 1: 29 s back restores that snapshot to the bit
red  off is not kept: 1: 29 s back restores that snapshot to the bit
red  moving is not restored: 1: 29 s back restores that snapshot to the bit
red  the well is shared, not copied: 3: a stored well is a copy
red  touched is not restored: 1: 29 s back restores that snapshot to the bit
red  the grab is not let go: 1: a rewind lets go of the grab
red  keeps the newest instead of the oldest-first drop: 4: the oldest are the ones dropped
red  the ring grows past most: 4: never more than most (6)
red  the newer snapshots are not dropped after a rewind: 1: the ring holds the restored snapshot and the older ones
red  an off-by-one in seconds (one too far back): 5: with every 2, 2 s back is one snapshot back
red  an off-by-one in seconds (rounds up a snapshot): 5: with every 2, 2 s back is one snapshot back
red  seconds ignore `every`: 5: with every 2, 2 s back is one snapshot back
red  a tick stores before every has passed: 5: at 10 (before 2 s) nothing is stored
red  the spacing is measured from the first snapshot, not the last: Expected values to be strictly equal:
red  time going backwards does not restart the spacing: 7: stored one `every` after the new clock
red  rewindBack on an empty ring clears the grab: 6: the grab is still held
red  an empty ring answers true: 6: false on an empty ring
red  the ring holds a function (not structured-clone safe): Got unwanted exception: 8: the ring survives a structured clone
red  reads the clock itself: 9: no clock read
red  uses Math.random: 9: no Math.random
red  a rewind does not restart the spacing: after a rewind the first tick only anchors
red  the restore replaces the sandbox arrays (identity lost): 1: the sandbox keeps its own array objects
red  a tick mutates its input: Got unwanted exception: a frozen sandbox is fine to tick
mutate-rewind: unplanted green, all 26 plants turned the check red
```
No equivalent mutants dropped. (The first full run had one bug in my own check, a test tick after a rewind that only anchors;
fixed before the runs above.)

## tsc / lint
`npx tsc --noEmit -p .` via heavy-step (gaming PC): exit 0. `npx eslint app/lib/backdrops/cyclical/sandbox-rewind.ts`: exit 0.

## Measures (asserts nothing; SERVER, i5-8500 6 threads, node 24; 1000 free bodies, 320 systems, 200 moving)
- 133,729 bytes per snapshot (v8.serialize); a full ring of 120 = about 16.0 MB.
- 0.096 ms per storing tick; a non-storing tick about 0.01 microseconds; a restore 0.117 ms.

## Not proved
- Not wired into CYCLICAL (by the brief); no drive. Real `free` bodies carry the Free fields as of powers.ts today; copy is by
  spread, so a new field is kept automatically.
- Memory: 16 MB at 1000 bodies for two minutes; CYCLICAL may want `most` or `every` larger if bodies go higher.

## Choices beyond the brief / questions for CYCLICAL
- A rewind restarts the spacing (next tick anchors, stores nothing) so the restored state isn't duplicated at once.
- Seconds are counted in snapshots, not by stored clocks (rewindBack takes no clock). Does CYCLICAL want rewind by wall-clock?
- Negative seconds = 0 back; NaN refused (false, nothing changed).

## Launcher (2026-12-07T04:35:51.736Z)
api-lane: rewind ended: success; claude-sonnet-5-5, 460 s, 22 turns, $0.5499 (CLI $0.5499, watchdog $0.3098) of the $25.00 cap; key source ANTHROPIC_API_KEY; ledger line written (caller API-LANE)
Log: I:\DEBASER\sessions\api-lane\2026-12-07T0428-rewind.log
