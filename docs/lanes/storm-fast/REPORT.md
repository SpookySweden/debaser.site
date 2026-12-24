# STORM FAST: report (branch `claude/storm-fast`, 2026-12-23)

**The storm looks the same, and at the two sizes that count on the laptop it adds next to nothing on the gas giant and 1 to 2 ms on the water world.** It is still switched **off** (`INSIDE.on` in `inside.ts`): on only with Luke's yes.

## Before and after
ms a picture, sixty pictures a second, both whole flights, the first second aside. On this lane's cloud machine: off, old and new run side by side, three rounds, the quietest of each picture. **The laptop has not timed this version;** the last one it timed was `eae1e5c4`, and most of the gain on the giant and in lightning is newer than that.

| | off | old storm | **now** | the bar |
|---|---|---|---|---|
| **384 x 216** water, the middle | 11.5 | 21.0 | **12.3** | under 16.7 |
| ... one in 20 slower than | 16.2 | 29.5 | **18.1** | a little over 16.7 |
| ... the slowest | 55.0 | 125.1 | **69.8** | under 33: see below |
| **384 x 216** giant, the middle | 6.8 | 17.2 | **6.4** | under 16.7 |
| ... one in 20 / the slowest | 8.0 / 12.2 | 23.1 / 75.2 | **10.9 / 19.9** | under 33 |
| **480 x 270** water, the middle | 12.0 | 24.1 | **13.5** | off + 3 |
| ... one in 20 / the slowest | 15.5 / 25.1 | 30.9 / 107.4 | **17.5 / 28.1** | |
| **480 x 270** giant, the middle | 9.5 | 26.3 | **9.3** | under 16.7 |
| ... one in 20 / the slowest | 12.4 / 17.3 | 32.3 / 122.4 | **14.2 / 46.6** | |
| 600 x 323 water, the middle / one in 20 | 17.2 / 23.9 | 35.8 / 49.2 | **19.1 / 26.7** | only written down |
| 600 x 323 giant, the middle / one in 20 | 12.4 / 16.0 | 35.6 / 43.0 | **12.2 / 20.0** | only written down |

The storm's own worst second (384 x 216): water 17.1 -> **4.4**, giant 13.8 -> **1.7**. The third second, a flash in the eye: adds **2.7** (was 8.9).

**Single pictures over 33 are not all gone.** The water world has them without the storm too (55 above). In a run by itself the slowest were 36 to 39, and 20 to 30 of that was the land. The giant had one of 47 at 480 x 270. They come mostly in the first two seconds down, while the browser is still getting the code ready.

## What was done
| | |
|---|---|
| **The cloud** | worked out on a net twice as wide first, and between only where it is fine or has an edge. One net is shared among up to four pictures, the cloud going softly from one to the next |
| **Lightning** | lights the cloud already there. Where it strikes is settled 0.075 s early, and the hill shadows are got ready in those pictures |
| **The far sky** (stars, the galaxy, its gas) | left out while the storm or daylight hides it; it looks for itself every 40 pictures |
| **The giant's own disc** | under thick cloud, one row in eight is drawn and copied down (`veil.ts`, new) |
| **A page's first storm** | gone through beforehand on a picture the size of a stamp, on the way there: one picture took over 100 ms, now about 40 |
| **Clear of a storm** | one row in four is glanced over |

## The look: what changed, to be exact
`docs/lanes/storm-fast/stills/`: eight moments of each flight, old left, new right. I could tell no difference in kind. But they are no longer the same cell for cell:
- The cloud is up to about a tenth of a second behind where it was, and lightning 0.075 s later (its thunder with it). So a still differs: 5% of the water's cells and 10% of the giant's by more than 12 of 255.
- Cloud that races past is a little softer.
- On the giant about a hundred faint specks are gone: its stars, showing through the cloud by day.

Without the sharing, the first two savings alone differ by 0.1% to 0.2% of the cells. No pulse from net to net: the contrast goes up and down by about half a percent to one more than before.

## Proof
- `Temp/check-omega-inside-storm.cjs`: 107 claims, green, also in a fresh clone of the pushed branch. New: the work a picture is counted, not timed; the picture is as if every place were worked out; what is shared, kept and left out.
- `node Temp/storm-inside/prove.cjs`: 32 planted faults, each seen red, there too. One is a mistake of mine that the stills showed (a giant's lightning missing in squares).
- **Built with the switch ON** (then off again), on made-up data, started, and a storm ridden on the real page in a browser over the water world: right to look at, no error. The giant's storm was over before the browser got there, so that one has not been seen on the page.
- Switched on, in a copy: `check-cyclical-storms.cjs`, 113 green.
- Switched off, against `main`: 26 scenes of 27 the same, cell for cell, and 7 of them (420 pictures) again on the newest `main`. The 27th, `edit`, falls over on plain `main` too ("no card opened"), so it proves nothing either way.
- `checks:changed`: 146 of 148. `check-floating-player` and `check-starfieldplus-descent` are red on plain `main` too. Speed limits were not judged there (four checks at once); four checks that want the database were not run.
- The laws check: 726 cells, none newly red. `npm run verify`: green on the newest `main`. (The laws and `checks:changed` ran just before the last merge of `main`; no code of this lane's has changed since.)

## Not done, and good to know
- The land under thick cloud is still worked out in full on worlds with ground; that is the next place to save. At 600 x 323 the water world is over 16.7 without the storm.
- `Temp/weather/drive-storms.cjs` and `Temp/storm-inside/steady.cjs` ask for storms by names that no longer come up. Not mended: not this lane's.

Again: `node Temp/storm-fast/table.cjs water --all --size 384x216` (or `gas`; 480x270, 600x323). The old storm for it: `inside.ts` and the rest of 3444c55a compiled into `Temp/storm-inside/out/before`.
