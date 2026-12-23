# DRAWING IN FATES 3: Luke's two changes to the black ending (coordinator, 2026-12-23; small, and it has a clock)
Branch: `claude/drawing-in-fates-3`, cut from the newest `claude/drawing-in-fates-2` (4c3cd72f or newer), newest `main` merged in. That lane is still proving its work and hasn't read its feedback; you make the two changes. Read `docs/lanes/drawing-in-fates-2/BRIEF.md` and the last part of its `FEEDBACK.md` on `main`, and its `FILM.md`.

Cycle 456 begins at **00:00 UTC on 24 December**: this should be on `main` some hours before. Look first: if `claude/drawing-in-fates-2` has these two changes itself by now, write that in `REPORT.md`, end with READY, and do nothing twice.

1. **The line** (`cosmology.ts`, `BLACK_LINE`): `POINT B: ONE HORIZON HOLDS EVERYTHING`. Luke: "actually one horizon".
2. **The crunch's lights start earlier.** Luke: "the lights should start earlier at the start". `ENDS.rise` 0.93 in place of 0.968 (55:48; at CYCLE 10 about 48 s of black in place of 71). They stand still where each will start its fall, so they need not wait for the shrink's end. The first ones few and far between, then more and more: about a fifth of them by the middle, all at 0.978. No ring, no doubles, no pattern before its time: look at stills at 56:00, 56:45, 57:30, 58:15. If something shows that shouldn't, take the earliest moment that is clean, not later than 0.95, and say so. From 58:41 on every picture is `main`'s, cell for cell.
3. **Its cost:** the rise now lasts 173 s of a 60-minute cycle: a picture in it may not gather the lights anew each time; keep the gathered list. Leave a line that says how to time 57:30 in WHOLE on a laptop.
4. **Film first:** 420, WHOLE, CYCLE 10, 49:00 to 1:00, BEFORE (fates-2) beside NEW, as `docs/lanes/drawing-in-fates-3/420-cycle10.mp4`; push it as soon as it stands.
5. **Proof:** the checks of fates-2 with their claims and plants fitted to the new rise and line; `verify`; `checks:changed`; one build and start with the switch ON (`node Temp/switch-on.cjs`, on `main`); a fresh clone of the pushed branch, checks run there (`git add -f` for new files under `Temp/`). `DRAWN.on` true, `DRAWN.from` 456.

Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED. Done: the last commit's subject starts with exactly **DRAWING IN FATES 3 READY**.
