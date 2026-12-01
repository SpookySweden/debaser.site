# Devices that know about each other: the words on the account line (a design, R1201-21)

Written 2026-12-01. **A design on paper: nothing here is built.** It needs no database change and no app. It is the
contract for three abilities in `SPEC-android-master.md` section 5: CARRY ON HERE (1), the phone as a remote (2) and a
second screen for a room (3). The code it would touch belongs to other lanes (the watch layer, the music bar), so
building it is a card for the coordinator, not this session's.

Words explained once: the **account line** is a private live channel that only one person's own signed-in devices can
hear or speak on. A **word** is one kind of message on it. A **device** is, today, one open tab.

## 1. What exists today (checked in the code, 2026-12-01)

| Fact | Where |
|---|---|
| The line's name is `account:<own id>`. Two database rules let only that account hear and send on it | `app/lib/watch/own-devices.ts` :13-15; `supabase/migrations/20261127100000_own_device_line.sql` |
| It is opened as a private broadcast channel that does not echo to the sender, on one event name, `own` | `app/lib/watch/supabase-watch-repository.ts` :1306-1319 |
| It is opened only while a tab is in a room | `WatchRepository.joinOwnDevices`, `app/lib/watch/repository.ts` :270 |
| Nine words: `volume`, `bar`, `ask-room`, `ask-bar`, `hello`, `pair`, `mute-device`, `ask-place`, `place`. **Every one carries a `roomId`** | `app/lib/watch/repository.ts` :105-113 |
| Anything that is not a well-formed one of those nine is dropped silently, and every text field is cut to a fixed length (ids 64, names 24) | `readOwnDeviceMessage`, `app/lib/watch/own-devices.ts` :29-63 |
| A device's id and what it was told about the others live in that browser only; nothing about devices is in the database | `app/lib/watch/own-device-modes.ts` :5-10 |
| How two of your devices relate: FOLLOWS ME, I FOLLOW, APART. The later choice wins when two ends disagree (each choice carries a time) | `own-device-modes.ts` :14-27; `OwnDeviceWay` in `repository.ts` :116 |
| A following device asks the leading one where its player is every 2 seconds and ignores an answer older than 5 | `own-devices.ts` :21-24 |
| The mock data source has its own carrier for the same words | `repository.ts` :270 (comment) |

Three limits follow from that table, and this design is about lifting them:
1. **The line only exists inside a room.** A phone on the home screen and a desktop playing music cannot hear each other.
2. **Every word is about a room.** The music bar's own playing, a book, a tab in BROWSER have no word.
3. **There is no "I only steer" device.** Every device in a room plays the media itself.

## 2. What is added

**A second event name on the same line: `dev`.** The nine room words stay on `own`, untouched. The new words travel
on `dev`. Reasons: a device running today's code listens only to `own`, so it never even sees a new word (no risk to
ROOM DEVICES, which is live); the database rules are about the line's name, not the event (so no rule changes); and
the two families can be read, tested and switched off apart.

**The line is opened whenever a person is signed in**, not only in a room. One channel per open tab or app, joined
after sign-in, left at sign-out. Guests and banned accounts have no line, as now.

### The four words

Every `dev` message has the same envelope:

| Field | What | Limit |
|---|---|---|
| `v` | contract version, `1` | a device ignores a version it does not know |
| `kind` | `now`, `take`, `cmd` or `ack` | |
| `from` | the sending device's id | 64 characters |
| `at` | the sender's clock, in milliseconds | used only to order that sender's own messages, never compared between devices |
| `n` | a number that goes up by one per message from that device | lets a receiver drop a repeat |

**`now`: what this device is doing.** Sent when it changes, when another device says it has just arrived, and every
20 seconds while something is playing (so a device that missed one catches up). A device that has sent nothing for
45 seconds is shown as gone.

| Field | What |
|---|---|
| `name` | what the person called the device, or a default ("DESKTOP", "PHONE") |
| `form` | `desktop`, `phone`, `tv` or `app` (how it is drawn in the list; text, no artwork) |
| `can` | what it can do: any of `play` (it has speakers and a player), `steer` (it accepts `cmd`), `show` (it can open an address) |
| `doing` | one of the shapes below, or `null` for idle |
| `arrived` | `true` once, when the device has just opened its line, asking the others to say their `now` |

`doing` is one of:

| `what` | Fields | Meaning |
|---|---|---|
| `music` | `title`, `by`, `seconds`, `length`, `playing`, `queue` (how many are waiting) | the music bar |
| `room` | `roomId`, `title`, `seconds`, `playing`, `host` (whether this account hosts it) | a room |
| `book` | `ref`, `title`, `progress` (0 to 1) | the reader |
| `page` | `href` (a site address only) | anything else worth carrying on |

It carries titles, never files or addresses outside the site. `title` and `by` are cut to 120 characters.

**`take`: carry it on over here.** Sent by the device that wants the thing, to the device that has it (`to`).

| Field | What |
|---|---|
| `to` | the device being asked |
| `what` | `music`, `room`, `book` or `page` |
| `stop` | `true`: the asked device stops once the asker says it has started (a move); `false`: both keep going (a copy) |

The asked device answers with an `ack` that carries the **hand-over**: for music, the track's own reference, the
position and the rest of the queue as references; for a room, the room's id (the asker simply joins it, and the room's
own record does the rest); for a book, its reference (the place is already on the account); for a page, the address.
The asker starts, then sends its own `now`; on hearing it, the asked device stops if `stop` was true. If the asker
never starts, nothing was lost: the first device is still playing.

**`cmd`: do this over there.** Sent by a device that is steering, to the device that is playing (`to`).

| `do` | Extra fields | |
|---|---|---|
| `play`, `pause`, `next`, `previous` | none | |
| `seek` | `seconds` | |
| `volume` | `volume` (0 to 1), `muted` | |
| `queue-add` | `ref` (a thing's reference, as letters and recommendations already name things) | |
| `open` | `href` (a site address only: must begin with one `/`, as `isSiteAddress` in `app/lib/notifications/links.ts` :14 already requires) | |

Each `cmd` carries an `id` (a short random string). The playing device does it through the same code its own keys
call, so every rule that binds a key press binds a `cmd` (a guest cannot skip a host's room because the key could not
either). It then answers:

**`ack`: done, or not.** `to`, `id`, `ok` (true or false), `why` when false (`not-playing`, `not-allowed`, `unknown`,
`busy`), and for a `take` the hand-over. A steering device that hears no `ack` in 3 seconds shows the key as not
taken and does not repeat it by itself.

### The controller-only device

A device whose `can` has `steer` targets but no `play` of its own for the thing in hand (a phone that has chosen
REMOTE for a room, or any device looking at another's music bar) **does not load the media at all**. It draws the
other device's `now` and sends `cmd`. Between two `now` messages it moves the scrub bar forward by its own clock, the
way a following device already does between `place` answers.

For a room this sits beside the existing three ways, not in place of them: FOLLOWS ME, I FOLLOW and APART are about
two devices that both play; REMOTE is a device that does not. In `SPEC-room-devices.md` terms it is a fourth choice in
the DEVICES window. That SPEC's "Out of scope" line about devices not in the room is what this reopens: a choice of
Luke's design, so it is put to him when the card is written.

## 3. Rules

1. **The player is the authority.** A steering device never assumes its `cmd` worked; it shows what the next `now`
   says. Two devices pressing at once: the playing device does them in the order they arrive and both see the result.
2. **One thing plays once.** A `take` with `stop: true` ends with exactly one device playing, and at no moment none.
3. **Nothing new is trusted.** Every field is checked and cut the way `readOwnDeviceMessage` does today. A `cmd` can
   only do what a key on that device could do. `open` takes site addresses only, so a message can never send a device
   to another site.
4. **Nothing private travels that is not already the account's.** No session, no password, no file. The line is the
   account's own; a person who can speak on it is already signed in as that person.
5. **Privacy pauses apply.** A device whose history is paused, or that has "show what I'm playing" off, sends
   `doing: null`. A setting, off by default for nothing: "MY OTHER DEVICES CAN SEE WHAT THIS ONE IS DOING" (on) and
   "MY OTHER DEVICES CAN STEER THIS ONE" (on), each switchable per device.
6. **Old and new live together.** A device without this code ignores `dev` entirely. A device with it still speaks
   the nine room words on `own` exactly as now.
7. **Both data sources.** The mock source gets the same four words on its own carrier, so the behaviour is proved
   locally with two tabs, never on the live site.
8. **Chatter is bounded.** At most one `now` every 2 seconds per device while a value is being dragged (the volume
   word already uses 150 ms inside a room; this line is wider, so slower), one every 20 seconds while playing, none
   while idle and unchanged.

## 4. What a person would see

- On any device, when another of theirs is playing: a strip, "PLAYING ON DESKTOP: <title>", with `[ CARRY ON HERE ]`
  and `[ REMOTE ]`.
- `[ CARRY ON HERE ]`: the music starts here at the same second and stops there.
- `[ REMOTE ]`: this device shows that device's bar (title, scrub bar, PLAY/PAUSE, SKIP, VOLUME, the queue) and stays
  silent.
- When nothing is live but the account remembers a place (a book, a half-watched thing): "YOU WERE READING <title>"
  from the kept places, which needs no line at all.
- In settings, per device: its name, and the two switches of rule 5.

## 5. What this does not do (and what would)

| Not done by words on a line | Because | What would |
|---|---|---|
| A list of devices that are closed | A line only knows who is on it now | A devices table (a database change: SPEC question 8) |
| Signing a lost device out | The same | The same table, plus a session revoke |
| Waking a closed phone | A line needs an open page or a running app | Pings (SPEC question 9) |
| Sound moved between devices without a gap | Each device loads the media itself; the gap is the load time | Nothing planned: his 2026-11-28 answer was "Keep today's way" (each device plays the media itself) |

## 6. Where the Android app comes in

The site's page inside the shell speaks these words exactly as a browser tab does; the app adds nothing to the
contract. What it adds is staying alive: with the sound keeper running, the phone keeps its line while the screen is
off, so a desktop can still see it and steer it, and a `cmd` from the lock-screen keys reaches the page through the
bridge (`docs/android/BRIDGE.md`).

## 7. How it would be proved

Locally, with the mock source and two tabs (and the kept test accounts for the one real-line check): each word sent
and refused; a `take` that ends with one player; a `cmd` a guest may not do, refused; a device that goes quiet shown
as gone after 45 seconds; a tab running the old code beside a new one, with ROOM DEVICES behaving as before. The
check must be shown failing first with the handler removed.

## 8. Not verified

Whether a private broadcast channel stays joined on a phone browser in the background (it will not, by browser rules;
that is the shell's job, UNVERIFIED on the Honor). The realtime service's own rate limits for one channel per signed-in
tab across all users. (Checked, 2026-12-01: the two database rules test only that the message is a broadcast, that
the line's name is `account:` plus the person's own id, and that the person is neither banned nor a guest. They do not
name an event, so a second event name needs no rule change.)
