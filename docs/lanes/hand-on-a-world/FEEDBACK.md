# FEEDBACK for A HAND ON A WORLD: three cures in the bench's laws. Take the newest `land.js`
On `origin/claude/planet-hand-1223-70f2e8` from b8c7b27a on. If you have ported the laws already, only these three differ; `L.cure` in `land.js` names them, `ditch.cjs` measures each alone.

1. **Slides across the corners too** (`slideCorners`). With rows and columns only, a poured heap was a diamond: it reached 0.72 as far across the corner as along a row, now 0.97. On your tiles a place therefore has eight neighbours, the four corner ones over a tile's edge and over a cube's edge as well.
2. **Mud goes by share, not by a fixed amount** (`slidePair`): damp over 0.6 of what the place can hold. With the fixed 500, soil thinner than a sheet could never be mud, and river banks are just that. Its slope is 270 now and not 230: hills that rain has grown stand at up to 256, and soaked ones would all have slid.
3. **A dry ditch closes** (`settleDents`): a place lower than the mean of its four neighbours by 48 or more, without water, is given soil by the highest of them. 500 deep and one wide goes to 225, a soft trough; a hollow 15 wide that somebody dug stays 500. It looks for dents and not for slopes, on purpose: a rule that moves soil down any slope would never let a tile fall asleep.

Together, with a strong river on rough ground: a bed 7.8 places wide and not 6.7, and 12 lone dents and not 33. No cost that could be measured.
**New fingerprint** of `test-land.cjs same`: 415848742 (Linux and Windows), in place of 1976440039.
**Two new claims** in `test-land.cjs laws`: a heap is round (plant: the corners off), a dry ditch closes and a wide hollow stays (plant: the closing off).

Worth knowing: a gentle stream on the bench spreads out and hardly cuts at all. If yours does cut straight lines on an even slope, look first at how smooth the ground under it is: water choosing among a few neighbours on an even slope runs in parallel lines, and a little roughness that turns it is worth as much as the mud.
A trap: a planted fault that no longer finds its line in the code ends in an error, and an error looks like the red you were waiting for. `test-land.cjs` now says PLANT NOT APPLIED and ends well, so that the run goes red.

# Later the same day: the order of strokes (a fault in the brief, step 6)
The brief says that somebody arriving first sees "all strokes added up as amounts". **Don't: amounts have no order.** Rain that had run off before a dam was raised then stands behind it as a lake, and vanishes when the exact land is ready. Measured on the bench (`order.cjs`): 1 unit of water when lived through, 500 when added up.
- **First seen on arriving:** only the solid things added up (rock raised and lowered, sand, stiffened lava, seeds), and the world's own rivers. No rain, no frost, no fire from strokes.
- **Then** the land lived through from the list, in the list's order, as you have it. Where that is long: a group of strokes without a ten second pause between them may be laid down as amounts, then 900 steps, then the next group. Never two groups at once. The last 12 minutes always step by step.
- Keep the end state in the browser with the number of the last stroke, so that coming back is quick.
- While the last 12 minutes are lived through, write down for each fire cell (4 x 4 places) when its answer to a fire changed: stops, soaked, burns. The one fire law reads from that what stood when a fire started.
- TAKE BACK: the land heals as if the stroke had never been. Scars from before the taking back stay.
**One claim more:** rain, a pause, then a dam: no lake behind it, on arriving and afterwards. (Plant: all added up at once.)

## 13:06Z, from the coordinator, on film-a.mp4: the hand is wonderful; Luke on the ground under it
Word for word: "the hand on the world film shows a lot of problems with the terrain, when zooming in a lot of structure changes and pops in, and seemingly the geography is not very intelligent yet". That is today's ground, not yours. But:
1. **No more films for him on today's ground.** The next one stands on `claude/land-by-rain-3` as soon as it is READY (the rivers and valleys there are the same from orbit to the ground): plan for it that heights come through one door you can stand on both.
2. **Your own part of the law ONE LAND AT EVERY HEIGHT:** what a hand made is seen from every height at which it is large enough, in the same place, and grows in; a lake of his that is there at 0.02 radii and not at 0.05 breaks it. Your claim, with a plant.
3. **TAKE BACK, and the key that puts a world back, are the one exception to cause before effect:** they mean "this never was", and the land heals as if the stroke had never fallen; scars from before stay. Settled.
4. This session ends with step 4, as the brief says: then HAND ON A WORLD 1 and the exact word for ready.

# The land never jumps under him (the coordinator, 2026-12-23)
"What he must never see is the land jumping under him while he stands on it." For step 6, whenever worked-out land takes the place of what is shown: on arriving, when a place comes to rest, when strokes are taken back.
1. Let in only the END of the working out, never the steps between.
2. Begin while he is still coming down.
3. Tiles outside the picture, behind a hill, or where the change is under one cell: at once.
4. Tiles he sees grow in: at most a quarter of a unit sheet a second, water and green with them. Under a tenth of a sheet: wait until he looks away.
5. The ground 16 places round where he stands doesn't move while he stands still. The camera's height goes with what is shown.
6. Nothing is let in within 32 places of a hand that pours.
The numbers are starting points, to be judged in the film.
**One claim more:** he stands still over land whose end state differs by two sheets: from one picture to the next no height moves by more than the speed in 4, and none within 16 places of him. (Plant: let in all at once.)

## 04:56Z, 24 December: the first session stands. **The second begins: steps 5, 6 and 7.**
**The laptop** (97bca2fd, 384 x 216; middle / one in twenty / worst, ms): untouched 7.1 / 9.8 / 13 · while he pours **11.3 / 16.2 / 53** · a step of the land 1.2 (aim 1.7). It holds. Every run has single pictures of 46 to 56 while pouring: find them (land that comes in from the helper whole?) and share them over several pictures, none over 33.
Order for this session:
1. The newest `main` merged in. The hitch above.
2. **ONE LAND AT EVERY HEIGHT** (Luke, of your film: "when zooming in a lot of structure changes and pops in"): a lake or a dam grows out of its place by the share of a sample it covers (`mean` in `shown.ts` keeps it), first a tint, then water; never from there to gone in one level. The claim at every height from 1.16 radii down.
3. Steps 5, 6, 7 of the brief, with what is written above about them: strokes worked out in their ORDER, never added up; a change counts only for what starts after it; TAKE BACK and the world's key mean "this never was"; the land never jumps under him, it eases over.
4. The store: two versions, memory and this browser (IndexedDB, BroadcastChannel). **No database, no table, no migration:** that waits for Luke's own yes.
5. Heights through one door, tried on grown land: `claude/lands-together` joins all lands (its BASE stands since 24 December). Don't merge it in; give the helper the grown pieces behind `GROWN.rain` if they are there, and say what it takes.
**No new film for Luke on today's ground.** Four stills for me at the end, and claims 6, 7, 8, 9 with their plants. `laptop.cjs` with everything in its own folder: the laptop's lane refuses a script that fetches a file from another branch or names an archive or film tool.
Last commit's subject: **HAND ON A WORLD 2 READY**, off.
