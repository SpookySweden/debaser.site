# FORUM AND MEDIA CARDS: report (2026-12-23)

Branch `claude/forum-media-cards`: BOARD CARDS and ONE CARD, each its own merge, on the newest `main`. Not on `main`, not live.
What each one shows and does is in its own report (`docs/lanes/board-cards/`, `docs/lanes/one-card/`); nothing of that changed.

## The join
- `main` had changed none of the two branches' files except `docs/STATE.md`, where both sides' lines were kept.
- `KinoSources.tsx` and `WebMediaRow.tsx` were not touched. No migration, no database change, no new artwork.

## One thing made stricter (privacy)
A document's or a recommendation's card kept its answer until the page was reloaded. If the owner took the document back in the
meantime, a reader who had opened it could open the post again and still read its first lines. Now both are asked for again each time
the post is opened; only a book's answer, the same for everybody, is kept. The mock recommendations are also told who is reading,
so they can't answer as the account before (the Supabase ones ask the session itself).

## Privacy, each road with a claim in `drive-board-cards`
| Road | What is seen |
|---|---|
| Somebody else's private document, signed in or signed out | GONE, OR NOT OPEN TO YOU; its words are nowhere in the page |
| Signed out with the post still open | nothing of it left |
| Taken back by its owner, post opened again | nothing of it (new claim, seen red before the fix) |
| A recommendation for one person, its sender signed out | nothing of it (new claim, seen red before the fix) |
| A recommendation that isn't this reader's | the same one line |
| A reader's own book file | no card at all |
| A closed row | asks for nothing, reads no document |

What was browsed, BROWSER's finds and the reader's own YouTube: `drive-one-card` holds that nothing private is asked of anybody.

**A private document's title** still shows in its comment thread's own title and strip on the board. That is `main` today, Luke's
choice of 2026-11-13 (`app/lib/docs/forum.ts`), so it was left; the card itself never says it.

Left as they are, both small: signing out in another tab doesn't reach a card already open in this one (`main` does the same with an
open document); a recommendation's picture is loaded from the address its sender gave, now from the board too, as
`/recommendations` and letters already do.

## Proof, on this machine
- `npm run verify`: passes.
- `drive-board-cards` 52 of 52, `drive-one-card` 74 of 74, `drive-same-card` 48 of 48, `drive-for-you-cold` passes,
  `drive-phone-reading --foryou-only` 5 of 5, `check-thread-thing` passes. The drives ran on a built mock site.
- `drive-see`: `roomkeys` 16, `lenses` 91 (a mock dev server; its other parts were not run).
- MEDIA's own cards against `main`'s: the same, letter for letter (130 compared).
- `checks:changed`: 126 of 129. The three reds are red on untouched `main` in the same way: `check-floating-player`,
  `check-starfieldplus-descent`, and `check-owed-renders` ("S1: 8 EP" is missing from a KINO row. `WebMediaRow.tsx` last changed
  in the VIDSRC commit 62b7e6e8, the likely cause; left for the session working on that file).
- It also says FULL RUN DUE, because this machine has never had a full run. The whole suite was not run.
- A review by a helper that hadn't seen the reasoning, privacy first, and again after the fix: 0 must-fix.
- Pictures made again (`after-*`, default and SIGNAL, 1440 wide) and looked at beside the old ones: nothing lost. FOR YOU shows some
  other picks, because its order changes by the day.

## For the coordinator, read-only
1. **The live database's rules.** As TEST ACCOUNT A, open a post about a private document of TEST ACCOUNT B, then the same post
   signed out: both must say GONE, OR NOT OPEN TO YOU. In SQL, a `select` only: the policies on `docs`, `recommendations` and
   `recommendation_items` in `pg_policies` should be "docs read by who may", "recommendations readable by sender, recipients or
   anyone if public", "recommendation items readable with it", and "guests stay out".
2. **Real covers.** On the ACTIVITY tab, open a book post and a MEDIA post: the cover stands whole in its box. On DISCOVER, FOR YOU's
   lanes, and in BROWSER the MEDIA tray: real thumbnails, none stretched.
3. `[ SEE ]` on a MEDIA post's card, with an account that has BROWSER. Not proved: `capture` with `audit`, and measured contrast.
