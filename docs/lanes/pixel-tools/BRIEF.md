# PIXEL TOOLS: outline, swap a colour, shift a hue, open an Aseprite file (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). ANIMATE is its drawing and animation tool, and since 2026-12-06 it has a PIXEL MODE. Luke, the owner, is an artist: all the site's artwork is drawn by him. He doesn't write code, has poor eyesight and judges by using it.
**His words (2026-12-06):** "i need the drawing feature in the site to have a very usable pixel art mode similar to aseprite, once its ready i will use it to make some artwork for the site." Live since: pencil, eraser, bucket, line, box, oval, select, lasso, wand, moves and flips, symmetry, tiled view, shading ink, dithering, palettes, export for a slot. `SPEC-pixel-mode.md`, "Left for later", names what is still missing against Aseprite. This lane builds the parts he would miss first.
House rules: `AGENTS.md`, `.claude/rules/core.md`, `.claude/rules/art.md`, `docs/design.md`.

# What he will see
In a pixel project, four new things in the menu, each with its key and its line of explanation:
1. **OUTLINE**: one press puts a one-pixel line in the MAIN colour round what is selected, or round the whole drawing when nothing is.
2. **REPLACE COLOUR**: every pixel of one colour becomes another.
3. **HUE, LIGHTNESS**: the colours of the selection, or of the drawing, turned and lifted together, seen while he drags, laid only when he says so.
4. **OPEN A FILE** also opens `.aseprite` and `.ase` files, with their layers, frames, timing and palette.

# What is there (checked on `main`, 2026-12-22)
- `app/lib/animate/pixel.ts` is the pure half: `CellSet`, `PixelMark`, `cellsToRuns`, `pixelHex`, `shadeMarks` (a recolouring of a set of cells: your pattern), `floatIntact`.
- `pixel-tools.ts`: `commitMarks(engine, target, label, marks)` lays marks as ONE undo step; `targetFor`; `planeBytes`. `pixel-select.ts`: `pixelSelection()`.
- `actions.ts` is the one list of everything a key can do; the menu, the remap screen and the cheat sheet read it. Each action has two sentences in `MENU_WORDS` (`AnimateMenu.tsx`).
- OPEN A FILE is action `file.open` (`actions.ts:199`), then `openFile` in `engine.ts` (about line 1244), which reads only ANIMATE's own `.animate.zip`.
- Nothing in `app/lib/animate` outlines, replaces, turns a hue or reads an Aseprite file today.

# What to build
**Tools (first, can ship alone).**
- OUTLINE: outside (as a start) or inside, with corners joined or open. It stays in the canvas, wraps round in TILED, and with SYMMETRY on comes out symmetrical if the drawing was. An empty drawing says so in one line.
- REPLACE COLOUR: from the colour under the pen or the MAIN colour, to SECOND or one picked. On this drawing, or on every frame of this layer, as ONE undo step; it says how many pixels changed. The swatch in the palette can change with it, if he says so.
- HUE, LIGHTNESS: hue, strength and lightness, each a slider and a typed number, seen live on the sheet. APPLY is one undo step; CANCEL and Esc leave every pixel as it was. Greys stay grey under a turned hue. Whole colours only: no blending, no new half-clear pixels.
- With a selection, only what is inside changes. A locked layer refuses, with the word why, as the pencil does.

**Aseprite files (second).**
- Read in the browser, in a new pure file `app/lib/animate/aseprite-file.ts`. RGBA, greyscale and indexed files; compressed, raw and linked cels; layers with their names, visibility and opacity; groups as folders; each frame's own time; the palette.
- What ANIMATE can't hold is SAID, never dropped in silence: a blend mode it doesn't have, tilemaps, slices, frame tags, unequal frame times (its shots run at one rate: hold a drawing for the nearest number of frames, and say when that isn't exact). One list, after opening: `OPENED, BUT: ...`.
- Over 512 to a side: the same question a big drawing gets today. A broken or huge file: a plain refusal, nothing lost of the open project. Every number in the file is checked before it is believed (sizes, counts, lengths, how large it unpacks to), with limits you state.
- It opens as a NEW project. Writing Aseprite files is not in this piece.

**Not:** indexed colour mode, custom brushes, tilemap layers, the phone, the server copy of drawings (built, switched off, another matter), any artwork: no sample drawings by code, beyond test squares inside a check.

# Whose code may be used (firm, `SPEC-pixel-mode.md`, decision 1)
Write your own. Small pieces may come only from MIT or Apache projects, with a comment naming source and licence and a row in `docs/animate-credits.md`. **Never open Aseprite's own source, LibreSprite's or Lospec's editor.** The file format's published description is what you read, and `ase-parser` (MIT) may be read to compare. No new package: the browser unpacks the data itself (`DecompressionStream`, as `zip.ts` does).

# Files
Yours: `app/lib/animate/` and `app/components/animate/` (no other lane is there today), `docs/animate-credits.md`, a line under "Left for later" in `SPEC-pixel-mode.md`, your checks and `scripts/drive-animate.cjs`. Not: `server-*.ts`, `share-*.ts`, `supabase-*.ts`; `app/globals.css` and the themes (`claude/theme-observatory`).

# Traps
- Every mark is kept as exact runs and replayed (`PixelOp` in `types.ts`). A drawing remade from its ops must equal the one on the screen, after undo, redo, save, close and open.
- The keyboard is nearly full: see `actions.ts` for what is taken. An action without a key is fine; one that steals a key is not.
- Colour sums go wrong at the ends (black, white, full red): round once, at the end, and test there.
- `DecompressionStream` wants the right wrapper for the data (zlib, not bare deflate): a file that fails only in one browser usually fails there.

# Proof
- `Temp/check-animate-pixel.cjs`, a new block for the tools, each claim seen red first on a planted fault: an outline of a shape with a hole, at the canvas edge, and under TILED; replace across frames as one undo; hue by 360 degrees gives back the same bytes; greys stay; nothing outside a selection changes. Plants: an outline that covers the drawing; an undo that takes two presses; a colour one step off.
- `Temp/check-animate-aseprite.cjs`: files made in the check, byte by byte, from the published description, one for each kind of colour, cel and layer; then every one cut short, with wrong sizes, and one that claims to be enormous: refused, quickly. If a real file with a free licence can be found, it is read too and its source named; if none can, say plainly that no file saved by Aseprite itself was tried.
- `node Temp/run-mock-drive.cjs scripts/drive-animate.cjs --only pixel,...` with your own new parts, on GitHub's computers (`node scripts/fleet.cjs NAME --os windows -- "..."`): each tool by mouse and by keyboard, live preview then CANCEL, open a file, draw on it, undo, save, open again.
- `npm run checks:changed`, typecheck, lint, tokens, build. One check: `npm run checks -- --names x.cjs`; without `--names` the whole suite runs. `ui-ux-auditor` over the new panel; a fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.
Luke needn't see it first: these are new keys in a menu, and nothing he has moves. Still put four pictures of the panel and the menu in `docs/lanes/pixel-tools/` and look at them yourself. Words large and plain.

# Done
A commit for each tool and one for the files. Branch `claude/pixel-tools`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database. Red twice for the same reason: stop and say so. If the files are too much for one session, finish the tools whole and say so. A line in `docs/STATE.md`.
The last commit's subject says **PIXEL TOOLS READY**. Your last message: the sha; how to reach each tool, in the words on its key; what an Aseprite file loses on the way in, in a list; each check with its result and the plants you saw red; what isn't proved.
