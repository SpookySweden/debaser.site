# THE LAWS, in every state: the table

Written by `node Temp/check-omega-laws.cjs --table` (never by hand). The sky's code: `b7338fdb 2026-12-22 20:13` UTC.
762 cells: **532 hold, 230 are red**.

A cell is a moment of the hour, the galaxy you are in (or the web), and how near you are. The number is what a person would notice there. **Bold is red**, over its limit.

| Law | The number | At most | Why there |
|---|---|---|---|
| TOO NEAR | the longest far galaxy at a star or nearer, in cells (a cell is 4 of Luke's pixels); beside it, how many are over four | 6 cells | the coordinator, 2026-12-22 (8 before) |
| TOO MANY | at a star or nearer, the far galaxies longer than one cell in the whole sky, all round you (one more is let by while a galaxy meets yours) | 4 galaxies | the coordinator, 2026-12-22 |
| BEFORE ITS TIME | cells of lit suns in a galaxy with none lit yet; far galaxies in a sky when the map has none lit; suns, worlds and galaxies there when every galaxy is gone | 0 cells or things | none is none |
| ONE MOMENT | how many things disagree: the corner's cycle, act and age, the hour the sky is handed, the galaxy's stage and age, and whether the map still has it | 0 disagreements | one screen, one moment |
| STILL MEANS STILL | SANDBOX at 1 HOUR/S, PAUSED, hands off, TWINKLE, DUST, MOMENTS and DRIFT at 0: the share of the cells that differ four seconds later | 0.5 % of the cells | half a cell in a hundred: a far sun going out |
| STEADY | the ground dragged slowly: the share of its cells that change colour though the same ground is under them (TERRAIN READABLE's meter) | 5 % of the ground | the meter's own zero is 1.3 |
| NO JUMP | rolling in and out by the wheel: how much farther a thing goes in one picture than in any of the seven before and after | 15 cells | the start of a turn away from a world is up to 12 (it has no easing in); what LOOK AT IT saw is 20 and more |
| NO CUT | down to a world's ground by the wheel and up again: how much more of the picture changes at once than in any of the seven pictures before and after | 40 % of the cells | the boiling ground (STEADY's) reaches 31 today; the cut LOOK AT IT saw was 45 |
| THE END | stayed on in a galaxy from 0.80 of the hour and touching nothing: from 0.85, the most cells its own engine draws; at 0.93 and at 0.002 of the next cycle, the web camera's zoom, less 1 | 0 over | the end is seen whole, from outside |
| REPLAY | SANDBOX's strip dragged back from 0.30 of the hour past its own left end: moments that show the cycle before | 0 moments | time run back never leaves this universe |
| THE BARS OF THEN | the same drag back: moments whose F bar isn't marked as belonging to that moment | 0 moments | a bar says which moment it is of |
| NEVER DARKER | cells under half the light of the default theme's page, in no hole and no body (not asked down on a world, whose night is dark by right, nor from 0.978 of the hour, when all is one horizon) | 5 cells | what the never-darker mend leaves: a stray cell |

## What is red, and who holds it

| Law | Cells red | The worst | Where it is worst, and what is there | Who holds it |
|---|---|---|---|---|
| TOO MANY | 44 | 760 galaxies | `0.72/unlit/star/many` | the night sky's lane: every far galaxy is drawn at least three cells long (`nightsky.ts`, the floor of 1.5) |
| BEFORE ITS TIME | 36 | 375 cells or things | `0.05/unlit/gulf/before`: 226 cells of lit suns in a galaxy with none, 149 far galaxies, and the map has none lit | claude/inside-at-the-end: shooting stars, flares and far suns in a galaxy with none lit (its part 5) |
| BEFORE ITS TIME | 17 | 22 cells or things | `0.88/taken/star/before`: 22 suns and worlds of a universe that is over | claude/inside-at-the-end: you are still at its suns and worlds when every galaxy is gone (its part 1) |
| ONE MOMENT | 30 | 3 disagreements | `next/taken/end/moment`: the web behind it is cycle 2552's; the sky is handed an hour past the end; you are inside a galaxy the map says is gone | claude/inside-at-the-end: nobody is inside a galaxy the map says is gone (its part 1) |
| STILL MEANS STILL | 42 | 25.532 % of the cells | `0.72/fading/air/still` | claude/terrain-readable and claude/storms-land: the clouds' own drift goes on when paused (it goes by the sky's clock, not the world's) |
| STILL MEANS STILL | 13 | 43.765 % of the cells | `0.45/burning/gulf/still` | nobody yet: the gas round the great hole goes on when paused |
| STILL MEANS STILL | 6 | 2.654 % of the cells | `0.3/fading/star/still` | nobody yet: the gas of the sky goes on when paused |
| STEADY | 28 | 82.06 % of the ground | `0.3/fading/ground/steady` | claude/terrain-readable: the pattern that picks the ground stands on the screen, not on the ground |
| NO JUMP | 10 | 372.7 cells | `0.3/burning/in/jump`: thrown back against the wheel, GALAXY to GALAXY, picture 55 of 239, the view 0.266 times (a giant, dot 12244) | nobody yet: LOOK AT IT's number 5: rolled in past the great hole, the view plunges and is thrown back out |
| THE END | 3 | 7013 over | `stay/taken/0.85/end`: in 145 of 145 pictures you are still inside | claude/inside-at-the-end: out before the end, and the end seen whole (its part 1) |
| THE BARS OF THEN | 1 | 25 moments | `replay/web/back/marked`: of 25 | ONE WORLD CLOCK: the F bar is to be marked as belonging to the moment shown |

A lane runs its own with `node Temp/check-omega-laws.cjs --lane <its name>`, any one cell with `--only 0.88/taken/star`.

## Every cell

### 0.002 of the hour (minute 0), on the web

| | ONE MOMENT | STILL MEANS STILL | NEVER DARKER |
|---|---|---|---|
| the web | 0 | 0 | 0 |
| deep in the web | 0 | 0 | 0 |

### 0.002 of the hour (minute 0), in an unlit galaxy
A spiral, dot 9401: lit at 0.304, taken at 0.636.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | **14** | 0 | 0.008 |  | 2 |
| the gulf |  |  | **370** | 0 | 0.036 |  | 0 |
| a star | 0 (0 over 4) | 0 | **62** | 0 | 0 |  | 0 |
| a world | 0 (0 over 4) | 0 | **23** | 0 | 0 |  | 0 |
| its air | 0 (0 over 4) | 0 | **22** | 0 | 0 | 0 |  |
| its ground | 0 (0 over 4) | 0 | **18** | 0 | 0 | 0 |  |

### 0.002 of the hour (minute 0), in an unlit galaxy: the ways in and out
A spiral, dot 9401: lit at 0.304, taken at 0.636.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | **67.1** | 0 |
| the way out | 11.8 | 0 |

### 0.05 of the hour (minute 3), on the web

| | ONE MOMENT | STILL MEANS STILL | NEVER DARKER |
|---|---|---|---|
| the web | 0 | 0 | 0 |
| deep in the web | 0 | 0 | 0 |

### 0.05 of the hour (minute 3), in an unlit galaxy
A spiral, dot 9401: lit at 0.304, taken at 0.636.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | **15** | 0 | 0.01 |  | 1 |
| the gulf |  |  | **375** | 0 | 0.04 |  | 0 |
| a star | 0 (0 over 4) | 0 | **62** | 0 | 0 |  | 0 |
| a world | 0 (0 over 4) | 0 | **23** | 0 | 0 |  | 0 |
| its air | 0 (0 over 4) | 0 | **22** | 0 | 0 | 0 |  |
| its ground | 0 (0 over 4) | 0 | **18** | 0 | 0 | 0 |  |

### 0.05 of the hour (minute 3), in an unlit galaxy: the ways in and out
A spiral, dot 9401: lit at 0.304, taken at 0.636.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | **42.1** | 0 |
| the way out | 12.3 | 0 |

### 0.15 of the hour (minute 9), on the web

| | ONE MOMENT | STILL MEANS STILL | NEVER DARKER |
|---|---|---|---|
| the web | 0 | 0 | 0 |
| deep in the web | 0 | 0 | 0 |

### 0.15 of the hour (minute 9), in an unlit galaxy
A spiral, dot 9204: lit at 0.33, taken at 0.826.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | **15** | 0 | 0.002 |  | 0 |
| the gulf |  |  | **304** | 0 | 0.022 |  | 0 |
| a star | 0 (0 over 4) | 0 | **59** | 0 | 0 |  | 0 |
| a world | 0 (0 over 4) | 0 | **17** | 0 | 0 |  | 0 |
| its air | 0 (0 over 4) | 0 | **137** | 0 | 0 | 0 |  |
| its ground | 0 (0 over 4) | 0 | **23** | 0 | 0 | 0 |  |

### 0.15 of the hour (minute 9), in an unlit galaxy: the ways in and out
A spiral, dot 9204: lit at 0.33, taken at 0.826.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | **51.3** | 0 |
| the way out | 9 | 0.1 |

### 0.3 of the hour (minute 18), on the web

| | ONE MOMENT | STILL MEANS STILL | NEVER DARKER |
|---|---|---|---|
| the web | 0 | 0 | 0 |
| deep in the web | 0 | 0 | 0 |

### 0.3 of the hour (minute 18), in an unlit galaxy
A spiral, dot 11111: lit at 0.738, taken at 0.629.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | **15** | 0 | 0.031 |  | 2 |
| the gulf |  |  | **197** | 0 | **14.517** |  | 0 |
| a star | 3.7 (0 over 4) | **31** | **58** | 0 | 0.295 |  | 0 |
| a world | 3.7 (0 over 4) | **31** | **32** | 0 | **0.708** |  | 0 |
| its air | 3.7 (0 over 4) | **31** | **79** | 0 | 0.2 | 0 |  |
| its ground | 3.7 (0 over 4) | **31** | **41** | 0 | 0.285 | 0 |  |

### 0.3 of the hour (minute 18), in an unlit galaxy: the ways in and out
A spiral, dot 11111: lit at 0.738, taken at 0.629.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | **207.5** | 0.2 |
| the way out | 8 | 0.1 |

### 0.3 of the hour (minute 18), in a young galaxy
A spiral, dot 9017: lit at 0.269, taken at 0.749.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | 0 | 0 |  | 0 |
| the gulf |  |  | 0 | 0 | **37.014** |  | 0 |
| a star | 4 (0 over 4) | **35** | 0 | 0 | **1.15** |  | 0 |
| a world | 4 (0 over 4) | **35** | 0 | 0 | **4.154** |  | 0 |
| its air | 4 (0 over 4) | **35** | 0 | 0 | **23.741** | **50.29** |  |
| its ground | 4 (0 over 4) | **35** | 0 | 0 | **18.114** | **9.53** |  |

### 0.3 of the hour (minute 18), in a young galaxy: the ways in and out
A spiral, dot 9017: lit at 0.269, taken at 0.749.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | **242.5** | 7.9 |
| the way out | 8.8 | 25.7 |

### 0.3 of the hour (minute 18), in a burning galaxy
A dwarf, dot 12048: lit at 0.253, taken at 0.635.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | 0 | 0 |  | 0 |
| the gulf |  |  | 0 | 0 | **16.534** |  | 0 |
| a star | 4.2 (0 over 4) | **249** | 0 | 0 | 0 |  | 0 |
| a world | 4.2 (0 over 4) | **249** | 0 | 0 | **7.168** |  | 0 |
| its air | 4.2 (0 over 4) | **249** | 0 | 0 | **12.531** | **19.44** |  |
| its ground | 4.2 (0 over 4) | **249** | 0 | 0 | **12.286** | **56.21** |  |

### 0.3 of the hour (minute 18), in a burning galaxy: the ways in and out
A dwarf, dot 12048: lit at 0.253, taken at 0.635.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | **372.7** | 7.6 |
| the way out | 8.1 | 31.4 |

### 0.3 of the hour (minute 18), in a fading galaxy
A giant, dot 11672: lit at 0.257, taken at 0.6.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | 0 | 0.002 |  | 0 |
| the gulf |  |  | 0 | 0 | 0 |  | 0 |
| a star | 0 (0 over 4) | 0 | 0 | 0 | **2.654** |  | 0 |
| a world | 0 (0 over 4) | 0 | 0 | 0 | **4.183** |  | 0 |
| its air | 0 (0 over 4) | 0 | 0 | 0 | **23.269** | **77.38** |  |
| its ground | 0 (0 over 4) | 0 | 0 | 0 | **24.353** | **82.06** |  |

### 0.3 of the hour (minute 18), in a fading galaxy: the ways in and out
A giant, dot 11672: lit at 0.257, taken at 0.6.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | 1.1 | 3.7 |
| the way out | 5.4 | 8.2 |

### 0.45 of the hour (minute 27), on the web

| | ONE MOMENT | STILL MEANS STILL | NEVER DARKER |
|---|---|---|---|
| the web | 0 | 0 | 0 |
| deep in the web | 0 | 0 | 0 |

### 0.45 of the hour (minute 27), in an unlit galaxy
A spiral, dot 11111: lit at 0.738, taken at 0.629.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | **15** | 0 | 0.031 |  | 3 |
| the gulf |  |  | **197** | 0 | **14.484** |  | 0 |
| a star | 4 (0 over 4) | **114** | **58** | 0 | 0.295 |  | 0 |
| a world | 4 (0 over 4) | **114** | **32** | 0 | **0.708** |  | 0 |
| its air | 4 (0 over 4) | **114** | **79** | 0 | 0.2 | 0 |  |
| its ground | 4 (0 over 4) | **114** | **41** | 0 | 0.285 | 0 |  |

### 0.45 of the hour (minute 27), in an unlit galaxy: the ways in and out
A spiral, dot 11111: lit at 0.738, taken at 0.629.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | **32.8** | 0.2 |
| the way out | 8.8 | 0.1 |

### 0.45 of the hour (minute 27), in a young galaxy
A spiral, dot 1596: lit at 0.423, taken at 0.685.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | 0 | 0.038 |  | 0 |
| the gulf |  |  | 0 | 0 | **25.595** |  | 0 |
| a star | 4.2 (0 over 4) | **558** | 0 | 0 | 0.113 |  | 0 |
| a world | 4.2 (0 over 4) | **558** | 0 | 0 | **15.058** |  | 0 |
| its air | 4.2 (0 over 4) | **558** | 0 | 0 | **20.887** | **60.62** |  |
| its ground | 4.2 (0 over 4) | **558** | 0 | 0 | **9.856** | **16.23** |  |

### 0.45 of the hour (minute 27), in a young galaxy: the ways in and out
A spiral, dot 1596: lit at 0.423, taken at 0.685.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | **22** | 12.7 |
| the way out | 8.1 | 12.9 |

### 0.45 of the hour (minute 27), in a burning galaxy
A dwarf, dot 9202: lit at 0.342, taken at 0.738.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | 0 | 0 |  | 0 |
| the gulf |  |  | 0 | 0 | **43.765** |  | 0 |
| a star | 4.2 (0 over 4) | **740** | 0 | 0 | 0.001 |  | 0 |
| a world | 4.2 (0 over 4) | **740** | 0 | 0 | **0.966** |  | 0 |
| its air | 4.2 (0 over 4) | **740** | 0 | 0 | **16.466** | **16.87** |  |
| its ground | 4.2 (0 over 4) | **740** | 0 | 0 | **20.822** | **58.21** |  |

### 0.45 of the hour (minute 27), in a burning galaxy: the ways in and out
A dwarf, dot 9202: lit at 0.342, taken at 0.738.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | 0.1 | 7.2 |
| the way out | 5.9 | 28.9 |

### 0.45 of the hour (minute 27), in a fading galaxy
A giant, dot 12245: lit at 0.269, taken at 0.715.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | 0 | 0.002 |  | 0 |
| the gulf |  |  | 0 | 0 | 0 |  | 0 |
| a star | 0 (0 over 4) | 0 | 0 | 0 | **1.671** |  | 0 |
| a world | 0 (0 over 4) | 0 | 0 | 0 | **6.259** |  | 0 |
| its air | 0 (0 over 4) | 0 | 0 | 0 | **15.383** | **5.6** |  |
| its ground | 0 (0 over 4) | 0 | 0 | 0 | **21.151** | **5.6** |  |

### 0.45 of the hour (minute 27), in a fading galaxy: the ways in and out
A giant, dot 12245: lit at 0.269, taken at 0.715.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | **36** | 19.8 |
| the way out | 8 | 13.4 |

### 0.45 of the hour (minute 27), in a taken galaxy
A spiral, dot 11098: lit at 0.319, taken at 0.431.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | **1** | 0.038 |  | 0 |
| the gulf |  |  | 0 | **1** | **14.157** |  | 0 |
| a star | 4.1 (0 over 4) | **107** | 0 | **1** | 0.005 |  | 0 |
| a world | 4.1 (0 over 4) | **107** | 0 | **1** | **0.533** |  | 0 |
| its air | 4.1 (0 over 4) | **107** | 0 | **1** | **17.823** | **24.81** |  |
| its ground | 4.1 (0 over 4) | **107** | 0 | **1** | **18.021** | **69.61** |  |

### 0.45 of the hour (minute 27), in a taken galaxy: the ways in and out
A spiral, dot 11098: lit at 0.319, taken at 0.431.

| | NO JUMP |
|---|---|
| the way out | 0.7 |

### 0.72 of the hour (minute 43), on the web

| | ONE MOMENT | STILL MEANS STILL | NEVER DARKER |
|---|---|---|---|
| the web | 0 | 0 | 0 |
| deep in the web | 0 | 0 | 0 |

### 0.72 of the hour (minute 43), in an unlit galaxy
A dwarf, dot 8453: lit at null, taken at 0.825.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | **14** | 0 | 0 |  | 0 |
| the gulf |  |  | **50** | 0 | 0 |  | 0 |
| a star | 4.4 (0 over 4) | **760** | **59** | 0 | 0 |  | 0 |
| a world | 4.4 (0 over 4) | **760** | **31** | 0 | 0 |  | 0 |
| its air | 4.4 (0 over 4) | **760** | **33** | 0 | 0 | 0 |  |
| its ground | 4.4 (0 over 4) | **760** | **20** | 0 | 0 | 0 |  |

### 0.72 of the hour (minute 43), in an unlit galaxy: the ways in and out
A dwarf, dot 8453: lit at null, taken at 0.825.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | 0 | 0 |
| the way out | 2.7 | 0.1 |

### 0.72 of the hour (minute 43), in a young galaxy
A dwarf, dot 8681: lit at 0.711, taken at 0.785.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | 0 | 0 |  | 0 |
| the gulf |  |  | 0 | 0 | **1.656** |  | 0 |
| a star | 4.4 (0 over 4) | **700** | 0 | 0 | 0 |  | 0 |
| a world | 4.4 (0 over 4) | **700** | 0 | 0 | **10.051** |  | 0 |
| its air | 4.4 (0 over 4) | **700** | 0 | 0 | **13.934** | **79.47** |  |
| its ground | 4.4 (0 over 4) | **700** | 0 | 0 | **13.594** | **45.62** |  |

### 0.72 of the hour (minute 43), in a young galaxy: the ways in and out
A dwarf, dot 8681: lit at 0.711, taken at 0.785.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | 0 | 2 |
| the way out | 2.2 | 9.9 |

### 0.72 of the hour (minute 43), in a burning galaxy
A dwarf, dot 7943: lit at 0.595, taken at 0.785.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | 0 | 0 |  | 0 |
| the gulf |  |  | 0 | 0 | **34.481** |  | 0 |
| a star | 4.5 (0 over 4) | **710** | 0 | 0 | 0 |  | 0 |
| a world | 4.5 (0 over 4) | **710** | 0 | 0 | **0.557** |  | 0 |
| its air | 4.5 (0 over 4) | **710** | 0 | 0 | **6.725** | **76.15** |  |
| its ground | 4.5 (0 over 4) | **710** | 0 | 0 | **24.633** | **53.99** |  |

### 0.72 of the hour (minute 43), in a burning galaxy: the ways in and out
A dwarf, dot 7943: lit at 0.595, taken at 0.785.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | 0.1 | 7 |
| the way out | 6 | 8.6 |

### 0.72 of the hour (minute 43), in a fading galaxy
A giant, dot 727: lit at 0.582, taken at 0.826.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | 0 | 0.008 |  | 2 |
| the gulf |  |  | 0 | 0 | 0 |  | 0 |
| a star | 0 (0 over 4) | 0 | 0 | 0 | **1.606** |  | 0 |
| a world | 0 (0 over 4) | 0 | 0 | 0 | **3.336** |  | 0 |
| its air | 0 (0 over 4) | 0 | 0 | 0 | **25.532** | **66.58** |  |
| its ground | 0 (0 over 4) | 0 | 0 | 0 | **22.618** | **55.26** |  |

### 0.72 of the hour (minute 43), in a fading galaxy: the ways in and out
A giant, dot 727: lit at 0.582, taken at 0.826.

| | NO JUMP | NO CUT |
|---|---|---|
| the way in | **128.9** | 8.4 |
| the way out | 6.2 | 12 |

### 0.72 of the hour (minute 43), in a taken galaxy
A spiral, dot 9014: lit at 0.287, taken at 0.714.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | **1** | 0.033 |  | 0 |
| the gulf |  |  | 0 | **1** | **17.174** |  | 0 |
| a star | 4.5 (0 over 4) | **135** | 0 | **1** | 0.005 |  | 0 |
| a world | 4.5 (0 over 4) | **135** | 0 | **1** | **8.583** |  | 0 |
| its air | 4.5 (0 over 4) | **135** | 0 | **1** | **12.493** | **32.15** |  |
| its ground | 4.5 (0 over 4) | **135** | 0 | **1** | **13.397** | **24.47** |  |

### 0.72 of the hour (minute 43), in a taken galaxy: the ways in and out
A spiral, dot 9014: lit at 0.287, taken at 0.714.

| | NO JUMP |
|---|---|
| the way out | 0.2 |

### 0.88 of the hour (minute 53), on the web

| | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | NEVER DARKER |
|---|---|---|---|---|
| the web | 0 | 0 | 0 | 0 |
| deep in the web | 0 | 0 | 0 | 0 |

### 0.88 of the hour (minute 53), in a taken galaxy
A spiral, dot 12432: lit at 0.259, taken at 0.794.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | **9** | **1** | 0.032 |  | 0 |
| the gulf |  |  | **19** | **1** | **29.309** |  | 0 |
| a star | 0 (0 over 4) | 0 | **22** | **1** | 0.001 |  | 0 |
| a world | 0 (0 over 4) | 0 | **21** | **1** | **9.391** |  | 0 |
| its air | 0 (0 over 4) | 0 | **7** | **1** | **21.442** | **50.55** |  |
| its ground | 0 (0 over 4) | 0 | **5** | **1** | **17.837** | **6.58** |  |

### 0.88 of the hour (minute 53), in a taken galaxy: the ways in and out
A spiral, dot 12432: lit at 0.259, taken at 0.794.

| | NO JUMP |
|---|---|
| the way out | 2.6 |

### 0.99 of the hour (minute 59), on the web

| | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL |
|---|---|---|---|
| the web | 0 | 0 | 0 |
| deep in the web | 0 | 0 | 0 |

### 0.99 of the hour (minute 59), in a taken galaxy
A spiral, dot 12432: lit at 0.259, taken at 0.794.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY |
|---|---|---|---|---|---|---|
| far end |  |  | **9** | **1** | 0.032 |  |
| the gulf |  |  | **19** | **1** | **29.215** |  |
| a star | 0 (0 over 4) | 0 | **22** | **1** | 0.006 |  |
| a world | 0 (0 over 4) | 0 | **22** | **1** | **9.531** |  |
| its air | 0 (0 over 4) | 0 | **12** | **1** | **22.465** | **37.78** |
| its ground | 0 (0 over 4) | 0 | **5** | **1** | **21.669** | **24.31** |

### 0.99 of the hour (minute 59), in a taken galaxy: the ways in and out
A spiral, dot 12432: lit at 0.259, taken at 0.794.

| | NO JUMP |
|---|---|
| the way out | 2.6 |

### 0.02 of the NEXT cycle, after staying, on the web

| | ONE MOMENT | STILL MEANS STILL | NEVER DARKER |
|---|---|---|---|
| the web | 0 | 0 | 0 |
| deep in the web | 0 | 0 | 0 |

### 0.02 of the NEXT cycle, after staying, in a taken galaxy
A spiral, dot 12432: lit at 0.259, taken at 0.794.

| | TOO NEAR | TOO MANY | BEFORE ITS TIME | ONE MOMENT | STILL MEANS STILL | STEADY | NEVER DARKER |
|---|---|---|---|---|---|---|---|
| far end |  |  | 0 | **3** | 0.032 |  | 0 |
| the gulf |  |  | **19** | **3** | **29.309** |  | 0 |
| a star | 0 (0 over 4) | 0 | **22** | **3** | 0.001 |  | 0 |
| a world | 0 (0 over 4) | 0 | **21** | **3** | **9.391** |  | 0 |
| its air | 0 (0 over 4) | 0 | **7** | **3** | **21.442** | **50.55** |  |
| its ground | 0 (0 over 4) | 0 | **5** | **3** | **17.837** | **6.58** |  |

### 0.02 of the NEXT cycle, after staying, in a taken galaxy: the ways in and out
A spiral, dot 12432: lit at 0.259, taken at 0.794.

| | NO JUMP |
|---|---|
| the way out | 2.6 |

### stay of the hour (minute 48), in a taken galaxy, stayed in untouched

| | THE END |
|---|---|
| undefined | **7013** |
| undefined | **59** |
| undefined | **59** |

### replay of the hour (minute 18), on the web

| | REPLAY | THE BARS OF THEN |
|---|---|---|
| undefined | 0 | **25** |
