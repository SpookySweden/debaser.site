# Theming: how the look is changed

Every visual value on the site lives in three files, and components ask for **names**, never values.
`npm run tokens` (inside `npm run verify`) fails if a raw value creeps back in anywhere else. Vercel runs
only the build, not verify, so a push that skipped verify is not stopped: run verify before pushing.
To see everything at once, open **`/specimen`** (not linked from anywhere): both themes side by side,
every colour, ink-on-surface pair with its contrast, text size, face, line, key, spacing step, layer
and motion, with the measured value beside each.

| What | Where | Names components use |
|---|---|---|
| Sizes, spacing, lines, faces by job, layers, motion, the dials | `app/theme/tokens.css` | `text-label`, `p-2`, `border-line`, `font-mono`, `z-popout`, `animate-flash` |
| The faces themselves (which fonts load) | `app/theme/fonts.ts` | `--face-pixel` (only tokens.css reads it) |
| Colours: the nine dyes, and which dye plays which part in each theme | `app/lib/ui/themes.ts` | `bg-paper`, `text-ink`, `border-ink-plate` |

## The starting look (2026-12-25)
Luke: "make my accounts 'sweden' site preferances the default now". Somebody with nothing chosen sees **OBSERVATORY** (`FALLBACK_THEME`),
**ORIGINAL** (`DEFAULT_CONSTITUTION`) and **CYCLICAL OMEGA** (`DEFAULT_BACKDROP`), with APPLY THEME TO BACKDROPS off
(`theme-pref.ts`), the PINK cursor, and the bar PROJECTS, MEDIA, DOCS, STREAM, ANIMATE, MODULOS. The look's storage keys did not
move, so a look somebody picked stays theirs; the bar's did (`debaser-modules-v3`). What follows is the change before it.

### Before: R1201-34, 2026-12-01
Luke: "identify these preferances and default them for all users", then "The look only" and "Everyone once". A visitor with
nothing chosen sees **TIGERBREAD CRUMB** (`FALLBACK_THEME` in `themes.ts`, first in the picker), **LIQUID GLASS** (`DEFAULT_CONSTITUTION`;
ORIGINAL, `PLAIN_CONSTITUTION`, where a browser can't wear glass) and **STARFIELDPLUS** (`DEFAULT_BACKDROP`). "Everyone once": the
three browser keys moved (`theme.v3`, `constitution.v2`, `backdrop.v3`) and so did their account names (`theme3`, `constitution2`,
`backdrop3`; the backgrounds row reads its choice only from `v: 2`), so every browser and account landed on it once and can choose
again; STARFIELDPLUS numbers were never touched. Change the starting theme: `FALLBACK_THEME`, then `npm run tokens -- --write`.
Known limit (accepted): a tab left open from before still knows only the old names; if it saves a synced setting, at most once a
person one fresh browser signing in later shows the starting look instead of their new choice. No old look ever comes back.
Proof: `Temp/check-new-defaults.cjs`, `scripts/drive-new-defaults.cjs`.

**Top-bar words on glass.** Under LIQUID GLASS the band is see-through, so a module's colour (the page you're on, the hover
colours, the swatches MODULOS offers) is worked out against the glass at its worst, not the solid bar: `glassBar`/`glassBars` in
`app/lib/ui/glass.ts`, which copies each theme's fill and the sheen from `app/theme/constitution.css` (change a fill in both;
`Temp/check-constitution.cjs` fails if they differ). Solid-bar colours are unchanged. Proof: `Temp/check-topbar-word.cjs`.

## The keyboard's ring (R1130-59, 2026-12-02)
Whatever the keyboard is on wears a 2px dotted ring one pixel out: plates, fields (with the pale panel), and every bracket key
(`.key:focus-visible`; a key on a surface that sets `--key-ink` rings in that ink). Its colour is the theme's `focus-ring`:
`bubble` where it stands off the window and the pale panel 3:1, the theme's `accent-ink` where it doesn't (CRUMB, the SHERBET
PINK and MINT, the MARMALADE lights, CLEMENTINE). A key filled in the accent rings in `focus-ring-accent` (Emerald on the dark
themes, the accent ink elsewhere). A component's own ring asks for `outline-focus-ring`, never `outline-bubble`.
`Temp/check-focus-ring.cjs` reads every ring rule and class and holds each to 3:1 in every theme;
`scripts/drive-spoken-names.cjs` proves it in a browser and lists any key with no spoken name.

## Change a colour
- **A dye in both themes** (say Royal Blue): edit it in `DYES` at the top of `themes.ts`. Not quite
  everywhere: `app/lib/profile/name-colours.ts` keeps its own copy of the swatch for people's chosen name
  colours, and the online lamp and the site account's name read from there - change it there too.
- **What plays a part in one theme** (say the dark windows' fill, `sun-pale`): edit that token in
  `DARK_THEME` or `DEFAULT_THEME`, pointing it at a dye.
- Then run `npm run tokens -- --write`. It rewrites the colour block in `tokens.css` (what a page shows
  before its script runs). `npm run tokens` fails until you do.
- Check contrast: `/specimen` shows every ink on every surface with its ratio (4.5 is the floor), and
  `npm run checks` (`Temp/check-themes.cjs`) does the arithmetic for every pair the site uses.
- A new colour job (a token): add it to `ThemeTokens` and both themes in `themes.ts`, then `--write`.
- People's own colours (a name's swatch, a tag's hue) and the character workbench's figure paint are
  data, not the look: `name-colours.ts`, `tag-vocabulary.ts`, `app/lib/character/`. The guard skips them.

## Change a font
- **Swap the site's face**: in `app/theme/fonts.ts`, change `IBM_Plex_Mono` on the import line to another
  Google font (`import { VT323 as PixelFace } from 'next/font/google'`). Every job follows. (The variable
  is still called `--face-pixel`, from when the face was a pixel face; it is the site's face, whatever it is.)
  - A face with several weights wants `weight` listed (or removed, for a variable font).
  - **`font-bold` trap:** about 450 elements carry `font-bold`. It does nothing today because the site's
    family is weight 400 of IBM Plex Mono only and `font-synthesis` is off. Adding a bold to that family
    (`weight: ['400', '700']`) turns all of them bold at once. Decide before doing that: remove the
    `font-bold`s, or accept them.
  - **The one heavier weight** (Luke, 2026-11-14) dodges that trap: Plex Mono 600 is loaded as a second
    family (`--face-strong` in fonts.ts), and only `font-strong` (`--font-strong` in tokens.css) wears it.
    A swap of the site's face should swap this line too.
  - A wider or narrower face changes how much fits: Plex Mono is ~20% wider than DotGothic16 was. After
    a swap, screenshot the tight strips (player bar, side panel, title lines with extras) at 1440 and 390.
  - Add the new face's name to `FACES` in `scripts/check-tokens.cjs`, so naming it outside the registry
    is refused like the others.
  - A face of your own: `next/font/local` (`localFont({ src: './face.woff2', variable: '--face-pixel' })`).
- **Give one job its own face** (say titles): load a second face in `fonts.ts` with its own variable
  (`--face-display`) and add it to `FACE_VARIABLES`, then point the job at it in `tokens.css`
  (`--font-display: var(--face-display), ...`). Titles do not wear `--font-display` yet (it would change
  their fallback faces); add `font-family: var(--font-display);` to the `.title-line` rule in globals.css.
- The jobs: `--font-body` (everything), `--font-mono` (fields, numbers, code), `--font-display` (titles,
  once wired), `--font-emote` (RADI-OH's faces: must be monospaced with a true lowercase).

## Change the scale
Two dials at the top of `tokens.css`:
- `--scale-type: 1` - every text size. `1.1` is everything 10% bigger.
- `--scale-space: 1` - every padding, gap, margin and box size on Tailwind's scale (`p-2`, `gap-3`, `w-56`).

Two floors: the 44px phone tap target (`--spacing-tap`, used as `min-h-tap` / `min-w-tap`) ignores the
space dial entirely, and the phone's field text (`--text-field-phone`, which stops the phone zooming in)
never goes below 16px but does grow with the type dial above 1.
Outline thickness is a value, not a dial: `--border-width-line` (2px). Keep it a whole number of pixels.

To change one size rather than all: edit its token (`--text-label: calc(13px * var(--scale-type))`).

## The names
- **Text, by job:** `text-label` 13 (the floor), `text-key` 14, `text-prose` 15, `text-title` 16,
  `text-heading` 18, `text-display` 20, `text-headline` 24. `text-sm`, `text-base`, `text-xl`, `text-4xl`,
  `text-5xl` are Tailwind's steps and carry their own line spacing (mostly phone key sizes and page headings).
  Tailwind's other steps (`text-xs`, `text-lg`, `text-2xl`, `text-3xl`, `text-6xl` and up) are switched
  off and would render no size at all; the guard refuses them.
- **Line spacing:** `leading-tight/snug/normal/relaxed`, and `leading-readout` (14px) for single-line readouts.
- **Spacing:** Tailwind's unit, in quarter steps: `py-0.5` is 2px, `py-0.75` 3px, `gap-2.5` 10px.
- **Lines:** `border-line` (and `border-t-line`, ...), `border-thick`, plain `border` for a hairline.
- **Colours:** see `ThemeTokens` in `themes.ts` for what each job is for. `ink-plate` is Black and
  `ink-bar` is White in both themes (they replaced `black` and `white`).
- **Layers:** `z-menu` 70, `z-dock` 90, `z-banner` 95, `z-float` 99, `z-popout` 100, `z-overlay` 120, `z-cursor` 130 (the CAT cursor). Small stacking
  inside one component keeps `z-10`..`z-50`.
- **The press:** `translate-y-press` (1px).

## Constitutions: what the surfaces are made of (SPEC-constitution.md, 2026-12-01)
A theme picks the colours; a **constitution** picks the material: outline, depth, see-through, texture, corners. Eight,
chosen in PREFERENCES above THEME and saved to the account: ORIGINAL, LIQUID GLASS (the default from 2026-12-01 to 2026-12-25; ORIGINAL since), DITHERED, BEVEL,
PHOSPHOR, BLUEPRINT, RISOGRAPH, SOFT PLASTIC. Every theme and background works on every one.
- **Where:** the list is `app/lib/ui/constitution-slot.ts` (`CONSTITUTIONS`); the materials are `app/theme/constitution.css`,
  one block each, every rule under `html[data-constitution='<id>']`. ORIGINAL has no rule at all, so it is the site as
  drawn, to the pixel. A material reaches the `.frame` family (every notched outline), windows (`data-surface="window"`)
  and the few shell pieces marked `data-surface="shell"` / `"band"`; a new component made of `.frame` or `.key` is
  covered by being one.
- **Change a material:** its amounts are `--con-*` properties at the top of its block. Colours only as mixes of the
  theme's (`color-mix(in srgb, var(--color-sun-pale) 96%, transparent)`), so every theme recolours it; `npm run tokens`
  still refuses a raw colour there. Keep all five background layers (`var(--con-bare), <picture or var(--frame-art)>`),
  never `background-image: none` (it would hide a drawing Luke files for a plate). Never set `outline` (it is the focus
  ring) and never `backdrop-filter` (it made dragging slower, step 2).
- **Add one:** an id and a line in `CONSTITUTIONS`, a block in `constitution.css`, a branch in
  `scripts/drive-constitution.cjs`' `material()`; then the proof below.
- **Proof:** `node Temp/check-constitution.cjs` (through `npm run checks -- --only check-constitution`); every theme x
  every constitution read for contrast with `npm run contrast -- --url <dev>/forum --constitution all` (see-through
  fills read over black and over white, the worst a moving background can do); the drive
  `node scripts/drive-constitution.cjs --base <dev> --styles <ids> --previews --specimen` (focus rings against
  ORIGINAL's, the previews, the fallbacks, a contact sheet). `/specimen`'s CONSTITUTIONS section wears one on the
  page without saving it.
- **Fallbacks:** a browser with the system's high-contrast colours on (`forced-colors`), or one that can't mix colours
  (`color-mix`), wears ORIGINAL from the first paint and keeps the choice; PREFERENCES says why. Under reduced
  transparency LIQUID GLASS turns solid. No material moves.
- **The previews** beside each row are small same-origin frames (`app/components/ConstitutionPreview.tsx`) given the
  page's style sheets and `<html>` attributes, because a material's rules sit on `<html>` and can't be scoped to a box.

## What the guard refuses (`npm run tokens`)
Outside the three token files, under `app/`: colour values (`#hex`, `rgb()`), Tailwind's own palette
(`border-black`, `text-red-500`), a bracketed value on a look utility (`text-[13px]`, `py-[2px]`,
`z-[90]`, `leading-[14px]`), a numbered line width (`border-2`), a named face or `font-sans`, a literal
colour or text size in a `style={{}}`, and in CSS a literal `font-size`, `font-family`, `z-index`, line
width or spacing (use `var(--text-label)`, `--spacing(2)`, `var(--border-width-line)`). Layout sizes in
brackets are allowed (`w-[22rem]`, `max-h-[62vh]`, grid templates). Known exceptions, each with its
reason, are the `EXCEPTIONS` list in `scripts/check-tokens.cjs`.

## Proving a change moved nothing
For a refactor that should not change the look (moving values onto tokens, renaming classes):
1. Build and start the site (`npm run build`, then `npm start -- -p 3210`) *before* the change, and run
   `npm run styles -- --out Temp/styles/before` (add `--signin` for a second pass signed in as test account A).
2. Make the change, rebuild, restart, record `Temp/styles/after` the same way.
3. `npm run styles -- --compare Temp/styles/before Temp/styles/after` - every element's computed look,
   15 pages, desktop and phone, both themes. It must say `0 look differences, 0 with a different tree`.
   A different tree means the page itself changed between recordings (new content, or a signed-in
   account's saved windows): explain it before trusting the recording.

## Traps
- **Two classes for one property on one element** (`py-1` and `py-0.5`, `gap-1` and `gap-0.75`): Tailwind
  decides by its own sort order, not by the order in the class list - and named steps sort by size, while
  bracketed values (`py-[2px]`) sort after all of them. Two such pairs were hiding behind that rule when
  this framework moved the brackets onto the scale (the compact tag chip, the side panel's log-in key).
  Put one value per property on an element; give a variant its own string rather than adding on top.
- An `@theme` reset (`--color-*: initial`) clears every name declared *before* it. The colour reset lives
  once, inside the generated block; the guard refuses a second one. (One below the block wiped every
  colour during the build of this framework.)
- Do not reset `--font-*`: it also takes the weights `font-bold` reads.
- A token name must not be both a colour and a size (`text-label` works because there is no `--color-label`).
- A framed element (`.frame`, keys) takes its outline colour from `--frame-line`, never a `border-*`
  colour utility (that squares the notched corners).
