# SOUP FAST: the same soup, its own part five times cheaper or more from beside a star, and half or less on the map

Branch `claude/soup-fast`: `claude/soup-3` with `main` as it stood at be92e40c. **The soup is off** (`SOUP.on` false in `soup.ts`): it goes on only with Luke's yes.

## Look at these
`pair-map.png` and `pair-inside.png`: 3:09, 3:34, 4:43, 4:48, 4:52 and 4:54, old on the left, new on the right. I can't tell them apart. Softened as an eye takes the dots, they are 0.1 to 0.6 of 255 steps apart in the mean, and at most 4.2 in 99 of 100 cells.

## Before and after
A whole picture in ms on my machine (no graphics card, about the laptop's speed): 1920 by 1080, DOT SIZE 4, DETAIL HIGH, ten minutes a cycle. Old and new timed in turns, five runs each, the middle run; in brackets, what 1 picture in 20 is slower than.

| | `main` | soup before | soup now | the soup's own part | asked |
|---|---|---|---|---|---|
| Map 3:09 | 5.3 (10.2) | 16.9 (24.4) | 10.5 (18.7) | 11.0 to 5.2 | a half |
| Map 3:34 | 5.7 (9.2) | 14.1 (20.2) | 8.3 (14.4) | 8.0 to 2.7 | a half |
| Map 4:50 | 2.1 (4.5) | 16.4 (25.7) | 8.9 (12.7) | 13.4 to 6.8 | a half (just) |
| Beside a star 3:34 | 3.0 (4.9) | 33.9 (49.6) | 8.3 (13.0) | 30.5 to 5.4 | a third |
| Beside a star 4:47 | 3.5 (5.9) | 66.2 (94.4) | 11.0 (17.8) | 62.5 to 7.5 | a seventh |

- **The middle picture is at 11 ms or under everywhere.**
- **The slow pictures are not proved.** At 3:09 and 4:47 1 in 20 was over 16 ms here. This machine is shared and its speed wanders: `main` alone doubled too, and in a quieter spell the same two were 12.0 and 11.5. Only the laptop can say.
- **For the coordinator to time on the laptop:** the same five places, with `SOUP.on` true.
- Turning the head: 12.4 at 3:34 and 9.3 at 4:47 (one run).

## What was done
- **From inside, a coarse net.** Where one looks is worked out every eighth cell, and again only when the way you look changes (riding a world it changes every picture). Each field is read every other cell, the softest every eighth, with a smooth curve between. Edges, lips and dots stay a cell fine.
- **No work twice.** Once the colours are loose, and once the sound has stopped, their fields are kept, not made again.
- **Cheaper cells.** Colours are mixed in whole numbers; a small list made for every second cell is gone; the warm light is looked up in a table; the dots of light keep their directions.
- Not needed: helper threads, making the soup over several pictures, fewer dots, the sky's saving steps.

## Proved
- **No swimming, no jump:** 24 pictures in a row, the head turning and then stopping, at 3:34, 4:43, 4:47 and 4:52: new stays as close to old in every one. Alike too near both poles, at DETAIL LOW, through GASES, and on a smaller and a larger screen.
- **Soup-3's own checks pass**, and all seven of its planted faults are caught. Four of those had stopped matching the code before this lane, so they planted nothing; mended.
- **A new check, `Temp/SOUP-FAST/work.cjs`,** counts what is worked out a picture. Each of seven savings was taken out in turn, and each was caught.
- **Outside 3:00 to 4:58, soup on:** 890 pictures the same cell for cell as with it off, so from 4:58 it is today's web.
- **Soup off:** 1,604 pictures of STARFIELDPLUS and OMEGA the same cell for cell as `main`.
- **`npm run verify` passes**, soup off. **The laws check passes**, soup on (709 cells hold, 17 red and already known).
- **Changed checks, soup on: 146 of 150 pass.** The four that fail also fail on `main` on this machine: `check-floating-player`, `check-starfieldplus-descent`, and the speed limits in `check-starfieldplus` and `check-starfieldplus-grand`. The whole suite wasn't run (it says FULL RUN DUE). With the soup off, the six checks that know of it pass.

## Not proved
- It was never looked at in a browser with the soup on: the pictures come from the site's own engine. Swimming was judged by numbers, not by a person watching.
- No second reader reviewed the code.
