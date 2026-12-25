# Lane brief: THE LAND'S BOARD
Read `docs/land-goal.md` first. Branch `claude/land-board` from the newest `claude/round-ground`, `origin/main` merged in. **Yours:** `Temp/land-board/`, `docs/lanes/land-board/`. You change nothing under `app/`.

## Why
Work on the ground has gone from drawer to drawer, and each time something good was lost without anybody seeing it. From now on one can see it.

## What
**One command, `node Temp/land-board/board.cjs <branch or commit> [--against <commit>]`,** makes from any state of the line:
1. **Ten fixed views at 600 x 323,** always the same world, place, hour and direction: ball · map · coast · country from 15 km · from 3 km · mountains at 700 m · valley at 160 m · 17 m up · the bank up the river · the river from close by. World and landing: the ones of `Temp/round-ground/fall.cjs`, so that every older film can be laid beside it. If one of the ten shows nothing there (no coast in sight), choose another stand on the same world once, write it down, and never change it again.
2. **The fall:** the same way, 20 seconds, last round left, now right.
3. **THE BOARD, one picture:** a row a view: THE BAR (from `bars/`; empty where we have none), LAST ROUND, NOW. Near-black ground, large letters, no more than 1300 wide; two pictures if it grows too long to read.
4. **Numbers beside it, few:** share of crisp edges, dark to light, how many clear shapes when squinted at, milliseconds by software; and for each two neighbouring heights how much of the land is the same (the measure in `Temp/one-land/lay-over.cjs` on `claude/think-one-land-1225`; `claude/land-record` has it running).
5. **A check that fails** if a view changed that the push didn't name.

Whole board in about ten minutes; its parts side by side. What needs a card is drawn by software.

## First, today
- **Round 0:** the state in the film `docs/lanes/round-ground/films/fall.mp4` at 25c784867. **Round 1:** today's `claude/round-ground`. **Round 2:** round 1 with `claude/land-record`'s newest merged on your own machine; say what clashes, as a list for the ground lane. Each with its board.
- Look at every row yourself, in full size, and write one plain line a view: better, same, or worse than last round, and what is missing to the bar. Don't flatter.
- Then wait for pushes to `claude/round-ground` in between other work: a new round after each larger one, for as long as your session lasts.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `art.md`. Own machine. `Temp/` by `git add -f`. Never push `main`, no pull request, no database, no names, no typed words of the owner. `docs/lanes/land-board/FEEDBACK.md` on `main` at each push. `REPORT.md`: first what isn't right. Last commit's subject starts with **LAND BOARD READY**.
