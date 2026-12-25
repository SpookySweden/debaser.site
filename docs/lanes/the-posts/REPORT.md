# THE POSTS, round 1

`POSTS.on` is **off**. NATURAL only: in the other ways of seeing the map stays away for now.
**Look at first:** `posts-film.mp4` (30 s, one galaxy, straight out of the engine), then `POSTS-STILL-1` to `-4`, and `POSTS-DOTTED.png`: the same way in a galaxy that is nearly all single suns. `POSTS-ON-THE-PAGE.png` is the real page on its own brown, words in its own type (taken before DOTS AND GLOW came in: the disc has more suns now).
DOTS AND GLOW (`claude/dots-glow-edge-held`, its switch on) is merged in. So is its newest state (the dead suns' sparks): after that this lane's proofs, `verify` and five older checks (`omega-glow`, `-hearth`, `-hearth-ways`, `-hole-far`, `-mark-live`) ran again, all ok; the film, the times and `-rolls` are from just before it. `main` can be joined without a conflict.

## What is not right
1. **Rolling costs too much.** Up to 1.4 times `main`'s middle picture, up to 1.5 for one in twenty (table below): some 5 to 6 ms a picture instead of 4 to 5. At rest it is mostly cheaper than `main`. The first numbers I gave (nothing over 1.05 in
   the middle) were too kind: they came from three rounds a picture, and `main` is quicker once warm. Done to get here: a line of sight every four dots (five from 480x258 up), about 12 stretches a line, every second row in turn while the view moves, a shorter
   way when the march is all there is. Fewer stretches still save almost nothing and leave gaps. A line every five dots in the smallest window too is the next thing to try; it is coarser. The gaming PC has not timed it.
2. **It is not as steady as today's view.** The way gone very slowly, 960 pictures of 1,296 squares: squares that flash for one picture 128 (spiral 3) and 53 (spiral 0), squares that leap 200 and 115; today's view: 5 and 202, 70 and 3,531. In the film (900 pictures, quick
   rolls): 1,650 flashes and 1,918 leaps; today's view, the same rolls: 651 and 1,608. The whole picture's light changes by 3.69 in 100 at most between two pictures. Worst at 12.3 and 22.1 s, low in the gas.
   Low in the gas, what is near changes its shape a little as one goes by, instead of only sliding past.
3. **In a quick roll the near gas is coarser**, and for a picture or two one can still see level edges in it (film, about 12.5 s; far less than before).
4. **It is darker than the bench, but not as crisp as the goal.** Half way, inside an arm, it is an even blue-grey for a roll or two (film, 13 to 14 s). A line stands for four dots, and that shows.
5. **After the arrival comes a visible change:** one or two rolls nearer to a sun, or close to the heart, the gas gives way to today's dotted clouds. That way (posts 2 and 3) is not in this round.
6. **The suns one can visit, and the far stars, are not dimmed by gas before them.** They stand along the horizon as a bright band. Only the galaxy's grains are dimmed.
7. **Many great suns are burnt out or not born yet.** Where the chart's own don't shine, living suns of its roads stand in, so the map changes as the galaxy ages. A choice of mine.
8. **On a galaxy of many single suns the map's yellow roads are harder to follow:** both are dots.
9. **In the other ways of seeing** the lower path is flown too, with today's picture, and the map stays away. HEAT and GASES hand over more abruptly there: in HEAT one picture differs from the one before by up to 23 in 100. Not to be switched on for them yet.
10. **With the switch on, some older checks are red** (table below). Two of those reds were real faults and are mended; one small one is left: in 237 ways out to the web the galaxy once stood 3.03 cells beside its place, where 2.7 is allowed.
11. **A word may still touch a line of dots** where it stands on its own thing: `UNCHARTED` crosses its own border on the page picture.
12. **Not tried:** Firefox, a real hand on the wheel, two galaxies in a meeting, a phone.

## What you see
- **Rest at a galaxy:** the view glides the last bit; 0.8 s later its great suns and heart are named, then roads, arms, the uncharted part and a ruler. A roll puts it out in 0.13 s. The pointer alone leaves it.
- **Roll on:** the disc comes up, closes round, the heart sinks behind dust and comes free, low and gold. The same rolls back out go the same way.
- **A dwarf** may have no great sun: then only its uncharted part and the ruler are there. **A round one** has its suns and its heart.

## Where I left the brief, and why
| Brief | Now | Why |
|---|---|---|
| The post about 145,000 light-years wide | about 150,000 | at 145,000 the near edge of the disc was cut off |
| Whoever stops within two rolls glides to the middle | only who was coming to it, 0.6 s after the last roll, and not once the way down has begun | else a slow hand was pulled back at every roll: the post was a wall |
| A click on a name sets off | it marks the sun, and the wheel goes there | that is what a click on a sun does today |
| No blend mentioned | an eye that opens and closes a little | without it one roll into a bright cloud changed the light by 15 in 100 |
| | out over a galaxy the view no longer turns by itself | no map can be read on a turning one |

## Proofs: `node Temp/check-omega-posts.cjs`, and `--plants`: about a minute each here
| | Result | Planted fault, seen red |
|---|---|---|
| 1. Off, as before | 30 pictures, cell for cell, against this branch's ground (`e2e36f3d`: hearth-ways-main, main and dots-glow-edge-held) | switch on |
| 2. The map only at rest, only at the post | comes after 0.80 s, gone in 0.13 s; also with the pointer on the heart; motion off too; the bed carries nobody off | shown while rolling; shown on the way; a bed without its bound |
| 3. Names at their things | five galaxies, three windows; none overlaps, none on a road or a border not its own | names mirrored; names heaped; names on roads |
| 4. In and out | the way out within 0.14 in 100 of the way in, the same pictures; a roll changes the light by 4.7 in 100 at most (5 allowed). This is the galaxy drawn by itself, without the suns on top | the way back another one |
| 5. It closes | in a galaxy with all its dust: at the lowest point no square has a bare dot; the gas along some 420 lines within 1.7 in 100 of its true sum | five sheets (put into what the kernel is told, not into the kernel); no old light |
| 6. What one points at | does not move from its cell | the lower path without the turn |
| 7. Suns to visit | 650 in ten pictures: place, pointer and words as before | suns drawn aside |
| 8. No sticker on the disc | from outside, no red cell round a newborn sun one follows | the ring as large as ever (197 cells) |

**Found only on the real page:** with the pointer on the galaxy's middle, as most hands have it, no map came. Mended, and in proof 2 now.
**On the page** (Chromium, a local copy with mock data): 12 of 12 words of one galaxy placed, none on another, gone after a roll, no errors.
**Found only with older checks and the switch on:** beside a sun at the rim the soft bed carried one off, right out to the web; a press on a star near a great sun's rings marked the great sun; beginning in the middle of the way, the view jumped. All three mended, the first with a proof of its own.

## The feedback
| Asked | Done |
|---|---|
| Fewer words, none on another or on a line | nearest and greatest first; one with no free place stays away |
| Hatching half as dense | yes |
| The film on near-black, its jumps counted | yes, counted above |
| Words no larger than the site's own on the map | the size of a storm's name, 20 px |
| The orange galaxy like a sticker | it was no galaxy: the ring round a sun being born, the very sun one follows, which is never drawn small. Now it goes as one rises out; proof 8 |
| Level streaks in the near clouds | two causes, both mended: rows in turn, mended too late; and folds too fine for so flat a look, left out from there |
| Leaps at 2.05 and 2.15 s | no single leap: it is the glide to the post's middle. The change from picture to picture rises evenly from 0.2 to 5 and falls again, over half a second. Left as the brief has it; `BED.long` makes it slower |
| DOTS AND GLOW merged, a dotted galaxy looked at | yes: the way down has the galaxy's own gas, dust and glow, and the light that is no glow is in its suns, more and brighter ones |
| Times in all three windows | below: rolling is over the bar |

## Times
Chromium on a quiet cloud computer, five rounds a picture, this branch with the switch on against the same code with it off (HEARTH and DOTS AND GLOW on): how many times as long the **middle picture / one in twenty** takes. The bar is 1.05 for both; over it in bold.
| Window | Down | At rest among the arms | Up | At rest at the post |
|---|---|---|---|---|
| 384x216 | **1.18** / **1.47** | 0.61 / 1.00 | **1.26** / **1.48** | 0.91 / 0.97 |
| 480x258 | **1.27** / **1.24** | 0.90 / **1.16** | **1.38** / **1.43** | 0.93 / 1.00 |
| 600x323 | 1.00 / **1.23** | 0.65 / 0.94 | 1.01 / **1.22** | 0.88 / 0.94 |

Over the bar: the middle picture in 4 of 12 places, one in twenty in 7. No picture was over 16.7 ms on either side. The one command, `laptop.cjs` (plain node, all of it together, fewer rounds), says within the bar in all three windows (0.83 / 0.91, 0.81 / 0.94, 0.85 / 0.89): **it is kinder
than the page; trust the table.** It took 88 s here. Both were taken before the last change of two numbers in the look, which adds no work.

## The older checks, `POSTS` off
`npm run verify` is green, the build included. On the merged code `omega-glow`, `-hearth`, `-hearth-ways`, `-hole-far`, `-mark-live` and `-rolls` were run again, all ok (`-rolls` alone takes some 12 minutes). The others ran before DOTS AND GLOW came in. OMEGA's and the stars' own checks were run, not the site's whole suite. All are ok but these, and each of the first four is red on this branch's ground too:
- `nebula-live`, `slide`, `starfieldplus-descent`: not this lane's.
- `cyclical-dive`: a time limit (14.28 ms here, 14.26 ms on the ground, 12 allowed on this computer).
- `seeing`: its planted line stands twice in `dive.ts`, on the ground as well. Its run on the ground was cut off, so that one is read, not run.
- `cyclical` was once over its time limit and ok on the ground. `check-build-trace` was not judged.

### `POSTS` on (what the switch will meet; run before DOTS AND GLOW came in)
| Check | What it says | What it is |
|---|---|---|
| `omega-rolls` | a roll out did not undo a roll in, at the post | the soft bed: motion off, a roll within two of the post goes to its middle |
| | the galaxy 3.03 cells beside its place on the way out, once in 237 | open, see 10 above; with the switch off none in 24 seeds |
| `omega-mark-live` | a picture drawn twice is not the same; two unclicked runs differ | most likely the rows drawn in turn; the second not looked into |
| | an error; a flight that leaves the middle by 6 degrees | the check starts at other suns now: in one it has reached the web and asks for a galaxy, in the other it flies to a world on a quick orbit, with nothing of this lane's in play |
| `omega-hole-far` | the arrival is not today's | its old stand-in for the hole stands far enough out for the lower path; the hole itself is as it was |
| `omega-hearth`, `omega-hearth-ways` | pictures not as before, a dot leaps, HEAT jumps | they hold the galaxy to how HEARTH drew it, and see 9 above |

## For the coordinator
- On the gaming PC: `node Temp/posts/laptop.cjs`, about a minute, nothing fetched.
- In Chromium: `node Temp/posts/browser.cjs --screen 384x216` (and `480x258`, `600x323`). The film: `node Temp/posts/film.cjs <folder>`. Steadiness: `node Temp/posts/slow.cjs`.
- Which file does what: `docs/omega-files.md`, "The posts". The numbers of the look are all in `LOOK`, `posts-haze.ts`.
- `claude/hearth-ways-main` and `main` are merged in as of this branch's last merge. The first galaxy made takes half a second longer to get ready, in small pieces: a block of rough gas, made once a page.
