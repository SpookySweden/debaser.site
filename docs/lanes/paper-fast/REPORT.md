# PAPER FAST: the report

**The speed aim is met at DOT SIZE 5 and missed at DOT SIZE 4, so this is STOPPED, not READY.** At DOT SIZE 5 paper costs
at most 2.1 ms a picture more than the readable ground. At DOT SIZE 4 it still costs 2.2 to 5.6 ms more, and the ice at 1.5
radii takes 12.6 ms where 11 was asked. Everything else in the brief is done. `PAPER.on` is still off; nothing is on `main`.

## What to look at

- **`film-5.mp4`**: 25 seconds on film 4's path (green, sand, green at evening).
- **`eight-places-1.png`, `eight-places-2.png`**: eight places, film 4's code on the left, this on the right.

## What you will see

- **Walls keep their colour** as you move. Long bands are one clean ribbon, not pink, dark and pink again.
- **No slivers** of light one cell wide at the ends of walls.
- **Lakes in three soft sheets of depth.**
- **A tall wall's darker foot** grows up little by little as you come nearer; it no longer jumps.
- **Coming down, the land no longer changes all at once** as it begins to stand up (0.1 radii). In film 4's code 39% of the
  edges went in one picture; now at most 5%.

## The speed

Middle picture in ms, the middle of five rounds, all three timed in turns on this shared machine. "Own spread": the lowest and
highest the readable ground's own middle came out over the five. It moved by up to 3.6 ms, so take tenths lightly.

| DOT SIZE 4 | Readable | Film 4 | Now | Over readable, then and now | Own spread |
|---|---|---|---|---|---|
| Green 1.012 | 10.0 | 15.7 | 15.5 | +6.6 to **+5.5** | 8.8 to 11.7 |
| Ice 1.005 | 9.4 | 16.5 | 12.5 | +5.3 to **+3.0** | 8.8 to 12.4 |
| Green 1.03 | 9.9 | 16.4 | 13.7 | +8.2 to **+5.6** | 7.8 to 10.0 |
| Sand 1.01 | 11.1 | 17.8 | 14.4 | +7.0 to **+2.6** | 9.1 to 12.1 |
| Green 1.05 | 9.1 | 15.7 | 12.0 | +6.8 to **+2.6** | 8.9 to 9.6 |
| Green 1.3 | 7.5 | 13.3 | 10.3 | +5.9 to **+2.7** | 7.4 to 7.9 |
| Green 1.5 | 8.4 | 15.0 | 11.2 | +6.9 to **+2.5** | 7.7 to 8.9 |
| Green 2.2 | 7.7 | 13.9 | 9.5 | +6.4 to **+2.2** | 7.2 to 7.8 |
| Ice 1.5 | 8.6 | 16.7 | 12.6 | +8.0 to **+3.7** | 7.0 to 9.5 |
| Sand 1.5 | 9.9 | 14.0 | 12.9 | +5.5 to **+3.1** | 7.4 to 10.3 |

| DOT SIZE 5 | Readable | Film 4 | Now | Over readable, then and now | Own spread |
|---|---|---|---|---|---|
| Green 1.012 | 8.2 | 15.4 | 11.0 | +5.6 to +1.2 | 7.7 to 10.9 |
| Ice 1.005 | 9.8 | 11.7 | 8.6 | +2.6 to -1.1 | 8.6 to 11.9 |
| Green 1.03 | 8.5 | 14.1 | 10.8 | +5.6 to **+2.1** | 8.0 to 9.5 |
| Sand 1.01 | 10.8 | 14.3 | 9.9 | +4.7 to -0.9 | 7.8 to 11.5 |
| Green 1.05 | 7.6 | 13.9 | 9.4 | +6.8 to +1.5 | 6.8 to 8.1 |
| Green 1.3 | 8.1 | 10.8 | 7.3 | +3.0 to -0.8 | 7.3 to 8.4 |
| Green 1.5 | 8.5 | 13.2 | 8.3 | +4.7 to -0.3 | 8.2 to 9.4 |
| Green 2.2 | 6.3 | 10.0 | 6.8 | +3.1 to +0.3 | 5.9 to 7.1 |
| Ice 1.5 | 9.0 | 15.4 | 10.1 | +6.4 to +1.1 | 7.0 to 9.8 |
| Sand 1.5 | 10.1 | 15.4 | 9.5 | +5.1 to -0.6 | 10.0 to 10.8 |

The differences are the middle of each round's own difference, so they are not always the columns subtracted. The laptop's own
times are still to be taken.

### Where the time goes (ms a picture, DOT SIZE 4, with all each part calls)

| Part | Green 1.5 | Ice 1.5 | Green 1.012 | Green 2.2 |
|---|---|---|---|---|
| The rays and samples (`sampleRow`) | 2.05 to 1.35 | 2.04 to 1.46 | 1.65 to 1.00 | 2.16 to 1.14 |
| Heights, light, kinds (`paperHeights`) | 3.67 to 2.77 | 3.54 to 3.02 | 2.77 to 3.04 | 2.54 to 1.81 |
| Painting the sheets (`paperBlock`) | 5.87 to 4.28 | 6.65 to 6.18 | 6.95 to 5.61 | 3.91 to 3.28 |
| Shadows and the ground ahead (`paperAhead`) | 0.87 to 0.37 | 0.81 to 0.37 | 0.66 to 0.39 | 0.78 to 0.25 |
| Walls (`paperStand`) | none | none | 1.68 to 2.52 | none |

The first number is before anything was changed. Every function: `profile-before.txt`, `profile-after.txt`.

### What was done

- Samples stand six cells apart everywhere (they were four or five).
- Open water and flat sheet are painted by the row or the block; only cells near an edge work a slope out.
- The readable ground's own shading is no longer worked out underneath paper.
- A tile's shadows are worked out a row at a time inside a fixed share of the picture, and not again until the sun has moved
  them about a cell.

### Why it stops here

- What is left is spread thin: painting land cell by cell on the ice, and low down the walls. The calmer walls themselves cost
  about 0.8 ms, and the dunes' shaded sides, read at every sample near the ground, some more.
- Samples seven cells apart at DOT SIZE 4 were tried: about half a millisecond saved, and the ice went over its flicker limit
  (7.33% against 7). Taken out.
- **Not tried:** moving last picture's cells over. It could save the most, but edges would shift by up to half a cell every
  other picture, and that is the blinking this lane was asked to remove. It is the coordinator's call.

## What blinks, measured

| | Film 4's code | Now |
|---|---|---|
| Wall columns that change tone in a picture, the sun standing (worst of five views) | 1.31% | 0.13% |
| Wall columns with a sliver one cell wide (worst of three) | 0.24% | none |
| Edges that go in one picture coming down (worst) | 39% | 5% |

**The ground as a whole does not flicker less.** Coming down it changes 5.9% (green), 7.0% (ice) and 6.2% (sand) a picture;
film 4's code 5.3, 6.5 and 5.7. Ice stands exactly on its limit of 7. The wider samples are the price. Sand's worst picture is
better: 14.5%, from 19.9%.

## The page's download

The bench's looks (`ground-looks.ts`, `ground-style.ts`) are out of `app/` and in `Temp/ground-styles/`, where their tools
still draw the same picture. All the site's scripts together, before packing: 13,214 KB with them, 13,191 KB without, 13,149 KB
on `main` as it was then. That is the whole site's scripts, not one page's.

## What was proved

On this code, but where it says otherwise:

- **`check-paper-land`:** all claims hold, all 15 planted faults red. Faults 2 and 5 had to be aimed anew at the new code;
  fault 5 is now a different one (a grain under each cell), because the old one no longer made crumbs.
- **`check-paper-fast`, new:** the work counted, the sun, tones, slivers, the rise, the lake. All hold, all 8 planted faults red.
  Tones, slivers, the rise and the lake were seen red on film 4's code first.
- **`npm run verify`** passes.
- **Switch off:** 788 pictures in 11 scenes the same as `main` cell for cell, six of the scenes STARFIELDPLUS. The other scenes
  of that tool were not run: all of them together ran out of time.
- **The 11 terrain checks and the laws check** pass. They were run before the last change, which touches `paper.ts` only.

Not done: a run in a real browser, `checks:changed`, a review by a fresh pair of eyes, or pictures of HEAT, GASES and WEIGHT.
`main` was last merged in at about 09:10Z; it has moved since.

## Still wrong

- On the sand, two thin shaded stripes at the lower right break into dashes (film 5 at 13 s). Film 4 had them whole.
- The second peak behind the lake is lit where film 4 had it in shade.
- A few short pieces of another colour are left along the far lake wall.
- Of film 4's list, these were not touched: pointing at the ground, glints from a second sun, moonlight, a tilted camera.
