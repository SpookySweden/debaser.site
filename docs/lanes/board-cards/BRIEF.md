# BOARD CARDS: a post about a thing shows the thing (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). Its forum is where everything made on the site meets: people's posts, and threads that hang from a book, a document, a recommendation, a video. Luke, the owner, doesn't write code, has poor eyesight and judges by looking.
**His words (2026-11-13):** "make sure more things hook back into the forum as posts and tidy up the formatting ... interconnected usability and visibility / readability / comprehensiveness / expression and personalisation". The review written for that request (`docs/site-review-2026-11.md`, "Two fixes to how posts look") proposes **rich cards for every kind of thread**: "A thread about a book shows the cover and READ. A lore page shows its first lines and OPEN. A recommendation shows what was recommended and links back. A highlight shows the quote in a quote block." On 2026-11-17 he asked to "continue to follow up with the entire rest of the vision" (`SPEC-forum-v2.md`, 14A). The rest of that list is live; this one isn't.
House rules: `AGENTS.md`, `.claude/rules/core.md`, `.claude/rules/frontend.md`, `docs/design.md`.

# What he will see
He opens a post on the board and, above the words and replies, sees what it is about: a cover, a title, a line, and one key that opens it. Today a reader's book thread opens onto nothing but its replies.

# What is there (checked on `main`, 2026-12-22)
`app/components/ForumThreadCard.tsx`, the open post's body (about lines 455 to 500): a stream's record, a MADE row, a beat box song (`[ OPEN SONG ]`) and a document's announcement (its first lines and `[ OPEN DOC ]`) are drawn as what they are. Everything else is `PostText`, plain words. `ThreadSubjectRow.tsx` draws the strip of an item's own thread (`ON ...`).

| The thread | How to know it | Today |
|---|---|---|
| A reader's book thread | anchor id `book:<person>:<bookRef>` (`bookThreadAnchor`, `app/lib/books/types.ts:148`), made with an empty body | a title and replies, no cover, no way to the book |
| A highlight in it | a reply made by `highlightPost` (same file): the quote in quotation marks, the comment, `READ IT THERE: <address>` | three lines of plain words |
| A public recommendation | anchor id `recommendation:<id>` (`app/lib/recommendations/address.ts:13`) | the message only; nothing of what was recommended, no way back |
| A document's or lore page's thread | anchor kind `doc` (`docAnchor`, `app/lib/docs/forum.ts`) | the name as a link |
| A MEDIA item's thread | anchor kind `web` | the name, `[ OPEN ↗ ]`, no picture |

# What to build
1. **One small card**, `app/components/ThreadThing.tsx`, and one pure reader, `app/lib/forum/thread-thing.ts`, that says from a thread (or a reply) what thing it is about, or nothing. The card: a picture box, the kind in a word, the title, one or two lines, one main key. The same height and the same places for every kind.
   - BOOK: cover, title, author, `[ READ ]` where the reader can open it (`isReadable`), else the book's page.
   - RECOMMENDATION: the first three things in it by title and kind, `+ 4 MORE` when there are, `[ OPEN IT ]` to `recommendationHref`.
   - DOC or LORE: its first lines, `[ OPEN ]`.
   - MEDIA: its picture, source and kind, its page on MEDIA, and the keys it has today.
2. **A highlight** as a quote block: the quote set apart, the reader's comment under it as their words, `[ READ IT THERE ]` as a key. A reply that only looks a little like one stays plain words.
3. The card stands in the OPEN post. A closed row stays exactly as it is, but for one small word for the kind, in the look of the `♪ MP3` chip already there.

# Rules that matter more than the look
- **Nothing is read until the post is opened.** A board of 20 closed rows makes not one request more than today. An open post's answer is kept for the visit.
- **Each reader's own access decides.** A document, a book copy or a recommendation the reader can't open is never shown, not its lines, not its picture: the card falls back to today's strip. Read through the site's own repositories, never round them. Nothing private in an address or a log.
- Gone, hidden or slow: one plain line, no hole that jumps when it comes. The box holds its room while it is read.
- Pictures through the frame the site has (`media-card/MediaThumb.tsx`, used as it is) and only from where the site already takes them. The kind marks already exist; draw none.
- An address in somebody's post is their words: only the site's own addresses become a key, matched whole, as `docLinkIn` does.

# Files
Yours: the two new files, `ForumThreadCard.tsx`, `ThreadSubjectRow.tsx`, `CommentNodeCard.tsx` (the quote block only), `app/lib/forum/mock-repository.ts` or its seeds if mock data has no such thread, and your check and drive.
Read, not edited: `useWebItem`, `/api/web/book/info` (as `ProfileShowcase.tsx` line 85 uses it), `useRecommendationItems` (`app/lib/recommendations/store.ts`), the docs repository. Not yours: `media-card/` (`claude/one-card`), `app/globals.css` and the themes (`claude/theme-observatory`), the phone's forum (`app/components/phone/`), GALLERY, the newswire, any database table. If the numbers you need can't be had without a database change, leave that kind out and say so.

# Traps
- `isItemOwnedThread` treats a thread with an empty body as the item's own. A book thread has an empty body but belongs to its reader: see what the title and credit say today, and keep them.
- A book's ref has several shapes (an Open Library work, an Archive book, a reader's own file, whose address nobody else can open): `backLinkOf` in `app/lib/books/copies.ts` knows which way back is safe.
- `PostText` reads bold, links and tags in a post. A comment inside a highlight keeps them.
- The same card is drawn on profiles and in the FORUM window: look there too.

# Proof
- `Temp/check-thread-thing.cjs` for the pure reader: each kind, each shape of book ref, a highlight with no comment, a quote holding quotation marks and blank lines, near misses that must stay plain words, an outside address that must not become a key. Each claim seen red on a planted fault first.
- `scripts/drive-board-cards.cjs` on mock data: open each kind and press its key; a closed board makes no new request (count them); a document the reader may not open shows nothing of itself; a slow answer moves nothing under it; no sideways scroll at 1440 and in the narrow FORUM window; one look at 390. Plants: a request for a closed row; a private document's line shown.
- `check-forum-v2`, `check-profile-threads`, `check-forum-window-render`, `drive-forum-v2`, `npm run checks:changed`, typecheck, lint, tokens, build. One check: `npm run checks -- --names x.cjs`; without `--names` the whole suite runs. Browser drives on GitHub's computers: `node scripts/fleet.cjs NAME --os windows -- "node Temp/run-mock-drive.cjs scripts/drive-board-cards.cjs"`.
- `ui-ux-auditor` over the card; a fresh-eyes review by somebody who hasn't seen your reasoning, asked above all what a reader could see that isn't theirs, 0 must-fix left.

# To Luke first
A new look on the board: pictures before and after of each kind, in the default theme and SIGNAL, 1440 wide, in `docs/lanes/board-cards/`. Look at them yourself. Nothing ships before his yes.

# Done
A commit for each kind, so one can wait while the others go. Branch `claude/board-cards`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database, draw no artwork. Red twice for the same reason: stop and say so. A line in `docs/STATE.md`.
The last commit's subject says **BOARD CARDS READY**. Your last message: the sha; what each kind shows now; the pictures' paths; each check and drive with its result and the plants you saw red; any kind left out and why; what isn't proved.
