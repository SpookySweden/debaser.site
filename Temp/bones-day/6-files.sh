#!/usr/bin/env bash
# Step 6 (and the files of step 3): the page's prepared files out of the new land and its landing, and the proof that page and bench are one picture.
# It overwrites public/land. A rehearsal runs it in a copy of its own (git worktree) and commits nothing: 51 MB a time stay in the history for good.
set -uo pipefail
cd "$(dirname "$0")/../.."; T0=$(date +%s); export ROUND_WORLD=temperate:3; at() { echo "$1 $(( $(date +%s) - T0 )) s"; }
node Temp/land-record/ball.cjs --ready;                                   at "ball"
node Temp/round-ground/fall.cjs | tail -1;                                at "squares of the fall"
node Temp/round-ground/things.cjs | tail -2;                              at "what stands at the landing"
node Temp/record-alive/pack.cjs | tail -4;                                at "paper.bin, shares.bin"
node Temp/fly-the-land/pack.cjs | tail -10;                               at "the squares, the map, the small sheet, the things"
node Temp/check-fly-the-land.cjs --only BENCH 2>&1 | tail -8;             at "page against bench"
node Temp/check-world-afar.cjs --only FILE 2>&1 | tail -3;                at "world afar, FILE"
node Temp/check-record-alive.cjs --only FILE,DIES 2>&1 | tail -4;         at "record alive, FILE and DIES"
