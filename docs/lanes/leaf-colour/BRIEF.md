# LEAF COLOUR: green follows the sun
Branch: `claude/leaf-colour`, cut from the newest `main`. Behind `GROWN.leaf` (new, in `terrain/grown/leaf.ts`), **off**. Small: one session, a lighter model will do. It waits for nothing and runs beside every other lane.
Luke, 2026-12-23, asked about plants nearly black under a red sun: **"is dark makes sense"**. He sees two stills beside each other, then it goes on.

**What he will see:** what grows is green under a sun like ours, dark olive to nearly black as the sun is redder, pale yellow-green under a hot blue one. Rock, sand, snow and water don't change.

**Why:** a leaf's colour is the light it leaves over. A red dwarf gives little that is of use, so a leaf there takes all it can. Under a hot sun blue light is plenty and strong; leaves take it and leave yellow and green. (Kiang and others, Astrobiology 2007: a fair guess, not a thing anybody has seen. They hold BLUE leaves for unlikely anywhere, so there are none, though the design once said so.)

## Build
1. **Count first:** of the worlds with greens (`kindsOn`), how many have a sun of heat (`World.sunHeat`: 0 red dwarf, 0.3 like ours, 1 blue giant) under 0.1, 0.1 to 0.2, 0.2 to 0.5, over 0.5. Put it in the report. If fewer than one in twenty would change to be seen, say so before going on.
2. **One table, one function** `leafOf(natural, sunHeat, palette)`, for GRASS, SAVANNA, FOREST, BOREAL, JUNGLE and WETLAND (TUNDRA half as much), in `paletteOf`'s 'natural' colours, before the world's own tint. First numbers, only from the site's dyes, smooth between:

| Sun's heat | 0 | 0.1 | 0.2 | 0.3 to 0.5 | 0.75 | 1 |
|---|---|---|---|---|---|---|
| Toward | near black, a breath of brown | dark olive brown | olive | as today | yellower, paler | pale gold-green |
| By | 0.72 | 0.5 | 0.2 | 0 | 0.2 | 0.35 |

3. **What else asks for a green:** the hued half of the palette (it takes its lightness from the natural one: right as it is); `read.ts` `fourInks` (its shaded tone is a share of the level one: keep a floor, see below); `true-colour.ts` (a world from afar is the colour it has near); `hue.ts`'s rule that an EYE world's ring is always natural green, and `FROM_RING` in `palette.ts`: the ring now follows its sun, and the hot middle keeps away from it by lightness where the ring has no hue left. Many EYE worlds have red suns: look at three.
4. **His eyes:** a dark wood must still show its shape. Lit, level and shaded tones of a leaf stay at least 1.35 times apart in lightness, level ground never under 0.13 of white's; woods and grass stay two tones where they are two today; a dark land stands out against its sea.

## Prove (each with a planted fault, seen red)
Off: `main`, cell for cell; STARFIELDPLUS always (`Temp/SPLIT-OMEGA/same-sky.cjs`). On: suns from 0.3 to 0.5 change nothing; no kind but the seven changes on any world; lightness falls all the way from 0.3 to 0; the tones' steps and the floor above on every world with greens; from afar and near the same colour (`true-colour`). `check-terrain-*`, the laws check, `npm run verify`.
**A fresh clone of the pushed branch, your checks run THERE,** before READY (`git add -f` for new files under `Temp/`). **A build with the switch ON:** `node Temp/switch-on.cjs GROWN.leaf <file>` (on `main` with SHIPPER's next push; till then by hand), `npm run build`, a start, then off again.
Time: a palette is made once a world: nothing in a picture. Luke's laptop bar all the same: 16.7 ms at 600 x 323.
**Pictures:** one sheet, three worlds (red, ours, blue sun) at orbit and low by day, before and new, large; on the readable ground.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md` first. Your own machine for every test, nothing on SERVER; never push `main`; no pull request; no database; no artwork by code. Only `palette.ts`, `hue.ts`, `read.ts`, `true-colour.ts` and the new file: DRIED SEA (`claude/dried-sea`) adds kinds in `palette.ts` and `read.ts` meanwhile, so keep your lines few and together. Push early. Red twice on the same thing: stop and report. Don't end your turn while a test still runs. Read `docs/lanes/leaf-colour/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/leaf-colour/REPORT.md`, short, with what looks wrong. Last commit's subject starts with exactly **LEAF COLOUR READY**.

# From the coordinator (2026-12-23)
- `Temp/switch-on.cjs` IS on `main` now: read its head.
- Push your first film or stills as soon as they stand, before the last proofs. Look at every one yourself at full size first.
- Luke's laptop: 16.7 ms a picture for everything at 600x323, DOT SIZE 5; a busy helper slows the page by a third there. Nothing may be worked out per cell per picture that the land could have kept.
- Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED. Feedback, if any, in this folder's `FEEDBACK.md` on `main`: look whenever you push.
- You land before DRIED SEA. Luke has said yes to dark leaves under red suns: "is dark makes sense".
