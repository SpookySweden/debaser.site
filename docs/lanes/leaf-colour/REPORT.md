# LEAF COLOUR: report

Built behind `GROWN.leaf` (`terrain/grown/leaf.ts`), **off**. Nothing on the site changes until it is switched on.
Stills (before and new): `stills-suns.png` (white, orange, red, blue sun; orbit and low), `stills-eye.png` (three EYE worlds).

## What you will see when it is on
- Red sun: grass goes olive, woods near black, the grass one step lighter than the woods.
- Orange sun: woods darken toward olive; savanna goes from tan to olive.
- Blue sun: growth is paler.
- White sun like ours (0.3 to 0.5): nothing changes. Rock, snow and the open sea never change.

## Look at these (what looks wrong, and what differs from the brief)
1. **Two things differ from the brief under suns under 0.3, both asked for in `FEEDBACK.md`.** On worlds painted their own
   colour (every red-sun green world is one), what lives drops that colour for the leaf's own, and **sand or desert that was
   painted green follows too**, because it reads as moss. And **water changes**: rivers, lakes and shallows move to 1.6 from
   the green in lightness (coming in between a sun of 0.3 and 0.2), so they can look paler than today.
2. Savanna and cold scrub drawn in the sand's natural colour (because there is more sand) do not darken on the readable
   ground. Moving them into the woods' colour made whole savannas flip to forest green between a sun of 0.30 and 0.29.
   Tan savanna beside water is told by its hue, not by the 1.6.
3. The 1.35 steps between shaded, level and lit hold on the readable ground. The plain ground (what is live while the
   readable switch is off) keeps the 0.13 floor, but its lit side on light kinds is under 1.35, as it is today.
4. Leaves stop darkening at a sun of 0.05 (`FEEDBACK.md`). Grass against woods on plain ground: closest 1.07, middle 1.26
   under red suns. On the readable ground: at least 1.2 on worlds painted their own colour under a sun of 0.1 or less;
   on natural-colour worlds they share one colour, as today, and the pattern tells them apart.
5. EYE worlds change little: their suns are 0.18 to 0.87.

## The count (THE universe, rocky worlds and moons with greens: 256)
| Sun's heat | under 0.1 (red) | 0.1 to 0.2 (orange) | 0.2 to 0.5 | over 0.5 |
|---|---|---|---|---|
| Worlds | 62 | 44 | 79 (48 of them 0.3 to 0.5: no change) | 71 |

Far more than one in twenty change. The feedback's count for Luke is **43 of 156 green worlds under a red sun**; it was made
another way. This table includes savanna and counts red as under 0.1: 62 of 256.

## Proof (on this machine; in a fresh clone of the pushed branch unless said)
- `Temp/check-terrain-leaf.cjs`: all claims hold; all 12 plants seen red (run in the working copy).
- Off: all 1240 rocky worlds' colours as `main` (8e606066); 20 drawn pictures cell for cell (`Temp/leaf-colour/frames.cjs`;
  `--plant` comes out unlike).
- The 12 `check-terrain-*` and true colour: 13 of 13. `npm run verify` (after `next typegen`, which a fresh clone needs).
- `check-omega-laws`: 726 cells, 0 off its known list. Run before the last change (12:21 feedback) and not again: that change
  only acts with the switch on, and off is proved identical above.
- Switched on (`Temp/switch-on.cjs GROWN.leaf`): builds, starts, 30 pictures, no error (it shows the web, not a world);
  true colour (afar as near), readable and snow checks pass.
- Time: a world's two palettes 0.13 ms off, about 0.31 to 0.37 ms on, once per world. Nothing per picture. Not timed on
  your laptop.

## For whoever switches it on
- `check-terrain-eye` claim OTHERS goes red when on (desert `s5p0` has woods under an orange sun): meant; pin again with
  `node Temp/eye-digest.cjs > Temp/terrain-eye-others.json`.
- `Temp/SPLIT-OMEGA/same-sky.cjs`: 26 of 27 scenes match; `edit` errors on `main` against itself too; its `--plant` crashes
  (its target line has moved); and it draws no ground colours (a large planted tint went unseen), so it proves nothing
  about them. Not mine to mend.
- DRIED SEA: in `palette.ts` and `read.ts` the new lines sit in `paletteOf`'s loop, `huedPaletteOf`, and a new `fourInks`
  that wraps the old body (now `inked`).
