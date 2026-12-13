STATE: working

# API-GREAT-FIND (GL2b) - draft, nothing run yet

Written: `app/lib/backdrops/cyclical/great.ts`, `Temp/check-cyclical-great.cjs`, `Temp/cyclical/mutate-great.cjs` (24 plants).
NOT yet run: the heavy-step queue was 10+ steps deep (SERVER/PC busy); every step of mine is queued there. GOLDEN in the check has
only A (414, 415, 145 from the sheet); B/C/flyby/unfit/major/place come from `node Temp/check-cyclical-great.cjs --reference`
(runs count.cjs's own countCycle at reach 1 on the real modules and compares).

API: `meetingsOf(cycle, reach = GREAT.reach)`, `findMeetings` (with flybys/unfit counts), `keptOf(meetings, 'all'|'early'|n)`, `GREAT`.
Default keep policy left at 'all' (design question to Luke open).
