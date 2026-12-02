# android-app: the DEBASER Android shell (R1201-21)

**State, 2026-12-01: written, NEVER COMPILED, never run.** The Android build tools cannot be fetched until Luke has
answered Google's licence question (`docs/android/STAGE-1.md`, section 7), so every line here is from the
publishers' documentation, not from a build. The first build will find mistakes; that is expected and is step 2 of
the stage plan.

The plan, the downloads, the proofs and what waits on Luke: `docs/android/STAGE-1.md`. The whole design:
`SPEC-android-master.md` and `docs/android/`. This folder is the ANDROID APP card's alone; the phone layout's own
files (`app/m/**`, `android/`) belong to another session.

## What it is

A small Android program (the **shell**) whose one screen is Android's own web view showing the real site at `/m`.
The site stays the product; the shell adds only what a browser tab cannot do on a phone:

| Part | File | What it does |
|---|---|---|
| The screen | `MainActivity.kt` | Shows the site and nothing else: any other address opens in the phone's browser. The back key asks the page first (it may have a sheet to close), then goes back a page, then leaves. Share-in and `debaser.site` links are handed to the page. |
| The bridge | `Bridge.kt` | The short list of messages the page and the shell may exchange (`docs/android/BRIDGE.md`). Only the top page at the one exact address may speak; every field is checked; nothing on it can read a file, carry the sign-in, or load an address into the signed-in view. |
| The sound keeper | `SoundKeeper.kt` | Mirrors what the page says is playing onto the lock screen and headset keys and keeps the app alive while it plays. The sound itself stays in the page. |
| ASLEEP | `Asleep.kt` | Words and one key instead of a browser error when the house is off or the phone is offline. Its colours come from the site's themes by role; the shell has none of its own. |
| What "the site" means | `Site.kt` | The one place that decides whether an address is the site, a site path, or something for outside. |

Eleven bridge kinds are in the contract for stage 1. This build answers `hello`, `playing`, `share-out`,
`open-outside` and `haptic`, and sends `key`, `shared-in`, `link`, `state` and `back`. `badge` is answered
`unsupported` for now.

## Not built yet (each is a known gap, not an oversight)

- **Google's account sheet works only after Luke's Google Cloud entry** (docs/android/SIGN-IN.md); until then the page
  says to sign in with email and password.
- **The page's half of the bridge** (`app/lib/shell/`, on the site since 2026-12-02) is used by sign-in, sign-out
  (`google-forget`) and the music bar (lock screen and headset keys; proved against a pretend app, not yet on a
  phone). The phone layout's hook-ups come next (docs/android/HOOKUP.md). Until they land, share-in is received and
  kept but shown by nothing.
- Camera and microphone (no permission is asked for). Choosing a file to upload, full-screen video (back puts it back)
  and downloads (https to the phone's own downloads; a file the page made itself is refused with a message) are built,
  2026-12-02, with the web view's and Android's own parts only; not yet tried on a phone.
- The picture on the lock screen (`art`), the number on the icon (`badge`), telling the shell which theme the person
  wears (ASLEEP wears the site's fallback theme).
- The lock-screen notification uses the media library's own stock small icon. A real one is Luke's to draw.

## Three places the test build can point (`-PdebaserTarget=`)

| Value | The test build opens | Used for |
|---|---|---|
| `local` (default) | `http://localhost:3000/m`: a local copy of the site with mock data, reached through the ssh connection | The proofs that need the site |
| `selftest` | A test page packed inside the test build (`app/src/debug/assets/selftest/`) | The proofs that need no site: the bridge's refusals, the back key, the sound keeper. Each line goes to the phone's log as `SELFTEST <name> PASS` or `FAIL` |
| `live` | `https://debaser.site/m` | ONE look at the real site. No sign-in, nothing typed. It counts as a live look |

The **test build** has an id ending in `.debug` and is signed by the build tools' own throwaway test key; it is a
different app from the real one. The **real build** has Luke's permanent id `site.debaser.os` (his choice,
2026-12-01) and always opens `https://debaser.site/m`. It comes out **unsigned** (`app-release-unsigned.apk`): his key
lives on SERVER (`I:\DEBASER\keys\`, his choice) and never goes to the build machine, so he signs each real build there
himself (`docs/android/STAGE-1.md` 6.4).

There is no pretend phone (his choice, 2026-12-01: "Use my phone over Wi-Fi"): the sessions prove what can be proved
on the PC (the build, Android's checker `lintDebug`, the finished file read back), and the test build is then tried on
his phone, installed by his own tap. The self-test page has a "play a quiet tone" key for the screen-off music test,
and a SEND LOG key that opens Android's share menu with the test build's log (BRIDGE.md section 11; the log code is
in `src/debug/kotlin`, and `src/release/kotlin` has an empty stand-in, so the real build holds none of it). The test
build is named DEBASER TEST under its icon.

**The PC-side guard:** every decision the shell makes that needs no phone (refused addresses, field lengths, the
rate limits, the back key's choice, SEND LOG's cutting) is in `src/main/kotlin/debaser/shell/Rules.kt`, with no
Android parts. `gradle checkRules` runs `src/test/kotlin/debaser/shell/RulesCheck.kt`, a plain program with no test
library (the coordinator's ruling, 2026-12-01), on the PC's own Java: one PASS or FAIL line per check, and any FAIL
fails the step. Put `checkRules` first in every build's task list.

## How it is built (on the gaming PC, in `G:\debaser-android\`)

1. On SERVER, gather the files: `node android-app/tools/stage.mjs <a folder outside the repo>`. That copies this
   folder as git knows it, makes `themes.json` from `app/lib/ui/themes.ts` and copies Luke's icon from `public/`.
2. Send that folder to `G:\debaser-android\src` on the PC.
3. On the PC, with the folder's own tools only (`. G:\debaser-android\env.ps1` sets them for that one window and
   changes nothing on the PC): `gradle --no-daemon -PdebaserTarget=selftest assembleDebug assembleRelease lintDebug`
   in `G:\debaser-android\src`. The test build lands in `app\build\outputs\apk\debug\`, the unsigned real one in
   `app\build\outputs\apk\release\`.

All of that in one command from SERVER: `sh android-app/tools/pc/send-build.sh <run> selftest "checkRules
assembleDebug assembleRelease lintDebug"`. Since 2026-12-01 18:11Z that runs through the coordinator's shared gate
on the PC, `node G:\debaser-worker\pc-step.cjs ANDROID --kind gradle -- <the build>` (not this card's file; never
edit it): it waits for a free slot and enough memory, never starts during a League match, and exits with the build's
own code (2 = the gate refused, 130 = stopped). `node G:\debaser-worker\pc-step.cjs --who` shows who holds and waits.
Also in `tools/pc/`: `build.ps1` (runs on the PC; under the gate, `-UnderPcStep`, it keeps its own League and memory
tests as a second check, exit 20 or 22, and skips its slots test, which would see the gate's own slot; lists anything
changed outside the folder),
`readback.ps1` (what the finished files ask for, which key signed them, every library's licence), `redfirst.ps1`
(proves the checksum list is enforced: one wrong checksum must fail the build), and `fetch-step1.ps1`,
`fetch-step2.ps1` (the downloads as they were done, each checked before unpacking).

No Gradle wrapper jar is committed (it is a binary nobody can read): the build uses the Gradle that was downloaded
and checked against its publisher's checksum, and `gradle/wrapper/gradle-wrapper.properties` pins that same
checksum for anyone who makes a wrapper later. Libraries come only from Google's and Maven Central's stores
(`settings.gradle.kts`); the list of their checksums (`gradle/verification-metadata.xml`) is written at the first
build and committed.

**The Google account sheet** (docs/android/SIGN-IN.md, BRIDGE.md section 12) is built only with
`-PdebaserGoogle=on` (pass it in the tasks string), which adds Google's sign-in library; without it the stand-in in
`src/nogoogle/kotlin` is built and `hello` does not offer the sheet. The first build with it needs Luke's yes to that
download and `--meta` (so the new libraries' checksums are written into the list). The site's public Google WEB
client id is compiled in (`googleWebClient`); it is not a secret.

**The first frame** (before the app's code runs) is `@color/ground`, which `tools/stage.mjs` writes from the site's
default theme; a build not staged by it stops with a missing colour.

**Signing the real app** is Luke's alone, on SERVER, with his own key (STAGE-1.md 6.4): copy the unsigned file from
the PC, then he runs `powershell -ExecutionPolicy Bypass -File android-app\tools\server\sign-real.ps1 -Unsigned <file>
-Out <new file>`. apksigner asks him for the password itself; the script refuses to overwrite, and prints only public
things (the certificate's fingerprints for the Google Cloud entry, the file's size and sha256).

## Never in this folder

Build output, a key or keystore, `local.properties`, a password, anything from `.env*` (`.gitignore` here). The app
package holds no secret: the only addresses compiled in are the public ones above.
