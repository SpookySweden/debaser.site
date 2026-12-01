# Themes as data another renderer can wear: `themes.json` (a design, R1201-21)

Written 2026-12-01 from `app/lib/ui/themes.ts` at `main`. **A design: nothing is built.** The theme code belongs to
the frontend lane; this is the shape a small export would take so that anything that is not the site's own page (an
Android bar, a notification, a widget, the browser extension, one day a person's own theme) can wear the same look.

It exists because of one line of Luke's brief (section 3): "Do not lock the Android app into: A single visual theme.
A particular colour palette." The way not to lock it in is for the app to hold **no colours of its own**.

## 1. What a theme is today (checked in the code)

| Fact | Where |
|---|---|
| 19 themes, 9 light and 10 dark | `THEMES`, `themes.ts` :1336; counted by script 2026-12-01 |
| Each has an `id`, a `label`, a `note`, a `scheme` (`light` or `dark`: what the browser's own parts should assume), optionally a `family` (the template it is an option of), a `tile` (the desktop's texture) and an `experimental` flag nothing reads | `Theme`, `themes.ts` :379-407 |
| Each has `tokens`: **42 named colours**, every one a plain hex value picked from one list of named dyes | `ThemeTokens`, `themes.ts` :178 onward; counted by script (a reader agent had said 46; 42 is the count) |
| The names are roles, not colours: `ink`, `paper`, `chrome`, `accent`, `desktop`, the reader's three papers, the five highlight marks, and so on | `THEME_TOKEN_NAMES`, :1363 |
| **Which ink may sit on which surface is a rule, written in the type's comments, not in the data**: `ink` on the field (`paper`, `sun-pale`); `ink-plate` on a light surface that does not change with the theme; `ink-bar` on a deep one | `themes.ts` :166-200 |
| The choice of theme follows the account | `SYNCED_KEYS`, `app/lib/settings/settings-bus.ts` :12 |
| A subset is **already sent to another renderer**: eight values go to the browser extension so its bar wears the theme ("a few values, never a stylesheet") | `ownEyeTheme`, `app/lib/seeing/own-eye.ts` :322-324 |
| The eight materials (ORIGINAL, GLASS, DITHERED, BEVEL, PHOSPHOR, BLUEPRINT, RISO, PLASTIC) are style rules keyed on one attribute, not data | `app/lib/ui/constitution-slot.ts` :15; CSS under `html[data-constitution]` |
| Sizes are separate from themes | `app/theme/tokens.css` (`--scale-type` :22) |

So the colours are already pure data. What is missing is only a way to read them without being the site's own build.

## 2. The export

One file, written by a small script at build time from `THEMES` (so it can never drift from the site), served as a
static file by the site and also copied into the app at its build as the fallback for a first run with no network.

```
{
  "v": 1,
  "made": "<the site build's commit>",
  "default": "<the fallback theme's id>",
  "roles": { ...see section 3... },
  "themes": [
    {
      "id": "sherbet-night",
      "label": "...",          the picker's name, as on the site
      "family": "..." or null,
      "scheme": "dark",
      "tile": "crackle" or null,
      "tokens": { "ink": "#rrggbb", "paper": "#rrggbb", ... all 42 ... }
    }
  ]
}
```

Rules for the file:
- **Every theme carries all 42 tokens.** No inheritance for a reader to work out.
- **Hex values only**, six digits. No CSS functions, no variables, nothing to evaluate.
- `label` and `family` are the picker's words. `note` (the hover tip) is left out: a second renderer has no hover.
- A reader that meets a theme id it does not know (the person picked a theme newer than the app) fetches the file
  again; failing that it wears `default`. It never guesses.
- A reader that meets a token name it does not know ignores it; one that misses a token it needs wears `default`.
  So adding a token never breaks an older app.

## 3. The roles: the part that is not in the data today

A hex list alone lets another renderer paint an unreadable screen, the exact mistake the type's comments warn about
(white ink on a bar that stays blue in both schemes). So the export also states, as data, which ink goes with which
surface:

```
"roles": {
  "field":  { "surface": "paper",     "ink": "ink",       "quiet": "ink-quiet", "accent": "accent-ink" },
  "plate":  { "surface": "sun",       "ink": "ink-plate" },
  "bar":    { "surface": "ena",       "ink": "ink-bar" },
  "chrome": { "surface": "chrome",    "ink": "ink" },
  "fault":  { "surface": "bubble-pale", "ink": "ink-bar" },
  "desk":   { "surface": "desktop",   "pattern": "desktop-dither" }
}
```

A native part asks for a **role** ("draw this as a bar"), never for a token. The pairs above are read from the type's
comments and from the eight values the extension already takes; **they are a proposal to be checked against the
site's own contrast check before anyone relies on them** (`npm run tokens`, `Temp/check-themes.cjs`), and that check
should then cover the roles too, so a new theme cannot ship a role that fails.

## 4. What a native part does with it

| Part | Wears |
|---|---|
| The shell's status and navigation bar colours | `field` surface, and `scheme` to pick light or dark icons |
| The "DEBASER_OS IS ASLEEP" screen, the share sheet, the BROWSER bar | `field`, `plate` for keys, `bar` for the title strip |
| The media notification and lock screen | Android draws these itself; only an accent colour can be offered (`accent`) |
| A widget | `field` and `plate`; Android limits what a widget may draw |

The theme id reaches the shell the way it reaches the extension today: the page tells it when it changes (one
`theme` message with the id; the shell looks the colours up in its own copy of the file).

## 5. What does not come across, said plainly

- **The eight materials.** They are layered style rules (blur, bevels, scan lines, dither, colour mixing). There is no
  data to export. Native parts are drawn in ORIGINAL (flat, with the notched outline) whatever material the person
  wears on the site, and the settings screen says so. Porting a material is hand-work per material, and anything
  that needs a texture needs it as a repeating tile, never as drawn artwork.
- **The moving backgrounds.** They are small engines drawing cells; they run inside the site's page. A native screen
  has a plain `desk` surface.
- **Fonts and sizes.** Out of this file; the native parts follow the phone's own text size setting, which is the
  accessible choice on Android.
- **Artwork.** None is in a theme. Anything a native part needs drawn is a slot waiting for Luke (`.claude/rules/art.md`).

## 6. Later, not now

- **A person's own theme.** The list of themes is closed in code today (`ThemeId` is a fixed list). Once a theme can
  be read as a file with stated roles, a theme a person makes is the same shape plus a contrast check on save. That
  is a feature of its own, with a database change, and Luke's to ask for.
- **The same file for the extension**, in place of its eight hand-picked values.

## 7. Not verified

The role pairs in section 3 against measured contrast in all 19 themes. Whether `default` should be the bright theme
(id `default`) or the dark one the site falls back to (the comment at `themes.ts` :411-414 says the dark theme became
the fallback): the export should copy whatever `themeById` returns for an unknown id. How much of a notification or
widget Android lets an app colour on the Honor's own skin: UNVERIFIED.
