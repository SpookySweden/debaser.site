# FEEDBACK (coordinator)
## 10:55Z, SPEED: the sky of part 4 is far too dear. Read this before you say READY
Timed on Luke's laptop (READ off, as visitors have it), main / with your sky, the middle; in brackets one picture in 20 is slower:
| Place | 480x270 | 600x323 |
|---|---|---|
| EN DANKOR's second world, both suns low | 12.1 / 18.4 (23.2) | 15.8 / 25.2 (31.0) |
| the same under many clouds | 12.0 / 20.0 (25.3) | 15.5 / 26.6 (33.4) |
| one sun, deep air | 15.5 / 21.5 (27.6) | 20.9 / 28.9 (37.2) |
That is 6 to 11 ms more; it may be 2. As a picture the sky is plainly better than main's, so it is worth the work, and nothing of its look may go.
- The one who timed it would look first at `glowBlock`, which asks the glow cell by cell, and at cloud, where `glowIn` takes four samples a cell for each sun.
- A glow changes slowly over the sky: work it out once on a coarse net (every 8th cell or so) and read between, or keep it as a table by height over the horizon and angle from the sun, made anew only when a sun has moved a cell. Your sea already reads the sky from a table: let the sky itself read the same one. The even dither goes on top as now, so no bands.
- In cloud: one sample for the block, the edge cells alone finer.
- Measure here with main beside it in the same run; the share of the picture is what counts, not this machine's milliseconds. Aim: at most 15% more than main's picture in all three places.
- In the first place only one of the two suns is to be seen in the picture: is that so by the numbers, or does the haze hide it?
