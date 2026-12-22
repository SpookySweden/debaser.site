# THE EDIT CARD, part B6: mass, size and density belong together (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots. In SANDBOX, inside a galaxy, a press on a sun or a world opens its card, where every number can be changed. Luke, the owner, doesn't write code, has poor eyesight and judges by looking.
**His words on the card (2026-12-12):** "when editing the mass of an object you loose track of it and its mass doesnt seem to even really change, need a rework to the body editing system to be almost identical to universe sandbox 2 in implementation with improvements wherever possible, much slicker ui". Built since: edits that stay on the rails, and the card itself (B5, live 32b5a4b2): tabs, one line a row, typed numbers and units, HOLD, AS MADE. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/design.md`, `docs/omega-files.md`.

# The goal
A change of mass is the most visible change on the card. **What he chose for this part:** should mass and size move together? "Linked, with HOLD (Recommended)": MASS up and the body swells, a sun also turns hotter and brighter; HOLD on SIZE changes the mass alone. Should a body change kind by itself? "Yes (Recommended)": a gas world past 0.08 suns flashes and becomes a small red star; a star starved under that goes dark; anything packed dense enough collapses into a black hole. The TYPE keys still force any kind.

# What is there already (`app/lib/backdrops/cyclical/edit-model.ts`)
`heldOf` and the `hold` word (SIZE or DENSITY held; DENSITY to begin with), `held` and `follows` on `Row`; a MASS edit already moves SIZE by the cube root unless SIZE is held. **Missing:** MASS has no HOLD; DENSITY is only worked out and can't be typed; a sun's heat doesn't follow its mass; no kind changes by itself; GRAVITY and ESCAPE aren't shown.

# What is wanted, in two steps (the first can ship alone)
**Step 1: linked numbers.**
1. Of MASS, SIZE and DENSITY exactly one is held at any time, and its row says so. Change one of the other two and the third follows, live while you drag. DENSITY becomes a row you can slide, type and give units.

   | Held | You change | What follows |
   |---|---|---|
   | DENSITY (to begin with) | MASS or SIZE | the other, by the cube root or the cube |
   | SIZE | MASS or DENSITY | the other |
   | MASS | SIZE or DENSITY | the other |

2. The held row can't be changed until another is held: dim, its keys off, with a word why.
3. **A sun follows its mass by this universe's own rule** (`makeUniverse` in `starfieldplus/universe.ts`: size 0.55 + 0.42 x mass, heat (mass - 0.6) / 2.6, 0 to 1) until you set SIZE or SURFACE yourself or hold one. A sun as made has a little chance in its heat: start from what it HAS and move it by the rule's difference, so touching MASS and putting it back changes nothing. Its row says it follows MASS. Under the rule's range it must still get smaller, not stop at a floor.
4. Two worked-out rows, dimmer: **GRAVITY** in g and **ESCAPE** in KM/S. From mass and size in Earths, gravity = mass / size squared, escape = 11.19 x the root of mass / size. The Earth 1 and 11.2, Jupiter 2.64 and 60, the Sun 27.9 and 618. A black hole has neither: it has REACH.

**Step 2: kinds that come out by themselves.**
5. A gas world at 0.08 suns or more becomes a star, small, red and dim, with one flash (`sb.flashes` in `powers.ts` has them already). A star under 0.08 suns goes dark and is a gas world. Not for rock, ice or metal: say in your report what they do up there. A white dwarf stays one.
6. Past the top of the DENSITY row a world or a star collapses into a black hole of the same mass. The top stands well above a white dwarf's density as the card shows it, so a dwarf never collapses by itself. Say the figure and why.
7. The line is crossed on the number, once, both ways, while you drag: no flicker, no pile of flashes. TYPE pressed by hand wins until MASS or DENSITY is next changed.
8. The card stays open on the same body with the same name; its line says the new kind; the camera keeps it.

**All of it:** `[ AS MADE ]` on any row, and `[ RESET ]`, give back the made numbers AND the made kind, to the last bit. What goes round it keeps its place and speed on a new path, as now (`refitChildren`). Mass is never made or lost by a change of kind. A silly number is held at the row's end, with the word why, as now.

# What is fixed
The card's look and size as B5 left it: these are rows in it, not a new layout. No new store, nothing saved. No UNDO, COPY, PASTE, NOVA or REMOVE (later parts), and no PAUSE key yet: another lane is making PAUSE stop a galaxy first.

# Files
Yours: `edit-model.ts`, `edit-type.ts`, `edit-words.ts`, `edit-slider.ts`, `InspectCard.tsx`, `OmegaInspect.tsx`, the block BODY EDITOR (B5) in `app/globals.css`, `Temp/check-cyclical-edit.cjs`, `scripts/drive-cyclical-edit.cjs`.
**`edit-live.ts` is shared with `claude/sandbox-faults`. You hold** `editLive`, `refresh`, `skyState`, `lookOf`, `railEdits` and `put`. **That lane holds** `take`, `resetLive` and a new field on `EditLive` for what a sun had grown by. Don't touch those; if RESET needs something of yours, say so. It also restates the RESET step of the drive (about line 218): leave that step alone and merge.
Two lanes that add new kinds of world (`claude/worlds-drowned-salt`, `claude/worlds-shattered`) each put a line in `makeEditState` and one in `cardOf`, beside EYE WORLD's: expect them. Many lanes are in `dive.ts` today: you should need nothing there. STARFIELDPLUS, the other background, must stay cell for cell as it is.

# Traps
- A world's mass has a scale of its own (`earthsPerMassOf`), so that it is as dense as what it is made of; a sun's is plain. Crossing 0.08 suns crosses from one scale to the other: the card's MASS must read the same just before and just after.
- A world's MASS row ends at 5,000 EARTHS and a sun's begins at 0.05 SUNS. 0.08 suns is 26,636 Earths: the row's end must let you get there.
- An edit that changes only looks stays on the rails (`isLookEdit`); a planet turned star does not. See that the system goes loose no more than it must.
- A system with two suns, a moon, a body you added, a sun that has swallowed: each once in the check.
- The drive depends on the sky's moment (`--at`, 0.4 unless told). One check: `npm run checks -- --names x.cjs`; without `--names` the whole suite runs.

# Proof
- `Temp/check-cyclical-edit.cjs`, a new section, each claim with a planted fault seen red first. Hold SIZE, MASS x2: DENSITY x2 and SIZE the same; each line of the table; a gas world at 0.081 suns is a star and at 0.079 is not, both ways, with one flash; past the top a hole of the same mass; GRAVITY and ESCAPE for the Earth, Jupiter and the Sun; AS MADE and RESET after every one. Plants: the held row moved; the line crossed one way only; RESET leaves the kind.
- `scripts/drive-cyclical-edit.cjs` in a real browser (GitHub's computers, `--os windows`): drag MASS on a sun and see it swell and change colour; make a gas world a star; hold, type, put back.
- `ui-ux-auditor` over the card; `npm run checks:changed`, typecheck, lint, tokens, build; `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`; a fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.
- You can't judge speed. Name the view for the coordinator to time: a sun's MASS dragged up and down with its system in sight, at DOT SIZE 4.
Luke needn't see it first: he chose it. Still put four pictures in `docs/lanes/body-editor-b6/`: the card on a sun, before and after MASS x3; a gas world just before and just after it lights. Look at them yourself.

# Done
Branch `claude/body-editor-b6`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database, draw no artwork. Red twice for the same reason: stop and say so. If step 2 is too much for one session, finish step 1 whole and say so. A line in `docs/STATE.md`.
The last commit's subject says **BODY EDITOR B6 READY**. Your last message: the sha; what a person sees on changing a sun's mass and a world's; the DENSITY row's top and why; each check and drive with its result and the plants you saw red; the pictures' paths; the view to time; what isn't proved.
