# PIXEL MODE in ANIMATE (SPEC-pixel-mode.md)

STATUS (2026-12-06 ~12:40Z, coordinator-1206): pushes 1-4 being built (builder local_2e4a73f7, browser only). Push 5 (5a every
ANIMATE drawing kept on SERVER, 5b SHARE LINK, 5c never wiped) has Luke's answers to Q-N1..3 and his typed OK in principle to the
database plan; the final plain-English list and the dry run go to him before anything is applied. Q-N4 (second copy off I:) is open.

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
- 2026-12-06 ~12:25Z, answering Q-N1 to Q-N3 (relayed by coordinator-1206; "cardbot" read as a slip for PIXEL part 5): "cardbot part 5 1b,
  on the big drive 2b 3c, we have a 4tb drive,  okay to all listed db changes, yes build it to the watchdog, okay to ship autoplay
  picture canges, yes build it to the tooling," (the last three phrases answer other cards).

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
   done in a way where it never ever gets wiped": every signed-in person's drawings and palettes are kept on SERVER as well as in
   their browser, saved by themselves. Doubts flagged: "for them" is read as each person who draws (not only Luke); "like the canvas does
   in the room" is read as the same mechanism (a timed copy while it changes) at a quicker pace, since a version is small (see the plan).
8. **Every ANIMATE drawing, on the big drive** (Q-N1 "1b, on the big drive", 2026-12-06 ~12:25Z): not only pixel ones; big 1920x1080
   animations too. **This reverses SPEC-animator.md decision 6 ("Local only for version 1") for every ANIMATE project of a signed-in
   person.** Files on I: (where Storage already keeps them).
9. **Private, with a SHARE LINK** (Q-N2 "2b"): one revocable, unlisted, not-indexed link per drawing.
10. **No space limit per person** (Q-N3 "3c, we have a 4tb drive"): the per-file cap, the upload rate limit and a disk-free guard stay.
11. **Database: Luke's typed OK** ("okay to all listed db changes", 2026-12-06 ~12:25Z) on the plan below; the coordinator shows him the
   final list and the dry run first. Pushes 1-4 are local only and need no OK.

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
- The quiet line gains `SAVED ON SERVER` beside `SAVED HERE` when signed in (push 5). Since 2 January 2027 `SAVED HERE` reads `SAVED IN THIS BROWSER`, and the MENU says the server's half too.

## Pushes (each one live and checked before the next)
| Push | What Luke sees | Main files | Proof (red first) |
|---|---|---|---|
| 1 Pixel core | NEW PROJECT → PIXEL with sizes and DRAW FOR A SLOT; whole-step zoom, grid, checkerboard; PENCIL (1-16, square/round, pixel perfect), ERASER, BUCKET (touching/every, tolerance), PICK (key + Alt), LINE, BOX, OVAL (filled/outline, Shift straight/square); undo per stroke; Aseprite keys | `app/lib/animate/pixel.ts` (new, pure), `types.ts` (PixelOp, `Project.pixel`), `paint.ts`, `engine.ts`, `actions.ts`, `project.ts`, `AnimateMenu.tsx`/new-project panel, `AnimatePopup.tsx` | `Temp/check-animate-pixel.cjs`: Bresenham joins two far pen samples with no gap; pixel-perfect leaves no L corner in a 1-px diagonal (fails on plain Bresenham); every pixel of a laid op is fully opaque or fully clear (fails with smoothing on); bucket touching vs every counts; zoom only whole steps. `scripts/drive-animate.cjs` pixel drive: a 32x32 project, a stroke, a fill, a pick, undo |
| 2 Selection + palettes | SELECT/LASSO/WAND, move by whole pixels, arrow nudge, FLIP, TURN 90, COPY/PASTE, DELETE; MAIN/SECOND colour, X swap; PALETTES library: built-ins, LOSPEC by name or link, COOLORS link, files (.gpl/.hex/.pal/.txt), FROM A PICTURE, FROM THIS DRAWING; saved locally | `pixel.ts` (flip/rot90/wand), `selection.ts`, `palette-formats.ts` (new), `palette-from-picture.ts` (new), `palettes.ts` (store), `AnimatePalettePanel.tsx` | check: a selection moved by 3 px lands on whole pixels, no new colours (fails with a fractional matrix); .gpl/.hex/.pal round-trip byte-exact; a picture with 12 colours gives those 12 exactly; a photo gives N colours that all occur in it |
| 3 Symmetry, tiles, shading, dither | SYMMETRY X / Y / BOTH with a movable axis; TILED view (the drawing repeated 3x3, drawing on any copy draws on the real one); SHADE (each pass steps a pixel one swatch lighter/darker along the palette); DITHER brush and dithered fill (checker, 25%, 50%, 75%, Bayer 4x4) between MAIN and SECOND | `pixel.ts`, `engine.ts` (tiled draw, wrap-around strokes), `paint.ts` | check: a stroke with SYMMETRY X gives a mirror-exact twin; a stroke across the tile edge wraps; SHADE moves exactly one swatch; dither 50% is an exact checkerboard |
| 4 Export + the pixel switch | EXPORT: PNG at 1x/2x/4x/8x/16x hard-edged, GIF with the drawing's exact colours, SPRITE SHEET (PNG + JSON in Aseprite's sheet shape), PNG frames; EXPORT FOR SLOT (exact size, the slot's file name); the PIXEL MODE switch on any drawing project | `export.ts`, `export.worker.ts`, `project.ts`, `AnimateExportPanel.tsx` | check: a 4x PNG has every source pixel as an exact 4x4 block (fails with smoothing); a GIF of a drawing with 40 colours has exactly the canvas's pixels (fails with today's `quantize(pixels, 256)` in rgb565, which shifts colours); sheet JSON frame rects match the PNG |
| 5a Kept on the server (after Luke's typed OK; dry run shown first) | Signed in, for EVERY ANIMATE project (pixel or not): `SAVED ON SERVER` beside `SAVED HERE`; MY DRAWINGS from any browser (open, rename, bin for 30 days); VERSIONS (the last 10 + every KEPT one, RESTORE); palettes follow you; a big project's first copy runs in the background (`COPYING TO SERVER 40%`, carries on next visit); signed out: `SIGN IN TO KEEP IT ON THE SERVER`, and on sign-in an offer to keep what was made in this browser | migration (below), `app/lib/animate/server-store/{types,mock-animate-repository,supabase-animate-repository}.ts`, `NEXT_PUBLIC_ANIMATE_DATA_SOURCE`, `server-autosave.ts` (pure rule), `manifest.ts` (pure: which files a version needs, which are new) | check: the autosave rule (pure, shaped like `autosaveDue` in `app/lib/watch/canvas.ts`): no copy while unchanged, one after a 2 s rest once 60 s passed; a version re-sends only changed drawings (fails if it re-sends the whole project); restoring version 3 of 10 gives that version's pixels exactly; mock round trip; live, once, short: TEST ACCOUNT A saves, TEST ACCOUNT B and a signed-out visitor can't read A's (RLS) |
| 5b SHARE LINK | On a drawing: `[ SHARE LINK ]` makes a link that plays that drawing (as it was when shared; `[ UPDATE LINK ]` to show newer work) to whoever has it; `[ TURN OFF LINK ]` kills it at once; `[ ALLOW DOWNLOAD ]` off by default | migration (share tables, function, anon file rule), `app/animate/share/[token]/page.tsx` (player only), robots | check: a wrong or turned-off token shows `THIS LINK IS OFF` and reads no file (fails before the rule); a file of a shared drawing that is not in the shared version can't be read signed out; the page answers `X-Robots-Tag: noindex`; the 61st open in a minute is refused |
| 5c Never wiped (hosting) | Nothing new on the page except, if SERVER's I: drive gets nearly full, `THE SERVER IS NEARLY FULL: YOUR WORK IS SAFE IN THIS BROWSER, SAVE A FILE TOO` and server copies pause | `G:\DEBASER-HOST\backup.cjs` (a second copy off I:), a SERVER task writing the free space every 5 minutes, the storage rule reading it | check: with the free-space row set below 50 GB a save is refused with that message (fails before the rule); after one night the second copy holds the day's new drawing files |

## As built

- **Push 1, live aedbfbe9 (read 2026-12-06).** As in the table, with: the pixel tools in a pixel project are PENCIL B, ERASER E, BUCKET G,
  PICK I (and Alt), LINE L (Shift snaps to 45), BOX U, OVAL Shift+U, HAND; in a pixel project ANIMATE's own L (layer list), U (breakdown
  mark) and B (range start) give way to them and stay in the MENU (drawing projects keep them). A new pixel project is 12 frames at 12 fps.
  A square size key fills WIDE and TALL and stays lit until a side is typed. Selection tools wait for push 2 (not offered in pixel projects
  yet); EXPORT still fills the background until push 4. One save format for every project: pixel is only the optional `Project.pixel` field,
  so push 5 keeps any project on the server with no format change. Proof: `Temp/check-animate-pixel.cjs` (8 planted bugs red, green after;
  78 slot sizes equal `npm run art`; save and load byte-identical), `scripts/drive-animate.cjs --only pixel` (red on a planted half-pixel
  offset, green after). Not provable here: drawing with Luke's Kamvas pen.
- **Push 2, live 859a4ff4 (read 2026-12-06).** As in the table, with: SELECT M, LASSO Q, WAND W (TOUCHING/EVERY and TOLERANCE, as the
  bucket); drag inside moves by whole pixels; arrows 1, Shift+arrows 8; FLIP Shift+H / Shift+V, TURN Shift+R / Shift+L (nothing selected:
  the whole layer); COPY, CUT, PASTE, DELETE, ALL Ctrl+A, NONE Ctrl+D, all also in the tool pop-up. A paste FLOATS (as Aseprite's): moving,
  flipping or turning it brings back what was under it; once drawn over it lands. Half-see-through pixels count as clear under 128 and
  solid from 128. In a pixel project M (mirror view), Shift+R (turn view), Shift+L (range) and X (tools pop-up) give way and stay in the
  MENU; Ctrl+C/V, Delete/Backspace and the arrows keep ANIMATE's meaning when nothing is selected or copied. Second colour, X swaps.
  PALETTES live in the COLOURS panel: MY PALETTES (keep, star, up/down, rename, delete; this browser only until push 5), 11 Lospec
  starters (credited in `docs/animate-credits.md`), FIND ONE (a Lospec name or link is fetched from Lospec's public file in the browser; a
  coolors link is read from its own text), FROM A PICTURE (4/8/16/32/64, in the browser), FROM THIS DRAWING, LOAD and SAVE AS
  .gpl/.hex/.pal/.txt/.json; a new pixel project opens with the palette last used. Every change is ordinary pixel marks: no format change.
  Proof: `Temp/check-animate-pixel.cjs` (floating paste red on a planted bug), `Temp/check-animate-palettes.cjs` (round trips byte-exact,
  12 colours exactly, a photo's N colours all occur), `scripts/drive-animate.cjs --only pixel,pixel2` (35 ok, red first on 2 planted bugs).
- **Push 3, live b3255c90 (read 2026-12-06).** As in the table, with: SYMMETRY OFF/X/Y/BOTH (Shift+S cycles; a dotted magenta line marks
  each axis), MIRROR ACROSS / MIRROR DOWN steppers move the axis in half pixels, CENTRE puts it back; TILED ON/OFF (Shift+X) shows the
  drawing 3x3 with the real sheet outlined, a stroke over an edge wraps; SHADE (Shift+E; D stays NEW DRAWING) steps each pixel one swatch
  along the project palette per stroke (Shift held: darker); SOLID / DITHER CHECKER / 25% / 50% / 75% / BAYER (MIX 1-16) for PENCIL, LINE,
  BOX, OVAL and BUCKET, between MAIN and SECOND. New for every pixel tool: with a selection, drawing (and its mirror twins) stays inside
  it, as in Aseprite. Undo no longer reverts the symmetry/tiled settings. The new keys clashed with nothing. TILED on 256x256 measured:
  pen move mean 3.9 ms (1.8 off), 10 of 240 moves over a frame, so no cached tile picture was needed. Still one save format (optional
  `Project.pixel` fields). Proof: `Temp/check-animate-pixel.cjs` push 3 block (twin, moved axis, BOTH, selection clip, wrap, shade one
  swatch, dither 50% exact checkerboard; each red on a planted bug), `scripts/drive-animate.cjs --only pixel2,pixel3` (red first on undo
  losing the axis and on the pop-up growing off the bottom). Not provable here: drawing with Luke's Kamvas pen.
- **Push 4, live 1f54434a (served in 241cd3b5, read 2026-12-06 ~18:55Z).** As in the table, with: EXPORT in a pixel project offers SIZE
  1X 2X 4X 8X 16X only (every pixel an exact square block, smoothing off) and SEE-THROUGH (PNG, GIF, SHEET) ticked by default; [ PNG ] is
  the frame on screen; the GIF keeps the drawing's exact colours up to 256 (one see-through entry; over 256 gifenc reduces them, with
  alpha when see-through, so clear stays clear); [ SPRITE SHEET ] saves one zip with a PNG of every different frame and a JSON in the
  "hash" shape Aseprite's sheet export writes (frame rects, durations in ms, meta size/image/scale), made with ANIMATE's own zip writer
  (the playlists one is server-only); [ EXPORT FOR SLOT ] downloads the frame at exactly the slot's size under its file name, nothing
  written to `assets/`. MENU > PIXEL MODE ON / OFF (no key) on any drawing: up to 512 a side at once, 513-2048 asks MAKE A PIXEL COPY
  1/2 | 1/4 | 1/8 (a new project, each pixel the old pixel at the middle of its block, solid or clear; the original kept, its sound stays)
  or KEEP THIS SIZE, over 2048 only the copy. Switching never changes drawn pixels; undo no longer flips the switch; off and on again
  brings back the slot, symmetry and tiled settings. KEEP THIS SIZE at 2048 with TILED on, one pencil stroke measured on SERVER: pen move
  mean 5.0 ms, 95% under 12.6 ms, 6 of 240 over a frame. Still one save format. Proof: `Temp/check-animate-pixel.cjs` push 4 block (40
  near-pair colours exact, where the old quantize shifted them; sheet JSON; switch rule; hard copy; see-through over 256), `scripts/
  drive-animate.cjs --only pixel4` (28 checks: 4X blocks, GIF pixels, sheet rects, 1X round trip after a reload byte for byte, the
  slot list's name and size, the switch both ways, the copy, 2048 timing), each red on a planted bug first.
- **Push 5, the mock side (stages A to D), live 8a8ab525 (read 2026-12-11 05:52Z), switched on for everyone signed in
  2026-12-24** (`NEXT_PUBLIC_ANIMATE_DATA_SOURCE=supabase`). Unlike the table: the files are `server-copy.ts` (pure: parts named by SHA-256, gzipped
  JSON, a manifest a version), `server-sync.ts`, `server-keeper.ts`, `server-repository.ts`, `mock-server-repository.ts`,
  `palette-sync.ts`, `share-link.ts`, `share-player.ts`. MENU > ON THE SERVER holds this project's versions (the newest 10 and every KEPT
  one; opening one makes a copy), KEEP THIS VERSION, SHARE LINK and the person's other server projects. The link's secret stays in the
  browser that made it, so another browser can only make a NEW LINK. The share address sends `X-Robots-Tag: noindex, nofollow` and
  `Cache-Control: private, no-store` (next.config.ts, that address only; both read live, and /forum gets neither). Proof:
  `Temp/check-animate-server.cjs`, `scripts/drive-animate.cjs --only server5,palettes5,share5`. The Supabase side: live 5f8526cf, on with the same switch.

## The pixel switch on a big drawing (Q3 c, sized honestly)
- On: the drawing tools become the pixel tools, smoothing goes off, zoom moves in whole steps; what was already drawn stays as it was
  (soft strokes don't turn hard). Off: back to ANIMATE's brushes; pixel work stays hard pixels.
- Up to 512 a side: just switches. 513 to 2048 on the long side (ANIMATE's 1920x1080 default included): asks once, `THIS DRAWING IS BIG
  FOR PIXEL ART: [ MAKE A PIXEL COPY ] (1/2, 1/4, 1/8, hard-edged) [ KEEP THIS SIZE ]`; keeping it works, with the grid only from 4x and
  fills and exports slower. Over 2048: only MAKE A PIXEL COPY. Every project, switch on or off, is kept on the server (push 5).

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

## The server plan (push 5; Luke's OK given 2026-12-06, "okay to all listed db changes"; the coordinator shows him this final list and the dry run before anything is applied)
Plain English: four new tables, one private storage folder and two rules for share links, in the site's own database on SERVER. Each
person can see, change and delete only their own; a share link opens one drawing and nothing else. Every ANIMATE project is kept
(Q-N1 B), pixel or not. No space limit per person (Q-N3 C).

### What is stored, and what autosave sends (a)
- **Tables.** `animate_projects`: one row per project (owner, name, width, height, frames, fps, pixel or not, made and changed, newest
  version, total size, a small picture for the list, `in the bin since` for the 30-day bin). `animate_versions`: one row per saved
  version (which project, when, KEPT or not, its size, its manifest file). `animate_palettes`: one row per kept palette (owner, name, up
  to 256 `#rrggbb` colours, where it came from, order, starred). `animate_shares` (5b, below).
- **Files, laid out like ANIMATE's own browser storage** (`storage.ts` already stores each drawing separately "so an autosave writes only
  what changed"): `<owner>/<project>/files/<fingerprint>` for the project's head (layers, cels, tags: small JSON), one JSON per drawing
  (its strokes as data), one PNG per drawing plane, and each imported picture or sound. The fingerprint is the file's SHA-256, so a file
  that hasn't changed is never sent twice and is shared by every version that uses it. A version is a short manifest
  (`<owner>/<project>/versions/<id>.json`) listing the fingerprints it needs.
- **Autosave sends only what changed, never the whole file.** For a 1920x1080 animation one save is the head JSON (tens of KB, gzipped
  in the browser), the drawings touched since the last save (their stroke JSON, gzipped, typically 50-500 KB each) and their plane PNGs
  (line art at 1920x1080 typically 100-500 KB; a full-colour plane up to a few MB): **usually 0.3 to 3 MB a save**. A pixel drawing:
  a few KB. The **first** copy of a big existing project is everything once (a 500-drawing film may be 300 MB to 1 GB), sent in the
  background, resumable (a file already there is skipped by its fingerprint).
- **When:** the browser saves locally on every change as now (`SAVED HERE`); a server version is made when the project changed since the
  last one, at least 60 s after it, once the pen has rested 2 s (or after 3 minutes of steady drawing), on Ctrl+S, and on leaving the
  page (best effort). The same idea as the room canvas (`app/lib/watch/canvas.ts` `autosaveDue`, `use-room-canvas.ts`'s timer), quicker
  because a version is small.
- **Versions kept:** the newest 10 unkept per project plus every KEPT one (`[ KEEP THIS VERSION ]`, and every Ctrl+S). When a version
  falls out, the owner's browser removes its manifest and any file no remaining version lists. Deleted projects wait 30 days in the bin.
- **Per-file cap: 64 MB** (the bucket's own limit; Storage's global cap is 500 MB, `docker-compose.debaser.yml`). It fits the biggest
  single file a long 1920x1080 film has: one plane at 4K worst case (about 33 MB raw), or an imported sound. A project has no size cap.
- **Rate limit (backend rule, in the storage policy):** at most 300 files and 500 MB a minute per account (the room canvas's "one per 10
  seconds" would make a big first copy take hours). Reads are not limited for the owner.
- **No cap per person** (Q-N3 C). Instead the disk-free guard (d).

### Row Level Security
- All four tables and the folder: read, add, change, delete only where the owner is you; banned accounts (`is_banned()`) add nothing.
  Written to re-run (`if not exists`, policies dropped and recreated by name), through `npm run db:backup` first, then `npm run db:new`,
  `db:push:dry` (shown to Luke), `db:push`. Both repositories (mock and Supabase), switched by `NEXT_PUBLIC_ANIMATE_DATA_SOURCE`.
- Account deleted: rows go with it (cascade); its files are listed by a clean-up in the `supabase/cleanup/` pattern and removed only with
  Luke's OK. TEST ACCOUNT A-D only for checks.

### Where the files live: I:, the big drive (b)
- **Already true, no hosting change.** Supabase Storage on SERVER keeps every uploaded file on the 4 TB drive: its override
  `G:\DEBASER-HOST\supabase\docker-compose.debaser.yml` mounts `I:/DEBASER/files` as `/var/lib/storage` (SPEC-self-hosting.md,
  "Storage reads `I:/DEBASER/files`"). Only the database itself is on G: (Docker's `db-data` volume), and ANIMATE's rows are small. So
  "on the big drive" is met by the plain bucket. I: has 3.4 TB free (read 2026-12-06).
- The other options, not needed: a second storage volume or a site route writing to an I: folder would bypass Storage's owner rules
  and add a moving part; neither is recommended.
- **The real gap: one disk holds both the files and their backup.** The nightly `G:\DEBASER-HOST\backup.cjs` copies the database and
  `I:\DEBASER\files` into `I:\DEBASER\backups` — the same I: drive. If I: fails, every uploaded file on the site (songs, avatars,
  pictures, and now drawings) and all 30 backups go together. This is true today, before this card. Options in Q-N4 below; recommended:
  a nightly second copy to G: and to the gaming PC over Tailscale (both free).

### The disk-free guard (d)
- A SERVER task (beside `keep-running.cjs`) writes I:'s free space to a one-row table every 5 minutes. The storage add rule for the
  `animate` folder refuses new files while it says under **50 GB** free (or is older than 30 minutes, so a dead task can't hide a full
  disk). The page then shows `THE SERVER IS NEARLY FULL: YOUR WORK IS SAFE IN THIS BROWSER, SAVE A FILE TOO`, keeps saving locally, and
  tries the server again every 10 minutes. The coordinator's morning check and a desktop note (as `DEBASER BACKUP FAILED.txt` does) tell Luke.

### SHARE LINK (c, Q-N2 B)
- **What it is:** one link per drawing, `debaser.site/animate/share/<token>`, the token 32 random bytes (unguessable). It plays that one
  drawing in a bare player (PLAY, frame step, speed), as it was when shared; `[ UPDATE LINK ]` re-points it at the newest version;
  `[ TURN OFF LINK ]` kills it at once; `[ NEW LINK ]` turns the old one off and makes another. `[ ALLOW DOWNLOAD ]` (off by default)
  adds a DOWNLOAD GIF / PNG key to the player. Said plainly: whatever a viewer can see they can screenshot; "no download" means no key
  and no easy file, not a lock.
- **Never listed, never indexed:** no page links to it; the page sends `X-Robots-Tag: noindex, nofollow` (as `app/lib/seeing/server/open.ts`
  does) and a robots meta tag; `robots.txt` disallows `/animate/share/`; `Cache-Control: private, no-store`.
- **How the signed-out read works (the risky part).** The site's server code holds no Supabase master key (no route uses one), and this
  keeps it that way:
  - `animate_shares`: project, version, a SHA-256 of the token (the token itself is never stored), on/off, allow-download, made, opens.
    Owner-only RLS; no visitor can read the table.
  - A database function `animate_share_open(token)` (security definer, callable signed out) hashes the token, and only if it matches a
    share that is on, returns that version's manifest (the file list) and the allow-download flag; it counts opens and refuses past
    **60 opens a minute per link** and **600 an hour** (a small `animate_share_opens` table, trimmed as it goes). A wrong token returns
    nothing, in the same time.
  - One storage read rule for visitors: a file in the `animate` folder may be read signed out **only if it is listed in a version that an
    *on* share points at** (`animate_share_files`, filled when a link is made or updated). TURN OFF LINK closes every file at once;
    files of other versions or projects are never readable. The paths themselves hold a random project id and content fingerprints.
  - Cloudflare's rate limiting in front of `api.debaser.site` stays as it is; the coordinator may add a rule for `/storage/v1/object` if
    opens are abused.

### Never wiped: the copies
1. The person's browser (as ANIMATE does today). 2. SERVER's storage on I:. 3. The nightly backup (I:). 4. Q-N4's second copy off I:.
Plus 10 versions per project, every KEPT version, and the 30-day bin.

## Settled by default (named, not asked; easy to change)
- Keys in pixel projects (remappable in SETTINGS like every ANIMATE key): B pencil, E eraser, G bucket, I eyedropper, Alt held picks, M
  select, L line, U box/oval, W wand, X swap colours, [ ] size, Shift+S symmetry, Shift+T tiled, arrows nudge a selection, Ctrl+C/V/X, Delete.
  ANIMATE's I (INK), X (THE TOOLS) and M (flip view) keep their jobs in drawing projects; in pixel projects THE TOOLS stays on the right
  button and the pen's barrel button.
- Pen pressure doesn't change size in pixel mode; the Kamvas pen lays exact pixels.
- Default frame speed for a new pixel project: 12 frames per second, each frame's own duration changeable (ANIMATE's exposure).
- Signed out: pixel mode works fully in the browser; `SIGN IN TO KEEP IT ON THE SERVER`; after signing in, an offer to keep those drawings.
- Everyone who opens ANIMATE gets pixel mode (as with ANIMATE today); server keeping (every ANIMATE project) and share links are for signed-in accounts.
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
Indexed colour mode (change a palette colour, the drawing follows), frame tags (named loops) in the sheet JSON, writing .aseprite files
(reading them, with OUTLINE, REPLACE COLOUR and HUE, LIGHTNESS, was built 2026-12-23: `docs/lanes/pixel-tools/`), custom brushes from a selection, 9-slice preview (slots carry 9-slice margins),
tilemap layers, pixel tools on the phone, a public gallery (Q-N2 chose links only), diffs inside a drawing's stroke file (if saves grow).

## Questions: answered (Luke, 2026-12-06 ~12:25Z, relayed by coordinator-1206)
His words, word for word: "cardbot part 5 1b, on the big drive 2b 3c, we have a 4tb drive,  okay to all listed db changes, yes build it to
the watchdog, okay to ship autoplay picture canges, yes build it to the tooling,". The coordinator's reading: "cardbot" is a slip for
PIXEL part 5 (CARDBOT had no open part-5 questions); the three answers are:
- **Q-N1 Kept on server: "1b, on the big drive"**: every ANIMATE drawing is kept on the server and autosaved, big 1920x1080 animations
  included; the files on I:, the 4 TB drive (already where Storage keeps files: see "Where the files live").
- **Q-N2 Sharing: "2b"**: private, with a SHARE LINK for each drawing; nothing listed anywhere.
- **Q-N3 Space each: "3c, we have a 4tb drive"**: no space limit per person; the per-file cap, the upload rate limit and the disk-free
  guard stay.
- **"okay to all listed db changes"**: his typed OK to the server plan; the coordinator shows him the final list above and the dry run
  before anything is applied.

## New question for Luke (one, via the coordinator)
**Q-N4. header: `Second copy`** — ANIMATE ON THE SERVER: today every file on the site and all 30 nightly backups sit on the one I: drive,
so if that drive fails they all go together. Where should a second copy of the site's files (drawings included) be kept?
- A. **G: and the gaming PC, every night (Recommended)**: the nightly backup also copies the new files to G: (72 GB free, so it holds the
  newest files and warns when G: runs low) and, over Tailscale, to the gaming PC whenever it is on. Nothing to buy. Why: two more disks,
  one in another machine, at no cost.
- B. **A second external drive**: buy another big drive (about the price of the first); the nightly backup mirrors I: onto it. The
  cleanest protection as drawings grow; needs a purchase and a free USB port on SERVER.
- C. **An encrypted copy online** (for example Backblaze B2, a few dollars a month at this size): survives fire or theft of SERVER. Changes
  your 2026-11-18 "dont do back ups to google drive for now" for a different service; needs an account and a card from you.
- D. **Leave it as it is**: browser copies and the I: drive only; one disk failure loses the server copies and the backups together.
