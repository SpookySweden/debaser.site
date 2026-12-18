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

## Phase Q: the QUEUE window (Luke, 2026-12-16: "this needs similar overhauling to the media ui ... i love the design currently so keep that in mind, keep the design ethics from the previous prompt entirely in mind", full permission to act)
Seen in his three pictures: the QUEUE window (`StreamQueueWindow.tsx`, `QueueSearchFilters.tsx`, `QueuePlaylists.tsx`) with a search box (`type:books`), a TITLE box,
SOURCE / TYPE / VIBE / SORT rows of bracket keys, a results list of one-line rows with [ + ADD ], SAVE AS PLAYLIST / LOAD A PLAYLIST / CLEAR; and the
room's empty stage with [ BOOKS ] [ VIDEO ] [ MUSIC ] keys that open the queue window with a search filled in.
- Same ethics as MEDIA: keep the engine (`useMediaSearch`, the queue calls, playlists), keep the look he loves (bracket keys, dotted rules, token colours,
  pixel marks), progressive disclosure (simple search first, the SOURCE/TYPE/VIBE/SORT rows tucked behind an ADVANCED fold), removable chips for what is
  active, results as kind-aware rows (a book row differs from a track row), clear empty/loading/error states, keyboard reachable, never hover-only.
- REUSE, don't fork: the search workspace, chips and recent-search pieces built in phase 2/3 must live in shared components (not inside WebStream) so this
  window, the dock's MEDIA window and the phone can use them. Phase 2's brief says so.
- Sequence: after phases 2 and 3 land (their components exist), then Phase Q: shared search pieces into `StreamQueueWindow`, kind-aware result rows
  (shared with phase 1's card bodies), queue list rows with drag to reorder if not already there, preview of what [ + ADD ] will do (queue end, play next).
- Drag-to-bar (SPEC-player-bars.md step 1) must also let this window's rows be dragged.
