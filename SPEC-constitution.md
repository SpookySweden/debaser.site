# CONSTITUTION: what the site is made of (card R1130-30, 2026-11-30)

## Luke's words
- 2026-11-30, to the coordinator: "New feature request. Create it in 5 steps comprehensively. New setting in preferences
  above themes. Called constitution, with different styles for the site such as liquid glass and dithered look into at
  least 7 unique options. Themes apply to these as well as backgrounds."
- The same day, for the run: "prompt me in batches for log ins etc again, only if absolutely necessary" and "leave nothing".

## What it is
A new setting, CONSTITUTION, in PREFERENCES directly above THEME. A theme picks the **colours**; a constitution picks
the **material** the surfaces are made of: windows, the side panel, the top bar, the music bar, menus, keys, panels and
fields (their outline, depth, see-through, texture and corners). Any theme × any constitution × any background works.

## The eight styles (what you will see)
1. **ORIGINAL** (the default). Today's site, exactly: flat paper surfaces, the notched 2px ink outline.
   Nothing changes by a pixel until someone picks another one.
2. **LIQUID GLASS.** Clear glass in the theme's colours: the page window and the music bar are see-through, so the
   background shows faintly through them; floating windows are solid glass. A soft sheen across the top, a thin light
   rim along the top edge, soft shadow under, rounded corners. (Built frosted first; changed in step 2, see Risks.)
3. **DITHERED.** The chrome (title bars, the top band, the side panel, the music bar) is filled with a fine two-tone
   checker dither of the theme's own inks, like an old 1-bit screen; what you read on stays solid. Outlines crisp and
   square, a hard offset shadow under windows.
4. **BEVEL.** Chunky raised panels and keys, light on the top-left edge and dark on the bottom-right, like a 90s desktop.
   Pressed keys and fields sink in.
5. **PHOSPHOR.** A CRT monitor: faint scanlines, outlines and text that glow softly in the theme's colours. It keeps
   the theme's light or dark; with a dark theme it is the monitor at night.
6. **BLUEPRINT.** Draughtsman's paper: surfaces carry a faint measuring grid, outlines turn into thin dashed lines.
   Solid (built in step 3: see-through windows show the one underneath as ghost text, as LIQUID GLASS found).
7. **RISOGRAPH.** Printed on a riso: a soft grain over every surface and a second-colour outline printed a hair off
   register, like two inks that didn't quite line up.
8. **SOFT PLASTIC.** Smooth moulded plastic: round corners, a soft highlight on top and a soft shadow underneath, no hard
   outline. Keys look like rubber buttons.

R1201-06 (2026-12-01): BEVEL, RISOGRAPH and SOFT PLASTIC read as ORIGINAL at a glance in the step-5 close-up, so each
got a signature that shows at sheet size. BEVEL: a thick 3px edge (a 2px ring outside the box), etched-groove title
rules, bracket keys raised as 90s buttons. RISOGRAPH: the second ink a full 3px off register, up and to the left, and
halftone-dot title rules. SOFT PLASTIC: 16px windows, pill keys and one-line fields, moulded lips and a soft rim.

All eight are materials (blur, gradients, dithers, scanlines, grids, grain, shadows): no drawn texture, ornament,
icon or picture (`.claude/rules/art.md`). Colours always come from the theme in force.

## Architecture (the smallest thing that reaches the whole site)
- **One choice, the cursor/backdrop pattern** (`app/lib/ui/cursor-slot.ts`, `backdrop-slot.ts`):
  `app/lib/ui/constitution-slot.ts` keeps the choice in a window slot, writes `data-constitution="<id>"` on `<html>`,
  and has a `<head>` boot script so the page never flashes the wrong material. Remembered in the browser
  (`debaser.site.constitution.v1`) and synced to the account by adding `constitution` to `SYNCED_KEYS`
  (`app/lib/settings/settings-bus.ts`): the account's settings are one jsonb blob of named keys, so **no database
  change**. ORIGINAL writes no attribute value that any rule matches.
- **One stylesheet, one block per material**: `app/theme/constitution.css`, imported from `app/globals.css`. Every
  rule sits under `html[data-constitution='<id>']`, so ORIGINAL has no rule at all and cannot move a pixel. Each
  material's amounts (blur radii, alpha amounts, grid sizes) are `--con-*` custom properties at the top of its block;
  `npm run tokens` still reads the file and refuses a raw colour in it (a code-review finding, step 1).
- **The surfaces it reaches**: the `.frame` family in `app/globals.css` (`.frame, .key, .plate*, .title-bar-button,
  .glyph-button, .shelf-chip, .bevel-*, .panel*, .field*`) is every notched outline on the site, and windows are
  `frame bg-sun-pale` (`DockWindow`, `PopoutWindow`). The few shell pieces that draw their own border (side panel,
  top bar, music bar, the page window) get one hook attribute, `data-surface="shell"`, and nothing else changes in them.
- **Themes on top for free**: the theme writes `--color-*` on `<html>`; every material mixes those
  (`color-mix(in srgb, var(--color-sun-pale) 72%, transparent)`), so a theme change recolours every material.
- **Why not seven stylesheets or per-component cases**: the outline is already one rule set, so one attribute selector
  per material reaches 700+ components at once and a new component is covered by being a `.frame` or `.key`.
- Outside: plain CSS only (REUSE CARD `docs/catalogue/cards/R1130-30.md`). liquid-glass-react was rejected (a wrapper
  per surface; refraction is Chromium-only). No new dependency.

## Readability and speed (fixed for every style)
- Text on a see-through surface keeps 4.5:1 against the worst case: see-through surfaces that carry text keep 96% of
  their fill, with an 8% sheen, so no background (black under a light glass, white under a dark one) can wash words
  out. Step 4 measured every theme × every constitution on the board and MEDIA (`npm run contrast -- --constitution
  all`): the 90% fill and 14% sheen of step 2 let six themes' window titles fall to 3.6-4.2:1, so the glass shows the
  background more faintly than first built. `Temp/check-constitution.cjs` holds every theme to it.
- No background blur (`backdrop-filter`) in any material (step 2, measured): dragging a window must not get visibly
  slower. The browser drive holds every material to within a tenth of ORIGINAL's frames while ARCADE is dragged, on the
  gaming PC's graphics card with the PC to itself.
- Calm fallback: if the person asks for reduced transparency, LIQUID GLASS turns solid; under reduced motion nothing in
  a material moves (none of them animate anyway).
- Fallbacks (step 5): with the system's high-contrast colours on (Windows contrast themes, `forced-colors`), or in a
  browser that can't mix colours (`color-mix`, older Safari and Firefox), the site wears ORIGINAL from the first paint
  (the boot script asks too), the choice is kept for a browser that can, and PREFERENCES says why in a line.
- Previews (step 5): each CONSTITUTION row has a small live preview, a tiny window drawn in that material in the theme
  on now, inside a same-origin frame that runs no script (a material's rules sit on `<html>`, so a preview in the page
  would be made of the page's material too). Built in an idle moment after PREFERENCES opens: the drive saw no long
  task while opening and all eight in about 0.4 s on the mock dev server.
- Focus rings stay visible on every material.
- 2026-12-01, coordinator's ruling, told to Luke as a reversible default (R1201-13): on LIQUID GLASS alone the ring gains a
  paper halo, drawn as a shadow; the outline itself is ORIGINAL's. Each theme's glass is as clear as keeps 4.5:1 (Luke,
  2026-12-01: "Clear per theme"), and in each theme the ring with its halo is at least as strong as its ring on ORIGINAL.
  The halo is one rule in `constitution.css`; deleting it leaves the bare ring. Not on a document being edited (coordinator,
  2026-12-01).

## The five steps (one push each)
1. **The layer.** The slot, boot script, account sync, `constitution.css` (empty blocks), the CONSTITUTION section above
   THEME showing ORIGINAL picked. Proof: capture + audit identical to before; a check that the setting is above THEME,
   sets `data-constitution` and is remembered, seen failing first.
2. **LIQUID GLASS and DITHERED**, across the whole site.
3. **BEVEL, PHOSPHOR, BLUEPRINT, RISOGRAPH, SOFT PLASTIC.**
4. **The grid.** Every theme × every constitution × a still and a moving background read for contrast and focus, fixed;
   `/specimen` gets a CONSTITUTIONS section; `ui-ux-auditor` once.
5. **Finish.** A small live preview of each material in the setting, the fallbacks, 390 wide not broken, `docs/theming.md`,
   `docs/design.md`, `docs/STATE.md`.

Each step: shots from a local mock dev server (desktop with windows, forum, MEDIA, music bar, a menu open, preferences)
under two contrasting themes and one moving background; a contact sheet in
`I:\DEBASER\sessions\handovers\constitution-shots\`; one code-reviewer; the house loop to live.

## Defaults taken (no question for Luke)
- Kept where THEME is kept: the browser plus the account's settings blob (no database change).
- Eight styles, not seven: ORIGINAL plus seven new ones, so Luke's "at least 7" holds even counting only the new ones.
- Names are set in capitals like the themes; the order is the list above.
- Corners: LIQUID GLASS and SOFT PLASTIC round them; the others keep the notched or square corner.

## Risks
- Blur: measured in step 2 on the gaming PC alone (frames a second, still / dragging ARCADE): ORIGINAL 60 / 60;
  frosted floating windows and music bar 41 / 30 (a 6px blur no better); the page window frosted too 17 / 15; no blur
  60 / 60. The site's backgrounds move, so a frosted surface re-blurs them every frame. So no material blurs (the
  check refuses it). A frosted LIQUID GLASS could come back only over still backgrounds, if Luke wants it (not built).
- Clear glass over other windows shows their words as ghost text (seen at 90% and 97%): floating windows are solid.
- `backdrop-filter` on a surface would also make it the containing block of every fixed thing inside it (menus, the
  comic zoom, a stream room's floating box): another reason no material uses it.
- The SVG refraction of "real" liquid glass works in Chromium only and can't be feature-tested: left out; maybe a
  Chromium-only extra in step 5.
- Software-rendered shots (no GPU) draw blur differently from a real graphics card: each proof says which machine made it.
- The frame family's background is five layers with five sizes (four outline stripes and `--frame-art`, the face a
  drawing of Luke's is filed for). A material keeps all five: `var(--con-bare)` (four transparent stripes) plus
  `var(--frame-art)` or its own picture. `background-image: none` would hide a filed drawing, and a lone layer takes
  the first stripe's size, a 2px strip under the top edge: step 2's glass sheen shipped that way and showed on the
  music bar only, until step 3 (code review, 2026-12-01). The check refuses both; the drive counts the layers.
