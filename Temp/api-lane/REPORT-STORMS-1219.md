# REPORT STORMS-1219 (API-LANE, branch swarm/weather-2)

Final sha: see `git log -1` on swarm/weather-2 (the last commit is "STORMS: drive fixed ... report"); code commit ee9f39e5-ish `ee9f39e` holds the fix.
Merge of origin/main (bfad5bba) done clean (e30fd5a7). Nothing pushed. No database, no .env*.

## The points
1. **Merge** origin/main: clean. `Backdrops.tsx` keeps main's `<Contained>` pieces.
2. **FROZEN pins** (`Temp/check-starfield-storms.cjs`): filled with the prints of origin/main's own compiled code
   (`node Temp/weather/prove.cjs print`, git archive of origin/main, not this branch): `a6a04df20aebfcdf 2d254ba52ca4c809 cdbec17eef9a8feb a263e7835fd4ac7e`.
   Red: with plain STARFIELDPLUS given the storms (`features.omega` -> true in the compiled copy) check-starfield-storms fails 4 of 54
   (clock held, picture differs, 4 storms watched/3 named, name rides) and check-starfield-weather-time fails 2 of 23.
   Green on the working tree: storms 54 passed, weather-time 23 passed.
3. **Names left behind**: `stormMarks` takes an optional memory (`{named}`, kept on OmegaState as `stormsNamed`). Galaxy dropped (storms undefined)
   while names were last sent: one `storms: []` message, then nothing. Step: "names showing, the galaxy dropped: one empty list is sent, then
   nothing" (plus "crash marks sent with the names are kept"). Red on HEAD's storms.ts: 2 of 54 fail (gas and rocky world); green with the fix.
   A fresh sky (new galaxy object) already said once "none" (`told` starts true); that step was there already and still passes.
4. **Crash marks survive**: no code change needed. `marksOmega` returns undefined in the galaxy view only when it has no marks and has already
   sent an empty list (while any mark is in view it sends every step), so `marks: []` never wipes a mark. One-line reason written beside the code
   in storms.ts, and a step proves a crash mark passed as `base` is kept.
5. **StormTags in its own `<Contained>`**: already done (Backdrops.tsx:58).
6. **Early review**: the always-true picture test (`off !== withRings`) was already fixed (it compares pixels now). The review's must 1 and 2 are
   closed by f1211c71 (gate on `features.omega`) and point 5. STILL OPEN, not changed (no new ideas): `clear()` tests only the tag's anchor row,
   so a name can overlap a docked window by a few pixels; the ridden storm's name skips the window test and has pointer-events: auto. Also: a press
   on a storm's ring in OMEGA also opens the planet's EDIT card. Trial merge with claude/starfield-rt2 and true-sizes-on: not done.

## Other checks
- check-cyclical-markgo green; check-starfieldplus-descent green (15702 assertions).
- `npx tsc --noEmit`: on the gaming PC's copy it showed 16 errors, all `Cannot find name 'PageProps'/'LayoutProps'` (Next's generated route types not
  present in that copy); none in app/lib or my files. NOT a clean pass: could not prove clean tsc.
- check-backdrops FAILS to compile here: `app/lib/ops/page-error-line.ts(116) Object.hasOwn` (TS lib target) - comes from main, not these files. Not investigated.
- check-starfieldplus ("DUST LIGHT 100 adds under 1 ms": 39.02 -> 42.44) and check-cyclical-dive ("hand-over frames inside 12 ms", 95th 31 ms) RED
  on timing, alone (`--alone`) too, on a busy machine with a game running. My changes touch only the marks hook, not those paths, but I did not
  baseline HEAD~ so I cannot say they are load and not regression.

## The real-browser drive (Temp/weather/drive-storms.cjs, run through Temp/weather/run.cjs on the gaming PC)
Fixes to the drive itself: it started in an UNLIT, stormless galaxy at 10-minute cycle phase 0.3 and never found a storm; it now runs an hour-long
cycle begun at phase 0.62 (EVENT HORIZON); it dismisses the PRIVACY card; it logs each round. Needs a lit galaxy with a gas giant: roughly one run in
two lands in a galaxy where none is named in 8 rounds (a "BAD ... has a storm named" then is the dot chosen, not the feature).
Seen working in a real browser (runs at 11:04Z etc.): 3 storms named on a followed planet (STORM MIREL / ZIBO / ELRA; ZIBO; RELIN / HAREL / TOSA),
still named from nearer, name clicked -> ridden, twelve seconds on the name still says where you are, no page error.
**FAULT FOUND, NOT FIXED: ESC does not let go on the first press in the real OMEGA key path.** Twice (and a third time with 3 extra ESCs) the
first ESC left `[data-storm-riding]` for 4 s; the second ESC let go. check-starfield-storms covers ESC on `starfieldplusEngine.action` directly
(passes), so the cause lies between the page's ESC and the engine in OMEGA (candidates: omegaEngine.action path before line 1440 of dive.ts, or the
page's ESC handling after `key('backwards')` closed the settings card - I tried a 1.5 s wait before ESC and that run landed in a stormless galaxy, so
it is untested). Question for the coordinator: send this to a builder with the drive as the red test.
Picture: `I:\DEBASER\sessions\handovers\storms.png` (the riding shot, run at 11:04Z, 2400x1290).
Not checked: Luke's own room with the YouTube video docked; STARFIELDPLUS half of the drive (it was dropped from the drive already).

## Commits on swarm/weather-2
e30fd5a7 merge, ee9f39e5 (fix + pins + prove script), then the drive fixes and this report.
