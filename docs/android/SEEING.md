# The seeing machine's messages, written down: what a third carrier must speak (a design, R1201-21)

Written 2026-12-01 from `app/lib/seeing/own-eye.ts` (477 lines) and `extension/` as they are at `main`. **The first
half is a description of what exists; the second half (an Android carrier) is a design, not built.** BROWSER's code
belongs to the browser lane: this file changes nothing in it.

Why it matters for Android: on a desktop, BROWSER shows a page "through your own eye" with the help of an extension.
A phone browser has no extensions. But the site never calls the extension directly: it speaks a small set of
messages, and already has **two carriers** for them. An Android shell can be a **third carrier**, and its own
BROWSER part (a second web view) can do what the extension does.

## 1. The carriers today

| Carrier | Where | How |
|---|---|---|
| Chrome and Edge | `own-eye.ts` :14-15, :97-116 | The browser's own page-to-extension call, to one of up to three known extension ids (the zip's, each store's) |
| Firefox | `own-eye.ts` :26-93; `extension/bridge.js` | A page there cannot call an extension, so a small script the extension puts on the site's pages passes on what the page posts to itself. The page checks that an answer came from its own window at its own address, and matches it by a number |
| Nothing there | `own-eye.ts` :99-102 | Silence within 1.5 seconds is the answer "no extension": BROWSER falls back to the house's eye |

Every function in `own-eye.ts` goes through one of two doors: `say(message)` (one question, one answer, a time limit)
and `holdOwnEye(...)` (a line held open while BROWSER is on screen). **A third carrier is a third way through those
two doors, and nothing above them changes.**

## 2. One-shot messages (page asks, the eye answers)

Each is `{ see: <kind>, ... }`. "Since" is the extension version the site requires before using it.

| `see` | Asks | Answer the page accepts | Line |
|---|---|---|---|
| `ping` | Is anyone there? | `{ see: 'pong', version }`, version digits and dots only, 23 characters at most | :129 |
| `settings` | Read or set the lens and whether it is worn | the same two fields | :151 |
| `theme` | "The theme now on is this": eight values (paper, ink, accent, quiet, fault, fault ink, sun, light or dark) | none | :322-328 |
| `open` | Open this address in a tab, or in the machine | none | :469 |
| `real` | Go to the page as itself in this tab, with BROWSER's bar on top | `ok`, or why not (`not-allowed`, silent) | :438 |
| `back` | Coming back from a real page: where did the person go? | the pages visited (address, title, time) and where to return | :452 |
| `signin` | Copy the sign-in for this site from the browser into the machine | how many were copied, whether it is on (since 0.9.2) | :222 |
| `has` | Is there a kept sign-in for this address? | on, the site's name, whether named | :233 |
| `keep` | Keep, or stop keeping, the copied sign-in | true or false | :247 |
| `words` | Give me this page's words | address, title, description, language, paragraphs (each marked heading or not) | :261 |
| `tool` with `media` | The videos and sounds the page names | up to 40 of address + title; address must be `http(s)`, 2,000 characters at most; title cut to 160 | :283-295 |
| `tool` with `watchers` | The outside hosts the page spoke to | up to 100 of host + count | :297 |
| `tool` with `selection` | The words the person has selected | text | :307 |
| `tool` with `erase` | Turn ERASE on or off, with the parts already erased | true or false | :312 |
| `hear`, `levels`, `wait` | HEAR: how loud each band of pitch is in this tab, never the sound; only after a press on the extension's own key | levels, or `why: 'press'` (since 0.9.3) | :177-206 |
| `sites` | Open the extension's own list of allowed sites | none | :315 |
| `newest` | "The newest version is this" | none | :317 |
| `reload` | Restart yourself | `ok` | :319 |

## 3. The held line (while BROWSER is on screen)

Opened by `holdOwnEye` with the name `browser` (:348-436). The eye forgets every hold when it restarts, so the page
holds again, at most 5 times, 1.5 seconds apart.

| Direction | `see` | Carries | Checked how |
|---|---|---|---|
| eye to page | `ready` | nothing | the page then re-sends the lens and the room keys it last asked for |
| page to eye | `lens` | one of `standard`, `reader`, `xray`, `lowfi`, `yours` | a lens only the house has becomes `standard` (:332) |
| page to eye | `room-keys` | on or off, `play` or `queue`, two colours | since 0.9.6 |
| eye to page | `at` | the framed page is now at this address, with this title | `http(s)` only, 4,000 characters; title cut to 160 |
| eye to page | `erased` | this part of this page was erased | address as above; selector 500 characters at most |
| eye to page | `room-key` | `+ ROOM` was pressed on this media address on that page | both addresses `http(s)`, 4,000 at most; **only a find BROWSER's own tray already holds is sent on** |
| page to eye | `room-said` | what to show on the key: up to 120 characters, and whether it failed | |

The rule running through all of it, in the code's own words: "What a framed page says is a stranger's." Every answer
is read field by field, by type and length, and anything else is dropped.

## 4. The lens script

`extension/lens.js` (154 lines) is plain script with no extension calls of its own: it is already run three ways
(inside the extension's world, as the page itself from the bookmarks-bar key, and in the house's machine), and it
notices which (`AS_PAGE`, :21). "It changes how the page looks and reads nothing but what it shows." An Android
BROWSER can place the same file into a page at document start.

## 5. An Android carrier (the design)

**Shape.** The shell has two web views that never share anything: the **site view** (signed in, only ever
`https://debaser.site`) and the **BROWSER view** (any page, its own separate storage profile, no DEBASER session).
BROWSER's bar is drawn by the site's own `/browser` page in the site view, or natively over the BROWSER view; the
page being looked at lives only in the BROWSER view.

**The third door.** In `own-eye.ts` terms: where `runtime()` is absent and it is not Firefox, look for the shell
(`window.debaserShell`, `docs/android/BRIDGE.md`) and, if it says it can `see`, send the same `{ see: ... }` messages
through it. The message bodies do not change at all. That is one more branch in `say` and one in `holdOwnEye`; every
function above them works as it does today.

**What the shell must do for each message.**

| Message | On Android | Tag |
|---|---|---|
| `ping`, `settings`, `theme`, `newest` | Answer from the app's own settings; wear the theme on the native bar | NOW |
| `open`, `real`, `back` | Load the address in the BROWSER view and bring it forward; report the trip | NOW |
| held line: `lens`, `at` | Place `lens.js` at document start, apply the lens; report each navigation | NOW |
| held line: `erased`, `room-keys`, `room-key`, `room-said` | The same script messages, carried by a message listener scoped to the BROWSER view | NOW |
| `words`, `tool media`, `tool selection`, `tool erase` | Run the same reading script in the BROWSER view and hand back the result, cut to the same limits | NOW |
| `tool watchers` | Count the hosts the BROWSER view's requests go to (the web view reports each request to the app) | MORE |
| `signin`, `has`, `keep` | **Not needed**: on a desktop these copy a sign-in from the person's browser into the house's machine. On the phone the BROWSER view is the person's own browser: they sign in to a site there themselves, once, and it stays. Answer "nothing to copy" | LIMITED by design |
| `hear`, `levels`, `wait` | Android gives an app no way to listen to a web view's sound (UNVERIFIED). Answer silent; the site already treats silence as "not here" | LIMITED |
| `sites`, `reload` | A native screen listing sites; nothing to restart | NOW |

**What must never happen.**
1. The BROWSER view never gets the bridge of the site view. The only messages it can send are the seeing ones, and
   the shell re-checks each exactly as `own-eye.ts` does before passing it on.
2. A page in the BROWSER view can never make the site view go anywhere or do anything: `room-key` is "only an
   address", and the site still decides (it sends on only a find its own tray holds).
3. The BROWSER view never holds the DEBASER session, and the site view never loads another site.
4. What the person does in the BROWSER view stays on the phone unless they press a key that says otherwise (KEEP THIS
   PAGE, `+ ROOM`, tabs kept in step: each its own choice, as on the desktop).

**What is new on a phone, beyond matching the desktop** (each a later choice, none designed here): a READ view as
the default for articles; "share to DEBASER" landing straight in the BROWSER view; a page's words read aloud; tabs
kept in step with the desktop through `browse_tabs`, which is already on the account.

## 6. A typed contract (a proposal for the browser lane)

Today the message shapes live in three places that must agree by hand: `own-eye.ts`, `extension/worker.js` (825
lines) and `extension/bridge.js`. With a third carrier it is worth one file that names every `see` kind, its fields
and its limits once (TypeScript types plus one reader function per answer, in the manner of `readOwnDeviceMessage`),
which the site uses and which this document and a Kotlin carrier are checked against. It changes no behaviour. It is
a card for the browser lane, not this session's file to write.

## 7. Not verified

No Android web view was run. Whether a script placed at document start in a web view is out of the page's reach the
way an extension's world is (Android's documentation describes an isolated world for it: to confirm on a device).
Whether the web view reports every request for the watchers count. Whether sites that refuse to be framed on the
desktop (the reason REAL PAGE exists) behave normally in a full web view: expected, since it is not a frame, but
UNVERIFIED. The extension's own side (`worker.js`) was not read line by line by this session; the answers above are
what the site's side accepts.
