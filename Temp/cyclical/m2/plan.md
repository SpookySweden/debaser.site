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
