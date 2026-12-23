# FEEDBACK (coordinator)

# 08:47Z, a trap: `.gitignore` leaves out everything NEW under Temp/
Files of yours under Temp/ (a check's helpers, tools, plants) reach the branch only with `git add -f`. Another lane's check couldn't run anywhere but on its own machine for that. Before READY: a fresh clone of your pushed branch, and your checks run THERE.

# 08:55Z, a second trap: a build with your switch OFF proves nothing about your code
The packer throws switched-off code away. Another lane's build broke only with its switch ON: `[a.x, a.y] = [x, y]` on a memory written nowhere else came out as `[null,-1]=[c,b]`. Before READY: one `npm run build` and a start with your switch ON (then off again for the last commit), and say so in the report.

# 08:59Z, STORM FAST: Luke's laptop, your eae1e5c4 (storm off / on, middle second in ms; in brackets one picture in 20 is slower)
| World, picture size | Off | On | Before your work, on |
|---|---|---|---|
| water, 480x270 | 16.8 | 18.8 (24.6) | 29.2 |
| water, 600x323 (Luke's own) | 19.5 | 25.0 (32.5) | 42.1 |
| gas, 480x270 | 10.7 | 16.0 (21.8) | 29.5 |
| gas, 600x323 | 14.1 | 22.0 (29.1) | 42.1 |

A great gain. Not there yet at Luke's size, 600x323: measure and judge there from now on.
1. **Dearest of all: the third second, a flash in the eye: 38.2 in the middle, one picture 110.** Start here. A flash may change what is lit, it must not make the cloud be worked out anew: light it from what is already kept, over several pictures if need be.
2. **What the storm may add at 600x323:** gas: middle under 16.7 in all, one in 20 under 20. Water: at most 2 ms on top of the storm off, since that world is over 16.7 without you (not yours to mend; it is on the list). No single picture over 33.
3. The look stays as it is in the film: tell in the report whatever had to change to be seen.

# 10:55Z, a correction of the target: I asked for the wrong size
Luke's word is that his laptop is the slowest machine that counts, with dots up to 6 px: that is **384x216 (DOT SIZE 5) on the laptop**, with 480x270 (DOT 4) beside it. 600x323 is how he sees it on his other, desktop machine; on the laptop it is harder than anything he meets. So:
1. The bar: 384x216, middle under 16.7 with one in 20 at most a little over, no single picture over 33. 480x270: middle under 16.7 for the gas giant, at most 3 ms on top of the storm off for the water world. 600x323: only write it down.
2. The flash in the eye stays the first thing to cut (38 ms, one picture of 110).
3. If you are there by that, stop cutting and go to READY.

# 11:23Z: you meet the bar. One line to take over, then READY
Laptop, 384x216, storm off / on, middle: water 15.0 / 15.0 (one in 20: 19.9), gas 8.0 / 8.9 (11.9). 480x270: water 16.5 / 18.5, gas 11.0 / 12.8. By speed it goes on. Nothing more to cut.
**One small fault, found in reading:** over a gas giant under thick cloud the last columns stay undrawn when the picture isn't a multiple of 8 dots wide: `under()` in `veil.ts` looks up the next row's first square. At 342 wide (a 1366 screen at DOT 4) 10.5% of the dots in the last 6 columns are wrong, 0 with the mend: `(x >> 3) < veil.cols && ...`. Take that line, with a claim at a width such as 342 and its plant.
Your REPORT still holds placeholders for SAMESKY, LAWS and VERIFY: fill them in, then READY with `INSIDE.on` true (Luke has said yes to the film). The shipper runs those three on the join meanwhile; if it lands first, your one commit follows as a small push.
