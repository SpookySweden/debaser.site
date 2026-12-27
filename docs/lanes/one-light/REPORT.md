# ONE LIGHT: report (26 and 27 December 2026)

A world seen from space is lit by one light, behind a switch that is on since 27 December 2026 (Luke: "Yes, put it live"): `ONE_LIGHT.on` in `app/lib/backdrops/starfieldplus/terrain/one-light.ts`. (Not to be mixed up with `Temp/ONE-LIGHT`, an older piece about galaxies.)

**What one sees with it on.** Day falls to night in four wide, flat steps that run straight across land, sea and cloud; the edges are a checker of dots. The night half is there, very dark and a little blue, where it was black. The air is a few dotted steps outside the edge in place of a thin white line. Coming down it gives way evenly to the ground's own light.

**Kept:** every coast, river, cloud and colour; everything from 0.18 radii down; gas worlds; HEAT.
**Given up on purpose:** the orange tint of clouds at the edge of night, and the thin white line round the ball.

## The rule
| | |
|---|---|
| Steps | by the sine of the sun's height: full day over 0.5, the next over 0.18, then the last by day; night along the line it always had (0.02 to -0.045). Dots 0.025 to either side of an edge, on the great edges only: round every small hill they were crumbs |
| A slope | leans the light by 1.3 times its own lean, at most 0.35 above level ground there, and takes the same steps; one that leans far to the sun by full day is a step lighter |
| Inks | day: a kind's own plain tone, a little toward its sunlit hue; open water its own alone. Night: a sixth of that and a breath of blue. The two between lie evenly. Lava glows as it did. The frozen sea has dots along the edges alone, and with `PALE.ice` on none at all |
| Clouds | the ground's own edges, paler; they go off into night blue, not into grey |
| Two suns | each gives its step, the brighter one is drawn; both at full day: a step lighter. Their colours are laid over after, as before |
| Air | falls by its height in four dotted steps; stronger the thicker it is, held back where its colour glares (a yellow or a white one at about half); brighter with a sun behind the world; at the least seven cells wide, less on a small ball; never whole ink, not even with the sun straight behind |
| The way down | whole from 0.75 radii up, none under 0.18 |

## Proved: `node Temp/check-terrain-one-light.cjs`, `--plants` (some two minutes each)
| Claim | Found |
|---|---|
| OFF: every picture is main's, cell for cell | 62 of 62: six kinds, three heights, half lit and by night, one sun and two, the plain disc, the readable ground, HEAT's inks |
| LOW: near the ground nothing is left of it | the same pictures as off |
| ENDS: a breath of it looks as none, all but a breath as all | at most 0.3 of 100 cells others |
| WAY: no picture on the way down leaps, unless it does so today | one sun 1.04, two 1.11, the readable ground 1.12 times its neighbours (today 1.05, 1.10, 1.07) |

Ten faults planted, all to be seen red. Read twice by a fresh reviewer: no must-fix; its eight points are in.

**The checks this can touch** (257, on GitHub's computers, on the last drawer code): all green but what is red on `main` too:
| Red | Here | On `main` |
|---|---|---|
| `check-record-alive` (SAME: its level 8; now and then PAGE, a time) | [run](https://github.com/SpookySweden/debaser.site/actions/runs/52074119622) | [the same squares and counts](https://github.com/SpookySweden/debaser.site/actions/runs/52073952045), [again](https://github.com/SpookySweden/debaser.site/actions/runs/52076277395) |
| `check-land-in-the-picture` (kept at home; run alone) | [run](https://github.com/SpookySweden/debaser.site/actions/runs/52075682154) | [in the same words](https://github.com/SpookySweden/debaser.site/actions/runs/52076144077) |

Kept at home, run alone and green: `check-starfieldplus-grand`, `check-cyclical-dive`. Two older checks (`check-terrain-broken-cloud`, `check-terrain-pale-ice`) plant their faults on lines that were rewritten here; they hook the new ones. The other nine kept at home were not run: they are red on `main` already, or need a build, the live site or the prepared land.

**Seven checks that pinned the light before it** (2026-12-27, once it was on):
| Check | What it was |
|---|---|
| `check-terrain-broken-cloud` | its claim holds with the light on; only its planted fault is weaker there, so that is asked with the light off, the claim both ways |
| `check-terrain-pale-ice` | about `PALE.ice`'s own toning: asked with the light off. New claim ONE: with both on the frozen sea has no dots. That was a fault of the light's, mended |
| `check-terrain-eye`, `check-terrain-shattered` OTHERS | seven of 22 worlds' prints renewed after a look; with the light off all 22 were the old ones to the bit (`Temp/world-light/pinned.cjs`) |
| `check-terrain-shattered` NIGHT | counted the air, lit from behind, as ground that glows: it asks the ball now. It showed that the ring began as whole ink: mended |
| `check-starfield-terrain` GLOBE | knows land and sea by the inks before it: asked with the light off |
| `check-starfield-ground`, two claims | the thin white line round the ball, given up on purpose: asked with the light off |
| `check-terrain-readable` | STEADY was real: on the readable ground nothing is dotted against the screen, and this light's edges were. Mended: plain edges there. NOON is asked with the light off (hills are faint under a high sun from space, on purpose), LINE by both |

**While one drags** (`Temp/world-light/steady.cjs`; cells that change from one picture to the next though the same ground is under them, off and on): visitors' ground nearer by 54 and 36 in 100 (ice, 1.3 radii), 51 and 25 (green, 1.45); the ball seen whole (1.9) 0.2 and 1.2, 1.8 and 2.4, 2.3 and 2.1.

## What it costs
The middle picture at 600 x 323 with the ball seen whole, in turns with `main` on one of GitHub's computers (`Temp/world-light/cost.cjs`):

| On against off, in 100 | desert | dyed | ocean | volcanic | ice | two suns | green | airless |
|---|---|---|---|---|---|---|---|---|
| | -1 | 0 | 0 | +1 | +2 | +2 | +2 | +4 |

Halfway down +4 to +7. **Switched off, this code still reads 2 to 6 in 100 over `main`** (0.05 to 0.3 ms a picture; main beside itself reads 0). The pictures are the same; why it is so is not known, most likely the engine makes less of a longer function. It began at 24 to 50 over with the light on. Not timed: the laptop, a real page.

## What isn't right
1. **Green worlds** gain least: many small clouds and lands still break the ball up. Clouds in large masses are another piece.
2. **Two suns** is hardly another picture; only its air is plainly better.
3. **Halfway down** the sum is over the bar of 5 in 100 in some rounds.
4. **The readable ground** (READ, off for visitors) has plain edges and goes into night smoothly; it has been looked at small only (`pinned.cjs`), not in full size.
5. **With `PALE.ice` on** (off for visitors) the frozen sea is a shade darker by day than its own light had it: that switch darkens the very tone this light starts from. Whoever turns it on looks at that first.
6. A world with its GROWN lands, or THIRST's bands, has not been drawn with it.

## How
- `one-light.ts`: the law and its tables. The drawer reads its dots (`ONE_DOTS`, `DOTS_UP`) and its clouds' inks (`CLOUD_DAY`) from there **on or off**: off, they hold what always was. So never fill them later than the inks they are made of.
- `globe.ts`: `one` is how much of it there is in a picture. `sReach` says for each sample which stretch of the day it is in: four alike and even, no dots between. An empty sample's `sTv` is how high its ray passes in the air, in the air's widths (-1: not known), so whole blocks of air are drawn between their samples (`airBlock`).
- `two.ts`: `levelTwo`, `slopeTwo`.
- Speed, for whoever comes next: a small call inside `sampleRow` can put one of the drawer's own functions out of the engine's inlining. Write it out.

## To see it
`Temp/world-light/`: `draw.cjs` then `sheet.cjs` (the eight worlds), `film.cjs` and `film.cjs --lay`, `cost.cjs`, `where.cjs` (which lines cost), `inks.cjs` (each ground's lightness), `ice.cjs` (the frozen sea, and worlds with the sun behind), `pinned.cjs` (other checks' prints). All by `scripts/fleet.cjs --keep`.
