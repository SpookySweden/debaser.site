# WEB MEMORY: report
Branch `claude/web-memory`: `claude/the-web` c2adadfc8 with `claude/one-cloth` 36f44a8b2 joined.

## The first answer
**The plain page does it, with a clock that runs.** Not the ride. One tab, 600 x 323, CYCLE 10, NATURAL, DETAIL HIGH, `?journey=cloth` (with the way to one galaxy open, as in ride 3b): 2.8 GB at the opening view, 6 to 8 on the map, 9.1 at the galaxy. It stays at 8.3 GB after the web has gone from the sky, till the next cycle begins; then it is 0.2.

**Which part it is: not the leaves, not the pictures.** A patch of the web is made by a run in 15 steps, and of every step its helper keeps the push (8 MB) and how matter goes there (17 to 23 MB), because leaves are woven from them later:

| One patch, by depth | The push of all steps | How matter goes, all steps | Its leaves, woven, all |
|---|---|---|---|
| 0, the whole box | 120 MB | - | 50 MB a way, three ways |
| 1 | 30 | - | 42 |
| 2 | 120 | 330 | 43 |
| 3 | 120 | 350 | 52 |
| 4 | 120 | 321 | 84 |
| 5 | 120 | 254 | 95 |

1. **2.0 GB for a set of patches, in one helper; the second loom is sent a copy of it all.** As the hour goes on each run gains steps (up to 24), and the way to one galaxy makes three more such runs. That is 6 GB of the 9.
2. **Kernels, 2.3 GB:** each helper has several (one for the runs, one for the leaves of the map, one for those of the whole box, one for each patch's leaves), each only grows, and each holds the same ripples again (67 to 160 MB).
3. **Leaves:** nothing of a depth leaves the store till a newer patch of that depth is there: some 0.4 GB.
4. **Pictures** for the rolls to one galaxy: 6 to 15 MB each, up to 28 of them.

## The runs (`Temp/WEB-MEMORY/meter.cjs`)
MB. The tab: its process from outside. Each helper: rows of bytes in its heap + its kernels. At cycle 10 the web is there for the first five minutes only.

**before-clock-runs** (`journey=cloth`)

| Place | s | The tab | Most on the way | Heaps | page | sky | patches and leaves | second loom | pictures |
|---|---|---|---|---|---|---|---|---|---|
| the opening view | 48 | **2837** | 4930 | 33 | 14 + 0 | 59 + 16 | 1118 + 589 | 469 + 448 | 24 + 264 |
| 1 in: the whole | 125 | **5899** | 6823 | 34 | 14 + 0 | 59 + 16 | 1926 + 598 | 1741 + 592 | 112 + 636 |
| 1 in: 1 billion | 141 | **7896** | 7896 | 34 | 14 + 0 | 60 + 16 | 2863 + 602 | 1629 + 595 | 123 + 722 |
| 1 in: 100 million | 172 | **7941** | 8085 | 36 | 14 + 0 | 59 + 16 | 2853 + 603 | 1919 + 595 | 134 + 847 |
| 1 in: 10 million | 240 | **7964** | 8570 | 35 | 14 + 0 | 60 + 16 | 3288 + 620 | 1779 + 612 | 166 + 913 |
| 1 in: the galaxy | 304 | **9137** | 9175 | 35 | 14 + 0 | 59 + 16 | 3525 + 630 | 2299 + 620 | 199 + 1096 |
| 1 out: 10 million | 315 | **8788** | 8788 | 35 | 14 + 0 | 59 + 16 | 3276 + 630 | 2418 + 620 | 196 + 1067 |
| 1 out: 100 million | 330 | **8385** | 8385 | 33 | 14 + 0 | 110 + 16 | 3276 + 630 | 2418 + 620 | 198 + 1079 |
| 1 out: 1 billion | 346 | **8402** | 8402 | 33 | 14 + 0 | 109 + 16 | 3276 + 630 | 2418 + 620 | 198 + 1079 |
| 1 out: the whole | 410 | **8364** | 8385 | 34 | 14 + 0 | 70 + 16 | 3276 + 630 | 2418 + 620 | 198 + 1079 |
| 2 in: 1 billion | 420 | **8310** | 8333 | 34 | 14 + 0 | 68 + 16 | 3276 + 630 | 2418 + 620 | 198 + 1079 |
| 2 in: 100 million | 436 | **8305** | 8319 | 34 | 14 + 0 | 64 + 16 | 3276 + 630 | 2418 + 620 | 198 + 1079 |
| 2 in: 10 million | 500 | **8317** | 8328 | 34 | 14 + 0 | 73 + 16 | 3276 + 630 | 2418 + 620 | 198 + 1079 |
| 2 in: the galaxy | 564 | **8356** | 8381 | 36 | 14 + 0 | 69 + 16 | 3276 + 630 | 2418 + 620 | 198 + 1079 |
| 2 out: 10 million | 579 | **8321** | 8321 | 36 | 14 + 0 | 70 + 16 | 3276 + 630 | 2418 + 620 | 198 + 1079 |
| 2 out: 100 million | 592 | **8324** | 8330 | 36 | 14 + 0 | 79 + 16 | 3276 + 630 | 2418 + 620 | 198 + 1079 |
| 2 out: 1 billion | 654 | **229** | 8331 | 32 | 14 + 0 | 65 + 16 | - | - | - |
| 2 out: the whole | 669 | **212** | 223 | 32 | 14 + 0 | 65 + 16 | - | - | - |
