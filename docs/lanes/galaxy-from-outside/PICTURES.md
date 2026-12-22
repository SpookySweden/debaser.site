# The galaxy from outside: what the bright patch was

**In OMEGA as you fly it nothing was wrong, and nothing you would notice changes.** From outside, a galaxy's neighbours are the web's own galaxies. Measured on the code before the
merge (38dea37b), at the merge (bec9d547) and today: a spiral, a giant and a dwarf, at three moments of the hour and three distances. The sky beside them was the
same to the eye (two of the 27 views moved, by a hair). Pictures `6-omega-*.png`.

**The bright patch** (`1` to `3`, in yellow) is one of the nine PAINTED far galaxies, which stand in where the web has none: in OMEGA only in a saved scene opened on
a fresh page (`5-omega-saved-scene.png`), and for a moment as you climb out of a galaxy to the web. (`same-sky.cjs` against `main`: 26 of 27 scenes the same cell for
cell; in `follow` one picture of 114 differs, by 2 cells, dimmer: that moment.)

**What brought it:** the parent "OMEGA opens in NATURAL" (48758d45) by itself; the long red glow (ca035918) alone is green.
1. OMEGA switches NATURAL on in `cyclical/dive.ts`. The check's kit draws without going through there, so from that merge it drew WHITE, a look nobody ever sees.
2. Drawn properly, NATURAL's inks for the painted ones are paler than the free colours', so in a saved scene they did come out louder.

| Claim | Before the merge | What the check drew | NATURAL, drawn properly | Mended | A fault to the eye? |
|---|---|---|---|---|---|
| 1. giant: the brightest patch is its heart | heart | its jet, by 0.1% | heart | heart | No: only in WHITE (`4-giant-815.png`) |
| 2. brightest thing at its far end (4.5 times asked): spiral 4711 / 12 | 6.91 / 5.88 | 4.05 / 3.61 | 4.76 / 3.90 | 6.71 / 5.57 | Hardly: the galaxy is plainly the brightest in every picture |
| 3. no sun lit (1.5 times asked): spiral 4711 / 12 | 1.76 / 1.58 | 0.93 / 0.85 | 1.26 / 1.14 | 1.78 / 1.62 | A small one: the painted galaxy draws the eye as much as the dim gas |

In a saved scene in OMEGA itself, a spiral against the worst painted one: 5.26 before, 4.00 today, 5.26 mended.

**The mend** (`starfieldplus/galaxy.ts`, one line and its number): seen from outside a galaxy, a painted one's haze goes down to 0.6 of its ink, the light the web's
own have there. It holds in every COLOURS and way of seeing. No galaxy was made brighter. STARFIELDPLUS by itself is untouched.

**The check:** no number loosened. The kit now switches the look on as OMEGA does, and a claim says so; claims 1, 2 and 3 are held in NATURAL and in the free colours.
A far galaxy twice as bright beside it, and the haze at full ink, both turn it red. Its planted bugs had gone stale (22 found no line or bit nothing, many since
`sim.ts` was split): re-aimed at today's code. Two were taken out because what they broke is gone: "no embers" and "the band there too long".

**For the night sky's lane, not touched here:** `draw-behind.ts` `farDrawn` keeps its objects from picture to picture, so close to a star a painted galaxy could wear
the ink of a web galaxy drawn before it (found by reading, not seen).
