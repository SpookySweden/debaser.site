# Index of SPECs and docs

Made by `node scripts/ctx.cjs --index`: do not edit by hand. A one-page digest of any topic: `node scripts/ctx.cjs <words>`.
Always loaded: `CLAUDE.md`, `.claude/rules/core.md`. Loaded when a file in the area is opened: the other rule files.
Sizes are rough tokens (characters / 4): read the sections you need, not the whole file.

## Rule files

| File | Loads | ≈ tokens |
|---|---|---|
| `.claude/rules/art.md` | when a file in its area is opened | 2329 |
| `.claude/rules/backend.md` | when a file in its area is opened | 383 |
| `.claude/rules/browser.md` | when a file in its area is opened | 2597 |
| `.claude/rules/core.md` | every session | 3740 |
| `.claude/rules/frontend.md` | when a file in its area is opened | 947 |
| `.claude/rules/media.md` | when a file in its area is opened | 3490 |

## Skills

- `.claude/skills/add-web-adapter`: The recipe for adding a new platform (Openverse, PeerTube, a podcast RSS feed, YouTube channel RSS...) to WEB, the media stream on the MEDIA page (/media, calle
- `.claude/skills/batch`: The DEBASER_OS coordinator's recipe for taking in one or many requests from Luke at once - cards on the board, free-model routing, lanes, scouts, question round
- `.claude/skills/brief`: The DEBASER_OS template for starting another Claude session (a builder, a reader, a fresh coordinator) - the brief's shape, worktree and file ownership, notes f
- `.claude/skills/handoff`: The one shape for a DEBASER_OS session's hand-over and status note, the coordinator's notes, and wrapping up. Use when Luke says "wrap up", when the context hoo
- `.claude/skills/interview`: How to ask Luke anything on DEBASER_OS - an interview for a SPEC, a choice between approaches, a database or delete approval. Always the multiple-choice questio
- `.claude/skills/reuse-first`: DEBASER_OS's reuse-first research before building - find what the site already has and what already exists outside (npm, GitHub, grep.app, Context7, official do
- `.claude/skills/verify-site`: Run the full proof that a change is done - verify, the checks it can affect, capture + audit locally, then confirm the pushed commit is live on debaser.site and

## BROWSER

| File | What | ≈ tokens |
|---|---|---|
| `SPEC-seeing-machine.md` | BROWSER, the DEBASER SEEING MACHINE | 18878 |
| `docs/seeing-machine-improvements.md` | BROWSER: what to make better next (the IMPROVE rounds, browser-fallback brief) | 4087 |
| `docs/seeing-machine.md` | BROWSER, the DEBASER SEEING MACHINE: how it is built | 15876 |

## MEDIA

| File | What | ≈ tokens |
|---|---|---|
| `SPEC-book-editions.md` | every edition of every book (Luke, 2026-11-11) | 1678 |
| `SPEC-books.md` | books, audiobooks and the e-reader (Luke, 2026-11-10) | 1404 |
| `SPEC-discover.md` | DISCOVER and RECOMMENDED (Luke, 2026-11-05) | 5197 |
| `SPEC-kino-sources.md` | KINO: where else a title can be watched | 2211 |
| `SPEC-live-streams.md` | live streams from Twitch and YouTube in MEDIA and in rooms | 5053 |
| `SPEC-media-catalogue.md` | the media catalogue (`/media`) | 2422 |
| `SPEC-media-feed-v2.md` | MEDIA's default feed, version 2: a real ranking (FEEDALGO, 2026-11-17) | 5735 |
| `SPEC-media-feed.md` | MEDIA's default feed (Luke's second list, 2026-11-16) | 5703 |
| `SPEC-media-picks.md` | MEDIA picks (Luke, 2026-11-04) | 1454 |
| `SPEC-media-redesign.md` | MEDIA redesign (2026-12-16, Lane 2) | 1378 |
| `SPEC-media-servers.md` | media servers in WEB (/web) | 1887 |
| `SPEC-media-window.md` | the medium MEDIA window (R1205-10) | 5023 |
| `SPEC-reader.md` | the DEBASER reader (Luke, 2026-11-11) | 1352 |
| `SPEC-reading-places.md` | keeping your place in every book (Luke, 2026-11-13) | 1374 |
| `SPEC-recommendations.md` | recommendations (Luke, 2026-11-10) | 1184 |
| `SPEC-recommender.md` | FOR YOU, one recommender for the whole site (Luke, 2026-11-13) | 2619 |
| `SPEC-subtitles.md` | audio and subtitle languages, and a SUBS key in the stream room | 2030 |
| `SPEC-web-search.md` | WEB search everywhere (SPEC, 2026-10-31) | 3118 |
| `SPEC-web-sort.md` | WEB search sorting | 2006 |
| `SPEC-web.md` | ARCHIVE (/archive), called WEB (/web) until 2026-11-03 | 1778 |
| `docs/media-server-fill-in.md` | What to get from each friend | 421 |
| `docs/media-server-setup.md` | Putting your media server on debaser.site | 1330 |
| `docs/youtube-link-setup.md` | Switching on YOUR YOUTUBE (Luke's steps) | 900 |

## ROOMS

| File | What | ≈ tokens |
|---|---|---|
| `SPEC-cytube.md` | the CYTUBE page, a blank GO LIVE and broadcaster looks (2026-11-03) | 2716 |
| `SPEC-floating-player.md` | Floating player and site arrows (Luke, 2026-11-05) | 1797 |
| `SPEC-guests.md` | Guests in streams | 1616 |
| `SPEC-music-queues.md` | music broadcasts become rooms that share the stream's queue (2026-11-03) | 1903 |
| `SPEC-room-chat-discuss.md` | room chat on the DISCUSS page (Luke, 2026-11-16) | 1160 |
| `SPEC-room-devices.md` | [ DEVICES ], YOUR OWN DEVICES IN A ROOM (Luke, 2026-11-27) | 2838 |
| `SPEC-room-settings.md` | Room settings (Luke, 2026-11-05) | 583 |
| `SPEC-rooms-perpetual.md` | THE PERPETUAL ROOM (Luke's second list, ROOMMODEL; 2026-11-16) | 7379 |
| `SPEC-rooms-queues.md` | queues become rooms (Luke's list P1 and P2; answers of 2026-11-14) | 11278 |
| `SPEC-rooms-your-room.md` | YOUR ROOM LIKE THE LIVE ROOM, A ROOM WINDOW THAT LIFTS, AND BACKGROUNDS IN FULLSCREEN (Luke, 2026-11-16) | 4005 |
| `SPEC-screens.md` | SCREENS — sharing a screen in a room and controlling your own devices, on our own engine | 14245 |
| `SPEC-stream-art.md` | the room canvas ("magma mode") and STREAM ART in the archive (2026-11-03) | 1473 |
| `SPEC-stream-queue.md` | stream queue window, people's additions and crowns (2026-11-02) | 1774 |
| `SPEC-stream-series.md` | series in the stream room (2026-11-02) | 2132 |
| `SPEC-watch-links.md` | Watch together: links in the queue | 1247 |
| `SPEC-watch-together.md` | watch together (stream rooms) | 3203 |

## CHARACTERS

| File | What | ≈ tokens |
|---|---|---|
| `SPEC-animate-ui.md` | Animator interface overhaul (Luke, 2026-11-06) | 1603 |
| `SPEC-animator.md` | ANIMATE (SPEC-animator.md) | 966 |
| `SPEC-character-everywhere.md` | your character everywhere (R1130-68) | 2274 |
| `SPEC-character-speech.md` | characters speak (Luke, 2026-11-14) | 4041 |
| `SPEC-companion.md` | a companion character along the bottom of the site (Luke, 2026-11-13) | 2198 |
| `SPEC-pixel-render.md` | Dead Cells-style live pixel render + friendlier workbench | 1466 |
| `SPEC-profile-characters.md` | characters living on profile pages (Luke, 2026-11-13) | 1556 |
| `SPEC-simple-figures.md` | Simple figures (5-shape characters, node-anchored placement, sag) | 1852 |
| `SPEC.md` | Character creator overhaul ("canvas window") | 1246 |
| `docs/animate-credits.md` | ANIMATE: credits | 1097 |
| `docs/animate-pen-list.md` | ANIMATE: try this with the pen | 1560 |
| `docs/character-figures.md` | Character workbench: simple figures | 1480 |
| `docs/character-render.md` | Character workbench: the live pixel render | 1050 |
| `docs/companion.md` | The companion | 5275 |
| `docs/profile-characters.md` | Characters on profiles | 4379 |

## FORUM

| File | What | ≈ tokens |
|---|---|---|
| `SPEC-bring-your-history.md` | your real YouTube and browser history, and WATCH LATER, on the site (Luke, 2026-12-17, Lane 2) | 2435 |
| `SPEC-comic.md` | COMIC, the comic reader, lore links and the ARG (2026-11-20) | 5431 |
| `SPEC-forum-search.md` | Forum: HOT sort and Discord-style search | 1841 |
| `SPEC-forum-v2.md` | Forum v2, the board's keys working together (2026-11-17) | 2312 |
| `SPEC-forum-v3.md` | Forum v3, the rest of the vision (2026-11-17) | 2808 |
| `SPEC-history.md` | HISTORY (what you played, how it reached you, and when; 2026-11-17) | 5229 |
| `SPEC-letter-drag.md` | drag a letter onto a person (Luke, 2026-11-14) | 3094 |
| `SPEC-letters.md` | letters (Luke, 2026-11-10) | 1359 |
| `SPEC-live-docs.md` | live documents with a file browser (Luke, 2026-11-13) | 1697 |
| `SPEC-moderation.md` | Moderation: report, block, hide | 2578 |
| `SPEC-notifications.md` | notifications (NOTIFY, list 5, 2026-11-20) | 3428 |

## PEOPLE

| File | What | ≈ tokens |
|---|---|---|
| `SPEC-privacy-decisions.md` | Privacy plan: Luke's decisions (2026-11-05) | 984 |
| `SPEC-privacy-phase-1.md` | Privacy, phase 1: the PRIVACY tab and new-account defaults | 867 |
| `SPEC-privacy-phase-2.md` | Privacy, phase 2: private streams | 1261 |
| `SPEC-privacy-phase-3.md` | Privacy, phase 3: what outsiders see | 1077 |
| `SPEC-test-accounts.md` | Hidden test accounts | 1033 |
| `SPEC-vanity.md` | VANITY, song settings panel, BARR (2026-10-31) | 2782 |

## LOOK

| File | What | ≈ tokens |
|---|---|---|
| `SPEC-aquarium-settings.md` | AQUARIUM SETTINGS (Luke, 2026-11-15) | 3186 |
| `SPEC-backgrounds.md` | MORE BACKGROUNDS, AND AN EXPERIMENTAL SETTINGS WINDOW (Luke, 2026-11-15/16) | 24728 |
| `SPEC-beatbox-ui.md` | Beat box usability overhaul (Luke, 2026-11-06) | 2071 |
| `SPEC-less-text.md` | Less text, site-wide (2026-10-25) | 1156 |
| `SPEC-readability.md` | Readability pass ("Gnorp windows") | 1547 |
| `SPEC-tag-station.md` | TAG STATION (Luke, 2026-11-05) | 3239 |
| `SPEC-themes-marmalade.md` | the orange and green themes (MARMALADE, OVERDRIVE, TIGERBREAD, CLEMENTINE) | 4847 |
| `SPEC-windows.md` | Snapping, resizable windows (desktop) | 1629 |
| `docs/design.md` | DEBASER_OS design guide | 7601 |

## GAMES

| File | What | ≈ tokens |
|---|---|---|
| `SPEC-leaguebot-20.md` | LEAGUEBOT 20, more specific game data, Riot's icons on the stats, twenty features (card R1201-20; 2026-12-01) | 17747 |
| `SPEC-leaguebot-builds.md` | LEAGUEBOT BUILDS, a build searcher with every change noted, plain-word build questions, and a Deadlock-inspired LEAGUEBOT (card R1205-08; 2026-12-05) | 20086 |
| `SPEC-leaguebot-live-champs.md` | LEAGUEBOT LIVE, pick any champion (2026-11-22) | 3279 |
| `SPEC-leaguebot-restyle.md` | LEAGUEBOT RESTYLE (as built) | 2406 |
| `SPEC-leaguebot-timescale.md` | LEAGUEBOT TIME, a scale of game time, then a friendlier LEAGUEBOT (card R1130-31; 2026-11-30) | 5489 |
| `SPEC-leaguebot.md` | LEAGUEBOT (League of Legends stats, scouting and advice; 2026-11-17) | 3456 |

## HOUSE

| File | What | ≈ tokens |
|---|---|---|
| `SPEC-command-center.md` | the command center (helper agents, an agent cap, CLAUDE.md split into rules) | 4925 |
| `SPEC-efficiency.md` | Efficiency pass ("say it once, say it short") | 4942 |
| `SPEC-self-hosting.md` | hosting DEBASER_OS from Luke's PC (self-hosting) | 9066 |
| `docs/STATE.md` | State of the site (the one current picture) | 69792 |
| `docs/commands.md` | Commands | 5835 |
| `docs/decisions.md` | Luke's standing decisions | 9897 |
| `docs/handoff-archive.md` | Older handoff notes, newest first | 22599 |
| `docs/sessions.md` | How sessions are run | 20899 |
| `docs/site-review-2026-11.md` | Site review, November 2026 | 2814 |

## OTHER

| File | What | ≈ tokens |
|---|---|---|
| `SPEC-android-app.md` | DEBASER for Android (card R1130-71, lane android) | 12227 |
| `SPEC-android-master.md` | SPEC-android-master: DEBASER on Android, the discovery report and a direction (R1201-21) | 12022 |
| `SPEC-bedrock-horizons.md` | BEDROCK HORIZONS: the mod, a crossplay server on SERVER, and its page on /projects (Luke, 2026-12-05) | 6606 |
| `SPEC-browser-hooked-in.md` | BROWSER HOOKED IN (BROWSER's media made easy, and BROWSER joined to the rest of the site) | 4977 |
| `SPEC-cardbot.md` | CARDBOT (card-game tool; first section HEARTHSTONE: decks and a live match tracker; card R1206-03; 2026-12-06) | 11758 |
| `SPEC-constitution.md` | CONSTITUTION: what the site is made of (card R1130-30, 2026-11-30) | 2769 |
| `SPEC-dock.md` | THE DOCK (modular buttons along the bottom, curated windows, pop-out window keys) (Luke, 2026-12-02) | 5187 |
| `SPEC-download-my-things.md` | DOWNLOAD MY THINGS (R1130-69) | 2466 |
| `SPEC-downloads-playlists.md` | downloads and playlists (Luke, 2026-12-01; cards R1201-41, R1201-42, R1201-43, R1201-44) | 9127 |
| `SPEC-free-models.md` | FREE MODELS (Luke, 2026-11-30) | 5976 |
| `SPEC-listen-offline.md` | SPEC-listen-offline.md: keep songs and videos to play with no connection (card R1205-23) | 7506 |
| `SPEC-new-projects.md` | NEW PROJECTS (members make their own projects) | 872 |
| `SPEC-pixel-mode.md` | PIXEL MODE in ANIMATE (SPEC-pixel-mode.md) | 8781 |
| `SPEC-player-bars.md` | movable player bars, two bars, drag-to-bar, the personal video window (Luke, 2026-12-16 and 2026-12-17, Lane 2) | 3104 |
| `SPEC-player-tv.md` | a little TV in the player bar, and the character who watches it (Luke, 2026-11-28) | 2359 |
| `SPEC-playlist-versions.md` | SPEC-playlist-versions.md: an imported song's other versions, shown neatly, the best one playing (card R1206-06) | 3430 |
| `SPEC-profile-pages.md` | profile pages (R1205-11, PROFILE PAGES) | 6835 |
| `SPEC-search-everything.md` | SEARCH, EVERYTHING (the SEARCH window grows: sites, details, logos, tabs, preview) | 1185 |
| `SPEC-starfield-2.md` | CYCLICAL OMEGA (STARFIELD-2, R1205-12) — DRAFT, waiting for Luke's OK | 9427 |
| `SPEC-starfield-3.md` | CYCLICAL OMEGA, ONE UNIVERSE (STARFIELD-3, R1206-08) (drafted by the STARFIELD-3 scout, committed by coordinator-1206 2026-12-06) | 22774 |
| `SPEC-starfield-descent.md` | STARFIELD DESCENT (R1204-02) | 4150 |
| `SPEC-starfield-terrain.md` | STARFIELD TERRAIN (R1206-09): real planets, orbit to surface, in Luke's LOD stages | 14307 |
| `SPEC-up-next.md` | UP NEXT, YOUR YOUTUBE in queue search, and suggestions that learn from more (Luke, 2026-11-28) | 5706 |
| `SPEC-visitor-operator.md` | VISITOR / OPERATOR modes (R1130-67) | 1968 |
| `docs/cosmology.md` | The cosmology behind CYCLICAL OMEGA, for builders | 1787 |
| `docs/how-this-works.md` | How the Claude sessions get their instructions (for Luke, 2026-11-27) | 1504 |
| `docs/omega-files.md` | OMEGA's galaxy: which file for what | 4186 |
| `docs/phone.md` | The phone layout (`/m`) | 25257 |
| `docs/theming.md` | Theming: how the look is changed | 3544 |

