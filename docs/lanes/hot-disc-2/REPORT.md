# HOT DISC 2: report (24 December 2026)

**What you see now:** round a galaxy's great hole, long thin dark strands lie between the hot ones. They bend with the ring and with the far side over the top, fork, thin out to nothing at both ends, and go round with the matter. Close to the hole there are many; farther out few, then none. On the brown page they are a very deep brown, on the green one a very deep green, never black. Beside them the streaks that come toward you burn brighter. No switch. Not merged, not live.

## What isn't right, or is close to a limit
- **The time is on the limit, not under it.** Facing the disc, over `main`: the middle picture +3.8 to +5.8% in four runs (HOT DISC in the same runs +4.0 to +4.2%), one in twenty +4.6 to +5.2%. In the other three views the middle is +0.7 to +1.8%; one in twenty was -1.4 to +9.0%, and there `main` against itself swings as much. **Please measure it on the real machine before it lands** (command below). If it is over: fewer rings in `RINGS` (`grand.ts`) is the first thing to give.
- **The contrast is what the slabs gave as light, not as the screen's numbers.** As light sent out, it is above the slabs in 8 of 10 views; views 01 and 05 are 1% under. As plain screen numbers (0 to 255) it lies under the slabs in 8 of 10, by up to 12 of 145: their darkest tenth was true black, which a lane may not be. Against HOT DISC it is higher by those numbers in 7, lower in 3 (01, 05 and 06, by 1.5 at most).
- **On a near-black page the lanes show least** (06, 09): the page is almost as dark as they are.
- **No lanes across the shadow itself:** there the gaps between the streaks are the shadow's own black, as before, so a lane ends at its edge.
- **`check-starfieldplus-grand` asks for a picture under 17 ms and has a hair's room here:** worst of a run 15.3 to 17.5 ms on this cloud machine, `main` 13.8 to 14.9. Its other 164 lines hold.
- **"No straight run over 8" holds in the 54 drawings, not by proof.** Another view could show a 9.
- The film is 10 pictures a second in big dots, to stay small. Judge fineness by the stills. I haven't ridden the built page by hand; the stills come from the real code without a browser.

## What I decided
- A lane lies in one ring of 6 to 12 bands and goes round whole, at the pace of that ring's middle, so it never shears apart. All out of one table made once by the hole's seed; a hole half as big has about two thirds as many.
- Their ink: 30 in 100 of the page, with 3 in 100 of the matter's shade.
- **The suns' glow leaves lanes alone** (`bloom.ts`), as it does planets and the hole: laid over a lane it ended in blocky squares.
- The stills stand a second in the view first, in all three columns: the jump into a view leaves its afterglow behind, which looked like a fault and wasn't one.
- What hides the sky asks once for two cells, not for each: a few single dots differ from HOT DISC. With the page not handed over, the 13 changed scenes were the same again.
- Of the three strengths (0.6, 1, 1.5) the middle one is in: the weak one hardly shows, the strong one makes stripes. It is `LANES.deep`.

## Proved
| What | Result |
|---|---|
| `node Temp/hot-disc-2/check.cjs --plants` | no black and nothing darker than a lane outside the shadow; straight runs: the disc 6 at most, the lanes one of 7 and one of 8; the shadow, and STARFIELDPLUS, cell for cell; the lanes keep their matter's pace; fewer round smaller holes. Twelve planted faults, all seen red |
| `node Temp/hot-disc-2/contrast.cjs` | the ten views, above |
| `same-sky.cjs`, HOT DISC 1B against this | @SKY@ |
| `Temp/hot-disc/check.cjs --plants`, `same.cjs --plants` | hold (the first now looks at the matter without its lanes) |
| `npm run verify`, in a fresh clone | @VERIFY@ |
| `check-starfieldplus-omega`, `-portrait`, `-dots`, `-grand-speed`, `check-cyclical-dive` | pass; `-dots` and `-dive` were red on time beside other work and pass alone |
| `check-omega-laws` | @LAWS@ |

For the coordinator: `node Temp/hot-disc-2/laptop.cjs` (a minute; `main`, HOT DISC and this; `--view 1` the disc alone; `--same` how steady the machine is). Step one, the time by itself, is `REPORT-1B.md`, commit 15a16c6cc.

## To look at
`01` to `10`, SLABS · HOT DISC · THIS (03, 05 and 07 show the most); `03`, `05` and `08` `-three-strengths`; the film `three-side-by-side.mp4`, 20 s, 14 MB.
