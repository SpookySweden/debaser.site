---
name: batch
description: The DEBASER_OS coordinator's recipe for taking in one or many requests from Luke at once - cards on the board, free-model routing, lanes, scouts, question rounds, the batch report. Use when Luke sends a list or several requests, says "batch", or whenever the coordinator turns a request into work for other sessions.
---

# Taking in a batch

Rules behind it: `docs/sessions.md`, "Batches". This is the order of work for the coordinator's INTAKE turn (the turn
Luke's own message starts: the only one in which lanes can be started) and the turns after it.

## 1. Cards (minutes)
- One card per request, split where one message holds several: write them to a JSON file with the Write tool (his
  words exactly, never on the command line), then `node scripts/board.cjs add --file <file>`. Fields: `title` (plain
  English, what he will see), `words` (his, with the date), `size` S/M/L, `lane`, `state`.
- Already answered? `docs/decisions.md`, the SPECs (`node scripts/ctx.cjs <topic>`) and the board itself
  (`node scripts/board.cjs list --all`): a request he made before joins its old card instead of a new one.
- Where it lives: `node scripts/free-models/code-map.mjs find "<the request>"` per card (free models, seconds). Use the answer to pick the
  lane and to see two cards landing in the same files: those go to the same lane, in order.
- Risky or likely to cause trouble later? Say so to him now, before building (core.md).

## 2. Lanes (same turn)
- `node scripts/board.cjs lanes` shows who already works where. Reuse a working lane: message it its new cards.
- Start one session per lane that has cards and no builder (`brief` skill; the lane brief lists its cards by id, the
  files the lane owns and the scout-first rule). Models: Sonnet for `quick`, docs and routine tooling; Opus for M and L;
  Fable only for the few hardest; Haiku agents for bulk edits. At most six lanes working at once.
- L cards with no SPEC: interview him first (`interview` skill) and write the SPEC; the card waits in `question`.
- Set each card: `node scripts/board.cjs set <id> state=queued lane=<lane> session=<id>`.

## 3. Question round (as soon as the scouts report, about 15 minutes in)
- Lanes send their questions from scouting all their cards. Gather them, drop what a decision already answers, and ask
  him in rounds of up to four (`interview` skill), the most blocking first. Relay each answer word for word to its lane
  and onto the card (`set <id> note="LUKE, <date>, to ...: ..."`), and `state=queued` again.

## 4. Every turn after (a report, a message, his next words)
1. `node scripts/board.cjs` and `git fetch -q origin && git log --oneline -5 origin/main`, then the served commit. The
   board and git are the truth; a message is a hint to look.
2. A card says `live`: check the commit is on main and served, then `state=done` (the lane does this itself when it can).
3. A lane is out of cards: give it queued S cards from `quick`'s overflow in its own area, or let it archive.
4. Tell him only what changed, in what he will see; the whole board when he asks or a batch ends.

## 5. The batch report (when every card is done, backlog or question)
Per card: what he will see, how it was proved, what wasn't. Then: which lanes and models ran, what the free models and
the gaming PC carried (`npm run ask -- ledger`), what waits on him, what went to `backlog`. Update `docs/STATE.md`.

## The first turn of a day
Read `I:\DEBASER\sessions\night\<date>.json` (the night shift: whole check suite, bug hunt) and
`I:\DEBASER\sessions\coordinator-notes.md`; make a card for each real failure before taking new requests.
