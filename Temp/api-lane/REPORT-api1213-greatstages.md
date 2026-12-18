STATE: done

# api1213-greatstages: GL2b, how a meeting plays (`app/lib/backdrops/cyclical/great-stages.ts`)

Branch `claude/api1213-greatstages` (from claude/cyclical-omega fc7778d7). Not pushed, nothing merged.

## API and the call site I propose
```ts
import { stageAt, type Meeting } from './great-stages';   // Meeting = {i,j,start,end,major,larger?} is MY minimal type; great.ts may replace it
// per frame, per kept meeting m, with the rails' places at f:
const sep = { x: pj.x - pi.x, y: pj.y - pi.y };          // heart i's rail place to heart j's, now
const s = stageAt(m, f, sep);                            // s.stage: 'APPROACH'|'FIRST PASS'|'TAILS'|'SECOND PASS'|'ONE GALAXY'|null (before start)
const heartI = { x: pi.x + s.offI.x, y: pi.y + s.offI.y };
const heartJ = { x: pj.x + s.offJ.x, y: pj.y + s.offJ.y };  // equal to heartI once s.stage==='ONE GALAXY' and s.u===1
```
Also exported: `stageLengths(m)`, `formLength(m)`, `isShortForm(m)`, `LARGER_SHARE`. Also returned: `u` (0..1 in stage), `progress` (0..1 in form), `closed` (0 on rails, 1 one point, >1 swung past).
Offsets are vectors in the units of `sep` (the gap now); the caller passes the gap at `f`. `larger: 0|1` says which heart is the bigger galaxy (a minor merger only; default 0 = i).

## Choices beyond the head (please confirm)
- Form chosen by `start >= WIDTH.turn` (0.6), as count.cjs's `fits`. Lengths in a 60-min cycle: 8-min = APPROACH 1:40, FIRST PASS 0:40, TAILS 1:40 (doc's APART), SECOND PASS 0:30, ONE GALAXY 3:30 (doc's coalescence + hearts meet + settling). 4-min (my split; the doc gives only names) = APPROACH 1:00, FIRST PASS 0:30, ONE GALAXY 2:30, no TAILS/SECOND PASS.
- Minor mergers keep the 8/4-minute times and stage list (doc says half as long, no second pass; the count's `fits` only knows 8 or 4). Code wins: say if you want a minor-specific form.
- "Within 0.2 of its rail" is in fractions of the current gap `sep`, not patch widths (larger moves 10% of the gap in a minor, 50% in a major; peak 0.105 because the hearts swing 5% past).
- `end` is unused: the form runs from `start`; after it, ONE GALAXY stays one point for as long as the caller asks. Before `start`: stage null, zero offsets.
- Imports `WIDTH` from `./cosmology` only (for the turn). No other imports.

## Proof (word for word)
Typecheck (`npx tsc --noEmit -p .` through heavy-step): no output for great-stages (grep found nothing). `eslint great-stages.ts`: no output. 
```
check-cyclical-great-stages: ok (32 meetings, 3 gaps)
green  unplanted: check-cyclical-great-stages: ok (32 meetings, 3 gaps)
red  the 8-minute form used after 0.6: form length at start 0.6: 0.13333333333333333
red  a jump at a stage edge (each stage starts from 0): jump of offI across the edge at 0.1277777777777778 (start 0.1): ...
red  offsets not zero at the start: jump of offI on the walk (start 0.1, step 501)
red  two points at the end: two points at the end (start 0.1, f 0.23333333333333334): gap 0.9,0 of 1,0
red  stages out of order (TAILS and SECOND PASS swapped): stage names at start 0.1
red  the larger heart dragged in a minor merger: minor merger: larger heart 0.5249... of the gap off its rail (start 0.1, larger 0)
red  lengths not summing to the form: lengths sum to the form at start 0.1: 0.13061224489795917
red  own: `larger` ignored (heart j never the larger): minor merger: larger heart 0.9449... (start 0.1, larger 1)
red  own: a NaN gap goes through: NaN at f 0 (start 0.1, sep {"x":null,"y":1})
red  own: the 4-minute form keeps TAILS: stage names at start 0.6
mutate-great-stages: unplanted green, all 10 plants turned the check red
```
(The unplanted check ran green as part of the mutate run through heavy-step's light lane; the typecheck was a heavy-step call.)

## Plants
10, all red (the 7 named in the head + 3 of my own: `larger` ignored, NaN gap, TAILS kept in the 4-minute form). Weak spot: "offsets not zero at the start" goes red via the fine-walk jump check (the start frame itself returns zeros by the `f <= start` branch), not via the zero-at-start assertion; the assertion exists for a future version that drops that branch. An equivalent mutant (remove the clamp of progress; ONE GALAXY is reached anyway) was dropped.

## Not proved
- No wiring/rendering: the geometry is shown only by numbers (stage names in order, continuity, endpoints), not that it looks right; the key frame values (0.55, 1.05, 0.6, 1.04 closed at stage ends) are my judgement of "touch, swing past, fall back, again, merge".
- Continuity is sampled (60,000 steps per meeting, a 2% of gap bound, plus ±1e-10 at every edge), not proved analytically; the profile is smoothstep between keys, so slopes are zero at each edge.
- Rail positions are not read: `sep` is the caller's.

Commits: GL2b great-stages.ts + check + plants (first), this report (second). Files: great-stages.ts, Temp/check-cyclical-great-stages.cjs, Temp/cyclical/mutate-great-stages.cjs, this report.
Question for the owning lane: should a minor merger be its own shorter form (doc 4.2: half as long, no second pass)? And is `sep` per frame easy to give you?
