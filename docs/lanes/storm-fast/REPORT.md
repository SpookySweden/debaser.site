# STORM FAST: report (branch `claude/storm-fast`, 2026-12-23)

**The storm looks the same and adds about a sixth of the time it did. It is still switched off** (`INSIDE.on` in `inside.ts`): it goes on only with Luke's yes.

## Before and after
In ms a picture, at the laptop's grid (480 x 270), on this lane's cloud machine: every version run side by side, five rounds, the quietest of each second. The old storm adds here about what it adds on the laptop (water 14.7 here, 13.7 there; giant 17.4 and 19.3). **The laptop itself has not been timed.**

| What the storm adds | before | now | the aim |
|---|---|---|---|
| water world, the middle second | 14.7 | **2.4** | under 4 |
| ... in the thick of it (second 15: lightning over land) | 25.5 | **5.1** | under 6 |
| ... the last ten seconds, clear of it | about 10 | **about 0** | 0 |
| gas giant, the middle second | 17.4 | **3.2** | under 4 |
| ... its worst after the first two seconds | 19.6 | **5.0** | under 6 |

Whole pictures, the middle second: water 30.3 -> 17.8 (without the storm 14.9); giant 25.9 -> 11.4 (8.5).

**Where the aim is missed:**
- **The second or two in which a storm first comes into view:** water, seconds 2 and 3, 11.5 and 8.5 (were 20.1 and 16.7); giant, second 1, 9.9 (was 22.1). I think it is mostly the browser getting its code ready: the same picture looked through again and again settled near 6. On the water world it is night then too, and the stars must still be drawn.
- **Four other water seconds** (10, 11, 12, 18) came out at 5.8 to 7.0. In other runs different seconds did, so I take most of that for this machine's noise; I can't rule out that a few are really a little over 6.
- With the storm on, the water world's middle picture is still a little over 16.7 here. The rest is the land's own.

## What was done
| | |
|---|---|
| The cloud | looked at on a net twice as wide first; between, only where it is fine or has an edge. The dither is as fine as ever |
| The far sky (stars, the galaxy, its gas) | left out while the storm or the daylight hides it. It looks for itself every 40 pictures, and comes back at once when the storm opens |
| Clear of a storm | one row in four is glanced over, not everything |
| Lightning over land | hill shadows are looked for only where a shadow's edge runs |
| Laying it on the picture | the same sums in whole numbers |

Tried in thought and left: keeping the cloud from one picture to the next (the near cloud goes past too fast: it would swim). Not touched: the land under thick cloud, still worked out in full; that is where more could be saved.

## The look
`stills/`: eight moments of each flight, old left, new right. I could tell none apart. Over both flights, a picture every half second:

| | cells that differ at all | by more than 12 of 255 | the worst 8 x 8 patch |
|---|---|---|---|
| water | 2.6% | 0.10% | 9 of 255 |
| giant | 3.1% | 0.23% | 6 of 255 |

One thing is gone on purpose: on the giant, about a hundred faint specks (its stars, showing through the cloud by day).
As steady as before: water 2.7% of the picture changes from one to the next (today 4.0%), in an eye 9.2% (15.5%), giant 0.4% (0.1%).

## Proof
- `Temp/check-omega-inside-storm.cjs`: 102 claims, green. New: the work a picture is counted (not timed), and the picture is as if every place were worked out, by lightning too.
- `node Temp/storm-inside/prove.cjs`: 28 planted faults, each seen red; seven are the savings taken out or done wrong. One is a mistake of mine the stills found (a giant's lightning missing in squares); mended.
- Switched off, against `main`: 1,604 pictures in 27 scenes the same, cell for cell; after the last changes and the last merge, 6 of those scenes again (365 pictures), the same.
- Switched on, in a copy: `check-cyclical-storms.cjs`, 113 green.
- `npm run verify` green, on the newest `main`. The laws check: 726 cells, none newly red (before the last speed change and the last merge).
- `checks:changed` (also before those): 133 of 136. `check-floating-player` and `check-starfieldplus-descent` are red on plain `main` too. `check-starfieldplus-grand` was red twice in the runner, where I did not see which claim; run alone it was green 5 times of 5. It has a 17 ms limit and came to 16 here, so I take it for that, unproved. Four checks that want the database were not run.

## Not proved
- Not timed on the laptop, nor seen in a real browser or on the page with its windows.
- `Temp/storm-inside/steady.cjs` (the last lane's tool) asks for storms by names that no longer come up, so its numbers mean nothing now. The check's own are used above.

Again: `node Temp/storm-fast/table.cjs water --all` (or `gas`). The old storm for it: `inside.ts` and the rest of 3444c55a compiled into `Temp/storm-inside/out/before`.
