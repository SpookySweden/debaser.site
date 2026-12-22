# OBSERVATORY: ready for Luke to look at (2026-12-22)

Nothing is on `main`. Made on mock data: the posts and names are invented, and the same few crops of one concept sheet stand in for every MEDIA picture (the real ones could not be reached from the cloud machine).

## The pictures
| File | Look at |
|---|---|
| `01-desktop.jpg` | the forum window, HISTORY, QUEUE, the dock and the player bar together |
| `02-media-cards.jpg` | ENTRY NO. on its own line; the gold corner ticks |
| `03-media-catalogue.jpg` | CATALOGUE at its best here: numbers in a column, thin blue lines |
| `04-media-shelves.jpg` | the headings; a frame closes under its words even beside a tall film |
| `05-forum-thread.jpg` | reading a thread |
| `06-profile.jpg` | a profile's windows over the stars |
| `07-room.jpg` | a room and its bar |
| `08-preferences.jpg` | OBSERVATORY last in the list |
| `09-glass-over-omega.jpg` | the glass over OMEGA at its brightest. From BEFORE `claude/missing-white` |
| `10-over-the-aquarium.jpg` | over the AQUARIUM. The theme darkens that sea, so this is not a light background |
| `11-the-same-page-in-signal.jpg` | the page of `02` in SIGNAL, to compare |

## Questions of taste
1. ENTRY NO. on MEDIA's results: keep or drop?
2. The gold corner ticks: keep or drop?
3. The name: OBSERVATORY, or NIGHT ARCHIVE, or MERIDIAN?
4. Should MEDIA open on CATALOGUE in this theme? Not built: today no theme picks a view.

## Contrast
Ordinary text 14.5:1, gold 11.4:1, quiet blue 9.5:1. The lowest is the quiet blue through the glass with pure white behind it, 4.66:1; on a solid ground, white on a red badge, 4.70:1 (every theme's). The ring is 9.5:1 on the paper. Glass fill 84%.
Moved from the drawing: quiet `#7ea6ff` to `#9ab8ff` (clearer glass), lines `#2e3f73` to `#6379bd` (the first was 1.8:1), pointed at `#172347` to `#1c2a55`.

## Proof
- GitHub, on 7beb143: 306 checks, typecheck, lint, tokens and build, all green. After it only two colour rules were added in this theme's own block (MEDIA's dates and the field hints, both stronger); tokens, four checks and the browser drive were run again here on those.
- `npm run styles`, CRUMB (the default), SIGNAL and EDITORIAL, 19 pages at two sizes, before against 7beb143: 0 look differences. 78 recordings place Next's own invisible route announcer one step along; nothing else moved.
- `scripts/drive-observatory.cjs` (new): picked, kept over a reload, nothing left of it after; numbers in all six views; neither mark in the other 21 themes; the ring on six kinds of key; 390 wide.
- `Temp/check-observatory.cjs` (new). Seen red: a number that skips, a tick and a number let out to other themes; and in the browser, unseen cards taking numbers.
- `scripts/contrast.cjs`: no pair below its floor on the pages read, the forum in all eight materials.
- `check-starfield-ground` leaves OBSERVATORY's own dyes out, as it does EDITORIAL's.
- Two reviews. Mended: numbers skipped with WEB on; numbers began again at 1 on profiles; gold keys did not change under the pointer; row lines too faint.

## Left alone, for the coordinator
- `app/asleep/route.ts:46`: the "site is asleep" page rings TRY AGAIN in `ena`, 1.84:1 here and about 1.9:1 in NIGROSINE. A component, so not touched; `focus-ring` would mend it. The one must-fix still open.
- `app/components/CommentNodeCard.tsx:127`: a matched comment's outline is `ena` too, 1.84:1. Under the brief's 3:1.
- Selected choices filled in `ena` (TagWindow, TagChooser, MediaPicker and others) and the empty part of some progress bars are faint here, as in NIGROSINE.
- EDITORIAL's numbers skip with WEB on, and begin again at 1 on profiles. SIGNAL's gold-key twin: its main keys do not change under the pointer.
- MEDIA's dates through glass over pure white are about 3.3:1 in SIGNAL and 3.4:1 in NIGROSINE.

## Not proved
Speed. The live site and real MEDIA pictures. A truly light background: worked out by arithmetic (white behind the glass), not photographed. The keyboard ring was read from the browser, not looked at on every page.
