# Stage 1: a shell that stands up. The plan (R1201-21)

Written 2026-12-01 after Luke's round 1 answers (`SPEC-android-master.md` section 8: "1A 2A 3A 4A"). **A plan. Step 1
of section 8 is done (section 10): the folder, the Java kit and Gradle, and the app's code written but never
compiled. Everything after it still waits.** Everything in section 2 was read on
2026-12-01, read-only, from the gaming PC and from each publisher's own listing.

## 1. In one paragraph

Stage 1 comes in two halves. **1a, on the emulator, sessions only:** the build tools go into one folder on the gaming
PC, a small Kotlin app is written in `android-app/`, and it is proved on a pretend phone by doing real things in it.
Luke sees nothing on his own phone in 1a; he gets a written account of what was done and seen. **1b, on his phone:**
the same app with its permanent id and its real key, installed by his own tap, Google sign-in through the phone's
account sheet, and the screen-off music test on the Honor that has been open since 2026-11-30. 1a needs no key of
his, no id of his and no account; 1b needs all three, and they are listed in section 7 with the latest moment for each.

## 2. What the gaming PC is today (read-only look, 2026-12-01)

| Read | Value | What follows |
|---|---|---|
| Disks | `C:` 16.6 GB free of 210; `G:` 103.0 GB free of 255; both are parts of the same fast disk (Samsung 970). `D:` and `E:` have room but are old spinning disks | **The folder is `G:\debaser-android\`, not `C:\debaser-android\`.** The work needs about 3 GB of downloads and, unpacked with the pretend phone's own storage and the build's caches, an estimated 10 to 14 GB (UNVERIFIED until measured). That would nearly fill `C:`, the Windows drive; `G:` has six times the room at the same speed |
| Memory | 15.9 GB, 4.9 GB free at the time | The build wants about 2 GB and the emulator 3 to 4 GB: one at a time beside the worker lane, under its own free-memory rule |
| Processor | AMD Ryzen 5 3600 (6 cores, 12 threads); virtualisation is **on** in the firmware; a hypervisor is already running (Windows' "Virtual Machine Platform" and the Linux subsystem are on) | Good: the hard part is there |
| **The Windows feature "Windows Hypervisor Platform"** | **Off** | **The emulator cannot run at a usable speed until it is on.** Google's page: on Windows "we recommend using the Microsoft-supplied Windows Hypervisor Platform (WHPX)". The other way (Google's own driver, AEHD) needs the hypervisor that is already running to be switched off, which would break the Linux subsystem. Switching the feature on is one tick and a restart, and it is **Luke's** (section 7, item 2) |
| Java | Oracle Java 17.0.2 is on the PC (`java` and `javac` answer; `keytool` does not) | Not used. It is from 2022 and belongs to whatever installed it. The plan's own Java goes in the folder and touches nothing else. (Correction: the report said `javac` was not on the path; it is.) |
| Android tools | None. No `adb`, no Gradle, no Android folder | A clean start |
| A League match | None at the time of the look; the client was closed | The rule in section 5 is read again before every step |
| `curl`, `tar`, `git`, `node`, `certutil` | All present | Nothing else is needed to fetch, check and unpack |

## 3. The folder: everything in one place, nothing outside it

`G:\debaser-android\` and nothing else. No change to PATH, no system or user setting, no service, no scheduled task,
no firewall rule, no installer run (every download is a zip that is unpacked). Removing all of it is deleting the folder.

| Inside | Holds |
|---|---|
| `dl\` | each downloaded file, kept beside the checksum it was checked against |
| `jdk\`, `gradle\`, `sdk\` | the unpacked Java kit, build runner and Android kit |
| `gradle-home\`, `android-home\`, `avd\`, `tmp\` | what the tools would otherwise write into Luke's own user folder (their caches, the throwaway test key, the pretend phone, temporary files). One small file, `env.ps1`, points the tools here **for that one command only** |
| `src\` | a copy of `android-app/` at one named commit, sent from SERVER |
| `out\` | the install file, logs, and pictures of the pretend phone's screen |

To be checked after the first run and reported: that nothing landed in `C:\Users\<him>\.android` (it already exists,
from something older, and is not touched) or anywhere else outside the folder.

## 4. The downloads, in order

Names and sizes re-read from the publishers on 2026-12-01. **Every file is checked before it is unpacked**; where each
checksum is read from is the last column. A file whose checksum does not match is deleted and reported, never opened.

| # | File | From | Size | Checked against |
|---|---|---|---|---|
| 1 | `OpenJDK17U-jdk_x64_windows_hotspot_17.0.21.1_2.zip` (Eclipse Temurin JDK 17.0.21.1+2) | Adoptium's own release store (adoptium.net's download button leads to `github.com/adoptium/temurin17-binaries`) | 182.3 MB | SHA-256 `eafba094…f08c87`, from Adoptium's own listing (`api.adoptium.net`) and the `.sha256.txt` beside the file |
| 2 | `gradle-9.6.0-bin.zip` | `services.gradle.org/distributions` | 134.2 MB | SHA-256 `bbaeb2fe…529a01`, from `gradle-9.6.0-bin.zip.sha256` on the same site |
| | **Stop here until Luke has answered the licence question (section 7, item 1).** | | | |
| 3 | `commandlinetools-win-15859902_latest.zip` (Android command-line tools) | `dl.google.com`, the link on `developer.android.com/studio` | 148.4 MB | SHA-256 `90ae805d…fb04a`, printed beside the link on that page |
| 4 | `platform-tools_r37.0.3-win.zip` | Google's package list, fetched by the tool from #3 (`sdkmanager`) | 7.8 MB | SHA-1 `7fea85bc…`, from Google's package list (`dl.google.com/android/repository/repository2-3.xml`). The tool makes this check itself before unpacking; the value it used is compared with the one read today |
| 5 | `platform-36_r02.zip` (Android platform 36) | same | 62.8 MB | SHA-1 `2c1a80dd…`, same list |
| 6 | `build-tools_r36_windows.zip` (build-tools 36.0.0) | same | 56.0 MB | SHA-1 `f16ccffd…`, same list |
| 7 | The app's libraries: the Android build plugin, Kotlin, Jetpack Webkit 1.18.0, Media3 1.11.1 and what they need (all Apache-2.0) | Google's Maven store and Maven Central **only** (the build names no other store), fetched by Gradle at the first build | UNVERIFIED before that build; measured and reported after it. **If it passes 1.5 GB the build is stopped and the coordinator told** | Each file's SHA-256 is written to a list in the repo at the first fetch and every later fetch must match it. Said plainly: the very first fetch is trusted because it comes over a secure connection from those two stores; there is no earlier list to check it against |
| | **Stop here until the Windows feature is on (section 7, item 2).** | | | |
| 8 | `emulator-windows_x64-16970787.zip` (emulator 37.3.10, the stable one) | Google's package list, by `sdkmanager` | 435.5 MB | SHA-1 `75992932…`, same list |
| 9 | `x86_64-36_r07.zip` (the Android 36 image with Google's services, `google_apis`, x86_64) | Google's system-image list, by `sdkmanager` | 1,807.6 MB | SHA-1 `c6bf44bd…`, from `dl.google.com/android/repository/sys-img/google_apis/sys-img2-3.xml` |

Totals: rows 1 to 6 are 592 MB, as he approved; rows 8 and 9 are 2,243 MB.

**Three things that differ from what he was shown, each small, each for the coordinator to weigh:**
1. **The emulator is 435.5 MB, not 431.** The 431 MB file is Google's "dev" preview and comes under a second,
   preview licence. The stable one is 4.8 MB larger and under the ordinary licence. The plan takes the stable one.
2. **The command-line tools sit behind the licence too.** Google's page shows its terms before the download link, so
   row 3 waits for his licence answer, not only the `sdkmanager` prompt. Rows 1 and 2 are not Google's and can go first.
3. **The Java kit's licence is GPL version 2 with the Classpath Exception** (every OpenJDK build is). The house rule
   sends GPL to Luke first. It is a tool that runs the build: nothing of it goes into the app or the site, and his yes
   named this file. Said here so it is his with open eyes rather than assumed.

## 5. How the PC is reached, and the PC's rules

- **By this session's own ssh steps from SERVER** (`ssh gaming-pc`, the heavy lane's existing key; it worked for the
  read-only look). Recommended over a second Claude session on the PC: this session holds the whole design and the
  notes, every step is a short scripted command, and a second session would have to be told all of it again.
- Code goes over as a copy of `android-app/` at a named commit, piped through that same ssh connection into
  `G:\debaser-android\src\`. No `.env*`, key or token goes to the PC, and the app needs none to build.
- **Before every download, build or emulator run:** the same test the worker lane uses (`G:\debaser-worker\worker-slots.cjs`,
  read only): no `League of Legends.exe`; no job in its `slots\` folder (the worker lane has first claim); memory
  free for the step plus 2 GB. One step at a time. A step already running when a match starts may finish; nothing new
  starts. When TOOLING's `pc-step.cjs` is live, steps go through it instead.
- The emulator runs with no window (an ssh session has no desktop) and is closed at the end of every test run.
- Never touched: `G:\debaser-worker`, `C:\debaser-sessions\`, anything outside `G:\debaser-android\`.

## 6. What is built in 1a, and how it is proved on the emulator

**Built** (in `android-app/`, this card's folder; Kotlin, one screen):
- A web view that shows the site's phone layout `/m`, signed-in state kept between launches.
- The "DEBASER_OS IS ASLEEP" screen when the site cannot be reached, with a key to try again, wearing the `field`
  and `plate` roles of `THEMES.md` from a copy of the theme colours.
- The back key: back through the app's own pages, out of the app only from its first page.
- The bridge of `BRIDGE.md`, stage-1 kinds only, locked to the site's exact address.
- Share-in: DEBASER appears in Android's share menu for text and links, and hands what was shared to the page.
- Links: a site address opens inside; any other address opens in the phone's browser.
- The sound keeper: Android's own media notification and lock-screen keys, mirroring what the page says is playing.
- The icon: Luke's own yellow text icon, the files already in `public/` (`app-icon-*.png`). Nothing is drawn.

**The test build talks to a local copy of the site with mock data, not to the live site** (the house rule: test
locally). A dev server runs on SERVER under the heavy-step turn; the emulator reaches it through the ssh connection
already in use (no firewall or network change). The test build carries a different id from the real app (it ends in
`.debug`), so it can never be mistaken for it or block it.

**Proof: things done in it, each with what was seen** (read from the pretend phone's screen and from the page itself):
1. Install it, open it: the phone layout appears. Sign in with a mock account through the site's own form.
2. Close the app completely, open it again: still signed in, same place.
3. Walk three pages in, press back three times: back at the start; once more: out of the app.
4. Stop the local site: the ASLEEP screen. Start it: the key brings the site back.
5. Share a link from another app on the pretend phone: DEBASER is in the menu, opens, and the page receives the link.
6. Tap a site link and an outside link: the first stays inside, the second opens the browser.
7. Tell the shell a song is playing: the notification and lock-screen keys appear; PAUSE on the lock screen reaches the page.
8. The bridge refuses: a message from an embedded frame, a message from another address, and an oversized message.
9. One short look at the real `https://debaser.site/m`: **the test build pointed at the live address**
   (`-PdebaserTarget=live`), because 1a has no release build (no real key and no real id exist). One look, no
   sign-in, nothing typed; it counts as a live look (one at a time, ten minutes apart). It opens, or ASLEEP shows if
   the house is off. A true release build belongs to 1b.

**Where each proof runs** (SERVER's queue is long, so as little as possible needs the site): proofs 3, 5, 6, 7 and 8
run against a **self-test page packed inside the test build** (`-PdebaserTarget=selftest`,
`android-app/app/src/debug/assets/selftest/`), on the PC alone with no site running. Proofs 1, 2 and 4 need the
local mock copy of the site and run in one heavy-step turn on SERVER. Proof 9 is the live look.

**What 1a cannot prove, said now:**
- **Google sign-in.** The pretend phone has no Google account, and putting one on it means someone's password: not a
  session's to do. The account sheet is proved on his phone in 1b.
- **The page's half of the bridge.** The shell's half is proved by speaking to it from the test tools. For the site
  to send "this is playing" and receive a shared link by itself, small pieces of site code are needed in other lanes'
  files (the music bar, the phone layout). **Asked of the coordinator: one new folder `app/lib/shell/` for this card
  (the page's half of the bridge), and cards for the two hook-ups in their own lanes.**
- **Sound with the screen off on a real phone**, and how the Honor's battery manager treats it: 1b.

**"Stage 1 done" in what Luke sees:** DEBASER on his phone's home screen with his icon; one tap opens the phone
layout; a Google account sheet slides up and one tap signs him in; music keeps playing with the screen off and can be
paused from the lock screen; DEBASER is in his share menu; a `debaser.site` link in a message opens in the app; with
SERVER off he sees ASLEEP, not a browser error. 1a is all of that on the pretend phone except the two things above.

## 7. FOR LUKE, with the latest moment for each

| # | What | Latest moment it can wait until | What waits on it |
|---|---|---|---|
| 1 | **Google's Android SDK licence terms** (the coordinator is asking). Either he types `y` himself in one command on the PC, or he says yes and the session answers the prompt once, quoting him | Before row 3 of the downloads. Rows 1 and 2 and writing the app's code can go first | Every Android download and every build |
| 2 | **Switch on "Windows Hypervisor Platform" on the gaming PC**: Start, type "Turn Windows features on or off", tick that line, OK, restart. A hypervisor already runs on the PC for the Linux subsystem, so this adds a doorway to it, not a new layer; whether League's anti-cheat minds is UNVERIFIED (unticking it and restarting undoes it). If he would rather not: his Q3 choice "My phone over Wi-Fi" is the fallback | Before rows 8 and 9 (2.2 GB that is useless without it) | Seeing the app run at all before it reaches his phone |
| 3 | **Q14, the app's permanent id** (`site.debaser.app` recommended) | Before his Google Cloud entry, before the site's link file names the app, before any file meant for his phone. 1a does not need it: the test build has its own throwaway id ending in `.debug`, in one line, and nothing made with it has to be undone | 1b |
| 4 | **Q5, the signing key** and where it lives; he types its two passwords himself | The same moment as item 3. 1a does not need it: the build tools make their own throwaway test key in the folder (no secret; its password is public knowledge by design; it never leaves the PC and signs only the test build) | 1b |
| 5 | **The "Android" entry in his Google Cloud console** (`SIGN-IN.md`: ten minutes; it needs the id from item 3 and the fingerprint of the key from item 4) | Before the first Google sign-in on his phone | The account sheet |
| 6 | **Installing on his phone**: his yes, then his own tap on the file | When 1a is proved | 1b |
| 7 | **The screen-off music test on the Honor** | With item 6 | Knowing whether the sound keeper beats the phone's battery manager |

Items 3 and 4 asked now cost him two taps and remove a wait later; nothing in 1a is held up if he answers later.

**Can a throwaway key and a provisional id carry stage 1 without anything to undo? Yes for 1a, by construction:** the
test build is a different app from the real one (its own id, its own key), exists only on the pretend phone, and is
deleted with the folder. **No for 1b:** anything that reaches his phone, his Google Cloud console or the site's link
file must carry the real id and the real key, or it would have to be done twice.

## 8. Order of work once the coordinator says go

1. **DONE 2026-12-01 (section 10).** Make the folder; downloads 1 and 2, checked and unpacked. Write the app's code in
   `android-app/` (no download).
2. On his licence answer: downloads 3 to 6; the first build (download 7), its size reported.
3. On the Windows feature being on (read again, then `emulator -accel-check`): downloads 8 and 9; the pretend phone.
4. The nine proofs of section 6, one test run at a time, the emulator closed after each.
5. Report: what was done and seen, what was not, sizes on disk, anything that landed outside the folder.

## 9. Not verified

The space the folder will take once unpacked (an estimate). The size of the libraries. Whether the emulator's image
boots in reasonable time on this PC even with the feature on. Whether the site's dev server and the web view agree
through the ssh connection (the design is sound on paper; first try will tell). Whether enabling the Windows feature
affects League. Whether the tools keep to the folder as told (checked after the first run). The versions of the
Android build plugin and Kotlin that pair with Gradle 9.6.0 are re-read on the day of the first build.

## 10. Step 1, as done (2026-12-01)

The coordinator's go covered exactly this step. Its rulings, in short: the folder on `G:`; rows 3 to 6 and every
build wait for Luke's licence answer (fetching the command-line tools by a direct link would itself accept the
terms, so nobody does it first); rows 8 and 9 wait for the Windows feature, which is Luke's own tick; the stable
emulator file is inside his yes; no wrapper binary, no key and no build output in the repo.

**On the gaming PC, in `G:\debaser-android\` and nowhere else:**

| What | Size as downloaded | Checksum, the publisher's against the file's own | Unpacked |
|---|---|---|---|
| Temurin JDK 17.0.21.1+2 (the Java kit; a build tool, nothing of it ships in the app) | 191,150,540 bytes: the publisher's figure | sha256 `eafba0944f777abdc74d5aad16049c9b5a1275b6ce99e2939ba9f7f3e6f08c87`: MATCH | 303.3 MB, 492 files; answers `openjdk version "17.0.21.1"` |
| Gradle 9.6.0 | 140,681,093 bytes: the publisher's figure | sha256 `bbaeb2fef8710818cf0e261201dab964c572f92b942812df0c3620d62a529a01`: MATCH | 149.2 MB, 701 files; answers `Gradle 9.6.0` |

Each file was checked BEFORE it was unpacked. The whole folder: 769.3 MB (the two downloads kept, 316.5 MB; the two
unpacked; 0.3 MB Gradle wrote into the folder's own home when asked its version). `G:` had 102.2 GB free after.
Before any download the three tests read: no League match, no worker job, 4.3 GB of memory free.

**Nothing new outside the folder**, by a listing taken before and after
(`G:\debaser-android\out\outside-before-step1.txt` and `outside-after-step1.txt`): his user folder's old
`.android` unchanged (7 files, 6,495 bytes, last written 2021); no `.gradle`, `.kotlin` or `.m2` made; the
machine's and his own PATH unchanged (33 and 13 entries, the same fingerprints); no JAVA, ANDROID or GRADLE setting
anywhere; no service, task or firewall rule. **One difference, said plainly:** his Temp folder went from 53,285 to
53,286 files with the same total size, that is one new empty file, made by something during those minutes; the Java
kit and Gradle were both told to use the folder's own temp. Which program made it is NOT identified.

**In the repo, `android-app/`** (written, never compiled: no build tool for Android may be fetched yet): the Gradle
files, the manifest, five Kotlin files (the screen, the bridge, the sound keeper, ASLEEP, the address rules), a
self-test page for the test build, and `tools/stage.mjs`, which gathers the folder plus `themes.json` (made from the
site's own `themes.ts`: 19 themes, 42 colours each) and Luke's icon into one folder outside the repo, ready to send
to the PC. `android-app/README.md` says what each part does and what is not built.

**The wrapper:** no Gradle wrapper jar is committed. The build runs the Gradle that was downloaded and checked;
`gradle/wrapper/gradle-wrapper.properties` pins the same SHA-256 for anyone who generates a wrapper later.

**The libraries named** (none fetched yet; row 7 waits with the first build), each Apache-2.0 by its publisher:
the Android Gradle plugin 9.5.3 (a build tool), `androidx.webkit` 1.18.0, `androidx.media3` `media3-common` and
`media3-session` 1.11.1. What they pull in is listed, with each licence, after the first build; anything that is
not Apache-2.0, MIT or BSD goes to the coordinator before it is used.

**The site's own steps do not pick the folder up** (measured 2026-12-01 with the folder in place): the typecheck's
file list has 1,413 files and none from `android-app/` (its patterns are `.ts`, `.tsx`, `.mts`); lint passes on the
folder (it reads one file there, `tools/stage.mjs`); the token check and the Next build read `app/` only; and
Tailwind's own scanner, run over the folder, finds 188 words the site does not already use, none of which is a
style name, so the site's stylesheet does not change by a byte. The one `npm run verify` with the folder in place
is recorded in `RECORD.md`, stretch 5.
