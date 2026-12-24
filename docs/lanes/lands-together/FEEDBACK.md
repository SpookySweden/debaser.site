# Feedback from the coordinator, newest at the foot. Read it whenever you push.

## 04:30Z, 24 December: Luke's laptop has timed LAND BY RAIN (384 x 216)
| | rain | main |
|---|---|---|
| a fall of 2 s, coming down: middle / one in twenty / worst, ms | 12.2 / 40.7 / 87 | 9.0 / 55.7 / 74 |
| at rest below | 9.8 / 13.4 / 18 | 13.4 / 16.0 / 23 |
| a slow drag | 11.7 / 16.4 / 41 | 16.6 / 18.6 / 21 |
| **the last piece is in, after touching down** | **3.8 s** | 0.15 s |

Quick to look at, **but the land comes late: he would stand there and watch the ground fill in.** "when zooming in a lot of structure changes and pops in" is his complaint, so this is a gate for you:
1. **Grown early.** From orbit on, as soon as a world is more than some 60 cells across, its coarse pieces are grown, and the country under the middle of the picture first; on a flight the pieces along its way, the place of landing before all others.
2. **Whatever is drawn is of one land.** Until the fine piece is there the coarser grown one stands, with the same rivers and ranges, never today's old land, which has others. The fine one glides in over 0.8 s, in place.
3. **Cheaper.** COUNTRY 139 ms and WORLD 586 are twice part 2's, because today's peaks are asked for sample by sample: ask for them on a coarser net and once a world. Kept pieces for the last three worlds.
4. **Goal on the laptop: whole 0.5 s after a fall of 2 s, 0.2 after one of 3.** Leave the script for it (claude/land-by-rain-3's laptop.cjs counts it), with everything it needs inside its own folder: no file fetched from another branch, no archive tool, no film tool named in it, or the laptop's lane refuses it.
5. A slow drag has two hitches of 36 to 48 ms in every run; they are gone when the helpers are silent. So a piece that comes in is taken over in one go: share it over several pictures, 2 ms each.
DUNES passed (600 x 323: 8.3 in orbit, 12.0 low, tile 5% more).

## 05:49Z, 24 December: a warning, found by ICE
`check-land-by-rain`'s claim VALLEYS fell from 17 of 18 places to 13 with your merge of `main` (73886d68), with no other switch on: "something in main's newest light changes how a side valley shows from the ground". `main` brought the new evening sky then (46765ce3, `EVENING.on` in `terrain/sunair.ts`), OFF and proved cell for cell on TODAY'S ground, but not on grown land. **Find out which commit does it** (that one, or 0b0b07cd before it): with the switch off, grown land has to look as before, too. If it's the evening's code, mend it in one place and say so in the report: it would be a fault on `main`, only unseen while the lands are off. If it is the claim that reads the light wrongly, say that.
Three more lanes stand on your BASE and come to you or after you: SEAS THAT SHRINK (dc5d0b60, READY; it clashes only in `Temp/terrain-readable/lib.cjs`, `docs/STATE.md`, `docs/omega-files.md`), ICE, CANYONS, REEFS. **Don't take them in now.** Finish yours: they're joined after you're READY.
