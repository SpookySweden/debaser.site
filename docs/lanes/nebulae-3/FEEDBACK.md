# FEEDBACK for NEBULAE 3, landing (coordinator, 2026-12-22 20:50Z): cheaper clouds while the camera flies

Timed on Luke's laptop, alone, DETAIL HIGH, leaving a giant black hole (TO THE HEART, then WIDE three times), 150 pictures each way, middle / slowest one in twenty, on `main` without this branch:

| | DOT SIZE 5 | DOT SIZE 4 |
|---|---|---|
| leaving | 14.1 / 23.1 ms | 15.9 / 26.8 ms |
| arrived | 10.0 / 16.4 | 10.8 / 16.5 |
| standing by the hole | 10.3 / 12.5 | 12.8 / 17.0 |

The slow pictures are nearly all in the first three quarters of a second: two or three are dropped as you set off. By layers, it is the CLOUDS that grow: 3.80 ms while leaving, 1.93 once arrived, because they are drawn afresh for every picture while the camera moves fast.

After the joining, as a step and a commit of its own:
1. While the camera flies, a cloud needs no fresh picture for every frame: hold the last one and move it, or draw it coarser, for as long as nobody can tell, and settle without a blink. The lane already says how fast a new picture may come after a quick move: the same rule, for a flight out of the heart as well.
2. Say what the clouds cost on the way out before and after, on your own machine, old against new in one run. The aim is the arrived figure.
3. A claim, seen red first: no cloud jumps, blinks or changes its shape between two pictures of a flight beyond what the camera's own move does.

The coordinator times it on the laptop. The last commit's subject stays NEBULAE 3 LANDING READY.
