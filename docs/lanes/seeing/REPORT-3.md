# SEEING 3 (GASES, HEAT and the switch): what was proved

The code proved is `6452ff27`; the commit after it adds only this page and the pictures. It holds `main` at `24af8777`.

| What | Result |
|---|---|
| `check-omega-seeing` | 63 claims, 28 deliberate breaks, each caught |
| `checks:changed` (185 of 666), typecheck, lint, build | Green on GitHub's computers (run 51141861427) |
| `drive-seen-in`, `drive-settings-sheet` | Green on Windows (run 51141904380) |
| `same-sky` against `main` | All 1,576 pictures the same in 27 scenes |
| Kept from the fleet | `check-cyclical-dive` (speed limits off), `true-colour`, `omega-rolls`, `starfieldplus-omega` green; `check-floating-player` and `check-starfieldplus-grand` red, and red with the same message on plain `main` |
| Review | Four fresh reads, the last after the final merge; one must-fix in all, mended; none left |

**The settings drive.** It pressed the key 1.2 s after it was on the page. The page listens to it 0.5 to 2 s after here, 1.6 to 5.2 s on GitHub's Windows computers, so the
press was lost; plain `main` failed the same way beside this branch. It now waits till the page listens, and shuts a failed page.

**`same-sky` draws the web once before it goes into a galaxy**, as the page always does. Without that, `main` gives the galaxies about you no colour at all.

**Known, small, left:** the galaxies about you take a layer's colours when you first look through it. Stay a quarter of an hour in one galaxy and then switch, and
the new layer has them that much older than the one you came in with. Their places never change.

**Not proved:** speed on Luke's laptop; the page as it is live.
