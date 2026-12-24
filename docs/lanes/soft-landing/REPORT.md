# SOFT LANDING: report

## Where the long pictures come from (measured before any line of the engine was changed)
The whole of OMEGA without a browser, 384 x 216, both helper threads real, on the cloud machine: orbit over a world of HOME's, then the wheel rolled evenly down
to 0.012 radii, and a second below (`node Temp/soft-landing/trace.cjs green 2`). **Then up again, everything of that world forgotten, and the same fall a second time.**

| fall of 2 s | first: middle / one in twenty / worst | over 20 ms | second time: the same | over 20 ms |
|---|---|---|---|---|
| green | 12.7 / 28.8 / 66.6 | 20 | 9.3 / 13.1 / 54.5 | 3 |
| sand | 11.1 / 23.4 / 60.2 | 13 | 9.6 / 23.5 / 53.9 | 10 |
| ocean | 8.1 / 22.5 / 43.7 | 10 | 8.7 / 13.0 / 22.7 | 1 |
| ice | 9.6 / 22.7 / 52.6 | 16 | 7.6 / 9.5 / 12.3 | 0 |

What a picture over 20 ms spends beside any other, ms, the mean of the eight first falls (four worlds, 2 s and 3 s; 127 long ones of 1,680):

| part | 2 s: long | others | 3 s: long | others |
|---|---|---|---|---|
| the ground's great function itself (`drawOnce`) | **10.5** | 0.4 | **9.8** | 0.5 |
| the ground's cells | 5.5 | 2.0 | 5.5 | 2.0 |
| the rest of the picture (stars, clouds of gas, glow) | 4.5 | 3.6 | 4.3 | 3.3 |
| the ground's samples | 3.5 | 1.4 | 3.3 | 1.4 |
| memory cleared up | 1.8 | 0.2 | 1.5 | 0.2 |
| the step, and the weather's | 1.7 | 1.4 | 1.7 | 1.3 |
| sky | 1.0 | 0.3 | 1.0 | 0.3 |
| the ground's rays | 0.9 | 0.3 | 0.7 | 0.3 |
| clouds | 0.5 | 0.5 | 0.6 | 0.5 |
| tiles sent and sorted | 0.3 | 0.1 | 0.2 | 0.1 |
| **tiles taken over from the helpers** | **0.0** | 0.0 | 0.0 | 0.0 |
| tiles baked on the page | none | none | none | none |
| the ball becomes ground (its making) | 0.0 | 0.0 | 0.0 | 0.0 |

**So it is not the tiles.** A tile's arrival is five lists changing hands. The long pictures stand at the same heights on every world: 1.35 radii up (the ground's camera takes
over), 0.16, 0.098 (the sky begins), 0.044 (the close look), 0.029 (the ground stands up), 0.022 (clouds overhead). There the drawing runs code it has never run, which the
browser first reads and then makes fast. The same fall a second time, with every tile baked anew, has a tenth of them on green and none on ice. The engine has a cure for this, small pictures drawn out
of sight in orbit (`warmUp`), **but only for canvases of over 120,000 cells: 384 x 216 is 82,944, so Luke's laptop never got it.**
