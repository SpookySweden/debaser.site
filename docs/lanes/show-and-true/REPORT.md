# SHOW AND TRUE: report

Branch `claude/show-and-true`. Not on `main`, so nothing shows on the site yet. Pictures are in this folder.

## What you will see
- **SHOW.** `[ SHOW ]` in OMEGA's corner, or the **S** key. Windows, bars and dock go out of sight; the act's name and line stand very large along the top (96px on a 1920 screen); the corner is about three times its size. The key again, S or **ESC** brings everything back where it was, a window still open.
- **SKY … K** in the corner. About 10 billion at one second, 2.4 million at a year, 2,900 at 380,000 years, 84 at the first suns, 2.7 today.
- **NOT TO SCALE** beside the width until the first suns.
- **`[ WHAT IS REAL ]`** opens a card: COMPUTED, CHOSEN, DRAWN, and your line at the foot.

## Choices I made (nobody to ask)
- **73,000, not 74,000** at 1,000 years: that is what the formula gives, said to two figures.
- **The sky after THE TURN.** This universe draws in again, so from the turn the temperature follows the width: 0.75 K at the turn up to 2.3 K. That is the engine's story, not a measurement; the code says so.
- **The first second.** `main` gained the hot soup (switched off) while I worked, and its clock starts at a millionth of a second. SKY follows it: 6.4 trillion K then (under that, `SKY OVER …`), 1.6 trillion at 20 millionths, and the card lists the soup's ages when the soup is on. Checked with the soup both off and on. Where the corner gives no age it reads `SKY —`.
- **There is no "KEYS sheet"** that I could find, so S is said on the SHOW key itself (its tip and EXPLAIN). A line in the settings made a sentence too long for its strip, so I took it out.
- **"Dropped holes"**: in SHOW the holes you dropped are not drawn (they are still there), and no new one can be dropped. **"Life's marks"**: I took this as the MAN-MADE lights and satellites, which are off in SHOW. If you meant something else, say what.
- SHOW hides the ruler down the right edge too, as SANDBOX does.
- The card's words are a little longer than your brief's, to be exact: the shared clock is shared by people on the same cycle length, and the temperature follows the width after the turn.
- Nothing needed a sentence about why the universe is as it is, so none was left out.

## What was checked, on this machine
- `npm run verify` passes. `capture` then `audit` ran; the audit's notes are LOW ones.
- New checks, each with planted faults seen red: `Temp/check-show-view.cjs`, `check-sky-temperature.cjs`, `check-what-is-real.cjs`.
- Browser drive on the built site, `scripts/drive-show-view.cjs`: on, off, ESC, a window before and after, focus back on the key, motion off, 1920 x 1080 dark and 1280 x 720 light, the card, ESC over THE BLOCK.
- The sky's own picture against `main`: 1,604 frames, all the same.
- The changed checks (201), in four lanes side by side; reds fixed and rerun. Two are still red **and are just as red on untouched `main`**: `check-floating-player`, `check-starfieldplus-descent`. `check-cyclical-cast` is red on `main` too. Three went red only while four lanes ran at once and pass alone (`cyclical-dive`, `cyclical-prefetch`, `starfieldplus-grand`). `check-build-trace` was not judged in the lanes (no build in those copies).
- A reviewer who had not seen my reasoning found two real gaps (ESC reaching hidden cards under SHOW; a hole droppable inside a galaxy) and two loose sentences on the card. All mended.

- Newest `main` (to 347ba053) merged into the branch; one clash, in a check file, joined.
- From a fresh clone of the pushed branch: 76 checks (the new ones, and every check that reads the stylesheet, the sizes, the cosmology or the corner), all pass.

## Not checked
- The whole suite was not run (`checks:changed` says one is due: this machine never had one).
- Nobody has stood four metres from a screen; the sizes and the 21 to 1 contrast are measured.
- ESC under SHOW with SANDBOX or a body's EDIT card open is mended in the code but not driven (THE BLOCK is).
- The live site: nothing to read until it is on `main`.
- There is no on/off switch in this work, so the build you get is the build that was driven. The soup-on state was checked in the checks, not built and driven.
