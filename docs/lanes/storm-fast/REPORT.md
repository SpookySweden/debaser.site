# STORM FAST: report (branch `claude/storm-fast`, 2026-12-23)

**The storm looks the same. At Luke's size (600 x 323) it now adds nothing I can measure on the gas giant, and about 2 ms on the water world.** It is still switched **off** (`INSIDE.on` in `inside.ts`): on only with Luke's yes.

## Before and after, 600 x 323
ms a picture, sixty pictures a second, both whole flights. On this lane's cloud machine: off, old and new run side by side, three rounds, the quietest of each picture. **The laptop has not timed this version;** the last one it timed was `eae1e5c4`.

| By picture | off | old storm | **now** | asked for |
|---|---|---|---|---|
| gas giant, the middle | 12.4 | 35.6 | **12.2** | under 16.7 |
| ... one in 20 slower than | 16.0 | 43.0 | **20.0** | under 20: just on it |
| ... the slowest | 19.0 | 106.7 | **39.4** | under 33: **missed** |
| water world, the middle | 17.2 | 35.8 | **19.1** | off + 2 |
| ... one in 20 slower than | 23.9 | 49.2 | **26.7** | |
| ... the slowest | 32.9 | 161.6 | **39.2** | under 33: **missed** |

Second by second, what the storm adds: water, the middle second 20.2 -> **2.4**; in the thick of it with lightning over land (second 15) 34.3 -> **6.4**; the last eight seconds, clear of it, about 0. Giant, its worst second 29.1 -> **3.6**.

**Where it still misses:**
- **The first pictures through a storm on a fresh page** (water second 2 adds 8.3, second 3 adds 6.6): the browser is still getting the code ready, and on the water world it is night, so the stars must be drawn too. This is where the slowest pictures are.
- Two or three water seconds (15, 16) are a little over 6.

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
- SAMESKY
- `checks:changed`: 146 of 148. `check-floating-player` and `check-starfieldplus-descent` are red on plain `main` too. Speed limits were not judged there (four checks at once); four checks that want the database were not run.
- LAWS
- VERIFY

## Not done, and good to know
- The land under thick cloud is still worked out in full on worlds with ground; that is the next place to save. The water world is over 16.7 without the storm.
- `Temp/weather/drive-storms.cjs` and `Temp/storm-inside/steady.cjs` ask for storms by names that no longer come up. Not mended: not this lane's.

Again: `node Temp/storm-fast/table.cjs water --all` (or `gas`; `--small` for 480 x 270). The old storm for it: `inside.ts` and the rest of 3444c55a compiled into `Temp/storm-inside/out/before`.
