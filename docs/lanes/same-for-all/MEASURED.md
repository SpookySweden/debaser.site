# Measured: how far two people's resting maps differ

`main` of 25 December (3ffede295), universe 2484, 600 x 323, DETAIL HIGH, NATURAL. The engine in node as the page's worker runs it, its clocks in the bench's
hand (`Temp/same-for-all/bench.cjs`, `measure.cjs`); no helper threads. Each number: cells unlike those of somebody who came a minute before, of the cells lit in either picture.

| Cycle | Moment | the same again | other dice, slower machine | ten minutes | thirty minutes | 30 pictures a second | 144 pictures a second | hidden from 40 s to 10 s before |
|---|---|---|---|---|---|---|---|---|
| 10 min | 2:00 | 0 of 193,800 | 0 of 193,800 | 0 of 193,800 | 0 of 193,800 | 0 of 193,800 | 0 of 193,800 | 0 of 193,800 |
| 10 min | 10:00 | 0 of 14,577 | - | 2,257 of 15,450 | 2,257 of 15,450 | 3,572 of 15,968 | 1,478 of 15,212 | 8,735 of 17,628 |
| 10 min | 20:00 | 0 of 23,288 | - | 38,394 of 38,601 | 38,394 of 38,601 | 4,400 of 23,646 | 984 of 23,433 | 12,863 of 25,810 |
| 10 min | 32:00 | 0 of 26,956 | 0 of 26,956 | 45,003 of 45,167 | 45,003 of 45,167 | 3,481 of 27,118 | 866 of 27,010 | 3,299 of 27,113 |
| 10 min | 44:00 | 0 of 17,720 | - | 32,550 of 32,729 | 32,550 of 32,729 | 7,358 of 19,148 | 5,353 of 18,506 | 9,729 of 19,316 |
| 10 min | 52:00 | 0 of 0 | - | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 | 0 of 0 |
| 60 min | 2:00 | 0 of 193,800 | - | 0 of 193,800 | - | - | - | - |
| 60 min | 10:00 | 0 of 20,162 | - | 32,447 of 32,961 | 32,419 of 32,935 | 2,044 of 20,735 | 141 of 20,215 | 4,476 of 21,486 |
| 60 min | 20:00 | 0 of 25,174 | - | 43,079 of 43,309 | 40,079 of 40,213 | 1,320 of 25,303 | 5 of 25,174 | 5,855 of 25,944 |
| 60 min | 32:00 | 0 of 27,867 | 0 of 27,867 | 49,779 of 50,043 | 44,363 of 44,551 | 861 of 27,912 | 0 of 27,867 | 5,330 of 28,131 |
| 60 min | 44:00 | 0 of 17,824 | - | 9,280 of 18,828 | - | - | - | - |

**The bench can be trusted:** two runs from the same start are alike to the last cell everywhere; the moment a picture is of is read back from the engine and is the one asked, exactly.
A long wait is drawn at 2 pictures a second until 20 seconds before the moment. ("-": not run, or not yet.)

## Where they lie (looked at in full size)

- **Came ten minutes ago** (`BEFORE-came-ten-minutes-ago.png`; red: only the one who came late sees it, blue: only the early one): everything. It is one web at two sizes. The page keeps the
  zoom it opened with, while the web spreads; after a cycle has turned it stands at 1, nearly three times nearer than a page opened now.
- **The same view** (`BEFORE-same-view.png`) and **other picture rates** (`BEFORE-thirty-pictures-a-second.png`): on the threads, nowhere else. Galaxies, holes and rings are alike.

## The causes, each by leaving it out (32:00, cycle of 60 minutes, came ten minutes ago)

| Left out | Cells that differ |
|---|---|
| nothing | 49,779 |
| the view a page keeps from its opening (`sim.ts` `openCam`, `floorCam`) | 12,328 |
| and the light along the threads (`darkmatter.ts` `drawThreads`: a new set begun when the last was done, from the field of that picture) | 6 |
| and the far specks (`drawFar`: gone over to the web's next notch from the picture it was ready in) | 4 |
| and the sparks (`makeSpark`: a road led by the field of the picture each was first drawn in) | **0** |

These four are all there is on the resting map. What moves by the picture and not by the clock is only in the dark matter's light.
