# ANIMATE: credits

Every outside library the animator uses, and its licence. Added as each one goes in. The site's own licence covers ANIMATE's code;
which licence that should be is Luke's call (SPEC-animator.md).

| Library | Used for | Licence | Where |
|---|---|---|---|
| perfect-freehand 1.2.3 (Steve Ruiz) | Turns pen points into a pressure-sensitive outline | MIT | https://github.com/steveruiz/perfect-freehand |
| gifenc 1.0.3 (Matt DesLauriers) | GIF export | MIT | https://github.com/mattdesl/gifenc |
| mediabunny 1.65.2 (Vanilagy) | MP4 and WebM export, through the browser's own encoders. Used as an untouched package | MPL-2.0 | https://github.com/Vanilagy/mediabunny |

## Ideas, not code
The gap-closing and region work is written from the published paper: Fourey, Tschumperlé and Revoy, "A Fast and Efficient
Semi-guided Algorithm for Flat Coloring Line-arts". GIMP's implementation is GPL and was not read or copied. Other apps' ideas
(Harmony, Clip Studio, TVPaint, Krita, Blender, Fresco, OpenToon Studio, Celstomp, Callipeg, Procreate Dreams, Pencil2D) are listed
in the plan's table; no code came from any of them.

## Palettes
A colour list is a fact, not artwork; each starter palette is still credited. The colours were fetched from Lospec's public palette
files on 2026-12-06. Where Lospec lists no author, the table says so.

| Palette | Author (as Lospec lists it) | Source |
|---|---|---|
| PICO-8 | none listed | https://lospec.com/palette-list/pico-8 |
| DawnBringer 16 | none listed | https://lospec.com/palette-list/dawnbringer-16 |
| DawnBringer 32 | none listed | https://lospec.com/palette-list/dawnbringer-32 |
| Endesga 32 | ENDESGA | https://lospec.com/palette-list/endesga-32 |
| AAP-64 | Adigun A. Polack | https://lospec.com/palette-list/aap-64 |
| Sweetie 16 | none listed | https://lospec.com/palette-list/sweetie-16 |
| Resurrect 64 | Kerrie Lake | https://lospec.com/palette-list/resurrect-64 |
| Nintendo Game Boy (bgb) | none listed | https://lospec.com/palette-list/nintendo-gameboy-bgb |
| NES | none listed | https://lospec.com/palette-list/nintendo-entertainment-system |
| Commodore 64 | none listed | https://lospec.com/palette-list/commodore64 |
| CGA | none listed | https://lospec.com/palette-list/color-graphics-adapter |

The palette file readers and writers (.gpl, .hex, .pal, Paint.NET .txt) are written from the format descriptions; no code was copied.

PIXEL MODE's selection (box, lasso, wand, whole-pixel moves, flips, quarter turns, the floating paste) and FROM A PICTURE are written
from scratch; nothing of Aseprite's or LibreSprite's code was read or copied. FROM A PICTURE asks gifenc (MIT, already in the site for
GIF export) for a first set of colours, then refines them in OKLab and keeps only colours that occur in the picture.

Push 3's SYMMETRY (X, Y, BOTH, a movable mirror line), TILED (3 by 3, marks wrapping round the edges), SHADE (one swatch along the
strip a stroke) and DITHER (checker, 25%, 50%, 75%, Bayer 4x4) are written from scratch, with no new library. The Bayer 4x4 matrix is the
standard ordered-dither table (public mathematics, not anyone's code).

Push 4's export (whole-step sizes with hard edges, a GIF in the drawing's exact colours, the SPRITE SHEET, EXPORT FOR SLOT) and the
PIXEL MODE switch with MAKE A PIXEL COPY are written from scratch, with no new library. The GIF is still written by gifenc (MIT, above):
the site now hands it the exact colour table itself instead of asking it to reduce the colours. The sprite sheet's JSON follows the
"hash" shape that Aseprite's own sheet export writes, taken from the file format as tools read it (a file format, not code); nothing of
Aseprite's code was read or copied.

OUTLINE, REPLACE COLOUR and HUE, LIGHTNESS (2026-12-23) are written from scratch; nothing of Aseprite's, LibreSprite's or Lospec's
editor's code was read or copied.

The Aseprite reader (`aseprite-file.ts`, 2026-12-23) is written from the file format's published description (aseprite's
`docs/ase-file-specs.md`); no code of Aseprite's was read. No library: the browser unpacks the data itself.

| Test file | Used for | Licence | Where |
|---|---|---|---|
| `Temp/fixtures/ase-parser-indexed.aseprite` (from ase-parser 0.0.19) | the check's one file saved by Aseprite itself; never on the site | MIT (copy beside it) | https://github.com/TheCyberRonin/ase-parser |
