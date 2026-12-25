# The journey: feedback

## 25 December, 14:52Z: ride 1 (2026-12-25-1410) judged
A splendid tool: from now on everybody can see where the way breaks. On the way in, rolls 0 to 172: **44 as it shall be, 58 nearly, 60 not yet, 11 black.** Write these into `rolls.tsv` and the strip; in `beside.png` show the old mark beside the new still.

| Rolls | Mark | Why |
|---|---|---|
| 0 to 3 | as it shall be |  |
| 4 to 11 | nearly | loose powder, dimmer with every roll |
| 12 to 14 | not yet | the web goes out as one comes nearer |
| 15 | not yet | almost nothing; then another web, lying another way |
| 16 to 28 | as it shall be | the measure for every other web |
| 29 to 31 | nearly | white worms in the ropes |
| 32 to 37 | as it shall be |  |
| 38 to 43 | nearly | soft and dim; four rolls stand still |
| 44 to 47 | nearly | powder again beside 16 to 28 |
| 48 | nearly | violet to gold in one roll |
| 49 to 53 | as it shall be | the map |
| 54 to 57 | nearly | blue bands without light |
| 58 | not yet |  |
| 59 to 61 | black |  |
| 62 to 64 | nearly | the right thing, but drawn in loose strokes |
| 65 to 69 | not yet | strokes far apart, no thread left to read |
| 70 to 77 | black | a galaxy alone where its strands should be |
| 78 to 79 | nearly |  |
| 80 to 85 | as it shall be |  |
| 86 to 94 | not yet | light and arms go out; another picture at 87, 93, 95 |
| 95 to 104 | not yet | ten rolls of the same round glows and flat dots |
| 105 to 112 | not yet | a straight edge down through the band beside the heart |
| 113 to 117 | nearly |  |
| 118 to 119 | as it shall be | the dust disc |
| 120 to 126 | not yet | seven rolls of brown haze, no world to go to |
| 127 to 131 | nearly |  |
| 132 to 141 | not yet | the old blocky ball |
| 142 to 146 | nearly | before the paper map |
| 147 | not yet | the sky turns flat at once |
| 148 to 153 | nearly |  |
| 154 to 158 | not yet | flat greens to the horizon, no form, no scale |
| 159 to 164 | nearly |  |
| 165 to 173 | as it shall be | the bank |
| 174 to 181 | nearly |  |
| 182 | black | no ball at all |
| 183 to 190 | not yet | a third ball, by night; then haze |
| 191 to 192 | as it shall be | the dust disc from above |
| 193 to 194 | nearly |  |
| 195 to 199 | black |  |
| 200 to 203 | not yet | another galaxy than one went into |
| 204 to 209 | black |  |
| 210 to 212 | nearly |  |

**The worst, in this order:** 1. among the arms, 86 to 112: 27 rolls, four different pictures, not one arm. 2. From the map into the rope and to the galaxy, 58 to 77: black, then strokes, then a lonely galaxy. 3. The haze and the old ball, 120 to 141. 4. The country, 154 to 158.
**The best:** 16 to 28 in the web, 80 to 85 the galaxy whole, 165 to 173 the bank.

**For the next ride**
- **When:** as soon as `fly-the-land` has the line with the paper map in it, or `one-cloth` or `rope-to-galaxy` stand on `the-web`. Not before: nothing else would change the strip.
- `the-web` has moved on (0895f84d5: `one-more-roll` and `weave-page` are in); `the-sky` has `gas-world` in and keeps `near-ways` out, with reasons (its report). In your ride leave `near-ways` in: here the seams are wanted.
- 213 rolls have only 211 stills: two pairs share a name and one overwrote the other. Give each still its roll's number.
- Out again, let the ride go on until the whole web stands there, on a machine of its own if time runs out.
- `lit` counts the web's dark blue ground as light (roll 15 says 100): take what stands out from the ground.

## 25 December, 13:57Z: three lines, and who goes into which
**Join lines, not lanes.** Everything else reaches you through one of these:
| Stretch | Take it from | What will come through it |
|---|---|---|
| the whole web, into a rope | `claude/the-web` | `one-cloth` (one woven cloth, ONE roll: the CUTs in the web end with it), `weave-ribbon`, `one-more-roll` |
| rope to one galaxy | `claude/rope-to-galaxy` (first push 13:51Z; clashes with `the-web` in seven files: leave it out until its keeper has `the-web` under it) | |
| galaxy, suns, clouds, worlds | `claude/the-sky` from its first push on, instead of `near-ways` and `gas-world` one by one | `light-stays`, `nebula-near`, `near-ways` 2, `galaxy-map`, `galaxy-arms` and `galaxy-suns`, `true-worlds`, `torn-galaxy` (**not** `true-sizes-2` or `galaxies-meet-map-2`: both are stopped) |
| ball to bank | `claude/round-ground`, then `claude/fly-the-land` (dd490386d) | `land-record`, `ball-and-map`, `country`, `clouds-cheap`, `lit-rock`, `over-the-crowns`, `hand-on-the-land`, `record-alive`, `world-afar` |
Until `claude/the-sky` has pushed, go on as your brief says. A line that hasn't moved since the last ride is no reason for a new one.

## 13:55Z, 25 December: your films and stills stay on your branch
- **2026-12-25, for every lane: films, stills and measuring pages stay on your branch;** `main` gets code, checks and words (712 MB would have filled SERVER's disk). If a merge of `main` takes your pictures out of your folder: `git checkout <your last commit before the merge> -- docs/lanes/<your folder>`. The rule: `docs/lanes/README.md`.

## 25 December, 13:45Z
- **`claude/the-web` stands (1af031153).** Take the web from it. `claude/weave-ribbon` and the newest `claude/weave-page` aren't in it yet: its keeper joins them, you don't.
- It has **three ways of seeing the web, each with its own address**: `?journey=1` (from the shape inward), `=under` (under the map), `=out` (outside it). They are not one way yet, so the key can't simply switch all three on. For now: `?journey=1` opens its own web and every other stretch's switch; ride the web in its three parts, one after another, in one strip, and mark each change between them **CUT**.
- `claude/fly-the-land` 0fab6157f flies from orbit to the bank on the page: its report says how to open it, and that it opens at one fixed hour.
- `claude/near-ways` clashes with `claude/nebula-near` in three files; only the first is on your list, and that is meant.
- Don't wait for anything: the first ride may be ugly.
