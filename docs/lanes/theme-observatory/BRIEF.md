# ARCHIVE / OBSERVATORY: the third of three new themes (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). A theme is a set of colours and lines for the whole site, picked in PREFERENCES. On 2026-12-16 Luke, asked which of three new looks to build, chose all three (`SPEC-media-redesign.md`, phase 5). SIGNAL / BROADCAST (`1a52f38e`) and EDITORIAL / INDEX (`2e7e34ba`, live 1e242b6b) are done: they are your pattern. This is the last. Luke doesn't write code, has poor eyesight and judges by looking.
Read first: `docs/theming.md`, `docs/design.md`, `.claude/rules/art.md`, `.claude/rules/core.md`, then `git show` of those two commits and `git log --grep=EDITORIAL`.

# The goal
An observatory's record room at night: deep blue-black, pale ink, brass-gold keys, cool blue for what is quiet. MEDIA in it reads like a catalogue of observations. Calm, exact and very readable: neither SIGNAL's green screen nor another plain dark theme.

**Starting colours** (from the first drawing of it; move them for contrast, keep the feeling):

| Desk | Paper | Panel | Ink | Quiet | Keys, titles | Lines | Pointed at |
|---|---|---|---|---|---|---|---|
| `#04070f` | `#0b1224` | `#111a33` | `#e6e1ee` | `#7ea6ff` | `#f6c35e` | `#2e3f73` | `#172347` |

**Its two marks of its own,** made of lines and type only: MEDIA's results numbered `ENTRY NO.`, and thin frames with short gold corner ticks on MEDIA's cards. The empty desk may have a sparse dot pattern (dots are allowed). Nothing drawn: no stars, dials, telescopes or ornaments, no picture made by code.

# What is wanted, precisely
1. **Nothing changes for someone who changes nothing.** The theme is LAST in the picker, the default stays, every stored choice keeps its meaning, no other theme moves by a pixel. Id `observatory`, label OBSERVATORY, note in the others' manner: give two other names to choose from in your report.
2. **Every pair of words and ground at 4.5:1 or better, every focus ring and outline at 3:1.** For Luke's eyes aim the ordinary text well above that (SIGNAL's is 12.6:1).
3. **The whole site in it,** not only MEDIA: the desktop with the dock and a few windows, the forum and a thread, a profile, a room with the player bars, HISTORY, QUEUE, PREFERENCES, over OMEGA and over a light background.
4. **Its own tune for the backgrounds** (`app/lib/backdrops/theme.ts`) and its own glass (`app/lib/ui/glass.ts` and `app/theme/constitution.css`, the same number in both).
5. **MEDIA opens as it does in the other themes** (DENSE, in the view the reader last chose). An old plan had this theme open on the one-line records, now called CATALOGUE; no theme picks a view today. Don't build that: make CATALOGUE look its best here, show it, and ask in your report.
6. Fonts: only what the site already loads.

# The recipe
A few dyes and a token map, last in `THEMES` (`app/lib/ui/themes.ts`) → `npm run tokens -- --write` (writes `app/theme/tokens.css`) → the background tune → the glass fill → the list in `scripts/contrast.cjs` → a dye block in `Temp/check-themes.cjs` → one block in `app/globals.css` under `html[data-theme='observatory']`, at the end.

# Traps, each one met by EDITORIAL
- FOUR checks count or list the themes: `check-dock`, `check-name-colour`, `check-stamps-and-colours`, `check-themes`. 21 becomes 22.
- The glass fill is the LOWEST percent that keeps 4.5:1; `check-constitution` holds it. See-through glass over a dark sky changes the paper's colour: put a picture of it over OMEGA in the first batch.
- `pointed-quiet` must differ from `chrome-dark`. `bubble` is also a ring and an outline: 3:1 on the paper as well as 4.5:1 under `ink-plate`. `--border-width-line` also draws some focus rings: if you thin it, keep the ring at 2 pixels.
- Style `[data-shelves] h2` and `[data-dense-line]` too, not only `.title-line` and the cards. Number only results that show their number, so none is ever skipped.
- `Temp/check-starfield-ground.cjs` hands the drawing every theme's dyes and leaves out only EDITORIAL's by name; the site hands it `engine.ts`'s own. Leave yours out the same way, and say so.
- Pictures: run `next dev` on mock data and open it at `http://localhost` (at 127.0.0.1 the page never comes alive and you photograph loading screens). Wait for the READING words to go.
- `npm run styles` reads MEDIA's desktop pages differently twice running: record each side twice before believing a difference.
- One check: `npm run checks -- --names x.cjs`. Without `--names` the whole suite runs.

# Files
Yours: `app/lib/ui/themes.ts`, `app/lib/ui/glass.ts`, `app/lib/backdrops/theme.ts`, `app/theme/tokens.css` (only by the command), `app/theme/constitution.css`, `scripts/contrast.cjs`, your own block in `app/globals.css`, and your lines in the checks named above. Colours are named by token everywhere else. If a component has to change, stop and say which.
Held by others: `app/globals.css` has blocks of OMEGA's lanes (HOME's switch, the ways of seeing, storms) and the edit card's: touch only your own. `engine.ts`, `CanvasBackdrop.tsx` and `terrain/palette.ts` belong to `claude/missing-white`, which mends how white and black reach the backgrounds: say whether your pictures over OMEGA are from before or after it.

# Proof
- The four checks above, `check-constitution`, `check-starfield-ground`; `npm run tokens`; `scripts/contrast.cjs`; a new claim for what is this theme's alone (the numbers never skip; the ticks and numbers show in no other theme), seen red first.
- `npm run styles`, before and after, for the default theme, SIGNAL and EDITORIAL: no difference.
- A real browser: pick it, reload, it stays; pick another, nothing of it is left. Keyboard only: the ring is seen on every kind of key. At 390 wide nothing scrolls sideways.
- `ui-ux-auditor`; `npm run checks:changed`, typecheck, lint, build; a fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.
- You can't judge speed. It should cost nothing; if you add anything that covers the whole page, name the page for the coordinator to time.

# LUKE SEES IT FIRST
Nothing ships before his answer. About ten JPGs in `docs/lanes/theme-observatory/`, at 1920 and 1280 wide: the desktop with windows, MEDIA's cards, MEDIA's CATALOGUE, SHELVES, a forum thread, a profile, a room, PREFERENCES, glass over OMEGA, the same page in SIGNAL or EDITORIAL to compare. Look at each at arm's length and mend what doesn't read before you hand it in. With them two or three matters of taste he can answer in a word: numbers kept or not, corner ticks kept or not, the name.

# Done
Branch `claude/theme-observatory`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database. Red twice for the same reason: stop and say so.
The last commit's subject says **THEME OBSERVATORY READY**. Your last message: the sha; the pictures' paths and what to look at in each; the lowest contrast in the theme and where; the questions of taste; each check's result and what you saw red; what isn't proved.
