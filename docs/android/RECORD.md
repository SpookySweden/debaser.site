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

---

## Stretch 4, 2026-12-01: Luke's round 1 answers, and the stage 1 plan

### Luke's answers, word for word
The coordinator asked him: "ANDROID app round 1: take my four recommended answers (1A 2A 3A 4A)?", having set out the
four and told him the answer is also his yes to the two downloads on the gaming PC. LUKE, 2026-12-01, typed:
"1A 2A 3A 4A". So: Q1 "A real app, grown in steps (Recommended)"; Q2 "Yes, on the gaming PC (Recommended)"; Q3 "An
emulator on the gaming PC (Recommended)"; Q4 "The phone's own account sheet (Recommended)".

### What was discovered (a read-only look at the gaming PC and at the publishers' listings)
- **The Windows feature the emulator needs is off** ("Windows Hypervisor Platform"). The PC's virtualisation itself is
  on and a hypervisor is already running. Switching the feature on is one tick and a restart, and it is Luke's.
- **`C:` has 16.6 GB free; `G:`, on the same fast disk, has 103 GB.** The folder should be `G:\debaser-android\`.
- The emulator file he was shown (431 MB) is Google's preview build under a second licence; the stable one is 435.5 MB.
- Google's terms stand in front of the command-line tools download as well as the later prompt.
- Every download has a published checksum, read and written into the plan.
- The emulator cannot prove Google sign-in (it has no Google account, and adding one is a password).

### What was implemented
Nothing. No folder made on the PC, nothing downloaded, no app code.

### What was changed
New: `docs/android/STAGE-1.md` (the plan). `SPEC-android-master.md` section 8 (his answers), `ARCHITECTURE.md`
section 8 (a correction: `javac` is on the PC's path), the line in `docs/STATE.md`.

### What remains incomplete
- The coordinator's OK on the plan, before the first download.
- Luke: Google's licence terms; the Windows feature; then questions 14 and 5 before anything reaches his phone.

### Decisions made, and why
| Decision | Why |
|---|---|
| Stage 1 is split into 1a (the emulator, sessions only) and 1b (his phone) | 1a needs no key, id or account of his, so it can start on his existing yes; 1b is where the permanent things are fixed, once |
| The test build has its own id (ending `.debug`) and the tools' throwaway key | Nothing made in 1a can then collide with, or have to be undone for, the real app |
| The test build talks to a local mock copy of the site, through the ssh connection already in use | The house rule (test locally, not on the live site), and no test account's password ever goes to the PC |
| Everything the tools write is pointed into the one folder | His user folder name has a space, an older `.android` folder is already there, and "delete the folder" should be the whole undo |
| This session's own ssh steps, not a second session on the PC | The design and notes are here; the steps are short scripted commands |

### How to run and test the application
Still no application. `STAGE-1.md` sections 6 and 8 are the first real answer to this heading: the nine things done on
the pretend phone, and the order of work.

### What was used
The full model; two short read-only scripts on the gaming PC over the heavy lane's ssh (seconds each, no match on, no
job disturbed); five small listing files read from the publishers (Adoptium, Gradle, Google's two package lists and
two pages) with a plain client name and nothing of the site's in the request. No agent, no heavy step, no download of
anything Luke's yes covers.

## Stretch 5, 2026-12-01: step 1 of stage 1 (the folder, two tools, and the app's code written)

### The go, and whose words
The coordinator read `STAGE-1.md` (`c837ed72`) and said: "GO for section 8 step 1 ONLY: the folder, downloads 1 and 2
checked then unpacked, and writing the app's code in android-app/. Everything after waits as your plan says." The
downloads rest on Luke's own answer of 2026-12-01 ("1A 2A 3A 4A"; Q2 named these files). The rulings that came with
the go are the coordinator's, not Luke's words; they are summarised in `STAGE-1.md` section 10.

### What was discovered
- Both downloads matched their publishers' size and SHA-256 exactly, and both tools answer their version from inside
  the folder with nothing installed on the PC.
- The tools can be kept to the folder: a before-and-after listing shows nothing new in Luke's user folder, PATH or
  settings. One new empty file appeared in his Temp folder in those minutes; its maker is not identified.
- The site's own steps do not see `android-app/`: 0 of the typecheck's 1,413 files, lint clean, no new style rule
  from Tailwind's scanner (measured; `STAGE-1.md` section 10).
- The Android Gradle plugin 9.5.3 brings its own Kotlin, so the app names no separate Kotlin plugin and only three
  libraries in all.
- A lock-screen PLAY reaches the page as a message, not a press, so the web view is told that sound may start
  without a press. That is a deliberate loosening, noted in the code.

### What was implemented
- On the gaming PC: `G:\debaser-android\` with the Java kit (Temurin 17.0.21.1+2), Gradle 9.6.0, and `env.ps1`,
  which points every tool's home and temp into the folder for one window at a time.
- In the repo: `android-app/`, the shell's code. **Written, never compiled, never run.** The screen, the bridge
  (five page-to-shell kinds answered, five shell-to-page kinds sent), the sound keeper, ASLEEP, the address rules, a
  self-test page, the staging tool. `android-app/README.md` lists the parts and the gaps.

### What was changed
New: everything under `android-app/`. Documents: `STAGE-1.md` (step 1 done, section 10; proof 9 says what it is in
1a; which proofs need no site), `BRIDGE.md` (section 10: what the code decided), this record, the line in
`docs/STATE.md`. No site code. Nothing in another lane's file.

### What remains incomplete
- **The code has not met a compiler.** The first build will find mistakes. It waits for Luke's licence answer.
- The emulator waits for Luke switching on "Windows Hypervisor Platform" on the gaming PC (or his phone over Wi-Fi).
- The page's half of the bridge (`app/lib/shell/`, this card's, site code under the whole site loop) and its two
  hook-ups in other lanes' files. Until then the real page never says `hello`.
- Not built in the shell: Google sign-in (1b), file upload, full-screen video, downloads, camera and microphone,
  lock-screen picture, icon number, the person's own theme on ASLEEP. The lock-screen notification would wear the
  media library's stock small icon until Luke draws one.
- The nine proofs; the libraries' own checksum list and licences (written at the first build).

### Decisions made, and why
| Decision | Why |
|---|---|
| No Gradle wrapper jar in the repo; the checked Gradle on the PC runs the build | A wrapper jar is a binary nobody can read in review; the SHA-256 is pinned in the wrapper's properties all the same |
| Libraries only from Google's and Maven Central's stores, and the build fails if a project names another | The coordinator's ruling; the plugin portal is not needed |
| Plain Android screen class, three libraries, the phone's own JSON reader | Fewest things pulled in; every extra library is another licence and another download |
| The test build can point at three places (`local`, `selftest`, `live`) | SERVER's queue is long: everything that needs no site is proved on the PC alone against a page packed in the test build |
| No release build in 1a: asking for one without the permanent id stops with a plain message | No real id (Q14) and no real key (Q5) exist; nothing provisional can then leak into a real build |
| The staging tool writes outside the repo and makes `themes.json` from `themes.ts` each time | The site's steps never see a second copy; the app's colours cannot drift from the site's |
| Keys from the lock screen change nothing in the shell until the page says what happened | The page is the truth about what is playing; the shell is a mirror |
| Other apps cannot connect to the sound keeper | An exported media service would otherwise let any app pause or skip |
| The page is put to rest in the background only when nothing is loaded in the player | A paused thing must still hear PLAY from the lock screen |

### How to run and test the application
It cannot be run yet. When the tools are allowed: on SERVER `node android-app/tools/stage.mjs <folder outside the
repo>`; send that folder to `G:\debaser-android\src`; on the PC `. G:\debaser-android\env.ps1` then
`gradle --no-daemon assembleDebug -PdebaserTarget=selftest` (or `local`, or `live`). The self-test page prints one
line per test, `SELFTEST <name> PASS` or `FAIL`, on the screen and in the phone's log. `android-app/README.md` has
the same in full.

### What was used
The full model for the code and the security decisions. The gaming PC for the two downloads (7 seconds in all) and
for the one `npm run verify`, through the heavy lane. Tailwind's own scanner and the typecheck's own file list,
asked directly in a few seconds, instead of a second build to compare. No agent, no free model (the code is the
security boundary, read line by line here), no site check beyond the one verify.

## Stretch 6, 2026-12-01: Luke's three answers, the Android tools, the first builds, the phone-only plan

### The go, and whose words
LUKE, 2026-12-01, through the coordinator's question box (word for word in `SPEC-android-master.md` section 8):
"Yes, accept it" (Google's SDK licence; the session answers the prompt once, quoting him); "Use my phone over Wi-Fi"
(no Windows feature, no emulator; replaces Q3); "site.debaser.os" (Q14, the permanent id); "New folder on SERVER
(Recommended)" (Q5, where the key lives). The coordinator's words: "Rows 3 to 6 and the first build may now follow
step 1, under my twelve conditions", and it asked for this revised `STAGE-1.md` "before anything reaches his phone".

### What was discovered
- Only one licence was asked for on the stable channel: `android-sdk-license` (hash in `sdk\licenses`:
  `24333f8a63b6825ea9c5514f83c2829b004d1fee`). No preview licence.
- The code compiled after two small fixes; Android's checker found two real points (STAGE-1 section 11).
- The app ships 36 libraries, all Apache-2.0. The build tools pulled in 240 modules in all; a handful carry MPL,
  EPL or LGPL/Apache licences, none of which is in the app (listed in STAGE-1 section 11 for the coordinator).
- **A check that did not bite:** listing the libraries with one wrong checksum still passed, because listing does
  not open the files. The real build fails on it. Recorded so nobody trusts the listing as a check.
- On Android 12 and newer, "no backup" alone does not stop a phone-to-phone transfer: a rule file was added so the
  sign-in kept in the web view never travels to a new phone.
- SERVER has no Java, so the key cannot be made there until a copy of the checked Java kit is placed there (his yes).
- The gaming PC's free memory swings from 1 to 5 GB with its local AI model; the build waits its turn by the rule.

### What was implemented
- On the PC: downloads 3 to 6, checked, in `G:\debaser-android\sdk`; five builds; a readback script; a red-first
  check of the checksum list.
- In `android-app/`: the id `site.debaser.os` (test build `site.debaser.os.debug`); the release build comes out
  unsigned; the checker's fixes; `res/xml/no_backup.xml`; a "play a quiet tone" key on the self-test page for the
  screen-off music test (a generated tone, no file); `gradle/verification-metadata.xml`.
- `STAGE-1.md` rewritten for testing on his phone: what the PC alone proves, two test installs and a short list for
  him, three routes to the phone with what each opens and how it is undone, the test build first, the real key at
  the start of 1b with the exact command.

### What was changed
`android-app/` (above), `STAGE-1.md`, `SPEC-android-master.md` section 8 (his answers), this record, the README, the
STATE line. No site code; nothing in another lane's file; nothing on any phone.

### What remains incomplete
- Nothing has run anywhere. The phone proofs wait on his route choice and his yes for each install.
- Proposed, not built: SEND LOG (the test build's log back through the share menu); PC-side tests of the bridge's
  rules (JUnit's EPL licence is a question).
- 1b: the Java kit and `apksigner` on SERVER, his key, the Google Cloud entry, sign-in through the account sheet.
- The page's half of the bridge (`app/lib/shell/`) and its two hook-ups in other lanes.

### Decisions made, and why
| Decision | Why |
|---|---|
| The first file on his phone is the test build, not the real one | It is a separate app beside the real one and touches nothing permanent, so his key and Google Cloud entry wait until they are needed |
| The release build is never signed on the PC | His key lives on SERVER (his answer) and no key ever goes to the PC (the PC's rule) |
| Recommended route to his phone: the existing Termux link and his Downloads folder | No Developer options, and every install is his own tap; adb over Wi-Fi would let a paired machine install without his tap |
| The key file is PKCS12, one password | The current standard for Android keys; the earlier "two passwords" was the old format |
| The two deliberate exceptions to the checker are marked in the code with their reason | So the next reader knows they were chosen, not missed |

### How to run and test the application
On SERVER: `sh <scratchpad>/pc/send-build.sh <run> selftest "assembleDebug assembleRelease lintDebug"` (stages the
folder, sends it, builds on the PC under the three tests; exit 22 means not enough memory yet). Then
`readback.ps1` on the PC for what the files ask for. On his phone, only after his yes: `STAGE-1.md` 6.2.

### What was used
The full model for the security reading and the plan. The gaming PC for every download and build (five builds,
about five minutes of work in all), waiting its turn on the memory rule twice. Android's own tools for every proof
(aapt2, apksigner, lint, Gradle's checksum check). No agent, no free model (the code and the licences are read line
by line here), no site check: nothing the site builds changed.

## Stretch 7, 2026-12-01: STAGE-1 accepted; the PC-side guard, SEND LOG's app half, installs A and B ready

### The go, and whose words
The coordinator, 17:42Z: "STAGE-1.md at 933c4fb6 read in full and ACCEPTED". Its rulings: "Item 6 (PC-side tests): NO
JUnit. The plain check program with no test library. Mine, no question to Luke."; the build-tool-only licences of
section 11 accepted as build tools; "Item 7 (SEND LOG): build the APP's half now in the test build only"; "Nothing
reaches his phone until I relay his own words." And Luke's, relayed: "keep full speed work, ramp up wherever possible
too". None of it is his approval of an install.

### What was discovered
- The phone layout's sheets add a history step each and close on back (`usePhoneSheet`), so the shell's plain "back
  a page" already closes them: the page needs no `back` code (HOOKUP.md section 3).
- The gaming PC's free memory still swings (2.1 to 5.4 GB) and the worker lane runs jobs there: the build stopped
  itself three times and the wait loop now waits out League, a job or memory alike (exit 20, 21, 22).

### What was implemented
- `Rules.kt` (no Android parts) holds every decision that needs no phone; `Site.kt`, `Bridge.kt` and the back key
  call it. `RulesCheck.kt`, 96 checks, run by `gradle checkRules` on the PC's own Java; red first (2 FAILs with the
  two-slash rule taken out), then 96 of 96.
- SEND LOG's app half (BRIDGE.md section 11 first): the self-test page's key, the `send-log` kind answered only in the
  self-test build, the log code in `src/debug` with an empty stand-in in `src/release`; three new self-test checks.
- The test build is named DEBASER TEST under its icon.
- Installs A and B built and read back (STAGE-1 section 12); the checklist for him (`PHONE-CHECKLIST.md`); the page's
  half of the bridge as a contract with both hook-ups drafted (`HOOKUP.md`).

### What was changed
`android-app/` (Rules.kt new; Site.kt, Bridge.kt, MainActivity.kt; TestLog.kt in debug and release; RulesCheck.kt;
the self-test page; strings; build.gradle.kts's `checkRules`; README), `docs/android/` (BRIDGE.md 10 and 11,
STAGE-1.md 6, 7, 8, 9, 12, HOOKUP.md, PHONE-CHECKLIST.md, this record), the STATE line. No site code; nothing in
another lane's file; nothing on any phone; nothing copied to SERVER.

### What remains incomplete
- Nothing has run on a phone. Installs A and B wait for his yes, relayed by the coordinator; then the 12-line list.
- The Termux script that catches SEND LOG on his phone waits for his yes.
- `app/lib/shell/` itself (HOOKUP.md is its contract), then the two hook-up notes once it is on `main`.
- 1b: items 8 to 10 of STAGE-1 section 7.

### Decisions made, and why
| Decision | Why |
|---|---|
| The rules moved into one Android-free file rather than copied into the checks | A check of a copy can pass while the real code is wrong; this way the checks run the very code the app runs |
| SEND LOG lives in the `debug` source folder with a stand-in in `release` | The real build then cannot contain it at all, rather than containing it switched off |
| `send-log` answered only in the self-test build | No web address, the live site included, can ask a test build for its log |
| The page gets no `back` hook | History back already closes the phone layout's sheets; one mechanism, not two |
| The test build named DEBASER TEST | The site's home-screen icon is also called DEBASER |

### How to run and test the application
`sh android-app/tools/pc/send-build.sh <run> selftest "checkRules assembleDebug assembleRelease lintDebug"` from the
repo on SERVER (exit 20/21/22 = not now; a wait loop retries each minute). Install B:
`... <run> live "assembleDebug"`. On his phone, after his yes: `PHONE-CHECKLIST.md`.

### What was used
The full model for the design and the security reading. The gaming PC for four build steps (checks, red-first, the
full build, install B: about two minutes of work), each behind the three tests. Android's own tools for the readback.
No agent, no free model (the rules and the bridge are security code read line by line), no site check: nothing the
site builds changed.

## Stretch 8, 2026-12-01: the site's half of the bridge, and PC builds through the shared gate

### The go, and whose words
The coordinator, 18:11Z: "pc-step is INSTALLED on the gaming PC ... From your next heavy step on, this replaces your
own PC-side guard as the gate" and "Carry on with whatever needs no phone". Then Luke, relayed: "Yes, send it" (~18:20Z,
install A to his Downloads for his own tap) and "Yes, send B too" (~18:29Z); the coordinator copied both and read
their checksums back on the phone (STAGE-1 section 12). This session sent nothing to the phone.

### What was discovered
- The gate's own slot file sits in the same `slots\` folder the build script read, so under the gate the script would
  have stopped itself on its own step (exit 21). It now skips only that test when started by the gate.
- On the PC the gate held the build about 8 minutes for memory (0.8 to 5.9 GB free while other jobs ran), then
  started it in slot 1: the waiting the old loop did by retrying each minute now happens inside the gate.

### What was implemented
- `app/lib/shell/` (HOOKUP.md is its contract): the carrier, the pure readers for every kind the app sends, the
  player's pacing, and two hooks. Does nothing on a browser or the server.
- `Temp/check-shell-bridge.cjs`: passed; red first (`readLink` weakened, failed on the two-slash case, restored).
  `npm run verify` passed with both in the tree.
- Neither is on `main`: `checks:changed` failed `check-structure` ("nothing imports this module") on `use-shell.ts`,
  and only the music-bar and phone-layout lanes may import it. They are a patch
  (`I:\DEBASER\sessions\handovers\android-shell.patch`) that the first hook-up commits with its import (HOOKUP.md 7).
- `send-build.sh` sends every build through `pc-step.cjs ANDROID --kind gradle`; `build.ps1 -UnderPcStep`. Run 10
  went that way: slot 1, the script's own League and memory check passed, `checkRules` 96 of 96, BUILD SUCCESSFUL,
  outside the folder unchanged.

### What was changed
On `main`: `android-app/tools/pc/` (send-build.sh, build.ps1),
`android-app/README.md`, `docs/android/` (HOOKUP.md, STAGE-1.md section 5, this record), the STATE line. Nothing in
another lane's file, nothing under `G:\debaser-worker`, nothing on any phone.

### What remains incomplete
- The two hook-up notes (HOOKUP.md section 4) go to the coordinator for the music-bar and phone-layout lanes; the
  module lands with the first of them.
- Everything on the phone: A and B are in his Downloads, waiting for his taps and the 12-line list's results; the
  Termux script for SEND LOG is not asked yet; then 1b (STAGE-1 section 7, items 8 to 10).
- The carrier against the app's real message object: proved only against a pretend one until a phone runs install B.

### Decisions made, and why
| Decision | Why |
|---|---|
| The check sits in `Temp/check-*.cjs`, not `scripts/checks/` as HOOKUP.md first said | That is where the site's check runner looks; `checks:changed` then picks it up by itself |
| Back, and every unknown kind, answered "no" by the page | History back already closes the phone sheets; "no" makes the app do its own plain thing |
| A share that arrives before anything listens is held for the first listener | The app can deliver it while the page is still starting |
| The module waits off `main` rather than being let through the structure check | The check's rule is "nothing is written that nothing reads"; widening it for this would be the hole it exists to stop |
| The build script keeps its own League and memory tests under the gate | A second look costs nothing; only the test that would see the gate's own slot is skipped |

### How to run and test the application
As stretch 7: `sh android-app/tools/pc/send-build.sh <run> selftest "checkRules assembleDebug"` (the gate waits by
itself). The site half: `npm run checks -- --only check-shell-bridge`.

### What was used
The full model for the bridge code and its check. The shared lane for the site steps: the laptop and the gaming PC
ran the new check, the gaming PC ran verify (160 s) and the build. No agent, no free model (security code: every
arriving message is a stranger's).

## Stretch 9, 2026-12-01: the SEND LOG catcher on his phone, the signing tools on SERVER

### The go, and whose words
Luke, relayed by the coordinator at 18:45Z: "Yes, add it (Recommended)" (one small script in Termux's own folder for
SEND LOG) and "Yes, copy them (Recommended)" (the checked Java kit and apksigner from the gaming PC into
`C:\debaser-sign\` on SERVER, no install, no PATH change). The coordinator accepted the script at 18:57Z after
reading it on the phone.

### What was discovered
- Termux saves text shared to it by itself (`~/downloads/<subject>.txt`, after a box with EDIT and OPEN DIRECTORY);
  EDIT runs `~/bin/termux-file-editor`. So the "one small script" is that hook, and the log is never lost even
  without it (read in Termux's own code).
- apksigner's launcher needs JAVA_HOME or PATH; both stay untouched, so it runs through the copied Java.
- `keytool` does not make a missing folder, and `I:\DEBASER\keys\` does not exist: his key command now makes it first.
- Started with `-File`, PowerShell hands a comma list to a script as one string (the first packing failed on it).

### What was implemented
- `~/bin/termux-file-editor` on his phone (`android-app/tools/phone/termux-file-editor.sh`): files only
  `DEBASER TEST LOG*.txt` from `~/downloads` into `~/debaser-logs`, newest 20. Tested on SERVER (four cases) and once
  on the phone; test traces removed. Checklist step 7 now says: SEND LOG, pick Termux, tap EDIT.
- `C:\debaser-sign\jdk` and `C:\debaser-sign\apksigner`: 496 files, every sha256 the same on the PC and on SERVER;
  java, keytool and apksigner run. The PC's part ran through pc-step after his League match.

### What was changed
`android-app/tools/phone/` (new), `android-app/tools/pc/hash-tree.ps1` and `pack-sign.cmd` (new), `docs/android/`
(STAGE-1 6.3, 6.4, 7, 13; PHONE-CHECKLIST step 7; this record), the STATE line. On the phone: `~/bin/` with one file.
On SERVER: `C:\debaser-sign\`. Nothing else on either.

### What remains incomplete
- His taps and the checklist's results (relayed by the coordinator), then the first log read from `~/debaser-logs`.
- Item 9 (his key, his command), item 10 (the Google Cloud entry), then the first signed real build.
- `app/lib/shell` lands with the first hook-up (stretch 8).

### Decisions made, and why
| Decision | Why |
|---|---|
| The hook files only a file by its exact name and real folder | A shared file from anywhere else must not be moved or touched |
| Only `apksigner.jar` and its three small companions copied, not all of build-tools | His yes named the Java kit and apksigner, and "nothing else in that folder" |
| No `zipalign` on SERVER; alignment checked on the PC for each real build | Same reason; the build already aligns, and the check stays where the tool is |

### How to run and test the application
As stretch 8. After he shares a log: `ssh phone 'ls -t ~/debaser-logs | head -1'`, then read that file.

### What was used
The full model for both (each touches his phone or his signing). The gaming PC through pc-step for the packing (it
waited out his match and about an hour for memory). No agent, no free model.

## Stretch 10, 2026-12-02: toward an app he just uses; the Google account sheet built up to the download

### The go, and whose words
Luke, 2026-12-02, relayed by the coordinator: "we are skipping the phone test for now, continue until i have an app
i can just use and freely test". The coordinator asked for a short plan first, then everything that needs nothing
from him. Plan: `I:\DEBASER\sessions\handovers\android-usable-app-plan.md` (four questions A to D for him).

### What was discovered
- The one real gap between test-B and a usable app is Google sign-in: the app sends Google's page to his browser, so
  the sign-in lands in Chrome, and Google refuses sign-in inside a web view anyway. Email and password need nothing.
- The site's Google WEB client id is public and readable from the live sign-in server's redirect, so SIGN-IN.md's
  step 3 for Luke is gone.
- Credential Manager 1.6.0 (Apache-2.0) and googleid 1.2.1 pull in Google Play services pieces under the Android
  Software Development Kit License; about 8 MB in about 25 files (Google's Maven listing, nothing downloaded).
- supabase-js 2.116 has `linkIdentity` with an ID token, so linking works the same way as signing in.
- AGP 9.5 deprecates `srcDir`; `kotlin.directories.add` is its replacement (run 11's one warning, gone in run 12).

### What was implemented
- The two bridge kinds `google-proof` and `google-forget` (BRIDGE.md section 12): rules and 21 checks (117 in all),
  the bridge's handling (only right after a touch, one sheet at a time, three a minute, the answer only to the page
  that asked), `GoogleProof.kt` with the real sheet (`src/google`, built with `-PdebaserGoogle=on`) and a stand-in
  (`src/nogoogle`, the default).
- The site half first as `I:\DEBASER\sessions\handovers\android-shell-2.patch` (held: `supabase-auth.ts` is the
  frontend lane's file), then landed narrower once routed (below).
- The first frame is the site's default theme's ground (`stage.mjs` writes `@color/ground`), not black.
- `tools/server/sign-real.ps1`: Luke's signing step (apksigner asks him for the password; nothing overwritten; prints
  only public fingerprints, size and sha256). Proved only that it stops cleanly with no key.

### What was changed
`android-app/` (Rules, RulesCheck, Bridge, MainActivity, styles, build.gradle.kts, libs.versions.toml, stage.mjs,
README; new `src/google`, `src/nogoogle`, `tools/server`), `docs/android/` (BRIDGE 12, SIGN-IN 3 and 6a, this
record), the STATE line. Nothing on his phone, nothing on SERVER outside the repo, nothing in `out\` on the PC.

### After his answers (same day)
Luke, relayed: A "Yes, download it (Recommended)", B "Later", C "Later", D "Yes, when built (Recommended)". The
coordinator's conditions: only the named artifacts from Google's Maven, stop past 15 MB, every checksum in the list;
for D, copy it, check the sha256 on the phone, install nothing. Because B is "Later", the sheet must fall back cleanly
to email and password in plain words. The coordinator also routed `signInWithGoogle` and `linkGoogle` in
`supabase-auth.ts` to this card (the frontend lane was elsewhere), with a code review before the lines.
- Site half: `app/lib/shell/bridge.ts` (`googleSignInProof`, `proofError`) and the two functions, from the patch but
  narrower: no `signOut` change, no `forgetGoogle`, no `use-shell.ts`. The first press waits for the app's hello
  (it was missed before: red-first proved with the check `Temp/check-shell-bridge.cjs`). Every refusal is a sentence
  that ends in "sign in with your email address and password".
- The code-reviewer agent (Opus 5.5): no blocking problems. Its notes: the same touch could open a second sheet (fixed:
  `usedPress`, 2 checks, 119 in all); `linkGoogle` asked for the proof before checking the person is signed in
  (reordered); whether this self-hosted sign-in server accepts linking by ID token is unknown until tried; `signOut`
  does not tell the app to forget the account (left for later, outside the routed pair).
- Run 13 with the sheet failed: googleid 1.2.1 is compiled with Kotlin 2.4, the build plugin's Kotlin is 2.2. Run 14
  with googleid 1.1.1 (same sheet, Kotlin 1.8 era): built, 119/119 rule checks, no Kotlin warnings. Download on the
  PC: 127 files, 9.2 MB (my measure beforehand said 35 files, 7.1 MB: it missed the androidx pieces the sheet pulls
  in), under the 15 MB stop. About 31 KB of it came from Maven Central, not Google's Maven: JetBrains' kotlin-stdlib
  jdk7/jdk8 stubs and kotlinx-coroutines-android 1.9.0, pulled in by googleid. Reported to the coordinator.
  googleid 1.2.1 (about 0.1 MB) stays in the PC's cache unused.
- test-C = run 14's debug build (live site, the sheet), 8,398,558 B, sha256 `5dae209c…1e66`, copied to his phone's
  Downloads and the sha256 read back there (`I:\DEBASER\sessions\handovers\android-test-C-placing.md`). Not installed.

### What remains incomplete
- B: the Google Cloud entry for `site.debaser.os.debug` with the test key's SHA-1 (until then Google refuses the sheet
  and the page points to email and password). C: the real build signed by him, then a second entry for its key.
- `signOut` telling the app to forget the chosen account.
- YOUR YOUTUBE's extra Google permission still opens in his browser (SIGN-IN.md section 6).
- Nothing of this has run on a phone yet.

### Decisions made, and why
| Decision | Why |
|---|---|
| The sheet's code behind a build switch with a stand-in | Builds and checks keep working before his yes to the download; the real build never holds half a feature |
| "Sign in with Google" sheet, not the quick one-tap sheet | It lists the accounts every time and can add one: SIGN-IN.md's "no silent answer" |
| A touch in the last 5 seconds before the sheet may open | Script alone can never raise it; the system sheet still needs his own tap |
| In the app, linking reloads the page afterwards | The browser's way comes back to a fresh page, linked; the account screen expects that |

### How to run and test the application
`sh android-app/tools/pc/send-build.sh <run> live "checkRules assembleDebug assembleRelease lintDebug"` (add
`-PdebaserGoogle=on` to the tasks for the sheet; `--meta` rewrites the checksum list when a library changes). The site
half's check: compile `app/lib/shell/bridge.ts` to `Temp/shell-bridge-out` with tsc, then `node
Temp/check-shell-bridge.cjs`.

### What was used
The full model for the code (sign-in and the bridge). Gemini for the plan's second opinion (it raised three points;
none changed the plan). The code-reviewer agent for the sign-in diff. The gaming PC through pc-step for runs 11, 11r
(red-first), 12, 13 and 14, and for `npm run verify`.

## Stretch 11, 2026-12-02: everything before his one sitting

### The go, and whose words
Luke, 2026-12-02, relayed by the coordinator: "save all of my steps for later and do as many as humanely possible to
get it into a workable state for before i do my steps, so once i do my steps i can also test it in on burst." Plan:
`I:\DEBASER\sessions\handovers\android-burst-plan.md`, accepted with rulings (WebView's own APIs only; the music bar
file and sign-out routed to this card; camera and microphone only if the phone layout names a screen).

### What was implemented
- The app: the phone's own file picker for the page's file fields, full-screen video (back puts it back first),
  downloads of https files to the phone's Downloads (older phones hand them to the browser), a file the page made
  itself refused with a message. Rules.kt gains the decisions and 25 checks (144). No library, no manifest change.
- The site: the music bar tells the app what plays and takes its PLAY, PAUSE, NEXT, PREVIOUS and seek as the bar's
  own presses (two effects in MusicPlayerProvider.tsx; HOOKUP.md section 4 says how it differs from the plan);
  sign-out sends `google-forget` (`forgetGoogle()`, not awaited).
- The real app, unsigned, in `I:\DEBASER\android\` with a copy of sign-real.ps1; test-D (the same code as a test
  build, live site, the sheet) in `G:\debaser-android\out\` on the PC, not sent anywhere.
- His sitting on one sheet: `I:\DEBASER\sessions\handovers\android-burst-sheet.md`.

### How it was proved
PC runs 15 (144/144, BUILD SUCCESSFUL, lint) and 15r (three rules broken on purpose: three FAIL, as meant); run 16 the
same files byte for byte. `scripts/drive-shell-music.cjs --serve` on the gaming PC: red with both effects off (12 app
checks fail, the plain browser ones pass), then 20 of 20 (its first green had seek fail only because the drive's own
file server gave no byte ranges; fixed in the drive). `check-shell-bridge` red without the forget call, then green.
Read-back: site.debaser.os 0.1.0 (1), DEBASER, not debuggable, unsigned; the debug build DEBASER TEST.

### What remains incomplete
Nothing has run on a phone. Picked files with `allowContentAccess` off, downloads that need the sign-in, and the
lock-screen keys on the Honor are unproved. Share-in waits for the phone layout's `onSharedIn`. His key, the signing,
the Google entry and the install are his sitting.

### What was used
The full model for the code and the review of the site diff (the agent cap was reached, so no code-reviewer agent).
The gaming PC through the shared lane for builds, the drive and verify. Gemini's review of the commit before the push.

## Stretch 12, 2026-12-02: the app wears the person's theme; the self-test taps the burst's three things

### The go, and whose words
The coordinator, 2026-12-02, after f206f21e went live: "(b) GO. (c) YES to writing the plan: BRIDGE.md first", then
"plan (c) GO. Only the theme's name crosses, looked up in the app's own read-only copy of the themes; bridge.ts and
the check are the only site files ... put [the first-frame limit] on the burst sheet too".

### What was implemented
- `theme` (BRIDGE.md section 13): once the app's hello lists it, `bridge.ts` tells the app the id on
  `<html data-theme>` and again on each change (one watcher on that attribute). The app looks the id up in its own
  `themes.json`, repaints the ground behind the page, ASLEEP and the bar icons, and keeps the id for the next start.
  An id it does not hold is refused and changes nothing. No theme, token or phone-layout file changed.
- The test build's self-test page: pick a picture, pick any files (the first bytes read back), full screen on and
  off, a file the page made (expect the app's refusal), and three theme lines.

### How it was proved
`check-shell-bridge` green; red with the watcher switched off ("after hello: the theme on the page now"). PC run 17
(live, the sheet on): 157/157 rule checks, both builds, lint; 17r (two theme rules broken on purpose): exactly the
three checks for them failed. `scripts/drive-shell-theme.cjs --serve` on a mock dev server: 12/12 (a plain browser
still changes theme; an app without `theme` is never told; with it, told once after hello, then the id of the theme
picked in the phone's SETTINGS, one message per pick, only the id, nothing for the theme already worn).
`scripts/drive-selftest-burst.cjs` in Chrome with a pretend bridge: 7/7.

### What remains incomplete
Nothing has run on a phone. The very first frame of a start stays the default theme's ground (fixed at build).
The site's own page-made saves (BEATBOX export, an animation's project file, the starfield photo) are refused in the
app: saving a page-made file needs its bytes passed over the bridge, a later design. The unsigned real app in
`I:\DEBASER\android\` predates this and is rebuilt after the push.

### What was used
The full model for the code; the gaming PC for builds (runs 17, 17r) and, through the shared lane, the two drives.
No free model (the day's share was used). No agent (the cap is reached).

## Stretch 13, 2026-12-04: the page-made saves go to the phone's Downloads; Luke's sitting in one double-click

### The go, and whose words
Luke, 2026-12-04, asked which of his steps he would do today: "do it all with all the methods we have for me". The
coordinator: turn the remaining burst-sheet steps into one `C:\DEBASER-SETUP\RUN-ME-android-sign.cmd` (his key and
password stay his), and build R1202-13 alongside. Then: "OK: add the one line ... to app/features/beatbox/ui/InOut.tsx
... app/lib/animate/project-file.ts ... and app/lib/backdrops/starfieldplus/photo.ts", "Plan accepted as written
(BRIDGE.md section 14 first ... Android 10+ only, browsers unchanged)".

### What was implemented
- `save-file` (BRIDGE.md section 14): `saveInApp(blob, name)` in `bridge.ts`. In an app whose hello lists it, the page
  announces the name, type and size, then sends the bytes as one binary message; the app checks a press within 60 s,
  at most 32 MiB (phone memory), one at a time, one per 2 s, the bytes within 15 s and of exactly the size announced,
  cleans the name, and writes it to the phone's Downloads (Android 10 and later), then says SAVED or NOT SAVED. Off
  the app it returns false at once and the button downloads as before. The three page-made saves call it first:
  BEATBOX's song, MIDI and sound files, ANIMATE's file saves (`saveBlobAs`), the sky's PHOTO (one import and one line
  in STARFIELD's `photo.ts`).
  ANIMATE awaits `saveInAppAnswer`, the app's own answer, so its FILE SAVED (and the cleared unsaved mark) comes
  only when the phone has the file (the Claude review found it said so even when the app refused).
- `android-app/tools/server/sign-and-send.ps1`, placed as `C:\DEBASER-SETUP\android-sign-and-send.ps1` behind the
  RUN-ME: makes his key if there is none (keytool asks him), signs, checks, copies to his phone over the test-C route
  with the sha256 read back, then shows the Google entry with the SHA-1 filled in. Pushed as 034a26b4.

### How it was proved
`check-shell-bridge` green, red with the bytes message removed, and red with every save reported as written. PC run 19 (live, the sheet on): 180/180 rule checks,
both builds, lint; 19r (the size and wait rule broken on purpose): exactly its two checks failed.
`scripts/drive-shell-save.cjs --serve` on a mock dev server: 32/32 (each of the three downloads in a plain browser
with its old name; with a pretend app it announces name, type and size, sends exactly that many bytes, which are the
song text, a zip and a PNG, and makes no download). Red: with BEATBOX's line switched off, exactly its six in-app checks failed (26/6), and it downloaded instead.
The sign tool: `-Check` run, and its sign, verify and SHA-1 steps with a throwaway practice key.

### What remains incomplete
Nothing has run on a phone; the RUN-ME has not run with his key. The unsigned app is rebuilt with save-file after the
push, when the gaming PC is back (it crashed on 2026-12-04 around 07:30Z; the Android tools live only there).

### What was used
The full model for the code; the shared lane (on SERVER, the PC being down) for the drives and checks; the gaming PC
for runs 19 and 19r before it went down. No agent (the cap is reached).
