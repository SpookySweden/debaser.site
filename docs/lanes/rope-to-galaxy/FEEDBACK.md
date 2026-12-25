# Feedback for rope to galaxy, newest at the foot. Read it whenever you push.

## 13:31Z: how wide the map is
**THE MAP'S WIDTH IS DECIDED: 2 billion light-years at its widest, a piece of what there is.** It stands in one place, `UNIVERSE_LY` in `app/lib/backdrops/cyclical/sim.ts` (93e9 today, to be 2e9); read it from there and write it nowhere else. **You make the change,** as a small commit of its own before your first push, so that it can also go live alone.
- **What it means for you:** the map's last zoom, 48, is then about 13 million wide at every hour (600 to 650 million today). Your way begins two or three rolls after it, and "The seams, How wide" in the brief is settled.
- **It must not move one galaxy.** Read in the code: the number is used for spoken distances alone (`view-ly`, `home-ly`, `ruler-ly`, the nearest galaxy, the surroundings, the light's way). *Claim:* places, lives and pictures of three cycles at five hours the same to the last digit with either number. *Fault:* a zoom or a place that reads it.
- **`POINT_B_LY` in `width-words.ts` stays 31e9:** that is the whole one can see, 93 billion at its widest, not the map. The corner then says `IN VIEW 2.0 OF 93 BILLION LIGHT-YEARS` at the whole map, and that is right; `ALL ... IN VIEW` no longer comes there.
- **Give it a true name** (`MAP_LY`) and mend its comment, which still calls the box the observable universe; the old name may go on pointing to it.
- **Checks that hold the old number:** `check-omega-one-story.cjs` (around line 191 it divides the universe's width by this number: take `distanceShare`), `check-omega-where.cjs` (a 93e9 of its own), `check-omega-light-way.cjs`. Mend what they say, don't loosen it.

## 25 December, 13:57Z: put the web's one line under you now
Your branch stands on `claude/weave-page` and joined `into-the-rope` by itself. `claude/the-web` (1af031153) has made that same join, otherwise: the two clash in seven files (`under-hairs`, `under-pane`, `web-cast`, `web-thread`, `web-zoom` and two kernels). `claude/one-cloth` builds on `the-web` from 13:55Z.
Merge `claude/the-web` before your next step; in those seven files **its side stands**, and you add only what a galaxy on its strands needs. Today that is one step's work; in a day it is not.
