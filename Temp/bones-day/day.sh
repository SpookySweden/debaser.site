#!/usr/bin/env bash
# THE DAY OF THE BONES, whole, one command, nothing beside it:   bash Temp/bones-day/day.sh <the line before, a commit>
# Before: 0-join.sh and a commit; `node Temp/bones-day/7-round.cjs <the line before> --quick` the evening before. It commits twice on the branch one stands on (tables with landings; boards) and pushes nothing.
# REHEARSE=1: step 6 in a copy of its own, so that public/land stays as it is.
set -uo pipefail
cd "$(dirname "$0")/../.."; ROOT=$PWD; WAS=$1; LOG=docs/lanes/bones-day/measure; mkdir -p $LOG; T0=$(date +%s); TOLD=$LOG/day.txt; echo "THE DAY, step by step; seconds since it began ($(nproc) cores)" > $TOLD
say() { echo "$(( $(date +%s) - T0 ))  $*" | tee -a $TOLD; }; must() { local n=$1; shift; if "$@" > $LOG/$n.txt 2>&1; then say "ok    $n"; else say "RED   $n: $(tail -1 $LOG/$n.txt | cut -c1-160)"; fi; }
export LAND_BOARD_KEPT=${LAND_BOARD_KEPT:-/tmp/land-board}
node Temp/bones-day/1-switch.cjs on > /dev/null; rm -rf Temp/land-record/out Temp/round-ground/out                                  # whatever a bench keeps is of the other land
must 1-peaks node Temp/bones-day/1-peaks.cjs --rev "$WAS"
must 1-helper node Temp/bones-day/1-helper.cjs
must 2-tables bash Temp/bones-day/2-tables.sh 4
must 4-landings node Temp/bones-day/4-landings.cjs                                                                                  # with the ball's sums of both worlds (step 3)
git add -f app Temp/bones-day $LOG; { echo "The day of the bones: the tables, the landings"; cat "${TRAILER:-/dev/null}"; } | git commit -q -F - ; say "committed $(git rev-parse --short HEAD)"
SHA=$(git rev-parse HEAD); export BOARD_SEED=here+all
must 7-old-stands node Temp/bones-day/7-round.cjs $SHA --quick
for k in film town tables; do node -e 'const l=require("./Temp/bones-day/landings.json")[process.argv[1]];require("fs").writeFileSync(process.argv[2],JSON.stringify({...l.landing,world:l.world}))' $k $LAND_BOARD_KEPT/$k.json; BOARD_AS=$k BOARD_LANDING=$LAND_BOARD_KEPT/$k.json must 7-$k node Temp/bones-day/7-round.cjs $SHA --quick; done
D=$ROOT; if [ -n "${REHEARSE:-}" ]; then D=$LAND_BOARD_KEPT/copy; rm -rf "$D"; git worktree prune; git worktree add -q --detach "$D" $SHA; ln -s "$ROOT/node_modules" "$D/node_modules"; rm -rf "$D/Temp/round-ground/out"; ln -s "$ROOT/Temp/round-ground/out" "$D/Temp/round-ground/out"; fi
must 6-files bash "$D/Temp/bones-day/6-files.sh"
must 2-parents node Temp/bones-day/2-parents.cjs --helpers 1
say "THE DAY ENDS"
