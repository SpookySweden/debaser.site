# From the rope to one galaxy: report
Seen with `?journey=toward` alone (it turns the web under the map on with it); the switch `TOWARD.on` is off. **Look first, in `Temp/ROPE-TO-GALAXY/stills/`:** `way.png` (eight of the way), `rolls-new.png` (every roll from zoom 24), `kinds.png` (young, old, in a hollow, a dwarf), `film.mp4` (20 s, in and out without a stop, the helper reckoned three times as quick as this machine's), `in-chrome.png` (the page itself, on mock data).

## What isn't right
1. **On `claude/one-cloth` (merged at the end, word of 16:33Z) the seam at 10 to 8 million light-years is closed:** woven web goes over into woven web, on the same ropes. But its light and this one's aren't the same yet: the map's is about half as bright again. All pictures here but `rolls-new.png` and `way.png`, the film and the costs are from before that merge.
2. **Who rolls in without a stop is there before the pictures.** The first is made some 15 s after one nears zoom 16 on this machine. In the film it is there at 2.6 million light-years; with the helper reckoned only twice as quick as this machine's, at 700,000. Till then the map's web stays and is drawn out, soft and dim: not black, but not the way either. A quick row (every fourth leaf) comes first, the whole one over it, in some 100 s here.
3. **Cost at 600 x 323:** 15.9 ms in the middle (14 asked), one picture in twenty over 24.6 (18 asked). At 480 x 258 one in twenty takes 18.5. Now and then a single one of 70 to 120 ms where the galaxy itself is made: that is the site's own.
4. **From 8 to 1.4 million less is black than asked:** 12 to 26 in 100 (50 to 60 asked) for this galaxy, which stands in a great knot. One in an ordinary place has 38 at 2.6 million and 59 at 1.3; the old one, the hollow and the dwarf over 70.
5. **The falling threads don't move.** They stand as at the moment they were made, and are made anew after a minute and a half of the hour.
6. **At a galaxy in a hollow the threads are faint:** hardly any matter is there to fall. A dwarf's last third is nearly empty.
7. **Its halo's weight goes by the galaxy's kind alone,** its age by the hour (young before 15:00, old from 31:00), not by its own life.
8. **Only two depths of cloth (4 and 5) are woven;** within a million light-years there is no cloth any more, so 6 and 7 were left out.
9. With the switch on the map itself is another from zoom 8 to 48: galaxies keep their size of zoom 8, about 4 cells, till they truly are that wide (as THE DARK BETWEEN had it).
10. **On the site's brown page the haze is a red veil** from 4 to 1 million light-years (`in-chrome.png`): the inks were set on near-black. It was made fainter by a third after that was seen; it may want less still.
11. **Not seen:** Firefox, Safari, a graphics card, the live site, a person's hand. The helper's memory isn't measured; the page holds some 80 to 150 MB of pictures.

## How
- **The galaxy pulls** (`toward-pull.ts`): its halo's weight lies in the web's own run at every step of the fall. What ends at a place has come some 90 million light-years on a bent way: a weight standing still left only a wake, so it rides the way the matter went.
- **Cold is thread, hot is haze** (`toward-haze.ts`): every part of a leaf shows by how little speed it lost (half at 100 km/s, gas of half a million degrees); the rest is in the haze.
- **The falling gas** (`toward-halo.ts`) weighs what the cloth gives up between 1.05 million and 450,000 light-years, by distance alone. It comes in some seven threads that split, fray and thin out; one torn stream for most galaxies, by the galaxy's own number.
- **The pictures** (`toward-make.ts`, `toward-pane.ts`): one goes straight in and out about one galaxy. So the helper draws and inks the cloth once each half doubling of the width, and the page carries the nearest by depth. The same for everybody, in as out. No new helper.
- **The wheel** (`toward-way.ts`) is `dark-between`'s, without its glow: 22 rolls from zoom 24 for a spiral. The map is 2 billion light-years wide (`MAP_LY`, commit ad529ba8b by itself).

## Proved (`Temp/check-omega-toward.cjs`, 337 s; its five planted faults each seen red with `--plants`)
| Claim | Found | The fault |
|---|---|---|
| Off: OMEGA's own cells | 0 differ, no file fetched; against `main` with the map's width: 0 of 465 pictures (`as-main.cjs`) | asked for all the same: 55,906 cells |
| 40 galaxies by dice, strands from at least two sides | all 40, two to sixteen | no pull: none at five of seven |
| Matter: thread, haze, falling gas | 0.987 of the run's own | hot cloth as thread too: 1.383 |
| In its place; no roll over 1.25 | 1.03 cells at most; 1.250 | today's leap: 218 cells |
| No picture under a third or over three times the last | 1.45 times | the web gone at once: 4.7 |

The first `strands` claim did not see its fault (any sky has fuller sides); it now asks for matter three times as thick close to the galaxy. The matter claim first stood at 0.45: thread and haze went by two measures of heat. The leaves alone hold 0.88 of what the run has, so they are weighed by it.

| ms a picture, rolling in | middle | one in twenty over |
|---|---|---|
| 384 x 216 | 6.2 | 13.5 |
| 480 x 258 | 11.1 | 18.5 |
| 600 x 323 | 15.9 | 24.6 |

## Changes in others' files
On `claude/the-web`, whose side stands. Mine there: `web-zoom.ts` (the pull handed in), `web-weave.ts`, `weave.c` (a part's heat without its neighbours', its cold share, how soft a ball's rim is), `web-throw.ts`, `web-still.ts` (those as options), `web-cast.ts` (`carry`: pictures that have their colours), `web-thread.ts` (one more question), `under-hairs.ts` (what it hangs on, for whoever goes on), `under-pane.ts` (`left`). Left out, each is as before. For the wheel: `sim.ts`, `dive.ts`, `survey.ts`, `web-door.ts`, `OmegaJourney.tsx`, and beyond the brief `pair-map.ts` and `light-way.ts`: without them galaxies that meet stand too large and the way to the next light is written over the way.

## And at the end
- `npm run verify` passes, here and in a fresh copy with its own packages (after `npx next typegen`).
- `check-omega-under.cjs`, `check-omega-out.cjs` and `check-omega-web-depth.cjs` hold on this branch.
- `drive.cjs`, the page in Chrome on mock data: 42 rolls in and home, no error; without the address none of the way's files. It showed two faults the benches hadn't: a picture's edge as a rectangle (mended) and the veil above.
- Not run: the whole suite of checks, `check-omega-seeing.cjs`, `check-omega-survey.cjs`.
