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
- **Themes are data** (19 themes, 46 named colours each: `app/lib/ui/themes.ts`), and the choice follows the account.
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
- Every answer in `SPEC-android-master.md` section 8 (thirteen questions; four are needed before any app code).
- The five contract documents of section 9 there (`BRIDGE.md`, `DEVICES.md`, `SEEING.md`, `THEMES.md`, `LINKS.md`).
- Everything marked UNVERIFIED (SPEC section 11): above all how the Honor's battery manager treats background sound,
  and what the live sign-in server's Google settings are.
- The name of the folder the app's code will live in, and the app's package name (a permanent choice): to agree with
  the coordinator. `android/` is reserved by the phone-layout session.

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
