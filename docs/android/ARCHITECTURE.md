# DEBASER on Android: architecture notes (R1201-21)

Kept by the ANDROID APP session. Started 2026-12-01. The report Luke reads is `SPEC-android-master.md`; this file holds
the reasoning and the sources behind its architecture sections. Nothing here is built. Nothing here is approved.

How to read the evidence marks:
- **[code]** = I opened the file myself; the path and line are given.
- **[R1]**, **[R2]** = read by one of this session's two research readers on 2026-12-01 from the page named (their full
  notes: `I:\DEBASER\sessions\scouts\android-master\R1-android-shell-system.md` and `R2-media-reader-sync-remote.md`).
  A reader's report is evidence, not proof.
- **[search]** = I re-checked it myself by a web search on 2026-12-01 (a summary of the pages, not the pages in full).
- **UNVERIFIED** = nobody read a source for it; it has to be tried or looked up before anything rests on it.

Words used once and explained here:
- **Shell**: the small Android program a person installs. It decides what is native (drawn and run by Android itself)
  and what is the site shown inside it.
- **WebView**: Android's built-in browser engine, shown inside an app with no address bar. It is Chromium, updated by
  the phone, but it has its own storage: it does not know who is signed in to Chrome.
- **TWA** (Trusted Web Activity): an app that is only a doorway into Chrome itself, full screen. It is Chrome, so it
  shares Chrome's sign-in, and the app around it can add almost nothing.
- **Bridge**: the narrow, listed set of messages the site's page and the native shell may send each other.
- **Foreground service**: the only way Android lets an app keep working with the screen off; it always shows a
  notification (for music: the player with its buttons).

## 1. The shells compared

| Shell | How much of the site runs unchanged | What Android abilities it can reach | Music with the screen off | Google sign-in | Work | Verdict |
|---|---|---|---|---|---|---|
| A. TWA made with Bubblewrap (the 2026-11-30 answer) | All of it: it is Chrome | Almost none. "The host app can't directly access web content, cookies, or localStorage"; each screen is all web or all native [R1: developer.chrome.com/docs/android/trusted-web-activity] | Only what Chrome gives a page | Works, shared with Chrome | Least | Good doorway, hard ceiling |
| B. Kotlin shell: a WebView on the real `https://debaser.site` showing `/m`, plus native parts behind a bridge | All of it | All of it | Yes, through a native media service | Not inside the WebView (section 3) | Medium | **Recommended** (as the base of D) |
| C. Capacitor (a ready-made WebView shell with plugins) | All of it if it loads the live site, but its own manual says loading a live address is "not intended for use in production" [R1: capacitorjs.com/docs/config]; bundling the site instead does not fit a server-rendered Next.js site | Most, through plugins | Through a plugin: the same native work as B | Same as B | Medium, plus an npm layer to keep in step | Adds a layer, removes no work |
| D. Hybrid: B, with native screens added area by area where native wins (player, reader, in-app browser, remote pad), each one optional | All of it, then less as areas go native | All of it | Best | Native | Medium to high, in steps | **Recommended direction** |
| E. Everything native (Kotlin + Compose), no WebView | None: every module rewritten, including the lore editor, REMOTE's viewer, BEATBOX, ANIMATE | All of it | Best | Native | Very high, and for ever: two apps to keep the same | Not recommended |
| F. React Native / Expo | Little: the screens are rewritten in a third dialect | Most | Through a library | Native | Very high | Not recommended |
| G. A shell around Firefox's engine (GeckoView) | Most | All | As B | As B | High; a large engine inside the app (size UNVERIFIED) | Only as a possible engine for the in-app browser, later |

Why B/D wins here:
1. **The site stays the real site.** A WebView that loads `https://debaser.site` is on the real address, so Twitch's
   `parent=` rule and YouTube's "error 153" (no referrer) are satisfied with no change [R1: dev.twitch.tv/docs/embed;
   R2: developers.google.com/youtube/iframe_api_reference]. A shell that bundles a copy of the site has a made-up
   address (`https://localhost`) and meets both problems.
2. **Site work still ships by the site's own deploy.** Everything inside the WebView changes when `main` is rebuilt,
   with no new install file. The install file only changes when a native part changes.
3. **The phone layout at `/m` is kept, not thrown away.** It is what the WebView shows.
4. **Native parts are added one at a time**, each behind a check (`is the bridge here?`), so the same page works in a
   phone browser, in a TWA and in the shell.
5. **A TWA cannot hold any of the ambitious parts**: no media service of its own, no in-app browser that changes pages,
   no offline files, no widget or tile, no nearby discovery, no share-in beyond what Chrome's own installed-web-app
   machinery gives (whether a Bubblewrap TWA gets a share-sheet entry: UNVERIFIED [R1]).

What B/D costs, plainly:
- A second, small codebase in Kotlin (the language Android apps are written in) that sessions must keep building.
- Sign-in has to be solved once (section 3). A TWA gets it for free.
- Downloads on a build machine and a signing key (sections 8, 9). A TWA needs them too.
- The page and the shell must agree on the bridge; a mistake there is a security matter (section 2).

## 2. The bridge

- The mechanism: `WebViewCompat.addWebMessageListener` (Jetpack Webkit; current 1.18.0). It takes a list of allowed
  origins (scheme + host + port), works both ways, and tells the shell which origin sent each message. It must be
  registered before the page loads. The older `addJavascriptInterface` reaches every frame, including every embedded
  player and any third-party page, with no origin check: never used [R1: developer.android.com/develop/ui/views/layout/webapps/native-api-access-jsbridge].
- Allowed origin: exactly `https://debaser.site`. Not `*`, not `api.debaser.site`.
- The warning that matters most for this site [R1, same page]: the origin rule does not protect against script that
  got into the site's own pages. DEBASER shows people's own writing (posts, lore, letters, profiles). So the bridge
  carries only **narrow, listed actions** (tell the shell what is playing; ask it to open the share sheet; ask it to
  keep a file) and **never** anything powerful (read a token, write an arbitrary file, open an arbitrary address in the
  signed-in view). Every message is checked for shape and size on the native side; unknown kinds are refused.
- Shape: one JSON object per message, `{ v: 1, kind: "<word>", id: "<for the reply>", data: { ... } }`. The page finds
  the bridge by a feature check and does nothing different when it is absent.
- The signed-in WebView never navigates to another site: an outside link opens in the in-app browser view (section 6)
  or the phone's own browser.
- The bridge contract is written as a document before any code (`docs/android/BRIDGE.md`, to come): it is the one
  thing both codebases must agree on.

## 3. Sign-in

What is true today:
- The site keeps the session in the browser's own storage under `sb-<host>-auth-token` [code: `app/lib/supabase/client.ts`
  :24-45], and signs in with Google by sending the browser to Google and back to `/account` or `/media` [code:
  `app/lib/auth/supabase-auth.ts` :191, :219, :243]. Email and password sign-in exists too [code: same file :144].
- A WebView's storage is its own: "the system browser does not share its data with a WebView in your app" [R1:
  developer.android.com/develop/ui/views/layout/webapps/webview]. So being signed in to the site in Chrome does not sign
  the app in.
- Google refuses its sign-in page inside an embedded WebView (error `disallowed_useragent`) [search: Google's own
  developer blog, "Upcoming security changes to Google's OAuth 2.0 authorization endpoint in embedded webviews"; R1:
  developers.google.com/identity/protocols/oauth2/policies].

The ways through, each a choice for Luke because each touches a setting that is his:

| Way | What a person sees | What it needs | Risk |
|---|---|---|---|
| S1. Android's own account chooser (Credential Manager), which hands the page a Google proof of identity; the page then signs in with it (`signInWithIdToken`) | A sheet from the bottom listing the phone's Google accounts; one tap; no browser | In Google Cloud: an "Android" entry for the app (its package name and the fingerprint of the signing key) beside the existing "Web" one. Corrected 2026-12-01 after reading Supabase's guide through Context7 ("The Web client ID is the one used in your Android app"): the proof is made out to the web id the sign-in server already knows, so its settings most likely need no change; if it refuses, one id is added to its comma-separated Google list. The steps: `docs/android/SIGN-IN.md` [R1: supabase.com/docs/guides/auth/social-login/auth-google] | A change to the Google sign-in settings (his). The signing key must then never change. Needs Google Play services on the phone (the Honor's international models have them [R1, search]; his own phone UNVERIFIED) |
| S2. Open Google's page in a Chrome tab over the app (a Custom Tab) and come back by a link the app owns | A Chrome sheet slides up, he picks the account, it closes | The site's sign-in for the app switched to the code-exchange flow (PKCE); `https://debaser.site/...` return address already allowed; the app registered as the opener of that link (a small file on the site, `/.well-known/assetlinks.json`: the other session's file) | Whether today's flow (the session returns after a `#`) survives the hop into the app: UNVERIFIED [R1]; so this needs the flow changed for the app |
| S3. "Approve this phone" from a device already signed in: the app shows a short code, he types or scans it on the desktop site, the app is in | A four-digit code on both screens and an APPROVE key | A new server route that uses the server-only key to mint a one-time sign-in for the same account, and somewhere to keep the pending code for two minutes (a table: a database change) | The route can sign anyone in as themselves from another device, so it must be written carefully; end to end on the self-hosted sign-in server: UNVERIFIED [R1] |
| S4. Email and password in the WebView | The site's own form | Nothing | Only for accounts that have a password (the test accounts do); not Google accounts |

Recommended: **S1**, with S4 working from the first day for testing, and S3 kept as the route that also serves a TV or
a second phone later (it is the same "pair a device" step as section 7). The YouTube connection (a separate grant of
permission, [code: `supabase-auth.ts` :191]) is not covered by S1; in the app it would open in a Chrome tab (S2's
mechanism). UNVERIFIED until tried.

## 4. Music and video with the screen off

What is true today:
- The music bar is one HTML audio element [code: `app/components/MusicPlayerProvider.tsx` :463] and it already tells the
  browser what is playing and answers play / pause / next / previous through the Media Session API [code: same file
  :1005-1031]. In Chrome (and so in a TWA) that is what puts the track on the lock screen.
- A WebView does not hand that to Android by itself (UNVERIFIED in detail; it is why every WebView music app has a
  native service). The supported way: a foreground media service (Media3 `MediaSessionService`, current 1.11.1) with
  the permissions `FOREGROUND_SERVICE` and `FOREGROUND_SERVICE_MEDIA_PLAYBACK`. It gives the lock screen, the
  notification, Bluetooth and headset buttons; `MediaLibraryService` adds Android Auto [R1:
  developer.android.com/media/media3/session/background-playback].
- Several site features listen to the sound itself (the visualisers: `app/components/SoundGraph.tsx`,
  `RoomVisualiser.tsx`, `app/lib/audio/shared-audio.ts` [code: found by search for `AudioContext(`]).

Two levels, in order:
1. **Mirror** (first). The page keeps playing through its own audio element, exactly as now. Over the bridge it tells
   the shell the same things it already tells the Media Session API (title, artist, picture, playing or paused,
   position). The shell runs the foreground service, shows the notification and lock-screen player, keeps the WebView
   alive, and sends button presses back. Small, and nothing on the site changes its behaviour. What is not known:
   whether the Honor's battery manager lets a WebView keep playing for hours; reports say the app must be set to
   "Unrestricted" and "manual launch" [R1: search summaries of Honor support and user reports]. This is the screen-off
   test Luke has open since 2026-11-30 ("Can't try right now"), now for the shell.
2. **Native playback** (only where the mirror fails or for files kept on the phone). The shell's own player (ExoPlayer)
   plays the address the page gives it; the page's element stays silent. Cost: the visualisers have no sound to read,
   and there are two players to keep in step.

Embedded players are different. YouTube's rules for anyone embedding its player: no player that plays while not on
screen, no audio-only, no blocking or replacing adverts, nothing drawn over the player, at least 200 x 200 [R2:
developers.google.com/youtube/terms/developer-policies III.I.5-9 and /required-minimum-functionality]. Twitch: `parent`
required, at least 400 x 300 [R2: dev.twitch.tv/docs/embed/everything]. So: a YouTube or Twitch player stops when the
screen locks, and the app does not try to prevent it. Picture-in-picture (the small floating video) is the whole
screen shrinking, not the player lifted out [R1: developer.android.com/develop/ui/views/picture-in-picture]: allowed
for a player that is visibly playing; whether YouTube's rules accept it for an embed is a grey area, UNVERIFIED [R2].
The site's own sources (redirected audio files, Archive video files, LUKE'S SERVER) have no such rule and are where
background play, picture-in-picture and keeping a copy are built.

## 5. Distribution without a store

- Google's developer verification [R1: developer.android.com/developer-verification/guides; search]: enforced since
  2026-09-30 in Brazil, Indonesia, Singapore and Thailand, everywhere in 2027. Three paths: full verification (identity
  papers); a **limited distribution** account for hobbyists (no identity papers, no fee, a capped number of devices);
  or no registration, where each person installing goes through an "advanced flow" (a one-time set of warnings, with
  developer mode turned on).
  The cap: Google's page as found by my search says **20 devices**; R1's read of the guide said 50. Treated as 20
  until the page is read in full with Luke.
- Installing over a cable from a computer (`adb`) stays possible for developers [R1: android-developers.googleblog.com,
  2026-03].
- Play Protect shows a warning on a first install from a file (wording UNVERIFIED).
- Updates: the app can check `https://debaser.site` for a newer install file and offer it; the person confirms each
  one (Android asks). Quiet updates with no prompt: UNVERIFIED and not planned.
- The install file is not secret, but nothing secret goes inside it: no key, no token, no address that is not public.

## 6. The in-app browser (BROWSER on a phone)

The desktop BROWSER's own-eye abilities need the desktop extension, and a phone browser cannot load it
(`.claude/rules/browser.md`). In a shell the same jobs are done natively, with no extension:
- A **second** WebView, with its own storage profile (`androidx.webkit` `Profile`, since 1.9.0), so a page seen there
  can never read the site's session [R1: developer.android.com/reference/androidx/webkit/Profile]. The bridge of
  section 2 is never attached to it.
- Lenses run as scripts placed before the page's own (`addDocumentStartJavaScript`) plus style sheets; the page's text
  is read with `evaluateJavascript`; requests can be answered by the shell (`shouldInterceptRequest`) [R1].
- A reading view: Mozilla's Readability (Apache-2.0) run in the page [R1: github.com/mozilla/readability].
- What it cannot do: load the Chromium extension as it is (no extension API in a WebView); hear a tab's sound the way
  the desktop HEAR does (UNVERIFIED whether any allowed route exists); be a full browser with tabs and an address bar
  without building those.
- Firefox's engine (GeckoView) can load extensions, but only bundled ones, its documented example is the older
  extension format, and many phone extension APIs are missing [R1: firefox-source-docs.mozilla.org, bugzilla]. Not a
  base to plan on; MPL licence would also be a question for Luke.
- Blocking adverts on a provider's page is the person's own choice on their own device; an app that ships it for an
  embedded player breaks that player's rules (section 4). The in-app browser may offer the person's own lenses on
  pages they visit; it does not ship a list that strips a provider's adverts. That line is Luke's to move, not mine.

## 7. Devices that know about each other

What exists [code]: one account's open tabs already share a private live line, the realtime channel `account:<own id>`,
allowed by two rules on `realtime.messages` (`supabase/migrations/20261127100000_own_device_line.sql`), with the words
hello, pair, mute-device, ask-place, place (`SPEC-room-devices.md`; `app/lib/watch/own-devices.ts`). Today it is used
only inside a room.

What it can carry with no database change (words on the same line; a design, not built):
- `now`: "this device is playing / reading / watching this, at this place" (kind, a reference, a position, a time).
- `take`: "carry on here": the asking device opens the same thing at the same place; the other one stops after the
  asker says it has started (so nothing plays twice, nothing stops early).
- `cmd`: "do this over there": play, pause, seek, next, volume, open; with the target device's id and a number so a
  repeat is ignored.
- `ack`.
The model is the one players like Spotify Connect and Jellyfin's "play on" use: one device holds the player, the
others are remotes, the player is the authority on what is happening [R2: sections F1, B4; partly UNVERIFIED there].

What that cannot do without more:
- A message on a live line is heard only by devices that are listening. A phone asleep in a pocket hears nothing. To
  "continue where I left off" tomorrow, the place has to be **kept** somewhere the account can read: where the site
  already keeps it (reading place, watch history: see the inventory), or a new small table (a database change, his).
- A list of "my devices" with names, a way to sign one out, and "this phone may control, that one may only watch"
  needs a devices table (a database change, his) [R2: F7].
- Finding a machine on the same Wi-Fi with no internet needs native code (a web page cannot search the local network)
  [R2: F5].

REMOTE (seeing and driving a PC) from a phone: the site's REMOTE already has its own engine and three routes
(`.claude/rules/browser.md`, `docs/STATE.md`), and card R1201-16 is making a headless form of it for sessions. The
phone's part is the viewer inside the WebView (already the site's) plus a native touch layer later (one finger moves
the pointer, tap clicks, two fingers scroll, a keyboard key) [R2: F6]. To be read against the inventory before
anything is promised.

## 8. What a build needs (nothing downloaded; each is Luke's yes)

Looked at on 2026-12-01, read-only: SERVER has no Java, no Android tools, no Gradle. The gaming PC has
`java 17.0.2` (Oracle) but no `javac`/`keytool` on its path and no Android tools; whether that Java is the full kit
is UNVERIFIED. (Read again later the same day for `STAGE-1.md` section 2: `javac` does answer there, `keytool` does
not; the PC's virtualisation is on, but the Windows feature the emulator needs is off. The plan uses its own Java.)

Sizes below were read on 2026-12-01 from each publisher's own listing (the file's byte count divided by 1,048,576);
nothing was downloaded. Google's and Adoptium's lists move: the exact file names are re-read on the day of his yes.

| Download | From | Size | Why |
|---|---|---|---|
| Eclipse Temurin JDK 17.0.21.1+2, `OpenJDK17U-jdk_x64_windows_hotspot_17.0.21.1_2.zip` (the Java kit that compiles) | adoptium.net | 182.3 MB (the installer form: 160.9 MB; JDK 21: 195.9 MB) | The Android build needs JDK 17 at least [R1: developer.android.com/build/releases/gradle-plugin] |
| Android command-line tools for Windows, `commandlinetools-win-15859902_latest.zip` | developer.android.com/studio | 148.4 MB (155,655,386 bytes; R1's "155.7 MB" is the same file counted in decimal). Google's package list also names a newer `commandlinetools-win-16111833_latest.zip`, 147.8 MB | Fetches the rest, builds, signs. Android Studio (1.5 GB) is not needed |
| Platform for API 36, `platform-36_r02.zip` | Google's package list, by `sdkmanager` | 62.8 MB | What the build compiles against |
| Build-tools 36.0.0 | same | 56.0 MB (37.0.0: 58.2 MB) | Packs and signs the install file |
| Platform-tools, `platform-tools_r37.0.3-win.zip` (`adb`) | same | 7.8 MB | Puts a build on an emulator or a phone |
| Gradle 9.6.0, `gradle-9.6.0-bin.zip` | services.gradle.org, fetched by the project's own wrapper on first build | 134.2 MB (140,681,093 bytes) | The build runner |
| The app's libraries (Jetpack Webkit 1.18.0, Media3 1.11.1, Kotlin, the Android build plugin) | Google's and Maven Central's repositories, by Gradle | UNVERIFIED: not known before a first build; a few hundred MB is usual | What the shell is made of; all Apache-2.0 |
| Optional: the emulator and one system image (`android-36;google_apis;x86_64`) | Google's package list | 431 to 436 MB and 1,808 MB: about 2.2 GB together | A pretend phone, so a session can see a build run before Luke does. Needs the PC's virtualisation on (UNVERIFIED) |

Without the emulator: about 0.6 GB plus the libraries. Which machine builds: the gaming PC (it carries heavy steps
already), with SERVER as the fallback. His choice (SPEC-android-master.md, questions 2 and 3).

## 9. The signing key

Every install file is signed with one key. If it is lost, the app can never be updated in place (people uninstall and
install again). If it leaks, someone else can make an update that phones accept. With way S1 the key's fingerprint is
also what Google's sign-in checks, so it must stay the same.
- It is made once by a command (`keytool`), with two passwords he types himself. Sessions never see the passwords.
- Where it lives is his decision. Not in the repo, not in `.env.local` (that file is read by the site's build), not
  under AppData (boxed). Candidates: a folder beside the database backups on SERVER (`I:\DEBASER\...`, already kept
  out of the repo and backed up), or the build machine only, with a copy on a stick.
- A separate throwaway "debug" key (made by the tools, no secret worth keeping) signs test builds, so nothing waits on
  the real key until an install file goes on the site.

## 10. Sources kept for later sections
- Reader on Android: Readium Kotlin toolkit 3.4.0, BSD-3-Clause, EPUB with highlights, search and read-aloud; PDF
  search and highlight not done [R2: github.com/readium/kotlin-toolkit]. Jetpack PDF only at 1.0.0-beta01 [R2]. MuPDF
  is AGPL: avoid [R2, from memory there].
- Keeping things for offline in a server-rendered Next.js site: the Next.js guide names Serwist for a service worker
  and an experimental `useOffline` [R2: nextjs.org/docs/app/guides/progressive-web-apps]; this repo's Next.js has
  breaking changes (AGENTS.md), so the copy in `node_modules/next/dist/docs/` is read before any of it is planned.
- Sync engines (PowerSync, Electric): far larger than the need; a small "waiting to send" list with repeat-safe ids is
  the plan if offline writes are wanted [R2: E2, E4].
- TMDB: non-commercial only; the notice and the logo (less prominent than the site's own); no TMDB data kept longer
  than six months; where-to-watch credited to JustWatch [R2: themoviedb.org/api-terms-of-use; JustWatch wording by
  search summary]. The token stays on the server: an app never holds it.
- Jellyfin: Quick Connect (a code on one screen, approved on another) is the pairing pattern; its Kotlin kit is
  LGPL-3.0 and its Android app GPL-2.0, so the plain web API is used and no code is copied [R2: kotlin-sdk.jellyfin.org,
  github.com/jellyfin].
- Notifications with the app closed: a foreground service holding the site's live line (reliable, a permanent icon,
  battery); UnifiedPush with a self-hosted ntfy (no Google, one more app on the phone, one more service on SERVER);
  Chrome's own web push in a TWA only (rides Google's delivery; whether it needs a Firebase project: UNVERIFIED) [R1: D.1].
