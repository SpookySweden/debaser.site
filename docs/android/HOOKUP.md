# The page's half of the bridge: `app/lib/shell/` and its two hook-ups (a contract, R1201-21, 2026-12-01)

What the site's own code will offer so the rest of the site can talk to the Android shell, written before the code
(BRIDGE.md rule 2). Built and checked 2026-12-01 (stretch 8 of RECORD.md), but **not on `main`**: the site's
structure check (`Temp/check-structure.cjs`, "nothing is written that nothing reads") refuses a module nothing imports,
and nothing may import it but the lanes below. So it lands in the same commit as the first hook-up, as a patch
(section 7). It touches no other lane's file.

## 1. What it is for, in one line

On a phone browser or a desktop it does nothing at all (every call is a quiet no-op, every listener is never called);
inside the DEBASER app it carries the messages in BRIDGE.md sections 4 and 11.

## 2. The files (all new, all this card's)

| File | Holds |
| --- | --- |
| `app/lib/shell/bridge.ts` | The carrier: finds `window.debaserShell`, sends `{v:1, kind, id, data}`, matches answers by `id` (700 ms, then "no answer"), checks every arriving message (top level an object, `v` 1, `kind` text of 40 at most, `data` checked by kind). Pure functions for the checks, so a check program reads them with no browser |
| `app/lib/shell/use-shell.ts` | `'use client'` hooks over the carrier (below) |
| `app/lib/shell/README.md` | Three lines: what it is, BRIDGE.md, this file |
| `Temp/check-shell-bridge.cjs` | The red-first check (the site's check convention, run by `npm run checks`): the arriving-message checks (not JSON, an array, a wrong `v`, an over-long `kind`, a number for `id`, unknown keys, `seek` with no time, `shared-in` with a `javascript:` or `http:` link, `link` with `//evil`, a backslash or a control character), the player's pacing, the no-op path on a browser and on the server, and a pretend app (hello, keys, links answered yes and no, `back` and an unknown kind answered no, a held share, `state`, share-out and open-outside) |

## 3. What it exports (the contract other lanes code against)

```ts
// Is this page inside the DEBASER app? False on every browser. Settled after `hello` (or 700 ms of silence).
export function useInShell(): boolean;

// The music bar: what is playing, or null when nothing is loaded. Sent on every change of title, playing or
// length, and at most once every 5 s for the time (the shell runs the clock between). Never more than 4 a second.
export function tellPlaying(now: {
  title: string; by: string; seconds: number; length: number | null;
  playing: boolean; can: Array<'next' | 'previous' | 'seek'>;
} | null): void;

// The lock screen, the notification, headphones, Bluetooth, a watch. The handler runs the same code the bar's own
// keys run, nothing more (BRIDGE.md 4, `key`). Returns the unsubscribe.
export function onShellKey(run: (key: { do: 'play' | 'pause' | 'next' | 'previous' | 'seek'; seconds?: number }) => void): () => void;

// Something shared INTO the app from another app: every field is a stranger's text, already checked for type and
// length, `href` already `https`-only or empty. The handler shows a sheet and does nothing until a key is pressed.
export function onSharedIn(show: (shared: { title: string; text: string; href: string }) => void): () => void;

// A debaser.site link opened while the app runs: `path` has passed `isSiteAddress` (app/lib/notifications/links.ts:14)
// before the handler sees it. The handler moves there with the router and the shell is answered `ok`.
export function onShellLink(go: (path: string) => void): () => void;

// The app went to the background or came back; the network went or came. For slowing timers only.
export function useShellState(): { visible: boolean; online: boolean };

// Android's own share sheet / the phone's browser / a buzz. Each resolves true only when the shell said `ok`;
// on a browser they resolve false at once, so the caller keeps its own browser way (navigator.share, a link).
export function shareOut(item: { title: string; text: string; href: string }): Promise<boolean>;
export function openOutside(href: string): Promise<boolean>;
export function haptic(kind: 'tick' | 'thud'): void;

// A file the page made (a Blob), saved to the phone's Downloads by the app (BRIDGE.md 14, `save-file`). True when the
// app took it (synchronous: no await), and the caller returns; false on every browser, in an app built before
// save-file, for an empty file or one over 32 MiB, so the caller goes on to its own download link. Used by BEATBOX's
// InOut.tsx and the sky's photo.ts.
export function saveInApp(blob: Blob, name: string): boolean;
// The same for a caller that reports the save itself (ANIMATE's saveBlobAs, project-file.ts): null where saveInApp is
// false; otherwise the app's own answer, true only when the phone has written the file.
export function saveInAppAnswer(blob: Blob, name: string): Promise<boolean> | null;
```

**`back` is not exported, on purpose.** The phone layout's sheets already add one history step each and close on
`popstate` (`usePhoneSheet`, app/components/phone/PhoneSheet.tsx:13). The shell's plain answer to the back key when
the page does not claim it is "back a page" (`Rules.backAfter`, checked on the build machine), and going back a
page takes that history step away, so the sheet closes with no bridge code at all. The carrier answers every `back`
"no" (`refused`). If a later screen needs to claim back without a history step, a hook is added then, here first.

## 4. The two hook-ups (sent to the coordinator, six lines each; the first to land carries the module, section 7)

**For the lane that owns the music bar (`app/components/MusicPlayerProvider.tsx`):**
1. Beside the Media Session effect (MusicPlayerProvider.tsx:1004), call `tellPlaying(...)` with the same track.
2. `title` = `track.title`, `by` = the same credit line the Media Session gets, `playing` = `playing`.
3. `seconds` = `elapsed`, `length` = `duration` when it is a finite number above 0, else `null`.
4. `can`: `next` and `previous` when the queue has them; `seek` when `length` is not `null`.
5. `onShellKey` in an effect: play/pause/next/previous call the same `mine(...)` actions; seek calls `seek(seconds)`.
6. `tellPlaying(null)` when nothing is loaded. On a browser every one of these does nothing.

**Done 2026-12-02, by this card** (the coordinator's ruling: the hook-up only). Two effects after `seek` in
MusicPlayerProvider.tsx. As built, three differences from the lines above: `can` always offers `next` and `previous`
(the bar always has both keys); the app's play and pause act like the bar's own keys (a follower leaves the room,
`hostingRoom()`), and next, previous and seek call the bar's own `next`, `previous` and `seek`, so a host's press is
the room's; and what is loaded is told again when the app answers `hello` (`isInShell` through
`useSyncExternalStore`), or a paused song would wait for the next change. Proved by `scripts/drive-shell-music.cjs`
(section 5). Sign-out sends `google-forget` (`forgetGoogle()`, `supabase-auth.ts`; the mock has no Google sign-in at
all, `GOOGLE_NEEDS_SUPABASE`, so it has nothing to forget).

**For the lane that owns the phone layout (`app/m/**`, `app/components/phone/**`):**
1. Nothing for the back key: `usePhoneSheet`'s history step already makes back close the top sheet first.
2. `onShellLink(path => router.push(path))` once, in the phone layout's root client component.
3. `onSharedIn(show)` there too: `show` opens the SHARED sheet (SPEC-android-app.md) with the text shown as plain text.
4. Where the phone layout has a SHARE key: `if (!(await shareOut(item))) <its browser way>`.
5. Outside links in the phone layout: `if (!(await openOutside(href))) <the normal link>`.
6. `useInShell()` only to hide what the app does itself (an "install the app" hint); never to change a feature.

**Done 2026-12-02, by that lane** (R1130-71, live in 961cc41d by its word; this card found the SHARED sheet and FIND
IN MEDIA in the live /m code the same day). A link from the app goes to its phone screen without a page load (an
address with no phone screen opens its desktop page; before the shell is drawn it answers no, so the app loads it
itself); a share opens the SHARED sheet as plain text (OPEN, FIND IN MEDIA); MEDIA's four outside links ask
`openOutside` first and fall back to `window.open(href, '_blank')`. No SHARE key on /m yet, so no `shareOut`. In the
app that fallback should rarely run (the app answers yes to an https outside link); if it does, the web view has no
second window, so the address loads in place and the app's own rule sends any non-site address to the phone's
browser, unless the web view blocks the call outright (the app does not let script open windows on its own, and a
call made after waiting for an answer may no longer count as the tap's). Read from the code, not run.

## 5. How it is proved

Done 2026-12-01: the check in section 2 passed; red first, `readLink` weakened to "starts with a slash" made it fail on
"two slashes (another site) are refused", then restored; `npm run verify` passed with it (0 errors, none of the 9
known warnings in it). `checks:changed` then failed only `check-structure` on `use-shell.ts` (unused), which is why
it waits for a hook-up. Still to come: the whole site loop with the first hook-up, then, on the
phone, the test build pointed at the local mock copy of the site (`-PdebaserTarget=local`, loopback forwards only)
and later the live one: a song's title on the lock screen, PAUSE on the lock screen pausing the bar, a link from a
message opening the right screen, a share from Chrome landing in the SHARED sheet. Section 3 changes only with
BRIDGE.md changing first.

The music bar, 2026-12-02: `node scripts/drive-shell-music.cjs --serve` (a mock dev server of its own, a pretend app
object answering `hello` and pressing the lock screen's keys; through heavy-step it ran on the gaming PC). 20 checks:
a plain browser has no app object and the bar plays as before; in the pretend app the page says hello, tells what is
loaded before any press, with its credit, PLAY/PAUSE/NEXT/PREVIOUS/seek from the app move the bar and the app hears
each change, the length arrives once known, steady play sends the time at most every 5 s, never two "playing" closer
than 250 ms, nothing reaches the live site. Red first: with both effects switched off, all 12 app checks failed and
the plain-browser ones passed; restored, 20 of 20. `check-shell-bridge` also covers `forgetGoogle` (red with the call
taken out).

## 6. Not verified

That `usePhoneSheet`'s history step and the shell's `goBack` agree on the Honor's web view: read from the code, not
run. The music bar's line numbers are as of 933c4fb6 and move as that lane works. The carrier against the real
`addWebMessageListener` object: proved only against a pretend one in the check, until a phone runs install B.

## 7. How the module lands

The three files and the check are a patch in this card's notes folder
(`I:\DEBASER\sessions\handovers\android-shell.patch`; `git apply` it in the lane's worktree). The lane whose hook-up
lands first commits the patch with its own change: its import of `onShellLink` or `tellPlaying` makes `bridge.ts`
read. `use-shell.ts` goes with whichever hook-up first uses `useInShell` or `useShellState` (until then, leave that
one file out, or `check-structure` fails on it). `npm run checks -- --only check-shell-bridge` must pass in that
commit. If either lane would rather this card commit the module together with its one-line import, the coordinator
says so and this card does it.
