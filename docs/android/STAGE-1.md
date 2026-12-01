# Stage 1: a shell that stands up. The plan (R1201-21)

Written 2026-12-01 after Luke's round 1 answers (`SPEC-android-master.md` section 8: "1A 2A 3A 4A"). **Revised the
same day for his later answers: no pretend phone ("Use my phone over Wi-Fi"), the id `site.debaser.os`, the key in a
new folder on SERVER.** Steps 1 and 2 of section 8 are done (sections 10 and 11): the tools are in their folder on the
gaming PC and the app builds there. **Nothing has reached his phone. Nothing will before the coordinator has read
this file and Luke has said yes to that step (section 7).** Everything in section 2 was read on 2026-12-01, read-only.

## 1. In one paragraph

Stage 1 comes in two halves. **1a, the test app:** the build tools sit in one folder on the gaming PC, a small Kotlin
app lives in `android-app/`, and the sessions prove on the PC everything that can be proved without a phone (it
builds, Android's own checker passes it, and the finished install file is read back to show what it asks for and
what it can do). Then a **test copy** of the app, with its own throwaway name and key, goes to **his phone**, which he
installs with his own tap and tries by following a short list; he says what he sees. **1b, the real app:** the
permanent id `site.debaser.os` and his own key, Google sign-in through the phone's account sheet, and the real
install. 1a needs no key of his and no account; 1b needs both, listed in section 7 with the latest moment for each.

**What changed with "Use my phone over Wi-Fi", said plainly:** there is no pretend phone, so **nothing is seen
running before his own tap**. Each round of fixes costs him a tap and a few minutes; a crash is found by him, not
by a session; and what the app saw comes back only through him (section 6.3). In exchange: no Windows change, and
2.2 GB not downloaded. The pretend phone stays a later option if he ever ticks the feature; nobody asks for it again.

## 2. What the gaming PC is today (read-only look, 2026-12-01)

| Read | Value | What follows |
|---|---|---|
| Disks | `C:` 16.6 GB free of 210; `G:` 103.0 GB free of 255; both are parts of the same fast disk (Samsung 970) | **The folder is `G:\debaser-android\`.** Measured after the first builds: 1.9 GB in all (section 11) |
| Memory | 15.9 GB; free memory varies a lot (4.6 GB at one build, 1.0 GB an hour later with the local AI model loaded) | A build needs 2 GB plus 2 GB left free; the build script reads it first and stops when there is not enough |
| Processor | AMD Ryzen 5 3600, virtualisation on | Only mattered for the pretend phone |
| The Windows feature "Windows Hypervisor Platform" | Off, and **stays off** (Luke, 2026-12-01: "Use my phone over Wi-Fi") | No pretend phone |
| Java | Oracle Java 17.0.2 is on the PC | Not used: the plan's own Java is in the folder |
| A League match | Read again before every step | Section 5 |

## 3. The folder: everything in one place, nothing outside it

`G:\debaser-android\` and nothing else. No change to PATH, no system or user setting, no service, no scheduled task,
no firewall rule, no installer run (every download is a zip that is unpacked). Removing all of it is deleting the folder.

| Inside | Holds |
|---|---|
| `dl\` | each downloaded file, kept beside the checksum it was checked against |
| `jdk\`, `gradle\`, `sdk\` | the unpacked Java kit, build runner and Android kit |
| `gradle-home\`, `android-home\`, `tmp\` | what the tools would otherwise write into Luke's own user folder (their caches, the throwaway test key, temporary files). `env.ps1` points the tools here **for that one command only** |
| `src\` | a copy of `android-app/` as staged on SERVER |
| `out\` | logs and readbacks. The install files are made in `src\app\build\outputs\apk\` |

Checked after every run: nothing new in his user folder's `.android`, `.gradle`, `.kotlin` or `.m2`, PATH and the
environment unchanged (sections 10 and 11).

## 4. The downloads

| # | File | Size | State |
|---|---|---|---|
| 1 | Temurin JDK 17.0.21.1+2 | 182.3 MB | Done, checked (section 10) |
| 2 | Gradle 9.6.0 | 134.2 MB | Done, checked (section 10) |
| 3 | Android command-line tools 15859902 | 148.4 MB | Done, checked (section 11) |
| 4 to 6 | platform-tools 37.0.3, Android platform 36, build-tools 36.0.0 | 126.6 MB | Done (section 11) |
| 7 | The app's libraries, fetched by the first build | 833 MB with the build's caches | Done; every file's SHA-256 written to `android-app/gradle/verification-metadata.xml`; licences in section 11 |
| ~~8, 9~~ | ~~The emulator and the Android 36 phone image~~ | ~~2,243 MB~~ | **Not downloaded, by Luke's choice.** Only if he ever ticks the Windows feature |

## 5. How the PC is reached, and the PC's rules

- By this session's own ssh steps from SERVER (`ssh gaming-pc`). Sources go over as a tar of the staged folder; no
  `.env*`, key or token goes to the PC, and the app needs none to build.
- **Before every download or build** the script reads: no `League of Legends.exe`; no job in
  `G:\debaser-worker\slots\`; memory free for the step plus 2 GB. If any fails it stops and says which. One step at a
  time. Since 2026-12-01 18:11Z (the coordinator: "pc-step is INSTALLED on the gaming PC") every build goes through
  `node G:\debaser-worker\pc-step.cjs ANDROID --kind gradle -- <the build>`, which waits for a slot and the memory and
  never starts during a League match; the script's League and memory tests stay as a second check (`-UnderPcStep`
  skips only its slots test, which would see the gate's own slot). `send-build.sh` does this by itself.
- Never touched: `G:\debaser-worker`, `C:\debaser-sessions\`, anything outside `G:\debaser-android\`.

## 6. How 1a is proved without a pretend phone

**Built** (in `android-app/`; Kotlin, one screen): a web view showing `/m`, signed-in state kept between launches;
the "DEBASER_OS IS ASLEEP" screen with a key to try again, in the `field` and `plate` roles of `THEMES.md`; the back
key (the page first, then back a page, out only from the first page); the bridge of `BRIDGE.md`, locked to one exact
address; share-in; site links inside, outside links to the phone's browser; the sound keeper (Android's own media
notification and lock-screen keys); Luke's yellow text icon from `public/`. Nothing is drawn.

### 6.1 Proved by sessions alone, on the PC (no phone)

| Proof | How | What it shows |
|---|---|---|
| It builds | Gradle on the PC, both the test build and the real (unsigned) build | The code compiles with no errors and no compiler warnings |
| Android's own checker passes it | `lintDebug`, errors fail the build | Back-key handling, the manifest, the permissions, the exported parts, old/new Android versions |
| What the install file asks for and can do | `aapt2` and `apksigner` from the build tools read the finished file back (section 11) | The id, the version, the six permissions and nothing else, which parts other apps can reach, that the test build alone allows plain `http` (to `localhost` only) and is marked debuggable, that the real build is neither, what is packed inside (the self-test page only in the test build), and which key signed it |
| The bridge's rules and the back-key decision, on the PC's Java | **Proposed, not built.** The rules that do not need a phone (which addresses are refused, field lengths, the rate limits, "the page said no, so go back a page") move into one file with no Android parts, checked by small tests that run on the PC | A wrong change to a refusal is caught before it reaches his phone. **Needs a yes first:** JUnit 4, the usual tool for this, is under the Eclipse Public Licence 1.0, which the house rule sends to the coordinator. It is a testing tool only and never ships in the app. Without it: a plain check program with no test library, a little more code to keep |

What the PC cannot prove, and so moves to his phone: that it opens and shows the site; the web view's own frame and
address filtering (that is the phone's browser engine at work); the media notification and lock screen; the share
menu; links; ASLEEP; the back gesture; sound with the screen off and the Honor's battery manager.

### 6.2 Proved on his phone, by him, from a short list

Two test installs, each his own tap. **Install A** opens the self-test page packed inside the app; **install B**
opens `https://debaser.site/m` and installs over A (the same test app, updated). Neither is the real app.

With **install A** (no site needed, works with SERVER off):
1. Open it: the page reads `SHELL SELF-TEST` and, after a second, its count, `N passed, 0 failed` (25 checks are written; any FAIL line says which). This is
   the bridge's half: refusals of other addresses, embedded frames, oversized and malformed messages, floods.
2. Tap "open a pretend sheet", then press back: the sheet closes (the page answered). Back again: out of the app.
3. Tap the site link, then back; tap the outside link: the phone's browser opens.
4. Share a link from Chrome: DEBASER is in the share menu and the page lists what arrived.
5. **The screen-off music test** (open since 2026-11-30): tap "play a quiet tone"; the media notification appears;
   lock the phone for five minutes; pause and play from the lock screen; unlock. The page says how many seconds the
   tone played: about 300 means the Honor let it run.

With **install B** (the live site; one look, nothing typed):
6. Open it: the phone layout appears. Close it fully, open again: the same place.
7. Airplane mode on, pull to reload or reopen: ASLEEP. Airplane mode off, TRY AGAIN: the site is back.

**Not on the list, and why:** signing in (Google refuses sign-in inside an app's web view; the account sheet is 1b);
the local mock copy of the site (his phone cannot reach SERVER's `localhost`, and opening a listener to the network is
forbidden); "this song is playing" from the real music bar (the page's half needs the hook-ups in other lanes).

### 6.3 How a build reaches his phone, and how we see it there

| Route | What he does | What it opens | How it is undone | |
|---|---|---|---|---|
| **1. The phone link that already exists (Termux, the worker swarm's `phone`)** | Once: allow Termux into his phone's shared folders (a session runs `termux-setup-storage` over ssh; Android shows "Allow Termux to access files?" and he taps Allow). Then for each build: a session copies the file into his Downloads folder; he opens Files, Downloads, taps it. The first time, Android asks to let Files install apps ("Install unknown apps"): his toggle. Play Protect may warn about an unknown developer: "Install anyway" | Anything that runs in Termux, which includes worker-swarm jobs, can read and write his shared folders (photos, downloads) | Settings, Apps, Termux, Permissions, Files: Don't allow. Settings, Apps, Special access, Install unknown apps, Files: off | **Recommended** |
| 2. The same link without the shared folders | A session puts the file in Termux's own folder and asks Android to open it (`termux-open`); the install screen appears on his phone while he holds it; he taps Install | Termux may ask Android to install apps (each one still needs his tap) | Settings, Special access, Install unknown apps, Termux: off | If he would rather not open his folders to Termux |
| 3. adb over Wi-Fi | Developer options on (tap Build number seven times), Wireless debugging on, a six-digit pairing code from the phone typed on the PC | Any paired machine on his Wi-Fi can install apps without his tap, read the phone's logs, take screenshots and run commands as the phone's debug user, until revoked. It also breaks "installed by his own tap" unless sessions only read logs | Wireless debugging off; "Revoke USB debugging authorisations"; Developer options off | Not recommended now. Worth it only if many fix rounds pile up |

Not considered: putting the file on the site (anyone could fetch it, and the site's build would carry it); a link
over Tailscale or a new listener (a tunnel and listener change, forbidden).

**How we see it there, without adb:** he reads the list's results aloud to the coordinator (the self-test page puts
its count on screen). The test build also writes what it saw (the self-test lines, page errors, crashes it can catch)
to a small log, and a **SEND LOG** key on the self-test page opens Android's share menu with it as text; he shares it
to Termux, and a session reads it over ssh. That needs one small script in Termux's own folder (Termux's standard
hook for shared files), his yes like the rest. **Both halves are built: the app's (section 12) and, on his yes, the
Termux script (section 13).**

Read 2026-12-01: the phone did not answer over ssh at the time (connection timed out), so whether Termux already has
its shared folders is UNVERIFIED.

### 6.4 Which build goes to his phone first

**The test build, `site.debaser.os.debug`, signed with the build tools' throwaway key.** The earlier plan said
anything reaching his phone must carry the real id and key; **that no longer holds for the test build**, because:
- it is a separate app beside the real one (its own id), so it never blocks or replaces it, and uninstalling it removes
  every trace;
- it touches nothing permanent: no Google Cloud entry, no file on the site, no key of his.

It still holds for everything that **is** permanent: the Google Cloud "Android" entry, the site's link file
(`assetlinks.json`, the phone-layout session's file) and the real install carry the real id and the real key, so
nothing has to be done twice. One wrinkle: if the PC's folder is ever deleted, a new throwaway key is made and the
next test build will not install over the old one; he uninstalls the old test app first.

**When he must make the key:** at the start of 1b, before the first real build and before the Google Cloud entry
(the entry needs the key's fingerprint). Not before.

**SERVER has no Java** (read 2026-12-01: `keytool` and `java` are not on it), and the key may not be made on the PC
(no key ever goes there). So 1b first needs **a copy of the checked Java kit and of `apksigner` from build-tools 36 in
one folder on SERVER** (about 320 MB, copied from the PC, not downloaded again; no PATH change). That is a question
for him (section 7, item 4). Then the one command, which he runs himself in PowerShell on SERVER:

```powershell
New-Item -ItemType Directory -Force "I:\DEBASER\keys" | Out-Null; & "C:\debaser-sign\jdk\bin\keytool.exe" -genkeypair -v -storetype PKCS12 -keystore "I:\DEBASER\keys\debaser-os-release.p12" -alias debaser-os -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=DEBASER"
```

It asks for **one password, twice** (this kind of key file has one password for the file and the key, not two as
first said). The key lasts about 27 years. He then copies `I:\DEBASER\keys\debaser-os-release.p12` to a USB stick.
**If the key is lost, the installed app can never be updated in place**: it would have to be uninstalled and its
data lost. No session makes it, types the password, or reads the file.

Each real build after that: the PC makes the unsigned file, a session copies it to SERVER, and he signs it with one
command (`apksigner sign`, the password typed by him; the exact line is in section 13, since the tools are copied). The key's fingerprint, which is not secret, is read from the
signed file without the password and goes into the Google Cloud entry (`SIGN-IN.md`).

## 7. FOR LUKE, through the coordinator, each its own yes

| # | What | When | What waits on it |
|---|---|---|---|
| 1 | ~~Google's licence~~ | **Answered** 2026-12-01: "Yes, accept it" | |
| 2 | ~~The Windows feature~~ | **Answered** 2026-12-01: "Use my phone over Wi-Fi" | |
| 3 | ~~Q14, the id~~ / ~~Q5, where the key lives~~ | **Answered** 2026-12-01: "site.debaser.os"; "New folder on SERVER (Recommended)" | |
| 4 | ~~The route to his phone~~ | **Answered** 2026-12-01: route 1, with "Yes, send it" (section 12) | |
| 5 | ~~Install A, then install B~~ | **Answered** 2026-12-01: "Yes, send it", "Yes, send B too"; both in his Downloads (section 12). His taps and the checklist's results to come | 1a's phone proofs |
| 6 | ~~JUnit 4 or the plain check program~~ | **Ruled by the coordinator** 2026-12-01: "NO JUnit. The plain check program with no test library." Built (section 12) | |
| 7 | ~~The Termux script for SEND LOG~~ | **Answered** 2026-12-01: "Yes, add it (Recommended)"; placed (section 13) | |
| 8 | ~~The Java kit and `apksigner` copied to a folder on SERVER~~ | **Answered** 2026-12-01: "Yes, copy them (Recommended)" (section 13) | |
| 9 | **Making the key** (the one command, his hands), then the USB copy | Start of 1b | The real app |
| 10 | **The Google Cloud "Android" entry** (`SIGN-IN.md`: `site.debaser.os` and the key's fingerprint) | After item 9 | Sign-in on his phone |

## 8. Order of work

1. **DONE (section 10).** The folder; downloads 1 and 2; the app's code written.
2. **DONE (section 11).** Downloads 3 to 6 under his licence yes; the first builds (download 7); lint clean; readback.
3. **DONE (section 12).** The coordinator accepted this file (17:42Z); the PC-side guard and SEND LOG's app half
   built; installs A and B made ready; the phone checklist (`PHONE-CHECKLIST.md`); the page's contract (`HOOKUP.md`).
4. On items 4 and 5: install A to his phone by the route he chose; he runs 6.2's list 1 to 5; then install B, 6 and 7.
5. Fix what he finds; each new test build is a new yes and a new tap.
6. 1b: items 8 to 10, the account sheet, the real build signed on SERVER, the real install.

## 9. Not verified

Whether the Honor's own security layer (MagicOS) adds warnings beyond Android's when installing a file from outside
the Play store. Whether Termux already has its shared folders. Whether the app runs at all on his phone: nothing has
run anywhere yet. The tone test's count is the page's own clock; if the web view is frozen with the screen off, the
count stops, which is the point, but it has not been tried. The PC-side guard checks the rules, not Android's own
address parser (it gets the parts from Java's), so a difference between the two parsers would not show on the PC.

## 10. Step 1, as done (2026-12-01)

The coordinator's go covered exactly this step: the folder on `G:`; rows 3 to 6 and every build waited for Luke's
licence answer; no wrapper binary, no key and no build output in the repo.

**On the gaming PC, in `G:\debaser-android\` and nowhere else:**

| What | Size as downloaded | Checksum, the publisher's against the file's own | Unpacked |
|---|---|---|---|
| Temurin JDK 17.0.21.1+2 (the Java kit; a build tool, nothing of it ships in the app) | 191,150,540 bytes: the publisher's figure | sha256 `eafba0944f777abdc74d5aad16049c9b5a1275b6ce99e2939ba9f7f3e6f08c87`: MATCH | 303.3 MB, 492 files; answers `openjdk version "17.0.21.1"` |
| Gradle 9.6.0 | 140,681,093 bytes: the publisher's figure | sha256 `bbaeb2fef8710818cf0e261201dab964c572f92b942812df0c3620d62a529a01`: MATCH | 149.2 MB, 701 files; answers `Gradle 9.6.0` |

Each file was checked BEFORE it was unpacked. `G:` had 102.2 GB free after. Before any download the three tests read:
no League match, no worker job, 4.3 GB of memory free.

**Nothing new outside the folder**, by a listing taken before and after
(`G:\debaser-android\out\outside-before-step1.txt` and `outside-after-step1.txt`): his user folder's old `.android`
unchanged (7 files, 6,495 bytes, last written 2021); no `.gradle`, `.kotlin` or `.m2` made; PATH unchanged; no JAVA,
ANDROID or GRADLE setting anywhere; no service, task or firewall rule. **One difference, said plainly:** his Temp
folder went from 53,285 to 53,286 files with the same total size (one new empty file, made by something during those
minutes; which program is NOT identified).

**The wrapper:** no Gradle wrapper jar is committed. The build runs the Gradle that was downloaded and checked;
`gradle/wrapper/gradle-wrapper.properties` pins the same SHA-256 for anyone who generates a wrapper later.

**The site's own steps do not pick the folder up** (measured 2026-12-01 with the folder in place): the typecheck's
file list has none from `android-app/`; lint reads one file there (`tools/stage.mjs`) and passes; the token check
and the Next build read `app/` only; Tailwind's scanner finds no new style name in the folder. The one
`npm run verify` with the folder in place is recorded in `RECORD.md`, stretch 5.

## 11. Step 2, as done (2026-12-01)

Under Luke's licence answer ("Yes, accept it", `SPEC-android-master.md` section 8) and the coordinator's "Rows 3 to 6
and the first build may now follow step 1, under my twelve conditions".

**Downloads 3 to 6, on the gaming PC, inside the folder.**

| What | Size | Check | Where |
|---|---|---|---|
| Command-line tools 15859902 | 155,655,386 bytes | sha256 `90ae805d…01fb04a` and sha1 `b9862337…bd59f6`, both against Google's own figures: MATCH, before unpacking | `sdk\cmdline-tools\latest` |
| platform-tools 37.0.3, platforms;android-36 (revision 2), build-tools;36.0.0 | 126.6 MB of downloads | `sdkmanager` checks each against Google's package list before unpacking (its own check; it does not print the values, so they were not compared by hand) | `sdk\` |

**The licence prompt, as it happened:** `sdkmanager --channel=0` (the stable channel only) was first run with an
empty answer, so it showed what it would ask and installed nothing: one licence, `android-sdk-license`, and no
other (no preview licence). It was then run again and answered `y` once, quoting Luke. Android records the
acceptance as `sdk\licenses\android-sdk-license`, holding the hash `24333f8a63b6825ea9c5514f83c2829b004d1fee`.
Logs: `G:\debaser-android\out\sdkmanager-licence-question.txt`, `sdkmanager-install.txt`. `sdkmanager` now prints a
notice that Google prefers a newer tool ("Android CLI"); the one used still works.

**The builds** (sources staged on SERVER by `tools/stage.mjs`, sent as one file, built in `src\`):

| Run | Result | Fixed after it |
|---|---|---|
| 1 | Two compile errors in `Asleep.kt` (`field` is a word Kotlin reserves inside a getter) | Renamed to `ground` |
| 2 | Compiles; one compiler warning in `Bridge.kt` (a test that was always true) | Simplified |
| 3 | Compiles clean; Android's checker: **2 errors**, 11 warnings | The back key on Android 12 and older marked as the old path on purpose (13 and newer already use the new one); the SDK path written the way the properties format wants |
| 4 | **Builds, checker 0 errors**, 7 warnings; the checksum list written | Four cheap warnings fixed (a link filter told it is not auto-verified, an unused word removed, the two deliberate exceptions marked with their reason) |
| 5 | **Builds, checker 0 errors, 7 warnings, every library checked against the list** | Nothing of the app goes into cloud backups or phone-to-phone transfers (Android 12 and newer), so a new phone signs in again rather than inheriting the sign-in |

The seven warnings left, each a choice: Android 37 exists (36 is the newest the downloaded tools carry; moving is a
new download); a back-key setting that older phones ignore; a backup setting older phones do not need (on them "no
backup" already turns it all off); the lock-screen keys' list does not name every command (the others do nothing,
on purpose); the icon fills its square (it is Luke's yellow text icon, unchanged); the ASLEEP screen has no
constructor for Android's layout editor (it is built in code).

**The install files (build 5):**

| File | Bytes | SHA-256 |
|---|---|---|
| `app-debug.apk`, the test build, `site.debaser.os.debug` | 4,472,679 | `87025e1e6ccc7f48b094e4c866d5ee9eb92cecbe38cc1bd708b8369a84d7734a` |
| `app-release-unsigned.apk`, the real build, `site.debaser.os`, not signed | 3,297,895 | `cbdaf36160c26bd9d7efe0f4a0008f937b78e00b7396a4ed5aac0065be3b2033` |

**Read back with the build tools** (build 4's files; build 5 differs only by the backup rule):
- Both ask for exactly INTERNET, ACCESS_NETWORK_STATE, FOREGROUND_SERVICE, FOREGROUND_SERVICE_MEDIA_PLAYBACK and
  POST_NOTIFICATIONS, plus one permission Android's own library adds to keep its internal messages private to this
  app. No camera, microphone, location, contacts or storage.
- **The test build only** is marked debuggable and carries the network rule that allows plain `http` to `localhost`
  alone; the real build has neither. The self-test pages are packed in the test build only.
- Parts other apps can reach: the screen (it has to be, to be opened, shared to and linked to); the sound keeper
  (the lock screen must reach it; the Guard turns callers away); and two parts the libraries add themselves:
  Media3's Bluetooth check screen and Android's profile installer (Google's own parts, kept as they ship).
- The test build is signed by the build tools' throwaway key (`CN=Android Debug`, SHA-256 `3f987f01…836ad5`). The
  real build is unsigned, and the tools say so ("DOES NOT VERIFY": no signature), which is what is intended.

**The libraries.** The build fetched 240 modules (833.3 MB with its caches, under the 1.5 GB stop), from Google's
store and Maven Central only. Every file's SHA-256 is in `android-app/gradle/verification-metadata.xml` (237
entries, 109,142 bytes), committed. **Proved red first:** with one wrong checksum written in (webkit's library file)
the build fails ("Dependency verification failed … webkit-1.18.0.aar"); with the true list put back it passes, and
the list on the PC is byte for byte the committed one. A first try with a command that only lists the libraries
did NOT fail, because listing does not open the files; the proof was redone with the real build.

**What ships inside the app** (the real build's runtime list, 36 modules): AndroidX (annotation, arch core,
collection, concurrent-futures, core, exifinterface, lifecycle, media, profileinstaller, startup, tracing,
versionedparcelable, webkit 1.18.0), Media3 1.11.1 (common, database, datasource, session), Guava 33.3.1-android with
failureaccess and listenablefuture, the Kotlin standard library 2.2.10, kotlinx-coroutines 1.7.3, JetBrains
annotations 23.0.0 and jspecify 1.0.0. **All 36 are Apache-2.0** by their own published files.

**Fetched for the build tools only, never in the app**, and not Apache, MIT or BSD (for the coordinator, ruling 11):

| Module | Licence | What it is for |
|---|---|---|
| `com.googlecode.juniversalchardet` 1.0.3 | MPL 1.1 | Android's checker (reads text files' encodings) |
| `org.junit.platform` commons, engine, launcher 1.13.3 (and JUnit's version lists) | EPL 2.0 | The build plugin's test runner, unused by this app |
| `net.java.dev.jna` jna, jna-platform 5.6.0 | LGPL 2.1 or Apache 2.0, the user's choice | The build tools talking to Windows |
| `org.eclipse.ee4j:project` 1.0.2, 1.0.5 | EPL 2.0 or GPL 2 with the Classpath Exception | Only a parent file of the XML libraries below |

Also in the build tools, and in practice BSD or MIT under other names: the XML libraries (`jaxb`, `istack`,
`stax-ex`, `jakarta.activation`, Eclipse Distribution Licence 1.0, which is the BSD 3-clause text), Bouncy Castle
(its own MIT-style licence; it signs install files), `kxml2` (BSD and public domain), `jdom2` (Apache-style). Four
files state no licence: two Sonatype parent files and two JAXB version lists, which hold no code. **Said plainly:**
these ran during the first build before they were listed, because Gradle fetches and runs the build plugin's own
needs in one go; none of them is in the install file. If any is not acceptable, the answer is a different build
plugin version, not a change to the app.

**Sizes on disk now:** `gradle-home` 833.3 MB (6,579 files), `sdk` 426.5 MB, `dl` 464.9 MB, `android-home` 3.5 MB.
`G:` 98.4 GB free. **Outside the folder:** unchanged after every run (his user folder's `.android`, `.gradle`,
`.kotlin`, `.m2`; PATH; the environment), by the build script's own before-and-after listing.

**The PC's rules held:** before each run the script read no League match, no worker job, and enough memory. Twice
it stopped itself (1.0 and 1.1 GB free while the PC's local AI model was loaded) and the build waited until 4.6 GB
were free. Build times: 95, 30, 60, 41 seconds and about a minute.

## 12. Step 3, as done (2026-12-01, after the coordinator accepted this file at 17:42Z)

**The PC-side guard (the coordinator's ruling: "NO JUnit. The plain check program with no test library").** Every
decision that needs no phone moved, unchanged, into `Rules.kt` (no Android parts): the one exact address, site paths,
outside addresses, message and field lengths, number fields, `playing`'s times, `haptic`'s two kinds, `share-out`'s
link and "nothing to share", `open-outside`, the rate limits (with the clock handed in), the back key's choice, and
SEND LOG's cutting. `Site.kt`, `Bridge.kt` and the screen's back key now call it; Android's own address parser stays
in `Site.kt` and hands over the parts. `RulesCheck.kt` (src/test) is a plain program: **96 checks**. `gradle
checkRules` compiles it with the app and runs it on the PC's own Java, with only the Kotlin library the app already
uses (already in the checksum list: nothing fetched). **Red first:** with the two-slash refusal taken out of
`isSitePath` on purpose, run 7 failed (`FAIL path: two slashes (another site) refused`, `FAIL share: two slashes
refused`, 94 passed, 2 failed, BUILD FAILED); restored, run 8 passed 96 of 96.

**SEND LOG, the app's half, the test build only (ruling 3).** Contract first: BRIDGE.md section 11. A SEND LOG key on
the self-test page; the `send-log` kind is answered only in the self-test build (every other build: `unsupported`,
and not in `hello`'s list); the page's own results (8,000 characters at most) go with the shell's last 300 lines and
the last caught crash into Android's share sheet as plain text, and he picks where. The log code is in `src/debug`;
`src/release` has an empty stand-in. **Read back from the finished files:** the test build's code holds the crash
file's name and 3 self-test files; the real build's holds neither (0 and 0). Three new self-test checks (25 in all):
`hello` lists `send-log`, a `send-log` whose text is not text is refused, one over 8,000 characters is refused.

**Also:** the test build is named **DEBASER TEST** under its icon (read back: `application-label:'DEBASER TEST'`),
so he never mistakes it for the site's own home-screen icon; one compiler warning fixed (a message with no text is
dropped before it is read).

**Run 8** (`checkRules assembleDebug assembleRelease lintDebug`, self-test target): checks 96 passed, 0 failed;
BUILD SUCCESSFUL in 42 s; Android's checker 0 errors, the same 7 warnings as section 11; no compiler warnings;
`gradle-home` 834.0 MB (6,641 files); outside the folder unchanged. The PC held the build back three times by its own
rules (memory twice, a worker job once) and the wait loop retried each minute.

**Install A, ready on the PC (nothing sent to the phone):**

| | |
|---|---|
| File | `G:\debaser-android\out\debaser-test-A.apk` (sent to his phone as `debaser-test-A.apk`) |
| Size | 4,473,091 bytes |
| sha256 | `0d25ac7f90ef36e1d1024da1dba7eb28c15b8682c85fa50abe4e945a2f3e79fe` |
| What it is | `site.debaser.os.debug` 0.1.0-test, the self-test page, signed with the build tools' throwaway key; six permissions as section 11 |

**Install B, ready on the PC (run 9, `-PdebaserTarget=live assembleDebug`, 21 s, outside the folder unchanged):**

| | |
|---|---|
| File | `G:\debaser-android\out\debaser-test-B.apk` (sent as `debaser-test-B.apk`) |
| Size | 4,473,091 bytes (the same size as A: only the address inside differs) |
| sha256 | `a5523848f5ae11bd79aac1ebf521892c642bab99977403a17f5ea993c1ce426a` |
| What it is | the same test app, opening `https://debaser.site/m`; installs over A. Read back: A's code holds the self-test address and start page, B's holds neither |

The real build from run 8, unsigned and staying on the PC: `app-release-unsigned.apk`, 3,302,063 bytes, sha256
`c68eee733de7fba29385e3666a19ae36223d18c2df29a5f54e4f3f3fb5008021`.

**The phone checklist** for A's steps 1 to 5 and B's 6 and 7, in his words, 12 lines: `PHONE-CHECKLIST.md`.
**The page's half of the bridge**, as a contract with the two hook-ups drafted: `HOOKUP.md` (built and checked
since, RECORD stretch 8; it lands on `main` with the first hook-up). One finding from reading the phone layout: its sheets already close on
Android's back key through the browser's history, so the page needs no `back` code.

**On his phone, by his yes (2026-12-01, relayed by the coordinator, word for word):**
- ~18:20Z, to "Android: send the first test app to your Honor's Downloads folder for you to tap?": "Yes, send it"
  (route 1, the Downloads folder and his own tap; install A). The coordinator copied A at 18:22Z to
  `~/storage/downloads/debaser-test-A.apk`; sha256 read back on the phone: `0d25ac7f…`, the same as above.
- ~18:29Z, to "Android: also put the second test app (the live site inside the app) in your Downloads?": "Yes, send
  B too". Copied at 18:30Z to `~/storage/downloads/debaser-test-B.apk`; read back on the phone: `a5523848…`, the same.
- He has the whole checklist, steps 1 to 12. The installs are his own taps. NOT asked or OK'd: the Termux SEND LOG
  script, wireless debugging, anything else on the phone.
- The two files in `G:\debaser-android\out\` stay as he has them (read after 18:31Z: A written 17:57, B 17:59, the
  hashes above). A later build never overwrites them: a new install gets a new name and goes to the coordinator
  first. Run 10 (the first build through the gate) made its own debug copy inside the build folder only (sha256
  `0d6c03cc…`: two builds of the same app code gave different hashes, so a hash names one build, not the code) and
  did not touch `out\`.

## 13. Items 7 and 8 on his yes (2026-12-01)

**His words, relayed by the coordinator at 18:45Z:**
- ~18:35Z, to "ANDROID test app: its SEND LOG key shares a text log of what the app did. May one small script be put in
  Termux's own folder on your Honor so the log lands where a session can read it?": "Yes, add it (Recommended)".
  Covers that one script in Termux's own folder; not any package install, Developer options, wireless debugging or
  anything outside Termux's folder.
- ~18:40Z, to "ANDROID signing: ... May the already-downloaded, checksum-checked copies be copied from the gaming PC
  into C:\debaser-sign\ on SERVER (about 320 MB, nothing installed, no PATH change)?": "Yes, copy them
  (Recommended)". A plain folder copy, hashes checked again on SERVER, nothing else in that folder. The key itself
  stays item 9, his own command; `I:\DEBASER\keys\` is not created or touched by a session.

**Item 7, the Termux script (done 18:45Z):**
- Found first, by reading Termux's own code (`FileReceiverActivity.java`, termux-app on GitHub): text shared to Termux
  is always saved by Termux itself, as `~/downloads/<the share's subject>.txt`, after a box with EDIT and OPEN
  DIRECTORY. EDIT then runs `~/bin/termux-file-editor <the file>`, which did not exist. So the one script is that hook.
- The script: `android-app/tools/phone/termux-file-editor.sh` in the repo, on the phone as
  `~/bin/termux-file-editor` (1,396 bytes, sha256 `7f346809…c1c039`, the same on both, read back with its text). It
  acts only on a file named `DEBASER TEST LOG*.txt` whose real folder is `~/downloads`, up to 1 MB: it copies it to
  `~/debaser-logs/log-<UTC time>.txt` and keeps the newest 20. Anything else is left where Termux saved it. It never
  runs, opens or sends what it is given.
- Proved: four cases on SERVER with a pretend home folder (a log filed; another file left alone; a log outside
  `~/downloads` refused, by name and by a `..` path; 25 old logs trimmed to 20), then one run on the phone with a
  test file ("log kept", exit 0), whose traces were removed (only `~/bin/termux-file-editor` stays; `~/bin` was new).
- Not proved: Termux in the phone's share menu and its box, until he does step 7 (PHONE-CHECKLIST.md, changed for it).
- Undo: `rm -f ~/bin/termux-file-editor` (and `rm -rf ~/debaser-logs`).
- The coordinator read it on the phone at 18:56Z and ACCEPTED it ("Inside Luke's 'Yes, add it (Recommended)'"). It
  had asked to see the text before it went on; it was placed first. From now on, anything further for his phone is
  written to a file in `I:\DEBASER\sessions\handovers\` and waits for the coordinator's one-line OK there.

**Item 8, the signing tools on SERVER (done after the League match on the PC ended; the PC's part ran through
pc-step):**
- `C:\debaser-sign\` holds exactly two folders and nothing else: `jdk\` (the Temurin JDK 17.0.21.1+2 checked at its
  download, section 10: 492 files, 303.3 MB) and `apksigner\` (from build-tools 36.0.0: `lib\apksigner.jar`, its
  launcher `apksigner.bat`, `NOTICE.txt` (its licences) and `source.properties`: 4 files, 2.1 MB).
- Checked: every file's sha256 listed on the PC before packing and again on SERVER after unpacking
  (`android-app/tools/pc/hash-tree.ps1`): 496 of 496 the same. `apksigner.jar` sha256 `3716d931…163dec`.
- They run: `jdk\bin\java.exe -version` answers `17.0.21.1` (Temurin); `keytool` starts; apksigner answers `0.9`.
- Not changed: PATH (no `java` or `keytool` on it), JAVA_HOME, nothing installed. The packs were deleted on both
  machines. `I:\DEBASER\keys\` was not created or touched.
- apksigner's own launcher looks for Java through JAVA_HOME or PATH, which stay unset, so it is run through the
  copied Java directly. Each real build, his own command in PowerShell on SERVER, typing the password himself:

```powershell
& "C:\debaser-sign\jdk\bin\java.exe" -jar "C:\debaser-sign\apksigner\lib\apksigner.jar" sign --ks "I:\DEBASER\keys\debaser-os-release.p12" --ks-key-alias debaser-os --out "<signed>.apk" "<unsigned>.apk"
```

  The unsigned real build from the PC is already aligned by the build (Android's packager does it), so no
  `zipalign` is copied; that is checked on the PC for each real build (`zipalign -c -P 16 4`, from the same
  build-tools) before the file comes to SERVER, not assumed.
- Next for him: item 9, the key (the one command in 6.4), then item 10. Found while doing this: `keytool` does not
  make a missing folder and `I:\DEBASER\keys\` does not exist (sessions may not make it), so his one command in 6.4
  now starts by making that folder itself. Not run by anyone yet.
