# M2 THE RULER AND THE WORDS (SCALE-STRETCH §8, §9, §20 card 2) — plan, 2026-12-12 ~20:40Z

Need (spec): a dotted ruler down one edge, a tick per factor of ten from 120,000 LY to 300 m, band names
(GALAXY, BETWEEN SUNS, SYSTEM, WORLD AND MOONS, WORLD, GROUND), a marker for how wide the view is.
In a galaxy: the place line gains `NEAREST SUN 3,400 LY` and a crowded/quiet line
(`3 BRIGHT SUNS WITHIN 4,000 LY` / `NOTHING WITHIN 14,000 LY`), read from `lonely` (first reader).
Plant: a cluster member's value shown at a loner.

Map (Explore agent, verify each before use):
- Readings: galaxyReadings dive.ts:1419-1450 (scale from scaleOf ~538); structureReadings structure.ts:170-190
  (kind, galaxy-ly, heart-suns, heart-ly, next-ly, sun-au; only while visit exists); cosmos readings sim.ts:1894-1919
  (view-ly = UNIVERSE_LY / cam.z at sim.ts:1907, UNIVERSE_LY 93e9 at 1853).
- Lines: readout.ts galaxyLines (99), whereLine (169-212): scale 1 `KIND · n LY ACROSS · HEART`, scale 2
  `n LY FROM THE HEART · NEXT SUN n LY`, scale 3 `n AU FROM ITS SUN`. lyWords/sunsWords/auWords 149-166.
- Already there, unread: field.ts placeWords (388) / sunsNear (356) -> "N SUNS NEAR" / "ALONE · NEAREST SUN n LY",
  SUNS_NEAR_WITHIN 700 units. Only check-omega-field.cjs:296-300 reads them. Reuse these first.
- Units: LY_PER_UNIT 23 (layout.ts:22); AU_PER_UNIT 0.25 (structure.ts:145). No view width in LY/m inside a galaxy:
  build a `view-m` reading (depthOf dive.ts:549, webZoom road.ts:308, SYSTEM_TO 8 dive.ts:531, ground < 2.4 radii dive.ts:570).
- Which system: galaxy.visit.system (index into galaxy.systems; assumed same order as layout's lonely — CHECK lengths).
  Layout not kept on state; STRUCTURE_OF WeakMap (structure.ts; set dive.ts:577/583) — add lonely there if missing.
- Readout is a React DOM overlay: CyclicalReadout.tsx:81-90 (max-sm:hidden, aria-hidden), useSyncExternalStore(backdropMeters).
  Dotted look to copy: .sandbox-phase border-left dotted var(--color-ink-bar) (globals.css ~372).
- Checks: Temp/check-cyclical-readout.cjs (whereLine strings 174-208); check-cyclical-dive.cjs 2409-2439 (engine);
  check-cyclical-depth.cjs:106 (quiet readings published).

Files: structure.ts and layout.ts are others' (read only) -> carry lonely via my own dive.ts reading if STRUCTURE_OF lacks it,
or ask. readout.ts, CyclicalReadout.tsx, dive.ts mine.

T1 note (STARFIELD 20:44Z): check-omega-scale-retained flies to 3 planets via goTo(galaxy,k,galaxyValues(s,v),0); the first frame turns the facing at once, up to 66 deg (printed KNOWN). If click-go.ts does the same it is a snap at the start of a click flight. T1 removes click flights in OMEGA (turn <= 2.4 deg a frame); check click-go.ts when T1 starts. STARFIELD fix B live 8b3f8aec.

DEEPFIELD (LIVING SKY 20:5xZ): deepfield.ts on main 5befc80b; DO NOT apply the hook-up until LIVING SKY says its cost is under 0.2 ms a picture (now ~0.25). Patch: I:\DEBASER\sessions\handovers\omega-grand-deepfield-hookup.patch (regenerated, calls placeStand).

DEEPFIELD GO (LIVING SKY ~21:05Z): live 5cc312a8, apply I:\DEBASER\sessions\handovers\omega-grand-deepfield-hookup.patch (calls placeStand) + take deepfield.ts off WAITING_WIRING in Temp/check-structure.cjs. Their cost: field 0.11-0.17 ms; whole picture +0.20-0.22 ms at 16-48 (coordinator wanted < 0.2: time my own frame at 48 with/without and say). AFTER card 1 push (drive running; no file edits under a live dev server).
scale-retained red on main: facing turns 99.7 deg in one frame (flight to system 83 frame 26) = the T1 first-frame snap item.

C8 ASKS from STARFIELD (~22:00Z), after card 1, one small push: (1) phase-layer.ts unlit branch: keep `systems` at the galaxy own value (not RANGES.systems.min) + header line 6 + check-omega-phase unlit claim; (2) heart pull scales with heart: keepHearts (hearts.ts, m = heartMass(r)) x heart from phase values at dive.ts:805 and :1000 calls; heart 0 = no pull; hole.r untouched. Plants: unlit systems back to 20; pull at full while heart 0. Send STARFIELD the sha.

QUEUE (coordinator-1211, ~22:30Z): V1 THE DEAL (variety.ts) moved to GRAND BODY. Mine: C8 asks -> deepfield hook-up -> M2 -> T1 -> V4 (G1 help STARFIELD still). GRAND BODY will contact me about the GALAXY-MEANING re-deal seam: agree it with them.

DEEPFIELD (22:45Z): HELD for coordinator word (SERVER bench +0.51 ms at 48, +1.47 at 24; PC off). Patch saved: Temp/cyclical/deepfield-hookup-held.patch (sim.ts + check-structure WAITING_WIRING); git apply it on the word, then checks:changed, verify:clean, push.

M2 DESIGN (22:55Z), two pushes: WORDS first, then THE RULER.
WORDS (push M2a):
- lonely is computed in layout.ts:670-692 (mean of the 3 nearest among core slots; BY_PLACE.lonelyNear 250 -> 0, lonelyFar 1750 -> 1) but NOT kept in Structure (structure.ts:39, not mine). So dive.ts (mine) computes, for the visited system, its 3 nearest among the shown systems (like structure.ts nextSunLy:152, cached per system/shown), and lonely the same way (check BY_PLACE is exported; else copy 250/1750 with a comment naming layout.ts).
- New quiet readings from dive.ts galaxyReadings (dive.ts ~1419-1450): 'lonely' (0..1), 'near3-ly' (3rd nearest LY). 'next-ly' already = nearest (structureReadings).
- readout.ts whereLine scale 2 and 3: "NEXT SUN n LY" becomes "NEAREST SUN n LY" (spec wording), and a crowded/quiet part: lonely <= 1/3 -> "3 SUNS WITHIN <near3> LY"; lonely >= 2/3 -> "NOTHING WITHIN <nearest> LY"; between: nothing. ("BRIGHT" dropped: no per-sun brightness is read; say so in the push line.)
- Checks: Temp/check-cyclical-readout.cjs (whereLine strings 174-208: update NEXT SUN -> NEAREST SUN, add crowded/quiet/middle claims); check-cyclical-dive 2409-2439 (engine readings: at a real loner and a real cluster member, the line). Plant (spec): feed a cluster member's lonely at a loner (e.g. read lonely of systems[0] / of the nearest neighbour) -> red.
RULER (push M2b): dotted strip down one edge of CyclicalReadout.tsx (DOM overlay; copy .sandbox-phase's dotted border), ticks per factor of ten from 120,000 LY to 300 M, band names GALAXY / BETWEEN SUNS / SYSTEM / WORLD AND MOONS / WORLD / GROUND, marker = view width. Needs a 'view-m' reading: cosmos view-ly (sim.ts ~1907) x 9.461e15; in a galaxy: camera distance from depthOf (dive.ts:549) x units (LY_PER_UNIT 23 for galaxy, AU_PER_UNIT 0.25 inside a system: mixed until G0's rulers; say so). Marker clamps above 120,000 LY.

PAUSE (coordinator ~23:05Z): Luke plays League: NO heavy steps on SERVER or PC (builds, checks, verifies, drives, shots, dev servers, benches) until RESUME. Reading and code-writing fine. My M2 check run (Temp/cyclical/m2/plants.sh) was stopped before it ran: rerun it after RESUME.
DEEPFIELD: (b)+(c): LIVING SKY trims first (zoom 24 cost; readWeb spread over frames, no 2.4 ms hitch every 18 s). After RESUME: one quiet re-time on the PC; push if the cost is <= 0.3 ms a picture at every zoom. Hook-up stays unapplied (patch file only: Temp/cyclical/deepfield-hookup-held.patch).
QUEUE add: V4a THE FATED LIST'S THREE NEW KINDS (SCALE-STRETCH §22) is mine after M2/T1 (approved).
M2 WORDS state: quiet.ts (new), dive.ts quietReadings call, readout.ts NEAREST SUN + quietWords (CROWDED_TO 1/3, QUIET_FROM 2/3), check-cyclical-readout claims added (Temp/cyclical/m2/edit-readout-check.cjs). UNRUN. Plant: quiet.ts `const at = systems[k]` -> systems[0] must turn check-cyclical-readout red (in plants.sh). Scale 3 (at a planet) has no NEAREST SUN yet: left as it was.
M2 RULER written (~23:20Z, UNRUN, paused): readout.ts LY_M, RULER, RULER_BANDS/TICKS/NAMES, rulerAt, rulerBand, rulerMark; dive.ts rulerReading ('ruler-ly' = UNIVERSE_LY / depthOf, at every rung; inside a system still the galaxy's units until G0); CyclicalReadout.tsx draws .cyclical-ruler (right edge, z-sky-label, max-sm:hidden) with ticks, family names (the current one full ink) and the marker; globals.css .cyclical-ruler*. Claims: check-cyclical-readout (ends, clamps, 21 ticks, families, the strip drawn/not drawn), check-cyclical-dive (loner vs member read their own lonely; third nearest; ruler-ly from depthOf). Decided: M2a+M2b go as ONE push (both written before any run). AFTER RESUME: tsc on the touched files, plants.sh (readout green, quiet plant red), dive check, a look at the ruler on a mock dev server (ticks/names fit; marker moves on a dive), then the push loop.
T1 NOTE (~23:25Z, read only): SCALE-STRETCH §20 card 6 T1 "Needs: Card 5" = G1 THE STAR GULF (STARFIELD; my part: longer pull-back, readout count-down, websky hand-over). So T1 waits on G1 landing; G1 help is my next real work after M2. T1 design is §18 (click marks with the existing BRACKET, wheel turns <= 2.4 deg/frame then 1.25x nearer a roll, roll-out gives back along Visit.trail, never a flight; depth re-bases at engage, check-omega-rolls must know an engage). Base: cyclical/click-go.ts (MAP INTUITIVE N2, galaxy-level glide; mine to extend).
QUEUE (13th, coordinator): M2 -> homeDotOf fix (STARFIELD: HOME's dot one patch west at HIGH, its C8 part 1 waits on it; send the sha) -> deepfield hook-up (GO from coordinator: LIVING SKY's PC re-time +0.20..0.25 ms; apply once aac19886 trim is on main, push on green) -> T1 (waits on G1) -> V4a -> GL1 WHERE YOU ARE (surroundings.ts, pure, the place line) -> GL2 THE GREAT LIST (great.ts; first count true meetings on the rails over 20 cycles). Design: I:\DEBASER\sessions\thinkers\OMEGA-STRUCTURE\GALAXY-LIFE.md §8. M3 sorts fields from STARFIELD (made on kept planets and on the system, from on swapped systems; optional): sorts.ts is not mine.
GALAXY-LIFE answers (Luke via coordinator, 13th, verbatim as relayed): Q5 expansion: "(a) You see it spread (Recommended)". Q6: "Out and back" (§6.2: widest at minute 36, back to today's size at POINT B). Q1: 8 minutes. Q2: "dynamic". Q3 HOME: "Everything", minutes 36-44. Q4: watch only. Order after current work: GL1 WHERE YOU ARE, GL2 THE GREAT LIST (GL2a brings widthAt), GL6 EXPANSION (reads widthAt).
