# SPEC: movable player bars, two bars, drag-to-bar (Luke, 2026-12-16, Lane 2)

## Luke's words
"the player bar needs to be able to be plucked from its position and resized and moved around the screen, you can even have
two player bars, one for the stream and one for music/non room listening, you should also be able to drag any media directly
to the bar to recieve a prompt to either queue it or play now"

## His answers (box, 2026-12-16)
- Build all three as one SPEC, in three steps.
- Getting a plucked bar back: "just dragging like windows": no special home key or snap rule; it is a window-like thing you drag
  and resize wherever you like.
- Two bars: STREAM BAR = rooms only (follows the room/stream you are in, synced); MUSIC BAR = your own music and anything you play
  outside a room. Both can show at once, each placed and sized on its own.

## What exists (read before building)
The music bar is `app/components/MusicPlayer.tsx` (reserved height `--bottom-bar`); `FloatingStageBar.tsx` and `StreamBarKeys.tsx` are the
stream side; `FloatingPlayer.tsx` is the video float (SPEC-floating-player.md); windows already drag, resize by any edge and keep size
and place per account (SPEC-dock.md step 3, `size memory`); `BarUpNext.tsx`, `useBarPlay.ts`; queues in SPEC-music-queues.md; the dock sits
above the bar (SPEC-dock.md). Board card R1202-12 (THE DOCK) is marked working but its session is not live: do not break its steps.

## Steps (each its own commit, proved on mock data, pushed on the coordinator's word)
1. DRAG TO THE BAR. Any media item (MEDIA rows and cards, catalogue files, search results, forum/profile embeds that have a playable
   item, the dock's MEDIA window) can be dragged onto a bar. On drop a small prompt in the site's style asks QUEUE or PLAY NOW (keyboard
   reachable: Tab/Enter/Esc; a "send to bar" key on the card does the same for touch and no-mouse use, since drag alone is not enough).
   Which bar takes it: a music-bar drop goes to music; a stream-bar drop goes to the room's queue ("In a room already: a new video goes to
   the back of the queue", SPEC-floating-player.md). Items a bar cannot play say so plainly. Uses each item's existing play and queue calls
   (`useBarPlay`, the queue half), never a second playback path.
2. FLOATING BAR. The music bar can be plucked from the bottom edge by its title strip and moved anywhere on screen, resized by any edge
   like the windows, remembered per account and across devices like the other pop-ups' size memory. Dragging works like a window (no
   snap-home rule beyond what windows do). While floating, the bottom reserve (`--bottom-bar`) is released and the dock sits where it
   would with no bar. Stays clear of the top bar; never off-screen after a resize (clamped).
3. SECOND BAR. The room's stream gets its own bar (STREAM BAR) beside the MUSIC BAR; both can be plucked, moved and sized alone; either
   can be put away. Rooms keep their sync rules; the music bar never plays a room's stream.

## Rules
Tokens only; every theme; no artwork from code; desktop first (a phone keeps today's bar until Luke says); reduced motion respected;
focus ring visible; no database change beyond what step 2/3 need for size memory: if the memory needs a new column or table, stop and ask
Luke for his typed OK first (prefer the existing `user_modules.choices` pattern the dock used).
