# SPEC: "just works" language system for KINO streaming

The case it answers: a KINO show played with Japanese sound only, with no way from the site to switch language or add
subtitles. KINO sources (VidSrc, VidLink, NontonGo) are cross-origin iframes: we can't control their audio tracks or
subtitle menus directly.

Builds on SPEC-subtitles.md (the room's SUBS key for Archive, YouTube, Vimeo, Jellyfin). This SPEC covers
the KINO embed sources specifically, with a full fallback chain so something always works.

## Checked 2027-01-01 (read this before building: parts below were written from notes and are wrong)

- **Before a press** (2027-01-01): no source says which dubs or subtitles it has for a title, and none takes a sound
  language. Each source key says its own line; one line above them says the language the title was made in (TMDB).
- **VidLink** takes `sub_file` (a WebVTT address) and `sub_label`, and shows it: tried in a real browser, the outside track was
  listed, already picked, and drawn on the picture. The player fetches the file itself, so it must allow cross-origin reads.
  VidLink also carries its own subtitles (12 to 14 languages on the two shows tried) and had no Dragon Ball Super episode 2.
- **VidLink and remembering:** in one try, French picked in its menu was Off on the next episode.
- **OpenSubtitles:** a free key gives 5 downloads per IP per 24 hours without login, for the whole site together. Its terms
  (updated 2026-10-13) require a paid plan (from 20 US dollars a month) when one key serves visitors without accounts, and
  forbid keeping a copy on the server to serve to other users. So the shared cache described below is NOT allowed.
- **Wyzie** (a possible second source): free keys give 1000 requests a day, but its terms forbid one key for many users and
  re-hosting files.
- **VidSrc** takes `ds_lang` in its address (seen: French drawn on the picture), and `sub_url` for an outside file
  (its docs, not tried). `ds_lang=off` does nothing: it starts in English.
- **NontonGo** documents no language, file or messages, and did not start a film in three tries.
- **Decided (Luke, 2027-01-01):** VidLink's own subtitles, no OpenSubtitles, nothing paid, and a free way for the rest.

## Built (2027-01-01)

A SUBTITLES picker under WATCH, kept in the browser; VidSrc is opened with that language, in a room too, each viewer
their own (`app/lib/web/embed-language.ts`); VidLink is listed above VidSrc when English subtitles are wanted. Not built:
badges, sound and auto settings (no source can be told them), any subtitle route, a viewer's own file. Proof:
`scripts/check-web-language-prefs.cjs`, `scripts/drive-kino-language.cjs`.

## A viewer's own file (built 2027-01-01)

Under a VidSrc or VidLink player in a room: SUBTITLE FILE, or an .srt / .vtt dropped on the picture. The words are drawn over
the player by the time it says, with EARLIER and LATER half a second at a time. One viewer's, kept in this browser for five
films or episodes, the same file on both sources; nothing is sent or stored by us. Cannot work: NontonGo (says no time), and a
player's own fullscreen, which covers our words (the room's FULL keeps them). While a player is paused the words can be up to
a second and a half ahead of it. Code: `app/lib/watch/own-subtitles.ts`, `app/components/OwnSubtitles.tsx`. Proof:
`scripts/check-web-own-subtitles.cjs`, `scripts/drive-own-subtitles.cjs` (stand-in players).

## Settled (Luke's answers, 2026-12-28)

| Question | Answer |
|---|---|
| Core approach | **Full stack**: OpenSubtitles intelligence + VidLink subtitle injection + subtitle overlay on other sources + source ordering by language match + user language preference in account. Each layer is a fallback for the last. |
| Extension involvement | **No extension for now**, but the architecture plans it as a future fallback layer (the extension can inject into iframes and read the video element's audio/subtitle tracks). |
| Subtitle sources | **OpenSubtitles as primary, plus other subtitle databases as fallbacks.** |
| Preference storage | **Account settings + localStorage.** Logged-in: new JSONB column `profiles.language_prefs`. Visitors: localStorage. |
| Anime handling | **Yes, detect anime and use dedicated endpoints.** VidLink: `/anime/{MAL_ID}/{ep}/sub` or `/dub` with `?fallback=true`. NontonGo: `/anime/{AniList_ID}/{ep}/play`. Cross-reference TMDB IDs with AniList/MAL IDs. |
| UI placement | **Language badges on sources in the WATCH list + SUBS picker in the player bar** (same pattern as SPEC-subtitles.md's room SUBS key). Source ordering puts best language match first. |
| Overlay sync | **Both approaches.** VidLink: postMessage-synced overlay using its `PLAYER_EVENT` currentTime data. Other sources: manual timer with ± offset controls. |
| Phasing | **Phase 1: intelligence + injection. Phase 2: overlay + anime.** |
| Database change | **Yes**, new nullable JSONB column on `profiles` for `language_prefs`. |
| Default language | **English audio preference, auto-enable English subs on foreign-audio content** (matches SPEC-subtitles.md's default rule). |

## The fallback chain (what "just works" means)

When a user clicks play on a KINO source:

1. **VidLink with subtitle injection** (best path): if the user's preferred subtitle language is
   available on OpenSubtitles, the VTT file URL is baked into VidLink's embed URL via `?sub_file=<URL>&sub_label=English`.
   Subtitles appear in VidLink's native player controls.
2. **VidLink with postMessage overlay**: if subtitle injection fails or VTT isn't available, overlay
   subtitles on top of the VidLink iframe, synced via its `PLAYER_EVENT` messages that carry `currentTime`.
3. **Other sources with manual-timer overlay**: for NontonGo/VidSrc, overlay subtitles with a user-started
   timer and ± offset controls. Less precise but always available.
4. **Source ordering**: sources most likely to match the user's language preference are listed first.
   Language badges show what's available before anyone clicks.
5. **"SUBS: IN THE PLAYER"**: if no external subtitles are available and the source's own player has
   subtitle controls, tell the user (matches SPEC-subtitles.md's existing pattern).
6. **Future extension layer**: the DEBASER extension can inject into KINO iframes, read actual
   audio/subtitle tracks from the video element, and relay that back. Designed for but not built now.

## What Luke will see

### WATCH list (the source buttons)
- Each KINO source gets a language hint beside its name:
  - `VIDLINK S1E2 · EN SUBS` — when OpenSubtitles has English subtitles for this episode
  - `NONTONGO S1E2` — no language info available (no badge)
  - `VIDSRC S1E2 · 🇬🇧` — when the source is known to have English audio (via extension, in phase 2+)
- Sources are ordered: best language match first, then by existing priority (VidSrc before fallbacks).
- The WATCH count is unchanged; the badges are supplementary.

### Player bar (during playback)
- A `SUBS: [flag] ▾` key appears beside the KINO player when external subtitles are available.
- The arrow opens a pop-up (the site's PopoutWindow pattern) listing available subtitle languages from
  OpenSubtitles: flag + language name, `OFF` at the top.
- VidLink: picking a language injects the VTT file or enables the overlay.
- NontonGo/VidSrc: picking a language enables the overlay with the manual-timer sync.
- When no external subtitles are available: `SUBS: IN THE PLAYER` (the user looks for subtitles inside
  the embed player's own UI).

### Subtitle overlay (Phase 2 for non-VidLink; Phase 1 for VidLink via injection)
- A transparent div positioned over the KINO iframe, `pointer-events: none`.
- Subtitle text renders at the bottom of the frame, styled to match the site's tokens.
- VidLink: synced automatically via postMessage `currentTime`. Accurate.
- Other sources: a small floating control shows `▶ START SUBS` and `± OFFSET`.
  The user clicks start when the video starts playing, then adjusts offset if needed.
- Fullscreen: when the user fullscreens our wrapper (not the iframe's internal fullscreen), the overlay
  stays on top. When the iframe goes fullscreen internally, the overlay is hidden.

### Language settings (account or localStorage)
- Accessible from: the WATCH area (a small ⚙ or flag icon), and account settings.
- Fields:
  - Preferred audio language (dropdown, default: English)
  - Preferred subtitle language (dropdown, default: Off, or English for non-English audio)
  - Auto-enable subtitles on foreign-audio content (toggle, default: on)
- Logged-in: persists in `profiles.language_prefs` (syncs across devices).
- Visitor: persists in localStorage (browser-local).

## Technical layers

### OpenSubtitles integration (`app/lib/web/opensubtitles.ts`)
- API key in `.env.local` as `OPENSUBTITLES_API_KEY`. Free registration at opensubtitles.com.
- **Search**: `GET /api/v1/subtitles?tmdb_id={id}&languages={codes}` — returns available subtitle
  languages for a TMDB title. For TV: `parent_tmdb_id={id}&season_number={s}&episode_number={e}`.
- **Download**: `POST /api/v1/download` with `file_id` and `sub_format=webvtt` — returns a temporary
  download URL for a VTT file.
- **Caching**: subtitle search results cached on SERVER (a folder outside the repository or in-memory with
  TTL). A title's available languages don't change often. The VTT files themselves are cached after
  download (they're static text). No database storage for this cache.
- **Rate limits**: 5 downloads/IP/day without user login (free tier). Searching is separate and more
  generous. Each subtitle file is downloaded once and cached; re-serves come from cache.
- **Output formats**: the API supports `webvtt` output directly — no SRT→VTT conversion needed.
- **Additional subtitle sources** (fallbacks for when OpenSubtitles has no match):
  research and integrate at least one more source. Candidates: Subscene, Addic7ed (TV-focused),
  Podnapisi, YIFY Subtitles. Each needs its own adapter in `app/lib/web/subtitles/`.

### Server route (`/api/web/subtitles/kino`)
- `GET /api/web/subtitles/kino?tmdb_id={id}&type={movie|tv}&season={s}&episode={e}` — returns available
  subtitle languages from OpenSubtitles (and fallback sources).
- `GET /api/web/subtitles/kino?tmdb_id={id}&lang={code}&type={movie|tv}&season={s}&episode={e}` — returns
  a VTT file URL (or the VTT content proxied through us, for CORS).
- Signed-in and visitor (matches /media's open access since 2026-11-09).
- Rate-limited per IP to stay within OpenSubtitles' free tier.

### VidLink subtitle injection
- VidLink's documented `sub_file` parameter accepts a direct VTT URL.
- Our server serves the cached VTT from our domain (CORS-safe).
- Embed URL becomes: `https://vidlink.pro/tv/{tmdbId}/{s}/{e}?sub_file={ourVttUrl}&sub_label=English`
- VidLink's `sub_label` parameter sets the track's display name.

### VidLink postMessage integration
- VidLink posts `PLAYER_EVENT` messages with `{event, currentTime, duration, mtmdbId, mediaType}`.
- Our page listens on the iframe's window for these messages (verify `event.origin === 'https://vidlink.pro'`).
- `MEDIA_DATA` messages carry progress data for localStorage persistence.
- Used for: subtitle overlay sync (Phase 2), and potentially progress tracking / resume.

### Subtitle overlay component (`app/components/SubtitleOverlay.tsx`)
- Positioned absolutely over the KINO player iframe.
- Parses WebVTT cues and renders the active cue as styled text.
- Two sync modes:
  - `postMessage` mode: listens for VidLink's currentTime updates, interpolates between them.
  - `manual` mode: a timer started by the user, with ± offset controls.
- `pointer-events: none` on the overlay container; `pointer-events: auto` only on the control buttons.
- Respects `prefers-reduced-motion` (no fade animations in that case).
- Text styled from tokens: readable against any video content (text shadow or semi-transparent backdrop).

### Anime detection and cross-referencing
- TMDB genres include "Animation" (id 16). Combined with origin_country "JP" → anime.
- Cross-reference TMDB ID → AniList ID → MAL ID via AniList's GraphQL API
  (`https://graphql.anilist.co`, query by TMDB external link, free, no key needed).
- When a KINO title is detected as anime:
  - VidLink: use `/anime/{malId}/{ep}/sub` or `/anime/{malId}/{ep}/dub` based on user preference.
    `?fallback=true` tries the other if preferred isn't available.
  - NontonGo: use `/anime/{anilistId}/{ep}/play` for potentially better anime-specific coverage.
  - Source ordering: anime-specific endpoints listed alongside the generic TV endpoints.
- User preference adds: sub vs dub preference for anime (part of `language_prefs`).

### Source ordering logic
- Each source gets a "language match score" based on the user's preferences:
  - Source known to have preferred audio language (via extension, future) → highest
  - Source with OpenSubtitles subs available in preferred language → high
  - VidLink with sub_file injection capability → medium-high
  - Source with no language info → neutral (keeps its existing position)
- Within the same score tier, existing order is preserved (VidSrc before fallbacks).
- Anime sources with sub/dub match get a boost.

### Database migration
- New nullable column: `profiles.language_prefs JSONB DEFAULT NULL`.
- Shape: `{ audio: string, subtitle: string, autoSubOnForeign: boolean, animeDubPreference: 'sub' | 'dub' }`
- `NULL` means use system defaults (English audio, auto English subs on foreign, sub preference for anime).
- RLS: each user reads and writes only their own row (already covered by existing profiles RLS).
- Migration: `if not exists` pattern, re-runnable.

## What doesn't change

- SPEC-subtitles.md's room SUBS key for Archive, YouTube, Vimeo, Jellyfin — that system stays as it is.
- VidSrc's "SUBS: IN THE PLAYER" (from SPEC-subtitles.md) — VidSrc still controls its own subtitles.
- The WATCH count calculation — language badges are supplementary, not counted.
- The existing embed source definitions in `embed-sources.ts` — anime endpoints are added alongside, not replacing.

## Out of scope

- Controlling audio tracks inside KINO iframes (we can't; the user clicks inside the embed player's own UI).
- Translating subtitles between languages.
- Uploading or editing subtitles.
- Real-time speech-to-text subtitle generation (Whisper, etc.) — possible future with SERVER's GPU but massive scope.
- Building our own video player to replace embed iframes (the custom-player option was considered and deferred).
- Extension-powered language detection (designed for, not built in Phase 1 or 2).

## Build phases

### Phase 1: intelligence + injection
1. Register OpenSubtitles API key, add to `.env.local`.
2. Build `app/lib/web/opensubtitles.ts` — search and download adapters.
3. Build `/api/web/subtitles/kino` server route — language search + VTT serving.
4. Build subtitle caching on SERVER (a folder outside the repository or in-memory).
5. Add language badges to KINO sources in WATCH list (`KinoSources.tsx`).
6. Build VidLink embed URL with `sub_file` injection for preferred subtitle language.
7. Add user language preference UI (small settings panel in WATCH area + account settings page).
8. Add `profiles.language_prefs` database column via migration.
9. Build source ordering by language match.
10. Add VidLink postMessage listener for progress data (foundation for Phase 2 overlay sync).

**Proof Phase 1 owes**: a check that OpenSubtitles search returns languages for a known title,
VidLink embed with injected VTT plays with subtitles visible, language badges show on WATCH list,
source ordering changes with preference, `npm run verify` and `npm run checks:changed` pass.

### Phase 2: overlay + anime
1. Build `SubtitleOverlay.tsx` — the overlay component with VTT parsing and dual-sync modes.
2. Wire VidLink postMessage currentTime → overlay sync.
3. Build manual-timer sync mode for NontonGo/VidSrc overlays.
4. Build anime detection (TMDB genres + origin country).
5. Build AniList GraphQL cross-reference (TMDB → AniList → MAL).
6. Add anime-specific embed endpoints to VidLink and NontonGo source definitions.
7. Add sub/dub preference to language settings.
8. Research and integrate at least one additional subtitle source as a fallback.

**Proof Phase 2 owes**: subtitle overlay visible and synced on VidLink (automated) and NontonGo
(manual start), anime titles use dedicated endpoints with sub/dub toggle, additional subtitle source
returns results, `npm run verify` and `npm run checks:changed` pass.

## Existing code to build on

- `app/lib/web/embed-sources.ts` — KINO source definitions (EMBED_SOURCES, FALLBACK_EMBED_SOURCES)
- `app/components/KinoSources.tsx` — the WATCH list rendering
- `app/components/VidSrcKeys.tsx` — VidSrc and fallback source button components
- `app/lib/web/language.ts` — language detection and flags (already exists)
- `app/components/LanguageFlag.tsx` — flag rendering (already exists)
- `app/lib/watch/own-screen.ts` — room player embed URL validation
- `app/lib/watch/links.ts` — room link validation
- `SPEC-subtitles.md` — the room SUBS system (the UI pattern to follow)
- `app/lib/web/safe-fetch.ts` — server-side fetching with safety
