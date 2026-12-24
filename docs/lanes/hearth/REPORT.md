# HEARTH, step 1: a galaxy seen from outside

**A film: yes. Live: not yet.** That everybody gets the same galaxy is proved here in Node only (proof 5). A real Firefox and a second machine are still to be asked.
`HEARTH.on` is off. Steps 2 and 3 are not begun.

**Look at first:** `hearth-film.mp4` (25 s, today left, HEARTH right), then the four `HEARTH-STILL-*.png`.

## Still wrong, or not known
1. **Speed is not settled (proof 6).** On this shared computer `main` itself goes over 16.7 ms a picture while rolling, and which side has more of those changes from run to run. The middle
   picture costs 0.5 to 3 ms more while both views are there, about 1 ms more when the galaxy is whole. The brief's "none that isn't on `main` too" is therefore **not proved**.
   The gaming PC decides: `node Temp/hearth/laptop.cjs`.
2. **Half way through the hand-over it is murky** (still 2, middle row): today's red and dark clouds hang as dim patches before the new disc. In motion it is about a second.
3. **Close to, the fires are smooth pink ovals.** One place of the maps is then several dots wide. From farther off they are right.
4. **Seen on edge nothing is new.** Under 7 degrees it is today's grey dots and two red clouds, all the way; between 7 and 12 a mixture. One gets there only by dragging the view down.
5. **The smooth first picture is another drawing of the same arms**: its lanes lie some three dots inside the line and its young light three outside (so `field.ts` deals them). When the gas
   arrives, the bright arms move by that much.
6. **Three-armed spirals are less exact**: where two arms nearly touch, one arm's gas can lie nearer its neighbour. All arms of a galaxy taken together are within one dot.
7. **A round one changes least**: a warm glow under the grains it has today. The ring round its black hole is today's and looks busy on the glow.
8. **Not looked at:** a galaxy in the middle of a meeting, a real page in a browser (only the engine was run there), the young ragged look of `HEARTH.png`.

## What you see
Rolling out of a spiral, grey dots give way to a gold heart, dark lanes, blue-white arms, rose fires and thin violet gas; rolling in, the same way back to today's view. A dwarf is a small untidy
blue cloud. Old galaxies turn from gold to red. Every sun you can visit stands where it stood. I looked at 13 spirals, 3 dwarfs, a giant and an old spiral; none was bad.

## Where I left the brief, and why
| Brief | Now | Why |
|---|---|---|
| Whole at 14 degrees, gone at 8 | 12 and 7 | OMEGA's own road looks down at only 13 to 27 degrees: at 14 some spirals would never be whole |
| Whole at half a radius from the gas, gone at a quarter | one radius, a fifth | The light changed by more than 5 in 100 a roll |
| A dwarf from `field.ts` | from its own grains | The field's shape is not where its suns are: it drew a smooth pink worm |
| The maps mixed, a new dress each tenth | both dressed, their colours mixed place by place in every picture | Mixed as numbers, a fire leapt by half its light |
| Five maps, and the gas's paths as a sixth | the paths are worked into the gas map | One map fewer to carry |
| `install()` from `same.cjs` in the helper | the gas's own files use no built-in sine or power at all | Same end, and `Math` is left alone. What comes from `field.ts` is rounded first |

- **The arms:** the gas piles up three to eight dots past the line the suns stand on, so its births missed them. The arms now pull a little earlier, and what is left is measured and laid back.
- **The smooth maps, the points and the heart's table are made with the galaxy, in pieces.** Made at first sight they were a hitch of 60 ms.
- The page's afterglow is off for HEARTH: the fires dragged red shadows at every roll.

## Proofs: `node Temp/check-omega-hearth.cjs`, and `--plants`
| | Result | Planted fault, seen red |
|---|---|---|
| 1. Off, as `main` | SAME_SKY | switch on |
| 2. Lanes and arms, ten spirals | gas within 1 dot of the line; the smooth maps within 2 of where the field deals them | arms mirrored |
| 3. In and out, three kinds | at most 4.3 in 100 a roll; every dot comes back | cut off at one roll (spiral, giant); a dress that lags |
| 4. The gas arriving | greatest leap 6.3 in 100 | maps swapped at once |
| 5. The same maps | same with the built-in sums shaken three ways, and at both ends of DETAIL; Node only | one `Math.exp` left in |
| 6. No new long picture | **not proved**, see above. The gas ran on a real helper thread in Chromium and came after 2 to 3 s | a drawing thirty times over |

**How 3 is measured:** what HEARTH ADDS to a picture's light, while one view hands over to the other. `main`'s own clouds change it by up to 11 in 100 a roll, and a galaxy that fills the window loses
light simply by growing small. Read as the whole picture's light, the 5 is broken by `main` alone.

**Hour one** (Chromium, the drawing alone, in turns): at the distances where it is drawn, 0.6 ms more than today's body at most. Under the limit of 2.

VERIFY

## For the coordinator
- On the gaming PC: `node Temp/hearth/laptop.cjs`, about a minute there (longer on a cloud computer), against 4f38e859, nothing fetched. The commit is this branch's last.
- `node Temp/hearth/browser.cjs [--kind dwarf|giant]`: the same in Chromium, with the helper thread; it needs `playwright`.
- The film again: `node Temp/hearth/film.cjs <folder>`. Which file does what: `docs/omega-files.md`, "A galaxy seen from outside".
- No pull request was opened: the other lanes here open none, and nothing may land before the owner has seen the film.
