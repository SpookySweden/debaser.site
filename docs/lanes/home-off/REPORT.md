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
