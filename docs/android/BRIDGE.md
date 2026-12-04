# The bridge: what the site's page and the Android shell may say to each other (a design, R1201-21)

Written 2026-12-01. **A design on paper. The shell's half is now written in `android-app/` (never compiled, never
run: section 10); the page's half is not written.** It is written before any code
on purpose, because it is the one place where a mistake becomes a security hole (`docs/android/ARCHITECTURE.md`
section 2). It only matters if Luke chooses a real app (`SPEC-android-master.md`, question 1).

Words explained once: the **shell** is the small Android program; the **page** is the real `https://debaser.site`
shown inside it; the **bridge** is the short list of messages below. **Origin** means the exact site a page comes
from (`https://debaser.site`, nothing else).

## 1. The threat it is built against

The site shows people's own writing (posts, lore, letters, profiles, live documents), and sets no content-security
headers (`next.config.ts` has no `headers()`). So the bridge assumes the worst: **one day, hostile script runs inside
a page of the site.** The question the contract answers is "what could that script do through the bridge that it
could not do already as a script in a page?" The answer must be: nothing that matters.

So the bridge can never:
- read or hand over the sign-in session (the page already holds its own; the shell never needs it through the bridge);
- read, write or list an arbitrary file, or name a path;
- open an arbitrary address in the signed-in view, or make the shell fetch one with the person's session;
- reach the in-app BROWSER's pages, storage or cookies (those live in a separate storage profile);
- install, update or run anything;
- turn on the camera, the microphone or location without Android's own permission prompt and a visible press.

## 2. The carrier

- Android's `WebViewCompat.addWebMessageListener` (Jetpack Webkit), with an allow-list of **exactly**
  `https://debaser.site`. No wildcard, no `http`, no `www`, no preview address. The older `addJavascriptInterface` is
  not used: it exposes itself to every frame, including a YouTube or Twitch player inside the page.
- The listener hands the shell each message's origin and whether it came from the top page. **The shell drops
  anything that is not the top page at that exact origin**, so an embedded player or a frame can never speak.
- The page finds the bridge by looking for one object, `window.debaserShell`. Absent (any browser, a doorway app):
  the page behaves exactly as today. Present: the page says `hello` and learns what this shell version can do. One
  page serves every kind of visitor; nothing is decided by reading the browser's name.
- Every message is a short piece of JSON text. A message over 16,000 characters is dropped unread.

## 3. The envelope

| Field | What |
|---|---|
| `v` | contract version, `1`. A side that does not know the version answers `unsupported` and does nothing |
| `kind` | the action, from the lists below. An unknown kind is answered `unsupported` |
| `id` | a short random string, on any message that wants an answer; the answer carries the same `id` |
| `data` | the action's own fields; every one checked for type and length on arrival |

An answer is `{ v, kind: 'answer', id, ok, data? , why? }`. `why` is one of a fixed list (`unsupported`, `refused`,
`not-allowed`, `too-big`, `busy`, `failed`), never free text from the system.

## 4. Stage 1 messages (the shell that stands up)

**Page to shell**

| `kind` | `data` | What the shell does | What it refuses |
|---|---|---|---|
| `hello` | `{ page: <contract version> }` | Answers `{ shell: <app version>, can: [...] }`: the list of kinds this build understands | - |
| `playing` | `{ title, by, art, seconds, length, playing, can: ['next','previous','seek'] }` or `null` | Mirrors it onto the lock screen, the notification, Bluetooth and headset keys, and keeps the app alive while `playing` is true | `art` must be a site address or an `https` picture address already shown on the page; it is fetched with **no** session and a size limit; titles cut to 200 characters. More than 4 updates a second are dropped |
| `share-out` | `{ title, text, href }` | Opens Android's own share sheet | `href` must be a site address or an `https` address; nothing is shared without the sheet being shown |
| `open-outside` | `{ href }` | Opens the address in the in-app BROWSER or Chrome, never in the signed-in view | anything but `https` |
| `badge` | `{ count }` | Shows the number on the icon | not a whole number from 0 to 999 |
| `haptic` | `{ kind: 'tick' or 'thud' }` | A short buzz | more than 5 a second |

**Shell to page**

| `kind` | `data` | When | The page's duty |
|---|---|---|---|
| `key` | `{ do: 'play' or 'pause' or 'next' or 'previous' or 'seek', seconds? }` | A lock-screen, notification, headset or Bluetooth key was pressed | Runs the same code its own key runs; nothing more |
| `shared-in` | `{ title, text, href }` | Something was shared INTO DEBASER from another app | Treats every field as text typed by a stranger: shows the sheet (QUEUE IN MY ROOM / ADD TO A LETTER / SEND TO A PERSON / POST / OPEN IN BROWSER / KEEP TO READ) and does nothing until a key is pressed |
| `link` | `{ path }` | A `debaser.site` link was opened in the app | Goes there only if it is a site address (`isSiteAddress`, `app/lib/notifications/links.ts` :14) |
| `state` | `{ visible, online }` | The app went to the background, came back, lost or found the network | May slow its timers; must not stop a playing thing |
| `back` | none | The back key, when the shell cannot tell what "back" means | Closes the top sheet or window and answers `ok`, or answers `refused` and the shell goes back a page |

That is the whole of stage 1: **eleven kinds.** Sound itself never crosses the bridge: the page keeps playing through
its own audio element (`new Audio()`, `app/components/MusicPlayerProvider.tsx` :463), so the visualisers keep hearing
it. The shell only mirrors what is playing and passes key presses back.

## 5. Later messages (named now so the shape is settled; each is designed in full at its own stage)

| Stage | `kind` | Direction | In one line |
|---|---|---|---|
| Keeping | `keep` | page to shell | "Keep this thing": a kind (`book`, `comic`, `track`) and a **reference**, never an address. The shell works the address out from the reference by a fixed rule and fetches only from `https://debaser.site` |
| Keeping | `kept-list`, `kept-drop` | page to shell | What is on the phone, by reference and size; let one go |
| Keeping | `kept-changed` | shell to page | A keep finished or failed |
| Pings | `notify` | page to shell | Show a notification now (title, words, a site address to land on), while the app is open or playing |
| Pings | `notify-ask` | page to shell | Ask Android for the notification permission, after a press |
| Camera | `capture` | page to shell | After a press: Android's own camera or file picker; the answer is a picture handed back as data, with a size limit |
| Surfaces | `surface` | page to shell | The few words a widget or tile shows ("what is waiting"), cut to fixed lengths |

Not on any list, on purpose: anything that carries the session; anything that runs script; "fetch this address for
me"; anything about the in-app BROWSER (it talks to the page through the seeing-machine messages instead:
`docs/android/SEEING.md`).

## 6. Sign-in is not a bridge message

Whichever way Luke picks (`SPEC-android-master.md`, question 4), **the DEBASER session itself never crosses the
bridge**, in either direction. A message that could set the session would be a message hostile script could forge.

The recommended way adds exactly one kind, `google-proof`: after a press, the page asks the shell for Google's own
short-lived proof of who the person is, Android shows its account sheet, and the page hands the proof to the sign-in
server itself. Why that one is safe to carry, and its guards: `docs/android/SIGN-IN.md` section 5. The other ways
(a Chrome tab, a code approved on another device) come back to the page by an ordinary site address the page already
understands, the way the site's own Google return does.

## 7. Rules for whoever builds either side

1. The shell checks every field of every message, as if a stranger wrote it. The page does the same with what the
   shell sends, because `shared-in` and `link` carry text from other apps.
2. A new kind is added to this file first, with what the shell refuses, and reviewed before it is coded.
3. A kind the other side does not know is a normal answer (`unsupported`), never a crash: an old app meets a new
   site every time the site deploys.
4. Nothing on the bridge is needed for the site to work. With the bridge gone, every screen still works as in a
   phone browser.
5. The signed-in view only ever shows `https://debaser.site` (and the frames the site itself embeds). Any other
   address opens in the BROWSER part or Chrome.
6. No secret is compiled into the app. The only keys it holds are the public ones the site already sends to every
   browser.

## 8. How it would be proved

On a device (emulator or phone), with a test page served by a local copy of the site: each kind sent and answered; a
message from a frame dropped; a message from another origin dropped; a too-long message dropped; an unknown kind
answered `unsupported`; `open-outside` never loading into the signed-in view; and the page working unchanged in a
plain browser with no `window.debaserShell`.

## 9. Not verified

Everything about how Android behaves is from its documentation, read 2026-12-01 (sources in
`docs/android/ARCHITECTURE.md` section 2), not from a run. Whether the Honor's web view is recent enough for the
message listener and separate storage profiles (both ask the web view what it supports at run time): UNVERIFIED until
a build runs on it.

## 10. What the first written shell does with this contract (stage 1a; written 2026-12-01, never compiled)

`android-app/app/src/main/kotlin/debaser/shell/Bridge.kt`. Where the code had to decide something the tables above
leave open, it is written here first, as rule 2 asks:

- **The allow-list is one exact address per build.** The real build: `https://debaser.site`. The TEST build (a
  different app, id ending `.debug`) allows its one test address instead: `http://localhost:3000` (the local mock
  copy of the site) or the address of the self-test page packed inside it. Never both, never a list.
- **Answered in this build:** `hello`, `playing`, `share-out`, `open-outside`, `haptic`. `badge` is answered
  `unsupported` like any unknown kind, and is not in `hello`'s `can` list. `playing`'s `art` is read by nothing
  yet (the picture fetch is not built).
- **`share-out`:** a site path (one leading slash) is shared as the LIVE site's address, whatever the build points
  at. An empty `href` is allowed when there is text; nothing at all to share is `refused`.
- **`open-outside`** also refuses the site's own address: opening it "outside" would only come back into the app.
- **`playing`:** `playing` must be true or false; `seconds` from 0 and `length` above 0, both under 100 hours;
  anything else is `refused`. Over the rate limit the answer is `busy` (as for `haptic`).
- **A dropped message gets no answer at all** (not the top page, not the exact address, not text, over 16,000
  characters, not JSON, no `kind`): the sender cannot tell a drop from silence.
- **Shell to page:** the shell can only speak after the page has spoken once (that is how the carrier works).
  `shared-in`, `state` and, in the self-test, `link` are kept until then (at most 20, and only the latest
  `state`); `key` is not kept (a stale PAUSE is worse than none). `back` waits 400 ms and `link` 500 ms for an
  answer; no answer means the shell does the plain thing itself (back a page; load the address).
- **Who may press the lock-screen keys:** Android itself and what it trusts (the lock screen, Bluetooth, a watch),
  and the app. Any other app that tries to connect to the sound keeper is refused.
- **Where the decisions live (2026-12-01):** every refusal above that needs no phone (the exact address, site paths,
  outside addresses, field lengths, number fields, `playing`'s times, `haptic`'s two kinds, `share-out`'s link,
  `open-outside`, the rate limits, the back key's choice) is in `Rules.kt`, and the build machine checks it with a
  plain program (`gradle checkRules`, no test library; the coordinator's ruling). Bridge.kt and the screen call it.

## 11. `send-log`: the TEST build only (2026-12-01, the coordinator's ruling on STAGE-1.md item 7)

| `kind` | `data` | What the shell does | What it refuses |
| --- | --- | --- | --- |
| `send-log` | `{ text }`: the self-test page's own results, at most 8,000 characters | Opens Android's own share sheet with one plain-text report: the build, Android's and the web view's versions, the page's `text`, the shell's last 300 lines (each at most 300 characters, control characters taken out) and the last crash, if one was caught. The person picks where it goes | every build but the self-test one (`unsupported`, and not in `hello`'s `can`); `text` that is not text or is too long (`refused`); more than one a second (`busy`) |

- **Why it is safe:** it exists only in the test build that points at the self-test page packed inside the app
  (`BuildConfig.SELF_TEST`), so no web address, the live site included, can ask for it. The real build does not
  contain the code at all (it lives in the `debug` source folder; the `release` folder has an empty stand-in).
- **What the log holds:** the shell's own events (page loads, errors, drops, refusals), the page's console lines,
  and a caught crash's first 4,000 characters. No address the person typed, no cookie, no sign-in, no file.
- **Where it goes:** only where the person sends it from the share sheet. The Termux script that would catch it on
  the phone is a separate step and waits for Luke's yes (STAGE-1.md 6.3).

## 12. `google-proof` and `google-forget`: the Google account sheet (2026-12-02; SIGN-IN.md, Luke's answer 4A)

| `kind` | `data` | What the shell does | What it refuses |
|---|---|---|---|
| `google-proof` | `{ nonce }`: the SHA-256 of a one-time code the page just made, as 64 lowercase hex characters (the page keeps the plain code) | Shows Android's own "Sign in with Google" sheet, every time (no silent pick), with the site's public WEB client id and that `nonce`. Answers `{ token }`: Google's ID token, checked first to look like one (three base64url parts, at most 8,000 characters). Keeps nothing | a build made without Google's library (`unsupported`, and not in `hello`'s `can`); no `id` or a `nonce` that is not 64 lowercase hex (`refused`); no touch on the screen in the last 5 seconds (`no-press`); a sheet already open, or more than 3 a minute (`busy`). The person's own no is `cancelled`; no Google account on the phone `no-account`; no Google services `unavailable`; anything else `failed` |
| `google-forget` | none | Clears Android's memory of the last account picked, so the next sheet asks again. The page sends it when signing out | a build made without Google's library (`unsupported`) |

- **Only in a build made with `-PdebaserGoogle=on`** (that adds Google's sign-in library, after Luke's yes to the
  download). Every other build has a stand-in (`src/nogoogle/kotlin`) and does not offer the two kinds.
- **The answer goes only to the page that asked:** if the page changed while the sheet was open, the token is dropped.
- **The session still never crosses the bridge** (section 6): the page hands the token and the plain code to the
  sign-in server itself (`signInWithIdToken`, or `linkIdentity` for linking).
- Rules and checks: `Rules.hashedNonce`, `pressRecent`, `looksLikeIdToken`, `PROOF_WHYS` in `Rules.kt` (21 checks in
  `RulesCheck.kt`); the page's half `googleSignInProof` and `forgetGoogle` in `app/lib/shell/bridge.ts`.

## 13. `theme`: the app wears the person's theme (2026-12-02; THEMES.md section 4; built the same day)

Today the app's own parts (the screen behind the page, DEBASER_OS IS ASLEEP, the colour of the phone's clock and
icons) always wear the site's default theme, whatever the person picked. This message lets them follow the pick.

| `kind` | `data` | What the shell does | What it refuses |
|---|---|---|---|
| `theme` | `{ id }`: the theme's id as the site writes it on `<html data-theme>`, 1 to 40 characters of `a-z`, `0-9` and `-` | Looks the id up in **its own** `themes.json` (made from the site's themes when the app is built, THEMES.md). Known: repaints its own parts at once by the roles of THEMES.md section 4 (`field` for the ground and the bar icons' light or dark, `plate` for ASLEEP's key), keeps the id as its one remembered preference, and answers `ok`. The next start wears it from the app's first drawn moment, ASLEEP included | an id of the wrong shape (`refused`); an id the app's copy does not hold, a theme newer than the app (`refused`; it keeps wearing what it wore, it never guesses a colour); more than 2 a second (`busy`) |

- **Only an id crosses.** Never a colour, a stylesheet or a token: a page cannot paint the app, it can only name one
  of the themes the app already holds, so hostile script could at worst switch it to another of the site's own themes.
- **The page's half** lives in `app/lib/shell/bridge.ts` alone: once the app has answered `hello` with `theme` in
  `can`, it sends the id now on `<html data-theme>` and again each time that attribute changes (one watcher on the
  attribute, as `SoundGraph.tsx` :218 does; the same id twice is sent once). No theme, token or phone-layout file
  changes: the theme system already writes the attribute on every page (`app/lib/ui/theme-slot.ts` :66, :182). On a
  browser nothing runs: there is no app, so no watcher is made.
- **What it cannot change:** the very first frame of a start, before the app's code runs, is a colour fixed into the
  app when it is built (the site's default theme's ground, `tools/stage.mjs`). With another theme kept, a start shows
  that colour for a moment, then the kept theme. Android's own splash screen works the same way for every app.
- **What is kept:** the theme id only, in the app's private preferences; cleared with the app's data. Nothing personal.
- Rules and checks: `Rules.themeId` (shape), `Rules.themeWhy` (known, unknown, busy; a refused one does not use up
  the rate), `Rules.themeToWear` (a kept id this copy no longer holds wears `default`), 13 checks in `RulesCheck.kt`;
  `Themes` in `Asleep.kt` reads the file once and keeps the id. The page's half: `readThemeId` and the watcher in
  `bridge.ts`, checked by `Temp/check-shell-bridge.cjs` (sent after `hello` only with `theme` in `can`, again on a
  change, never twice for the same id, sent again after `busy`, sent again after no answer but at most twice more
  (the Claude review's point, 2026-12-02), nothing on a browser) and by
  `scripts/drive-shell-theme.cjs` (the phone's SETTINGS picks a theme on a mock dev server and the pretend app hears
  its id).

## 14. `save-file`: a file the page made goes to the phone's Downloads (2026-12-04, card R1202-13)

Three of the site's keys make a file in the page and hand it to the browser as a download (beatbox's song, MIDI and
sound files; an animate project; a starfield photo). A web view cannot fetch such a `blob:` address again, so the app
has refused them with a toast since 2026-12-02. This message carries the file itself instead.

| `kind` | `data` | What the shell does | What it refuses |
|---|---|---|---|
| `save-file` | `{ name, type, size }`: the file's name (text, 1 to 200), its type (`type/subtype`, at most 100, else `application/octet-stream`), its size in bytes (a whole number, 1 to 32 MiB) | Waits for **the next message from the same page: the file's bytes, as one binary message** (an `ArrayBuffer`; the web view's own feature, `WEB_MESSAGE_ARRAY_BUFFER`). When exactly `size` bytes arrive within 15 s, writes them to the phone's Downloads under the cleaned name (`Rules.safeFileName`; Android 10 and newer, through Android's own downloads store, no permission), shows "Saved to Downloads", and only then answers `ok` | no press on the page in the last 60 s (`not-allowed`); a wrong shape or size (`refused`, `too-big` past 32 MiB); a phone older than Android 10 or a web view without binary messages (`refused`: the page keeps its browser way, which the app refuses as before); one already waiting (`busy`); more than 1 every 2 s (`busy`); bytes that do not come in 15 s, or another length (`failed`; nothing is written) |

- **The page cannot choose where.** Only the phone's Downloads folder, only under a cleaned name; Android adds
  " (1)" rather than overwrite. It cannot read anything back, list the folder or open the file.
- **A binary message that was not announced is dropped** (counted in the test log), as is one from a frame or another
  origin, by the same checks as every message.
- **The page's half** is `saveInApp(blob, name)` in `app/lib/shell/bridge.ts`: false at once on every browser and in
  an app without `save-file` in `can`, and for an empty file or one past 32 MiB (the caller then keeps its link);
  otherwise it returns true at once (synchronous, no await) and sends the announcement, then the bytes; the app's
  own SAVED / NOT SAVED is what the person sees. `saveInAppAnswer(blob, name)` is the same for a caller that reports
  the save itself: null where `saveInApp` is false, otherwise a promise of the app's own answer (true only on `ok`,
  false on a refusal, a failure, a file that cannot be read, or no answer in 30 s). BEATBOX's `InOut.tsx` and the
  sky's `photo.ts` call `saveInApp`; ANIMATE's `saveBlobAs` (`project-file.ts`) awaits `saveInAppAnswer`, so its
  FILE SAVED (and the cleared unsaved mark) comes only when the phone has the file.
- **Proved:** `Temp/check-shell-bridge.cjs` (false off the app, before hello and without `save-file`; the
  announcement then the exact bytes) and `scripts/drive-shell-save.cjs --serve` (on a mock dev server each of the
  three still downloads in a plain browser, and with a pretend app sends the announcement and exactly that many bytes
  and makes no download); the app's rules in `RulesCheck.kt`.
- **Not covered:** the site's MEDIA DOWNLOAD key is an `https` address and already goes to the phone's downloads.
