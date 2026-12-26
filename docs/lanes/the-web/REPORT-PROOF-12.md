# THE WEB'S PROOF 12: THE WEB GOES ON, in a real browser

Branch `claude/the-web-proof-2`: 4d8de8507 with `claude/the-seam` 562adbe49 joined. Only checked; no file of the site is changed. One container, four processors, 16 GB. No speed is claimed from it.
**Still being measured.** What stands here was seen by 02:26Z.

## First, what isn't right
1. **Threads stand double in 523 at 346 million light-years** (hour of 30 minutes, minute 10.2, after 25 s of rest). `stills/proof-12-threads-double.png`: left after 4 s, right after 25. Every thread is there twice, some ten cells apart. At that moment depth 1 was of a chain begun anew (minute 9.66), depths 0 and 2 still of the one before (8.23), and two pictures lay over each other. Seen once in two runs; whether it passes or stays isn't known yet. By the code it is `under-pane.ts` (a chain comes depth by depth) with `web-near.ts` (how the pictures are laid over each other).
2. **When a chain's minutes run out, a new one is asked for before the leaves one is looking at.** `under-pane.ts`, `ask`: `if (minute > first.until + 0.25 * ...) return anew()` stands before the leaves of the depths in the picture. In 523 (hour of 60) the chain of minute 14.9 runs out at 15.8, and at 131 s depth 4, the one in the picture, waited for its leaves behind `patch 1 anew`.

## Point 1, so far
It **asks and gets on**: the old standstill after 90 s didn't come in either run, up to 250 s. **At 316 million in 523 the depth is laid after 14 and 16 s** (hour of 60, minute 15.7; two runs), so the "never" isn't there in that hour. In the hour of 30 minutes it was not laid within 25 s at 346, 275, 100, 30, 10 and 4 million: there the hour turns quicker than one helper fills a chain.
**These lateness numbers don't count yet:** two pages ran side by side on four processors, and both slowed the one helper. They are being asked again, one page alone.
`stills/proof-12-in-523.png`: 316, 100, 30 and 10 million, hour of 60.

**Not yet seen:** two whole turns of the chain, universe 500, the way out past the whole map; points 2, 3 and 4.

Tools: `Temp/THE-WEB/proof-goes-build.cjs`, `proof-goes.cjs`.
