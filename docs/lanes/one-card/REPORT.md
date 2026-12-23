# ONE CARD: report (2026-12-22)

**Waits for Luke's yes. Nothing is on `main` or live.** Look at the pictures first: each `before-` has an `after-` of the same name.

| | default theme | SIGNAL |
|---|---|---|
| FOR YOU, top | `after-for-you-default.png` | `after-for-you-signal.png` |
| FOR YOU, further down | `after-for-you-lower-default.png` | `after-for-you-lower-signal.png` |
| FOR YOU, dots open (no before) | `after-for-you-dots-default.png` | `after-for-you-dots-signal.png` |
| BROWSER's MEDIA tray | `after-tray-default.png` | `after-tray-signal.png` |

The coloured blocks stand in for real thumbnails: the test machine can't reach YouTube's pictures.

## What changes for Luke, the less good parts too
- FOR YOU's five lanes are four cards across at 1440. To give them the width, SONGS and BOOKS moved from beside MEDIA to below the video lanes. With nothing to go on yet, SONGS still comes first.
- NOT FOR ME is one press further: the card's dots, then `[ ⋯ ]`, then the choice.
- These cards leave out the age ("1 mo") so the channel and source can be read. A channel name over about 15 letters is still cut (the whole of it on hover), and sooner on a LIVE card.
- A reason has three lines and is cut after that; WHY THIS has all of it.
- The tray shows about three finds at a time in a tall window, where it showed six: every one is now big.
- The phone's DISCOVER page draws the same FOR YOU, so it has the cards too.

## What each key does, before and now
| Where | Before | Now |
|---|---|---|
| MEDIA | title: to it on the map | title and picture: the same |
| FROM YOUR YOUTUBE | title: YouTube, new tab | title and picture: the same |
| LIVE NOW | title: on in your room | title and picture: the same |
| BOOKS | title: the book's page | title and picture: the same |
| FROM YOUR BROWSING | title: opens in BROWSER; PLAY or QUEUE beside the facts | title and picture: the same; PLAY or QUEUE on the picture |
| All five | `[ ⋯ ]` under the reason | `[ ⋯ ]` behind the dots, with every choice it had |
| Tray | picture: the place the top line says; PLAY and QUEUE under it | picture and title: the same; PLAY and QUEUE on the picture |
| Tray, dots | none | PLAY, QUEUE and TO BAR |
| Tray, a find that can't be sent | its reason, no keys | the same, on the same card |

A find can be dragged to the stream bar. The music bar refuses it in words: it plays only the site's songs and Archive files by their own ids, and a page's find has none. FOR YOU's picks are not draggable, as their rows weren't.

## Proof
On the final code (`46fe5d0`; only this report came after):
- `drive-one-card`: 74 of 74. `drive-same-card`: 48 of 48. `drive-for-you-cold`: passes. `drive-phone-reading --foryou-only`: 5 of 5.
- `drive-see`: `roomkeys` 16, `lenses` (the tray's part) 89.
- MEDIA's cards compared with `main`'s, menus shut and open: the same, letter for letter (130). Tag Station's nine cards and the profile's book: the same.
- On GitHub's computers: typecheck, lint, tokens, build, and the 112 of 114 affected checks they can judge: all pass (run 51129668373). `check-build-trace` was not judged anywhere; `check-floating-player`: see below.
- Two reviews by agents who hadn't seen the reasoning. Three must-fix found and mended: a feedback press that couldn't be taken back, channel names cut, reasons cut. They were not asked again after the fixes; the drive holds all three.

Faults planted, each seen red: a find that can't be sent with a dead key; QUEUE playing instead; the picture ignoring the remembered place; WHY THIS lost; NOT FOR ME doing nothing; the why-line gone; the title going nowhere; a browsed thing asked about; small keys; Esc not shutting the dots; seven finds first; uneven reasons; an answer that moves the cards; a feedback press forgotten; an answer hidden under the dots; names cut by the age; a drag that sends nothing; an outbound address nobody checked.

## Not proved, or worth knowing
- Real thumbnails, real accounts and the live site: mock data only.
- A book with no cover, and an Internet Archive video, now ask our own server the questions MEDIA's card always asks (a cover; how many episodes). The rows didn't. They carry catalogue ids only. Nothing from BROWSER, from what was browsed or from the reader's own YouTube is in any request but its own picture's, as before.
- `drive-see`, part `browsing`, stops at "the room key starts on + QUEUE" on MEDIA's feed. It stops there on `main` too. With that one line loosened in a throwaway copy the rest passes (13), FOR YOU's lane included.
- `check-floating-player` fails the same way on `main`.
- Files touched outside the brief's list: `FeedbackKey.tsx` (a press can be taken back after the dots were shut) and `MediaCardFrame.tsx` (a place's own `data-` names). MEDIA, Tag Station and the profile draw exactly what they did.
