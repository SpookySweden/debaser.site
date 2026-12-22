---
name: brief
description: The DEBASER_OS template for starting another Claude session (a builder, a reader, a fresh coordinator) - the brief's shape, worktree and file ownership, notes folder, proof and report. Use whenever about to call start_session, write a *-brief.md, or hand a task to another session.
---

# Writing a brief

Rules behind it: `docs/sessions.md`. A brief is the only context the new session has, so it carries Luke's words and
the decisions; it points at files instead of copying them.

## Before starting it
- Its own worktree (`use_worktree: true`) unless it only reads. Check no running session owns the files you will give
  it (`coordinator-notes.md`). Up to 10 builders at once (Luke, 2026-12-05): SERVER has 32 GB, the gaming PC takes the
  heavy steps first.
- The lightest model that can do the job (Luke, 2026-11-28: "new tasks need to be started in lighter models where
  possible"; the split of 2026-12-10): pass `model` to start_session. Haiku for spelled-out bulk edits; Sonnet for most
  building; Opus for hard 3D and physics, tricky bugs and code reviews; Fable only for a THINKER design session
  (`docs/sessions.md`, "Thinkers"; its brief skeleton: `I:\DEBASER\sessions\thinkers\README.md`). A card
  Luke starts himself inherits the coordinator's model: switch it with `set_session_model` as soon as it starts. Say in
  the report to Luke which model each session got.
- Write the brief to `I:\DEBASER\sessions\briefs\<task>-brief.md` first, then start the session with a short prompt that
  names that file and repeats the goal, so nothing depends on the message alone.
- Every task has a card on the board (`node scripts/board.cjs`; the `batch` skill): set its `lane`, `session` and
  `state=queued`. `I:\DEBASER\sessions\coordinator-notes.md` keeps only what the board can't: worktrees, files owned.

## The template (`<task>-brief.md`)

```
STATE: working

# <TASK NAME> (<area>; <one line of what Luke will get>)

## Luke's words
<date>, <where: typed to the coordinator / in a box>: "<exact words>"
<later words that widened or narrowed it, each dated>

## What he is trying to achieve
<two or three lines: the goal behind the words, the one rule behind his examples, and how it serves the greater goal in
`I:\DEBASER\sessions\GOAL.md`; marked as a reading, so the builder can question it>

## What it means
<numbered list: what Luke will see when it is done, in plain English>

## Fixed (already decided; don't reopen)
<decisions with dates and where they live: SPEC section, docs/decisions.md line, earlier answers quoted>
<plan-and-wait or not: small items from his lists need none; SPEC FIRST items interview, write the SPEC, wait for OK>

## Cards
<the board ids this session works, in order: `R1130-07 <title>` each. Scout every M and L card before building the
first (files, SPEC lines that answer it, the REUSE CARD from the `reuse-first` skill, risks, proof, questions for Luke):
one page each in `I:\DEBASER\sessions\scouts\<id>.md`, questions to the coordinator at once. Set your card as you go:
`node scripts/board.cjs set <id> state=working`, `review`, `live commit=<sha>`, `done`; `question` or `blocked` with
`waiting=...` and take the next card>

## Free models
<which routine parts go to them (`.claude/rules/core.md` "Use everything"): the reading and mapping first (`fm_find`,
`fm_map`, `fm_explain`), which drafts (`npm run fm:drafts`: docs, tests, repetitive edits, simple fixes), failed logs
explained before you read them (`npm run fm:drafts -- why <log>`, which falls back to the hosted
`node scripts/free-models/why.mjs <log> --command "..."`); a free first read of the diff before the push line
(`npm run ask -- prereview [range]`, in the background: about 3 min); every report ends with
`npm run ask -- ledger --line --caller <LANE>`; and "nothing" only with the reason>

## Heavy steps (the card: `docs/sessions.md`, "The heavy-step turn"; copy these lines into every brief)
1. A red-first proof is ONE call: one script runs red, green and every planted bug.
2. After a red run, re-run only what failed (`--only`); the whole drive or `checks:changed` runs once, at the end.
3. Two red runs of the same step: read the log (`npm run fm:drafts -- why <log>`) before a third.
4. Scratch scripts live in the worktree's `Temp/<group>/` (`git add -f` once), never the session scratchpad: a
   scratchpad path can't go to the PC.
5. One real command per call: no `node -e`, no `bash -c` chains.
6. A step under a minute with no browser, build or dev server: `--light`.
7. One drive shape: `node Temp/run-mock-drive.cjs scripts/drive-<x>.cjs`, pictures under `Temp/` (copy them out after).
8. Claim only when drives must share one server, 10 minutes at most.
9. A timing script: `--alone`, in git, with a time limit of its own. It never holds a machine for more than 15 minutes.
10. Ask for the push word BEFORE verify:clean; then fetch, rebase, verify:clean, push with no pause. The STATE line
    rides in the next push, never alone.

13. Test steps go to the fleet (`node scripts/fleet.cjs`), and you never pay to wait: `docs/sessions.md`, "The fleet, and never
    paying to wait", rules 1 to 8. Hand over and stop at about 250k of conversation.

## Files you own
<paths or folders; everything else is read-only for you. Shared files (app/globals.css, shared checks): your own
block and assertions only>

## Read first
docs/STATE.md, <area rule file>, <the SPEC sections and docs that matter>, `node scripts/ctx.cjs <topic>`

## Proof
<how it will be proved: which checks, which local drive on a mock server, what `npm run read` should find live; any
live step and why nothing local can prove it>

## Report
- Hand-over: `I:\DEBASER\sessions\handovers\<task or lane>-handover.md`, the `handoff` skill's shape, a section per
  card, kept current as items land.
- Questions for Luke: to the coordinator (<id>), ready to ask (`interview` skill). Never the box yourself.
- End of every turn: first line = what is now live (commit); then what Luke will see, how it was proved, what wasn't.
- When done (Luke, 2026-11-27: "check to see when the work is done and archive yourselves"): archive yourself
  (`archive_session` "self") only when ALL hold: pushed and confirmed live, nothing uncommitted in your worktree;
  hand-over `STATE: done`; your final report SENT to the coordinator by message first; nothing waits on Luke or another
  session, and no side session of yours is working. Turn your own Remote Control off first
  (`mcp__ccd_session_mgmt__set_remote_control` "self" false), or the archive is refused. Otherwise stay idle and list
  what is open (`docs/sessions.md`, "Archiving when done").

## Limits
No database writes, deletes, DNS, tunnels, keys or security settings without Luke's quoted OK. Don't edit
`G:\gane-conductor`; don't touch or extend the shadow-books feature unless this brief is about it (2026-11-14).
"Remove X but keep the code" means the code stays, unreferenced or switched off, with a one-line comment (2026-11-14).
```

## The `background` field of start_session
Two or three sentences: DEBASER_OS is Luke's comic companion site on SERVER; he doesn't write code and judges by
looking; read docs/sessions.md; the notes folder `I:\DEBASER\sessions`; which lanes are working on what nearby.

## A fresh coordinator
Brief: "You are the DEBASER coordinator. Read docs/sessions.md, docs/STATE.md and
I:\DEBASER\sessions\coordinator-notes.md, run `node scripts/board.cjs`, then carry on from the board and the notes' NEXT list. You plan, brief, track and ask Luke; you don't build. First moves: `detach_session` "self",
then `set_pinned` "self" true, so you are top-level and never archived." No worktree. Then the old coordinator detaches
every live session it started, tells each the new coordinator's full id, unpins itself, turns its Remote Control off and
archives itself (docs/sessions.md, "Keep the tree flat", 2026-12-05).
