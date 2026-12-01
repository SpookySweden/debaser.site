# The bridge: what the site's page and the Android shell may say to each other (a design, R1201-21)

Written 2026-12-01. **A design on paper: nothing here is built, and no shell exists.** It is written before any code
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
