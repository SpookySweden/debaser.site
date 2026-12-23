# SECOND SUNS, third session: two suns from the ground (2026-12-23)

**Last commit with both switches off: `c25db895`. The last one on the branch, SECOND SUNS 3 READY, has them on. One thing is NOT proved: the browser drive is red (below), so keep the switches off until it is green.** Nothing went to `main`. The branch is cut from
`claude/ground-and-clouds` (at 7a1def9c).

## To Luke first
- `two-sun-evening.mp4` (40 s): an evening on CY-38, a world born with two suns. Both are up, each with its own path of light on the sea; the first one sets, the
  sky goes red and the land dims under the second alone; then that one sets too.
- `two-suns-low-over-land.png`: both suns low over the land of DANEN-59.
- `one-world-lit-from-two-sides.png`: the same world from orbit. The bright side is the first sun's, the dimmer strip on the left the second's, the wedge between is night.

**How common: about one world in 20 that has ground was born with two suns.** (40 spirals: 1,440 of 28,176.) Over a day there, on average: 36% two suns up, 28% one,
36% night. It is really two kinds: a close pair rises and sets almost together, and a wide pair has long hours of one alone.

This shows with the switches OFF too, on worlds BORN with two suns.

## What it does
1. **The ground:** each sun lights its own side and its own slopes, in its own colour. Where only the dimmer one shines it is a dimmer day, never so dark that the ground
   can't be read. Clouds, the edge of the air and the sun's path on the sea go by both.
2. **The sky** takes its colour from whichever is up, and from both when both are. A sun's disc is its true size, which from most worlds is one or two cells, so it is the
   glow you see. The glow is smaller for a dimmer sun.
3. **Shadows:** the clouds' from the brighter sun, gone when that one sets. I tried a second set: it only made the land darker and busier, so it is left out.
4. **Moons** are lit by both now. **A ringed giant's shadow on its ring** (seen from low down) is filled by the second sun's light, dark only where neither reaches.
5. **A third sun passing a born pair:** the second light swings round from the one to the other as they change places, and its colour with it. No step.

## Something I found in today's sky, not touched
**With ONE sun, the sky flashes as the sun sets.** Just before it touches the horizon the sky has dimmed to 18 (of 255); a moment after it has set it jumps to 54, then fades
as it should. It is on `claude/ground-and-clouds` already (`globe.ts`, `duskLit`: nothing while the sun is up, half the sky's light the moment it is down). I was
told to keep one-sun worlds the same to the bit, so I did. With two suns it is mended; the same small change (`lowGlow`) would mend it for one. **Luke's or the coordinator's choice.**

And in my own bench, once, on both branches: one picture in some 200 whose top and bottom were of two different moments, with the world turned far faster than on the site.
I have not seen it at the film's pace, and have not looked for the cause.

## Proof (both switches off)
- **One sun is the same to the bit:** 210 pictures of the ground (seven kinds of world, orbit to low down, day, dusk, night, still and moving) and 26 of the 27 scenes of
  `same-sky.cjs`. The 27th, `pair`, is a system born with two suns, and is meant to change.
- `check-terrain-two-suns` (new): 12 claims, 20 plants, every one seen red. `check-omega-second-suns`: 24 claims, every plant seen red; two of its old plants had lost their text
  to other lanes' changes and are aimed again.
- STEADY holds under two suns, by the ground's own meter and limits: 1.4% and 1.2% of it changes a picture (1.6 at most).
- A fresh review found one must-fix (the ground could flash black for a few pictures as a passing sun first shines) and three smaller ones (no shadows under near-twin suns; two suns on
  opposite sides put each other out; a needless cost in the ring). All four mended, each but the last with a claim; the mends themselves were not reviewed again.
- `npm run verify` green. `checks:changed`: 152 checks, run four at a time (`CYCLICAL_SPEED=off`). Every `check-terrain-*` green again on the final code. Two are red, and red on `claude/ground-and-clouds` on the same
  machine too: `check-floating-player` and `check-starfieldplus-descent`. Two were red only while others ran beside them, and are green alone: `check-starfieldplus` (a time limit) and
  `check-starfieldplus-grand`. One was this change's: four plants of `check-starfield-terrain` had lost their lines; aimed again, all four seen red, the check green.
- With the switches ON: `check-omega-second-suns` green.

## The browser drive is red, and it judged nothing about the suns
`drive-omega-second-suns.cjs`, on GitHub's Windows computer (run 51232470025) and once here: 8 BAD both times, for one reason. **It never gets into its galaxy.** It rolls the wheel in
and stays out on the web, over empty sky, so there is no mark to click and no sun to look at. No errors on the page either time.
Red twice for the same reason, so I stopped, as told. What I know: the drive finds its galaxy by a copy of the web of its own, which it rolls along with the page, and the two no
longer agree. It last worked before HOME OFF changed where the page opens, and that is my guess at the cause, not checked. This session changed nothing in how you go into a galaxy (in `cyclical/` only
the two switches). Next: give it the way in that the newer drives use (`drive-omega-home-off.cjs`), then run it on this commit.

## To time (nobody can judge speed here)
Both in cycle 200, DOT SIZE 4, against a world of one sun from the same height:
- DANEN-59's first world (galaxy 1823694949), low over the coast at 1.008 with both suns up, and from orbit: the whole ground is worked out for two.
- MIRLUX QUOQUO's second world (galaxy 3825802327) at 1.03, under many clouds.

## Not proved
- Speed.
- A PASS and a CAUGHT sun in a real browser on this ground (the drive, above).
- A phone, and the other ways of seeing on a two-sun world. In HEAT the second sun gives light but no colour, since colours there are warmth. Read in the code, not looked at.
