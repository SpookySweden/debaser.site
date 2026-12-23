# SPEC: movable player bars, two bars, drag-to-bar, the personal video window (Luke, 2026-12-16 and 2026-12-17, Lane 2)

## Luke's words
2026-12-16: "the player bar needs to be able to be plucked from its position and resized and moved around the screen, you can even have
two player bars, one for the stream and one for music/non room listening, you should also be able to drag any media directly
to the bar to recieve a prompt to either queue it or play now"

2026-12-17: "the two bars, when both are in use, should both appear one on the left one on the right, it should have a neat animation
and when you pick up a second on the space for it opens up to make it clear, you can swap them around cleanly and everthing, and
dragging the media from one to the other makes them also swap seamlessly, even when putting media from the peronal bar onto the room
bar. the personal bar can also play videos which if clicked on a small icon in the personal bar, you can see the video too in a unique
window with settings that make sense here, such as to add to room, annotate, etc interacting with the rest of the sites functions"

## What he is trying to achieve
Two things on at once that never get muddled: what I share with a room, and what is mine. Each has its own place, I can see at a glance
which is which, and I can throw media between them by hand without a menu or a break in playing.

## His answers (box)
2026-12-16:
- Getting a plucked bar back: "just dragging like windows": no special home key. The 2026-12-17 words add the opening space: a carried
  bar near the foot opens its slot, and letting go there docks it.
- Two bars: ROOM BAR (called STREAM BAR before) = rooms only, synced. PERSONAL BAR (called MUSIC BAR before) = your own music and
  anything you play outside a room. Both can show at once, each placed and sized on its own.

2026-12-17:
- Media dropped from the personal bar onto the room bar with other people there: **"Swap if you run it (Recommended)"**. The host, a
  crown holder, or you alone: the two trade places at once, yours plays for the room from the same second and the room's goes to your
  personal bar. Anyone else's goes to the back of the room's queue, and the bar says so.
- Both playing: **"Both, with two volumes"**. Both are heard together, each bar with its own volume. This replaces "one thing plays at a
  time" (`whoGivesWay`, his list 4 item 5) BETWEEN the two bars only. Inside one bar it still holds: a new item replaces the old one.
- ANNOTATE: **"Notes and drawing"**. Timed notes (press ANNOTATE, the video pauses, type at that second; marks along the time line; a
  press jumps there; private or public, like book highlights), then a pen to draw on the paused picture, shown again at that second.
  Notes first, pen after. Both need a database change: his typed OK, asked separately with the migration described.

## What exists (read before building)
- `app/components/MusicPlayer.tsx`: ONE bar. `StreamStrip` (the room) or `DockedBar` (music); `app/lib/watch/stream-bar.ts` `musicFor`
  swaps them. Reserved height `--bottom-bar`, key place `--music-key-left`. `BarUpNext.tsx`, `StreamBarKeys.tsx`, `useBarPlay.ts`.
- `app/components/MusicPlayerProvider.tsx`: the one sound player. **A room's SONG rows also play through it** (its `stream room` part,
  about line 192). Two bars sounding at once therefore needs a second sound player for one of them: the main trap of step 2.
- `app/lib/audio/room-screen-sound.ts`: `whoGivesWay`, used by `MusicRoomKeeper.tsx`. `PlayerTv.tsx` and `SoundGraph.tsx` read it too.
- `app/components/FloatingPlayer.tsx`, `app/lib/ui/floating-player.ts`: the site's one video layer. It never reloads when it moves; it
  has the clock, the kept place (`placeOf`), orders (play, pause, seek, volume) and which players take orders (`takesOrders`).
- Step 1: `app/lib/ui/bar-drop.ts`, `app/components/BarDrop.tsx` (drag, prompt, TO BAR key, `data-bar-drop`).
- Rooms: `playNow` in `app/lib/watch/supabase-watch-repository.ts` starts at 0; `writePlayback` carries `positionSeconds`.
- Windows that drag, resize and remember size and place: SPEC-dock.md step 3. Book highlights (colour, note, private or public): the
  `book_reader` migration and `ReaderPage.tsx`, the pattern for notes.

## Behaviour
**How many bars show**
| What is in use | What shows |
|---|---|
| Nothing, or only one of the two | One bar, full width, as today |
| Both | Two half bars along the foot: PERSONAL on the left, ROOM on the right until he swaps them; the order is remembered |
| The second starts | The first slides and narrows into its half while the second slides in from its own edge (about 220 ms) |
| One ends or is put away | The other widens back; put away means hidden, not stopped, and the dock's PLAYER shows it |
| Too narrow for two halves (under 1000 px) | One bar with the switch key, one sound at a time (Luke, 2026-12-17: "on the squished aspect ratio like this i think it should remain a switch only"); a phone keeps today's one bar |

"In use" = a track, a video or a queue on the personal bar; an open room on the room bar. Each bar always carries its name.

**Moving the bars**
- Pick a bar up by its name strip: it lifts and follows the pointer, and an outlined empty space stays open where it will land. Carried
  over the other half, the other bar slides across at once, so what he sees is what he gets. Let go over a space: it docks there. Let go
  anywhere else: it floats there like a window, resized by its left and right edges (width only, see the ruling below). Esc while carrying puts it
  back (and, for a bar lifted by the keyboard, Esc on its name does the same).
- **Ruling, 2026-12-18 (coordinator-1218; Luke can overrule it here, in this one place):** a BAR resizes by WIDTH ONLY, by its left and right edges
  (narrower and wider also on the keyboard), and its top and bottom edges are not grabbable. Why: a bar's height is its fixed three-line frame
  (name and keys, the display, the transport keys), so a taller bar would only add empty space or clip its keys. The PERSONAL SCREEN, the
  personal video window of step 5, resizes BOTH ways like the other windows.
- **2026-12-22 (Luke: "continue with all work", after he could not find how to move or resize a bar):** a bar is picked up by any empty part of it,
  not only its name (keys, the time line, the volume, links and fields keep their own job; with both bars up the display still carries its media to
  the other bar), and the hand cursor shows where. The edges are 16 px wide (a docked bar's, 10 px just inside it, in a margin it keeps free) with a line drawn along them when
  pointed at or focused; pulling a DOCKED bar's edge in lifts it into floating at the new width in one move (width only, never off-screen, the same
  least width; Esc leaves it docked; the keyboard has the FLOAT key and SHIFT with LEFT or RIGHT). The words for the keys on screen are for the keyboard
  only (`:focus-visible`, or a key pressed on the name), and stand over everything while they show.
- **The keyboard, 2026-12-23 (Luke: "One Tab stop per bar"):** TAB comes to a bar once, on the key the keyboard last stood on there (PLAY the
  first time), and the next TAB leaves it. The ARROWS walk its keys, round and round; ENTER and SPACE act. A slider keeps LEFT and RIGHT for its
  value, and UP or DOWN walk on from it. On a docked bar's name, SHIFT with LEFT or RIGHT swaps the two (the arrows alone walk). A FLOATING bar's
  name and its two edges are Tab stops of their own, so their arrows still move and resize it. The words for the keys stand above the bar while
  the keyboard is in it (`app/lib/ui/bar-roving.ts`, mock drive `scripts/drive-keyboard-order.cjs`). The arrows walk only when TAB brought the
  keyboard there: after a click they stay the page's, as before (a book's pages). THE DOCK is one stop the same way (Luke, 2026-12-23: "Dock as one stop
  too"): OS first, then the key last stood on.
- A `⇄` key on each bar swaps the two without a mouse. Places and sizes are remembered like the other windows'.
- With every bar floating, the foot's reserve is released and the dock sits where it would with no bar.
- Never under the top bar, never off-screen after a resize.

**Moving the media** (drag a bar's picture or title; the same choices sit on a key for the keyboard)
| From, to | What happens |
|---|---|
| Any media card, only one bar up | The missing bar's space opens beside it while you carry, named, so it can take the drop |
| Any media card, a bar | The step 1 prompt: QUEUE or PLAY NOW |
| Personal to room: alone, host or crown | They trade at once, each at its own second. The room bar shows UNDO for 8 seconds |
| Personal to room: anyone else | Goes to the back of the room's queue; yours carries on; the bar says ADDED TO THE ROOM'S QUEUE |
| Personal to room, the room has nothing on | It moves over; the personal bar goes on with its own queue |
| Room to personal: alone, host or crown | They trade, as above. Nothing on the personal bar and others present: a copy comes over and the room plays on (default, not his words) |
| Room to personal: anyone else | A copy comes over from the same second; the room plays on |
| Something the other side cannot play | Nothing moves; the bar says why and offers OPEN |
| The room refuses, or the connection is lost | Both bars stay as they were and it says so; never half a swap |
| Signed out | Personal works; the room bar says LOG IN TO ADD |

"The same second" needs a player that says its time (the site's own files, YouTube, Vimeo). Others start from the top and the bar says so.
The room's picture and the personal one are different players, so a swapped video reloads once: the old one keeps playing until the new
one is ready, then they change over.

**Sound:** each bar has its own play, volume and mute, remembered separately. Players that take no volume order (PeerTube, Internet
Archive, media servers) say USE THE PLAYER'S OWN VOLUME instead of showing a dead slider. A video that starts by itself never unmutes a
bar he muted.

**Video on the personal bar**
- The personal bar plays video. Its picture runs small and live at the left of the bar, and is the icon to press: the video opens in its
  own window, without reloading; closing the window puts it back in the bar and it plays on. Sound-only items show their cover instead.
- Risk said once: YouTube asks that its player stays visible and at least 200 by 200, so a tiny one bends its rules and may stop working.
  Fallback: for YouTube the small picture is the still, and closing the window pauses it.
- Pressing a video card in MEDIA still plays in your room (his choice, 2026-12-05). The personal bar gets it by drag, TO BAR or PERSONAL.

**The personal video window** ("PERSONAL SCREEN", working name): drags, resizes and remembers its place like the other windows.
- Along its foot: play, back and forward 10 s, time line with note marks, volume, speed (where the player takes it), FULL, PIP.
- Keys: ADD TO ROOM (WATCH IN ROOM when in none), ANNOTATE, QUEUE, like, add to a list, DISCUSS (a post with the video and the second
  filled in), DETAILS, SOURCE, BKG. All are the site's existing keys, never second versions. A key the item cannot use is not shown.

## Steps (each its own commit, proved on mock data, pushed on the coordinator's word)
1. DRAG TO THE BAR. **Live (2026-12-16).**
2. TWO BARS DOCKED: both show, the opening animation, swapping by drag and key, two sounds with two volumes (a second sound player, so a
   room's song and your own music can both play). The old one-bar swap key goes.
3. PLUCK, FLOAT AND RESIZE either bar; the opening space; docking again; memory.
4. MEDIA BETWEEN THE BARS: the whole table above, with UNDO; the missing bar's space opening for a carried card.
5. VIDEO ON THE PERSONAL BAR and its window, every key but ANNOTATE.
6. TIMED NOTES on videos (database, his typed OK first).
7. THE PEN (database, with step 6's OK if described together).

## Rules
Tokens only; every theme; no artwork from code (the TV mark and existing marks are there); desktop first; reduced motion = no slide, the
bars change places at once; focus ring visible; everything the mouse does has a key. No database change for size memory (prefer the
existing `user_modules.choices` pattern the dock used); if one seems needed, stop and ask. Do not break the dock's steps (SPEC-dock.md).
