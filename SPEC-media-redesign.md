# SPEC: MEDIA redesign (2026-12-16, Lane 2)

Luke's brief (2026-12-16, 15 sections, pasted in the Lane 2 coordinator session) plus his three extras: an adaptive media
canvas, a SIGNAL / BROADCAST theme, progressive-disclosure search with removable chips. Audit:
`I:\DEBASER\sessions\lane2-media-audit.md`. His answers (box, 2026-12-16): build CARDS + LAYOUTS first; build all three new
themes (SIGNAL / BROADCAST, EDITORIAL / INDEX, ARCHIVE / OBSERVATORY) besides refining the current look.

## Rules for every phase
- The engine stays: `WebItem` normalisation, tags, associations, the keys (WATCH, KEPT, [ HEAR ], DISCUSS, queue, playlist,
  download), the default ranked feed, the phone tree sharing `use-media-search.ts`. Metadata only: no likes, views or
  ratings to the browser (`check-web-types`). Third-party text plain; thumbnails hotlinked; player loads on PLAY only.
- Components name tokens only (`docs/theming.md`); `npm run tokens`; no hard-coded colours; every layout in every theme.
- No artwork drawn by code: type-specific thumbnail fallbacks are tile patterns, dithers and type marks that already exist
  (`MediaKindMark`), or slots (`SpriteSlot`) for Luke's drawings.
- Desktop first; at 390 wide, no sideways scroll (the phone tree is separate: untouched until Luke says).
- Smallest change per phase, each its own commit, each proved locally on mock data (`docs/commands.md`), then pushed on the
  coordinator's word. No database changes.

## Phases
1. CARDS + LAYOUTS (first, now). Split `WebStream.tsx`'s row/card code into small components (a card per kind: video,
   audio, book, article/text, image; shared frame, title, source, date, duration, tags); type-specific missing-thumbnail
   fallbacks; text always readable over imagery; actions reachable without hover (touch); expandable metadata (DETAILS
   stays). Presentation modes keep GRID, LIST, COMPACT, LARGE and gain EDITORIAL (a featured item with smaller related
   ones) and a DENSE catalogue line (title, source, kind, date, tags, quick actions). Switching is instant and keeps
   query and filters; the mode joins the URL (`view=`) as well as the saved preference.
2. SEARCH. Simple box by default; an expandable ADVANCED workspace over the real syntax (`in:`, `type:`, `from:`,
   `lang:`, `sort:`, `vibe:`, `is:live`); a line saying how the query is read; pasted-link recognition shown; active
   filters as removable chips with CLEAR ALL; recent searches; typing-delay and cancelling of old requests
   (AbortController); no capability the backend lacks (no duration/date-range filters unless added with a backend).
3. FILTERS. Groups CONTENT / SOURCE / ORDER (and PERSONAL where the data exists), collapsible, searchable, count badges,
   presets saved per account in this browser; state in the URL (folds and scroll not).
4. DISCOVERY. The ranked feed's lanes shown as named sections (picked for you, continue, new from followed, community)
   with a switch of the feed's assumption; only what the existing rankers support.
5. THEMES. SIGNAL / BROADCAST, EDITORIAL / INDEX, ARCHIVE / OBSERVATORY as real themes in `themes.ts` (tokens, glass fills,
   contrast 4.5:1, focus ring 3:1, `/specimen`); never disturbing TIGERBREAD CRUMB, LIQUID GLASS, STARFIELDPLUS.
6. MOBILE + A11Y + POLISH: keyboard navigation, focus, labels, reduced motion, bottom-sheet filters (phone tree, with
   Luke's word), microinteractions, empty/error/loading states. The dock's MediaWindow (`MediaGridCard`) joins the new
   cards.

## Proof per phase
`npm run verify`, `checks:changed`, mock-data drive of the page with pictures in two themes, `npm run styles --compare`
for no-change refactors, then the house loop to main. Report: what Luke sees, what was preserved, what is left.
