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
  "field":    { "surface": "paper",         "ink": "ink", "quiet": "ink-quiet", "accent": "accent-ink" },
  "panel":    { "surface": "sun-pale",      "ink": "ink", "quiet": "ink-quiet", "accent": "accent-ink" },
  "pointed":  { "surface": "pointed",       "ink": "ink", "quiet": "ink-quiet", "accent": "accent-ink" },
  "read":     { "surface": "pointed-quiet", "ink": "ink", "quiet": "ink-quiet", "accent": "accent-ink" },
  "inset":    { "surface": "ice-pale",      "ink": "ink" },
  "idle":     { "surface": "chrome-dark",   "ink": "ink" },
  "plate":    { "surface": "sun",           "ink": "ink-plate" },
  "status":   { "surface": "acid",          "ink": "ink-plate" },
  "bar":      { "surface": "ena",           "ink": "ink-bar" },
  "fault":    { "surface": "bubble-pale",   "ink": "ink-bar" },
  "screen":   { "surface": "hardware",      "ink": "ink-bar" },
  "disabled": { "surface": "chrome",        "ink": "ink-bar" },
  "page-light": { "surface": "reader-light-paper", "ink": "reader-light-ink" },
  "page-dark":  { "surface": "reader-dark-paper",  "ink": "reader-dark-ink" },
  "page-sepia": { "surface": "reader-sepia-paper", "ink": "reader-sepia-ink" },
  "desk":     { "surface": "desktop", "pattern": "desktop-dither" }
}
```

A native part asks for a **role** ("draw this as a bar"), never for a token. `desk` has no ink on purpose: see 3.2.

### 3.1 Where the pairs come from: the site's own list, not a new one

The first draft of this table (commit `eeb9b3d1`) was read from the type's comments and was **wrong in one place**:
it put `ink` on `chrome`. Measured, that pair is between 1.14:1 and 1.18:1 in all nine light themes, which is
invisible text. The site already knew: `chrome` is "the quiet dark furniture", and its label wears `ink-bar`.

So the table above is no longer a proposal of this document's own. It is **the list the site already checks**: the
`PAIRS` list in `Temp/check-themes.cjs` :136-170, 23 different ink-on-surface pairs, each one "a pair that actually
exists in the markup", each required to clear 4.5:1 (the usual floor for readable text) in every theme. The roles are
those pairs, grouped by surface and given a name. Nothing is added and nothing is left out.

The design consequence: **the export's `roles` and the check's `PAIRS` should be one list in one file**, read by
both, so a role can never be shipped that the check does not hold, and a new theme that fails a role fails the site's
check before it reaches a phone. That is a small change in the frontend lane's files (a card for the coordinator; it
is not this card's to make).

### 3.2 Measured, 2026-12-01

By a read-only script kept in the session's scratch folder (it loads `THEMES` from `themes.ts` and applies the
standard contrast formula); 19 themes, the worst theme shown. This is this session's own arithmetic, not a run of the
site's check, which needs a build and was not run for a document.

| Role | Ink on surface | Worst ratio | In which theme |
|---|---|---|---|
| field | `ink` on `paper` | 10.88 | clementine |
| field, quiet | `ink-quiet` on `paper` | 8.95 | clementine |
| field, accent | `accent-ink` on `paper` | 5.51 | sherbet-mint |
| panel | `ink` on `sun-pale` | 11.16 | sherbet-pink |
| panel, quiet | `ink-quiet` on `sun-pale` | 8.44 | tigerbread-crumb |
| panel, accent | `accent-ink` on `sun-pale` | 4.96 | sherbet-pink |
| pointed | `ink` / `ink-quiet` / `accent-ink` on `pointed` | 5.85 / 5.38 / 4.71 | sherbet-night / tigerbread-toasted / sherbet-pink |
| read | the same three on `pointed-quiet` | 5.85 / 5.51 / 4.76 | sherbet-night / sherbet-night / overdrive-glitch |
| inset | `ink` on `ice-pale` | 11.16 | sherbet-pink |
| idle | `ink` on `chrome-dark` | 11.16 | sherbet-pink |
| plate | `ink-plate` on `sun` | 9.15 | tigerbread-charred |
| status | `ink-plate` on `acid` | 9.35 | default |
| bar | `ink-bar` on `ena` | 4.77 | sherbet-mint |
| fault | `ink-bar` on `bubble-pale` | 4.70 | clementine |
| screen | `ink-bar` on `hardware` | 21.00 | every theme (black and white) |
| disabled | `ink-bar` on `chrome` | 15.20 | tigerbread-crumb |
| page-light / -dark / -sepia | each paper's own ink | 16.79 / 13.90 / 9.42 | clementine |

Every role clears 4.5:1 in all 19 themes. The thinnest margins are the ones to watch when a theme is added: `bar`
(4.77), `fault` (4.70), the accent ink on a pointed row (4.71).

**What must never carry text with one fixed ink** (each fails somewhere, measured the same way):

| Surface | What happens |
|---|---|
| `desktop` | **No ink is readable on it in every theme.** `ink` fails in five themes (down to 2.50 in clementine); `ink-bar` and `ink-plate` fail in more; even choosing the ink by light or dark scheme fails in three. A native part never writes straight onto the desk: it puts a `field`, `panel` or `plate` on it first, as the site's windows do |
| `chrome` with `ink` or `ink-plate` | 1.14 to 1.18 in the light themes, 1.00 with `ink-plate` in the dark ones. Only `ink-bar` (the `disabled` role) |
| `chrome-dark` with `ink-bar` or `ink-plate` | 1.00 to 1.88. Only `ink` (the `idle` role) |
| `hardware` with `ink` | 1.00 to 1.22 in the light themes. Only `ink-bar` (the `screen` role) |
| `sun` with `ink` | 1.06 to 2.07 in the ten dark themes. Only `ink-plate` (the `plate` role) |
| `accent` | Readable only if the ink is picked by scheme (`ink-bar` in light themes, `ink-plate` in dark: worst 7.84). The site has no such pair, so it is **not a role**: `accent` is a colour for marks, lines and Android's own notification tint, not a surface for words |
| `bubble` | `ink-plate` reads on it everywhere (worst 5.76), but the site has no such pair: not a role until the site needs one |
| `ice` | Readable only with the ink picked by scheme: not a role |

## 4. What a native part does with it

| Part | Wears |
|---|---|
| The shell's status and navigation bar colours | `field` surface, and `scheme` to pick light or dark icons |
| The "DEBASER_OS IS ASLEEP" screen, the share sheet, the BROWSER bar | `field`, `plate` for keys, `bar` for the title strip, `disabled` for a key that cannot be pressed, `fault` for a refusal |
| The REMOTE pad's readout (what is playing, the time) | `screen` |
| The media notification and lock screen | Android draws these itself; only a tint can be offered (the `accent` colour, never with words of the app's own on it) |
| A widget | `field` and `plate`; Android limits what a widget may draw |
| A native reader, if one is ever built | `page-light`, `page-dark`, `page-sepia`: the same three papers as the site's reader |

The theme id reaches the shell the way it reaches the extension today: the page tells it when it changes (one
`theme` message with the id; the shell looks the colours up in its own copy of the file). Built 2026-12-02
(BRIDGE.md section 13): the ground behind the page, ASLEEP and the bar icons follow the pick and the next start.

## 5. What does not come across, said plainly

- **The eight materials.** They are layered style rules (blur, bevels, scan lines, dither, colour mixing). There is no
  data to export. Native parts are drawn in ORIGINAL (flat, with the notched outline) whatever material the person
  wears on the site, and the settings screen says so. Porting a material is hand-work per material, and anything
  that needs a texture needs it as a repeating tile, never as drawn artwork.
- **The moving backgrounds.** They are small engines drawing cells; they run inside the site's page. A native screen
  has a plain `desk` surface, with no words set straight on it (3.2).
- **Fonts and sizes.** Out of this file; the native parts follow the phone's own text size setting, which is the
  accessible choice on Android.
- **Artwork.** None is in a theme. Anything a native part needs drawn is a slot waiting for Luke (`.claude/rules/art.md`).

## 6. Later, not now

- **A person's own theme.** The list of themes is closed in code today (`ThemeId` is a fixed list). Once a theme can
  be read as a file with stated roles, a theme a person makes is the same shape plus a contrast check on save. That
  is a feature of its own, with a database change, and Luke's to ask for.
- **The same file for the extension**, in place of its eight hand-picked values.

## 7. Not verified

The role pairs in section 3 are now measured (3.2), but by this session's own script, not by a run of the site's
check (`Temp/check-themes.cjs` through `npm run checks`): the two use the same formula and the same list, and the
site's check is what holds a theme to it from then on. The single shared list of 3.1 does not exist yet. Whether `default` should be the bright theme
(id `default`) or the dark one the site falls back to (the comment at `themes.ts` :411-414 says the dark theme became
the fallback): the export should copy whatever `themeById` returns for an unknown id. How much of a notification or
widget Android lets an app colour on the Honor's own skin: UNVERIFIED.
