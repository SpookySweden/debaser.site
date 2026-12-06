# PIXEL MODE in ANIMATE (SPEC-pixel-mode.md)

STATUS (2026-12-06, coordinator-1206): ready to build pushes 1-4 (local to the browser, no server change). Push 5 (kept on
SERVER) waits for Luke's answers to Q-N1..3 below and his typed database OK. Written by the PIXEL scout from Luke's answers.

Card R1206-05 (L, lane animate). A very usable pixel-art mode in ANIMATE (`/animate`), like Aseprite, for Luke to make the site's
artwork in, with drawings and palettes kept for each person on SERVER and autosaved. Research and licences: REUSE CARD
`I:\DEBASER\sessions\scouts\R1206-05.md` (the builder commits it as `docs/catalogue/cards/R1206-05.md`). Builds on
`SPEC-animator.md` and `SPEC-animate-ui.md`; obeys `.claude/rules/art.md`.

## Luke's words (word for word)
- 2026-12-06 ~11:40Z: "i need the drawing feature in the site to have a very usable pixel art mode similar to aseprite, once its ready i
  will use it to make some artwork for the site."
- "i believe in regard to aseprite, the code is for free online, you just need to compile it yourself, lets use this and anything else"
- 2026-12-06 ~12:00Z, answering the seven questions (`R1206-05-questions.md`), relayed by coordinator-1206:
  "1a but incorporating whats best from all and making it what is best for us 2b 3a,c 4c 5a 6palletes sourced from many of the best
  sources, allowed to send pictures to get palettes picked from it and save them, palettes will be stored and easy to access. 7im not
  sure it needs to be done in a way where it never ever gets wiped, it needs to be stored for them and on my server and it needs to also
  autosave like the canvas does in the room"

## Decisions (2026-12-06), each with how it is read
1. **Our own code, the best of everyone** (Q1 "1a but incorporating whats best from all and making it what is best for us"). ANIMATE's
   own code, written from studying all of them: Aseprite's behaviour and docs, Pixelorama (MIT), Piskel (Apache-2.0), JS Paint (MIT),
   LibreSprite's and Lospec's editors (ideas only). **Code may be copied only from MIT/Apache projects**, small pieces, each with a
   comment naming source and licence and a row in `docs/animate-credits.md`. Nothing is copied from Aseprite (EULA: "You may only
   compile and modify the source code of the SOFTWARE PRODUCT for your own personal purpose…"), LibreSprite (GPL-2.0) or Lospec's
   editor (GPL-3.0); a builder doesn't open their source files.
2. **No Aseprite on Luke's PC** (Q2 "2b"). Nothing installed or compiled.
3. **Both: a PIXEL project and a pixel switch on any drawing** (Q3 "3a,c"). NEW PROJECT asks DRAWING or PIXEL. Any drawing project also
   has a `PIXEL MODE` switch (in THE TOOLS and the menu). Sized honestly in "The pixel switch on a big drawing" below.
4. **The core plus symmetry, tiled preview, shading ink and dithering in the first build** (Q4 "4c"). Split over pushes 1 to 4 below,
   each live on its own. The rest of tier 2 (indexed colour, frame tags, .aseprite import...) is "Later".
5. **Sizes: presets, any size up to 512, DRAW FOR A SLOT** (Q5 "5a").
6. **Palettes from many of the best sources, from pictures, saved and easy to reach** (Q6, his words above). Sources and the picture
   method in "Palettes" below.
7. **Kept for each person on SERVER, never wiped, autosaved like the room's canvas** (Q7). Read as: "I'm not sure [how]; it needs to be
   done in a way where it never ever gets wiped": every signed-in person's pixel drawings and palettes are kept on SERVER as well as in
   their browser, saved by themselves. **This reverses SPEC-animator.md decision 6 ("Local only for version 1") for pixel drawings.** It is a
   database change: push 5 waits for Luke's typed OK on "The server plan" below. Pushes 1-4 are local only and need no OK.
   Doubts flagged: "for them" is read as each person who draws (not only Luke); "like the canvas does in the room" is read as the same
   mechanism (a timed copy while it changes) at a quicker pace, since one person's drawing is small (see the plan).

## What Luke will see
- `/animate` → MENU → NEW PROJECT: `[ DRAWING ]` `[ PIXEL ]`. PIXEL offers `16` `32` `48` `64` `128` `256` (square), `W x H` (any, up to
  512 a side), and `[ DRAW FOR A SLOT ]`: the art slots still waiting for drawings (from `app/lib/ui/art/slots.ts`), each with its name,
  file and size; choosing one opens a canvas at exactly the size `npm run art` expects, named after the slot.
- A pixel canvas: transparent checkerboard behind, zoom in whole steps (1x … 64x, nothing in between, always hard-edged), the pixel
  grid from 4x, an optional tile grid (8 / 16 / 32 or the slot's), the cursor a one-pixel (or brush-size) box.
- THE TOOLS (same pop-up, words in brackets) in a pixel project: PENCIL, ERASER, BUCKET, PICK, LINE, BOX, OVAL, SELECT, LASSO, WAND,
  MOVE, SHADE, DITHER, HAND; sizes 1-16, SQUARE/ROUND; PIXEL PERFECT on; FILLED/OUTLINE for shapes; BUCKET's TOUCHING/EVERY and TOLERANCE.
- Aseprite's keys in pixel projects: B pencil, E eraser, G bucket, I eyedropper (and Alt held), M select (the full list under Settled).
- A palette strip along one edge: ordered swatches, the MAIN and SECOND colour, X swaps; `[ PALETTES ]` opens the palette library.
- The quiet line gains `SAVED ON SERVER` beside `SAVED HERE` when signed in (push 5).

## Pushes (each one live and checked before the next)
| Push | What Luke sees | Main files | Proof (red first) |
|---|---|---|---|
| 1 Pixel core | NEW PROJECT → PIXEL with sizes and DRAW FOR A SLOT; whole-step zoom, grid, checkerboard; PENCIL (1-16, square/round, pixel perfect), ERASER, BUCKET (touching/every, tolerance), PICK (key + Alt), LINE, BOX, OVAL (filled/outline, Shift straight/square); undo per stroke; Aseprite keys | `app/lib/animate/pixel.ts` (new, pure), `types.ts` (PixelOp, `Project.pixel`), `paint.ts`, `engine.ts`, `actions.ts`, `project.ts`, `AnimateMenu.tsx`/new-project panel, `AnimatePopup.tsx` | `Temp/check-animate-pixel.cjs`: Bresenham joins two far pen samples with no gap; pixel-perfect leaves no L corner in a 1-px diagonal (fails on plain Bresenham); every pixel of a laid op is fully opaque or fully clear (fails with smoothing on); bucket touching vs every counts; zoom only whole steps. `scripts/drive-animate.cjs` pixel drive: a 32x32 project, a stroke, a fill, a pick, undo |
| 2 Selection + palettes | SELECT/LASSO/WAND, move by whole pixels, arrow nudge, FLIP, TURN 90, COPY/PASTE, DELETE; MAIN/SECOND colour, X swap; PALETTES library: built-ins, LOSPEC by name or link, COOLORS link, files (.gpl/.hex/.pal/.txt), FROM A PICTURE, FROM THIS DRAWING; saved locally | `pixel.ts` (flip/rot90/wand), `selection.ts`, `palette-formats.ts` (new), `palette-from-picture.ts` (new), `palettes.ts` (store), `AnimatePalettePanel.tsx` | check: a selection moved by 3 px lands on whole pixels, no new colours (fails with a fractional matrix); .gpl/.hex/.pal round-trip byte-exact; a picture with 12 colours gives those 12 exactly; a photo gives N colours that all occur in it |
| 3 Symmetry, tiles, shading, dither | SYMMETRY X / Y / BOTH with a movable axis; TILED view (the drawing repeated 3x3, drawing on any copy draws on the real one); SHADE (each pass steps a pixel one swatch lighter/darker along the palette); DITHER brush and dithered fill (checker, 25%, 50%, 75%, Bayer 4x4) between MAIN and SECOND | `pixel.ts`, `engine.ts` (tiled draw, wrap-around strokes), `paint.ts` | check: a stroke with SYMMETRY X gives a mirror-exact twin; a stroke across the tile edge wraps; SHADE moves exactly one swatch; dither 50% is an exact checkerboard |
| 4 Export + the pixel switch | EXPORT: PNG at 1x/2x/4x/8x/16x hard-edged, GIF with the drawing's exact colours, SPRITE SHEET (PNG + JSON in Aseprite's sheet shape), PNG frames; EXPORT FOR SLOT (exact size, the slot's file name); the PIXEL MODE switch on any drawing project | `export.ts`, `export.worker.ts`, `project.ts`, `AnimateExportPanel.tsx` | check: a 4x PNG has every source pixel as an exact 4x4 block (fails with smoothing); a GIF of a drawing with 40 colours has exactly the canvas's pixels (fails with today's `quantize(pixels, 256)` in rgb565, which shifts colours); sheet JSON frame rects match the PNG |
| 5 On the server (after Luke's typed OK) | Signed in: `SAVED ON SERVER`; MY PIXEL ART list (from any browser); VERSIONS (last 10 + kept ones, RESTORE); palettes follow you between browsers; signed out: `SIGN IN TO KEEP IT ON THE SERVER`, and on sign-in an offer to keep the drawings made here | migration (below), `app/lib/animate/pixel-store/{types,mock-pixel-repository,supabase-pixel-repository}.ts`, `NEXT_PUBLIC_PIXEL_DATA_SOURCE`, `autosave.ts` (pure rule) | check: the autosave rule (pure, as `autosaveDue` in `app/lib/watch/canvas.ts`): no copy while unchanged, one after a quiet 2 s once 60 s passed, at most every 10 s; mock repo round trip; live: TEST ACCOUNT A saves, TEST ACCOUNT B can't read A's (RLS), the 11th version prunes the oldest unkept |

## The pixel switch on a big drawing (Q3 c, sized honestly)
- On: the drawing tools become the pixel tools, smoothing goes off, zoom moves in whole steps; what was already drawn stays as it was
  (soft strokes don't turn hard). Off: back to ANIMATE's brushes; pixel work stays hard pixels.
- Up to 512 a side: just switches. 513 to 2048 on the long side (ANIMATE's 1920x1080 default included): asks once, `THIS DRAWING IS BIG
  FOR PIXEL ART: [ MAKE A PIXEL COPY ] (1/2, 1/4, 1/8, hard-edged) [ KEEP THIS SIZE ]`; keeping it works, with the grid only from 4x and
  fills and exports slower. Over 2048: only MAKE A PIXEL COPY. A drawing with the switch on counts as a pixel drawing for the server (push 5).

## Palettes (Q6)
- **Library** (`[ PALETTES ]`): MY PALETTES first (named, ordered, starred ones on top, the last used opens with a new project), then
  STARTERS, then the sources. One press loads a palette into the strip; `[ KEEP ]` saves a copy to MY PALETTES; rename, reorder, delete.
- **Starters shipped as data** (colour lists, credited by author in `docs/animate-credits.md`): PICO-8, DawnBringer 16 and 32, Endesga 32,
  AAP-64, Sweetie 16, Resurrect 64, Game Boy (4 greens), NES, Commodore 64, CGA. A colour list is a fact, not artwork; each is still
  credited. (Pixelorama's MIT repo ships DawnBringer 32 as JSON: usable directly.)
- **Lospec** (thousands of palettes): by name or by pasting a lospec.com link; fetched from its public links (`/palette-list/<name>.json`,
  tested 2026-12-06), only when asked, and a kept copy is the person's own. Risk said once: unofficial use of public links; if Lospec
  changes them the files and kept copies still work.
- **Coolors**: paste a coolors.co link; the colours are read from the link's own text (no fetch at all).
- **Files**: open and save .gpl (GIMP, Aseprite, Krita, Inkscape), .hex (Lospec), .pal (JASC: Aseprite, Paint Shop Pro), .txt (Paint.NET).
  Readers written from the formats (JS Paint's MIT readers as reference).
- **From a picture** (Luke: "allowed to send pictures to get palettes picked from it and save them"): drop or open an image (PNG, JPG,
  WEBP, GIF); choose HOW MANY: 4, 8, 16 (default), 32, 64. All in the browser, the picture goes nowhere. Method: if the picture has that
  many distinct colours or fewer (pixel art, a screenshot of a palette), take them exactly; otherwise gifenc's `quantize` (already
  installed, MIT, a pairwise-nearest-neighbour clustering) proposes N colours, a few rounds of k-means in OKLab (a perceptual colour
  space) refine them, and each is snapped to the nearest colour that really occurs in the picture, sorted dark to light. Shows the
  result beside the picture; `[ KEEP ]` saves it. **From this drawing**: the same on the current canvas.
- Stored: in the browser (push 2) and, signed in, on SERVER (push 5) so they follow the person.

## The server plan (push 5; needs Luke's typed OK before anything is built)
Plain English: three new tables and one private storage folder in the site's database on SERVER. Each person can see, change and delete
only their own. Nothing anyone else can read.
- **`pixel_projects`**: one row per drawing: owner, name, width, height, frames, when made and changed, size, the newest version, a small
  picture of it for the list, and a "in the bin since" date (DELETE moves it to a bin for 30 days, then it goes).
- **`pixel_project_versions`**: one row per saved copy: which drawing, its file in storage, its size, when, and whether it is KEPT (pressed
  `[ KEEP THIS VERSION ]` or SAVE). The newest 10 unkept versions are kept per drawing, plus up to 20 kept ones; older unkept ones are
  removed by the owner's browser after a new one lands.
- **`pixel_palettes`**: one row per kept palette: owner, name, up to 256 colours (each `#rrggbb`, checked), where it came from (Lospec
  name, link, picture, file, starter), order, starred.
- **Storage folder `pixel-art`** (a private bucket): each version is ANIMATE's own project file (`.animate.zip`, already built by
  `project-file.ts` in its save worker) at `<owner>/<drawing>/<version>.zip`, plus a small PNG thumbnail. Only zip and PNG, at most 8 MB a
  file; at most one file per account every 10 seconds (the same rule as the room canvas's `stream-art` folder); at most 300 MB per person
  in all, checked as the file goes in (the figure and Luke's own exception are Q-N3).
- **Row Level Security** on all three and the folder: read, add, change, delete only where the owner is you; banned accounts can't add.
  Written to re-run (`if not exists`, policies dropped and recreated by name), through `npm run db:new`, `db:push:dry`, `db:push`.
- **Autosave** (reuses the room canvas's way, `app/lib/watch/canvas.ts` `autosaveDue` and `use-room-canvas.ts`: a pure "is a copy due"
  rule asked on a timer, a copy only when changed, the bucket's 10-second limit): the browser keeps saving locally on every change as
  ANIMATE does today (`SAVED HERE`); a server copy is made when the drawing changed since the last copy, at least 60 s after it, once the
  pen has rested 2 s (or after 3 minutes of steady drawing), on SAVE (Ctrl+S), and on leaving the page (best effort). One copy is the
  whole project file: a 64x64 animation is a few KB, a 512x512 one with many frames a few MB. Not diffs for now (a later saving if files
  grow). Flooding: one small file a minute per person drawing, rate-limited by the folder; the database is SERVER's own, not a free plan.
- **Never wiped**: three copies: the browser's, SERVER's, and SERVER's nightly backup (`G:\DEBASER-HOST\backup.cjs` already copies the
  whole database and the uploaded files to `I:\DEBASER\backups`, 30 nights kept; the builder confirms the new folder lands in its `files\`
  copy). Plus 10 versions per drawing and the 30-day bin.
- **Account deleted**: the rows go with the account (cascade). The files are not removed by that, so a clean-up in the `supabase/cleanup/`
  pattern lists the folders of accounts that no longer exist and removes them only with Luke's OK.
- **Private by default**: only the owner sees their drawings and palettes; nothing appears to anyone else on the site (sharing is Q-N2).
- **Test accounts**: checks use TEST ACCOUNT A-D only; a live check is short and once.
- **Both repositories** (house rule): a mock (browser-only) and the Supabase one, switched by `NEXT_PUBLIC_PIXEL_DATA_SOURCE`.

## Settled by default (named, not asked; easy to change)
- Keys in pixel projects (remappable in SETTINGS like every ANIMATE key): B pencil, E eraser, G bucket, I eyedropper, Alt held picks, M
  select, L line, U box/oval, W wand, X swap colours, [ ] size, Shift+S symmetry, Shift+T tiled, arrows nudge a selection, Ctrl+C/V/X, Delete.
  ANIMATE's I (INK), X (THE TOOLS) and M (flip view) keep their jobs in drawing projects; in pixel projects THE TOOLS stays on the right
  button and the pen's barrel button.
- Pen pressure doesn't change size in pixel mode; the Kamvas pen lays exact pixels.
- Default frame speed for a new pixel project: 12 frames per second, each frame's own duration changeable (ANIMATE's exposure).
- Signed out: pixel mode works fully in the browser; `SIGN IN TO KEEP IT ON THE SERVER`; after signing in, an offer to keep those drawings.
- Everyone who opens ANIMATE gets pixel mode (as with ANIMATE today); server keeping is for signed-in accounts.
- Tools are words in brackets; the grid, the tile grid and the transparency checkerboard are repeating patterns (allowed by the art rule).
  The editor draws no pictures of its own; what is drawn in it is the person's own work. DRAW FOR A SLOT and EXPORT FOR SLOT only make an
  empty canvas the right size and name the file: placing Luke's file in `assets/` stays a session's job (`npm run art`, commit, push).
- Desktop first; at phone width the page mustn't break (no sideways scroll at 390). No phone pixel tools now.
- Pixel projects cap at 512 a side when made new; the switch handles bigger drawings as above.

## Reuse (from the REUSE CARD)
- From ANIMATE: layers and folders, cels and the timeline, onion skin, PLAY (loop, ping-pong, once, fps), history (undo per op), selection
  and MoveOp, FillOp runs, storage (OPFS + IndexedDB), the project file (.animate.zip) and save worker, the export panel and worker
  (gifenc), the palette panel, Actions and remappable keys, the Reference tag (a reference picture, kept out of export).
- From the room canvas: the autosave rule's shape (`autosaveDue`), the snapshot timer, the bucket's 10-second policy.
- From the art system: `slots.ts` (imports nothing; read in the browser for DRAW FOR A SLOT), `npm run art` to check placed files.
- Installed: gifenc (`quantize` for FROM A PICTURE; the GIF writer, given an exact palette).
- Outside, ideas and small MIT/Apache pieces: Pixelorama (pixel-perfect, shading, symmetry, tile mode, dither, DawnBringer 32 JSON), Piskel
  (lighten/darken, dither, .gpl), JS Paint (palette readers). New dependencies: none.

## Left for later
Indexed colour mode (change a palette colour, the drawing follows), frame tags (named loops) in the sheet JSON, opening .aseprite files
(ase-parser, MIT), outline / colour replace / hue shift, custom brushes from a selection, 9-slice preview (slots carry 9-slice margins),
tilemap layers, pixel tools on the phone, sharing beyond the owner (per Q-N2).

## New questions for Luke (at most 3, via the coordinator)
**Q-N1. header: `Kept on server`** — PIXEL MODE: which ANIMATE drawings should be kept on your server and autosaved there?
- A. **Pixel drawings only (Recommended)**: PIXEL projects and any drawing with the PIXEL MODE switch on. Big ordinary ANIMATE drawings stay
  in the browser and in saved files, as now. Why: what you asked for, small files, quick saves.
- B. **Every ANIMATE drawing**: big 1920x1080 animations too. Same safety for all of ANIMATE; much bigger files (tens of MB each), slower
  copies, the 300 MB each fills fast.

**Q-N2. header: `Sharing`** — PIXEL MODE: should anyone besides the owner ever see a person's pixel drawings on the site?
- A. **Private, owner only (Recommended)**: nobody else sees them anywhere on the site; you place your own art in the site's slots through a
  session as today. Why: nothing to moderate, nothing leaks.
- B. **Private, with a SHARE LINK**: each drawing can make a link that shows it (and plays it) to whoever has the link; nothing listed.
- C. **A PIXEL ART gallery on the site**: people can publish drawings to a public page; needs REPORT and moderation like the forum.

**Q-N3. header: `Space each`** — PIXEL MODE: how much of your server's disk may each person's pixel drawings use?
- A. **300 MB each, you unlimited (Recommended)**: plenty for hundreds of pixel animations; SERVER's G: has 72 GB free and the backups'
  I: 3.4 TB. Why: room to work, with a ceiling.
- B. **100 MB each, you unlimited**: tighter; heavy users get `FULL: DELETE OLD VERSIONS OR DRAWINGS`.
- C. **No limit**: simplest; one person could fill the disk.
