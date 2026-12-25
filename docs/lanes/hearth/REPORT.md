# HEARTH, step 1: a galaxy seen from outside

**`HEARTH.on` is still OFF, on purpose.** The feedback of 14:43Z puts it on once four things hold. Three do. The fourth, the same galaxy in **a real Firefox**, can't be asked here: the download is
blocked on this computer. What it needs: `gasSteps(1870288055)` in Firefox must give the maps whose mark is `fc9f538afe7d63e4` (proof 5 prints it). Then the switch is one word in `starfieldplus/hearth.ts`.
Steps 2 and 3 are not begun.

**Look at first:** `hearth-film.mp4` (25 s, today left, HEARTH right), then the four `HEARTH-STILL-*.png`. Both are newer than the film the owner said yes to.

## Mended since the owner saw the film
- **The dwarf** no longer ends in a square: it frays and thins out, its births in it.
- **The round one's heart** is a smooth bright point with one dark dot, the hole. Its grains had cut the glow to pieces, and the page bent the glow round the hole as if it lay behind.
- **A spiral just met** begins faint and torn; the gas makes the arms.
- **The site did not build**, and the first `verify` found it: the helper thread's file led back to the one that starts it, and the packer went round for ever. Now a proof of its own (7).

## Still wrong, or not known
1. **Half way through the hand-over it is murky** (still 2, middle row): today's red and dark clouds hang as dim patches before the new disc. In motion it is about a second.
2. **Close to, the fires are smooth pink ovals**: one place of the maps is then several dots wide. From farther off they are right.
3. **Seen on edge nothing is new.** Under 7 degrees it is today's grey dots and two red clouds; between 7 and 12 a mixture. One gets there only by dragging the view down.
4. **Rolling costs 0 to 3 ms more in the middle picture** here, about 0.5 when whole. The gaming PC has not timed it.
5. **When the gas arrives the arms move** by some three dots: the field deals its lanes inside the line and its young light outside.
6. **Three-armed spirals are less exact**: where two arms nearly touch, one arm's gas can lie nearer its neighbour. All arms of a galaxy taken together are within one dot.
7. **Not looked at:** a galaxy in the middle of a meeting; the finished page in a browser with HEARTH on (it builds; the engine alone was run in Chromium); ragged young galaxies (`young` is not used:
   a young spiral is a grown one with paler old suns).

## What you see
Rolling out of a spiral, grey dots give way to a gold heart, dark lanes, blue-white arms, rose fires and thin violet gas; rolling in, the same way back to today's view. A dwarf is a small untidy
blue cloud. Old galaxies turn from gold to red. Every sun you can visit stands where it stood. I looked at 13 spirals, 4 dwarfs, a giant and an old spiral.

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
| 1. Off, as `main` | 25 pictures here; and `same-sky.cjs` against 481d8d64: 1,604 pictures in 27 scenes, all the same | switch on |
| 2. Lanes and arms, ten spirals | gas within 1 dot of the line; the smooth maps within 2 of where the field deals them | arms mirrored |
| 3. In and out, three kinds | at most 4.3 in 100 a roll (5 allowed); every dot comes back | cut off at one roll (spiral, giant); a dress that lags |
| 4. The gas arriving | greatest leap 6.3 in 100 (10 allowed) | maps swapped at once |
| 5. The same maps | same with the built-in sums shaken three ways, with the few great births (`great`) in, and at both ends of DETAIL; Node only | one `Math.exp` left in |
| 6. No new long picture (`browser.cjs`) | Chromium, all three kinds: none over 16.7 ms, HEARTH's worst 12.1. Only on a quiet computer: with others at work both sides go over. The gas ran on a real helper thread and came after 2 s | a drawing thirty times over |
| 7. The helper thread never leads back to what starts it | 13 files, none does | the ring put back |

**How 3 is measured:** what HEARTH ADDS to a picture's light, while one view hands over to the other. `main`'s own clouds change it by up to 11 in 100 a roll, and a galaxy that fills the window loses
light simply by growing small. Read as the whole picture's light, the 5 is broken by `main` alone.

**Hour one** (Chromium, the drawing alone, in turns): at the distances where it is drawn, 0.6 ms more than today's body at most. Under the limit of 2.

**Verify** in a fresh clone: green, and the site builds with HEARTH on as well. (It needs `npx next typegen` first and the kept fonts, as the fleet does it.)

**The older checks.** Off: 30 of 31 that read these files were green before the last mends; `check-omega-nebula-live` was red once on a time limit and is red now and then on `main` here too. On: 24 run,
two red. `check-cyclical-prefetch` measures memory and was green on another try with HEARTH on. `check-starfieldplus-portrait` counts the grains HEARTH takes the place of: its kit now holds today's body
with HEARTH off, and it is green both ways. **The whole suite was not run.**

## For the coordinator
- On the gaming PC: `node Temp/hearth/laptop.cjs`, about a minute there (longer on a cloud computer), against 481d8d64 (the main it stands on), nothing fetched. The commit is this branch's last.
- `node Temp/hearth/browser.cjs [--kind dwarf|giant]`: the same in Chromium, with the helper thread; it needs `playwright`.
- The film again: `node Temp/hearth/film.cjs <folder>`. Which file does what: `docs/omega-files.md`, "A galaxy seen from outside".
- No pull request was opened: the other lanes here open none, and the coordinator lands it.
