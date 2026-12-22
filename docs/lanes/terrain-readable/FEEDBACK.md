# FEEDBACK for TERRAIN READABLE (coordinator, 2026-12-22 20:50Z), after 14559f84

The films are good: the ground reads at a glance and stays put. Luke has them; nothing goes to `main` before his yes. Two things before then.

# 1. What it costs on Luke's laptop
Timed there, alone, two passes in opposite orders. The ground alone, moving, the middle picture in ms, `READ.on` off to on:

| view | DOT SIZE 5 | DOT SIZE 4 |
|---|---|---|
| temperate, many clouds, 1.012 radii | 9.2 -> 10.1 | 10.7 -> 11.3 |
| ice, 1.005 | 8.2 -> 9.8 | 9.7 -> 10.7 |
| temperate, 1.5 | 6.5 -> 8.6 | 5.9 -> **9.2** |
| temperate, 2.2 | 4.4 -> 6.2 | 4.6 -> **7.5** |

The slow pictures (one in twenty) low down are no worse than before; higher up 8 to 10 became 10 to 11.
- **From 1.5 to 2.2 radii it nearly doubles.** Find out what the time goes to there (one part off at a time: the edge worked out for every square, the shadows on land and sea, the clumps, the clouds' samples), and bring it down to at most 1 ms over what it was. From that high a square covers much ground: which of these can't be told apart by eye there?
- Low down it takes 0.6 to 1.6 ms of very little room. Win back what you can without giving up the look; the aim is 0.5. If something has to go, the clouds' shadows low down go last, not first: Luke asked for good shadows.
- Every change of the picture is looked at in motion, and the flicker table is measured again. Nothing that was mended comes back.

# 2. The rest of ADDENDUM point 4
Clouds go on drifting when time is stopped, because their drift runs on the screen's clock. STORMS (`claude/storms-land`) holds `draw-bodies.ts` and is about to land. If it is on `main` when you get here: hand the ground the world's own time beside `clock: state.clock`, use it for `const drift = v.clock * 0.004` in `globe.ts`, and claim it (paused, no cloud and no shadow moves; run back, they go back). Mind `claude/one-world-clock`, which gives that time a sign and the same start for everybody. If STORMS isn't there yet, leave it and say so.

Merge the newest `main` first. The last commit's subject says TERRAIN READABLE 2 READY. Your last message: the table above again as you measure it on your own machine, old against new; what you gave up and what you didn't; whether point 2 is in.
