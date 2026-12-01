# The page's half of the bridge: `app/lib/shell/` and its two hook-ups (a contract, R1201-21, 2026-12-01)

What the site's own code will offer so the rest of the site can talk to the Android shell, written before the code
(BRIDGE.md rule 2). Nothing here is built yet. When it is built it is this card's site code under the whole site
loop (verify, a red-first check, deploy, read), and it touches no other lane's file: the two hook-ups below are
handed to the lanes that own those files, six lines each, once the module is on `main`.

## 1. What it is for, in one line

On a phone browser or a desktop it does nothing at all (every call is a quiet no-op, every listener is never called);
inside the DEBASER app it carries the messages in BRIDGE.md sections 4 and 11.

## 2. The files (all new, all this card's)

| File | Holds |
| --- | --- |
| `app/lib/shell/bridge.ts` | The carrier: finds `window.debaserShell`, sends `{v:1, kind, id, data}`, matches answers by `id` (700 ms, then "no answer"), checks every arriving message (top level an object, `v` 1, `kind` text of 40 at most, `data` checked by kind). Pure functions for the checks, so a check program reads them with no browser |
| `app/lib/shell/use-shell.ts` | `'use client'` hooks over the carrier (below) |
| `app/lib/shell/README.md` | Three lines: what it is, BRIDGE.md, this file |
| `scripts/checks/shell-bridge.*` | The red-first check: the arriving-message checks (a frame, a wrong `v`, an over-long `kind`, `shared-in` with a `javascript:` link, `link` with `//evil`) and the no-op path with no `window.debaserShell` |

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
```

**`back` is not exported, on purpose.** The phone layout's sheets already add one history step each and close on
`popstate` (`usePhoneSheet`, app/components/phone/PhoneSheet.tsx:13). The shell's plain answer to the back key when
the page does not claim it is "back a page" (`Rules.backAfter`, checked on the build machine), and going back a
page takes that history step away, so the sheet closes with no bridge code at all. The carrier answers every `back`
"no" (`refused`). If a later screen needs to claim back without a history step, a hook is added then, here first.

## 4. The two hook-ups (to be sent to the coordinator, six lines each, once section 3 is on `main`)

**For the lane that owns the music bar (`app/components/MusicPlayerProvider.tsx`):**
1. Beside the Media Session effect (MusicPlayerProvider.tsx:1004), call `tellPlaying(...)` with the same track.
2. `title` = `track.title`, `by` = the same credit line the Media Session gets, `playing` = `playing`.
3. `seconds` = `elapsed`, `length` = `duration` when it is a finite number above 0, else `null`.
4. `can`: `next` and `previous` when the queue has them; `seek` when `length` is not `null`.
5. `onShellKey` in an effect: play/pause/next/previous call the same `mine(...)` actions; seek calls `seek(seconds)`.
6. `tellPlaying(null)` when nothing is loaded. On a browser every one of these does nothing.

**For the lane that owns the phone layout (`app/m/**`, `app/components/phone/**`):**
1. Nothing for the back key: `usePhoneSheet`'s history step already makes back close the top sheet first.
2. `onShellLink(path => router.push(path))` once, in the phone layout's root client component.
3. `onSharedIn(show)` there too: `show` opens the SHARED sheet (SPEC-android-app.md) with the text shown as plain text.
4. Where the phone layout has a SHARE key: `if (!(await shareOut(item))) <its browser way>`.
5. Outside links in the phone layout: `if (!(await openOutside(href))) <the normal link>`.
6. `useInShell()` only to hide what the app does itself (an "install the app" hint); never to change a feature.

## 5. How it will be proved (when built)

The check in section 2 red first (one check broken, seen failing, restored). Then the whole site loop. Then, on the
phone, the test build pointed at the local mock copy of the site (`-PdebaserTarget=local`, loopback forwards only)
and later the live one: a song's title on the lock screen, PAUSE on the lock screen pausing the bar, a link from a
message opening the right screen, a share from Chrome landing in the SHARED sheet. Section 3 changes only with
BRIDGE.md changing first.

## 6. Not verified

That `usePhoneSheet`'s history step and the shell's `goBack` agree on the Honor's web view: read from the code, not
run. The music bar's line numbers are as of 933c4fb6 and move as that lane works.
