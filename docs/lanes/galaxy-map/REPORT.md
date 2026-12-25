# THE GALAXY'S MAP

`GALAXY_MAP.on` is **off**; `?galaxymap=1` in the address turns it on for one tab. NATURAL only.
**Look at first:** `galaxy-map-film.mp4` (12 s), then `STILL-1-SPIRAL.png` to `STILL-6-IN-A-MEETING.png`, `ON-THE-PAGE.png` (the real page, a window 2,400 wide), `ROADS-ALL-DOTS.png` (a galaxy nearly all single suns). `FIRST-AS-IT-WAS.png` is the map as it was taken over.

## What is not right
1. **Two in a meeting have no map together.** Gone into, a galaxy in a meeting has its own map; the other one is not drawn there, so nothing is said of it. The ride over the two never stands still, and this map never comes while anything moves.
2. **From farther off some names are missing:** where there is no room, an arm or the uncharted part stays without its name, though its dots are there.
3. **The view stops turning by itself while one rests here,** as long as one stays. A map can't be read on a turning picture. OMEGA left alone over a galaxy as a mere background therefore stands still.
4. **The great suns change as the galaxy ages.** Where the chart's own are burnt out, not born or have no room for a name, living suns of its roads stand in.
5. **A dwarf's map is thin:** often only its uncharted part and the ruler; some have the ruler alone.
6. **The doubled number of the ruler** was on the old page picture; it did not show in any page picture here. I did not find what caused it, so I can't say it is mended, only that it is gone.
7. **Neighbour galaxies are flat grey discs** on some pictures (the round one, the one in a meeting). They are so on `main` without the map; not touched.
8. **Not tried:** Firefox, a real hand on the wheel, a phone, larger type set in the settings. The gaming PC has not timed it.

## What you see
Rest at a galaxy: 0.8 s later its heart and great suns are named, then roads, two arms, the uncharted part, a ruler. A roll puts it out in 0.13 s. The pointer alone leaves it. A click on a name marks that sun, and the wheel goes there.

| Asked | Done |
|---|---|
| No word touches another or a line | words keep off words, roads, borders, rings, the site's own corner words and its dock. A sun's name is never across a road from it, nor nearer another ring. A sun whose name has no room is not ringed; the next one is |
| Roads one can follow among dots | both tried. Brighter, denser roads had to outshine the suns and were the loudest thing; now what lies beside a road steps back, and that is the calmer |
| Fewer things at once | at most five suns and two arms; one ring in place of two; the hatching a third thinner and paler, its border paler. No road close round the heart, and its name always right under it |
| Words easy to read at 600 x 323 | they grow with the window: 20 px as before in a small one, 29 px at 1,920 wide, 36 px at 2,400 |
| A map for each kind | spiral, round, dwarf, young, old: what is there. A wholly uncharted dwarf is told so in words, without a great empty circle. A dead one, or one not lit yet: none |

## Where I left the brief, and why
| Brief | Now | Why |
|---|---|---|
| Part 1 is the law, the glide to the post's middle with it | no glide | "the same pictures as `main`" by the same rolls can't hold with it. The map comes at two or three stops of the wheel instead |
| Only with the whole disc in the picture | its heart and two thirds of its rim | a galaxy followed from a sun at its rim hung over the edge however far one rolled out, and had no map at any distance |
| Same pictures as `main` while no map is there | so while one rolls. From 0.05 s of rest the view's own turn slows, and after a map it goes on from where it stood | see 3 above |

## Proofs: `node Temp/check-omega-galaxy-map.cjs`, and `--plants`
| | Result | Planted fault, seen red |
|---|---|---|
| 1. Off | 30 pictures, rests among them, cell for cell those of `313ac34c8` | switch on |
| 2. Never while anything moves | comes after 0.82 s, the picture then moving 0 cells; gone in 0.13 s; also by a drag and in HEAT; none on the way in | a view that turns on; a slow going; shown on the way |
| 3. Names at their things | five galaxies and an old one, three windows, every stop | mirrored; heaped; on lines; nearer another sun |
| 4. In and out | 90 pictures, sixteen rolls in and fourteen out, cell for cell as without it | the turn held while rolling |
| 5. Each kind | as above | a map for the dead; roads in a round one |
| 6. A click on a name | goes to that sun | a deaf name |

The turning plant is caught because then no map comes at all.

TIMES

OLDER

## For the coordinator
- `starfieldplus/posts.ts` holds only the switch and `POST`; `claude/galaxy-arms` has a larger file of that name: keep its `PATH`, `Low` and `HAND`, and `GALAXY_MAP` and `POST` from here.
- On the page: `bash Temp/galaxy-map/copy.sh <folder>` makes a throwaway copy that flies into a galaxy by itself; then `next dev -p 3977` there and `node Temp/galaxy-map/page.cjs <out>`.
- Files: `docs/omega-files.md`, "The galaxy's map".
