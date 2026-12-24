# HOT DISC 2: report (24 December 2026)

**What you see now:** round a galaxy's great hole, thin dark strands lie between the hot ones. They bend with the ring and with the far side over the top, swell and thin, split and close again, and come apart in single dots long before they end. Close to the hole there are many; farther out few, then none. On the brown page they are a very deep brown, on the green one a very deep green, never black. On the side toward the hole the matter beside them burns brighter, where it comes toward you. No switch. Not merged, not live.

## What isn't right, or is close to a limit
- **The time is just inside the limit, with little room.** Facing the disc, over `main` before HOT DISC: the middle picture +3.6, +3.9, +3.9 and +5.1% in four runs (HOT DISC in the same runs +4.1 to +4.4%); one in twenty +3.0, -0.7, +2.6 and +8.7% (HOT DISC up to +6.3%). The other three views: middle +0.2 to +1.3%; one in twenty 0 to +2.6%, and +7.4% once, close before the hole. This cloud machine swings that much with the very same code. **Please measure it on the real machine before it lands** (command below). If it is over, take the outermost ring out of `RINGS` in `grand.ts` first.
- **The contrast is what the slabs gave as light, not as the screen's plain numbers.** As light sent out it is at or above the slabs in 9 of the 10 views, and 1% under in 05. As plain numbers (0 to 255) it is under them in 9 of 10, by up to 16 of 163: their darkest tenth was true black, and a lane may not be.
- **On the near-black page the lanes show least,** because the page is almost as dark as they are. There one sees them mostly by the light they part.
- **No lanes across the shadow itself:** the gaps between the streaks there are the shadow's own black, as before, so a lane stops at its edge.
- **"No straight run over 8" holds in the 54 drawings, not by proof.** Another view could show a 9.
- The film is 10 pictures a second in big dots, to stay small. Judge fineness by the stills. I haven't ridden the built page by hand; the stills come from the real code without a browser.

## Your four points of 11:33Z
1. No broad strokes: a lane is about a third of its ring at most, and where two meet they are over half of it for a tenth of the way round at the very most. Each swells and thins; three in four of the long ones split and close.
2. The farther out, the sooner a lane frays; the blunt hook on the right is gone.
3. Close up they are short and long, cross at a flat angle, and the bright runs through in gaps.
4. The bright edge is on the hole's side only.

Overall about six tenths as many dark cells as the middle strength had. The three-strengths pictures are taken out, since they show lanes that no longer exist; `LANES.deep` still turns the strength.

## What I decided
- A lane lies in one ring of 9 to 15 bands and goes round whole, at the pace of the ring's middle, so it never shears apart. All from one table made once by the hole's seed; smaller holes have fewer.
- Their ink: 30 in 100 of the page, with 3 in 100 of the matter's shade.
- **The suns' glow leaves lanes alone** (`bloom.ts`), as it does planets and the hole: laid over a lane it ended in blocky squares.
- What goes away from us gains no light beside a lane: with it, the side coming toward you was no longer twice as bright, which an older check holds.
- The stills stand a second in the view first, in all three columns: the jump into a view leaves its afterglow behind, which looked like a fault and wasn't one.
- What hides the sky asks once for two cells, not for each: a few single dots differ from HOT DISC.

## Proved
| What | Result |
|---|---|
| `node Temp/hot-disc-2/check.cjs --plants`, in a fresh clone | nothing black outside the shadow and nothing darker than a lane; straight runs: none over 7; no blunt end; the shadow, and STARFIELDPLUS, cell for cell; lanes keep their matter's pace; fewer round smaller holes; bright on one side only. Fourteen planted faults, all seen red |
| `node Temp/hot-disc-2/contrast.cjs` | the ten views, above |
| `same-sky.cjs`, `main` (with 1B) against this | 12 of 27 scenes change, the same twelve as HOT DISC's, all with a great hole in view: system, ground, giant, sun, heart, time, edit, crash, hands-in, old-width, follow, clouds. The other 15 are the same, STARFIELDPLUS's (plus, rush, high, hands, clicked, fly-by) among them |
| `Temp/hot-disc/check.cjs --plants`, `Temp/hot-disc-2/same.cjs --plants`, in a fresh clone | hold (the first now looks at the matter without its lanes) |
| `npm run verify`, in a fresh clone | passes. One run before it failed in the build because a Google font could not be loaded, which is not this code's |
| `check-starfieldplus-grand`, `-grand-speed`, `-omega`, `-portrait`, `-dots`, `check-cyclical-dive` | pass (`-dots` and `-dive` were red once, on time, beside other work; they pass alone) |
| `check-omega-laws` | passes: 726 cells, 710 hold, 16 red and known, nothing newly red |

For the coordinator: `node Temp/hot-disc-2/laptop.cjs` (a minute; `main` before HOT DISC, HOT DISC and this; `--view 1` the disc alone; `--same` how steady the machine is).

## To look at
`01` to `10`, SLABS · HOT DISC · THIS, each `-on-brown` and `-on-black`, 08 and 10 also `-on-light` (06 is 03's view, so those two pairs are alike). 03, 07 and 09 show the most. The film `three-side-by-side.mp4`, 20 s, 14.7 MB.
