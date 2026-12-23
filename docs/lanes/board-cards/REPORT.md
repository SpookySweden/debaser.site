# BOARD CARDS: what was built and what was proved (2026-12-22)

Branch `claude/board-cards`. Nothing is on `main`: Luke decides from the pictures here (`before-*` and `after-*`, default and
SIGNAL, 1440 wide). They use made-up posts, and flat grey tiles stand where a cover or a video's picture goes.

## What an open post shows now
- **Book:** cover, title, author, `[ READ ]`; an audiobook or a single edition gets `[ OPEN THE BOOK ]`.
- **Highlight in it:** the quote set apart, the reader's words under it, `[ READ IT THERE ]`.
- **Recommendation:** its first three things by title and kind, `+ 4 MORE`, `[ OPEN IT ]`.
- **Document or lore page:** title, first two lines, `[ OPEN ]`.
- **MEDIA item:** picture, title, source and kind, maker, `[ OPEN ]`, `[ OPEN ↗ ]` (and `[ SEE ]` for whoever has BROWSER).
- **A closed row:** one small word for the kind.

## Choices Luke may want to know
- Something gone or private keeps the card's box and says `GONE, OR NOT OPEN TO YOU.`, never which. The brief also said "today's
  strip"; the strip is still above it.
- A book read from somebody's own file gets no card: nobody else can open it.
- A lore page's closed row says DOC, its open card LORE: the live thread doesn't store which it is.
- The recommendation card has no title line: the post's title is the recommendation's.
- Most of these threads stand on the ACTIVITY tab; recommendations with a message stand on the FEED.

## Proof
- `check-thread-thing.cjs`: 17 claims, 16 planted faults, each seen red.
- `drive-board-cards.cjs`: all passed. Seen red: a card on closed rows, a private document handed out, an answer kept after
  signing out, a card that grows when its answer comes.
- Typecheck, lint, tokens and build pass. On GitHub 8 of 8 groups of affected checks passed, before the reviews' last fixes; the
  checks nearest the change, the drive and the build were run again after them.
- Red here and on untouched `main` alike: `drive-forum-v2.cjs` (its count of tabs and streams) and `check-floating-player.cjs`.
- Two reviews with fresh eyes: nothing a reader could see that isn't theirs.

## Not proved
- The live database's own rules (mock data only) and real covers: the pictures GitHub took with real ones can't be fetched from
  the cloud machine (run 51127599307, `job-5`, taken before the last fixes).
- `[ SEE ]` on the card, `npm run capture` with `audit`, and measured contrast.
