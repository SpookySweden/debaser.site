# PIXEL TOOLS: what was built, what was checked (2026-12-23)

On branch `claude/pixel-tools`. Not merged to `main`, so not on the site yet. No database change, no new package, no artwork.

## How to reach each tool (in a pixel project)
| In the menu | Key |
|---|---|
| OUTLINE | SHIFT + P |
| OUTLINE GOES: OUTSIDE / INSIDE | menu only |
| OUTLINE CORNERS: OPEN / JOINED | menu only |
| REPLACE COLOUR | SHIFT + C |
| HUE, LIGHTNESS | CTRL + U |
| OPEN A FILE (also `.aseprite`, `.ase`) | CTRL + O |

## Choices made that you might want changed
- OUTLINE starts OUTSIDE with corners OPEN.
- With a box or lasso selection the line stays inside it. With a selection that holds only drawn pixels (MAGIC WAND on a
  shape) an outside line goes round the shape, so it lands outside the selection: there is nowhere else to put it.
- A half see-through pixel in an Aseprite file opens wholly solid or wholly clear (pixel mode has no half), and it says so.

## What an Aseprite file loses on the way in (each is said after opening, under OPENED, BUT:)
- Blend modes other than normal, multiply, screen, overlay and addition open as normal.
- Tilemap layers, slices and frame tags are left out.
- Unequal frame times become longer holds at one speed; it says when that isn't exact.
- Half see-through pixels become solid or clear. Drawings on one layer that are see-through by different amounts open solid.
- Pixels hanging off the canvas are left out.
- Per-frame layer order changes, text and colour notes, its own colour profile, links to other files and scaled reference
  pictures are left out. Reference layers open as ordinary layers. Non-square pixels show square.
- A palette over 256 colours keeps the first 256; see-through palette colours are solid; a palette that changes partway
  keeps the first one in the strip (the drawings keep their colours).
- Not mentioned after opening, because nothing you see changes: the file's grid settings.
Limits: 64 MB, 4096 a side, 1000 frames, 256 layers, 4000 drawings, 256 MB of pictures unpacked. Over 512 a side it asks
the big-drawing question. Writing Aseprite files is not built.

## Checks
| Check | Result | Planted faults seen red |
|---|---|---|
| `check-animate-pixel.cjs` (new blocks) | pass | outline covers the drawing; undo takes two presses; colour one step off |
| `check-animate-aseprite.cjs` (new) | pass, including one real file saved by Aseprite (from the MIT package ase-parser) | short picture believed; linked cel loses its link; tags dropped in silence; canvas size not checked |
| `drive-animate.cjs --only pixel,pixel2,pixel3,pixel4,pixeltools`, this machine | all passed | |
| the same, GitHub Windows computer, last run | 1 failed: a SPEED check in pixel4 (2048 TILED pen moves). It passed in the run before; that computer has no graphics card. All `pixeltools` lines passed | |
| `npm run verify` | pass | |
| `npm run checks:changed` (95 checks) | 91 passed. `check-explain` failed on my words: fixed and passing. `check-build-trace` needed a build: passes after verify. `check-floating-player` and `check-starfieldplus-descent` fail the same way on untouched `main` | |
| UI audit and a fresh-eyes code review | every must-fix fixed (minus sign, SPACE on the tick box, palette that hung the page) | |

## Not proved, or not done
- The whole check suite was not run (`checks:changed` says a full run is due: this machine never had one).
- Only one file saved by Aseprite itself was tried (indexed, 256 x 256, one frame). RGBA, greyscale, groups, linked and
  timed frames are tried only on files the check builds from the published description.
- The review fixes were not reviewed a second time.
- The three tools are in one commit, not one each.
- Smaller keys inside the panels (SECOND, THIS DRAWING) are the same size as ANIMATE's other panel keys.
