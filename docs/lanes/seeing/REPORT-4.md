# SEEING 4 B (WEIGHT): what changed, what to look at, what was proved

**Look at these, in this order** (all in `docs/lanes/seeing/`):

| Picture | What it shows |
|---|---|
| `web-three-strengths.jpg` | A: the web in three strengths, one moment |
| `dark-ages-natural-weight.jpg` | The solid dark matter: WEIGHT beside NATURAL at 5:30, 10:00 and 17:00 |
| `dark-matter-two-ways.jpg` | The two ways it was tried, and the one kept |
| `ground-natural-weight.jpg` | B: the ground, and orbit |
| `web-all-four.jpg`, `ground-all-four.jpg`, `eyeground-all-four.jpg` | The older sheets these changes touch, made again |

## A. The crowded web
A thread is now as strong as all that weighs round it, not only as thick as it is folded. A lone hair in a void sinks; one that runs into a knot comes up. Nothing is moved, bent or added.
The galaxies were thousands of white specks over it: each is now one small dim cell, and never darkens a knot.

**I would keep 2, MIDDLE**, and the branch has it. GENTLE is still busy. STEEP is quickest to read, but the web between the knots is nearly gone. To change it: `LEADS` in `cyclical/darksheet.ts` (the other two are in `Temp/SEEING/strengths.cjs`).

## The solid dark matter
Its **shape** is kept, not its grey picture. The two fought: the grey lay under the map as a second picture, and its lit and shaded sides are light, which WEIGHT has none of. In WEIGHT's own colours it is one map: a quiet violet body, with the heavy threads standing on it.
Switched to inside those minutes it shows after about a second and comes up from the knots over a few steps. NATURAL, GASES and HEAT never have a cell of it, before WEIGHT or after.

## B. The ground
Down on a world (under 1.15 of its radii from its middle; back above 1.2) WEIGHT shows what NATURAL shows, cell for cell. The corner says `WEIGHT: ALL ONE PULL DOWN HERE. SHOWN AS NATURAL`. The cloud decks of great worlds do the same. From orbit it is as it was.

## C. The cost
**The "3 ms dearer" was measured with the universe's clock stopped**, when the old picture has nothing to redraw. With time running, as on the site, WEIGHT's web was already no dearer in most views, and is now much cheaper. A cloud machine, ms a picture, middle value (`node Temp/SEEING/web-cost.cjs`):

| View | DOT SIZE | NATURAL's web (COLOURS MIX) | WEIGHT before | WEIGHT now |
|---|---|---|---|---|
| Web, 20:00 of the hour | 4 | 5.2 to 6.5 | 4.1 to 4.7 | 1.7 to 1.8 |
| The same | 6 | 2.4 to 2.8 | 2.7 to 2.9 | 1.0 |
| The same, a ten-minute cycle | 4 | 5.8 to 6.5 | 6.2 | 3.8 |
| Whole web at 10:00, solid dark matter in it | 4 | 4.3 to 4.5 | (none) | 4.0 to 4.7 |
| The same | 6 | 2.1 to 2.2 | (none) | 1.4 to 2.2 |

- **What a picture spent it on:** not mostly the laying. About 1.4 ms went on listing 18,000 galaxies, and most of the rest on asking every cell of the screen afresh. Both are mended. Laying the map is 0.5 ms a picture on average in an hour's cycle: 2 ms in about one picture in four.
- **Need the sunk threads be laid?** The thinnest patches no longer are, which makes a map about a quarter quicker to lay (34.5 to 26.4 ms, spread over many pictures). The rest must be: what weighs round a place is their sum, so leaving more out would dim the knots too.

**For the coordinator to time on the laptop:** CYCLICAL OMEGA, WEIGHT, the whole web (zoom 1) at 10:00 of the hour, DOT SIZE 4 and 6. It is the dearest view, with the solid dark matter in it. Then the same at 20:00.

## FEEDBACK.md, line by line

| Point | Done? | Where |
|---|---|---|
| 1. The solid dark matter switched on for WEIGHT's picture alone | Yes. On before the picture, off in the `finally` after it | `seen` in `cyclical/dive.ts` |
| 2. It draws itself, there after about a second; name the view to time | Yes. The view is named under C | `seeing/weigh-web.ts` (`bodyOf`) |
| 3. It reads with the map, not over it; both looked at, the calmer kept | Yes: its shape in WEIGHT's colours, not its grey picture | `dark-matter-two-ways.jpg` |
| 4. A claim, seen red first: never in NATURAL, GASES or HEAT, before or after WEIGHT | Yes, with deliberate breaks | `check-omega-seeing`, 14 |
| Pictures at 5:30, 10:00 and 17:00 beside NATURAL | Yes | `dark-ages-natural-weight.jpg` |
| A. Strength follows weight more steeply; three strengths shown; one chosen | Yes, MIDDLE | `web-three-strengths.jpg` |
| B. On a world WEIGHT is NATURAL and the corner says why; orbit as it was | Yes | `ground-natural-weight.jpg` |
| C. What the frame spends it on; whether the sunk threads need laying | Yes, above. At 10:00 it costs about what NATURAL's web does, not clearly less | C |

## Proof
The code proved is `53ded66e`, with `main` to `9d1eeef8` (AUTO DETAIL everywhere) in it. Only pictures and this report came after it. All of it ran on the cloud machine itself.

| What | Result |
|---|---|
| `npm run verify` (lint, tokens, typecheck, build) | Green |
| `check-omega-seeing` | Green: 92 claims, 53 deliberate breaks, each caught |
| `checks:changed`, all 179 | 176 green, 3 red, none of them this lane's (below). The seven that time themselves ran alone, all green |
| `same-sky` against `main`, WEIGHT off | All 1,576 pictures the same, cell for cell, in 27 scenes |
| `drive-seen-in` | All held: four ways, V, the press, a reload, motion off |
| `drive-settings-sheet` | 17 of 17 windows, 7 of 7 RESETs. The four SEEN IN keys looked at, at 1366 x 768: two rows, nothing cut |
| The drives on Windows | Green on `bf1af425`, several merges ago; not run there again |

**The three reds, run on plain `main` (`9d1eeef8`) as well:**

| Check | The same on `main`? |
|---|---|
| `check-floating-player` | Yes, the same message |
| `check-starfieldplus-descent` | Yes, the same message. It stops there, so what follows in it is judged on neither |
| `check-starfieldplus-grand` | Yes: 1 of 165, its 17 ms speed limit. Worst frame 20.0 ms on both, side by side on a busy machine |

**Mended by this last session:**
- **A black hole just born was drawn full size in WEIGHT**, while every other way of seeing grows it in. A fresh review found it. It now has the size it has grown to, with a claim and a break of its own. The three sheets with holes in them were made again.
- Joining AUTO DETAIL left `terrainAway` imported twice in `cyclical/dive.ts`. Git saw no conflict; the typecheck did.

**Two sessions worked on this branch at once.** The second session was still going, and pushed its own SEEING 4 B READY (`362db397`) at 23:34. It is joined here: it changed this report alone. Its times under C are kept.

**`main` has moved since** (`67042401`: BODY EDITOR B6 2, LAWS CHECK 2). It is not in this branch. Tried in a throwaway copy, it joins with no conflict; the typecheck, `check-omega-seeing` (92 claims, 53 breaks) and `same-sky` (1,580 pictures) are green on it. The rest was not run on it.

## Known, and left
- With time at x1000 the middle of the map moves in steps; at x10000 it stays coarse. Several universes side by side each lay their own map (read, not timed).
- `cyclical/darksheet.ts` began as a copy from `claude/dark-web-1222-6fb210` and is now this lane's own (`LEADS`).
- SPARKLE came to `main` switched off. It is light, so WEIGHT skips it. Nothing checks that yet, since nothing shows it.
- The check "WEIGHT's wind is NATURAL's" no longer has a deliberate break of its own: on the ground they are now one picture.
- Four throwaway branches of the fleet's are left on GitHub, `fleet/WEIGHT4B-*` and `fleet/WEIGHT4C-*`: the second session's; it could not delete branches.

**Not proved:** speed on Luke's laptop; the page as it is live.
