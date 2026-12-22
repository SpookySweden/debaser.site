# HOME off: what was proved, and what wasn't (22 December 2026)

**What a visitor sees on opening OMEGA:** the whole web of galaxies, edge to edge, at the shared hour (`2-the-whole-web.png`). The corner
says `CLICK A GALAXY TO FLY TO IT · CLICK IT AGAIN TO GO IN`; in SANDBOX and with motion off, `ROLL THE WHEEL OVER A GALAXY TO GO IN`.
ESC goes back to the whole web.

**Found on the way, live on `main` until this lands:** the second click seldom went in. In a trial on 24 galaxies it never did; now
24 of 24. And a scene saved on the whole web came back zoomed in; now it comes back as saved.

**Proved:** typecheck, lint, tokens, build; the 153 checks this can affect; HOME's own checks and drives (`home`, `home-keys`)
with the switch on; `check-omega-home-off` (31 claims, each red with the switch on), `check-omega-click-in`,
`drive-omega-home-off` in a real browser, on Linux and Windows. No file of STARFIELDPLUS's changed. A fresh review: its one must-fix is fixed.

**Red, and red the same way on plain `main`:** `check-starfieldplus-portrait` (the giant's brightest patch); `check-cyclical`'s time
limit; the drives `omega-journey`, `omega-drift`, `crash-marks` (they never reach HOME). `check-cyclical-dive` ran with
`CYCLICAL_SPEED=off`.

**Not proved:** the drives `omega-fated` and `omega-spike` were set to HOME on but not run. `omega-realtime` did not start on this branch
(the test server never answered); its three speeds are covered in an ordinary galaxy by `drive-omega-home-off`. Speed on a real machine:
not judged here. The live site: not looked at, nothing is merged.

**Test limits changed:** `check-omega-drift` lets the sun slide 4 cells, not 2 (life's new dates; `BACK.md`, 2).
