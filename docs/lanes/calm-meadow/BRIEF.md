# CALM MEADOW: the valley's floor is one green, and what differs has a reason
**What one will see:** from 160 m and from 17 m the meadow is one calm surface. Straw stands on dry crests, sedge in wet hollows, each with a crisp, torn edge. Today yellow and green are smeared through one another.

**One thing only, into the one drawer.** Start from `origin/claude/round-ground` at its newest; branch `claude/calm-meadow`. No new drawer, no new land, no new ink. Read first: `docs/lanes/land-board/BRIEF.md` and its `FEEDBACK.md`.
**Yours:** in `app/lib/backdrops/starfieldplus/terrain/round/`: `words.ts` (`meadow`), `ground-words.ts` (`grows` and the light and dark waves after it), one small shared function; `Temp/check-calm-meadow.cjs`. Need another file? Say so in the report and leave it alone.

**KEPT, and this comes first:** the board's views of the bank up the river and of the river from close by don't change by a single cell. Also untouched: the river's bands (stones, gravel, sand), rock, snow, woods, shadows.

## 1. What makes the smear
1. **`meadow()` in `words.ts`** (all squares but the nearest) deals straw and sedge out by a noise in blotches of 24, 6, 1.5 and 0.4 m. The wetness only says HOW MANY, so straw lies in hollows too. Then `mix(mean, one, ... * 0.55)` paints each blotch only half, over a mean of all four: no edge, no reason.
2. **`grows()` in `ground-words.ts`** (near by) lets soil and wetness decide, which is right: straw at 0.36 and drier, sedge from 0.74. But first it shakes the wetness: by waves of 15 m (0.16) and 6 m (0.06), and by dice for every square of 31 cm (`0.3 * r1`). From the bank those are tufts, and good. From 17 m a square is five cells: salt and pepper.
3. **Light and dark waves** of 5 m, 0.9 m and 0.16 m over the grass, and tufts of 0.7 m over the straw, at full strength from every height.
4. **The two files don't agree:** one deals, the other decides. A straw patch seen from 160 m need not be there from 17 m.

## 2. The rule
One calm ink, and two that may break it:
| | Ink | Where |
|---|---|---|
| Fresh grass | the meadow's own, GRASS of `KINDS` in `one-ink.ts`, so that map and valley don't part | everywhere else: **75 of 100 cells of the open floor or more** |
| Dry crest | STRAW (near by DRY) | wetness 0.36 and under: old bars, terrace rims, thin soil |
| Wet hollow | SEDGE | wetness over 0.74: old arms, the foot of a slope |

Shade is the light's work and never an ink. HEATH stays where `grows` puts it. No paths, no trodden ground: nothing walks there yet.

## 3. How
1. **Decide, never mix.** The mean and the 0.55 go. `meadow()` asks the near file's own rule: wetness and its two waves, 15 m and 6 m, at the same places of the ground, and the two borders. **One function, called from both files,** so that a patch is the same patch from every height.
2. **The dice go with the distance:** the 31 cm dice (`0.3 * r1`, `0.26 * r2` for heath) and the small shift of place before them are whole under 3 cm of ground a cell, gone over 6 cm, eased between. What tears the border then is the 6 m wave: a few islands beside it, none strewn.
3. **The smallest patch is 8 cells across.** What is smaller takes the ink of what lies round it. (Reckoned: a cell is some 0.5 m from 160 m up and 6 cm from 17 m.) A wave comes in from 4 cells wide and is whole at 8, as `told` has it.
4. **Calm the waves by what a cell covers.** Over 6 cm a cell: the 5 m wave from 0.28 to 0.10, the 0.9 m wave from 0.5 to 0.2, the straw's 0.7 m tufts off. From 6 to 3 cm ease back. Under 3 cm all is as it is.

The strengths in 2 and 4 are a start and not tried. Change them if the picture asks for it, and say so; the rule and KEPT stay.

## 4. The proof (`check-calm-meadow.cjs`, over the board's own place)
| Claim | Planted fault that must turn it red |
|---|---|
| Views "bank up the river" and "river from close by": not one cell different | the waves calmed at every height |
| From 160 m the calm ink holds 75 of 100 cells of the open floor or more | the old dealing back |
| No patch of straw or sedge under 8 cells across, from 160 m and from 17 m | no smallest patch |
| No straw where the ground's own wetness is over 0.58, no sedge where it is under 0.52 (0.22 is the waves' whole room) | the old dealing back |
| A straw patch over 4 m wide seen from 160 m is straw from 17 m: 95 of 100 | two sets of borders in the two files |
| The open floor's mean colour moves by no more than 6 of 255 in any channel | straw as the calm ink |

If the last one can't be met, don't make it up with blotches: say what the mean is now. The meadow's ink in `one-ink.ts` is then measured anew, once, for map and valley together, and that is another piece.

## 5. How it is judged
**Your first push is a picture,** within three hours: the board's views from 160 m and from 17 m, last round beside now, at 600 x 323, in full size. With half-closed eyes the floor must be ONE shape. Then the check, then the whole board. One view that got worse and it doesn't go in.

## 6. Watch for
- **A floor of one single green** is right for this push, if its wetness is nearly even. What it lacks then are banks and old river arms in the land, not paint.
- **Even teeth:** where a border follows the net of samples it becomes a row of equal teeth. The 6 m wave must be told between the samples and not on them.
- **The change-over some 700 m up,** where a coarser wetness is read: no jump, neither in shape nor in light.
- **The 15 m wave** has no reason of its own; it stands for small rises the land's record doesn't hold yet. Leave it: taking it out would change the bank.

Everything is proved on GitHub's computers (`docs/sessions.md`, "The fleet"); none of it is a speed test. `REPORT.md` here: its first two lines are "Kept: ..." and "Better: ...", then what isn't right. Push early and often, read `FEEDBACK.md` here whenever you push. The repository is public: no names, no private paths, no quotes. No drawn artwork. Last commit: `CALM MEADOW READY`.
