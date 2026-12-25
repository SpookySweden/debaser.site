# SPEC: UP NEXT, YOUR YOUTUBE in queue search, and suggestions that learn from more (Luke, 2026-11-28)

Status: agreed with Luke. Steps 1 (2026-11-28), 2, 3 and 4 (2026-11-29), AUTOPLAY, step 6 (thumbs) and step 7 (the bigger algorithm) and step 5 (the reader, 2026-11-30) built; step 8 live in extension 0.9.5 (2026-12-01, dff56ef4), step 9 in 0.9.6 (2026-12-01). Each build step below is its own push.

## What Luke asked for (2026-11-28, typed to the coordinator, word for word)
"add your youtube to queue search and start a new research project to first alter the algorithms efficiency, by drawing from more
sources such as history and web activity gotten with the extension or elsewhere through the sight or elsewhere, and then an "up next"
feature, do research on the best and most addictive and satisfying up next strategies for content, for now ensure the up next format
matches, so video book or audio from one to another, with audio be sure to separate audio books, podcasts and music etc, take not of
what comes from a series, with episodic series only being reccomended as an episode one such as from internet archive, but shows like
regular show or gumball or serial kind of shows its okay to reccomend from any episode like from kino tmd youtube internet archive or
elsewhere, take everything else into account with the up next algorithm and the main algorithm, for now up next will present three
options once the queue in a stream has ended. each option can be rated thumbs up or thumbs down or no rating for neutral"

"tmd" is TMDB, where KINO's films and shows come from.

## Luke's answers (2026-11-28, in the box, relayed word for word by the coordinator)
| About | His answer | What it means |
|---|---|---|
| Series: which unstarted shows start at episode one | "Like I meant (Recommended)" | Shows where one story runs on start at episode one (or your next unplayed one); shows like Regular Show or Gumball may offer any episode; a key flips a show. |
| Autoplay | "Wait for a press (Recommended)" | **Replaced 2026-11-30** (see AUTOPLAY under Rules). Was: nothing starts by itself. |
| Which web activity feeds suggestions | "Ordinary tabs too" (the option said: also what you watch in normal Edge tabs; needs new extension work, and the site would keep much more about you) | BROWSER's media pages, and media watched in ordinary tabs. |
| YOUR YOUTUBE in queue search | "Also Watch Later" (the option said: liked, subs, playlists plus the extension reading Watch Later and history from youtube.com; later, breaks when YouTube changes) | Two stages: the Google link now, the extension later. |
| Thumbs down | "Never, and less like it (Recommended)" | That one is never offered again and similar ones come a bit less; thumbs can be seen and undone. |
| Live room with others | "Each their own" | Everyone sees a different three, made for them. |
| The name | "Picks get UP NEXT (Recommended)" | The three options are headed UP NEXT; the QUEUE window's UP NEXT tab is renamed QUEUE. |
| Where | "Bar and reader too" | Stream rooms; the player bar stops and offers three when its queue runs out; three books when you finish reading one. |

## What you'll see
1. **YOUR YOUTUBE** as a source key in a stream's queue search: your liked videos, new videos from channels you follow, your own
   playlists; typing narrows them. Not linked: a LINK YOUTUBE key there. Later, with the extension: Watch Later and your watch history.
2. **A stream room** whose queue ends: the black screen shows **UP NEXT** with three cards (picture, title, who made it, one line
   saying why, a key to play or add it, thumbs up, thumbs down). The BOOKS / VIDEO / MUSIC keys stay.
3. **The player bar** whose queue runs out: it **stops** and shows the same three above the bar. This replaces "the bar carries on
   down the shelf when up-next is empty" (SPEC-rooms-queues.md:164): music no longer goes on by itself.
4. **The reader**, when you finish a book: three books.
5. With AUTOPLAY off, nothing starts until you press; with it on (it starts on), the first card counts down ten seconds and plays
   (replaces "Nothing starts until you press", 2026-11-30). Neither thumb pressed means no opinion; pressing a lit thumb again takes
   it back.
6. The QUEUE window's **UP NEXT** tab reads **QUEUE**.
7. FOR YOU and MEDIA's feed get better informed (step 7).

## Rules
### AUTOPLAY (Luke, 2026-11-30)
His words: "also the up next feature doesnt seem complete as per my request, can you look into the things it missed, for example i see no rating
feature and im not sure if it integrated the large scale algorithm accomodations i was asking for, i also need up next to have an auto
play option."
Asked in the box how it should work, his answer: "Switch, countdown, on (Recommended)". It replaces "Wait for a press" and the
Out-of-scope "Autoplay" of 2026-11-28.
- An `[ AUTOPLAY: ON / OFF ]` key on the UP NEXT box. It starts ON and follows the account (a key in `user_settings.settings`; no
  database change).
- On: the first card counts down ten seconds, then is pressed as if by hand. Any press or key anywhere on the page, or the close key,
  stops it for that ending.
- Only where a press would PLAY, on the device that plays the room (in a live room: the host's leading device). Never for a guest or
  somebody without a crown in another person's room.
- Only for an ending you were there for: nothing starts by itself on opening a room or a page that had already run out.
- It counts only while its card is in sight (not a folded window, not under the canvas).
- **It goes on** (Luke, 2026-12-24: the cards stopped coming after a few videos). What a thing is, is asked while it plays, and
  what comes after is looked for in its last 20 s. A slow or failed answer is asked again within the two minutes, never kept as
  "nothing". If the first pick's press fails or what it put on will not play, the second is pressed, then the third. With
  nothing to show, the cards' place says why, with `[ LOOK AGAIN ]` (a press: nothing then starts by itself).
- PLAY FOR YOU, repeat and following are unchanged (no cards).

### The three cards
- **Same format as what just ended:** video, music, podcast, audiobook or book. Never mixed.
- **Three different jobs:** CARRY ON (next episode, next in the series, same maker; for books the same author), LIKE THIS (close to
  the last few plays), SOMETHING ELSE (your wider taste, a maker you haven't just had).
- **Never offered:** another format; something that can't play (or, for books, can't be opened free in the reader: no
  borrow-only or link-only books); a thumbed-down thing; a BARR'd song; anything played or finished in the last 30 days (CARRY ON
  may offer the next unplayed one).
- **Order:** the last play counts most, then the few before it, then long-term taste, thumbs, what usually follows what in your own
  history; makers you've just had a lot of come lower.
- **Fewer than three good matches:** show fewer. None: the screen, bar or reader is as it is today, minus nothing else.
- Cards are worked out once per ending and don't reshuffle while you look. They go when something is queued or played, or on a
  close key.
- **No counts** stored or shown (likes, views, ratings). No Claude call per person. YouTube plays in its own visible player.
  Nothing is downloaded.

### When the queue does not "end"
PLAY FOR YOU running, a repeat switch on, or following someone else's listening: no cards. Internet Archive, PeerTube and friends'
servers never report "ended" (SPEC-rooms-queues.md, "ended"): press NEXT and the cards appear.

### Live rooms ("Each their own")
- Each person's three are worked out in their own browser from what the room played and their own taste, and shown only to them.
  Why-lines may name their own history, because nobody else sees them.
- Picking a card does what ADD does in the queue search today (with a crown it queues; without, it waits on your own list). Others
  see what you added, never why. Once something plays, everyone's cards go.
- Guests: three made from the room's plays only, no thumbs.
- Your own room's screen and the player bar never show two sets: the room screen if it is open, otherwise the bar.

### Which format
One pure function over a queue entry or track: `podcast:` = podcast; `audiobooks:`, Archive `librivoxaudio` / `audio_bookspoetry`,
or "audiobook" in a title = audiobook; site songs, Openverse audio, Archive `etree` / netlabel collections, YouTube's Music
category = music; a text in the reader = book; anything else on screen = video. Audio that can't be told: only from the same maker
or source, never a guess.

### Story, or any episode (first match wins)
1. The person's own choice for that show (the flip key, remembered).
2. The source's label: a podcast feed's `itunes:type` (`serial` = story order, `episodic` = any; Apple's words, the reverse of how
   Luke said it); TMDB type Miniseries = story; TMDB keyword "anthology", or Reality / Talk / News / game genres = any.
3. Short western cartoons (Animation with Comedy, Kids or Family, about 15 minutes or less) and plain sitcoms = any.
4. Otherwise story order: a wrong guess that way spoils nothing.

A story show not started: episode one. Started: the next unplayed episode. A lone video titled "Episode 7" of an unstarted story
show is not offered. Audiobooks are always story order. No source says "stand-alone" outright, so step 3 will sometimes be wrong
(and Regular Show and Gumball have a few multi-part stories); the flip key is the fix.

### Thumbs
Up: more like this (the weight of MORE LIKE THIS). Down: that thing is never offered again, and its maker and words count a little
against (much less than SHOW LESS). Seen and undone in a list on the account's PRIVACY tab. ERASE MY HISTORY clears them too.

Built (2026-11-30, `app/lib/watch/up-next-thumbs.ts`): `[ UP ] [ DOWN ]` under each card's key (art slots `mark-thumb-up`,
`mark-thumb-down`, words alone until his drawings land); none for a guest; pressing one stops AUTOPLAY's countdown; PAUSE
HISTORY does not stop a thumb (it is a press of its own). A maker or title word leans by which way most of its thumbs point,
within the ending's format; CARRY ON's next episode stays first. No "few words" column: the words come from the title (the
table is what he was asked about and said yes to). Feeding FOR YOU and MEDIA's feed is step 7.

### Where candidates come from
The rest of the series (`app/lib/watch/series.ts`; KINO seasons only where a playable copy exists), the podcast's own feed,
LibriVox, the same maker on the same source, the saved stream, YouTube's "next to this" (`app/lib/web/youtube-related.ts`), YOUR
YOUTUBE, site songs; for books Gutenberg, Standard Ebooks and free Archive scans. Live look-ups run only near an ending.

## Database (each needed Luke's typed OK when its step came; 1 and 2 were **made** 2026-11-30 (2: Luke, "Yes, add it (Recommended)", migration `browser_media_suggests`), 3 not yet)
1. **Your thumbs** (new table `up_next_ratings`, step 6). One line per thing you rated: whose, which thing (its id or address),
   its format, title, maker, a few words, up or down, when. Only you can read or change it. No rating, no line. At most 2000 (the
   oldest go). Cleared by ERASE MY HISTORY and with the account. Mock and Supabase repositories both.
2. **One switch** (a yes/no column on `user_history_settings`, step 7): may BROWSER's media pages feed your suggestions. Starts
   on. Nothing else changes.
3. **Media watched in ordinary tabs** (new table, say `tab_watches`, step 8). One line per thing played: whose, its address, the
   page's title, which site, seconds played and its length, first and last time. Only you can read it. Deleted after 90 days, at
   most 2000, with a list and a CLEAR key, cleared by ERASE MY HISTORY and with the account.

No change for HISTORY (`user_plays`), BROWSER's history, likes, queue adds or reading places: read as they are. Story/any choices
are kept in the browser (a table only if Luke asks for them to follow him). Watch Later and YouTube history stay in the browser.

## Build steps (one push each, in this order)
1. **YOUR YOUTUBE in queue search.** A source key (`app/lib/watch/blank-screen.ts` `QUEUE_SOURCES`, `QueueSearchFilters.tsx`,
   `StreamQueueWindow.tsx` `find()`), using the link that exists (`app/lib/web/youtube-mine.ts`, `youtube-link.ts`,
   `use-your-youtube.ts`). New: keep the videos of his playlists (read today only to count channels). No database. First check that
   linking works on debaser.site (not re-checked since the move).
2. **The two rules** (format; story or any) as pure code with checks, plus reading podcast `itunes:type`, TMDB's type and keywords
   (never its votes or popularity) and the Archive's `collection`. Nothing visible.
3. **UP NEXT in stream rooms** (`WatchRoom.tsx` `moveOn`, where the queue's end writes the black screen), and the tab renamed QUEUE.
   No database, no thumbs yet.
4. **UP NEXT on the player bar** (it stops instead of walking the shelf).
5. **UP NEXT in the reader** (a finish is already detected: `app/lib/books/reading-places.ts` `finishedAfter`). **Built 2026-11-30**
   (`up-next-books.ts` pure, `use-up-next-books.ts`, `ReaderPage.tsx` + `ReaderUpNext.tsx`): finishing a book while the page is there
   puts up to three free books under the page (CARRY ON = same author, LIKE THIS = the title's words, SOMETHING ELSE = your book
   taste), found through BOOKS' own search: a Project Gutenberg copy, a library's free Archive scan, or a Standard Ebooks
   edition (added 2026-11-30, board card R1130-01, Luke: "Yes, add it"); never borrow-only or link-only, and never the
   finished book again in its other edition. Same cards, thumbs and taste as step 7. The key reads [ OPEN ]; AUTOPLAY's
   countdown only OPENS the first card's book (never a download beyond opening it).
6. **Thumbs** (database 1, after the typed OK) and /privacy.
7. **The main algorithm** (database 2) and /privacy. **Built 2026-11-30** (`up-next-taste.ts` pure, `up-next-learned.ts` reads; plays,
   skips, finishes, replays, follows, song likes and BARR, thumbs, BROWSER's video and music pages behind the PRIVACY switch;
   feeds UP NEXT's order, FOR YOU's lanes and MEDIA's feed, each format its own; stream rooms tell a finish when the screen
   reaches the end; "queue adds" count through the plays you chose yourself: an add never played is not counted):
   - read HISTORY (`user_plays`): finished, skipped within 30 s, replayed, what follows what. Today nothing suggesting reads it
     (`app/lib/web/use-feed-signals.ts`), and stream rooms teach no skips or finishes;
   - thumbs, song likes and BARR, your own queue adds;
   - BROWSER's history, **media pages only** (`app/lib/seeing/history.ts`): for "already seen" and interest from titles;
   - taste kept per format (music taste is not video taste).
8. **Later, extension: media watched in ordinary tabs** (database 3, after the typed OK; /privacy in the same push).
   - Media sites only: YouTube, Internet Archive, Vimeo, Bandcamp, Twitch, SoundCloud, and the PeerTube servers the site reads.
     Not other sites: they would carry no media worth learning from and would collect far more about a person.
   - Only when something actually plays for 30 seconds or more: address, title, seconds, length. Never a page's words, comments,
     anything typed, cookies, or a private (InPrivate) window.
   - **Off for everybody** until turned on by a press on the extension's own page, in each browser, with the plain words; the
     browser asks for those sites in its own box. Switched off the same way, or from debaser.site.
   - An extension version of its own, agreed with whoever holds BROWSER and the extension then (Edge first).
   **Built: extension 0.9.5** (2026-12-01, dff56ef4): `extension/tabwatch.js`, `extension/watch.js`, table `tab_watches`; drive
   `scripts/drive-see-tabwatch.cjs` (mutants `unnamed`, `typed`).
9. **Later, extension: Watch Later and watch history in YOUR YOUTUBE.** The extension reads youtube.com in your own signed-in
   browser, **on a press** (never in the background), and hands the list to debaser.site's page; kept in the browser for a week,
   not on the server. Try it on youtube.com before building on it. /privacy in the same push.
   **Built: extension 0.9.6** (2026-12-01): `extension/youtube.js` (Watch Later and history, first page of each, at most 200; a page
   it can't read says so, never an empty list), LET IT READ YOUTUBE.COM on the SITES page; drive `scripts/drive-see-youtube.cjs` on a
   pretend youtube.com (mutant `guess`). Not tried against the real youtube.com from a signed-in browser by the builder: Luke's first
   press is the first real read.

Steps 8 and 9 are separate from each other.

## What /privacy must say (drafts; the builder checks them against what was really built, and updates CHANGES' date)
- Step 1: the YOUR YOUTUBE section says today it reads which channels your playlists' videos are from; it must also say the videos
  themselves are listed for you in queue search and stay in your browser for a week.
- Step 6: "Your thumbs: what you rated up or down on UP NEXT, with its title and maker, is kept on your account, read by you
  alone, to choose what is suggested to you, until you take it back or erase your history."
- Step 7: "What you play (your play history) is also used to suggest things to you." And: "Pages from video and music sites in your
  BROWSER history (YouTube, the Internet Archive, Vimeo, Bandcamp, Twitch, SoundCloud, PeerTube) are used to suggest things to you.
  Other pages are never used. A switch on your PRIVACY tab turns this off."
- Step 8: "MEDIA IN ORDINARY TABS is off until you turn it on in the DEBASER extension, in each browser. While it is on, when a
  video or sound plays for 30 seconds or more on those sites in any tab, its address, title, how long you played it and its length
  are sent to the site and kept on your account for 90 days, read by you alone, to suggest things to you. Nothing else on the page
  is sent, and no other site is looked at. The site's owner, who runs the server, and its backups hold them too." The existing
  extension lines ("acts only on sites you add...", "Never a page in an ordinary tab", "It tells debaser.site...") must be
  rewritten so nothing contradicts this, and the line about asking YouTube what it shows next to videos "you liked or played here"
  must cover videos played in tabs if they are asked about.
- Step 9: "If you press READ WATCH LATER AND HISTORY, the DEBASER extension reads those two lists from youtube.com in your own
  signed-in browser. They stay in your browser for a week and are not stored by the site."

## Proof
- Pure checks (`Temp/check-up-next*.cjs`), each seen to fail first: formats never mix; an unstarted story show is never offered
  mid-way; Regular Show-shaped data may offer any episode; a thumbed-down thing never returns; fewer than three shows fewer.
- Local dev server on mock data: a queue ends, three cards, a press plays it, nothing plays unpressed with AUTOPLAY off; the bar stops; a finished
  book offers three.
- Step 6 and 8: one short live check with TEST ACCOUNT A and B that neither reads the other's lines.
- Each push: `npm run verify`, `checks:changed`, capture + audit, deploy-status, `npm run read`. Desktop first; 390 wide only
  not broken.
- Not provable here: whether the picks are good. That is Luke's eye after a few weeks.

## Risks (told to Luke or to be said once)
- The player bar no longer carries on by itself (step 4).
- Ordinary-tab media and YouTube's lists mean the site and extension know much more about a person. Off by default (tabs), on a
  press (YouTube).
- Reading youtube.com will break when YouTube changes its pages, and may be against its terms. Fallback: your own playlists
  through Google's API. Google's API gives no app Watch Later or watch history.
- The Google app is in testing mode: listed testers only, permission asked again about weekly (docs/youtube-link-setup.md).
- Story or any episode is partly a guess.
- Few people and a small saved stream: "like this" can be thin without live look-ups, which add a second or two.

## Why built this way (research, 2026-11-28; read as search summaries, not full papers)
- Autoplay is the best-measured way to keep people watching (about 17 minutes longer sessions in a
  [76-person Netflix study](https://arxiv.org/html/2412.16040v1)). Luke chose to wait for a press (2026-11-28), then asked for a switch (2026-11-30).
- Watch time isn't satisfaction: [YouTube](https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/) and its
  [next-video ranker](https://research.google/pubs/pub49380/) weigh likes and surveys too; ranking only for engagement can leave
  [regret](https://pubsonline.informs.org/doi/fpi/10.1287/mnsc.2022.03683).
- Variety goes with people staying ([Spotify](https://www.cs.utoronto.ca/~ashton/pubs/alg-effects-spotify-www2020.pdf)); the
  familiar is liked until it [wears out](https://arxiv.org/pdf/2505.03568): hence three different jobs.
- A small site needs no machine learning: "near what you just played" methods
  [hold their own](https://arxiv.org/pdf/1803.09587) against neural ones.
- Thumbs get used ([Netflix](https://about.netflix.com/en/news/goodbye-stars-hello-thumbs)).
- [Apple's podcast show type](https://help.apple.com/itc/podcasts_connect/en.lproj/itcb54353390.html) labels story order.

## Builder's defaults (Luke was told they stand unless he says otherwise)
- Thumbs are text keys with art slots (`SpriteSlot`, `app/lib/ui/art/`) for his own drawings; code draws no icon.
- A YouTube video in its Music category counts as music (check the category number with `videoCategories.list`).
- ERASE MY HISTORY also erases thumbs and show choices.
- Fewer than three good matches: fewer cards.

Added while writing this, not yet seen by him: the ordinary-tab switch starts off; BROWSER's media-page switch starts on;
YouTube's lists are read on a press and kept in the browser only; PLAY FOR YOU, repeat and following show no cards; the room's
"UP NEXT ::" chat line (`WatchRoom.tsx`) and the keys' explanations that name the tab are reworded (QUEUE, NEXT).

## Out of scope
(Autoplay was here until 2026-11-30: see AUTOPLAY under Rules.) Learning from other people's private history; machine-learning models; per-person Claude calls; any site outside the
media list; page words from ordinary tabs; downloading media; showing counts; drawn thumb icons (his to draw).

## Also read before building
SPEC-recommender.md, SPEC-history.md, SPEC-rooms-queues.md, SPEC-stream-queue.md, SPEC-stream-series.md, SPEC-kino-sources.md,
SPEC-books.md, SPEC-seeing-machine.md (decisions 61, 64, 73, 74), `.claude/rules/media.md`.
