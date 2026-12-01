# DEBASER on Android: the development record (R1201-21)

Kept by the ANDROID APP session, newest stretch last. The shape is section 16 of Luke's master brief (2026-12-01):
"What was discovered. What was implemented. What was changed. What remains incomplete. What decisions were made and
why. How to run and test the application."

The files beside this one:
- `SPEC-android-master.md` (repo root): the discovery report, the direction, the questions for Luke.
- `docs/android/INVENTORY.md`: what DEBASER is today, in his six classes, with file paths.
- `docs/android/ARCHITECTURE.md`: shells, bridge, sign-in, sound with the screen off, installing, build tools, key.
- `docs/catalogue/cards/R1201-21.md`: the REUSE CARD (what is reused, what is left to build).

---

## Stretch 1, 2026-12-01: discovery and the report

### What was discovered
The short form; the long form is `INVENTORY.md`.
- **The back end already serves a second client.** The page talks to the database service with the person's own
  session and the database's row rules decide what is allowed; no cookie is used (`app/lib/supabase/client.ts` :24-45).
- **A person's devices already share a private live line**, `account:<own id>`
  (`supabase/migrations/20261127100000_own_device_line.sql`), used today only by ROOM DEVICES inside a room.
- **Places are already kept on the account**: books, plays with a stop position, history, BROWSER tabs.
- **BROWSER's link to its extension is a message protocol with two carriers** (`app/lib/seeing/own-eye.ts`); an
  Android shell can be a third, so the phone can have the seeing machine without an extension.
- **Themes are data** (19 themes, 42 named colours each: `app/lib/ui/themes.ts`), and the choice follows the account.
- **The phone layout `/m` is thin so far**: four screens built (`app/lib/phone/destinations.ts` :35).
- **Gaps**: no push of any kind; no offline layer; nothing can be shared into the site; a direct message has no
  address; the forum loads every thread at once; lock-screen keys exist for the music bar only, with no picture or
  scrub bar (`app/components/MusicPlayerProvider.tsx` :1005-1031).
- **Outside**: a doorway app (Trusted Web Activity) cannot hold native parts; Google refuses its sign-in page inside a
  web view; YouTube and Twitch forbid a player that plays out of sight; Google's developer verification for apps
  installed from a file is arriving (2027 everywhere by its own page); the build tools come to about 0.6 GB plus
  libraries, the emulator 2.2 GB more (sizes read from the publishers, `ARCHITECTURE.md` section 8).
- **Machines**: SERVER has no Java or Android tools. The gaming PC has a Java 17 runtime; whether it is the full kit
  is not verified.

### What was implemented
Nothing. No app code exists. That is on purpose: his brief says "Begin with discovery, not implementation", and every
step that would make code real (a download, a build, a phone) waits for his answer.

### What was changed
Documents only, all new:
- `SPEC-android-master.md`
- `docs/android/INVENTORY.md`, `docs/android/ARCHITECTURE.md`, `docs/android/RECORD.md`
- `docs/catalogue/cards/R1201-21.md` and nine catalogue entries under `docs/catalogue/outside/` (`androidx-webkit`,
  `androidx-media3`, `readium-kotlin-toolkit`, `bubblewrap-twa`, `capacitor`, `geckoview`, `jellyfin-sdk-kotlin`,
  `ntfy`, `serwist`)
- one line each in `docs/INDEX.md` (generated) and `docs/STATE.md`

No site code, no database, no setting, no download, no install, nothing on a phone.

### What remains incomplete
- Every answer in `SPEC-android-master.md` section 8 (fourteen questions; four are needed before any app code).
- The five contract documents of section 9 there (`BRIDGE.md`, `DEVICES.md`, `SEEING.md`, `THEMES.md`, `LINKS.md`).
- Everything marked UNVERIFIED (SPEC section 11): above all how the Honor's battery manager treats background sound,
  and what the live sign-in server's Google settings are.
- Settled with the coordinator later the same day: the app's code will live in `android-app/` at the top level, made
  only once his answer to question 1 needs it (`android/` stays the phone-layout session's). The package name, a
  permanent choice, is Luke's: question 14.

### Decisions made, and why
| Decision | Why |
|---|---|
| Recommend a small Kotlin shell around the real site, with native parts added one at a time, rather than a doorway app or a full native rewrite | A doorway app cannot reach the page at all, so none of the brief's native abilities can be added to it; a rewrite means two apps kept identical for ever. The shell keeps every site deploy reaching the phone |
| Put the same recommendation to Luke as a question rather than acting on it | His 2026-11-30 answer chose a wrapped site; the master brief reopens it, and the coordinator's brief says the report "does not overturn them by itself" |
| Split the plan into a web track and an app track | Much of "devices that know each other" needs no app and no database change; it helps desktop users too, and does not wait on downloads |
| Keep `/m` as the screen inside the shell | It is the other session's live work; replacing it would be the "parallel implementation" his section 4 forbids |
| Embedded provider players are left untouched; no advert stripping in them | Their terms, and his own line: do not "assume that an iframe can bypass a provider's advertising" |
| Nine lighter-model readers for the inventory, the full model for judgement | His standing rule on lighter models; the readers' files are evidence, and the claims the direction rests on were re-opened in the code by the main session |
| Reader detail kept outside the repo (`I:\DEBASER\sessions\scouts\android-master\`) | Only what was checked belongs in `docs/` |
| Three libraries set aside on licence (Jellyfin's Kotlin kit, Firefox's engine, MuPDF) | LGPL, MPL and AGPL are "ask Luke first"; none is needed |

### How to run and test the application
There is no application yet. When there is, this section will hold, in order: where the code lives; the one command
that builds the install file and on which machine; how a session sees it run (emulator or his phone: question 3); how
Luke installs it by his own tap; and the list of real things to do in it that count as proof for each stage (SPEC
section 10). The site itself is run and tested as `docs/commands.md` says.

### What was used
Nine Sonnet reader agents in parallel (seven over the code, two over outside documentation); the full model for the
judgement and writing; web searches with library names and topic words only; publishers' own listings for sizes. No
heavy step, no build, no browser drive, no free-model call (the readers did the reading the code map would have).

---

## Stretch 2, 2026-12-01: the contracts (designs on paper)

### What was discovered
- **The account line needs no rule change for new words.** Its two database rules test only the line's name, that the
  message is a broadcast, and that the person is neither banned nor a guest; they name no event
  (`supabase/migrations/20261127100000_own_device_line.sql`). New words can ride a second event name, which devices
  running today's code never hear, so ROOM DEVICES cannot be disturbed.
- **Every existing word on the line carries a room id** and anything else is dropped (`readOwnDeviceMessage`,
  `app/lib/watch/own-devices.ts` :29-63): the line is room-only today by construction, not by rule.
- **The seeing machine speaks 20 one-shot message kinds and a held line of 7**, all through two doors
  (`say`, `holdOwnEye` in `app/lib/seeing/own-eye.ts`). A third carrier is one more branch in each.
- **A theme has 42 named colours, not 46** (counted by script; a reader agent had said 46; corrected in the report,
  the inventory and this record). Which ink sits on which surface is a rule in comments, not data: an export must
  state it, or another renderer can paint unreadable screens.
- **A subset of a theme already travels to another renderer**: eight values to the browser extension (`ownEyeTheme`).
- **One gate for addresses already exists** (`isSiteAddress`, `app/lib/notifications/links.ts` :14). A direct
  message, a MEDIA item, a file, a BEATBOX song and whatever the music bar is playing have no address.
- **The recommended sign-in way is cheaper than first reported.** Supabase's guide: "The Web client ID is the one used
  in your Android app." The sign-in server most likely needs no setting changed; only a Google Cloud entry is Luke's.

### What was implemented
Nothing. Six design documents.

### What was changed
New: `docs/android/DEVICES.md`, `BRIDGE.md`, `SEEING.md`, `THEMES.md`, `LINKS.md`, `SIGN-IN.md`. Corrected:
`SPEC-android-master.md` (42 colours; question 4's cost; section 9 marked written), `INVENTORY.md` (42),
`ARCHITECTURE.md` (the sign-in row). No site code, no database, no setting.

### What remains incomplete
- Luke's answers (SPEC section 8). Nothing further can be built by this card without question 1 and question 2.
- The web-track work the designs describe (device words, addresses, lock-screen keys) is in other lanes' files: cards
  for the coordinator, listed in SPEC section 9 item 6.
- The role pairs in `THEMES.md` section 3 were a proposal, not yet measured for contrast in all 19 themes (measured
  in stretch 3, and one was wrong).

### Decisions made, and why
| Decision | Why |
|---|---|
| New device words go on a second event name (`dev`), not as more kinds on `own` | Devices running today's code never see them; the two families can be tested and switched off apart; no rule changes |
| The player is the authority; a steering device shows only what the next `now` says | The only way two remotes pressing at once stay honest |
| The bridge uses the origin-checked message listener, never the older interface | The older one exposes itself to every frame, including an embedded YouTube or Twitch player |
| The DEBASER session never crosses the bridge; one kind (`google-proof`) carries Google's own short-lived proof, after a press | A message that could set a session is one hostile script could forge; the proof is bound to a one-time code only the asking page holds |
| No second address scheme (no `debaser://`) | One kind of link then works in a browser, the app, a message and a notification |
| Native parts ask for a role ("a bar"), never a colour | Keeps every theme, present and future, wearable without an app update, as his section 3 asks |

### What was used
The full model, reading the source files directly (about a dozen targeted reads); one documentation lookup through
Context7 (library name and topic only), which produced the sign-in correction. No agent, no heavy step.

---

## Stretch 3, 2026-12-01: the theme roles measured, and one more question

### What was discovered
- **One of the role pairs proposed in stretch 2 was unreadable.** `THEMES.md` had put `ink` on `chrome`; measured, that
  is 1.14:1 to 1.18:1 in all nine light themes. The right ink there is `ink-bar` (15.20:1 at worst).
- **The site already holds the right list.** `Temp/check-themes.cjs` :136-170 names 23 ink-on-surface pairs, each one
  used in the markup, each required to clear 4.5:1 in every theme. The roles are now exactly those pairs, grouped
  and named; measured here, all clear 4.5:1 in all 19 themes (thinnest: `fault` 4.70, accent ink on a pointed row
  4.71, `bar` 4.77).
- **No ink is readable on the desktop colour in every theme** (down to 2.50:1). A native part never sets words
  straight on the desk; it puts a field, a panel or a plate there first, as the site's windows do.
- `accent`, `bubble` and `ice` are not surfaces for words: readable only with an ink picked per scheme, and the site
  has no such pair.

### What was implemented
Nothing. One read-only measuring script, kept outside the repo in the session's scratch folder.

### What was changed
`docs/android/THEMES.md` section 3 (the role table replaced, 3.1 where it comes from, 3.2 the measurements and the
surfaces that must not carry words), section 4 (which native part wears which role), section 7. Earlier the same day,
commit `3c572e8f`: question 14 (`App id`, the package name) added to `SPEC-android-master.md` round 2, and the code
folder `android-app/` named.

### What remains incomplete
- Luke's answers: round 1 (questions 1 to 4) was carried to him by the coordinator and asked twice; none has come
  back. Nothing is approved: no download, install, database change, signing key, service worker or outside account.
- The roles and the site's check still live in two places (a document and `Temp/check-themes.cjs`). Making them one
  list read by both is a small change in the frontend lane's files: a card for the coordinator.

### Decisions made, and why
| Decision | Why |
|---|---|
| The roles are the site's own checked pairs, not a list this card invents | A second list would be the "parallel implementation" his section 4 forbids, and the first attempt at one was wrong within a day |
| `desk` is a role with no ink | The measurement says no single ink is safe there; leaving the ink out makes the mistake impossible to ask for |
| `accent` stays a colour for marks and Android's own tint, not a role | The site never sets words on it, so nothing checks it |
| The package name is put to Luke as its own question, and no file fixes one before he answers | It can never change after the first install without becoming a different app on every phone |

One answer of Luke's from this stretch that touches how this card works, word for word (2026-12-01, to the
coordinator's "While you play League on SERVER, should SERVER's heavy work pause"): "Keep as is". So heavy steps are
not paused while he plays; this card has needed none so far.

### What was used
The full model; one small script run five times against `themes.ts` (seconds each, no build); one read of the site's
existing check, which is what turned a new list into a reused one. No agent, no heavy step, no outside call.
