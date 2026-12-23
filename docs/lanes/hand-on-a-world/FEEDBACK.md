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
