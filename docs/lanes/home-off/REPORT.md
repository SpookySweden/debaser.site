# HOME off: what was proved, and what wasn't (22 December 2026)

**What a visitor sees on opening OMEGA:** the whole web of galaxies, edge to edge, at the shared hour (`2-the-whole-web.png`). The corner
says `CLICK A GALAXY TO FLY TO IT · CLICK IT AGAIN TO GO IN`; in SANDBOX and with motion off, `ROLL THE WHEEL OVER A GALAXY TO GO IN`.
ESC goes back to the whole web.

**Found on the way, live on `main` until this lands:** the second click seldom went in. In a trial on 24 galaxies it never did; now
24 of 24. And a scene saved on the whole web came back zoomed in; now it comes back as saved.

**Proved, on the code merged with RED GLOW and WHOLE:** typecheck, lint, tokens, build; the 153 checks this can affect, but for the one
below; `check-omega-home-off` (30 claims, each red with the switch on) and `check-omega-click-in`; in a real browser
`drive-omega-home-off`, `omega-survey` and, with the switch on, `omega-home` and `omega-realtime`. `check-cyclical-dive` ran with
`CYCLICAL_SPEED=off`. A fresh review found one must-fix, now fixed; the few lines after it (the merges, the test changes) were not
reviewed again. No file of STARFIELDPLUS's was changed by this work.

**Red, the same way on plain `main`:** `check-starfieldplus-portrait`; the drives `omega-journey`, `omega-drift`, `omega-spike`,
`omega-fated`, `crash-marks`. So nothing there is proved with the switch on. `check-cyclical`'s time limit is red on this machine,
on `main` too; it passed on GitHub.

**Red here, asleep:** one claim of `omega-home-keys` with the switch on. RED GLOW lets HOME go dark and the ENTROPY key doesn't know
it (`BACK.md`, 3).

**Not proved:** speed on Luke's own machines. The live site: nothing is merged.

**Tests changed:** `check-omega-drift` lets the sun slide 4 cells, not 2; `check-cyclical-home-show` asks at life's new dates, in an
hour when HOME is lit; WHOLE's drive rolls in 13 notches, not 8, to reach the same depth.

# The second session: the edge line (FEEDBACK.md, 22 December 2026)

**What a visitor sees:** rolled in on an empty part of the web, a dotted line stands at the edge of the sky and points to the nearest lit
galaxy, with its name and distance beside it in big letters: `DWARF GALAXY` / `3.1 BILLION LY` (`9-rolled-in-on-a-void.png`). Follow
it with the arrow keys; when a lit galaxy comes on the screen it goes (`10-a-lit-galaxy-in-view.png`). Before minute 15,
when nothing is lit yet, it says `NEAREST THREAD`. How it behaves, and what to decide when HOME comes back: `BACK.md`.

Galaxies have no names of their own, so the name is the kind, as the hover says it: DWARF, SPIRAL or GIANT GALAXY.

**Proved.** `check-omega-light-way`, 343 claims, seen red before the line was written. Rolled in with the wheel on a void at six moments of
the hour, and slid about in it, the line is within 5 degrees of the nearest lit galaxy; it is named every time it stands, at 1024x768,
1280x720, 1440x900 and 1920x1080. Broken twelve ways on
purpose, it is red each time.
In a real browser (`drive-omega-light-way`; here, in SANDBOX, and before any galaxy is lit; an earlier commit of it on Windows too):
followed with the arrow keys, the words said 2.7 billion light-years, a lit galaxy came at 2.5, 0.4 degrees from the way the line first
pointed. The words were under nothing of the page's.

**The fresh review found one must-fix**, now fixed: in windows smaller than 1920 wide the words were often left out. Three smaller things
it found were fixed too (an open window now hides what is under it; bigger letters in narrow windows; the words change sides less).
The fixes themselves were not reviewed again.

**The whole proof** ran once, on 47cb3b43: typecheck, lint, tokens, build, `drive-omega-home-off` and `drive-omega-survey` pass, and 152 of
the 161 checks this can affect. The nine that were red:
- red the same way on plain `main` that hour: `check-cyclical-chart-words`, `check-floating-player`, `check-starfieldplus-descent`,
  `-grand`, `-portrait`, and `check-cyclical`'s time limit on this machine;
- `check-cyclical-prefetch`: green when run alone;
- `check-cyclical-home-show`, `check-omega-rolls`: mended on `main` since, and green here now.

After that the newest `main` was merged (41f7973b), which already held this work. On it these were run again, and pass: six OMEGA map
checks, `-chart-words`, `-prefetch`, `check-omega-rolls`, the light-way drive, the build and the typecheck. The other five reds of `main`'s were not run again.

**Tests changed:** `drive-omega-home-off` reads ONE STORY's new corner line, which counts the screen's shape: a 16:9 screen shows 89% of the
web's width when it opens on the whole web, as it always did.

**Not proved, or left:** speed on Luke's own machines (here at most 2.3 ms of a frame, mostly 0.1 to 0.3). A lit galaxy under the
ruler's strip on the right counts as on the screen, though it may be partly covered. The one-second hint from the pointer (`dive.ts`)
still points to the nearest galaxy, lit or not, so for that second it can point another way than the line. The live site: not looked at.
