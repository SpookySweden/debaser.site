# How sessions are run

Read this when you are the coordinator or a session it started. It replaces the old notes-folder file
`luke-list-agent-rules.md` (2026-11-14 to 11-27, kept there as history): every rule of it that still holds is here,
in `.claude/rules/core.md` or in `docs/decisions.md`, with its date and Luke's words. Skills: `batch` (the coordinator
taking in several requests at once), `brief` (starting a session), `interview` (asking Luke), `handoff` (hand-overs and
status), `reuse-first` (finding what already exists before building).

## Roles
- **Luke** decides. He follows sessions in the Claude desktop app, often from his phone over Remote Control, by their
  task lists and end-of-turn reports.
- **The coordinator** plans, writes briefs, starts sessions, tracks them, asks Luke the questions and relays his answers.
  It does not build. It keeps one notes file (below) and `docs/STATE.md`'s "Sessions now" line current.
- **Builders** each do one task from a brief, in their own git worktree, editing only the files their brief gives them,
  and report back. A builder that needs another session's file asks that session (or the coordinator), never edits it.
- **Agents** (`.claude/agents/`) do contained jobs inside a session; at most 10 a session (`.claude/hooks/agent-limit.cjs`
  refuses the 11th). Which for what (moved from `.claude/rules/core.md`, "Delegating to agents", 2026-12-18):
  `code-reviewer` after larger work (the diff against the plan, fresh context); `test-runner` when a long log fails;
  `mechanic` (Haiku) for spelled-out bulk edits, then look them over; `ui-ux-auditor`, `seo-metadata-analyzer`,
  `api-performance-monitor`, `systems-researcher`: read-only reports.

## Notes: one folder, one shape
- **One folder since 2026-11-30: `I:\DEBASER\sessions`** on SERVER, outside the repo, the same path for every session
  whatever the app calls its "Shared notes folder" (that line is ignored): `board\` (one card per request, "Batches"
  below), `briefs\`, `handovers\`, `scouts\`, `night\` (the night shift's results) and `coordinator-notes.md`. Never only
  in a message: a note written anywhere else is a note nobody reads (2026-11-23: the paid fallback nearly didn't start
  because a hand-over was in the wrong folder; 2026-11-27 to 11-30: three app-named folders, and builders wrote in the
  wrong one twice).
- History, read-only: the app-named folders under `…\side-session-notes\` (`local_69ad3dc0-…` and `local_83ffacf4-…`:
  briefs, hand-overs and the coordinator's notes up to 2026-11-30). `heavy-step.cjs` and its locks stay in
  `local_4199eda8-…`: that path is in every brief.
- Names, so nothing is hunted for: `<task>-brief.md` (from the coordinator), `<task>-handover.md` (the builder's living
  status and hand-over, one file per task, kept current as items land), `<task>-report.md` (a long finding), and the
  coordinator's own `coordinator-notes.md`. Drafts of SQL: `<task>-<what>-draft.sql`.
- Every brief and hand-over starts with one line: `STATE: working | waiting on Luke | waiting on <session> | done`.
- The hand-over shape is in the `handoff` skill (it replaced HANDOFF.md, 2026-11-27). `docs/STATE.md` holds what is true
  for the whole site; the hand-over holds one task's progress. git log is the truth for what landed.

## The coordinator
- **Keeps:** the board ("Batches" below) for every request, and `I:\DEBASER\sessions\coordinator-notes.md` for the rest: who is running (name, id, lane, worktree), what each waits on,
  Luke's open questions and his answers word for word with dates, and what is next. Newest at the top; anything older
  than a week that no longer matters moves to the bottom under HISTORY. It keeps this current as it goes, so a restart
  loses nothing.
- **Delegates:** all building, reading of long files and checks. It reads reports and hand-overs, not code.
- **Restart (Luke, 2026-11-27: "Auto-shrink", at "300k tokens"; raised 2026-12-18: "overide the higher priority override
  and set the autocompact to 1m tokens now"):** every session on this repo is compacted automatically when its
  conversation nears 1,000,000 tokens (`autoCompactWindow` in `.claude/settings.json`; Claude Code compacts about
  33,000 under it, near 967,000; a model with a smaller window compacts at its own limit), and not while it sits idle
  (`idleCompaction: false`, same file). A running session keeps the window it started with: a change here reaches only
  sessions started after it (on 2026-12-18 the coordinator went on compacting near 268,000 after the file said 1M). The
  context hook reads the same setting, or the session's own last automatic compaction when that came lower, and warns
  100,000 before it (near 867,000; 45,000 before at 300k): bring your notes up to date now. After the compaction it
  tells the session to re-read `docs/STATE.md` and its own notes or hand-over before carrying on. Sub-sessions stay
  nested and keep reporting; it works over Remote Control. The cost: every reply re-reads the whole conversation (the
  first coordinator ran past 750,000 tokens, which is why it was 300k), so long sessions use more of the allowance;
  Luke chose the room. `/autocompact` typed in a session saves to the user's own settings, which this file outranks:
  change the number here instead (worktrees and Lane 2 get it when they rebase, and each session when it restarts).
- **Starting fresh instead** (a new day of work, or a compaction that lost the thread): write the notes, then start a
  new coordinator with `start_session` (fresh, no worktree), brief: "You are the DEBASER coordinator. Read
  docs/sessions.md, docs/STATE.md and <notes folder>\coordinator-notes.md, then carry on from its NEXT list." Running
  sessions still report to the old one until they finish, so each is told by message to report to the new one. The new
  coordinator pins itself; the old one is archived once nothing reports to it (Luke, 2026-11-27: "i need you to supervise
  them and archive them as soon as possible and then continue their work perfectly under this coorindator").
- **Keep the tree flat (Luke, 2026-12-05: "there are two cooridnators attatched under this one, the whole session system
  structure is a emss right now and for some reason the new method didnt keep it clean, fix this for me"):** a session
  nests under whoever started it, so each morning's coordinator, and every lane the old one started, sank one level
  deeper, and an old coordinator could not be archived without taking live sessions with it. So, at every hand-over:
  1. The new coordinator's first moves: `detach_session` "self", then `set_pinned` "self" true.
  2. The old coordinator, once it has handed over, runs `detach_session` on every live session it started. They become
     top-level and message the new coordinator from then on, and it tells each of them the new coordinator's full id.
     Then it unpins itself, turns its Remote Control off and archives itself (`set_pinned` self false,
     `set_remote_control` self false, `archive_session` self).
  3. The result: the sidebar holds one pinned coordinator with only its own lanes nested under it, plus the top-level
     lanes it inherited.

## Archiving when done (Luke, 2026-11-27, to the coordinator: "can you set it so that they and you check to see when the work is done and archive yourselves, along with the sessions under pc setup and sync, i want the coordinator to be the main session, along with the leftover cooridnator.")
- The sidebar is the one coordinator and whatever is still working (the old coordinator and PC setup were archived the
  same day, at his word: "supervise them and archive them as soon as possible"). Every other session archives
  itself (`archive_session` with "self") once its work is truly done, and only when ALL of these hold:
  1. Its work is pushed and confirmed live (`npm run deploy-status`, `npm run read`; docs-only work: pushed to
     `main`), and nothing is uncommitted in its worktree (archiving deletes the worktree).
  2. Its hand-over says `STATE: done`.
  3. Its final report has been SENT to the coordinator by message first (archiving ends the conversation, so the
     end-of-turn report can't be relied on to arrive).
  4. Nothing of it waits on Luke or on another session's answer, and no side session of its own is working.
  If any of these fails, it stays idle and its report lists what is still open.
- Remote Control first: the app refuses to archive a session while its Remote Control is on, and it is on by default
  (PC setup's own archive was refused for it, 2026-11-27). So the last two steps are: turn your own Remote Control off
  (`mcp__ccd_session_mgmt__set_remote_control` "self" false), then `archive_session` "self".
- Never archive a working session, or one waiting on Luke (2026-11-22: "make sure we dont close any of the working
  sessions"). The coordinator checks each report against git and archives a finished session that didn't archive
  itself. The coordinator pins itself: a pinned session is never archived, not even when a parent's archive takes
  its finished side sessions with it. Luke's memory file "Closing sessions" holds the same rule.

## Starting a session (the `brief` skill has the template)
- Its own worktree by default. A session that only reads may share a checkout. Two sessions never edit the same files;
  a shared checkout is used by one writer at most, and that writer commits only its own files.
- The brief gives: goal, Luke's exact words with the date, what is fixed, files owned, how to prove it, report shape,
  and the notes folder. A builder reads `docs/STATE.md` and its area's rule file, not every rule file.
- Big work: at most one heavy builder per area at a time, and few at once: SERVER ran out of memory with four heavy
  steps side by side (2026-11-27).

## Batches: board, lanes, scouts (Luke, 2026-11-30, on moving to the Ultra plan, typed to the coordinator: "now that i have ultra we can start seriously working at full scale, before i start with the batch requests however, i need the new workflow that incorporates the previous requests down patt")
The recipe is the `batch` skill; these are the rules behind it.
- **The board is the truth.** Every request of Luke's is one card: `node scripts/board.cjs` (cards are small JSON files
  in `I:\DEBASER\sessions\board`; `add`, `set`, `list`, `lanes`). The coordinator adds the card with his exact words; the
  builder that has it sets its state as it goes: `inbox` → `scouted` → `queued` → `working` → `review` → `live` → `done`,
  or `question` (waits on Luke), `blocked` (waits on a session or a machine), `backlog` (not now). Messages can arrive
  hours late, so anyone asking "where is X?" reads the board and git, never the order of messages. Nothing is built
  that has no card. Luke reads it at `/admin/ops` once FREE MODELS step 7 is live; until then in the coordinator's reports.
- **Sizes:** S = a few lines with an obvious proof (no scout, no review agent); M = one feature in one area; L = new
  architecture, several areas or a database change (SPEC first, as core.md says, unless he has already answered it).
- **Lanes.** A lane is one builder session that owns a named set of files for the batch and works its cards in order.
  The standing lanes follow the rule files: `frontend` (pages, windows, components, backdrops), `backend` (server and
  database), `media` (MEDIA, reader, UP NEXT), `browser`, `tooling` (scripts, checks, both machines, free models), and
  `quick`: every S card, wherever it lives, one small commit each, yielding a file to the lane that owns it when that
  lane is in it. A busy area is split into two lanes only with file lists that don't overlap (the scouts give them). A
  card that needs another lane's file asks that lane for the change. At most six lanes work at once (SERVER's CPU has 6
  threads, its memory 32 GB since 2026-12-04, and there are two heavy-step lanes); two sessions never share an area
  unsplit.
- **Why lanes are started at intake:** `start_session` works on a turn Luke's own message started, not on one a
  session's message started. So the coordinator starts every lane the batch needs in the intake turn and feeds later
  cards to the same lanes by message. A lane with nothing left archives itself.
- **Scouts before building.** At intake the coordinator asks the free models where each card lives (`node scripts/free-models/code-map.mjs find
  "<request>"`: seconds, no Claude usage) to pick its lane and see overlaps. Then each lane scouts ALL its M and L
  cards before building the first: the files, the SPEC lines and decisions that already answer parts of it, the REUSE
  CARD (`reuse-first` skill: what DEBASER already has, what exists outside, what custom code is left), the risks, how it
  will be proved, and its questions for Luke ready to ask. One page per card in `scouts\<id>.md`; reading goes to the
  free models and to read-only agents on a cheap model.
- **Questions come first, in rounds.** A lane sends every question its scouting found within its first minutes, not one
  at a time as it reaches them. The coordinator asks Luke in rounds of up to four, the most blocking first (the box
  holds the coordinator's turn until he answers, so few rounds). A card with an open question sits in `question` and
  the lane takes its next card: a lane never idles on Luke.
- **Explore cards.** When his request is open ("make it the best it can be") or a matter of taste, the builder makes two
  or three variants (behind a knob, or as shots from a mock server) and the coordinator shows him the choice in the box.
  That is the one case screenshots go to him.
- **Which model (Luke, 2026-12-10, "yes as above", decisions.md "The model split"; replaces 2026-11-30's "Fable for the
  hardest too"):** Opus 5.5 for the coordinator, hard 3D and physics, tricky bugs and every code review; Sonnet 5.5 for
  most building; Haiku for spelled-out bulk edits; Fable 5.2 only for THINKERS. The free models read and draft under all
  of them. The report says which model each lane got.
- **Thinkers (Luke, 2026-12-10):** enclosed design sessions, read-only on the repo, that write one design file and stay
  idle to be recalled. Two kinds: THINK <NAME> (Fable: what it is and how it feels) and SPLIT <NAME> (Opus: cuts a
  settled design into file-disjoint pieces, each with a ready brief, for builders at the same time). Rules and the index
  (read it before starting a new one): `I:\DEBASER\sessions\thinkers\README.md`, `INDEX.md`. `start_session` ignores
  a Fable id from an Opus coordinator: start it, `set_session_model` it, then `stop_session` and message it to carry on,
  because the turn already running finishes on the old model (2026-12-11).
- **Review.** M and L cards get one `code-reviewer` (Opus, fresh context) on the diff before the push; its real
  findings are fixed in the same card. S cards rely on their check.
- **Claude second opinion before a push line (R1202-09, Luke, 2026-12-02: "use every single one of these credits").**
  Before sending the coordinator a push line for an M or L card, run `npm run ask -- review <commit or range>` (Claude
  Sonnet on Luke's API credit, about a cent and a few seconds, saved to `I:\DEBASER\sessions\reviews\`) in place of
  spawning a `code-reviewer` agent; reproduce each point it raises, fix the real ones, and put the file's path in the push
  line. It is a draft and never blocks a push. Past $180 of the month's $200 credit `npm run ask -- ledger` prints a WARNING:
  tell the coordinator.
- **The night shift (Luke, 2026-11-30: "Yes, nightly when due (Recommended)").** While nobody works, the machines do
  what needs no judgement: the whole check suite on GitHub's computers when a push made it due, the code map, the changelog
  and the bug hunt (`SPEC-free-models.md`). Results land in `I:\DEBASER\sessions\night\<date>.json` (and on
  `/admin/ops`, NIGHT CHECKS). The coordinator's first turn of a day reads it and makes a card for each real failure, so
  daytime lanes never run the whole suite. "Due": no run on record, one a week old, one with a failure not red on
  purpose, or a push that changed something every check depends on; `checks:changed` counts the night's run.
  **Behind the lanes (2027-01-01):** it counts GitHub's running and waiting jobs first and begins only when 16 of the 40
  computers are left for it. A run of the whole suite is not sent by hand by day either: prove a change to it with 2 or 3
  checks (`fleet.cjs <GROUP> --checks check-a.cjs,check-b.cjs`), which takes the same road.
  **Not on the gaming PC (2027-01-01):** that day a run sent to it lost its line, the order to stop never arrived, and it
  went on unseen for seven hours. The checks GitHub can't judge (`scripts/fleet-home.json`: speed, the real database,
  the live site, SERVER) are named NOT JUDGED, never passed. A computer that gave no answer makes the night unfinished:
  no stamp, and it stays due.
- **A batch is done** when every card is `done`, `backlog` or `question`; the lanes have archived themselves;
  `docs/STATE.md` is current; and the coordinator's batch report says, per card, what Luke will see, how it was proved,
  what wasn't, and what the free models and the second machine carried.

## The free models: a swarm beside Claude (Luke, 2026-11-30, typed to the coordinator: "we can essentially have a swarm workforce well structured and intelligent")
The rule every session follows is `.claude/rules/core.md` "Use everything"; the design is `SPEC-free-models.md`. In short:
free models fan out (read, map, explain, draft), Claude decides and checks. The limit is review, not drafting. A brief
names what goes to them (`brief` skill, "Free models"), and a hand-over says what they did and what it saved. They never
commit, push, deploy, write to the database or touch artwork. The ask tool is the project's `.mcp.json` server
`free-models` (`fm_find`, `fm_map`, `fm_explain`, `fm_summarise`); the app may ask once to allow it, and `npm run ask`
works without it. One job at a time on the gaming PC's card: a question may wait up to 45 s for it, then moves on.
Free hosts (R1130-75, 2026-11-30): `fm_explain` asks the first two free models that may take it at once (the PC's card
and OpenRouter, for code that may leave the house) and takes whichever answers first, so it rarely waits on the card;
explain, summarise and question try OpenRouter second (1,000 free requests a day, counted in
`I:\DEBASER\free-models\openrouter-requests.json`; the filler borrows at most half, so 500 stay for sessions). A rate
limit sets one model aside (`benches.json`), not the whole host. The race costs: every raced `fm_explain` spends one
OpenRouter request even when the card wins, so sessions have about 500 a day (1,000 less the filler's half; more on a
day the filler takes less). When OpenRouter's day is used up the race pairs the card with Groq instead (1,000 a day, the
same half rule). Over about 5,500 tokens Groq is passed over. Only
`:free` ids and a top price of 0 ever go to OpenRouter; no paid credit anywhere.
A session's `free-models` server is started once, from the main checkout, and keeps the code it started with: a change
to `scripts/free-models/` reaches a session only when it reconnects that server or restarts (R1130-32, 2026-12-01: six
servers kept the old code; nobody restarts another session's). Meanwhile `npm run ask -- explain` from the worktree runs
the new code.
**Which tool for which job** (moved from `.claude/rules/core.md`, "Use everything", 2026-12-18; the rule stays there):
reading first, `fm_find` and `fm_map` (the code map: free, instant) before searching or opening files; `fm_explain` for a
long file or a failed log; `fm_summarise` for long text. Without those tools, or for a failed log: `npm run ask`,
`code-map.mjs`, `fm:drafts -- why` (`docs/commands.md`). Drafts of docs, tests, repetitive edits and simple fixes:
`npm run fm:drafts` (`docs/commands.md`); free models never commit. What they did and saved, for a hand-over:
`npm run ask -- ledger`.

## Questions and approvals
- Luke chose (2026-11-27): "Everything via coordinator". A builder never asks Luke itself. It sends the coordinator its
  questions ready to ask: each with 2-4 options, its recommendation first with one line of why, what Luke will see for
  each, and the SPEC or decision it touches. The coordinator asks Luke with the multiple-choice box (`interview` skill)
  and relays his answer word for word.
- A relayed answer counts as Luke's own word, database changes and deletes included, when the coordinator's message
  quotes it exactly, with the date and the question it answered: `LUKE, 2026-11-27, to "<question>": "<his answer>"`.
  A paraphrase or "Luke said yes" without that is not an OK: ask the coordinator for the quote.
- Ask rarely: when a safe, easily changed default exists, take it and say which in the report. Never ask what
  `docs/decisions.md`, a SPEC or the brief already answers.

## Messages between sessions
- Short and fixed in shape, so the first lines carry it (a message waits in a session's queue until its turn ends,
  sometimes an hour; a report is cut to its first 400 characters):
  `FROM <name> TO <name> | WHAT: <one line> | NEEDS: <answer, file, nothing> | DETAIL: <notes file path>`.
- Anything longer goes in a notes file; the message names it.
- A message never carries an approval of its own and never widens one: only Luke's quoted words do (above).
- A message can arrive hours late (2026-11-27: a question box waiting on Luke held the coordinator's turn for nine hours;
  three final reports landed after their senders had archived). "Queued" is not "read". Before saying something is or
  isn't done, look at git (`git fetch; git merge-base --is-ancestor <sha> origin/main`) and the hand-over file, not at
  silence or the order of messages.
- `start_session` is refused on a turn that another session's message or a notification started, and while Luke is on
  Remote Control: propose a card instead, which he starts with a click in the desktop app.
- End-of-turn reports start with what is now live (commit) in one line, then in plain English what Luke will see, how it
  was proved, and what wasn't. Never "should work".

## The fleet, and never paying to wait (Luke, 2026-12-22: "we need to make sure that we are way more efficient this time ... focus on efficiency and achieving the goal more so than anything else"; the same day: "i want to ensure i use it all before the end of the week ... cut down on that in a way that also makes the actual quantity of work getting done way larger")
**Test steps go to GitHub's own computers first.** The repo is public, so its Actions computers are free and unlimited:
40 at once (GitHub Pro, Luke, 2026-12-24; 20 before), 4 processors and 16 GB each, Linux or Windows, never paused by a game. Proved 2026-12-22: 588 checks,
typecheck, lint, tokens and a full build, 19 of 19 jobs green in 508 s; three browser drives side by side in 166 s.
- `node scripts/fleet.cjs <GROUP> --checks changed --shards 6 -- "npm run typecheck" "npm run lint" "npm run -s tokens" "npm run build && node Temp/check-build-trace.cjs"`
  is the whole proof of a change, 2 to 5 minutes. On a COMMITTED sha with nothing uncommitted it is a clean copy, so it
  counts as `verify:clean`. `--checks all` is the whole suite, spread over 24 computers by what each check took last time (`--learn` renews that list): 11 minutes on 2026-12-25, 32 the evening before with 12.
- Browser drives: `--os windows -- "node Temp/run-mock-drive.cjs scripts/drive-x.cjs"`, one job per drive, `--keep Temp/shots`
  for its pictures. Chrome is there; there is no graphics card (software drawing), so OMEGA looks go to the gaming PC.
- It sends HEAD plus changes to tracked files; a new file only when `--also` names it. **The branch and its logs are public**:
  never a key, never Luke's data, never a visitor's. `scripts/fleet-home.json` names the checks that stay home, and why.
- **A new check goes to GitHub unless it asks the real database or SERVER itself** (2026-12-22). `scripts/fleet-windows.json`
  names the ones that need Windows (PowerShell 5.1, `taskkill`, Windows paths): they share one Windows computer, one of
  the `--shards`. A name in both lists, or a name that has left the repo, stops the call. A check that asks the database
  keeps only those claims: what it reads from files or a mock store goes in a second file (`check-<name>-code.cjs`) that
  counts its claims with `Temp/claims.cjs` and fails at none.
- **A waiter that ends does not lose its run** (2027-01-01: the app restarted, every waiter ended at once, and the next send
  cancelled hours of work). The run is held 45 minutes: `node scripts/fleet.cjs --adopt <branch | run number | run address>`
  takes it over, with the same waiting, answer and `--keep` (the branch is printed when it is sent, and stands on the
  Actions page). After a restart, adopt before sending anything again: a new send of the same steps still cancels the old
  one. Past 45 minutes with nobody, the next send lets it go; a waiter stopped by Ctrl+C goes at the next send. To cancel
  one at once: `gh run cancel <number>`. A worktree has this rule once its branch holds it (rebase on `main`).
- **What stays home, through heavy-step:** the database, the live site, `.env`, SERVER's own programs, speed tests (never
  on SERVER: below), the graphics card. Nothing else waits in the home queue.
- 40 jobs is the account's limit: a lane asks for 6 shards, not 24, and only the train runs everything.

**What waiting costs (measured on the week of 2026-12-18, main account).** Waiting itself is free. Coming back is not:
every answer re-reads the whole conversation, and a conversation left alone too long is stored again at 40 times the price
of a re-read. A session's stored conversation lasts an hour; **a helper agent's lasts 5 minutes**. So:
1. **A helper agent (Agent or Workflow) never waits for a machine.** 166 times last week one waited 5 to 60 minutes and paid
   to load its whole conversation again: 13.6% of the week. A helper reads, writes code or reviews, and hands back; the
   session that started it runs the steps.
2. **One wait is one call.** Start the step in the background and end the turn, or block once on its result. No loop of
   looks, no `--who`, no `list_events`, no `tail` to see how it goes: 17% of the week went on answers that only waited.
   Every background step carries its own time limit, so that a wait can't last for ever (one lane slept 2.5 h on 12-20).
3. **One piece, one fresh session.** An answer in a conversation over 400k cost ten times one under 100k (35% of the week
   went there). Hand over and start fresh at about 250k or when the piece is live, whichever comes first.
4. **Don't wake a big session that has been idle over an hour for a small question** (4.6%): read its hand-over, and start a
   fresh one from it.
5. **No swarm for a status, a plan or a brief.** Rundowns, slates and plan checks by 6 to 12 agents took over a tenth of the
   week. The coordinator reads the notes itself. Swarms are for writing code in separate files, or for reviewing it.
6. **Builders are matched to what they own, not to a number.** 03:00 to 08:30Z on 12-19 took a third of the week while 30
   steps queued for two machines, and three updates went out. With the fleet the limit is separate files, not machines.
7. **Ship small.** A piece that is proved goes out alone, the same hour. Trains waited for their slowest passenger.
8. **Red once is information, red twice is a stop.** 39% of all steps came back red. After a red, read the log and re-run
   only what failed; no whole run until it is green.

**Cloud sessions** (`start_session` with `target: "cloud"`; about 4 processors, 16 GB, their own machine each) take whole
building lanes off SERVER; they use the weekly allowance like any other. Five of nine never pushed a branch on 2026-12-07, so
each brief says: push your branch within 20 minutes and after every step, prove with the fleet's commands in your own copy
(`npm ci`, then the checks by name), never push `main`. The coordinator looks at the branch once, at 30 minutes: nothing
there means it is stopped and given to someone else.

## Updates go live in bundles (2027-01-02; Luke's rule of 22 December)
The site is switched at most every 30 minutes (`scripts/host/bundle-wait.cjs`, beside the update on SERVER): each switch
is a few seconds of no answer, and there were 47 in one day. A push waits its turn and then goes with everything else;
`npm run deploy-status` waits 45 minutes and says when it builds (rebase on `main` to have that longer wait). **A mend of
something broken on the live site, on the coordinator's word:** make an empty file `G:\DEBASER-HOST\bundle.now`; the next
build goes at once and uses it up. Bundling off: `bundle.off` beside it.

## Speed tests: never on SERVER (Luke, 2026-12-22: "tbh im pretty sure the laptop can also do speedtests, we should keep them off the server entirely")
There are two kinds of speed question, and each has its machines:

| The question | Ask it | Where it runs |
|---|---|---|
| **Old against new** ("did my change make it slower?") | `heavy-step <GROUP> --old-new -- <command>` | the Google computer, then the gaming PC, then the laptop |
| **Fast enough?** ("is it under N ms?", "which DOT SIZE?") | `node scripts/omega-fast-enough.cjs <sha>`, or `--alone` | the laptop first, then the gaming PC; never the Google computer |

- **Is OMEGA smooth on the laptop? BEATS WITH NOTHING NEW, IN A REAL BROWSER, one sky open (the coordinator, 2027-01-02).** Node says only what makes them: a picture took 12 ms there and 16 in the browser, and "19 in 20 under
  18.5 ms in Node" was kept by a map that showed nothing new at 31 of 100 beats. How: `Temp/one-in-hand/laptop.cjs` with a page built at GitHub (the laptop can't build it). Counted where the picture is put on the canvas, in its own thread,
  against the screen's even beats. One page open at a time: a browser without a window hides none, and every open sky is worked out. GitHub's screens beat 64 times a second: 6 in 100 have nothing new there whatever one does.
- A speed step (`--alone`, `--old-new`, or a name heavy-step's words match: fps, frame, speed, warm, fast, timing...) goes to
  a worker or waits for one. It never falls back to SERVER: `--server`, `--force-server`, `--live` and a speed `--claim`
  are refused. Words matched but nothing is timed: `--not-speed`.
- **Both versions on one machine, always.** Never compare figures from two machines (GitHub's computers differ 1.75 times).
  Run the control (old against old) beside a verdict.
- A speed step must serve what it times itself: a drive that reads SERVER's dev server does not go to the Google computer.
- **OMEGA:** `node scripts/omega-old-new.cjs <old sha> [--control]` under `--old-new` (the web, a galaxy, a star, a world,
  the ground, the court round a giant hole, the fall into a galaxy; DETAIL HIGH). `omega-fast-enough.cjs` is the laptop's
  table (DOT SIZE 4, 5, 6 at DETAIL AUTO; `--browser` in headless Edge; `--control`); call it directly, it takes the
  laptop's slot itself. No check holds a speed limit on SERVER: check-cyclical-dive and check-starfieldplus-grand by
  their own switches, the other 41 through `Temp/speed.cjs` (`inTime(...)` round the limit; `CHECK_SPEED=off` leaves it out
  anywhere). A new speed claim goes through it too. A clock that proves what the code does (it gives up after 5 s) stays held.
- **The gaming PC: 15 minutes at most, and waiting work goes next** (the coordinator, 2027-01-01). A speed step still
  running on it after 15 minutes is ended there (exit 3, `CUT`), and `--max-min` over 15 is refused for one: cut a longer
  ride into pieces, each with its own line against itself. Between two rides a waiting build or job goes first, and the
  live site's build waits for the ride that is running (17 minutes at most) and never for the next. So a ride's queue may
  hear "goes first" and ask again; that is the rule, not a fault.
- **A verdict whose bar is the laptop rides on the laptop** (`--on laptop`), not on both.
- **The laptop is Luke's own** (the floor for OMEGA): one job at a time, only while plugged in and at 20% battery or more,
  nothing left behind, no setting changed.
- **GitHub's computers** are good enough for an old-against-new run in turns on one job when the difference you expect is
  over about 5% (two lanes' controls, 2026-12-22); a fixed limit in ms can't be judged there.

## The Google computer (GOOGLE-WORKER, 2026-12-22; Luke: "we have this now, use it")
One rented Linux computer in London (8 threads, 31 GB, no graphics card), paid by his free trial: **£229, ends 23 March
2027**. Nothing is charged unless he presses Upgrade; when the credit or the 90 days end it stops, and 30 days later its
disk is deleted: keep nothing there.
- **Wake and sleep:** the queue wakes it when a step wants it (`google-door.cjs wake` in the lane folder); it switches
  itself off after 15 minutes with no connection from SERVER; Google stops it after 12 hours. Running costs about £0.33 an hour, its disk £0.14 a day:
  about 6.8 running hours a day to the end date, unused hours carried over (the door refuses past that).
  `node "<lane>\google-door.cjs" status` says where it stands. A guard the queue runs (at most every 10 minutes) stops a
  running one when the budget is spent, the trial has ended, `google.off` is there, or it has run 8 hours on end.
- **Changing the queue:** the older lane tests time things on SERVER's turn: run them with
  `HEAVY_STEP_TEST_ALONE_ON_SERVER=1` (honoured only in a copy of the lane), and `lane-tests\speed\test-speed.cjs`.
- **It takes:** tsc, lint, tokens, verify, the checks that need no database or key, mock browser drives (software
  drawing) and old-against-new speed tests, one at a time. Never the database, the live site, `.env*`, a key, the graphics
  card, a GitHub runner or anything of Luke's outside the public repository.
- **The door:** SSH alias `google` (key `~/.ssh/debaser_google`), open to SERVER's home address only; the door script moves it
  when the address changes. SERVER signs in to Google with a certificate (`~/.ssh/debaser_google_wif*`, no uploaded key:
  his organisation forbids one) as `debaser-server`, which can only see, start and stop that machine, read its start-up log
  and move that one firewall rule.
- **Never:** Upgrade, a new or bigger machine, a raised limit, anything public, without the coordinator's asking Luke.
- **Off:** at once, a file `google.off` beside heavy-step. At Google: the two lines in
  `I:\DEBASER\sessions\handovers\google-worker-1222\OFF-AND-UNDO.txt` (it also undoes everything).

## The heavy-step turn (ONE AT A TIME ON SERVER, 2026-11-27)
**In one line** (moved from `.claude/rules/core.md`, "How to work", 2026-12-18; the rule to use the turn stays there):
SERVER runs two at once while it has 6 GB of memory free, else one, plus light steps beside them; the PC takes its full
slots (2026-12-04, Luke: "we can significantly ramp up usage now on the pc and server").
**The card (2026-12-06, from the queue audit `I:\DEBASER\sessions\scouts\efficiency-2026-12-05.md`; the history below
explains each line).** On 2026-12-05, 71% of job time was waiting, and most of it came from how steps were asked:
1. A red-first proof is ONE call: one script runs red, green and every planted bug (one 20-second check was queued 27
   times that day).
2. After a red run, re-run only what failed (`--only`); the whole drive or `checks:changed` runs once, at the end.
3. Two red runs of the same step: read the log (`npm run fm:drafts -- why <log>`) before a third.
4. Scratch scripts live in the worktree's `Temp/<group>/` (`git add -f` once), never the session scratchpad: a
   scratchpad path can't go to the PC.
5. One real command per call: no `node -e`, no `bash -c` chains (the lane can't read them, so they stay on SERVER).
6. A step under a minute with no browser, build or dev server: `--light`.
7. One drive shape: `node Temp/run-mock-drive.cjs scripts/drive-<x>.cjs`, pictures under `Temp/` (copy them out after).
8. Claim only when drives must share one server, 10 minutes at most.
9. A timing script never runs on SERVER ("Speed tests" above): `--old-new` or `--alone`, in git, with a time limit of its own. It never holds a machine for more than 15 minutes
   (on 2026-12-05 one held SERVER alone for 5 hours and seven steps waited 100 to 150 minutes behind it).
10. Ask for the push word BEFORE verify:clean; then fetch, rebase, verify:clean, push with no pause. The STATE line
    rides in the next push, never alone (33 of 89 commits that day were STATE lines pushed alone, each moving `main`
    under every lane waiting to push).

SERVER hosts the live site, its database and the media apps. On 2026-11-27, in 16 GB, four heavy steps side by side took it
to 15.5 GB. Since 2026-12-04 it has 32 GB, and its CPU (an i5-8500, 6 threads) is the limit, so heavy steps still go one at
a time there, and CPU-heavy ones go to the gaming PC first (Luke, 2026-12-04: "the server now has doubled ram, use most cpu
heavy tasks on the home pc as the servers cpu is lackluster. also use the pcs ram and gpu"). Heavy: `npm run
build`/`verify`/`verify:clean`, `npx tsc --noEmit`, `npm run checks` in any form, `next dev` while used, and every browser drive, shot, capture or audit. Run each through the tool in the first coordinator's notes
folder (`local_4199eda8-…`): `node "<that folder>\heavy-step.cjs" <GROUP> -- <command>`. A dev server plus drives: `--claim
"<what>"`, do the lot, stop the server, `--release` (a claim is taken back after 30 minutes). **A wrapper or a claim holds
only what must share SERVER. verify, verify:clean, tsc and checks:changed are their own heavy-step calls: they go to the
gaming PC at once** (coordinator, 2026-12-01: BROWSER's claims and a 12-minute checks wrapper held the turn while the PC
stood idle; neither showed the lane what ran inside). A step under your own claim, or started inside a step of yours that
holds the turn (a wrapper script), runs at once under it, or on a worker; a speed step (`--alone`) that waits for its
worker lends SERVER's turn to the queue at once and takes it back, first in line, before your job carries on (2026-12-01,
card R1201-01: STARFIELD's wrapper held the turn 21 minutes with nothing running; the tool before it:
`archive\heavy-step.before-lend.cjs`). A lent turn is in `heavy-step.lock.lent` (`--who` shows it); if the lending step is killed,
its job's own heavy-step takes it back within seconds; a claim lent and then `--release`d is not taken back, but a claim
whose lending step was killed outright is simply gone (claim again). A job that lends in a loop goes first once each time.
`--live`/`--live-check` steps inside your own job's turn run at once too, after the live gap. Live steps: `--live`
(browser on the live site, 10 minutes apart) or `--live-check` (live database, no browser, 2 minutes). `--who` says who
has the turn; never delete a lock by hand. A wait can be long: run it in the background and carry on. Cheap steps need
no turn: reading, editing, git, `npm run tokens`, `read`, `deploy-status`, read-only `db`.
Waiting steps are served first come, first served (2026-11-30; before it one claim waited about 100 minutes while later
ones got the turn): each keeps a ticket in `<lock>.queue\` beside the lock, `--who` lists them in order, and a dead or
stuck one (3 minutes) is passed over. The tool as it was: `archive\heavy-step.before-fifo.cjs`.
**Which computer, how much memory, nobody beside (2026-12-25):** `--on google` or `--on google,laptop` lets a step run only there; `--needs-gb 12` has it wait for a worker with that much and 1 GB more free.
While an `--alone` step measures on a worker, no other step sends its files there or starts there; one that has to wait says so.

**Bare checks on SERVER (2026-12-25):** `npm run checks`, `checks:changed`, `verify`, `lint` and `typecheck` started there by hand are done by GitHub, but only when nothing uncommitted is there and the commit is on origin already.
Otherwise nothing runs, and it says which files would become public: `-- --send` sends them all the same, `-- --here` runs it on SERVER (`scripts/not-here.cjs`).
`npm run verify` with uncommitted files therefore REFUSES there, and so does `verify:clean` on a commit that is not on origin yet: no fault of yours, commit and push your branch first, or go through heavy-step or the fleet.
**One fetcher (2026-12-25):** `I:\DEBASER\sessions\tools\origin-keeper.cjs` fetches `main` and `claude/*` every 150 seconds for all worktrees; a watcher asks `fresh.cjs` beside it and never fetches everything itself.

**Stopped while it ran (2026-12-25):** a `--worker-only` or `--alone` step that a worker ends before it is done (its card at 92 °C, the machine off) is started again once at the most; then it ends with
`NOT DONE` (code 3). Till then it was started without end: one timing seven times on a hot card. The tool as it was: `heavy-step.before-stopped.cjs`.
**The lane's tests (2026-12-01):** `I:\DEBASER\sessions\tools\lane-tests\` (its README says how to run each). Every swap
of `heavy-step.cjs`, `remote-lane.cjs` or a worker file starts by running all of them, against
the candidate; each builds its own throwaway lane, so none touches the live lock, queue, ledger or a worker. Its
`worker-files\` holds the master copies of what the workers run. **Never the full run on SERVER** (2027-01-01, the
coordinator: they start some four programs a second and Defender watches each): GitHub on a Windows computer, or the
gaming PC (`lane-tests\on-pc\README.txt`); what truly can't, on SERVER one file at a time, lowest priority, and not
while Luke is at it.
**The lane asks a worker, and takes big folders (2027-01-01).** A script or drive that starts `tar`, Git's `sh`,
PowerShell, `ffmpeg` and the like goes to a worker that says it has it (`worker-tools.json`, asked over SSH, beside
heavy-step); one that reads the built site (`.next`) gets a build there first, on mock data; `--jobs N` may stand before
`--names`; the mock-drive wrapper may run a session's own `Temp/` script. **A step that needs a folder lying only on
SERVER** names it: `heavy-step.cjs <GROUP> --with OMEGA_CLOTH_DIR=I:\DEBASER\web-cloths\90-1 -- <step>`. It is copied to
the worker once, kept there by its hash, checked whole, and the setting names the folder that holds it. Only folders
listed in `big-roots.json` beside heavy-step, never a key, an env or a database file.
**The standing guest (2027-01-01; Luke: "i want to see the usage on cpu way higher").** `I:\DEBASER\sessions\tools\pc-guest`
keeps the gaming PC on long counts from `I:\DEBASER\sessions\pc-list.txt` (one line: name | worktree | `Temp/` files |
`node x.cjs {n}` | first..last | results folder), as many at once as the PC's threads less two, at the lowest priority
and holding no slot, while 1.5 GB of memory stays free. It gives way: within a second to a speed test or a game; and
when the lane finds the PC short of memory for a real job or the site's build, it asks the guest to go (the file
`G:\debaser-worker\guest\go`), waits up to 15 s, and asks the PC again. The filler on SERVER starts it when it is gone
(`scripts/free-models/guest-keep.mjs`). Off: make `pc-guest.off` beside the list.
**The gaming PC has ffmpeg (2027-01-01, on the coordinator's word under Luke's standing install rule):** `Gyan.FFmpeg`
9.0.2 from winget's own source, installed for his user only (`ffmpeg`, `ffprobe`, `ffplay`). To take it off, on the PC:
`winget uninstall --id Gyan.FFmpeg`.
**The live site is built on the gaming PC (2027-01-01, the coordinator's word).** `self-update.cjs` asks
`G:\DEBASER-HOST\pc-build.cjs` first: the commit is built on the PC in the same folder path (`pc-site-build.cjs`, a lane
job), only the finished `.next` without its cache comes back, and every file is checked by hash, with the commit, the Node
version and the folder, before it goes into the spare copy. The switch, the after-check and the way back are as before.
**SERVER builds it itself** when the PC is off, busy, in a game or measuring speed, when a game is on SERVER, when nothing
is done in 8 minutes, or anything is not whole; `update.log` says which (`pc-build:` lines). No `.env` file and no key
goes to the PC. **One setting of `site.env` goes along, `SCREENS_OWNER_ID`** (an account id the site already shows):
every page carries its SHA-256, worked out while building, and without it REMOTE's "here I am" stops working. A new
setting that is baked into pages at build time must be added to `BUILD_PUBLIC` in `pc-build.cjs`. Off: make
`build-on-server.on` beside it; the file as it was: `self-update.before-pc-build.cjs`.
**A job on the gaming PC ends itself (2027-01-01; not yet the laptop, phone or Google computer).** A run sent to the gaming PC lost its line, the order to stop never
arrived, and it went on unseen for seven hours. So the job no longer waits to be told (`worker-slots.cjs` on the
worker, "A JOB OF OURS ENDS ITSELF"): SERVER's lane writes a beat to the job's input every 20 s, and a job that has
heard one and then none for 2 minutes ends; so does one past its time (the whole check suite 60 minutes, everything
else 30), and any job when a game starts (SERVER runs it instead). Ended means the whole tree and every test browser
of it, found by the job's own temporary folder and working folder, never by a program's name: Luke's own Chrome runs
there. The planted faults: `ends/test-ends.cjs` in the lane tests.
**Several jobs per worker, ask again, alone (2026-11-30, card R1130-36; Luke: "cpu utilization is low, look into a way to
fix this and implement it on every device"):** a worker (the gaming PC; later the laptop) takes up to 3 jobs at once, one per
copy (the clean clone, each group's lane copy), one browser drive on the graphics card at a time, never in a League match.
The first job always starts as before; a 2nd or 3rd only while the worker's available memory stays 2 GB above what the job
needs (3 GB for verify/checks, 1.5 GB for a drive or shot). EVERY step the lane can move (`verify:clean` and the full checks
too) that finds every worker full keeps its ticket and asks again every 20 s (every 2 minutes while no worker answers), and
moves the moment one can take it. A step that MEASURES speed (60 fps drives, frame timing, a benchmark) gets a worker alone:
`--alone` before the `--`, automatic when the command matches `fps|frame|perf|bench|starfield|smooth|speed|warm|fast|timing`
(warm, fast and timing since 2026-12-04, heavy-step fed8cd9a: drive-media-warm and -fast had run beside other steps). Since
12:12Z the same day (heavy-step 21f17f9e) a `--claim` whose words match those, or include `--alone`, counts too: it waits for
SERVER's second lane to empty before it says it has the turn, keeps new light and second-lane steps out while held, and its 30
minutes start when it is told (before, a "starfield" claim ran beside a second-lane checks run). Ordinary claims are
unchanged; the tool as it was: `heavy-step.before-claim.cjs`. Every step adds
a line (who, what, asked, started, ended, machine, exit code) to `heavy-step.ledger.jsonl` beside the tool; a step that ran
on SERVER also says why it stayed (`stay`: "the lane does not know this step", the lane's skip, "no worker took it: ...",
and so on; heavy-step 19247a33, 2026-12-04, the file as it was: `heavy-step.before-stay.cjs`). The tool as it
was: `archive\heavy-step.before-many-lanes.cjs` and `archive\remote-lane.before-many-lanes.cjs` (way back: copy each over the live name).
**The local model gives way (2026-11-30, R1130-36; the coordinator's decision, Luke may turn it round):** when a step waits
for the PC, one or more jobs already run there, and only memory stops it, the PC unloads its local model through Ollama's
own way (keep_alive 0; never by stopping a process) and the step starts once the memory is back. Since 21:09Z the same day
the FIRST job does the same when the PC's available memory is under that job's need (coordinator: "the first job also
makes the model give way"): the hold then lasts while jobs run (up to 30 minutes) and ends the moment the last one leaves.
While two or more jobs run there, and for two minutes after an unload, the free-models filler treats the model as given
away, as during a League match: its log says "the heavy-step lane ... has taken the card", the code map uses the free hosted
day, nothing reloads the model under the jobs. A session's own `npm run ask` may still load it; the next job then waits.
Each unload is a line in `G:\debaser-worker\model-gives-way.log`. Off switch (jobs wait, the model stays):
`model-gives-way.off` beside heavy-step.cjs.
**SERVER's light lane (2026-11-30, R1130-36):** SERVER still runs one heavy step at a time, but a LIGHT step runs beside it
in a one-at-a-time side lane instead of waiting behind a long check run: `npm run db:backup`, `read`, `deploy-status`, and
`checks -- --only <name>` when the name picks exactly one check, by themselves; a small scratch script or a read-only
`--live-check` when you add `--light` before the `--`. Never light, whatever is said: builds, verify, dev servers, drives,
shots, captures and audits (but see below), `db:push`, migrations. Only while SERVER has at least 1.5 GB of memory available; never beside a
`db:push` or a speed-measuring step holding the turn, never two live steps at once, and a `db:push` waits for the light lane
to empty. A step that touches the database (`db:*`, `web:fetch`, a live step) never runs beside another one; a step that
WRITES to the live database is never light unless its caller says `--light`. Since 20:45Z the same day a `bash -c` chain
(`;`, `&&`) or `for c in ...; do npm run checks -- --only $c; done` loop of up to six single-check runs is light by itself
too (`only-series.cjs` beside the tool), and `--who` says how long the holder has run and waited. Light steps keep their ticket and take the side lane in ticket order. `--who` shows the light lane. The tool as
it was: `archive\heavy-step.before-light-lane.cjs`. Since 12:02Z on 2026-12-04 (heavy-step 18477ada, coordinator-1204) a
step that is ONLY `npm run capture` and/or `npm run audit` (with `-s` or chained by `&&`) is light when its folder's `.next` build
is of its HEAD; with no build, or a build older than HEAD, it stays in SERVER's turn and its ledger `stay` says why. Every
capture, light or inside a heavy `build && capture`, now waits its turn at `capture.lock` beside the tool, because they all
use port 3210. The tool as it was: `heavy-step.before-capture.cjs`.
**SERVER's second heavy lane (2026-12-04; Luke: "we can significantly ramp up usage now on the pc and server", relayed by
the coordinator, who set the rule):** SERVER now runs TWO heavy steps at once: the turn, and a second lane beside it
(`heavy-step.second.lock`; its ledger lines say machine `SERVER-2`, and `--who` names its holder). A step takes the second
lane only while SERVER has at least 6 GB of memory available (under that it waits for the turn as before), only when no
earlier heavy ticket is waiting, and never three at once. Never in the second lane, and never beside one there: a
speed-measuring step (it waits for the second lane to empty and then runs alone), `db:push`, migrations, `verify:clean`, live
steps, and a database step beside another database step (`db:*`, `web:fetch`). The light lane carries on beside both. A
claim (`--claim`, a dev server) holds the turn as before; another group's step may now run in the second lane beside it.
The gaming PC still comes first: a checks:changed counts the second lane's step when it asks whether SERVER's queue is deep,
so with both SERVER lanes busy it goes whole to the PC at once, and with the second lane free it runs there.
Off switch: none yet; the way back is `heavy-step.before-second-lane.cjs` beside the tool (copy it over the live name).
**The clean-verify lane on SERVER (2026-12-06, swapped 15:15:23Z, coordinator-1206: League is played on the PC, never on
SERVER, so the machine's name no longer stands in for "a match is on"):** a `verify:clean` that stays on SERVER takes its
own lane, the clean-verify turn (`verify-clean.lock`; `--who` says "clean-verify turn"), beside SERVER's turn and second
lane, while SERVER has at least 6 GB of memory available when it asks, as the second lane does. Under 6 GB it queues for
the one turn as before. One `verify:clean` at a time (there is one shared clean copy), and it takes no database lock.
Before this, on SERVER every `verify:clean` queued behind the turn even with the clean lane empty. Elsewhere the real
League test still decides. The way back: `heavy-step.before-clean-lane.cjs` beside the tool.
**A checks step runs in two parts (2026-12-06, swap 2, coordinator-1206):** `npm run checks:changed` (and
`checks -- --names ...`) run as "PART 1 of 2", the checks that don't touch the database, at once and with no lock, then
"PART 2 of 2", the database checks, under the one database lock in slices of about 5 minutes, so other lanes' database
checks get in between (first come, first served; the wait line names who is ahead). The results land together: one
combined list and last line ("checks:changed, both parts together"), `Temp/.last-checks-run.json` names both parts, and
the exit code is the worse of the two. A split result is not a failure in itself; a failure in either part is real. When
a run of every check is split with the PC, its database checks move to SERVER's part. A plain SERVER `npm run checks`
(the whole run) and the PC's whole `checks:changed` still run whole under the lock. Any error in the split falls back to
the whole run by itself (`partsFailed` in the ledger). `HEAVY_STEP_NO_PARTS=1` turns it off for one step. Since
2026-12-06 15:54Z (heavy-step fd7398b9) each finished database slice on SERVER writes its checks' times to
`heavy-step.check-times.json`: the slice's seconds shared evenly among its checks, since `run-checks` prints no seconds
per check (first real entries 16:29:29Z). The next run cuts its slices by those times; a check with no time yet counts
as 20 s (about 15 checks a slice). The way back for that one change: `heavy-step.before-check-times.cjs`. The first
real clean-verify turn: 16:55:32Z, ANDROID, 0 min wait, 10.7 GB free, beside a turn and the second lane. The way back
for the split:
`heavy-step.before-parts.cjs`, `db-lock.before-line.cjs`, `remote-lane.before-rl11.cjs`.
**Games come first on SERVER (2026-12-04, R1204-25; the coordinator's call, after Luke's night-run rule: "the stalls are
the accepted price"):** while Luke plays on SERVER, no heavy step starts there. A game is on while one of the programs in
`SERVER_GAMES` at the top of heavy-step.cjs runs (League of Legends.exe, Hearthstone.exe: add a game in one line) or Steam
says a game is running (`RunningAppID`). The answer is shared for 15 s through `server-game.json` beside the tool. During a
game: no step takes SERVER's turn or its second lane, and a claim's own steps wait too; the light lane stays open only for
steps under about a minute (`read`, `deploy-status`, one `checks -- --only <name>`, an audit-only step, or `--light`), never
for a capture, a drive or `db:backup`. Steps the gaming PC can take still go there (it is asked every 20 s while the step
waits), and a split check sends its PC share and holds its SERVER share until the game ends. A step already running is never
stopped. `--who` says "game on SERVER", and a step that waited says `serverGame` on its ledger line. Tests switch it with
`DEBASER_FAKE_SERVER_GAME=1` (or a file path: on while the file exists). **A capture of a stale build is refused:** a step
that runs `capture` without `npm run build` before it in the same command is refused at once (exit 2, nothing queued, a
`refused` ledger line) when its folder's `.next` build is not of its HEAD, and checked again when its turn comes (moved
HEAD: "NOT RUN (its turn is given back)"). Build first, then capture; to capture the old build on purpose, add
`--because "<reason>"` before the `--` (the reason goes on the ledger). The tool as it was: `heavy-step.before-servergame.cjs`
(before games) and `heavy-step.before-capture-fresh.cjs` (before the stale-capture refusal).
**The laptop as a worker (2026-11-30, R1130-36; on the lane since 21:00Z):** Luke ran
`C:\DEBASER-SETUP\laptop-worker\RUN-ME-laptop-worker.cmd` on the laptop (its README says each step and its undo): OpenSSH
with SERVER's key only, port 22 open to SERVER only, `C:\debaser-worker` with the same worker scripts as the PC's. The lane
asks the PC first, then the laptop (`workers.json` beside heavy-step.cjs). The laptop takes jobs ONLY while plugged in, at
normal priority (Luke: "you are allowed to max out the laptop, i wont be using it"; an empty `below-normal.on` there puts
below-normal back), never gets keys or `.env*` (so `verify:clean`, own-folder `verify` and checks that need nothing from
SERVER, never the database checks), never drives or shots (no graphics card), and `C:\debaser-worker\worker.off` stops
it. With 5.9 GB of memory it runs one job at a time (a whole verify with the build: about 250 s). Sessions still never
run on the laptop.
**The phone as a worker (2026-11-30, R1130-70; on the list since 23:05Z, taking jobs since the split swap at
2026-12-01 00:33:09Z):** Luke's Honor phone runs Termux with its SSH server on port 8022 (SERVER's key only) and
`~/debaser-worker` with the same worker scripts. Luke: "enable unless its below 15% charge, ill plug it in now" and "okay
i think you can ramp up its priority and usage as well, its stronger than the laptop and i wont be using it while termux
is open", then "Allow the phone to get to 50c". So: normal priority, up to 3 jobs at once (memory decides the second and
third: each needs 1.5 GB with 1.5 GB left free), and it refuses a job under 15% battery, at 48 °C or more, when the
battery cannot be read (Termux:API), or with `worker.off` there; a running job is stopped at 50 °C and SERVER runs it
instead (was 40 / 42 until 23:4xZ).
Closing Termux takes it off the lane. It takes verify's PARTS only (`npx tsc`, `typecheck`, `lint`, `tokens`): Next's
build refuses Android (no native compiler), Playwright has no Chromium for it (no drives or shots), and it never gets
keys or `.env*` (no `verify:clean`, no database checks). Measured on cold typechecks: PC 37 s; laptop 53 s alone, two at
once 82/83 s (0.2 GB left: its memory rule normally keeps it to one); phone 58 s alone and 57/58 s for two at once early
on, later (warmer, slower) 88 s alone, 92 s each for two, 103-107 s each for three (38 °C at most, 1.3 GB left). Two
at once the phone did 2 in 58 s against the laptop's 2 in 83 s, so it comes before the laptop in `workers.json`; memory,
not heat, now limits it. Node there gets a 3 GB heap (its default 1.2 GB ran out), and a battery reading (about 4 s) is
kept 15 s so a probe answers in about 5 s. If its home-network address changes, the lane looks for it once (port 8022, 192.168.0.2-.254, at most once per 30
min, `find-phone.cjs` beside heavy-step.cjs) and accepts only the same host key. Setup and undo:
`C:\DEBASER-SETUP\phone-worker\README.txt`.
**What the lane moves, and seeing the workers (2026-11-30, R1130-36):** besides `verify`, `verify:clean` and the checks,
since 21:03Z verify's parts on their own (`npx tsc --noEmit [-p .]`, `npm run typecheck`, `lint`, `tokens`) and
self-contained drives that use openssl (the PC has it). `node Temp/run-mock-drive.cjs scripts/drive-X.cjs ...` (a drive
on its own mock dev server) goes as one self-contained drive, judged as a `--base` drive to the wrapper's port, inside the
same scrub (lane fe3011ca, 2026-12-04; the file as it was: `remote-lane.before-mock.cjs`). Since 12:29Z the same day (lane
127cadcb) a drive's own helpers (`require('./x')`) no longer keep it on SERVER by themselves: each must be in git and pass the
drive's rules, three deep, and the reason names the helper that fails. `./marionette.cjs` (it starts Firefox found on the
machine) always keeps a drive on SERVER, except `drive-downloads --no-firefox`, which skips the Firefox steps (the
coordinator's call: no starting Luke's own Firefox on his PC); the file as it was: `remote-lane.before-helpers.cjs`. The host's own site build (`G:\DEBASER-HOST\self-update.cjs`, group
HOSTING-UPDATE) goes through heavy-step since heavy-step 5c489b62 (2026-12-04): it takes SERVER's turn or second lane, but
waits for them at most 5 minutes (`--wait-max 5`, honoured for HOSTING-UPDATE only), then builds beside them (ledger
machine `SERVER-beside`), so a deploy is never half an hour late; before, it named a folder that does not exist on SERVER
and skipped the turn unseen (the files as they were: `heavy-step.before-waitmax.cjs`,
`G:\DEBASER-HOST\self-update.cjs.before-heavy`). Since heavy-step hs20 (55b7c7be, 2026-12-06 19:26:42Z), while a site
build runs no new step takes SERVER's turn or second lane (60 min of it at most); its tree is raised to above normal every
minute (Luke, 2026-12-06, in the box: site rebuild priority "Above normal"; `site-build-priority.off` beside heavy-step
turns that off); and it is not ended at its time limit while it is making progress (a warning instead; ended only after 10
idle minutes). OMEGA FIRST (heavy-step hs23L 14f52e1c + remote-lane rl14a 0fcfee0d, 2026-12-06 ~23:40Z, coordinator-1206;
Luke on CYCLICAL OMEGA: "i want you to do absolutely everything in your power to have it done asap"): a step whose group
is listed in `first-groups.json` beside heavy-step (CYCLICAL, STARFIELD, TERRAIN) goes ahead of every other group's queued
step for SERVER's turn and second lane (behind the site's rebuild; nothing running is cut in on), other groups' asks to the
workers yield while it waits for a busy worker (10 min of its wait at most), `--who` marks it "(OMEGA first)", and an
emptied or removed `first-groups.json` turns it off; with it, a split checks:changed sends the checks that only read the
build to the worker's half, which builds first, instead of SERVER building for them (files as they were:
`heavy-step.before-hs23L.cjs`, `remote-lane.before-rl14a.cjs`). `scripts/host/claude-api-lane.cjs` starts a headless
builder billed to Luke's API credit, not his weekly limit (Luke, 2026-12-06: "a yes set it up"; usage and its guards in the
file's header). A step the lane cannot move says why in its first lines
("remote lane: running on SERVER (...)"); a step that started before a lane change keeps the old rules, so ask again.
`node <notes>\pc-slots.cjs` (beside heavy-step.cjs) shows every worker's slots, memory, League and the clean clone,
read only. When a speed-measuring (`--alone`) step is refused because jobs run, the worker starts no new job until it
has run (the drain rule, 5 minutes fresh).
**The split and wrappers (live 2026-12-01 00:33:09Z, R1130-36):** a bare `npm run checks:changed` is split: the checks
that need SERVER (database, secrets, the server, the build) run in your SERVER turn as `checks:changed -- --names ...`,
the rest on a free worker at the same time, and the two outputs come back as one (proved: 32 checks, the same 32
results either way; SERVER's part took 2,348 s against 2,821 s for all 32). heavy-step also looks inside a wrapper:
`bash -c "..."`/`sh -c "..."` or a short `.sh` file (40 lines at most). One real step inside is treated as that step
(`seen through <wrapper>: <step>`). Several steps that could each go to a worker are NOT RUN, nothing queued, with the
hint to ask them as separate heavy-step calls; add `--server` before the `--` to run the wrapper on SERVER as one step
anyway. `--server` binds only such a wrapper: a single movable step (`npm run verify:clean`, the full `checks`), alone or
in a wrapper that holds just it, still goes to a worker; `node scripts/verify-clean.cjs <sha>` is not recognised as movable
and runs on SERVER (2026-12-01). `npm run -s X` and `npm run --silent X` are judged exactly as `npm run X` (lane
78c79eba, 2026-12-04: the `-s` spelling had matched nothing, so `npm run -s checks -- --names ...` waited for SERVER, 134
minutes in 9 steps on 12-03/04; the file as it was: `remote-lane.before-silent.cjs`). A wrapper that changes folder, or mixes movable and SERVER-only steps, runs on SERVER as before, saying which
steps could have moved. The files as they were: `archive\heavy-step.before-split-swap.cjs`, `archive\remote-lane.before-split-swap.cjs`.
**The full-run split (live 2026-12-02 ~06:40Z, lane ac8d1df, Luke's yes):** a bare `npm run checks` now splits the same
way: the checks on `server-only.json`, the ones the lane's scan flags, and group B run on SERVER by `--names`, and the rest
run on the gaming PC as `checks --skip-names ...`. Until then a full run went whole to the PC, so the SERVER-only checks
there tested its old build. If the PC's runner can't take `--skip-names` with `checks` (its probe lacks
`skipNamesChecks`), the run goes whole to it as before, never whole on SERVER. Undo: in the lane folder,
`git restore --source=HEAD~1 -- heavy-step.cjs remote-lane.cjs` plus a commit; on the PC,
`run-job-many.before-fullsplit.cjs` back over `run-job-many.cjs`.
**The half asks again; never green from a stale build (live 2026-12-02 08:10:31Z, lane 3748407):** a worker's half that
answers BUSY when sent asks again every 20 s; after 15 minutes still not taken, SERVER runs it and the worker part's ledger
line says `FELL BACK TO SERVER`. Before checks run on SERVER, when one of them needs the build (it starts its own `next start`
or reads a path in `.next`) and this folder's build is not a build of HEAD, heavy-step runs `npm run build` first. "Of HEAD"
is judged by `.next/lane-built-from.json`, which heavy-step writes after a build it ran (`npm run build`, `npm run verify`,
or its own build first): the commit, a fingerprint of the uncommitted changes, and the BUILD_ID, never file times. A build
made outside heavy-step counts as stale. A fresh build is reused; a failed build means those checks are NOT RUN, never
passed. A full run also sends the unlisted checks that need a build (check-build-trace, check-not-judged) to SERVER. Undo:
in the lane folder, `git restore --source=HEAD~1 -- heavy-step.cjs remote-lane.cjs` plus a commit.
**The wrapper guard (P1, live 2026-12-01 16:50:55Z):** the rule above is now enforced when you ask, in the first second,
before any queue. A wrapper (`bash -c "..."`, or a `.sh` file of any length, with or without arguments) whose commands run
`npm run verify`, `verify:clean`, `checks:changed`, `typecheck` or a project-wide `tsc` (`--noEmit`, `-p`, bare; also
`npx tsc`, `node .../typescript/bin/tsc`) is NOT RUN, nothing queued, and `--server` does not change that. A claim whose
words name them is NOT CLAIMED. Ask for each as its own heavy-step call; a wrapper of exactly one such step is still
seen through and allowed. It reads commands, not words: a comment, an `echo`, `drive-verify-x.cjs`,
`check-private-streams`, `npm run verify-site` and a `tsc` given source files (`npx tsc a.ts --outDir Temp/x`) are not
hits. If it truly must run as one, add `--because "<reason>"` before the `--` (in a claim, after `--claim`): it runs, and
the reason goes in the ledger. Refusals are ledger lines with machine `refused`, started null. Every ledger line now
also carries `freeMB`, SERVER's free memory at that moment. The files as they were: `archive\heavy-step.prev-p1.cjs`,
`archive\remote-lane.prev-p1.cjs`, `archive\wrapped-steps.prev-p1.cjs`.
**Whole runs and the database-checks lock (live 2026-12-01 05:55:40Z, R1201-04):** when SERVER's queue is deep (2 or
more steps ahead) and no verify:clean waits, a bare `npm run checks:changed` goes WHOLE to the gaming PC, which has the
env files and the database tunnel. It sends a snapshot of your folder (the repository itself is untouched), runs every
check it picks there, and brings back the output, the exit code and `Temp/.last-checks-run.json`. The last line names the
checks that failed. It goes whole only if no pick needs a local server, files that only SERVER has, an unknown program,
or every check; any one of those keeps the step on SERVER, said on the console. When a pick reads the build output, the
PC builds first, and a build failure is the run's failure. Never during a League match, nor when the PC is short of
memory (a loaded GPU model is unloaded the documented way at most once every 5 minutes). A failed send goes back to the
queue with its original ticket time. Two copies of the database checks at once would spoil each other's set-up, so a
run with database checks holds `whole-db.lock` (beside heavy-step.cjs). It takes the lock first, then looks at SERVER's
turn. A SERVER checks step (`npm run [flags] checks…`, or `run-checks.cjs` itself) reads the lock after it has the turn.
While the lock is held it gives the turn back, so the steps behind it run meanwhile. It stays first in line, and no
second whole run goes before it (`--who`: "given back: …"). A lock whose process has ended, or that is older than 90
minutes, is stale and gets taken over. The full `checks` on the PC holds the lock too. The files as they were:
`archive\heavy-step.before-whole.cjs` and `archive\remote-lane.before-whole.cjs` in the lane's archive, and
`G:\debaser-worker\run-job-many.before-changed.cjs` on the PC. The tests: `whole/` in the lane tests.
**A change to the check runner itself (2026-12-01, R1201-15, the coordinator's ruling):** a change to
`scripts/run-checks.cjs`, `scripts/checks-changed.cjs` or anything else that makes `checks:changed` run every check holds
SERVER's turn about 27 minutes (five such runs were 30% of SERVER's turn on 2026-12-01). Prove such a change with the
runner's own tests instead (`npm run checks -- --only check-not-judged` and the other checks of the runner, one name at a
time, and the lane tests when the lane is touched), and send the full suite to GitHub (`node scripts/fleet.cjs <GROUP> --checks all`)
or leave it to the night run; say which in the report. Never a bare `checks:changed` for a runner change.

**The gaming PC lane (live and proved 2026-11-27; widened 2026-11-30, Luke: "Yes, widen the PC lane (Recommended)"):** the
gaming PC is a lane beside SERVER's turn (and, since 2026-12-04, SERVER's second lane). `verify:clean` and the full `npm run checks` run on a clean copy of a
commit (commit first, as before). Since 2026-11-30 it also takes `npm run verify`, `npm run checks:changed` and browser
drives/shots from your own folder, on your UNCOMMITTED work: heavy-step sends the base commit plus the changed, staged and new
files (never `.env*`) to a per-group copy on the PC (`G:\debaser-worker\lane\<GROUP>`, node_modules reused until
package-lock.json changes), runs the same command there with mock data sources, and brings the output, the exit code and the
files it wrote under `Temp/` (shots, stamps) back to your folder. Call it as always: `node "<that folder>\heavy-step.cjs"
<GROUP> -- <command>`. It prints `heavy-step: remote lane: running on the GAMING PC (second lane) (<why>)` or `... running on
SERVER (<why>)`. A job on the PC takes no SERVER turn, so SERVER's turn and the PC run side by side (up to 3 jobs at once on
the PC since 2026-11-30, above); a step waiting for SERVER's turn moves to the PC by itself when it can take it. Drives and shots must name your dev server
(`--base`/`--url http://localhost:<port>`, running on SERVER): the PC reaches it through an SSH reverse tunnel, and Chrome
there uses the PC's real graphics card (RTX 3060), not software rendering; the output line says so, and WebGL timing and look
can differ from SERVER's. `checks:changed` goes only when every check it picks needs no database, secret, server or build
output (a change under `app/` usually picks some that do, so it then stays on SERVER, with the reason printed). The same
goes for `npm run checks -- --only <prefix>`, alone or as a `bash -c` chain or loop of them (2026-11-30), and for a drive
that brings its own pretend server and needs nothing of SERVER's (no `.env`, database, other local port, or program but
node/npm/npx/git). What comes back under `Temp/` never replaces a file git tracks or one changed in your folder while the
job ran (2026-11-30: older copies of tracked checks had come back over newer ones). On a worker, `npm run verify` runs
lint, tokens and typecheck side by side when over 6 GB is free (the worker sets `DEBASER_VERIFY_JOBS=3`); the build still
runs alone, last. Stays on
SERVER: `capture`, `read`, `deploy-status`, `db*`, `--live`, `--claim`, `--attach`/`--signin` shots, drives that start
servers or read `.env`/the database, anything the PC cannot reproduce. Falls back to SERVER by itself when the PC is off,
busy, in a League match, `remote-lane.off` exists, or the PC run could not start or finish. The old scripts are kept as
`archive\heavy-step.before-wide-lane.cjs` and `archive\remote-lane.before-wide-lane.cjs`. Which machine, and what never goes: "Which machine
does what" below.

## Builders' setup and loop
1. In your worktree: `git fetch origin`, start from `origin/main`. Copy `.env.local` and `.env.test` from
   `G:\debaser.site\` if missing (never print or commit them). `npm ci` in the background if `node_modules` is missing.
2. Read `docs/STATE.md`, your area's rule file and the docs your brief names; `node scripts/ctx.cjs <topic>` for the
   rest.
3. Proving it locally (2026-11-14): a dev server on a port of your own (`npm run dev -- -p <port>`) with
   `NEXT_PUBLIC_*_DATA_SOURCE=mock` for every switch in `.env.example`, set in that server's environment, never in a
   tracked file (a local server pointed at the live database is a live test). Never `preview_start` or the in-app
   browsers (`mcp__Claude_Browser__*`, `mcp__claude-in-chrome__*`, `mcp__computer-use__*`): their approval prompts
   stall unattended sessions. Use `npm run shot`, `npm run look`, `scripts/browser.cjs` and the drive scripts. The
   reusable browser (`npm run browser -- --start`) has one port for the whole machine: prefer `npm run shot -- --signin`
   or your own `--profile Temp/browse/<name>`, and never `--stop` a browser you didn't start. Visual changes: dark theme
   first, then the bright one; `npm run contrast` for colour changes. Test accounts A to D are used by other sessions
   at the same moment: don't assume their state. The loading screen (R1201-14 step 4, `app/lib/ui/gate.ts`): a test
   browser never sees the STARFIELDPLUS gate unless it sets localStorage `debaser.gate.drive=1`; nothing to change in
   your drives. A browser driven without `navigator.webdriver` (a hand-driven CDP browser) meets it once per tab, as a
   person does: a click or any key enters.
4. Live steps, when nothing local can prove it: short, no watch loops or 30-60 second observation windows, close the
   browser at once, read-only `db` selects not looped. In the report, say for each item which proofs were local, which
   were `npm run read`, and which needed a live step and why. Don't wait on background work with a hand-made
   `until grep` loop: run it in the background and carry on.
5. The house loop (core.md), batched: one `verify`, one `checks:changed`, then commit with an explicit pathspec
   (`git commit -m "..." -- <paths>`), `git fetch` and `git rebase origin/main`, ONE `verify:clean` through the turn
   (merge origin/main first; the clean copy is `G:\debaser-clean-verify`), push `git push origin HEAD:main`,
   `npm run deploy-status`, `npm run read`.
6. Shared files several sessions touch (`app/globals.css`, shared checks): add beside your feature's block, change only
   your own assertions, keep both sides on a conflict. A key that folds something open in place carries
   `aria-expanded`, and there is one global "this is open" look: don't invent another (2026-11-14).
7. Leftovers your tests made (ids) go in your hand-over: deleting them waits for Luke.
8. Done: hand-over to `STATE: done`, final report sent to the coordinator by message, then your own Remote Control off
   and archive yourself ("Archiving when done" above, all four conditions). If anything is still open, stay idle and say what.
9. Hard-won (2026-12-01): the Claude desktop app is a boxed app. What a session writes under `%LOCALAPPDATA%` or
   `%APPDATA%` can land in the app's private copy (`AppData\Local\Packages\Claude_…\LocalCache\`), where Luke's own
   windows and Windows' scheduled tasks don't find it under the path the session sees (Luke's PowerShell said a program a
   session had installed did not exist). Anything Luke or a task must reach goes in a real folder (`I:\`, `G:\`, the
   repo): give them that path.
10. The typecheck when a turn ends (`.claude/hooks/guard.cjs`; Luke, 2026-12-01 ~18:35Z, "Skip + reuse (Recommended)",
   put to him as "Run it only when the turn itself touched code, and let it reuse its last result so it takes seconds
   instead of minutes"). It runs only when the turn since your last prompt touched code: an edit or write of a `.ts`,
   `.tsx`, `tsconfig.json`, `package.json` or `package-lock.json`, a command naming one, a command that swaps files
   (`git checkout`, `switch`, `restore`, `pull`, `merge`, `rebase`, `reset`, `stash`, `apply`, `cherry-pick`, `npm
   install`/`ci`/`update`...), or a subagent. A turn of reading, messages or docs ends at once. A second stop in a row,
   or a transcript it can't read, runs it anyway. It keeps its incremental file in the system temp, one per folder
   (`%TEMP%\debaser-typecheck\<sha1 of the folder>.tsbuildinfo`, beside its result cache), never in the repo; a missing
   or damaged one means a full run, never a pass; a run that hits the time limit is not run again. Each worktree runs
   ITS OWN copy of `guard.cjs`, so a session gets this only once its worktree is rebased onto main. It still sends you
   back only for errors in files you touched or in
   committed files: an error in a committed file that comes from the machine (a missing package on a clone) still
   sends back a turn that touched code, so fix the machine, not the file.
11. Before a picture or film goes to Luke (`.claude/hooks/keeper.cjs`, 2027-01-02): the send is held back until the picture has been laid beside
    those he judged before, nearest in cycle, minute, width and place. The refusal prints the one command to run; a picture of something other
    than the universe passes with a word saying what it is. It fails open, and says so when it could not look.

## REMOTE: looking at and moving the gaming PC from a session (live 2026-12-02 06:55Z)
Luke, 2026-12-02: "Now, walk me through" (go live), "Yes, copy it (Recommended)" (the key for other sessions), and after
the first try "Yes, it jumped". The tool is `scripts/remote-eye.cjs` (SPEC-screens.md, "The headless tool"); STATE has
the first try.
- **The key, once per worktree:** in the worktree's top folder run `node I:/DEBASER/sessions/tools/remote-key-copy.cjs`.
  It copies `SCREENS_HEADLESS_KEY` from SERVER's main `.env.local` into the worktree's own `.env.local` (remote-eye reads
  only its own folder's) and prints a yes/no check, never the key. Never copy, print or commit the key any other way.
- **A look:** `node "<lane>\heavy-step.cjs" <GROUP> --light -- node scripts/remote-eye.cjs look pc --session <GROUP>`.
  It saves a picture in `I:\DEBASER\sessions\remote\looks` and prints its path: open it with Read. `move`, `click`, `key`,
  `type` and `scroll` are in the script's header.
- **Who:** a list, `USERS` in `scripts/remote-eye.cjs` (now TOOLING and COORDINATOR). Luke's word covers other site
  sessions (his E answer: "so other sessions, me first, can look at and move the gaming PC"): a session asks through the
  coordinator, and on its word the session that owns remote-eye adds that group name to the list, with no new question
  to Luke each time.
- **Limits:**
  - **League:** never during a League match; every call asks the PC first, and a match or no answer means nothing starts.
  - **One at a time:** one call at a time, and the browser closes within 2 minutes.
  - **Devices:** `pc` (the gaming PC) and `server` only; the laptop and phone have no engine.
  - **Typing:** only from stdin (`type pc -`), never on the command line (the ledger keeps command lines).
  - **Never:** passwords, sign-ins or one-time codes, approving a permission prompt in a Claude app, purchases or moving
    money, or switching off a security setting.
  - **Logged:** every action is a line in `I:\DEBASER\sessions\remote\actions.jsonl`, with pictures from before and after.
- **Off:** at once, everything: make the file `I:\DEBASER\sessions\remote\off` (one device: `off-pc` or `off-server`);
  the tool lets go within half a second. For good: delete the `SCREENS_HEADLESS_KEY_SHA256` line from
  `G:\DEBASER-HOST\site.env` (Luke's file), which stops counting at the next rebuild.
- **Only the owner's tabs say "here I am"** (coordinator, 2026-12-02; it was a 403 in every member's console): every page
  carries `<meta name="debaser-remote">`, the SHA-256 of the owner's account worked out once on the server (`remoteHint` in
  `app/lib/screens/host-server.ts`), and `devices.ts` sends only when the signed-in account hashes to it. It decides only
  whether the browser asks; `/api/screens/devices` still checks the owner itself. **What it gives away** (accepted by the
  coordinator): anyone can hash the account ids the site shows and so find which account owns REMOTE. The hash cannot be
  turned back into the id and opens nothing, and since account ids are already public on the site (FRIEND_PAIRS in
  `app/lib/character/friends.ts` among them), it leaks nothing new. A new owner id in `site.env` takes the next rebuild. Proof: `check-remote-hint.cjs`.

## Which machine does what (Luke, 2026-11-27, typed to the coordinator: "splitting the workload intelligently between my active devices … utilise the thing we set up that allows the devices to communicate … make sure this also works when prompting on my laptop"; his choices the same day: "Tailscale", "On SERVER", "Heavy lane", "Only for reading work")
- **SERVER runs every session**, whichever device Luke prompts from. It alone has the code with its notes, the
  database, `.env.local`/`.env.test` and the heavy-step turn. The **laptop and the phone are windows onto it**: Remote
  Control (on by default for SERVER sessions), or the laptop app's SSH connection to SERVER over Tailscale. A session
  never builds on the laptop: one that finds itself on a machine other than SERVER (`hostname` is not `server`, or
  `G:\debaser.site` is missing) stops and says so.
- **The gaming PC is the heavy lane** (live and proved 2026-11-27, built by the PC setup session, which owns
  `heavy-step.cjs` and `remote-lane.cjs`; Luke: "an even split... leave the server at no more than 60%", a figure set when
  SERVER had 16 GB (32 GB since 2026-12-04); on the PC "Full speed"; League match or PC off: "Run on the server instead"). Since 2026-11-28 the PC is the FIRST choice and SERVER the
  fallback (Luke, to "should the gaming PC become the FIRST choice, with SERVER as the fallback, instead of today's taking
  turns?": "PC first (Recommended)"; the old taking-turns rule is kept in the lane's archive as `archive\remote-lane.before-pc-first.cjs`).
  How a session uses it: "The heavy-step turn" above.
  - **Goes to the PC:** `verify:clean`, the full `npm run checks`, and (2026-11-30) `npm run verify`, `checks:changed`
    and local drives/shots on uncommitted work, as in "The gaming PC lane" above; those wide-lane jobs take no SERVER turn.
    Never `checks --only`, `--live`, `--live-check`, `--claim`, dev servers, `capture`, the live site, database, Docker,
    tunnel or engines; never whole sessions.
  - **Stays on SERVER** (and asks the PC again while it waits for SERVER's turn) when the PC is off, asleep or unreachable
    (a probe of a few seconds), a League match is on the PC, the PC is full (3 jobs, no memory to spare for another, the
    same copy or the graphics card in use, or a speed-measuring job has it alone), the full checks are asked for and the PC has no `.env.local`/`.env.test`
    (copied there on 2026-11-27 at Luke's word "Yes, copy them", relayed by PC setup; its probe says `checksReady`), or
    the off switch is set: a file `remote-lane.off` beside
    `heavy-step.cjs` (everything stays on SERVER while it exists).
  - **Goes to the PC** whenever it can take the step (PC first since 2026-11-28; SERVER's memory and turn are only
    named in the reason line).
  - **Failures:** if SSH drops part-way, or the PC reports it is busy or its setup failed, the step goes back to its
    place in SERVER's queue and keeps asking the PC. A real verify or check failure on the PC comes back as a failure, like one on SERVER.
  - **How it runs:** the exact commit goes to the PC as a git bundle over `scp`, into the PC's own clean clone
    `G:\debaser-worker\repo` (on the PC's SSD), and `G:\debaser-worker\run-job.cjs` there runs the same steps as on
    SERVER (its source is `C:\DEBASER-SETUP\pc-worker\run-job.cjs` on SERVER). Full speed on the PC; if a League match
    starts part-way, the job drops to idle priority. For a checks job the PC runner also opens an SSH tunnel from the
    PC's `127.0.0.1:5432` to SERVER's `127.0.0.1:5432` (the PC's own key to `debaser-server`), because
    check-db-guard, check-guests and check-moderation reach the database through `scripts/db.cjs` at that address; the
    tunnel closes when the job ends. `scripts/db.cjs` reads `POSTGRES_PASSWORD` from `G:\DEBASER-HOST\supabase\.env`:
    the PC has that file holding only that one value (Luke, 2026-11-27, relayed by PC setup: "Yes, password only"),
    readable only by his account and Administrators. The runner sets `CLAUDECODE=1` for every job, because the
    Supabase CLI answers in JSON only then and check-guests reads that JSON.
  - **Proof (PC setup, 2026-11-27):** an unpushed test commit verified on the PC in 71 seconds through heavy-step (147
    seconds the first time, with `npm ci`; SERVER takes about 5 minutes). The full suite at 9aa047e: 264 of 268 in
    about 18 minutes; after the two fixes above, check-db-guard, check-guests and check-moderation passed on a re-run,
    so the PC's suite matches SERVER's (only check-hidden-accounts red, the known one). PC unreachable, checks without
    the env files and the off switch each went to SERVER; a faked League process kept it on SERVER, and it went back to
    the PC after.
  - **Times on the PC:** `verify:clean` about 70 seconds, the full `npm run checks` about 18 minutes.
- **Between devices:** the lane uses key-only SSH from SERVER to the gaming PC over the home network: SSH alias
  `gaming-pc` (192.168.0.30), SERVER's key, the PC's port 22 open only to SERVER. Tailscale is the road Luke chose for
  the rest (`debaser-server` is on it; on 2026-11-27 the laptop, phone and gaming PC had not joined; when the PC joins,
  the lane may use it too). `docs/STATE.md`, "Waiting on Luke".
- **Cloud sessions only for reading work** that needs no database or house machine: research, reviews, SPEC drafts.
  They start from the pushed `main` and never push; building stays on SERVER. Setting the cloud up for the repo is
  Luke's click.
- **Which model:** a new session starts on the lightest model that can do its job (Luke, 2026-11-28: "new tasks need to
  be started in lighter models where possible"); which for what, since Ultra: "Batches" above.
- **Inside a session:** subagents for contained jobs, read-only ones on a cheaper model where they suit; skills for
  repeated recipes (`brief`, `interview`, `handoff`, `verify-site`, `add-web-adapter`); hooks for the guards; memory
  for Luke's standing rules about Claude itself.
- `heavy-step.cjs`, `remote-lane.cjs` and their locks live in the coordinator's first notes folder (`local_4199eda8-…`), outside the repo,
  on SERVER: sessions on SERVER reach it by that path. Since 2026-12-02 that folder is a git repository of its own, its
  history in `I:\DEBASER\sessions\lane.git` (no remote; the coordinator's yes, 2026-12-01): a swap is a commit there
  (what, the coordinator's word, the md5), its undo `git restore --source=<commit> -- <file>` plus its own commit, never a
  hand-made copy; the old copies are in its `archive\` (moved, nothing deleted); the live state (locks, queue, ledgers,
  stamps, off switches) is never committed.
- Under 10 minutes a turn (the fleet rules, 2026-12-01; heavy-step since lane commit 2c6773c, 2026-12-02): a wrapper that
  starts a dev server and runs a drive in one step is refused (exit 2, nothing queued) with each drive's bare heavy-step
  command to run instead, copy-ready (no `--base`, so the lane gives it a server of its own on a worker); nothing
  `server-only.json` names is caught; `--server` before the `--` runs it on SERVER as asked, written in the ledger. A
  step holding the turn is told once at 10 minutes and never stopped; the waiting line says how far over a holder is from
  20 minutes. `node I:\DEBASER\sessions\tools\ledger-sum.cjs --long <heavy-step.ledger.jsonl>` lists the holds over 10
  minutes per day and lane. A timing step that must not be measured on SERVER adds `--worker-only` (since lane commit
  935d7ed): it waits for a worker outside SERVER's queue, and is refused (exit 2) when the lane cannot move it.

## Two accounts, one repo (the Parallel Worktree Lanes, moved here whole from `CLAUDE.md` on 2026-12-18; `CLAUDE.md` keeps a short summary)
- **Where sessions run:** both accounts' sessions run on SERVER, the one machine with the code, `.env.local`/`.env.test`,
  the database and the heavy-step turn ("Which machine does what" above). Laptop, phone and the gaming PC are only windows
  onto SERVER (Remote Control or Tailscale); no session builds on them. The gaming PC is the heavy lane: heavy-step sends
  `verify`, `verify:clean`, `checks`, shots and GPU/Ollama work there first, SERVER as fallback. Never start a lane's
  session or build by hand on the PC.
- **Primary account:** works in `G:\debaser.site` (`main`, or its own task branches/worktrees under `.claude/worktrees/`).
- **Secondary account:** works only in `G:\debaser-lane2` on `lane2-work`, never in `G:\debaser.site`. These paths are
  SERVER's (`G:` = `C:\DRIVES\G`); the same folders reached from another machine are the same files, never a second
  clone.
- **Branch locks:** git refuses one branch checked out in two worktrees, so a lane never checks out another lane's
  branch. Run git only inside your own folder. Use `git worktree list` to see who holds what before starting.
- **Setup of a lane (once):** `.env.local` and `.env.test` are copied from `G:\debaser.site` if missing (never printed or
  committed); `npm ci` if `node_modules` is missing.
- **No overlapping edits:** each lane names the files or area it owns before starting; if both need the same file, one
  finishes and merges first. Heavy steps from both lanes queue through heavy-step, so never run `npm run verify`,
  `checks` or a dev server around it.
- **Sync:** `git fetch origin`, then `git rebase origin/main` in your own lane. Commits reach `main` only by one lane at a
  time, then `npm run deploy-status`. Uncommitted work is not deployed.
- **Token routing:** the Pro account orchestrates on Sonnet; bulk reading and drafts go to the PC's Ollama or OpenRouter,
  heavy overflow to the business API key, via `scripts/claude-route/` (`claude-pro`, `claude-local`, `claude-or`,
  `claude-api`). Rules: `.claude/rules/core.md`, "Token routing"; the launchers in full, the Lane 2 how-to and SERVER's
  local-state map: `.claude/lane2-playbook.md`.

## Reading Luke (2026-12-22)
The short rule is in `.claude/rules/core.md`; this is the whole of it.
- His words: "interpret my goal and what im trying to achieive from what im saying, and work with me on the greater goal because its huge" (2026-12-22); "consider with each prompt what im trying to achieve, and work with me" (2026-12-16).
- Before planning or briefing, work out what he is trying to achieve, every other place the same thing is true, and the one rule behind his examples. Say it back in a line or two first, so a wrong reading is caught early.
- Carry the greater goal between requests, tell him when a request works against it, and suggest what would serve it better.
- The greater goal as understood so far: `I:\DEBASER\sessions\GOAL.md` (private: never in the repo, a cloud lane or a free model). When he corrects it, change it the same turn.
- Keep his words and the coordinator's opinions apart: an opinion is offered to him as one, and never put in a brief as his wish.
