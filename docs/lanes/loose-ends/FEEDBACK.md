# FEEDBACK for LOOSE ENDS (coordinator, 2026-12-23 00:49Z)

# 4. Landing at a world swings the view (new, and the one a person sees most; take it right after 2)
Found by the lane MARK AND GO on plain `main`, nothing marked: **a roll that ends a flight to a world swings the view 34 to 36 degrees in one picture as it lands, in 24 of 27 tries.** `keptAt` and `turnCamera` put the world's sun back on its cell at that moment. `Temp/check-omega-rolls.cjs`, rule 15, leaves that one frame out (on `claude/mark-and-go`), so no check sees it today.
**Wanted:** the flight ends looking where it was looking. Whatever keeps a sun on its cell takes over from the view as it stands, and eases, or doesn't turn at all. Then take the exception out of rule 15 (or write the claim yourself if that branch has not landed) and see it red without your mend.
It may well be the same cause as your number 2, the swing on the way out. Look at both before you mend either.

# ADDED 01:25Z, measured on the joined ground and clouds: two more are nobody's

# 5. Standing on a world, the whole ground changes colour in one picture
Cell `0.3/burning/out/cut`: 90 % of the picture at once, at picture 4 of 733, PLANET to PLANET. It is so on `main`, and the new ground (`claude/ground-and-clouds`, waiting for Luke) does NOT mend it, so the reason isn't in how the ground is drawn: look at what changes in the fourth picture after the wheel first rolls out (the tone the ground is given, the light, the rung or the detail it is drawn at). Do it on `main`; then try the same mend with `claude/ground-and-clouds` merged into a throwaway copy and say whether it holds there too.

# 6. What still moves on a world when paused
`0.3|0.45|0.72/.../world|ground/still`: 0.7 to 12 % of the cells, limit 0.5. Only find out WHAT moves, picture against picture, on `main` and on `claude/ground-and-clouds`, and write it down with the lines it comes from. `claude/one-world-clock` (nearly done) gives everything one clock and may mend it: try that branch too. Mend it only if none of them does and the reason is small.

# 01:56Z: leave number 6 (what moves on a paused world)
`claude/one-world-clock` takes every one of those cells off the list by itself; it lands before you. If you have found the cause already, write it down in your report and go on. Number 5, the ground's cut, stays yours (with the clock merged it is red on the way in as well). The clock also moves the `out/jump` cells to `0.3/young` and `0.45/burning|fading`: the same fault, look at both lists.
